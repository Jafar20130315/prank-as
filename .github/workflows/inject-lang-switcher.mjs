/* inject-lang-switcher.mjs
 * Третья авто-вставка: переключатель языков перед </body>.
 * Идемпотентно: повторный запуск не плодит дубли. */

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MARKER = "<!-- lang-switcher: injected -->";

const SNIPPET = `${MARKER}
<nav class="lang-switch" aria-label="Tilni tanlash">
  <a href="/"     data-lang="uz" hreflang="uz">O'z</a>
  <a href="/ru/"  data-lang="ru" hreflang="ru">Ru</a>
  <a href="/kz/"  data-lang="kz" hreflang="kk">Kz</a>
  <a href="/kg/"  data-lang="kg" hreflang="ky">Kg</a>
  <a href="/en/"  data-lang="en" hreflang="en">En</a>
</nav>
<script src="/lang-switcher.js" defer></script>
`;

const SKIP_DIRS = new Set([".git", "node_modules", ".wrangler"]);

function walk(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith(".")) continue;              // .git, .github и прочие служебные
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (!SKIP_DIRS.has(ent.name)) out.push(...walk(full));
    } else if (ent.isFile() && /\.html?$/i.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

function inject(html) {
  // Уже есть (по маркеру или по классу) — не трогаем.
  if (html.includes(MARKER) || /class=["']lang-switch["']/i.test(html)) return html;

  const m = html.match(/<\/body\s*>/i);
  if (!m) return html;                                   // нет </body> — файл не ломаем

  return html.slice(0, m.index) + SNIPPET + html.slice(m.index);
}

let changed = 0, scanned = 0;
for (const file of walk(".")) {
  scanned++;
  const before = readFileSync(file, "utf8");
  const after = inject(before);
  if (after !== before) {
    writeFileSync(file, after);
    changed++;
    console.log("injected:", file);
  }
}
console.log(`lang-switcher: просканировано ${scanned}, обновлено ${changed}`);