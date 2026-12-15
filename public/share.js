// Share a chat as an image. window.SHARE.open(ctx) shows a picker with messages already chosen;
// the person can change them, pick square or story, and share or save the picture.
// ctx: { ui, me, items:[{id, mine, cc, lang, text, tr}], country(cc), langName(code), t:{...strings} }
(function () {
  const $ = s => document.querySelector(s);
  const W = 1080;
  let ctx = null, picked = new Set(), fmt = "square", busy = false;

  /* ---------- which messages to start with ---------- */
  function preselect(items) {
    // the latest stretch of chat, up to 5 messages, at least one translated, never only my own
    const last = items.slice(-5);
    if (!last.some(m => !m.mine && m.tr)) { const tr = [...items].reverse().find(m => !m.mine && m.tr); if (tr && !last.includes(tr)) { last.shift(); last.unshift(tr); } }
    return new Set(last.map(m => m.id));
  }

  /* ---------- drawing ---------- */
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  function wrap(g, text, maxW) {
    const words = String(text).split(/(\s+)/), lines = []; let cur = "";
    for (const w of words) {
      const t = cur + w;
      if (g.measureText(t.trim()).width <= maxW || !cur.trim()) { cur = t; continue; }
      lines.push(cur.trim()); cur = w.trimStart();
      while (g.measureText(cur).width > maxW && cur.length > 1) {  // one very long word: cut it
        let k = cur.length; while (k > 1 && g.measureText(cur.slice(0, k)).width > maxW) k--;
        lines.push(cur.slice(0, k)); cur = cur.slice(k);
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines.length ? lines : [""];
  }
  const isRtl = t => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(t) && !/^[^\u0590-\u08ff]*[A-Za-z]/.test(t.trim().slice(0, 1) || "");
  function line(g, text, x, y, rtlLayout) {
    g.save(); g.direction = isRtl(text) ? "rtl" : "ltr"; g.textAlign = rtlLayout ? "right" : "left"; g.fillText(text, x, y); g.restore();
  }
  function rr(g, x, y, w, h, r) {
    const R = typeof r === "number" ? [r, r, r, r] : r; // tl tr br bl
    g.beginPath(); g.moveTo(x + R[0], y); g.lineTo(x + w - R[1], y); g.quadraticCurveTo(x + w, y, x + w, y + R[1]);
    g.lineTo(x + w, y + h - R[2]); g.quadraticCurveTo(x + w, y + h, x + w - R[2], y + h); g.lineTo(x + R[3], y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - R[3]); g.lineTo(x, y + R[0]); g.quadraticCurveTo(x, y, x + R[0], y); g.closePath();
  }
  const COL = ["#e9a23b", "#5b8def", "#e58fb5", "#4fae8a", "#9b7be0", "#e46a5a", "#3fb0c9", "#8a9a3c"];
  const INK = "#3b2f26", MUT = "#8b7d6f", LINE = "#eadfcb", CARD = "#fffaf1", Y = "#f2c14e";
  const FONT = '"Rubik","Figtree",system-ui,sans-serif';

  async function draw(canvas, scaleTry) {
    const H = fmt === "story" ? 1920 : 1080, rtl = ctx.ui === "ar", T = ctx.t;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d"); g.direction = rtl ? "rtl" : "ltr"; g.textBaseline = "alphabetic";
    let items = ctx.items.filter(m => picked.has(m.id));
    const flags = {}; await Promise.all([...new Set(items.map(m => m.cc).filter(Boolean))].map(async cc => { flags[cc] = await img("/flags/" + cc + ".svg"); }));
    const PAD = 72, inner = W - PAD * 2;
    const start = x => rtl ? W - x : x;               // position from the reading start
    // try big type first, shrink until everything fits
    // steps of 0.05 counted as whole numbers, so the smallest size is always reached and drawn
    const MIN = 11;
    for (let k = Math.round((scaleTry || (fmt === "story" ? 1.5 : 1.0)) * 20); k >= MIN; k--) {
      const s = k / 20;
      const fsMain = Math.round(36 * s), fsSub = Math.round(25 * s), fsLab = Math.round(23 * s), padB = Math.round(26 * s), gap = Math.round(22 * s);
      const maxB = inner * 0.86 - padB * 2;
      const blocks = items.map(m => {
        g.font = `600 ${fsMain}px ${FONT}`; const main = wrap(g, m.mine || !m.tr ? m.text : m.tr, maxB);
        g.font = `700 ${fsSub}px ${FONT}`; const labW = g.measureText(T.orig).width + 12; g.font = `400 ${fsSub}px ${FONT}`; const sub = !m.mine && m.tr && m.tr !== m.text ? wrap(g, m.text, maxB - labW) : [];
        g.font = `600 ${fsMain}px ${FONT}`; let w = Math.max(...main.map(l => g.measureText(l).width));
        g.font = `400 ${fsSub}px ${FONT}`; if (sub.length) w = Math.max(w, ...sub.map(l => g.measureText(l).width + labW));
        g.font = `700 ${fsLab}px ${FONT}`; w = Math.max(w, g.measureText(ctx.country(m.cc, m.lang)).width + fsLab * 1.8);
        const h = padB * 2 + fsLab * 1.5 + main.length * fsMain * 1.35 + (sub.length ? 8 + sub.length * fsSub * 1.4 : 0);
        return { m, main, sub, labW, w: Math.min(inner * 0.86, w + padB * 2), h };
      });
      const headH = fmt === "story" ? 150 : 120, footH = fmt === "story" ? 190 : 150;
      const total = blocks.reduce((a, b) => a + b.h, 0) + gap * (blocks.length - 1);
      const room = H - PAD * 2 - headH - footH - 40;
      if (total > room && k > MIN) continue;
      if (total > room && items.length > 1) { items = items.slice(1); k++; continue; }  // still too tall at the smallest size: drop the oldest

      /* background */
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#fbe9c4"); bg.addColorStop(0.45, "#fdf6e9"); bg.addColorStop(1, "#fdf6e9");
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      /* header: logo, name, line, flags */
      const hy = PAD;
      const lx = rtl ? W - PAD - 76 : PAD;
      g.fillStyle = Y; rr(g, lx, hy, 76, 76, 20); g.fill();
      g.fillStyle = INK; rr(g, lx + 14, hy + 16, 36, 28, 7); g.fill();
      g.beginPath(); g.moveTo(lx + 20, hy + 42); g.lineTo(lx + 20, hy + 52); g.lineTo(lx + 30, hy + 44); g.fill();
      g.fillStyle = "#f2b8d2"; g.strokeStyle = INK; g.lineWidth = 4; rr(g, lx + 38, hy + 40, 26, 18, 9); g.fill(); g.stroke();
      g.textAlign = rtl ? "right" : "left"; g.fillStyle = INK;
      const tx = rtl ? lx - 22 : lx + 76 + 22;
      g.save(); g.direction = "ltr"; g.textAlign = rtl ? "right" : "left"; g.font = `800 ${fmt === "story" ? 50 : 42}px "Figtree",${FONT}`; g.fillText("StrangersAbroad", tx, hy + 40); g.restore();
      g.font = `400 ${fmt === "story" ? 30 : 25}px ${FONT}`; g.fillStyle = MUT; g.fillText(T.cardSub, tx, hy + 78);
      const ccs = [...new Set(items.map(m => m.cc).filter(Boolean))].slice(0, 4);
      ccs.forEach((cc, i) => {
        const r = 30, cx = rtl ? PAD + r + i * 44 : W - PAD - r - i * 44, cy = hy + 38;
        g.fillStyle = CARD; g.strokeStyle = COL[i % 8]; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.stroke();
        if (flags[cc]) { g.save(); rr(g, cx - 18, cy - 12, 36, 24, 4); g.clip(); g.drawImage(flags[cc], cx - 18, cy - 12, 36, 24); g.restore(); }
      });
      /* messages, centred in the space left */
      let y = hy + headH + Math.max(20, (room - total) / 2);
      const colOf = new Map(); let ci = 0;
      for (const b of blocks) {
        const m = b.m, mine = m.mine;
        if (!mine && !colOf.has(m.from)) colOf.set(m.from, COL[(ci++ + 1) % 8]);
        const c = mine ? "rgba(59,47,38,.7)" : colOf.get(m.from);
        // others sit at the reading start, mine at the other side, like in the chat
        const atStart = !mine;
        const bx = (atStart !== rtl) ? PAD : W - PAD - b.w;
        g.save(); g.shadowColor = "rgba(59,47,38,.10)"; g.shadowOffsetY = 5; g.shadowBlur = 0;
        g.fillStyle = mine ? Y : CARD;
        const big = 34 * Math.max(0.7, s), small = 10;
        const R = atStart ? (rtl ? [big, small, big, big] : [small, big, big, big]) : (rtl ? [small, big, big, big] : [big, small, big, big]);
        rr(g, bx, y, b.w, b.h, R); g.fill(); g.restore();
        if (!mine) { g.strokeStyle = LINE; g.lineWidth = 2; rr(g, bx, y, b.w, b.h, R); g.stroke();
          g.fillStyle = c; const sx = rtl ? bx + b.w - 8 : bx; g.fillRect(sx, y + 14, 8, b.h - 28); }
        const textX = rtl ? bx + b.w - padB : bx + padB; g.textAlign = rtl ? "right" : "left";
        let ty = y + padB + fsLab;
        // label: flag + country
        const fw = fsLab * 1.35, fh = fsLab * 0.9;
        const fx = rtl ? textX - fw : textX;
        if (m.cc && flags[m.cc]) { g.save(); rr(g, fx, ty - fh + 2, fw, fh, 4); g.clip(); g.drawImage(flags[m.cc], fx, ty - fh + 2, fw, fh); g.restore(); }
        g.font = `700 ${fsLab}px ${FONT}`; g.fillStyle = mine ? "rgba(59,47,38,.7)" : c;
        g.fillText(ctx.country(m.cc, m.lang), rtl ? fx - 10 : fx + fw + 10, ty);
        ty += fsLab * 0.5;
        g.font = `600 ${fsMain}px ${FONT}`; g.fillStyle = INK;
        for (const l of b.main) { ty += fsMain * 1.35; line(g, l, textX, ty - fsMain * 0.3, rtl); }
        if (b.sub.length) { ty += 8;
          b.sub.forEach((l, i) => { ty += fsSub * 1.4;
            if (i === 0) { g.font = `700 ${fsSub}px ${FONT}`; g.fillStyle = c; line(g, T.orig, textX, ty - fsSub * 0.35, rtl); }
            g.font = `400 ${fsSub}px ${FONT}`; g.fillStyle = MUT; line(g, l, rtl ? textX - b.labW : textX + b.labW, ty - fsSub * 0.35, rtl); }); }
        y += b.h + gap;
      }
      /* footer */
      const fy = H - PAD - footH + 30;
      g.strokeStyle = LINE; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(PAD, fy); g.lineTo(W - PAD, fy); g.stroke(); g.setLineDash([]);
      const url = "3strangers.social";
      g.save(); g.direction = "ltr"; g.font = `700 ${fmt === "story" ? 44 : 34}px "Figtree",${FONT}`;
      const uw = g.measureText(url).width + 64, uh = fmt === "story" ? 88 : 72, ux = rtl ? PAD : W - PAD - uw, uy = fy + (footH - 30 - uh) / 2 + 10;
      g.fillStyle = INK; rr(g, ux, uy, uw, uh, uh / 2); g.fill(); g.fillStyle = "#fdf6e9"; g.textAlign = "center"; g.fillText(url, ux + uw / 2, uy + uh / 2 + (fmt === "story" ? 15 : 12)); g.restore();
      g.textAlign = rtl ? "right" : "left"; g.fillStyle = INK;
      const ttx = rtl ? W - PAD : PAD, fs1 = fmt === "story" ? 40 : 30;
      g.font = `400 ${fs1}px ${FONT}`; g.fillText(T.cardTag1, ttx, uy + uh / 2 - 4);
      g.font = `700 ${fs1}px ${FONT}`; g.fillText(T.cardTag2, ttx, uy + uh / 2 + fs1 + 2);
      return items.length;
    }
    return items.length;
  }

  /* ---------- picker ---------- */
  function renderList() {
    const L = $("#shList"); const top = L.closest(".shbody").scrollTop; L.textContent = "";
    // newest first, so the chosen messages are the first thing you see
    [...ctx.items].reverse().forEach(m => {
      const on = picked.has(m.id);
      const b = document.createElement("button"); b.type = "button"; b.className = "shm" + (m.mine ? " mine" : "") + (on ? " sel" : ""); b.setAttribute("aria-pressed", String(on));
      const tick = document.createElement("span"); tick.className = "tk"; tick.innerHTML = on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>' : "";
      const body = document.createElement("span"); body.className = "shb";
      const who = document.createElement("span"); who.className = "shw"; who.textContent = m.mine ? ctx.t.you : ctx.country(m.cc, m.lang);
      const t1 = document.createElement("span"); t1.className = "sh1"; t1.dir = "auto"; t1.textContent = m.mine || !m.tr ? m.text : m.tr;
      body.append(who, t1);
      if (!m.mine && m.tr && m.tr !== m.text) { const t2 = document.createElement("span"); t2.className = "sh2"; t2.dir = "auto"; t2.textContent = m.text; body.append(t2); }
      b.append(tick, body);
      b.onclick = () => { if (picked.has(m.id)) picked.delete(m.id); else if (picked.size < 8) picked.add(m.id); renderList(); preview(); };
      L.append(b);
    });
    L.closest(".shbody").scrollTop = top;
    $("#shCount").textContent = ctx.t.shCount.replace("{n}", picked.size);
    $("#shGo").disabled = picked.size < 1;
  }
  let pv = 0;
  async function preview() { const n = ++pv; const c = document.createElement("canvas"); const got = await draw(c); if (n !== pv) return;
    $("#shNote").textContent = got < picked.size ? ctx.t.shFit.replace("{n}", got) : (ctx.items.length < 2 ? ctx.t.shFew : ""); const p = $("#shPrev"); p.textContent = ""; c.className = fmt; p.append(c); }
  async function go() {
    if (busy || !picked.size) return; busy = true; const btn = $("#shGo"); btn.disabled = true;
    try {
      const c = document.createElement("canvas"); await draw(c);
      const blob = await new Promise(r => c.toBlob(r, "image/png"));
      const file = new File([blob], "3strangers-chat.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text: ctx.t.shareText + " https://3strangers.social" }); } catch (e) { if (e && e.name !== "AbortError") throw e; }
      } else {
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "3strangers-chat.png"; document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); $("#shNote").textContent = ctx.t.shSaved;
      }
    } catch (e) { $("#shNote").textContent = ctx.t.shFail; }
    busy = false; btn.disabled = false;
  }
  function open(c) {
    ctx = c; picked = preselect(c.items);
    const T = c.t; $("#shT").textContent = T.shT; $("#shGo").textContent = T.shGo; $("#shSq").textContent = T.shSq; $("#shSt").textContent = T.shSt; $("#shX").setAttribute("aria-label", T.repCancel); $("#shNote").textContent = c.items.length < 2 ? T.shFew : "";
    const setFmt = f => { fmt = f; $("#shSq").setAttribute("aria-pressed", String(f === "square")); $("#shSt").setAttribute("aria-pressed", String(f === "story")); preview(); };
    $("#shSq").onclick = () => setFmt("square"); $("#shSt").onclick = () => setFmt("story"); $("#shGo").onclick = go; $("#shX").onclick = () => $("#shDlg").close();
    renderList(); setFmt(fmt);
    try { $("#shDlg").showModal(); } catch (e) { $("#shDlg").setAttribute("open", ""); }
  }
  window.SHARE = { open, draw: (canvas, c, ids, f) => { ctx = c; picked = new Set(ids); fmt = f || "square"; return draw(canvas); } };
})();
