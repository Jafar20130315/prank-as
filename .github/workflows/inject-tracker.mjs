import fs from "fs";
import path from "path";
import crypto from "crypto";

const ROOT = process.cwd();

// tartib saqlanadi, fayllar sayt ildizida turishi kerak
const SCRIPTS = [
  { file: "auto-menu.js", id: "menu" },
  { file: "new-alphabet-transliterator-uz.js", id: "transliterator" },
  { file: "tracker.js", id: "tracker" },
];

const EXCLUDE_DIRS = new Set([".git", "node_modules", ".github"]);
const EXCLUDE_FILES = new Set([]);

// versiya = fayl mazmunining xeshi: fayl o‘zgarsa, versiya ham o‘zgaradi
for (const s of SCRIPTS) {
  const code = fs.readFileSync(path.join(ROOT, s.file));
  s.url = `/${s.file}?v=${crypto.createHash("sha1").update(code).digest("hex").slice(0, 8)}`;
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (EXCLUDE_DIRS.has(name)) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (st.isFile() && name.toLowerCase().endsWith(".html")) out.push(p);
  }
  return out;
}

function inject(html) {
  const missing = [];

  for (const s of SCRIPTS) {
    const name = s.file.replace(/\./g, "\\.");
    const tag = new RegExp(
      `(<script\\b[^>]*?\\ssrc=["'])(?:https://prank-as\\.uz/|(?!https?:|//)[^"']*/)?${name}(?:[?#][^"']*)?(["'][^>]*>\\s*</script>)`,
      "gi"
    );
    let found = 0;
    // birinchi tegni yangilaymiz, takrorlarini o‘chiramiz
    html = html.replace(tag, (m, start, end) => (found++ ? "" : `${start}${s.url}${end}`));
    if (!found) missing.push(`  <script src="${s.url}" data-prank-as="${s.id}"></script>`);
  }

  if (!missing.length) return html;

  const tags = missing.join("\n");
  const lastBody = /<\/body>(?![\s\S]*<\/body>)/i;
  return lastBody.test(html)
    ? html.replace(lastBody, m => `${tags}\n${m}`)
    : `${html}\n${tags}\n`;
}

let changed = 0;

for (const file of walk(ROOT)) {
  if (EXCLUDE_FILES.has(path.basename(file))) continue;

  const oldHtml = fs.readFileSync(file, "utf8");
  const newHtml = inject(oldHtml);

  if (newHtml !== oldHtml) {
    fs.writeFileSync(file, newHtml, "utf8");
    changed++;
    console.log("Updated:", path.relative(ROOT, file));
  }
}

console.log("Done. Changed files:", changed);
