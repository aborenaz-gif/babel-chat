// Is a message a quotation of the Quran? Then the filter lets it through untouched.
// quran.txt: one ayah per line (Tanzil text, via the "quran" npm package), reduced to a bare skeleton:
// no diacritics, no alef or hamza forms, ى→ي, ة→ه. A message gets the same treatment, so the
// Uthmani spelling and everyday spelling meet (النَّصَٰرَىٰ and النصارى both become لنصري).
import { readFileSync } from "fs";

const AYAT = readFileSync(new URL("./quran.txt", import.meta.url), "utf8").trim().split("\n").map(l => l.split(" "));
const INDEX = new Map();   // word -> [[ayah, position], ...]
AYAT.forEach((ws, a) => ws.forEach((w, p) => { const b = base(w); let l = INDEX.get(b); if (!l) INDEX.set(b, l = []); l.push([a, p]); }));

export function skeleton(t) {
  t = String(t).replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0670\u0640]/g, "")
    .replace(/[ىئ]/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/[ٱاأإآء]/g, "");
  return t.replace(/[^\u0621-\u064A ]+/g, " ").split(" ").filter(Boolean);
}
// a leading و or ف (and) is often added or left out when quoting from memory
function base(w) { return w.length > 2 && (w[0] === "و" || w[0] === "ف") ? w.slice(1) : w; }

// true when at least 5 Arabic words, and nearly all of them follow one ayah (or two in a row) in order,
// close together: a verse typed from memory with a word or two dropped or changed still counts
export function isQuran(text) {
  const raw = skeleton(text), m = [];
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i];
    if (w === "و" || w === "ف") continue;   // "و النصارى" typed apart
    if (w === "ي" && raw[i + 1]) { m.push(base("ي" + raw[++i])); continue; }   // يا أيها / يا موسى: the mushaf writes them as one word
    m.push(base(w));
  }
  if (m.length < 5) return false;
  const need = Math.ceil(m.length * 0.8), tried = new Set();
  for (let k = 0; k <= m.length - need; k++) {   // start from any of the first words, in case the first is the changed one
    for (const [a, p] of INDEX.get(m[k]) || []) {
      const id = a + ":" + p; if (tried.has(id)) continue; tried.add(id);
      let ws = AYAT[a];   // a quote can run over several short ayat
      for (let n = a + 1; ws.length < p + m.length + 12 && AYAT[n]; n++) ws = ws.concat(AYAT[n]);
      let hit = 1, pos = p + 1, last = p;
      for (let i = k + 1; i < m.length; i++) {
        for (let j = pos; j < Math.min(ws.length, pos + 3); j++) if (base(ws[j]) === m[i]) { hit++; pos = j + 1; last = j; break; }
      }
      if (hit >= need && last - p <= m.length + 3) return true;
    }
  }
  return false;
}
