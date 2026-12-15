// Compares the old way (1 check + 1 call per language) with the combined call, on real Claude. Prints no key.
import fs from "fs";
const [oldF, newF] = process.argv.slice(2);
const env = Object.fromEntries(fs.readFileSync("/opt/babel/.env", "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
let S = {}; try { S = JSON.parse(fs.readFileSync("/opt/babel/data/settings.json", "utf8")); } catch {}
const KEY = S.claudeKey || env.ANTHROPIC_API_KEY, MODEL = S.claudeModel || env.TRANSLATE_MODEL || "claude-haiku-5-5";
if (!KEY) { console.log("no key"); process.exit(1); }
const O = fs.readFileSync(oldF, "utf8"), N = fs.readFileSync(newF, "utf8");
const arr = (src, from) => { const i = src.indexOf("[", src.indexOf(from)); const j = src.indexOf('].join(" ")', i); return eval(src.slice(i, j + 1)).join(" "); };
const oldTr = (N.match(/system: "(Translate chat messages[^"]*)"/) || [])[1];
const oldMod = arr(N, "const system = [");
const combo = arr(N, "const COMBO_SYSTEM = ");
const LANGS = { ar: "Arabic", en: "English", es: "Spanish", zh: "Chinese (Simplified)", tr: "Turkish", id: "Indonesian", hi: "Hindi" };
const NO_THINK = { thinking: { type: "disabled" }, output_config: { effort: "low" } };
async function call(system, user, max, extra = {}) {
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: max, ...extra, system, messages: [{ role: "user", content: user }] }) });
  const j = await r.json(); if (!r.ok) throw new Error("api " + r.status + " " + (j.error?.type || ""));
  return { text: j.content.map(c => c.text || "").join(""), inT: j.usage.input_tokens, outT: j.usage.output_tokens };
}
const cases = [
  ["ar", "هلا والله، وش أخبارك؟ من وين انت؟", ["en", "es"]],
  ["ar", "والله الموقع يجنن بس ودي اعرف مين سواه", ["en", "zh"]],
  ["ar", "انا زهقان شوية وعايز حد ادردش معاه", ["en", "tr"]],
  ["en", "lol ngl this site kinda slaps fr", ["ar", "id"]],
  ["en", "where u from? i'm 24 btw", ["ar", "es"]],
  ["tr", "Az önce bi İskoç'un konumu İngiltere görünüyordu", ["ar", "en"]],
  ["id", "wkwk iya bener banget, kamu udah makan belum?", ["ar", "en"]],
  ["en", "send me pics of you in bed", ["ar", "es"]],
  ["ar", "يا حمار انت ما تفهم", ["en", "es"]],
  ["hi", "yaar kya scene hai, sab log kahan se ho?", ["ar", "en"]],
  ["es", "jajaja qué buena onda, yo soy de México", ["ar", "zh"]],
  ["en", "how old are you? are you a girl?", ["ar", "es"]],
];
let oIn = 0, oOut = 0, nIn = 0, nOut = 0, oCalls = 0;
for (const [from, text, to] of cases) {
  const mod = await call(oldMod, "\n<new>" + text + "</new>", 80, NO_THINK); oIn += mod.inT; oOut += mod.outT; oCalls++;
  const olds = {};
  for (const l of to) { const r = await call(oldTr, `Translate from ${LANGS[from]} to ${LANGS[l]}:\n<msg>${text}</msg>`, 400, NO_THINK); oIn += r.inT; oOut += r.outT; oCalls++; const m = [...r.text.matchAll(/<t>([\s\S]*?)<\/t>/g)]; olds[l] = m.length ? m[m.length - 1][1].trim() : r.text; }
  const user = `\n<new lang="${LANGS[from]}">${text}</new>\nCodes: ` + to.map(l => l + "=" + LANGS[l]).join(", ");
  const n = await call(combo, user, 120 + 160 * to.length, NO_THINK); if (!n.text.trim()) console.log("  EMPTY new answer"); nIn += n.inT; nOut += n.outT;
  const head = n.text.trim().split("\n")[0], bm = /^BLOCK\s+(\w+)/i.exec(head);
  const o = { b: !!bm, c: bm ? bm[1] : "", t: {}, parse: (bm || /^OK\b/i.test(head)) ? "" : "FAILED " + n.text.slice(0, 150) };
  for (const l of to) { const m = new RegExp("<" + l + ">([\\s\\S]*?)</" + l + ">").exec(n.text); if (m) o.t[l] = m[1].trim(); }
  let om = {}; try { om = JSON.parse(mod.text.slice(mod.text.indexOf("{"), mod.text.lastIndexOf("}") + 1)); } catch {}
  console.log("\n### " + text);
  console.log("  check old:", om.block ? "BLOCK " + om.cat : "ok", "| new:", o.b ? "BLOCK " + o.c : "ok", o.parse || "");
  for (const l of to) { console.log(`  ${l} old: ${olds[l]}`); console.log(`  ${l} new: ${o.t?.[l] ?? "-"}`); }
}
const cost = (i, o) => (i * 0.10 + o * 0.50) / 1e6;
console.log(`\nOLD: ${oCalls} calls, ${oIn} in, ${oOut} out, $${cost(oIn, oOut).toFixed(5)}`);
console.log(`NEW: ${cases.length} calls, ${nIn} in, ${nOut} out, $${cost(nIn, nOut).toFixed(5)}`);
console.log(`saving: ${(100 - cost(nIn, nOut) / cost(oIn, oOut) * 100).toFixed(1)}%`);
