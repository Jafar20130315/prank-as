/* inject-lang-switcher.mjs
 * Кнопки языков — внутрь #dropdown-menu, скрипт — перед </body>.
 * Идемпотентно: дубли не плодит, старую отдельную плашку убирает. */

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MENU_MARKER = "<!-- lang-switcher: menu -->";
const SCRIPT_MARKER = "<!-- lang-switcher: script -->";

/* Блок, который ляжет в конец твоего меню — после разделителя. */
const MENU_SNIPPET = `
    ${MENU_MARKER}
    <div class="menu-divider"></div>
    <div class="lang-switch" role="group" aria-label="Tilni tanlash">
      <a href="/"    data-lang="uz" hreflang="uz">O'z</a>
      <a href="/ru/" data-lang="ru" hreflang="ru">Ru</a>
      <a href="/kz/" data-lang="kz" hreflang="kk">Kz</a>
      <a href="/kg/" data-lang="kg" hreflang="ky">Kg</a>
      <a href="/en/" data-lang="en" hreflang="en">En</a>
    </div>
`;

const SCRIPT_SNIPPET = `
${SCRIPT_MARKER}
<script src="/lang-switcher.js" defer></script>
`;

const SKIP_DIRS = new Set([".git", "node_modules", ".wrangler"]);

function walk(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith(".")) continue;
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (!SKIP_DIRS.has(ent.name)) out.push(...walk(full));
    } else if (ent.isFile() && /\.html?$/i.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

/* Убираем прошлую версию: отдельный <nav class="lang-switch"> перед </body>. */
function removeOldInjection(html) {
  return html.replace(
    /<!-- lang-switcher: injected -->\s*<nav class="lang-switch"[\s\S]*?<\/nav>\s*<script src="\/lang-switcher\.js" defer><\/script>\s*/i,
    ""
  );
}

/* Находим именно #dropdown-menu и вставляем перед его закрывающим </nav>.
 * Внутри меню у тебя только div и a — вложенных nav нет, поэтому первый
 * </nav> после открывающего тега и есть нужный. */
function injectMenu(html) {
  if (html.includes(MENU_MARKER)) return html;

  const open = html.match(/<nav\b[^>]*\bid=["']dropdown-menu["'][^>]*>/i);
  if (!open) return html;                       // меню нет — страницу не трогаем

  const afterOpen = open.index + open[0].length;
  const closeRel = html.slice(afterOpen).search(/<\/nav\s*>/i);
  if (closeRel === -1) return html;

  const closeAt = afterOpen + closeRel;
  return html.slice(0, closeAt) + MENU_SNIPPET + html.slice(closeAt);
}

/* Скрипт переключателя — перед </body>, один раз. */
function injectScript(html) {
  if (html.includes(SCRIPT_MARKER) || /src=["']\/lang-switcher\.js["']/i.test(html)) return html;
  const m = html.match(/<\/body\s*>/i);
  if (!m) return html;
  return html.slice(0, m.index) + SCRIPT_SNIPPET + html.slice(m.index);
}

let changed = 0, scanned = 0, noMenu = 0;
for (const file of walk(".")) {
  scanned++;
  const before = readFileSync(file, "utf8");
  let after = removeOldInjection(before);
  after = injectMenu(after);
  after = injectScript(after);

  if (!/<nav\b[^>]*\bid=["']dropdown-menu["']/i.test(after)) noMenu++;

  if (after !== before) {
    writeFileSync(file, after);
    changed++;
    console.log("injected:", file);
  }
}
console.log(`lang-switcher: файлов ${scanned}, обновлено ${changed}, без меню ${noMenu}`);