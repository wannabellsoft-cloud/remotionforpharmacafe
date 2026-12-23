// A clip from a topic: script.json → public/voice.wav + project.json (beats and captions already timed)
//   node scripts/voice.mjs files              your own recordings: voice/<id>.m4a / .mp3 / .wav (best for a pharmacist)
//   node scripts/voice.mjs eleven <voiceId>   ElevenLabs, key in .env as ELEVENLABS_API_KEY=…
//   node scripts/voice.mjs silent             no voice: text at reading speed
// script.json: { title, approved, approvedBy, approvedOn, sources[], theme, cover:{lines}, lines:[{ id, scene, say, cap:["บรรทัด|บรรทัด", …], hi?, hold? }] }
import fs from "node:fs";
import { ff } from "./ff.mjs";
const [mode, voiceId] = process.argv.slice(2), s = JSON.parse(fs.readFileSync("script.json", "utf8")), SR = 48000, LEAD = 0.2, GAP = 0.35, END = 2.2;
if (!["files", "eleven", "silent"].includes(mode)) { console.error("usage: voice.mjs files | eleven <voiceId> | silent"); process.exit(1); }
for (const d of ["voice", "work", "public"]) fs.mkdirSync(d, { recursive: true });
const len = (x) => [...new Intl.Segmenter("th").segment(x)].length;
if (mode === "eleven") {
  const env = fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "", key = process.env.ELEVENLABS_API_KEY || /^ELEVENLABS_API_KEY\s*=\s*"?([^\s"]+)/m.exec(env)?.[1];
  if (!key || !voiceId) { console.error("needs ELEVENLABS_API_KEY (in .env) and a voice id"); process.exit(1); }
  for (const l of s.lines) {
    const f = `voice/${l.id}.mp3`, tag = `voice/${l.id}.txt`, want = voiceId + l.say;
    if (fs.existsSync(f) && fs.existsSync(tag) && fs.readFileSync(tag, "utf8") === want) continue; // unchanged: do not pay twice
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text: l.say, model_id: process.env.ELEVENLABS_MODEL || "eleven_v4", language_code: "th" }) });
    if (!r.ok) { console.error("ElevenLabs", r.status, (await r.text()).slice(0, 200)); process.exitCode = 1; break; }
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); fs.writeFileSync(tag, want);
  }
  if (process.exitCode) throw new Error("voice not finished");
}
const pcm = [], beats = [], captions = []; let t = 0;
const push = (sec) => { const n = Math.round(sec * SR); pcm.push(new Int16Array(n)); return n / SR; };
for (const [i, l] of s.lines.entries()) {
  const from = t; t += push(LEAD); let d;
  if (mode === "silent") d = push(Math.max(1.6, len(l.cap.join("")) / 12));
  else {
    const src = ["m4a", "mp3", "wav", "aac", "ogg"].map((e) => `voice/${l.id}.${e}`).find((f) => fs.existsSync(f));
    if (!src) throw new Error(`voice/${l.id} is missing — record this line: ${l.say}`);
    ff("ffmpeg", ["-y", "-i", src, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-14:TP=-1.5:LRA=11", "-ac", "1", "-ar", String(SR), "-f", "s16le", "work/line.pcm"]);
    const b = fs.readFileSync("work/line.pcm"), a = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 2))); pcm.push(a); d = a.length / SR;
  }
  const total = l.cap.reduce((n, c) => n + len(c), 0); let c0 = t;
  for (const c of l.cap) { const e = c0 + (d * len(c)) / total, hi = (l.hi ?? []).find((h) => c.split("|").some((x) => x.includes(h))); captions.push({ s: +c0.toFixed(2), e: +e.toFixed(2), t: c, ...(hi ? { hi } : {}) }); c0 = e; }
  t += d; t += push(i === s.lines.length - 1 ? END : GAP + (l.hold ?? 0));
  beats.push({ type: "scene", scene: l.scene, from: +from.toFixed(2), to: +t.toFixed(2), ...(l.sounds ? { sounds: l.sounds.map((x) => ({ ...x, at: +(from + x.at).toFixed(2) })) } : {}) });
}
const N = pcm.reduce((n, a) => n + a.length, 0), w = Buffer.alloc(44 + N * 2);
w.write("RIFF", 0); w.writeUInt32LE(36 + N * 2, 4); w.write("WAVEfmt ", 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write("data", 36); w.writeUInt32LE(N * 2, 40);
let o = 44; for (const a of pcm) for (const v of a) { w.writeInt16LE(v, o); o += 2; }
fs.writeFileSync("public/voice.wav", w);
const dur = +t.toFixed(2);
fs.writeFileSync("project.json", JSON.stringify({ title: s.title, credit: "", look: "free", approved: s.approved === true, approvedBy: s.approvedBy, approvedOn: s.approvedOn, sources: s.sources, voice: mode !== "silent", footageEnd: dur, duration: dur, theme: s.theme, cover: s.cover, beats, captions }, null, 1));
console.log(`project.json: ${beats.length} scenes, ${dur} s`); beats.forEach((b) => console.log(`${b.scene.padEnd(10)} ${b.from} – ${b.to}  (${(b.to - b.from).toFixed(1)} s)`));
