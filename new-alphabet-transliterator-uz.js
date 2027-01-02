(function () {
  "use strict";

  // /ru, /kz, /kg, /en sahifalariga tegmaymiz (aks holda inglizcha "sh", "ch" buziladi)
  if (/^\/(ru|kz|kg|en)(\/|$)/.test(location.pathname)) return;

  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA"]);
  const ATTRS = ["placeholder", "title", "alt", "aria-label"];
  const OPTIONS = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS
  };
  const watched = new WeakSet();

  function convert(text) {
    return text
      .replace(/O['‘’ʻʼ`´]/g, "Ö")
      .replace(/o['‘’ʻʼ`´]/g, "ö")
      .replace(/G['‘’ʻʼ`´]/g, "Ğ")
      .replace(/g['‘’ʻʼ`´]/g, "ğ")
      .replace(/S[hH]/g, "Ş")
      .replace(/sh/g, "ş")
      .replace(/C[hH]/g, "Ç")
      .replace(/ch/g, "ç");
  }

  function process(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentNode && SKIP.has(node.parentNode.nodeName)) return;
      const next = convert(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      if (SKIP.has(node.nodeName)) return;
      for (const name of ATTRS) {
        const value = node.getAttribute(name);
        if (value === null) continue;
        const next = convert(value);
        if (next !== value) node.setAttribute(name, next);
      }
      if (node.shadowRoot) watch(node.shadowRoot); // menyu shu yerda
    }

    node.childNodes.forEach(process);
  }

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "childList") m.addedNodes.forEach(process);
      else process(m.target);
    }
  });

  function watch(root) {
    if (watched.has(root)) return;
    watched.add(root);
    observer.observe(root, OPTIONS);
    process(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => watch(document.body));
  } else {
    watch(document.body);
  }
})();
