#!/usr/bin/env bash
# Babel - one-shot setup on an Ubuntu DigitalOcean droplet
# Usage:  sudo DOMAIN=chat.example.com API_KEY=sk-ant-xxx bash deploy.sh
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

echo "==> App files -> $APP_DIR"
mkdir -p "$APP_DIR"
cp -r "$SRC"/server.js "$SRC"/package.json "$SRC"/package-lock.json "$SRC"/public "$APP_DIR"/
cd "$APP_DIR"
npm ci --omit=dev
if [ ! -f .env ]; then
  printf "PORT=%s\nANTHROPIC_API_KEY=%s\nTRANSLATE_MODEL=claude-haiku-5-5\n" "$PORT" "${API_KEY:-}" > .env
  chmod 600 .env
fi
[ -n "${API_KEY:-}" ] && sed -i "s|^ANTHROPIC_API_KEY=.*|ANTHROPIC_API_KEY=${API_KEY}|" .env

echo "==> pm2"
set -a; . ./.env; set +a
if pm2 describe babel >/dev/null 2>&1; then pm2 restart babel --update-env; else pm2 start server.js --name babel; fi
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null || true

echo "==> Nginx"
LISTEN=8080; NAME=_
if [ -n "${DOMAIN:-}" ]; then LISTEN=80; NAME="$DOMAIN"; fi
cat > /etc/nginx/sites-available/babel <<NGX
map \$http_upgrade \$connection_upgrade { default upgrade; '' close; }
server {
  listen $LISTEN;
  server_name $NAME;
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
ln -sf /etc/nginx/sites-available/babel /etc/nginx/sites-enabled/babel
nginx -t && systemctl reload nginx
command -v ufw >/dev/null && ufw status | grep -q active && { ufw allow "$LISTEN"/tcp; ufw allow 443/tcp; } || true

if [ -n "${DOMAIN:-}" ]; then
  echo "==> SSL for $DOMAIN"
  command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
  if [ -n "${EMAIL:-}" ]; then MAILARG=(-m "$EMAIL"); else MAILARG=(--register-unsafely-without-email); fi
  certbot --nginx -d "$DOMAIN" --non-interactive --keep-until-expiring --agree-tos "${MAILARG[@]}" --redirect
  echo "Done: https://$DOMAIN"
else
  echo "Done: http://$(curl -s ifconfig.me):8080"
fi
