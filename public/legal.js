// Shared by /terms, /privacy and /contact: language switch (Arabic or English, the site's interface
// languages), theme, and the site footer. Each page holds both texts in <section lang="ar|en">.
(function () {
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const q = new URLSearchParams(location.search).get("lang");
  let ui = q === "ar" || q === "en" ? q : store.get("sa.ui") || ((navigator.language || "").toLowerCase().startsWith("ar") ? "ar" : "en");
  const t = store.get("sa.theme"); if (t) document.documentElement.dataset.theme = t;
  const FOOT = {
    ar: { guides: "أدلة ومقالات", terms: "شروط الاستخدام", privacy: "الخصوصية", contact: "تواصل معنا", home: "الرئيسية", line: "StrangersAbroad · خلك لطيف مع اللي بالطرف الثاني." },
    en: { guides: "Guides", terms: "Terms of use", privacy: "Privacy", contact: "Contact us", home: "Home", line: "StrangersAbroad · be kind to the person on the other side." },
  };
  function apply() {
    document.documentElement.lang = ui; document.documentElement.dir = ui === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-l]").forEach(el => { el.hidden = el.dataset.l !== ui; });
    const tt = document.querySelector(`[data-l="${ui}"] h1`); if (tt) document.title = tt.textContent + " · StrangersAbroad";
    const b = document.getElementById("lb"); if (b) b.textContent = ui === "ar" ? "English" : "عربي";
    const f = document.getElementById("sf");
    if (f) {
      const x = FOOT[ui]; f.textContent = "";
      const nav = document.createElement("nav");
      [["/", x.home], ["/learn", x.guides], ["/terms", x.terms], ["/privacy", x.privacy], ["/contact", x.contact]].forEach(([h, s]) => { const a = document.createElement("a"); a.href = h; a.textContent = s; nav.append(a); });
      f.append(nav, x.line);
    }
  }
  window.LEGAL = { ui: () => ui };
  document.addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("lb");
    if (b) b.onclick = () => { ui = ui === "ar" ? "en" : "ar"; store.set("sa.ui", ui); apply(); };
    apply();
  });
})();
