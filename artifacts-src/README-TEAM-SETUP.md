# คู่มือย้ายระบบขึ้น Team Workspace (ให้พนักงานใช้ไมค์/เสียง/AI ได้ครบ)

โฟลเดอร์นี้คือ**ไฟล์ต้นฉบับของ Artifact ทั้ง 11 หน้า** ของ PCC Knowledge Ecosystem
เตรียมไว้สำหรับเผยแพร่ใหม่ภายใต้ **Team workspace** เพื่อให้สมาชิกองค์กรทุกคน
ใช้ฟีเจอร์ AI / ไมค์ / เสียงพูด / ลีดเดอร์บอร์ด ได้ (ฟีเจอร์เหล่านี้ claude.ai
เปิดให้เฉพาะผู้ชมที่อยู่ในองค์กรเดียวกับเจ้าของ artifact เท่านั้น)

## ขั้นตอนสำหรับเจ้าของระบบ

1. บน claude.ai สลับไปที่ **Team workspace** (ตัวสลับ workspace มุมล่างซ้าย)
2. เปิด **Claude Code (claude.ai/code)** ใน Team workspace แล้วเริ่ม session ใหม่
   โดยเลือก repo `jinnaphas/PCCkm`
3. สั่ง Claude ใน session นั้นว่า:

   > อ่าน artifacts-src/README-TEAM-SETUP.md แล้วเผยแพร่ไฟล์ทั้ง 12 เป็น artifact
   > ตาม capabilities ที่ระบุ จากนั้นอัปเดตลิงก์เชื่อมโยงข้ามหน้าตามท้ายคู่มือ

4. ได้ลิงก์ชุดใหม่แล้ว ให้ตั้งค่า Share ของทุกหน้าเป็น **Organization**
   (ยกเว้นต้องการให้คนนอกดูอย่างเดียว จึงใช้ Anyone with the link)

## รายการไฟล์ + capabilities ที่ต้องประกาศตอนเผยแพร่ครั้งแรก

| ไฟล์ | ระบบ | capabilities (JSON) |
|---|---|---|
| `scenario-studio.html` | Scenario Studio + โหมด War Room | `{"dictation":{},"downloads":{},"sample":{"images":true,"webSearch":true},"tts":{},"db":{"rules":[{"path":"qlog","read":"interact","write":"interact"}]}}` |
| `lms-business-philosophy.html` | เกม 1 ปรัชญาธุรกิจ 8 ขั้น | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `ooi-game.html` | เกม 2 Output·Outcome·Impact | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `sps-game.html` | เกม 3 Scientific Problem Solving | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `ewm-game.html` | เกม 4 End·Way·Mean | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `tqm-pipeline-game.html` | เกม 5 บันไดคุณภาพผู้นำ (TQM × Leadership Pipeline) | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `acc-cycle-game.html` | เกม F1 วงจรสินทรัพย์สู่เงินสด (Accounting & Finance) | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `budget-flow-game.html` | เกม F2 สายธารงบประมาณ (Accounting & Finance) | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `fin-statement-game.html` | เกม F3 สามงบประสานพลัง (Accounting & Finance) | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `holding-game.html` | เกม F4 อาณาจักรโฮลดิ้ง (Accounting & Finance) | `{"tts":{},"db":{},"user":{"scopes":["profile"]}}` |
| `arena.html` | Academy Arena (Passport/Recall/HoF) | `{"db":{"rules":[{"path":"players","read":"view","write":"admin"},{"path":"players/{self}","read":"view","write":"interact"},{"path":"board","read":"view","write":"admin"}]},"user":{"scopes":["profile"]}}` |

หมายเหตุ:
- ทั้ง 11 ไฟล์เป็นหน้าเดี่ยวจบในตัว — ไม่ต้องแนบไฟล์ประกอบ
- **สำคัญ — องค์ความรู้ Paradigm บน Artifact:** หน้า Artifact บน claude.ai เรียกเว็บภายนอกตรงๆ ไม่ได้
  ตัว Artifact ของ `warroom-assistant.html` และ `scenario-studio.html` จึงมี**ไฟล์สำเนา**
  `data/paradigm-knowledge.json` แนบอยู่ข้างเพจ และเพจอ่านจากสำเนานั้น (ไม่ได้ดึงสดจาก GitHub)
  → **ทุกครั้งที่ `data/paradigm-knowledge.json` ใน repo เปลี่ยน ต้อง republish ไฟล์นี้เข้า Artifact
  ทั้งสองหน้าด้วยเสมอ** (War Room Assistant + Scenario Studio) — เป็นกติกาอัตโนมัติที่อนุมัติไว้
  23 ธ.ค. 2026 (ส่วนเว็บหลัก jinnaphas.github.io ดึงสดจาก repo จึงอัปเดตเองเมื่อ deploy)
- Arena ใช้ db rules ตามตาราง ห้ามลดระดับ (players/board เขียนได้เฉพาะ admin
  เพื่อกันผู้เล่นแก้คะแนนคนอื่น)
- **Knowledge Gap Radar (เพิ่ม 23 ธ.ค. 2026):** โหมด War Room ใน scenario-studio
  (หน้า War Room หนึ่งเดียวของระบบ ตั้งแต่ 23 ธ.ค. 2026 — หน้า warroom-assistant เดี่ยวถูกยุบรวมแล้ว)
  บันทึกทุกคำถาม-คำตอบลง db collection `qlog` ({q, a, pids, gap, helpful, seen, ts}) + ปุ่ม 👍/👎 ใต้คำตอบ
  → trigger รายวัน 08:44 สรุปช่องว่างความรู้/คำตอบที่ได้ 👎/คำถามซ้ำ เสนอผู้ดูแลอนุมัติก่อนเข้าคลังเสมอ
  ⚠️ คำถามพนักงานอาจมีข้อมูลภายใน — ข้อมูลใน `qlog` ห้ามนำลง GitHub หรือที่สาธารณะ
  ⚠️ ผู้ใช้ต้องถูกเชิญเข้า Artifact ระดับที่เขียนได้ (Contributor ขึ้นไป) log จึงจะบันทึก
- **Vertical AI Personas (เพิ่ม 24 ธ.ค. 2026):** โหมด War Room มีตัวเลือกศาสตร์ผู้เชี่ยวชาญ
  (select `wr-fn`) โหลดจาก `data/personas.json` — เริ่มด้วย 🏛️ Corporate/Company Secretary
  และ 💰 Finance Capital; persona ถูกเสียบเข้า system prompt และ log ติดแท็ก `fn`
  → ตัว Artifact ต้องแนบ `data/personas.json` ข้างเพจ (แบบเดียวกับไฟล์ความรู้)
  และ**ทุกครั้งที่ personas.json ใน repo เปลี่ยน ต้อง republish เข้า Artifact ด้วย**
- **Learning Loop (เพิ่ม 26 ธ.ค. 2026):** War Room พัฒนาต่อเนื่องด้วย 4 กลไก —
  (1) **FAQ Bank** `data/warroom-faq.json`: คำตอบมาตรฐานที่ผ่านการรับรอง ถูกเสียบเข้า
  system prompt (กรองตาม persona ได้) — แนบข้างเพจ Artifact และ **republish ทุกครั้งที่แก้**
  เพิ่ม/แก้ FAQ ได้เฉพาะเมื่อผู้ดูแลอนุมัติ (ข้อเสนอมาจากรอบ Gap Radar)
  (2) **Persona Scorecard**: รอบ Gap Radar รายวันสรุปสถิติราย persona (จำนวนคำถาม % 👍 gap)
  (3) **Golden Answers**: คำตอบที่ได้ 👍 ถูกเสนอเป็นตัวอย่างสอน (examples ใน personas.json
  หรือ FAQ) เมื่อผู้ดูแลอนุมัติ (4) **Weekly Digest**: trigger รายสัปดาห์ (จันทร์เช้า) สรุปการใช้งาน
  Paradigm ที่ถูกอ้างบ่อย/ไม่เคยถูกใช้ และสัญญาณว่าควรเปิด Persona ใหม่
  → หน้า War Room ยังมีกติกา Cross-Persona Consult: คำถามคาบเกี่ยวหลายศาสตร์
  จะปิดท้ายด้วย "มุมมองเพิ่มเติมจาก <ศาสตร์อื่น>" สั้นๆ

## หลังเผยแพร่: อัปเดตลิงก์เชื่อมโยงข้ามหน้า (ใช้ลิงก์ชุดใหม่)

จุดที่มีลิงก์ artifact เดิมฝังอยู่ และต้องแก้เป็นลิงก์ใหม่ก่อนเผยแพร่ซ้ำ:

1. `scenario-studio.html` — `WR_GAME_MAP` (ลิงก์เกม 4 ตัว)
2. `arena.html` — array `GAMES` (ลิงก์เกม 9 ตัว)
3. `data/lms.json` — ลิงก์เกม 5 ฝังใน pipeline ทุกชั้น (`...#l=1..6`) และลิงก์เกม F1–F4 ใน functional group g4-business-management ต้องชี้ลิงก์ใหม่
4. แจ้งลิงก์ชุดใหม่กลับไปยัง session หลัก (ฝั่ง Personal) เพื่ออัปเดต
   `lms.html` และ `data/lms.json` บนเว็บ GitHub Pages ให้ชี้ลิงก์ใหม่

## ข้อควรรู้

- ลิงก์ artifact ชุดเดิม (ของบัญชี Personal) ยังอยู่ ใช้เป็นชุดสำรอง/ทดสอบได้
- ข้อมูลผู้เล่น Arena เป็นข้อมูลส่วนบุคคลพนักงาน — **ห้าม commit ลง repo สาธารณะนี้**
  (ส่งออกได้เฉพาะในแชทกับผู้ดูแลระบบ)
- หน้าเหล่านี้ติดป้าย "PARADIGM ASSISTANT · AI" เสมอ เพื่อให้ชัดว่าคำตอบมาจาก AI
