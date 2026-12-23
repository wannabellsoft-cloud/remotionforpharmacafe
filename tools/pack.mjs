// Builds the files to share:  node tools/pack.mjs <out dir>
//   remotionforpharmacafe-SKILL.md   one file with the whole template inside (for people who only get this file)
//   remotionforpharmacafe.zip        the skill folder (SKILL.md + template/)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), out = path.resolve(process.argv[2] || "."), T = path.join(root, "template");
const files = ["package.json", "tsconfig.json", "project.example.json", "script.example.json", ...fs.readdirSync(path.join(T, "scripts")).map((f) => `scripts/${f}`), ...fs.readdirSync(path.join(T, "src")).map((f) => `src/${f}`)];
fs.mkdirSync(out, { recursive: true });
const lf = (s) => s.replace(/\r\n/g, "\n"), md = lf(fs.readFileSync(path.join(root, "SKILL.md"), "utf8"));
const body = files.map((f) => { const s = lf(fs.readFileSync(path.join(T, f), "utf8")); if (/^(<<<FILE|>>>END)/m.test(s)) throw new Error(f); return `<<<FILE ${f}\n${s.endsWith("\n") ? s : s + "\n"}>>>END`; }).join("\n\n");
fs.writeFileSync(path.join(out, "remotionforpharmacafe-SKILL.md"), `${md.trimEnd()}\n\n---\n\n# โค้ดเทมเพลต (แตกไฟล์ด้วย unpack.mjs ในข้อ 1 ไม่ต้องอ่านทั้งหมด)\n\n${body}\n`);
const st = path.join(out, "_zip"), d = path.join(st, "remotionforpharmacafe"); fs.rmSync(st, { recursive: true, force: true });
for (const f of files) { fs.mkdirSync(path.dirname(path.join(d, "template", f)), { recursive: true }); fs.copyFileSync(path.join(T, f), path.join(d, "template", f)); }
fs.writeFileSync(path.join(d, "SKILL.md"), md); fs.copyFileSync(path.join(root, "LICENSE"), path.join(d, "LICENSE"));
const zip = path.join(out, "remotionforpharmacafe.zip"); fs.rmSync(zip, { force: true });
// bsdtar writes forward slashes, so the zip opens correctly on a Mac too
execFileSync(process.platform === "win32" ? "C:/Windows/System32/tar.exe" : "bsdtar", ["-a", "-c", "-f", zip, "-C", st, "remotionforpharmacafe"]);
fs.rmSync(st, { recursive: true, force: true }); console.log(files.length, "files packed →", out);
