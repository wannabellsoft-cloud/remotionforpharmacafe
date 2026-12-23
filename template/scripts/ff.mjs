// ffmpeg / ffprobe: the installed one if there is one, else the copy that ships inside Remotion (nothing to install).
import { spawnSync } from "node:child_process";
const has = spawnSync("ffmpeg", ["-version"]).status === 0;
export function ff(tool, args) {
  const r = has ? spawnSync(tool, args, { encoding: "utf8", maxBuffer: 1 << 28 })
    : spawnSync(process.execPath, ["node_modules/@remotion/cli/remotion-cli.js", tool, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${tool} failed:\n${(r.stderr || "").slice(-1500)}`);
  return (r.stdout || "") + (r.stderr || "");
}
