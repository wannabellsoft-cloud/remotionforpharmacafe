// ffmpeg = the full build that comes with `npm install` (ffmpeg-static), so nothing has to be installed by hand.
// ffprobe = the copy inside Remotion. Remotion's own ffmpeg is too small for this kit (no fps / tile / silenceremove filters).
import fs from "node:fs";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
let bin;
function ffmpeg() {
  if (bin) return bin;
  let p = null; const need = createRequire(import.meta.url);
  try { p = need("ffmpeg-static"); } catch { /* not installed */ }
  // some npm setups skip install scripts: download the program now
  if (p && !fs.existsSync(p)) { console.log("downloading ffmpeg (once)…"); spawnSync(process.execPath, [need.resolve("ffmpeg-static/install.js")], { stdio: "inherit" }); }
  if (p && fs.existsSync(p)) return (bin = p);
  if (spawnSync("ffmpeg", ["-version"]).status === 0) return (bin = "ffmpeg");
  throw new Error("no ffmpeg: run `npm install` again with internet, or install it from https://ffmpeg.org/download.html");
}
export function ff(tool, args) {
  const o = { encoding: "utf8", maxBuffer: 1 << 28 };
  const r = tool === "ffmpeg" ? spawnSync(ffmpeg(), args, o) : spawnSync(process.execPath, ["node_modules/@remotion/cli/remotion-cli.js", tool, ...args], o);
  if (r.status !== 0) throw new Error(`${tool} failed:\n${(r.stderr || String(r.error || "")).slice(-1500)}`);
  return (r.stdout || "") + (r.stderr || "");
}
