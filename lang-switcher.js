/* prank-as.uz · переключатель языка. Без зависимостей.
 * Ищет элементы с data-lang="uz|ru|kz|kg|en", вешает на них клики,
 * запоминает выбор посетителя и заранее «греет» кэш при наведении. */
(() => {
  "use strict";

  const TARGETS = ["ru", "kz", "kg", "en"];
  const SITE = "https://prank-as.uz";
  const STORE = "prankas:lang";   // ключ в localStorage
  const COOKIE = "prankas_lang";  // имя куки

  const path = location.pathname;
  const m = path.match(/^\/(ru|kz|kg|en)(\/|$)/);
  const current = m ? m[1] : "uz";          // на каком языке мы сейчас
  const bare = normalize(m ? path.slice(m[1].length + 1) || "/" : path); // путь без языка

  let routes = null, routesPromise = null;
  const warmed = new Set();

  // "/blog/index.html" → "/blog", "/prank-2.html" → "/prank-2"
  function normalize(p) {
    p = p.replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "").replace(/\/{2,}/g, "/");
    return (p.length > 1 ? p.replace(/\/+$/, "") : p) || "/";
  }

  // Подтягиваем список маршрутов, чтобы знать, какие страницы переведены.
  function loadRoutes() {
    if (!routesPromise) {
      routesPromise = fetch("/routes.json", { headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (routes = j))
        .catch(() => null);
    }
    return routesPromise;
  }

  // Куда ведём пользователя. Если перевода страницы нет — на узбекский оригинал.
  function targetFor(lang) {
    if (lang === "uz") return bare;
    if (!routes || !Array.isArray(routes[lang]) || !routes[lang].includes(bare)) return SITE + bare;
    return bare === "/" ? `/${lang}/` : `/${lang}${bare}`;
  }

  function remember(lang) {
    try { localStorage.setItem(STORE, lang); } catch {}
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }

  async function go(lang) {
    if (lang !== "uz" && !TARGETS.includes(lang)) return;
    remember(lang);
    if (!routes) await loadRoutes();
    location.assign(targetFor(lang));
  }

  // Перехватываем клик РАНЬШЕ обработчиков меню (capture = true).
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-lang]");
  if (!el) return;                 // чужие кнопки не трогаем
  e.preventDefault();
  e.stopImmediatePropagation();    // менюшный JS не вмешается
  if (el.dataset.lang !== current) go(el.dataset.lang);
}, true);

  // При наведении заранее загружаем страницу — клик откроется мгновенно.
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest?.("[data-lang]");
    if (!el || navigator.connection?.saveData) return;
    const lang = el.dataset.lang;
    if (lang === current || warmed.has(lang)) return;
    warmed.add(lang);
    loadRoutes().then(() => {
      const t = targetFor(lang);
      if (t.startsWith("/")) fetch(t, { priority: "low" }).catch(() => {});
    });
  });

  // Подсветка активного языка.
  function paint() {
    document.documentElement.dataset.lang = current;
    for (const el of document.querySelectorAll("[data-lang]")) {
      const on = el.dataset.lang === current;
      el.classList.toggle("is-active", on);
      if (on) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    }
  }
  paint();
  if (current !== "uz") remember(current);

  window.PrankAsLang = { current, go, targetFor, loadRoutes };
})();