// The /learn guides: English sources in content/learn/*.md, rendered by the server, with every site language
// served at its own address (/learn/<slug> in English, /learn/<lang>/<slug> for the rest).
// A source starts with a small header (title / description / date / tag), then a "---" line, then light markdown.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const SITE = "https://3strangers.social";
const ADS = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1734363681809051" crossorigin="anonymous"></script>';
export const RTL = new Set(["ar", "fa", "ur"]);
export const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// interface words, in English; each language gets its own copy translated once
export const UI_EN = {
  guides: "Guides", start: "Start chatting", minRead: "{n} min read", more: "More guides",
  ctaStrong: "Try it yourself.", ctaText: "Chat with people from other countries, each writing in their own language, translated live.",
  indexTitle: "Guides for chatting across languages",
  indexSub: "Practical guides from the StrangersAbroad team: talking with people from other countries, live translation, culture and staying safe online.",
  indexDesc: "Guides on chatting with people from other countries: live translation, conversation starters, cultures and online safety.",
  faqNote: "Questions about the site itself? Read the FAQ.", faq: "FAQ", home: "Home", terms: "Terms of use", privacy: "Privacy",
  contact: "Contact us", foot: "StrangersAbroad · be kind to the person on the other side.", language: "Language", guide: "Guide",
};

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
}

export function md(text) {   // headings, paragraphs, "- " and "1. " lists, "> " notes, "|" tables
  const out = [], lines = String(text).replace(/\r/g, "").split("\n");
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

const FIRST_BATCH = "2026-12-26";   // the first guides go to every site language
export function loadPosts(dir) {
  return fs.readdirSync(dir).filter(f => f.endsWith(".md")).map(f => {
    const raw = fs.readFileSync(path.join(dir, f), "utf8").replace(/\r/g, "");
    const cut = raw.indexOf("\n---\n");
    const head = Object.fromEntries(raw.slice(0, cut).split("\n").map(l => { const k = l.indexOf(":"); return [l.slice(0, k).trim(), l.slice(k + 1).trim()]; }));
    const body = raw.slice(cut + 5);
    // "langs: ar" limits a guide's translations; guides after the first batch default to Arabic only
    const langs = head.langs ? head.langs.split(",").map(s => s.trim()).filter(Boolean) : (head.date > FIRST_BATCH ? ["ar"] : null);
    return { slug: f.replace(/\.md$/, ""), title: head.title, description: head.description, date: head.date, tag: head.tag || "Guide", body, langs, hash: crypto.createHash("sha1").update(raw).digest("hex").slice(0, 12) };
  }).sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title));
}

// reading time: words, or characters for languages written without spaces
const mins = (body, lang) => Math.max(2, Math.round(/^(zh|ja|th)$/.test(lang) ? body.length / 500 : body.split(/\s+/).filter(Boolean).length / 220));
const fmtDate = (d, lang) => { try { return new Date(d + "T12:00:00Z").toLocaleDateString(lang === "gn" ? "es-PY" : lang, { day: "numeric", month: "long", year: "numeric" }); } catch { return d; } };
const base = lang => lang === "en" ? "/learn" : `/learn/${lang}`;
export const urlOf = (lang, slug) => slug ? `${base(lang)}/${slug}` : base(lang);

// "/learn/<slug>" links inside a guide point to the same language's copy
const localLinks = (html, lang) => lang === "en" ? html : html.replace(/href="\/learn\/([a-z0-9-]{3,})"/g, `href="/learn/${lang}/$1"`);

function shell({ lang, ui, title, description, canonical, alternates, langNames, content, ld }) {
  const alt = alternates.map(a => `<link rel="alternate" hreflang="${a.lang === "gn" ? "gn" : a.lang}" href="${SITE}${a.url}">`).join("\n")
    + (alternates.find(a => a.lang === "en") ? `\n<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.find(a => a.lang === "en").url}">` : "");
  const menu = alternates.length > 1 ? `<label class="lsel"><span>${esc(ui.language)}</span><select onchange="location.href=this.value">${alternates.map(a => `<option value="${a.url}"${a.lang === lang ? " selected" : ""}>${esc(langNames[a.lang] || a.lang)}</option>`).join("")}</select></label>` : "";
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${RTL.has(lang) ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canonical}">
${alt}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="article">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700;800&family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/legal.css">
<link rel="stylesheet" href="/learn.css">
${ADS}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<div class="wrap">
<header><a class="brand" href="/"><img src="/icon.svg" alt="">StrangersAbroad</a><span class="sp"></span>${menu}<a class="pill go" href="/">${esc(ui.start)}</a></header>
<main>
${content}
</main>
<footer class="sf"><nav><a href="/">${esc(ui.home)}</a><a href="${urlOf(lang)}">${esc(ui.guides)}</a><a href="${urlOf(lang, "faq")}">${esc(ui.faq)}</a><a href="/terms">${esc(ui.terms)}</a><a href="/privacy">${esc(ui.privacy)}</a><a href="/contact">${esc(ui.contact)}</a></nav>${esc(ui.foot)}</footer>
</div>
</body>
</html>
`;
}

// posts: this language's guides (each {slug,title,description,tag,body,date}); langsOf(slug) -> languages that have it
export function renderArticle({ lang, ui, post, posts, langsOf, langNames }) {
  const others = posts.filter(o => o.slug !== post.slug && o.slug !== "faq").slice(0, 4);
  const alternates = langsOf(post.slug).map(l => ({ lang: l, url: urlOf(l, post.slug) }));
  const content = `<nav class="crumb"><a href="${urlOf(lang)}">${esc(ui.guides)}</a> › ${esc(post.tag || ui.guide)}</nav>
<article>
<h1>${esc(post.title)}</h1>
<p class="upd">${esc(fmtDate(post.date, lang))} · ${esc(ui.minRead.replace("{n}", mins(post.body, lang)))}</p>
${localLinks(md(post.body), lang)}
</article>
<aside class="cta"><strong>${esc(ui.ctaStrong)}</strong> ${esc(ui.ctaText)} <a href="/">${esc(ui.start)}</a></aside>
<section class="more"><h2>${esc(ui.more)}</h2><ul>${others.map(o => `<li><a href="${urlOf(lang, o.slug)}">${esc(o.title)}</a></li>`).join("")}</ul></section>`;
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description, inLanguage: lang, datePublished: post.date, author: { "@type": "Organization", name: "StrangersAbroad" }, publisher: { "@type": "Organization", name: "StrangersAbroad" }, mainEntityOfPage: SITE + urlOf(lang, post.slug) };
  return shell({ lang, ui, title: `${post.title} · StrangersAbroad`, description: post.description, canonical: urlOf(lang, post.slug), alternates, langNames, content, ld });
}

export function renderIndex({ lang, ui, posts, langs, langNames }) {
  const list = posts.filter(p => p.slug !== "faq");
  const content = `<h1>${esc(ui.indexTitle)}</h1>
<p class="upd">${esc(ui.indexSub)}</p>
<ul class="cards">${list.map(p => `<li><a href="${urlOf(lang, p.slug)}"><span class="tag">${esc(p.tag || ui.guide)}</span><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span><em>${esc(fmtDate(p.date, lang))} · ${esc(ui.minRead.replace("{n}", mins(p.body, lang)))}</em></a></li>`).join("")}</ul>
${posts.some(p => p.slug === "faq") ? `<p class="note"><a href="${urlOf(lang, "faq")}">${esc(ui.faqNote)}</a></p>` : ""}`;
  const alternates = langs.map(l => ({ lang: l, url: urlOf(l) }));
  return shell({ lang, ui, title: `${ui.guides} · StrangersAbroad`, description: ui.indexDesc, canonical: urlOf(lang), alternates, langNames, content });
}

export function sitemap(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`;
}
