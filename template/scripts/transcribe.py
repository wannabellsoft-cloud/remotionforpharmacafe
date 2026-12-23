"""Speech → text with a time for every piece, on this computer (free, no key, nothing is uploaded).
   python scripts/transcribe.py work/voice.wav work/words.json [model]
   Models: large-v3-turbo (default, best Thai, ~1.6 GB download once) · small (fast, weaker Thai)
   Works in 9-second pieces, so a computer with 8 GB of memory can do it."""
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel

wav, out = sys.argv[1:3]
name = sys.argv[3] if len(sys.argv) > 3 else "large-v3-turbo"
sys.stdout.reconfigure(encoding="utf-8")
with wave.open(wav) as w:
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
end = len(a) / 16000
m = WhisperModel(name, device="cpu", compute_type="int8")
words, pos = [], 0.0
while pos < end - 0.3:
    e = min(end, pos + 9)
    segs, _ = m.transcribe(a[int(pos * 16000):int(e * 16000)], language="th", word_timestamps=True, beam_size=1, temperature=0,
                           condition_on_previous_text=False, max_new_tokens=300, initial_prompt="เภสัชกร ร้านยา ซักประวัติ คนไข้")
    ws = [{"s": round(pos + x.start, 2), "e": round(pos + x.end, 2), "w": x.word} for s in segs for x in s.words]
    nxt = e
    if e < end and len(ws) > 4:  # stop at the widest pause near the end, the next piece starts there
        late = [i for i in range(1, len(ws)) if ws[i]["s"] > e - 4]
        if late:
            k = max(late, key=lambda i: ws[i]["s"] - ws[i - 1]["e"])
            nxt = ws[k - 1]["e"]; ws = ws[:k]
    if nxt <= pos + 1: nxt = e
    line, last = "", -9
    for x in ws:
        if x["s"] - last > 1: line += f" <{x['s']:.1f}>"; last = x["s"]
        line += x["w"]
    print(f"{pos:.1f}-{nxt:.1f}{line}", flush=True)
    words += ws; pos = nxt
json.dump(words, open(out, "w", encoding="utf8"), ensure_ascii=False)
