// Builds the /learn guides from content/learn/*.md into public/learn/*.html, plus sitemap.xml and robots.txt.
// Run: node scripts/build-learn.mjs   (the generated files are committed, so the server needs no build step)
// Each .md starts with a small header:  title: … / description: … / date: YYYY-MM-DD / tag: …   then a "---" line.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SRC = path.join(ROOT, "content/learn"), OUT = path.join(ROOT, "public/learn"), PUB = path.join(ROOT, "public");
const SITE = "https://3strangers.social";
const ADS = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1734363681809051" crossorigin="anonymous"></script>';
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
}

function md(text) {   // headings, paragraphs, "- " and "1. " lists, "> " notes, "|" tables
  const out = [], lines = text.split("\n");
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = /^(#{2,3}) (.+)/.exec(l))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^- /.test(l)) { const it = []; while (i < lines.length && /^- /.test(lines[i])) it.push(`<li>${inline(lines[i++].slice(2))}</li>`); out.push(`<ul>${it.join("")}</ul>`); continue; }
    if (/^\d+\. /.test(l)) { const it = []; while (i < lines.length && /^\d+\. /.test(lines[i])) it.push(`<li>${inline(lines[i++].replace(/^\d+\. /, ""))}</li>`); out.push(`<ol>${it.join("")}</ol>`); continue; }
    if (/^> /.test(l)) { const it = []; while (i < lines.length && /^> /.test(lines[i])) it.push(inline(lines[i++].slice(2))); out.push(`<p class="note">${it.join(" ")}</p>`); continue; }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells);
      out.push(`<div class="tw2"><table><tr>${head.map(h => `<th>${inline(h)}</th>`).join("")}</tr>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</table></div>`);
      continue;
    }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(#{2,3} |- |\d+\. |> |\|)/.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${inline(p.join(" "))}</p>`);
  }
  return out.join("\n");
}

function parse(file) {
  const raw = fs.readFileSync(path.join(SRC, file), "utf8");
  const cut = raw.indexOf("\n---\n");
  const head = Object.fromEntries(raw.slice(0, cut).split("\n").map(l => { const k = l.indexOf(":"); return [l.slice(0, k).trim(), l.slice(k + 1).trim()]; }));
  const body = raw.slice(cut + 5);
  const words = body.split(/\s+/).filter(Boolean).length;
  return { slug: file.replace(/\.md$/, ""), ...head, body, mins: Math.max(2, Math.round(words / 220)) };
}

const fmt = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function page({ title, description, canonical, content, ld }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="article">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700;800&family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/legal.css">
<link rel="stylesheet" href="/learn.css">
${ADS}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ""}
</head>
<body>
<div class="wrap">
<header><a class="brand" href="/"><img src="/icon.svg" alt="">StrangersAbroad</a><span class="sp"></span><a class="pill go" href="/">Start chatting</a></header>
<main>
${content}
</main>
<footer class="sf"><nav><a href="/">Home</a><a href="/learn">Guides</a><a href="/learn/faq">FAQ</a><a href="/terms">Terms of use</a><a href="/privacy">Privacy</a><a href="/contact">Contact us</a></nav>StrangersAbroad · be kind to the person on the other side.</footer>
</div>
</body>
</html>
`;
}

const posts = fs.readdirSync(SRC).filter(f => f.endsWith(".md")).map(parse).sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title));
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".html")) fs.unlinkSync(path.join(OUT, f));

for (const p of posts) {
  const others = posts.filter(o => o.slug !== p.slug && o.slug !== "faq").slice(0, 4);
  const content = `<nav class="crumb"><a href="/learn">Guides</a> › ${esc(p.tag || "Guide")}</nav>
<article>
<h1>${esc(p.title)}</h1>
<p class="upd">${fmt(p.date)} · ${p.mins} min read</p>
${md(p.body)}
</article>
<aside class="cta"><strong>Try it yourself.</strong> Chat with people from other countries, each writing in their own language, translated live. <a href="/">Start chatting</a></aside>
<section class="more"><h2>More guides</h2><ul>${others.map(o => `<li><a href="/learn/${o.slug}">${esc(o.title)}</a></li>`).join("")}</ul></section>`;
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, author: { "@type": "Organization", name: "StrangersAbroad" }, publisher: { "@type": "Organization", name: "StrangersAbroad" }, mainEntityOfPage: `${SITE}/learn/${p.slug}` };
  fs.writeFileSync(path.join(OUT, p.slug + ".html"), page({ title: `${p.title} · StrangersAbroad`, description: p.description, canonical: `/learn/${p.slug}`, content, ld }));
}

const list = posts.filter(p => p.slug !== "faq");
const index = `<h1>Guides for chatting across languages</h1>
<p class="upd">Practical guides from the StrangersAbroad team: talking with people from other countries, live translation, culture and staying safe online.</p>
<ul class="cards">${list.map(p => `<li><a href="/learn/${p.slug}"><span class="tag">${esc(p.tag || "Guide")}</span><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span><em>${fmt(p.date)} · ${p.mins} min read</em></a></li>`).join("")}</ul>
<p class="note">Questions about the site itself? Read the <a href="/learn/faq">FAQ</a>.</p>`;
fs.writeFileSync(path.join(OUT, "index.html"), page({ title: "Guides · StrangersAbroad", description: "Guides on chatting with people from other countries: live translation, conversation starters, cultures and online safety.", canonical: "/learn", content: index }));

const urls = ["/", "/learn", ...posts.map(p => "/learn/" + p.slug), "/terms", "/privacy", "/contact"];
fs.writeFileSync(path.join(PUB, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(PUB, "robots.txt"), `User-agent: *\nDisallow: /admin\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log("built", posts.length, "pages");
