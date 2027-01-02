import fs from "fs";
import path from "path";

const ROOT = process.cwd();

// Yangi skript qo‘shish uchun shu ro‘yxatga bitta qator yozasan (tartib saqlanadi)
const SCRIPTS = [
  { file: "auto-menu.js", id: "menu" },
  { file: "new-alphabet-transliterator-uz.js", id: "transliterator" },
  { file: "tracker.js", id: "tracker" },
];

const EXCLUDE_DIRS = new Set([".git", "node_modules", ".github"]);
const EXCLUDE_FILES = new Set([]); // xohlasang masalan "admin.html" ni exclude qilasan

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const rel = path.relative(ROOT, p);

    if (rel.split(path.sep).some(seg => EXCLUDE_DIRS.has(seg))) continue;

    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (st.isFile() && name.toLowerCase().endsWith(".html")) out.push(p);
  }
  return out;
}

// skript sahifada allaqachon bormi
function hasScript(html, file) {
  const name = file.replace(/\./g, "\\.");
  return new RegExp(`<script\\b[^>]*\\bsrc=["']([^"']*/)?${name}([?#][^"']*)?["']`, "i").test(html);
}

function inject(html) {
  const tags = SCRIPTS
    .filter(s => !hasScript(html, s.file))
    .map(s => `  <script src="/${s.file}" data-prank-as="${s.id}"></script>`)
    .join("\n");

  if (!tags) return html;

  // oxirgi </body> oldidan qo‘shamiz
  const lastBody = /<\/body>(?![\s\S]*<\/body>)/i;
  if (lastBody.test(html)) {
    return html.replace(lastBody, match => `${tags}\n${match}`);
  }

  // agar </body> bo‘lmasa, oxiriga qo‘shamiz
  return `${html}\n${tags}\n`;
}

const files = walk(ROOT);
let changed = 0;

for (const file of files) {
  if (EXCLUDE_FILES.has(path.basename(file))) continue;

  const oldHtml = fs.readFileSync(file, "utf8");
  const newHtml = inject(oldHtml);

  if (newHtml !== oldHtml) {
    fs.writeFileSync(file, newHtml, "utf8");
    changed++;
    console.log("Injected:", path.relative(ROOT, file));
  }
}

console.log("Done. Changed files:", changed);
