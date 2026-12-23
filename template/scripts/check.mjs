// Checks project.json before a render — every line it prints with ✗ must be fixed.
import fs from "node:fs";
const p = JSON.parse(fs.readFileSync("project.json", "utf8")), bad = [], len = (s) => [...new Intl.Segmenter("th").segment(s)].length;
const writeTime = (s) => Math.min(1.1, Math.max(0.35, len(s) * 0.05));
const scenes = fs.readFileSync("src/scenes.tsx", "utf8"), topic = !p.video;
if (topic) {
  if (!(p.sources ?? []).length) bad.push("a clip made from a topic needs `sources` (at least one page that was really read)");
  if (p.approved === undefined) bad.push("`approved` is missing: false until the pharmacist has read the script");
  else if (!p.approved) console.log("! draft: the label stays on the picture until the pharmacist approves the script (\"approved\": true)");
  if (p.approved && !(p.approvedBy && p.approvedOn)) bad.push("`approved` is true but `approvedBy` / `approvedOn` (who read the script, and when) are missing — the draft label stays on");
  if (p.beats.some((b) => b.type !== "scene")) bad.push("without footage every beat must be type scene");
}
const frames = fs.existsSync("public/frames") ? fs.readdirSync("public/frames").length : 0;
if (topic) { /* no footage */ }
else if (!frames) bad.push("public/frames is missing — run scripts/prepare.mjs");
else if (p.footageEnd * 30 > frames) bad.push(`footageEnd ${p.footageEnd} is longer than the footage (${(frames / 30).toFixed(2)} s)`);
if (p.voice !== false && !fs.existsSync("public/voice.wav")) bad.push('no public/voice.wav — a clip without sound needs "voice": false');
if (!fs.existsSync("public/sfx.wav")) bad.push("public/sfx.wav is missing — run node scripts/sfx.mjs");
if (!topic && !p.credit) bad.push("credit is empty — say whose footage it is");
if (p.duration > 178) bad.push(`${p.duration} s is over 2:58 (YouTube Shorts limit)`);
if (p.beats[0].from !== 0) bad.push("the first beat must start at 0");
if (p.beats[0].type !== "scene" && !(p.beats[0].notes ?? []).some((n) => n.at < 1)) bad.push("no hook text in the first second");
if (Math.abs(p.beats.at(-1).to - p.duration) > 0.05) bad.push("the last beat must end at `duration`");
p.beats.forEach((b, i) => {
  const n = p.beats[i + 1], id = `beat ${i + 1} (${b.type} ${b.from}–${b.to})`;
  if (n && Math.abs(n.from - b.to) > 0.01) bad.push(`${id}: gap or overlap before the next beat`);
  if (b.to - b.from < 1.5) bad.push(`${id}: shorter than 1.5 s`);
  if (b.type === "scene" && !new RegExp(`(^|[^\\w])["\']?${b.scene}["\']?\\s*[:,}]`, "m").test(scenes)) bad.push(`${id}: src/scenes.tsx has no scene "${b.scene}"`);
  if (b.type === "scene" && b.to - b.from > 9) bad.push(`${id}: over 9 s in one scene — split it`);
  if (b.type === "sheet" && b.stillAt === undefined) bad.push(`${id}: needs stillAt`);
  if (b.type === "fold" && (b.notes ?? []).length !== 4) bad.push(`${id}: needs exactly 4 notes`);
  if ((b.notes ?? []).length > (b.type === "tall" ? 2 : 4)) bad.push(`${id}: too many notes`);
  if (b.type === "note" && b.notes?.[0] && b.notes[0].at - b.from > 2) bad.push(`${id}: the box stays empty for ${(b.notes[0].at - b.from).toFixed(1)} s — start the beat later or write earlier`);
  let prev = -1;
  for (const x of [...(b.notes ?? []), ...(b.pins ?? [])]) {
    if ((x.at < b.from && i > 0) || x.at > b.to - 0.4) bad.push(`${id}: "${x.t}" at ${x.at} is outside the beat`);
    const done = x.at + writeTime(x.t) + (x.mark ? 0.55 : 0);
    if (b.type !== "fold" && b.type !== "sheet") { if (x.at < prev) bad.push(`${id}: "${x.t}" starts before the line above is finished (${prev.toFixed(2)})`); if (done > b.to) bad.push(`${id}: "${x.t}" is still being written at the end`); prev = done; }
    if (Math.max(...x.t.split("|").map(len)) > 22) bad.push(`${id}: "${x.t}" is longer than 22 characters`);
  }
});
p.captions.forEach((c, i) => {
  if (c.e <= c.s) bad.push(`caption ${i + 1}: ends before it starts`);
  if (p.captions[i + 1] && c.e > p.captions[i + 1].s + 0.001) bad.push(`caption ${i + 1} overlaps the next one`);
  if (Math.max(...c.t.split("|").map(len)) > 26) bad.push(`caption "${c.t}": over 26 characters on a line — split with |`);
  if (c.hi && !c.t.split("|").some((l) => l.includes(c.hi))) bad.push(`caption "${c.t}": hi "${c.hi}" is not in the text`);
  const cps = len(c.t) / (c.e - c.s); if (cps > 26) bad.push(`caption "${c.t}": too fast to read (${cps.toFixed(0)} characters/s)`);
});
bad.forEach((x) => console.log("✗", x));
console.log(bad.length ? `${bad.length} to fix` : `✓ project.json is ready: ${p.beats.length} beats, ${p.captions.length} captions, ${p.duration} s`);
process.exitCode = bad.length ? 1 : 0;
