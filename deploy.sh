#!/usr/bin/env bash
# Babel - one-shot setup on an Ubuntu DigitalOcean droplet
# Usage:  sudo DOMAIN=chat.example.com bash deploy.sh
#   Translation is free and local: LibreTranslate runs in Docker on this droplet (needs ~4 GB RAM).
#   API_KEY optional: only for TRANSLATOR=claude in /opt/babel/.env
#   DOMAIN  optional. With it: Nginx on 80/443 + free SSL. Without it: Nginx on port 8080.
#   EMAIL   optional, for the SSL certificate notices.
set -euo pipefail
APP_DIR=/opt/babel
SRC="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-3010}"

echo "==> Packages"
export DEBIAN_FRONTEND=noninteractive
need_apt=0; command -v nginx >/dev/null || need_apt=1
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then need_apt=1; fi
[ "$need_apt" = 1 ] && apt-get update -y
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
command -v nginx >/dev/null || apt-get install -y nginx
command -v pm2 >/dev/null || npm i -g pm2

echo "==> LibreTranslate (local, free)"
LT_BASE="ar,en,es,fr,tr,ur,hi,id,pt,de,ru,ja,ko"
if ! command -v docker >/dev/null; then curl -fsSL https://get.docker.com | sh; fi
lt_run() {
  docker rm -f libretranslate >/dev/null 2>&1 || true
  docker run -d --name libretranslate --restart unless-stopped \
    -p 127.0.0.1:5000:5000 -v lt-models:/home/libretranslate/.local \
    -e LT_LOAD_ONLY="$1" -e LT_UPDATE_MODELS=true -e LT_CHAR_LIMIT=500 \
    libretranslate/libretranslate:latest >/dev/null
}
if ! docker ps -a --format '{{.Names}}' | grep -qx libretranslate; then
  # newer images call Chinese zh-Hans, older ones zh
  lt_run "$LT_BASE,zh-Hans"; sleep 25
  if [ "$(docker inspect -f '{{.State.Running}}' libretranslate)" != "true" ] || docker logs libretranslate 2>&1 | grep -qi "not supported\|unsupported\|invalid"; then
    echo "   retrying with zh"; lt_run "$LT_BASE,zh"
  fi
  echo "   first start downloads language models; translations work after a few minutes"
else
  docker start libretranslate >/dev/null
fi

echo "==> App files -> $APP_DIR"
mkdir -p "$APP_DIR"
cp -r "$SRC"/server.js "$SRC"/package.json "$SRC"/package-lock.json "$SRC"/public "$SRC"/lib "$APP_DIR"/
cd "$APP_DIR"
npm ci --omit=dev
if [ ! -f .env ]; then
  printf "PORT=%s\nTRANSLATOR=libre\nLIBRE_URL=http://127.0.0.1:5000\nANTHROPIC_API_KEY=%s\nTRANSLATE_MODEL=claude-haiku-5-5\n" "$PORT" "${API_KEY:-}" > .env
  chmod 600 .env
fi
grep -q '^ADMIN_PASSWORD=' .env || echo "ADMIN_PASSWORD=$(head -c 24 /dev/urandom | base64 | tr -dc A-Za-z0-9 | head -c 16)" >> .env
grep -q '^SESSION_SECRET=' .env || echo "SESSION_SECRET=$(head -c 32 /dev/urandom | base64 | tr -dc A-Za-z0-9)" >> .env
mkdir -p data
[ -n "${API_KEY:-}" ] && sed -i "s|^ANTHROPIC_API_KEY=.*|ANTHROPIC_API_KEY=${API_KEY}|" .env

echo "==> pm2"
set -a; . ./.env; set +a
if pm2 describe babel >/dev/null 2>&1; then pm2 restart babel --update-env; else pm2 start server.js --name babel; fi
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null || true

echo "==> Nginx"
block() { cat <<NGX
server {
  listen $1;
  server_name $2;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection \$connection_upgrade;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_read_timeout 3600s;
  }
}
NGX
}
# keep certbot's edits to the domain block if SSL already issued
if [ -n "${DOMAIN:-}" ] && [ -f /etc/nginx/sites-available/babel ] && grep -q "ssl_certificate" /etc/nginx/sites-available/babel && grep -q "$DOMAIN" /etc/nginx/sites-available/babel; then
  echo "   keeping existing SSL config for $DOMAIN"
else
  { echo 'map $http_upgrade $connection_upgrade { default upgrade; '"''"' close; }'
    block 8080 _
    if [ -n "${DOMAIN:-}" ]; then block 80 "$DOMAIN www.$DOMAIN"; fi
  } > /etc/nginx/sites-available/babel
fi
ln -sf /etc/nginx/sites-available/babel /etc/nginx/sites-enabled/babel
nginx -t && systemctl reload nginx
command -v ufw >/dev/null && ufw status | grep -q active && { ufw allow 8080/tcp; ufw allow 80/tcp; ufw allow 443/tcp; } || true

if [ -n "${DOMAIN:-}" ]; then
  echo "==> SSL for $DOMAIN"
  command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
  if [ -n "${EMAIL:-}" ]; then MAILARG=(-m "$EMAIL"); else MAILARG=(--register-unsafely-without-email); fi
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --keep-until-expiring --expand --agree-tos "${MAILARG[@]}" --redirect \
    || echo "!! SSL not issued yet (DNS may still be propagating). Re-run the deploy in a few minutes."
  echo "Done: https://$DOMAIN"
else
  echo "Done: http://$(curl -s ifconfig.me):8080"
fi
