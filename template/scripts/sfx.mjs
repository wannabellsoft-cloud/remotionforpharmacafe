// public/sfx.wav — pencil on paper, in step with the writing on screen. Made from filtered noise (no key, no licence).
// No whoosh, no beeps: only what you see being written, unfolded or pinned.
import fs from "node:fs";
const p = JSON.parse(fs.readFileSync("project.json", "utf8")), SR = 44100, N = Math.ceil(p.duration * SR), B = new Float32Array(N);
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31) - 1;
// same formula as writeTime() in src/kit.tsx
const writeTime = (s) => Math.min(1.1, Math.max(0.35, [...new Intl.Segmenter("th").segment(s)].length * 0.05));
function noise(at, dur, lo, hi, gain, env) {
  let l1 = 0, l2 = 0, h = 0; const a = 1 - Math.exp((-2 * Math.PI * hi) / SR), b = 1 - Math.exp((-2 * Math.PI * lo) / SR), s0 = Math.floor(at * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n && s0 + i < N; i++) { l1 += a * (rnd() - l1); l2 += a * (l1 - l2); h += b * (l2 - h); if (s0 + i >= 0) B[s0 + i] += (l2 - h) * gain * env(i / n, i / SR); }
}
const edge = (k) => Math.min(1, k * 12, (1 - k) * 8);
const scratch = (at, dur, g) => { let ph = 0, v = 1; noise(at, dur, 1300, 5200, g, (k, t) => { const q = Math.floor(t * 11); if (q !== ph) { ph = q; v = 0.55 + 0.45 * Math.abs(rnd()); } return edge(k) * v * Math.abs(Math.sin(Math.PI * t * 11)) ** 0.6; }); };
const paper = (at, g) => noise(at, 0.5, 500, 3200, g, (k, t) => edge(k) * (0.35 + 0.65 * Math.abs(Math.sin(t * 47) * Math.sin(t * 19))));
const tap = (at, g) => { noise(at, 0.09, 90, 900, g, (k) => (1 - k) ** 4); };
const crunch = (at, g) => { for (let i = 0; i < 9; i++) noise(at + i * 0.034 + Math.abs(rnd()) * 0.02, 0.07, 300, 2600 + 900 * Math.abs(rnd()), g * (1 - i / 11), (k) => (1 - k) ** 3); };
let cues = 0;
for (const b of p.beats) {
  for (const s of b.sounds ?? []) { cues++; ({ tap: () => tap(s.at, 1.6), paper: () => paper(s.at, 0.5), crunch: () => crunch(s.at, 0.9), write: () => scratch(s.at, 0.6, 0.5) })[s.kind](); }
  if (b.type === "fold") { for (const n of b.notes ?? []) { paper(n.at - 0.3, 0.5); cues++; } continue; }
  for (const q of b.pins ?? []) { tap(q.at + 0.05, 1.6); cues++; }
  for (const n of b.notes ?? []) {
    const d = writeTime(n.t); scratch(n.at, d, 0.5); cues++;
    if (n.mark) scratch(n.markAt ?? n.at + d + 0.1, 0.45, 0.62);
  }
}
const o = Buffer.alloc(44 + N * 2); o.write("RIFF", 0); o.writeUInt32LE(36 + N * 2, 4); o.write("WAVEfmt ", 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(SR, 24); o.writeUInt32LE(SR * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(N * 2, 40);
let pk = 0; for (let i = 0; i < N; i++) { const v = Math.tanh(B[i]); pk = Math.max(pk, Math.abs(v)); o.writeInt16LE(Math.round(v * 32767), 44 + i * 2); }
fs.writeFileSync("public/sfx.wav", o); console.log(`public/sfx.wav ${p.duration} s, ${cues} sounds, peak ${(20 * Math.log10(pk || 1e-6)).toFixed(1)} dB`);
