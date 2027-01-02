(function () {
  /* === РЕЖИМ ПРИЛОЖЕНИЯ ===
     Воркер отдаёт ссылки с ?isthisapp=true. В WebView меню не нужно,
     поэтому выходим до всей инициализации: ни кнопки-гамбургера,
     ни панели, ни языковых пилюль, ни слушателей установки PWA. */
  if (new URLSearchParams(location.search).get("isthisapp") === "true") return;

  /* === ДОБАВЛЕНО: языковые кнопки. === */
  const BCP = { uz:"uz", ru:"ru", kz:"kk", kg:"ky", en:"en" };
  const LANGS = [ {code:"uz",label:"O'z"},{code:"ru",label:"Ru"},{code:"kz",label:"Kz"},{code:"kg",label:"Kg"},{code:"en",label:"En"} ];
  const lm = location.pathname.match(/^\/(ru|kz|kg|en)(\/|$)/);
  const CUR = lm ? lm[1] : "uz";
  const BARE = (function(p){ p=p.replace(/\/index\.html?$/i,"/").replace(/\.html?$/i,"").replace(/\/{2,}/g,"/"); if(p.length>1)p=p.replace(/\/+$/,""); return p||"/"; })(lm ? location.pathname.slice(lm[1].length+1)||"/" : location.pathname);

  /* === ПЕРЕВОДЫ МЕНЮ ===
     Текст меню создаётся скриптом (Shadow DOM), поэтому воркер его не видит — переводы лежат здесь.
     uz = исходные строки ниже в шаблоне (если ключа нет — покажется оригинал). */
  const I18N = {
    ru: { toggle:"Открыть меню", menu:"Главное меню", home:"Главная", install:"Установить приложение", feedback:"Оставить отзыв", help:"Помощь", old:"Вернуться на старый сайт", about:"О нас", contact:"Контакты", disclaimer:"Отказ от ответственности", privacy:"Политика конфиденциальности", lang:"Выбор языка" },
    kz: { toggle:"Мәзірді ашу", menu:"Негізгі мәзір", home:"Басты бет", install:"Қолданбаны орнату", feedback:"Пікір қалдыру", help:"Көмек", old:"Ескі сайтқа оралу", about:"Біз туралы", contact:"Байланыс", disclaimer:"Жауапкершіліктен бас тарту", privacy:"Құпиялылық саясаты", lang:"Тілді таңдау" },
    kg: { toggle:"Менюну ачуу", menu:"Башкы меню", home:"Башкы бет", install:"Колдонмону орнотуу", feedback:"Пикир калтыруу", help:"Жардам", old:"Эски сайтка кайтуу", about:"Биз жөнүндө", contact:"Байланыш", disclaimer:"Жоопкерчиликтен баш тартуу", privacy:"Купуялуулук саясаты", lang:"Тилди тандоо" },
    en: { toggle:"Open menu", menu:"Main menu", home:"Home", install:"Install the app", feedback:"Leave feedback", help:"Help", old:"Back to the old site", about:"About", contact:"Contact", disclaimer:"Disclaimer", privacy:"Privacy policy", lang:"Choose language" }
  };
  const t = (key, uz) => (I18N[CUR] && I18N[CUR][key]) || uz;
  // Внутренние ссылки меню ведут на ту же языковую версию: /about → /ru/about
  const loc = (p) => (CUR === "uz" ? p : "/" + CUR + p);
  const HOME = CUR === "uz" ? "https://prank-as.uz" : "/" + CUR + "/";

  const LANG_CSS = `.langrow{display:flex;gap:.35rem;flex-wrap:wrap;padding:.5rem .6rem}.langpill{font:600 .72rem/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;color:#8f8f9c;padding:.45rem .6rem;border-radius:8px;border:1px solid rgba(255,255,255,.08)}.langpill:hover{color:#fff;background:rgba(255,255,255,.06)}.langpill.is-active{background:#c8ff3d;color:#0e0e14;border-color:transparent}`;
  function langPills(){ return LANGS.map(function(l){ var on=l.code===CUR; return '<a href="'+(l.code==="uz"?BARE:"/"+l.code+BARE)+'" data-lang="'+l.code+'" hreflang="'+BCP[l.code]+'" class="langpill'+(on?" is-active":"")+'"'+(on?' aria-current="true"':'')+'>'+l.label+'</a>'; }).join(""); }
  function langBlock(){ return '<div class="divider"></div><div class="langrow" role="group" aria-label="'+t("lang","Tilni tanlash")+'">'+langPills()+'</div>'; }
  (function injectLight(){
    var nav=document.getElementById("dropdown-menu");
    if(!nav)return;
    var ex=nav.querySelectorAll("[data-lang]");
    if(ex.length){ ex.forEach(function(a){ var on=a.getAttribute("data-lang")===CUR; a.classList.toggle("is-active",on); if(on)a.setAttribute("aria-current","true"); else a.removeAttribute("aria-current"); }); return; }
    if(!document.getElementById("lang-switch-style")){ var st=document.createElement("style"); st.id="lang-switch-style"; st.textContent="#dropdown-menu .langrow{display:flex;gap:.35rem;flex-wrap:wrap;padding:.6rem .9rem}#dropdown-menu .langpill{font:600 .72rem/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;color:#8f8f9c;padding:.45rem .6rem;border-radius:8px;border:1px solid rgba(255,255,255,.08)}#dropdown-menu .langpill.is-active{background:#c8ff3d;color:#0e0e14;border-color:transparent}"; document.head.appendChild(st); }
    nav.insertAdjacentHTML("beforeend", langBlock());
  })();
  /* === конец добавленного === */

  // На главной и на странице входа не трогаем: там своё меню.
  // Раньше сравнивался path, и на /ru/ (главная по-русски) появлялось второе меню — теперь BARE без языкового префикса.
  if (BARE === "/" || BARE === "/auth") return;

  // Установка приложения (PWA)
  let deferredPrompt = window.__deferredInstallPrompt || null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    window.__deferredInstallPrompt = e;
    const btn = document.querySelector("auto-menu-element");
    if (btn && btn.showInstall) btn.showInstall();
  });

  class AutoMenu extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
      this.render();
    }

    showInstall() {
      const el = this.shadowRoot && this.shadowRoot.getElementById("installAppBtn");
      if (el) el.hidden = false;
    }

    render() {
      this.shadowRoot.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; }

                .toggle {
          position: fixed; top: 15px; left: 15px;
          background: rgba(20,20,20,.88); border: 1px solid rgba(255,255,255,.35);
          border-radius: 12px; padding: 10px 12px; cursor: pointer; z-index: 99999;
          box-shadow: 0 4px 12px rgba(0,0,0,.35);
          backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
          transition: .3s; width: 48px; height: 48px;
          display: flex; align-items: center; justify-content: center;
          -webkit-tap-highlight-color: transparent;
        }
        .toggle:hover { background: #141414; transform: scale(1.1); }
        .toggle svg { width: 26px; height: 26px; }

        .overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,.55);
          backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
          opacity: 0; visibility: hidden;
          transition: opacity .3s ease, visibility 0s linear .3s;
          z-index: 100010;
        }
        .overlay.show { opacity: 1; visibility: visible; transition: opacity .3s ease; }

        .panel {
          position: fixed; top: 0; left: 0; height: 100vh; height: 100dvh;
          width: 80%; max-width: 300px;
          background: rgba(20,20,20,.97);
          backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          border-right: 1px solid rgba(255,255,255,.08);
          box-shadow: 8px 0 30px rgba(0,0,0,.6);
          padding: calc(20px + env(safe-area-inset-top,0px)) 14px calc(20px + env(safe-area-inset-bottom,0px));
          display: flex; flex-direction: column; gap: 4px;
          overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
          transform: translateX(-100%); visibility: hidden;
          transition: transform .3s cubic-bezier(.25,1,.5,1), visibility 0s linear .3s;
          z-index: 100011;
          font-family: 'Poppins', 'Segoe UI', Roboto, Arial, sans-serif;
        }
        .panel.show { transform: translateX(0); visibility: visible;
          transition: transform .3s cubic-bezier(.25,1,.5,1); }

        .title {
          color: #fff; font-size: 20px; font-weight: 700;
          padding: 4px 12px 14px; margin-bottom: 6px;
          border-bottom: 1px solid rgba(255,255,255,.1);
        }
        .panel a {
          color: #fff; font-weight: 600; font-size: 15px; text-decoration: none;
          padding: 13px 12px; border-radius: 10px; transition: background .2s;
          -webkit-tap-highlight-color: transparent;
        }
        .panel a[hidden] { display: none; }
        .panel a:hover, .panel a:focus-visible { background: rgba(255,255,255,.12); outline: none; }
        .divider { height: 1px; background: rgba(255,255,255,.1); margin: 8px 6px; flex-shrink: 0; }

        @media (prefers-reduced-motion: reduce) { .panel, .overlay { transition: none; } }
        ${LANG_CSS}
      </style>

      <button class="toggle" id="toggle" aria-label="${t("toggle", "Menyuni ochish")}"
              aria-expanded="false" aria-controls="menu">
        <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/></svg>
      </button>
      <div class="overlay" id="overlay"></div>
      <nav class="panel" id="menu" aria-label="${t("menu", "Asosiy menyu")}">
        <div class="title">Prank-as</div>
        <a href="${HOME}">${t("home", "Asosiy sahifa")}</a>
        <a href="#" id="installAppBtn" hidden>${t("install", "Ilovani o‘rnatish")}</a>
        <a href="${loc("/baholash")}">${t("feedback", "Fikr qoldirish")}</a>
        <a href="https://help.prank-as.uz">${t("help", "Yordam")}</a>
        <a href="https://old.prank-as.uz">${t("old", "Oldingi saytga qaytish")}</a>
        <div class="divider"></div>
        <a href="${loc("/about")}">${t("about", "About")}</a>
        <a href="${loc("/contact")}">${t("contact", "Contact")}</a>
        <a href="${loc("/disclaimer")}">${t("disclaimer", "Disclaimer")}</a>
        <a href="${loc("/privacypolicy")}">${t("privacy", "Privacy policy")}</a>
        ${langBlock()}
      </nav>`;

      const root = this.shadowRoot;
      const toggle = root.getElementById("toggle");
      const overlay = root.getElementById("overlay");
      const menu = root.getElementById("menu");
      const install = root.getElementById("installAppBtn");

      const setOpen = (open) => {
        menu.classList.toggle("show", open);
        overlay.classList.toggle("show", open);
        toggle.setAttribute("aria-expanded", String(open));
        // блокировка прокрутки страницы, пока меню открыто
        document.documentElement.style.overflow = open ? "hidden" : "";
      };

      toggle.addEventListener("click", () => setOpen(!menu.classList.contains("show")));
      overlay.addEventListener("click", () => setOpen(false));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
      });

      // Кнопка установки: видна только если браузер готов предложить установку
      if (deferredPrompt) install.hidden = false;
      install.addEventListener("click", (e) => {
        e.preventDefault();
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt = null;
          window.__deferredInstallPrompt = null;
          install.hidden = true;
        }
        setOpen(false);
      });
      window.addEventListener("appinstalled", () => { install.hidden = true; });
    }
  }

  if (!customElements.get("auto-menu-element")) {
    customElements.define("auto-menu-element", AutoMenu);
  }

  // Защита от дублей: если меню уже есть, второе не добавляем
  if (!document.querySelector("auto-menu-element")) {
    document.body.appendChild(document.createElement("auto-menu-element"));
  }
})();
