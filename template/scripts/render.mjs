// node scripts/render.mjs stills [t1,t2,…]  → work/stills/*.jpg + work/stills.jpg (contact sheet) + overflow check
// node scripts/render.mjs video              → out/final.mp4 + out/cover.png
// Uses the installed Chrome, else Remotion downloads its own. Temp files stay in work/ and are removed afterwards.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const tmp = path.resolve("work/tmp"); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* in use */ } fs.mkdirSync(tmp, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = tmp;
const { bundle } = await import("@remotion/bundler");
const { renderMedia, renderStill, selectComposition, ensureBrowser } = await import("@remotion/renderer");
const { ff } = await import("./ff.mjs");
const p = JSON.parse(fs.readFileSync("project.json", "utf8")), [mode = "stills", list] = process.argv.slice(2);
const browserExecutable = process.env.CHROME_PATH || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => fs.existsSync(f)) || null;
if (!browserExecutable) await ensureBrowser();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const common = { serveUrl, browserExecutable, chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 120000 };
const over = new Set(), onBrowserLog = (l) => { if (l.text.includes("[overflow]")) over.add(l.text.replace(/^.*\[overflow\]/, "").trim()); };
try {
  const comp = await selectComposition({ ...common, id: "Clip" });
  if (mode === "stills") {
    fs.rmSync("work/stills", { recursive: true, force: true }); fs.mkdirSync("work/stills", { recursive: true });
    const times = list ? list.split(",").map(Number) : p.beats.map((b) => b.to - 0.25);
    for (const [i, t] of times.entries()) { await renderStill({ ...common, composition: comp, frame: Math.min(comp.durationInFrames - 1, Math.round(t * 30)), output: `work/stills/${String(i).padStart(2, "0")}.jpg`, imageFormat: "jpeg", scale: 0.5, onBrowserLog }); console.log("✓", t); }
    const c = Math.min(5, times.length);
    ff("ffmpeg", ["-y", "-start_number", "0", "-i", "work/stills/%02d.jpg", "-vf", `scale=400:-2,tile=${c}x${Math.ceil(times.length / c)}`, "-frames:v", "1", "work/stills.jpg"]);
    console.log("work/stills.jpg");
  } else {
    fs.mkdirSync("out", { recursive: true });
    const concurrency = +(process.env.CONCURRENCY || Math.max(1, Math.min(4, Math.floor(os.cpus().length / 3), Math.floor(os.totalmem() / 3e9)))), t0 = Date.now(); let last = -1;
    await renderMedia({ ...common, composition: comp, codec: "h264", crf: 17, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "192k", encodingMaxRate: "12M", encodingBufferSize: "24M", concurrency, outputLocation: "out/final.mp4", onBrowserLog,
      onProgress: ({ progress }) => { const k = Math.floor(progress * 20) * 5; if (k !== last) { last = k; console.log(`${k}% ${((Date.now() - t0) / 60000).toFixed(1)} min`); } } });
    await renderStill({ ...common, composition: await selectComposition({ ...common, id: "Cover" }), frame: 0, output: "out/cover.png" });
    console.log("out/final.mp4  out/cover.png");
  }
} finally { // Windows may still hold a file for a moment: never fail a good render over its temp files
  for (const d of [serveUrl, tmp]) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* removed on the next run */ } }
if (over.size) { console.log("✗ TEXT TOO CLOSE TO THE EDGE:"); over.forEach((x) => console.log("  ", x)); process.exitCode = 2; }
