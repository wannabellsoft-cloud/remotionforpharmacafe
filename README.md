# remotionforpharmacafe

Skill สำหรับ Claude Code และ Codex ทำคลิปความรู้ร้านยา 9:16 ด้วย [Remotion](https://www.remotion.dev)
มีคลิปพูดหน้ากล้องก็โยนคลิป ไม่มีก็พิมพ์แค่หัวเรื่อง AI จะออกแบบภาพตามเนื้อหาและทำซับไทยให้

<img src="docs/example.jpg" width="270" alt="ปกคลิปตัวอย่าง ยาบางเม็ด ห้ามบด">

## เริ่มใช้ (มือใหม่)

1. ลง [Claude Code](https://code.claude.com/docs/en/setup) หรือ Codex และ [Node.js LTS](https://nodejs.org/en/download)
   ถ้าจะเริ่มจากคลิป ลง [Python 3.12](https://www.python.org/downloads/) ด้วย
2. โหลด **[remotionforpharmacafe-SKILL.md](https://github.com/wannabellsoft-cloud/remotionforpharmacafe/releases/latest/download/remotionforpharmacafe-SKILL.md)** (ไฟล์เดียว มีโค้ดครบ)
3. ลากไฟล์นั้นใส่แชต พร้อมคลิป (ถ้ามี) แล้วพิมพ์อย่างใดอย่างหนึ่ง
   - `ทำคลิปนี้ตาม skill ให้หน่อย`
   - `ทำคลิปเรื่อง "ทำไมต้องกินยาฆ่าเชื้อให้ครบ" ตาม skill ให้หน่อย`

ที่เหลือ AI ติดตั้งและรันให้ ติดตรงไหนให้ถาม AI ในแชตได้เลย ปุ่ม Code → Download ZIP ก็ใช้ได้เหมือนกัน

## ติดตั้งเป็น skill ถาวรใน Claude Code

```
git clone https://github.com/wannabellsoft-cloud/remotionforpharmacafe ~/.claude/skills/remotionforpharmacafe
```

เปิดแชตใหม่แล้วพิมพ์ `/remotionforpharmacafe`

## ใช้อะไรบ้าง

| | |
|---|---|
| AI ลงให้ | [Remotion](https://github.com/remotion-dev/remotion), [three.js](https://github.com/mrdoob/three.js), [ffmpeg](https://github.com/eugeneware/ffmpeg-static), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), ฟอนต์ไทยจาก Google Fonts |
| มีหรือไม่มีก็ได้ | [Remotion Skills](https://github.com/remotion-dev/skills), [ElevenLabs](https://elevenlabs.io) (เสียงพากย์ AI มีค่าใช้จ่าย) |

## ก่อนโพสต์

- คลิปที่ทำจากหัวเรื่องต้องให้เภสัชกรตรวจบทก่อน ระหว่างรอตรวจจะมีป้าย "ร่าง" ติดบนคลิป
- ใช้คลิปคนอื่นต้องขออนุญาตและใส่เครดิต อย่าให้เห็นข้อมูลคนไข้
- Remotion ฟรีสำหรับบุคคลและบริษัทไม่เกิน 3 คน ใหญ่กว่านั้นดู [license](https://www.remotion.dev/docs/license)
- ทดสอบแล้วบน Windows กับ Claude Code ส่วน Mac และ Codex ยังไม่ได้ทดสอบ เจอปัญหาแจ้งใน Issues ได้

## License

[MIT](LICENSE) ใช้ แก้ และแจกต่อได้ ขอแค่คงชื่อเจ้าของและข้อความ license ไว้ ส่วน Remotion, ffmpeg และตัวอื่นมี license ของตัวเอง
