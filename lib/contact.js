// Detects attempts to share contact details in a chat message.
// Returns { kind, match } or null. kind: email | phone | link | snapchat | instagram | twitter | tiktok | telegram | whatsapp | facebook | discord | social | handle

const DIGITS = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9, "۰": 0, "۱": 1, "۲": 2, "۳": 3, "۴": 4, "۵": 5, "۶": 6, "۷": 7, "۸": 8, "۹": 9 };
const NUMWORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  "صفر": 0, "واحد": 1, "اثنين": 2, "ثنين": 2, "ثلاثه": 3, "ثلاثة": 3, "اربعه": 4, "اربعة": 4, "خمسه": 5, "خمسة": 5, "سته": 6, "ستة": 6, "سبعه": 7, "سبعة": 7, "ثمانيه": 8, "ثمانية": 8, "تسعه": 9, "تسعة": 9 };

// Cyrillic and Greek letters that look Latin ("TwoStrangers.сam" with a Cyrillic с) are read as the Latin ones
const LOOK = { "а": "a", "с": "c", "е": "e", "о": "o", "р": "p", "х": "x", "у": "y", "к": "k", "м": "m", "т": "t", "в": "b", "н": "h", "і": "i", "ј": "j", "ѕ": "s",
  "А": "A", "С": "C", "Е": "E", "О": "O", "Р": "P", "Х": "X", "К": "K", "М": "M", "Т": "T", "В": "B", "Н": "H", "І": "I",
  "ο": "o", "α": "a", "ε": "e", "ι": "i", "κ": "k", "ν": "v", "ρ": "p", "τ": "t", "υ": "u", "χ": "x", "Ο": "O", "Α": "A", "Ε": "E", "Ι": "I", "Κ": "K", "Μ": "M", "Ν": "N", "Ρ": "P", "Τ": "T", "Χ": "X" };
// only inside a word that also has Latin letters, so Russian and Greek text is left alone
const unlook = t => t.replace(/[\p{L}]+/gu, w => /[a-z]/i.test(w) && /[а-яёіјѕα-ωΑ-ΩА-Я]/i.test(w) ? w.replace(/./g, ch => LOOK[ch] || ch) : w);
export function normalize(t) {
  return unlook(t.normalize("NFKC").replace(/[٠-٩۰-۹]/g, d => DIGITS[d]).replace(/[​-‏‪-‮⁦-⁩]/g, ""));
}

const PLATFORMS = [
  ["snapchat", /\b(snap ?chat|snap|sc)\b|سناب|سنابي|سنابك|سنابشات/i],
  ["instagram", /\b(insta(gram)?|ig)\b|انستا|انستغرام|انستقرام|إنستا|انستجرام/i],
  ["twitter", /\b(twitter|tweet|x\.com)\b|تويتر|تويتري|تويترك|منصة ?اكس|حساب ?اكس/i],
  ["tiktok", /\b(tik ?tok)\b|تيك ?توك|تك ?توك/i],
  ["telegram", /\b(telegram|tg|t\.me)\b|تلقرام|تليقرام|تيليجرام|تلغرام|تيليقرام/i],
  ["whatsapp", /\b(whats ?app|wa\.me)\b|واتس|واتساب|وتساب|الوتس/i],
  ["facebook", /\b(facebook|fb|messenger)\b|فيسبوك|فيس ?بوك|ماسنجر/i],
  ["discord", /\b(discord)\b|ديسكورد|دسكورد/i],
  ["social", /\b(kik|wechat|line id|viber|signal|onlyfans|my (acc(ount)?|id|user ?name|handle)|add me|dm me|text me|call me)\b|(?:حسابي|يوزري|اليوزر|ضيفني|اضفني|ضفني|تواصل معي|راسلني|رقمي|جوالي)(?![\u0621-\u064A])|كلمني ع/i],
];

const ASK = /\b(add|follow|dm|pm|send|give|drop|share|id|acc(ount)?|user ?name|handle|name on|bhejo|batao|de do|minta|kasih|ekle|takip|adres\w*|hesab\w*|hesap\w*|kullan\w* ad\w*|cuenta|usuario|conta|compte|추가|아이디)\b|حساب|يوزر|عنوان|معرف|ضيف|اضف|أضف|تابع|عطني|اعطني|ارسل|أرسل|راسل|خاص|حط ل|ابعت|هات/i;
const POSS = String.raw`\b(my|your|ur|tu|mi|seu|meu|ton|mon|dein|mein|senin|benim|apni|apna|aapka)\s+`;
const MINE = /سنابي|سنابك|سنابكم|انستي|انستك|انستاي|انستاك|انستكم|تيكتوكي|تيكتوكك|تويتري|تويترك|واتسي|واتسك|تلقرامي|تلقرامك/;
export function detect(raw, prevDigits = "") {
  const t = normalize(raw);
  // email (also "name at gmail dot com")
  const em = t.match(/[\w.+-]{2,}\s*(@|\(at\)|\[at\]|\bat\b|آت)\s*[\w-]{2,}\s*(\.|\(dot\)|\[dot\]|\bdot\b|دوت)\s*[a-z]{2,}/i);
  if (em && /gmail|hotmail|outlook|yahoo|icloud|live|mail|proton|\.(com|net|org|sa|io|co)\b|@/i.test(em[0])) return { kind: "email", match: em[0] };
  if (/\b(gmail|hotmail|outlook|yahoo|icloud)\b|جيميل|هوتميل/i.test(t)) return { kind: "email", match: t.match(/\b(gmail|hotmail|outlook|yahoo|icloud)\b|جيميل|هوتميل/i)[0] };
  // links, also disguised: "site . com", "site(.)app", "site dot app", "site نقطة كوم", a free host name, or a ?room= query
  const ln = t.match(/\bhttps?:\/\/\S+|\bwww\s*\.\s*\S+|\b[\w-]{2,}\.(com|net|org|me|io|gg|ly|link|sa|co|to|ai|tv|cc|ws|cam|app|live|chat|social|xyz|site|online|club|fun|top|info|biz|dev|page|store|shop|space|pro|vip|icu|cloud|one|website|world|life|lol|wtf|sex|cam|stream|video|tube|zone|today|games?)\b(\/\S*)?/i);
  if (ln) return { kind: "link", match: ln[0] };
  // other chat sites by name ("Visit TwoStrangers", "omegle") are advertising, with or without a dot
  const rival = t.match(/\b(twostrangers|2strangers|4strangers|omegle|ometv|chatroulette|emeraldchat|visit\s+two\s+strangers)\b/i);   // written as one word, so "two strangers met" is still talk
  if (rival) return { kind: "link", match: rival[0] };
  const DOT = String.raw`\s*(?:[.。．·•]|\(\s*\.\s*\)|\[\s*\.\s*\]|\(dot\)|\[dot\]|\bdot\b|دوت|نقطة|نقطه)\s*`;
  const TLD = "com|net|org|io|gg|ly|app|dev|xyz|site|online|link|info|biz|top|club|live|chat|page|store|shop|space|fun|pro|sa|ae|ru|tk|ml|ga|cf|me|co|to|ai|cam|social|vip|icu";
  const HOST = "vercel|netlify|github|gitlab|herokuapp|heroku|ngrok|glitch|onrender|render|replit|repl|pages|web|firebaseapp|surge|railway|fly|carrd|linktr|linktree|bit|tinyurl|discord|t";
  const dl = t.match(new RegExp(String.raw`\b[\w-]{2,}` + DOT + "(" + TLD + String.raw`)\b(\s*[/?#]\S*)?`, "i"));
  // a spaced or spelled dot only counts with a path, a strong TLD, or a known host, so "tired . me too" stays fine
  if (dl && (dl[2] || !/^(me|co|to|ai)$/i.test(dl[1]) || new RegExp("(" + HOST + ")" + DOT + "$", "i").test(dl[0].slice(0, dl[0].length - dl[1].length - (dl[2] || "").length)))) return { kind: "link", match: dl[0] };
  const hostOnly = t.match(new RegExp(String.raw`\b[\w-]{3,}` + DOT + "(" + HOST + String.raw`)\b`, "i"));
  if (hostOnly && !/^(t|web|pages|fly|bit|render|repl)$/i.test(hostOnly[1])) return { kind: "link", match: hostOnly[0] };
  const q = t.match(/[\w.\/-]+\/?\?[\w-]+=\S+/);
  if (q) return { kind: "link", match: q[0] };
  const ak = t.match(/\S+\s*(?:دوت|نقطة|نقطه)\s*(?:كوم|نت|اورق|اب)(?!\p{L})/u);
  if (ak) return { kind: "link", match: ak[0] };
  const tm = t.match(/\b(t|wa)\s*(?:\.|\bdot\b)\s*me\b\S*/i);
  if (tm) return { kind: "link", match: tm[0] };
  // phone: 7+ digits, allowing separators, spelled numbers, or split across recent messages
  let spelled = t.toLowerCase().replace(/[a-z؀-ۿ]+/g, w => (w in NUMWORDS ? String(NUMWORDS[w]) : " " + w + " "));
  const runs = spelled.match(/\+?\d[\d\s().\-_/]{5,}\d/g) || [];
  for (const r of runs) { if (/^\s*\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4}\s*$/.test(r)) continue; const d = r.replace(/\D/g, ""); if (LAUGH(d)) continue; if (d.length >= 7) return { kind: "phone", match: r.trim() }; }
  const digitsNow = spelled.replace(/\D/g, "");
  // only messages that are just a number count ("055", "123 45"); "175cm and 160", "2007년생", "150000원" are talk
  if (digitsNow.length >= 3 && !LAUGH(digitsNow) && (prevDigits + digitsNow).length >= 8 && !/\p{L}{2,}/u.test(spelled.replace(/\d+/g, " "))) return { kind: "phone", match: "(split) " + prevDigits + digitsNow };
  // @handle
  const h = t.match(/(^|\s)@[\w.]{3,}/);
  // platform keywords
  // a platform's name alone is just talk ("I saw it on TikTok"); it is blocked only with a handle, an
  // "add me / your insta" kind of ask, a possessive (سنابي، انستك), or a name-like id after it ("ig: sara_99")
  for (const [kind, re] of PLATFORMS) {
    const m = t.match(re); if (!m) continue;
    const alone = t.replace(re, "").replace(/[\s?!.؟,،:]+/g, "").length <= 2;   // just "Insta?" on its own is an ask
    if (kind === "social" || h || alone || ASK.test(t) || new RegExp(POSS + "(?:" + re.source + ")", "i").test(t) || MINE.test(raw) || MINE.test(t) || new RegExp("(?:" + re.source + String.raw`)\s*[:：\-=]?\s*[\w.]*[_.\d][\w.]*`, "i").test(t))
      return { kind, match: m[0] + (h ? " " + h[0].trim() : "") };
  }
  if (h) return { kind: "handle", match: h[0].trim() };
  return null;
}
// one digit over and over is laughter or emphasis, not a number: Thai "555" (ha ha ha), "5555555", "000"
const LAUGH = d => /^(\d)\1+$/.test(d);
// a platform named in the chat, even harmlessly ("saw it on TikTok"): the next bare username-like word is a handle
export const mentionsPlatform = raw => { const t = normalize(raw); return PLATFORMS.some(([k, re]) => k !== "social" && re.test(t)); };
// one Latin word alone, shaped like a username ("mrtadlsnli", "sara_99"); everyday words and laughter are not
const COMMON = new Set("hello hallo thanks thank thankyou thanx okay okey alright really sorry please where youre whats about maybe nothing someone always never great good night morning welcome bye byee goodbye friend friends brother sister bro bruh dude buddy merhaba selam tamam tamamm evet hayir hayır teşekkürler tesekkurler tesekkur sagol sağol gerçekten nasılsın nasilsin naber gracias hola buenas bueno vale claro amigo amiga merci bonjour salut danke bitte genau grazie ciao ciaoo salam habibi habibti inshallah mashallah wallah wallahi yalla yallah terima kasih makasih bagus sudah belum oke anjay wkwk wkwkwk mantap obrigado obrigada valeu tudo bem saudi egypt turkey india korea japan china france spain italy germany england america brazil mexico canada russia arabic english turkish spanish french german korean japanese chinese indian".split(" "));
export function lonelyHandle(raw) {
  const t = String(raw).trim();
  if (!/^@?[A-Za-z][A-Za-z0-9._]{4,29}$/.test(t)) return false;
  const w = t.toLowerCase().replace(/^@/, "");
  if (/[\d._]/.test(w)) return true;
  if (COMMON.has(w) || COMMON.has(w.replace(/(.)\1+$/, "$1"))) return false;
  if (/^(?:a*h+a+|h*e+h+e*|ha|he|hi|ja|je|ka|xa|lo|wk|k)+[hl]?$/.test(w)) return false;   // haha, hehe, jaja, wkwk, kkkk
  return true;
}
export const digitsOf = raw => { const t = normalize(raw).toLowerCase().replace(/\p{L}+/gu, w => (w in NUMWORDS ? String(NUMWORDS[w]) : " " + w + " ")); return /\p{L}{2,}/u.test(t.replace(/\d+/g, " ")) ? "" : (d => LAUGH(d) ? "" : d)(t.replace(/\D/g, "")); };
