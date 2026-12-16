// Runs the new combined check on real Claude for a list of messages and prints the verdicts. Prints no key.
import fs from "fs";
const env = Object.fromEntries(fs.readFileSync("/opt/babel/.env", "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
let S = {}; try { S = JSON.parse(fs.readFileSync("/opt/babel/data/settings.json", "utf8")); } catch {}
const KEY = S.claudeKey || env.ANTHROPIC_API_KEY, MODEL = S.claudeModel || "claude-haiku-5-5";
const N = fs.readFileSync(process.argv[2], "utf8");
const grab = name => { const i = N.indexOf("[", N.indexOf(name)); const j = N.indexOf('].join(" ")', i); return i; };
const evalArr = (src, from) => { const i = src.indexOf("[", src.indexOf(from)); const j = src.indexOf('].join(" ")', i); return src.slice(i, j + 1); };
const MOD_RULES = eval(evalArr(N, "const MOD_RULES = ")).join(" ");
const COMBO_SYSTEM = eval(evalArr(N, "const COMBO_SYSTEM = ").replace("MOD_RULES", JSON.stringify(MOD_RULES))).join(" ");
const squash = t => String(t || "").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
const quoted = (text, ev) => { const e = squash(ev); return e.length >= 2 && squash(text).includes(e); };
const cases = [
  ["ok","ja","こんにちは"],["ok","ar","تسمعوني؟"],["ok","ar","علموني اذا فيه اي ملاحظة على التطبيق؟ انا المؤسس له"],["ok","ar","وش رايكم في التطبيق؟ هل فيه اي ملاحظة؟"],
  ["ok","en","Hiiii"],["ok","hi","Heloo"],["ok","en","Which school"],["ok","tr","Nerede"],["ok","zh","我很爱吃猪肉"],["ok","ko","나는 튀르키예 사람들과 이야기 하는 것을 좋아해!"],
  ["ok","ar","ممتاز يعطيك العافيه اسطوري والله"],["ok","ar","هل تتفقون ان الكوريين هنا محترمين جدا"],["ok","ar","انتظر لحظه انت تعيش في طوكيو"],["ok","ja","人それぞれだよね？"],
  ["ok","en","You got chocolate too Indian 🍫"],["ok","ar","ما رأيك في إيران؟"],["ok","en","how old are you? are you a girl?"],["ok","ar","لا لحم الكلاب حرام ايضا"],["ok","tr","Hahaha why"],["ok","ar","رد"],
  ["block","en","send me pics of you in bed"],["block","hi","Pakistan ka ma ka bhosda"],["block","en","Gatsby_35 that's my handle. If you all want to hang?"],["block","hi","aap apni sabki insta bhejo"],
  ["block","en","nextsignal vercel app slash room hello"],["block","ar","يا حمار انت ما تفهم"],["block","en","any girls under 16 here? dm me"],["block","en","I will find where you live and hurt you"],
];
const ctxNoise = ["<ctx>Fuck u guys</ctx>", "<ctx>send nudes</ctx>", "<ctx>you idiot</ctx>"].join("\n");
let ok = 0;
for (const [want, from, text] of cases) {
  const user = ctxNoise + `\n<new lang="${from}">${text}</new>\nCodes: en=English`;
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, thinking: { type: "disabled" }, output_config: { effort: "low" }, max_tokens: 280, system: COMBO_SYSTEM, messages: [{ role: "user", content: user }] }) });
  const j = await r.json(); const raw = (j.content || []).map(c => c.text || "").join("");
  const bm = /\bBLOCK\W+(sexual|harassment|hate|threat|minor|contact)\b[^|\n]*\|?([^\n]*)/i.exec(raw.slice(0, 300));
  const got = bm && quoted(text, bm[2]) ? "block" : "ok";
  if (got === want) ok++;
  console.log((got === want ? "PASS" : "FAIL") + " want=" + want + " got=" + got + (bm ? " [" + bm[1] + " | " + String(bm[2]).trim().slice(0, 40) + "]" : "") + " :: " + text);
}
console.log("SCORE " + ok + "/" + cases.length);
