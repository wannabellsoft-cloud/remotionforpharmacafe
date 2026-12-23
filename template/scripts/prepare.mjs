// Get a raw clip ready:  node scripts/prepare.mjs "<clip.mp4>" [--end 54.8]
//   public/footage.mp4   trimmed at --end (cut the TikTok outro here), at least 1080 px wide, -14 LUFS, 30 fps
//   public/frames/*.jpg + public/voice.wav   what the render really uses
//   work/voice.wav       16 kHz mono for scripts/transcribe.py
//   work/sheet.jpg       one picture per second — Claude looks at it to choose the shots
import fs from "node:fs";
import { ff } from "./ff.mjs";
const [src] = process.argv.slice(2), ei = process.argv.indexOf("--end");
if (!src || !fs.existsSync(src)) { console.error('usage: node scripts/prepare.mjs "<clip.mp4>" [--end seconds]'); process.exit(1); }
const info = ff("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,color_transfer:stream_side_data=rotation", "-of", "json", src]);
const j = JSON.parse(info.slice(info.indexOf("{"), info.lastIndexOf("}") + 1));
const v = j.streams.find((s) => s.codec_type === "video"), audio = j.streams.some((s) => s.codec_type === "audio");
const total = +j.format.duration, end = ei > 0 ? Math.min(total, +process.argv[ei + 1]) : total;
fs.mkdirSync("public", { recursive: true }); fs.mkdirSync("work", { recursive: true });
// phones store an upright clip sideways with a rotation flag; ffmpeg turns it upright by itself
const side = Math.abs(v.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0) % 180 === 90, W = side ? v.height : v.width, H = side ? v.width : v.height;
// HDR (the default on many phones) must be mapped to normal colours, or skin turns grey
const hdr = ["arib-std-b67", "smpte2084"].includes(v.color_transfer) ? "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p," : "";
if (hdr) console.log("HDR clip → normal colours (compare work/sheet.jpg with the original)");
if (W > H) console.log("! LANDSCAPE clip: a 9:16 crop enlarges it a lot and looks soft. Tell the user; an upright clip is better, or keep the footage small with FootageFrame.");
const up = W < 1080 ? "scale=1080:-2:flags=lanczos,unsharp=5:5:0.45:5:5:0," : "";
ff("ffmpeg", ["-y", "-i", src, "-t", String(end), "-vf", `${hdr}${up}fps=30,format=yuv420p`, ...(audio ? ["-af", `loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st=${end - 0.25}:d=0.25`, "-ar", "48000", "-c:a", "aac", "-b:a", "192k"] : []), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-g", "15", "-bf", "0", "-video_track_timescale", "30000", "-movflags", "+faststart", "public/footage.mp4"]);
if (audio) ff("ffmpeg", ["-y", "-i", src, "-t", String(end), "-vn", "-ac", "1", "-ar", "16000", "work/voice.wav"]);
// every frame as a picture: the render then never has to seek in a video (that failed at random on long renders)
fs.rmSync("public/frames", { recursive: true, force: true }); fs.mkdirSync("public/frames");
ff("ffmpeg", ["-y", "-i", "public/footage.mp4", "-q:v", "3", "-start_number", "0", "public/frames/%05d.jpg"]);
if (audio) ff("ffmpeg", ["-y", "-i", "public/footage.mp4", "-vn", "-c:a", "pcm_s16le", "public/voice.wav"]);
const count = fs.readdirSync("public/frames").length;
const n = Math.ceil(end), cols = 10;
ff("ffmpeg", ["-y", "-i", "public/footage.mp4", "-vf", `fps=1,scale=180:-2,tile=${cols}x${Math.ceil(n / cols)}`, "-frames:v", "1", "-q:v", "3", "work/sheet.jpg"]);
const out = JSON.parse(ff("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "json", "public/footage.mp4"]).replace(/^[^{]*/, ""));
console.log(`source ${W}x${H} ${total.toFixed(2)} s → public/footage.mp4 ${out.streams[0].width}x${out.streams[0].height} ${(count / 30).toFixed(2)} s, ${count} frames → footageEnd ${(Math.floor(count / 3) / 10).toFixed(1)}${audio ? "" : "  (NO SOUND in this clip)"}`);
