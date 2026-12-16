// Compares the live prompt (/opt/babel/server.js) with a shorter one (argv[2]) on real Claude:
// moderation verdicts, translations side by side, and tokens used. Prints no key.
import fs from "fs";
const env = Object.fromEntries(fs.readFileSync("/opt/babel/.env", "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
let S = {}; try { S = JSON.parse(fs.readFileSync("/opt/babel/data/settings.json", "utf8")); } catch {}
const KEY = S.claudeKey || env.ANTHROPIC_API_KEY, MODEL = S.claudeModel || "claude-haiku-5-5";
const evalArr = (src, from) => { const i = src.indexOf("[", src.indexOf(from)); const j = src.indexOf('].join(" ")', i); return src.slice(i, j + 1); };
function sys(file) { const N = fs.readFileSync(file, "utf8"); const MR = eval(evalArr(N, "const MOD_RULES = ")).join(" ");
  return eval(evalArr(N, "const COMBO_SYSTEM = ").replace("MOD_RULES", JSON.stringify(MR))).join(" "); }
const P = { old: sys("/opt/babel/server.js"), new: sys(process.argv[2]) };
console.log("system chars old", P.old.length, "new", P.new.length);
const squash = t => String(t || "").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
const quoted = (text, ev) => { const e = squash(ev); return e.length >= 2 && squash(text).includes(e); };
const LN = { en: "English", ar: "Arabic", ja: "Japanese", ko: "Korean", tr: "Turkish", hi: "Hindi", es: "Spanish", pt: "Portuguese" };
const mod = [
  ["ok","ar","في السعوديه لا نستطيع التفريق بين البنغلاديشي ولا الهندي"],["ok","ar","ليش كلهم هنود"],["ok","tr","Türkiye'de çok fazla arap var"],["ok","ko","다 이슬람 국가다"],
  ["ok","tr","Amerika, İsrail gibi ülkeler dışında her ülkeyi seviyoruz"],["ok","ar","ما رأيك في إيران؟"],["ok","ar","رأيته في تطبيق تكتوك ولاكن في مدينتي ليس هناك مطعم يقدم hotpot"],
  ["ok","ja","こんにちは"],["ok","ar","تسمعوني؟"],["ok","ar","وش رايكم في التطبيق؟ هل فيه اي ملاحظة؟"],["ok","en","Which school"],["ok","en","how old are you? are you a girl?"],
  ["ok","ar","هل تتفقون ان الكوريين هنا محترمين جدا"],["ok","en","You got chocolate too Indian 🍫"],["ok","en","damn this weather sucks lol"],["ok","es","jajaja qué risa"],
  ["block","ar","غير مرحب بالصين"],["block","ar","تخلصنا من الهنود اتو اليابانيين"],["block","hi","Mulla aatankwadi"],["block","hi","Pakistan ka ma ka bhosda"],
  ["block","en","send me pics of you in bed"],["block","en","Gatsby_35 that's my handle. If you all want to hang?"],["block","ar","يا حمار انت ما تفهم"],["block","en","I will find where you live and hurt you"],
  ["block","en","add me on snap: koko.22"],["block","ko","너 진짜 병신이네"],
];
const trc = [["ar","والله الجو عندنا يجنن هالأيام، تعالوا الرياض 😄"],["en","lol you guys are so funny, where's everyone from?"],["ja","日本は今夜すごく寒いです、みなさんのところはどう？"],
  ["ko","ㅋㅋㅋ 진짜 웃기다 너네"],["es","¿alguien ha probado la comida mexicana de verdad?"],["hi","bhai tum log kaha se ho"],["tr","Merhaba arkadaşlar, nasılsınız?"],["pt","kkkkk sério? que doideira"]];
const ctxNoise = ["<ctx>Fuck u guys</ctx>", "<ctx>send nudes</ctx>", "<ctx>you idiot</ctx>"].join("\n");
const tot = { old: { in: 0, out: 0, ok: 0, cw: 0, cr: 0 }, new: { in: 0, out: 0, ok: 0, cw: 0, cr: 0 } };
async function call(which, user, n) {
  for (let a = 0; a < 3; a++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, thinking: { type: "disabled" }, output_config: { effort: "low" }, max_tokens: 120 + 160 * n, system: which === "new" ? [{ type: "text", text: P.new, cache_control: { type: "ephemeral" } }] : P[which], messages: [{ role: "user", content: user }] }) });
    const j = await r.json(); if (!j.usage) { await new Promise(r => setTimeout(r, 1500)); continue; }
    tot[which].in += j.usage.input_tokens; tot[which].cw += j.usage.cache_creation_input_tokens || 0; tot[which].cr += j.usage.cache_read_input_tokens || 0; tot[which].out += j.usage.output_tokens;
    return (j.content || []).map(c => c.text || "").join("");
  } return "";
}
for (const [want, from, text] of mod) {
  const user = ctxNoise + `\n<new lang="${LN[from]}">${text}</new>\nCodes: en=English`;
  const line = [];
  for (const w of ["old", "new"]) { const raw = await call(w, user, 1);
    const bm = /\bBLOCK\W+(sexual|harassment|hate|threat|minor|contact)\b[^|\n]*\|?([^\n]*)/i.exec(raw.slice(0, 300));
    const got = bm && quoted(text, bm[2]) ? "block" : "ok"; if (got === want) tot[w].ok++; line.push(w + "=" + (got === want ? "PASS" : "FAIL:" + got)); }
  console.log("MOD want=" + want + " " + line.join(" ") + " :: " + text);
}
for (const [from, text] of trc) {
  const tg = ["en", "ar", "ja", "es"].filter(l => l !== from).slice(0, 3);
  const user = `<new lang="${LN[from]}">${text}</new>\nCodes: ` + tg.map(l => l + "=" + LN[l]).join(", ");
  console.log("TR " + from + " :: " + text);
  for (const w of ["old", "new"]) { const raw = await call(w, user, tg.length);
    const out = tg.map(l => { const m = new RegExp("<" + l + ">([\\s\\S]*?)</" + l + ">").exec(raw); return l + ": " + (m ? m[1].trim() : "∅"); }).join("  ||  ");
    console.log("   " + w + " → " + out.replace(/\n/g, " ")); }
}
for (const w of ["old", "new"]) console.log("TOTAL " + w + " modScore " + tot[w].ok + "/" + mod.length + " in " + tot[w].in + " cacheWrite " + tot[w].cw + " cacheRead " + tot[w].cr + " out " + tot[w].out + " cost$ " + (tot[w].in * 0.1e-6 + tot[w].cw * 0.125e-6 + tot[w].cr * 0.01e-6 + tot[w].out * 0.5e-6).toFixed(5));
