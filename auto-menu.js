(function () {
  /* === ДОБАВЛЕНО: языковые кнопки. Больше ничего не тронуто. === */
  const BCP = { uz:"uz", ru:"ru", kz:"kk", kg:"ky", en:"en" };
  const LANGS = [ {code:"uz",label:"O'z"},{code:"ru",label:"Ru"},{code:"kz",label:"Kz"},{code:"kg",label:"Kg"},{code:"en",label:"En"} ];
  const lm = location.pathname.match(/^\/(ru|kz|kg|en)(\/|$)/);
  const CUR = lm ? lm[1] : "uz";
  const BARE = (function(p){ p=p.replace(/\/index\.html?$/i,"/").replace(/\.html?$/i,"").replace(/\/{2,}/g,"/"); if(p.length>1)p=p.replace(/\/+$/,""); return p||"/"; })(lm ? location.pathname.slice(lm[1].length+1)||"/" : location.pathname);
  const LANG_CSS = `.langrow{display:flex;gap:.35rem;flex-wrap:wrap;padding:.5rem .6rem}.langpill{font:600 .72rem/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;color:#8f8f9c;padding:.45rem .6rem;border-radius:8px;border:1px solid rgba(255,255,255,.08)}.langpill:hover{color:#fff;background:rgba(255,255,255,.06)}.langpill.is-active{background:#c8ff3d;color:#0e0e14;border-color:transparent}`;
  function langPills(){ return LANGS.map(function(l){ var on=l.code===CUR; return '<a href="'+(l.code==="uz"?BARE:"/"+l.code+BARE)+'" data-lang="'+l.code+'" hreflang="'+BCP[l.code]+'" class="langpill'+(on?" is-active":"")+'"'+(on?' aria-current="true"':'')+'>'+l.label+'</a>'; }).join(""); }
  function langBlock(){ return '<div class="divider"></div><div class="langrow" role="group" aria-label="Tilni tanlash">'+langPills()+'</div>'; }
  (function injectLight(){
    var nav=document.getElementById("dropdown-menu");
    if(!nav||nav.querySelector("[data-lang]"))return;
    if(!document.getElementById("lang-switch-style")){ var st=document.createElement("style"); st.id="lang-switch-style"; st.textContent="#dropdown-menu .langrow{display:flex;gap:.35rem;flex-wrap:wrap;padding:.6rem .9rem}#dropdown-menu .langpill{font:600 .72rem/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;color:#8f8f9c;padding:.45rem .6rem;border-radius:8px;border:1px solid rgba(255,255,255,.08)}#dropdown-menu .langpill.is-active{background:#c8ff3d;color:#0e0e14;border-color:transparent}"; document.head.appendChild(st); }
    nav.insertAdjacentHTML("beforeend", langBlock());
  })();
  /* === конец добавленного === */

  // На главной страницу не трогаем: там своё меню
  const path = window.location.pathname;
  if (path === "/" || path === "/index.html" || path === "/auth.html" || path.endsWith("/index.html") || path.endsWith("/auth.html")) return;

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
          background: rgba(255,255,255,.15); border: none; border-radius: 12px;
          padding: 10px 12px; cursor: pointer; z-index: 99999;
          box-shadow: 0 4px 12px rgba(0,0,0,.4);
          backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
          transition: .3s; width: 48px; height: 48px;
          display: flex; align-items: center; justify-content: center;
          -webkit-tap-highlight-color: transparent;
        }
        .toggle:hover { background: rgba(255,255,255,.35); transform: scale(1.1); }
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

      <button class="toggle" id="toggle" aria-label="Menyuni ochish"
              aria-expanded="false" aria-controls="menu">
        <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/></svg>
      </button>
      <div class="overlay" id="overlay"></div>
      <nav class="panel" id="menu" aria-label="Asosiy menyu">
        <div class="title">Prank-as</div>
         <a href="https://prank-as.uz">Asosiy sahifa</a>
        <a href="#" id="installAppBtn" hidden>Ilovani o‘rnatish</a>
        <a href="/baholash">Fikr qoldirish</a>
        <a href="https://help.prank-as.uz">Yordam</a>
        <a href="https://old.prank-as.uz">Oldingi saytga qaytish</a>
        <div class="divider"></div>
        <a href="/about">About</a>
        <a href="/contact">Contact</a>
        <a href="/disclaimer">Disclaimer</a>
        <a href="/privacypolicy">Privacy policy</a>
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