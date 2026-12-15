# บทเรียน J2412 GIS ลำพูน–แม่เมาะ: ระบบนำเข้าและพิธีการศุลกากรของงาน Substation ที่ต้องมีเจ้าของ เส้นตาย และ Gate

หมวด: Project Management
บันทึกเมื่อ: 2026-12-14T07:01:25.300Z

## โจทย์ / Use Case
5 ไฟล์แนบนี้เป็น Used Case เดิม ที่เป็นปัญหาของ PSP เรื่อง Logistic ในส่วนงานของ Project Management โดยเป็นบันทึกสอบสวนของพนักงานที่เกี่ยวข้อง 
ผมอยากให้อันนี้ไว้เป็น Knowledge ของ PCC เพื่อที่รุ่นถัดไปจะเป็นประสบการณ์ และไม่ทำพลาดอีก

## การวิเคราะห์
ค่าเสียหายราว 15 ล้านบาท (demurrage, rent, detention และสิทธิภาษี 5% ที่เสียไป) และค่าขนส่งกับพิธีการที่ขึ้นจากงบ 8 ล้านเป็น actual 28 ล้านบาท เป็นผลของระบบ ไม่ใช่ความผิดพลาดของคนใดคนหนึ่ง ห่วงโซ่สาเหตุเริ่มตั้งแต่ขั้น Bid ที่ตั้งงบขนส่งและออกของจากโครงการอ้างอิงที่ไม่เทียบเคียงกัน และไม่ได้ประเมินความเสี่ยงด้านพิธีการ เช่น หลายเที่ยวเรือ พิกัด HS สิทธิ FTA และใบอนุญาต สมอ. ของ SF6 จากนั้นสัญญากับ Supplier ไม่ได้ล็อก free-time จำนวน shipment และความรับผิดเรื่องเอกสาร ระหว่างดำเนินงานไม่มี Pre-shipment Gate ทำให้ของลงเรือก่อนที่พิกัดจะได้รับการยืนยันจาก EGAT และก่อน test report จะได้รับอนุมัติ การประสานงานแยกเป็นท่อน ไม่มีเจ้าของ Logistics แบบ end-to-end ไม่มีที่ประชุมร่วม และสัญญาณเตือน (Arrival Notice, อีเมลเตือน demurrage 2–3 ครั้ง) ไม่ถูกยกระดับ ชั้นลึกสุดคือ Mental Model ว่า 'contingency 10% รับได้ ไม่กระทบ GP' และองค์ความรู้ใบขนหลายเที่ยวเรือที่ฝากอยู่กับคนคนเดียว ทำให้องค์กรไม่เรียนรู้จากสัญญาณเล็กก่อนจะกลายเป็นความเสียหายใหญ่
- สาเหตุราก: งบขนส่ง/ออกของตั้งจากโครงการอ้างอิงที่บริบทต่างกัน (Bid บางปะกง) และไม่มีการประเมินความเสี่ยงด้าน Logistics และพิธีการศุลกากรก่อนรับงาน [Feasibility Paradigm (Go / No-Go)] — Go/No-Go ด้านเทคนิค การเงิน และกฎหมาย/ความเสี่ยง ไม่ได้ครอบคลุมพิธีการนำเข้า ได้แก่ จำนวนตู้ราว 200 ตู้ หลาย shipment พิกัด HS สิทธิ AK-FTA และใบอนุญาต สมอ. ความเสี่ยงจึงไม่ถูกตีราคาเข้า Bid
- สาเหตุราก: สัญญากับ Supplier ไม่ล็อกเงื่อนไขสำคัญ: free-time, แผนจำนวน shipment, ความถูกต้องของเอกสาร Invoice/Packing/AK Form และความรับผิดเมื่อเอกสารผิด [Bid, Tender & Proposals] — หลักประเมินความเสี่ยงสัญญาก่อนยื่น: ต้องโอนหรือจำกัดความเสี่ยงด้วย Incoterm และเงื่อนไข penalty/claim เมื่อ Supplier เปลี่ยนแผนขนส่ง แก้พิกัดไม่ครบ ส่งของไม่ครบ (VT) หรือไม่ส่งรูปและ drawing ให้ทันก่อนลงเรือ
- สาเหตุราก: ไม่มี Pre-shipment Readiness Gate: ของลงเรือก่อน EGAT ยืนยันพิกัด HS, ก่อน test report ได้รับอนุมัติ และก่อนได้ใบอนุญาต สมอ. ของ SF6 [Total Quality Control (TQC)] — ควบคุมคุณภาพที่จุดเกิดงาน ปัญหาเอกสารควรถูกจับได้ก่อนของออกจากโรงงาน ไม่ใช่ที่ท่าเรือ ของเสียในที่นี้ (เอกสารผิด แก้หลายรอบ) คือสัญญาณของกระบวนการที่ไม่มีมาตรฐาน
- สาเหตุราก: ห่วงโซ่การประสานงานแตกเป็นท่อน: PM, จัดซื้อ, ฝ่ายออกของ, EGAT และ Supplier คุยแยกกัน บทบาทไม่ชัดว่าใครเจรจา free-time ใครคุม timeline การออกของ และไม่มีที่ประชุมร่วม [Supply Chain Management] — ต้องมองทั้งโซ่ตั้งแต่โรงงาน Supplier ถึงไซต์ EGAT ในฐานะ Order Fulfillment เดียว ไม่ใช่ให้แต่ละแผนกดูเฉพาะส่วนตัวเอง จุดรอยต่อระหว่างหน่วยงานคือจุดที่ข้อมูลหาย (ไม่ cc, ไม่มีข้อสรุปเรื่อง free-time, ไม่ติดตามระหว่าง FAT)
- สาเหตุราก: สัญญาณเตือนล่วงหน้าไม่ถูกยกระดับ: Arrival Notice และอีเมลเตือน demurrage ถูกส่งต่อด้วยการ forward อย่างเดียว ไม่มีเกณฑ์ escalation และไม่มีนาฬิกานับถอยหลัง free-time [Total Quality Management (TQM)] — การตัดสินใจต้องอิงข้อมูล ต้องมีระบบที่ทำให้ข้อมูลวิกฤตปรากฏต่อผู้มีอำนาจตัดสินใจโดยอัตโนมัติ ไม่ขึ้นกับว่ามีคนเปิดอ่านอีเมลหรือไม่
- สาเหตุราก: Mental Model 'ค่าใช้จ่ายเกินไม่กระทบ เพราะมี contingency และ GP ยังอยู่' ทำให้ความเสียหายส่วนเพิ่มถูกมองข้าม และไม่เกิดแรงขับให้หยุดเลือดเร็ว [Business Philosophy (ปรัชญาธุรกิจ 8 ขั้น)] — งานสำเร็จเมื่อพิสูจน์กำไรและเงินสดได้จริง contingency มีไว้รองรับความไม่แน่นอนทางเทคนิค ไม่ใช่ค่าปรับที่ป้องกันได้ เงิน 15 ล้านคือกำไรที่หายไปจริงและขัดหลัก Positive Cashflow, No Risk
- สาเหตุราก: ไม่มีการคำนวณต้นทุนต่อวันของความล่าช้าแบบส่วนเพิ่ม ทำให้ไม่เห็นว่าการเร่งเคลียร์เอกสาร 1 วันมีมูลค่าเท่าใดเมื่อเทียบกับค่าปรับรายวันของราว 200 ตู้ [Marginal Concept (ΔOutput/ΔInput)] — ΔCost ต่อวันของ demurrage, detention และ rent ควรเป็นตัวเลขที่ทุกคนเห็น เพื่อตัดสินใจลงทุนเพิ่ม เช่น จ้าง Customs Broker ผู้เชี่ยวชาญหรือเร่งเจรจาขยาย free-time ทันทีเมื่อ ΔCost ของการรอสูงกว่า ΔCost ของการแก้
- สาเหตุราก: องค์ความรู้พิธีการพิเศษ (ใบขนหลายเที่ยวเรือ, การขอสงวนสิทธิ์ภาษีกับศุลกากร, ใบอนุญาต สมอ.) ฝากอยู่กับบุคคลและไม่ได้ถูกบันทึกเป็นมาตรฐาน [Intellectual Capital] — Structural Capital ด้านพิธีการนำเข้าของงาน Substation ยังไม่ถูกแปลงจาก Human Capital เป็นคู่มือ checklist หรือ template เมื่อเจอเคสครั้งแรก องค์กรจึงต้องเรียนรู้ใหม่ด้วยต้นทุนสูง
- สาเหตุราก: องค์กรไม่ได้เรียนรู้แบบระบบ ทุกฝ่ายมองว่าเป็น exceptional case จากปัจจัยภายนอก (Supplier, EGAT) แทนที่จะมองโครงสร้างที่ทำให้ปัจจัยภายนอกกลายเป็นความเสียหาย [Fifth Discipline — Learning Organization] — Systems Thinking: ความล่าช้าเกิดจากลูปที่ Supplier เปลี่ยนแผน ทำให้เอกสารต้องแก้ ของถึงท่าก่อนเอกสารพร้อม และค่าปรับสะสม ร่วมกับลูปที่สัญญาณเตือนไม่ป้อนกลับ ต้องปรับ Mental Model จาก 'เคสพิเศษ' เป็น 'ความเสี่ยงที่จะเกิดซ้ำในทุกโครงการนำเข้า'
- สาเหตุราก: PM ของโครงการต้องทำงานข้ามสาย (ต้นทุน, Supplier, EGAT, ศุลกากร) แต่ไม่มีโอกาส เครื่องมือ หรืออำนาจที่ชัดเจนในการคุมทั้งโซ่ [Individual Performance] — ผลงาน = ความสามารถ × แรงจูงใจ × โอกาส/สภาพแวดล้อม ตัวคูณที่อ่อนคือสภาพแวดล้อม ได้แก่ RACI ไม่ชัด ไม่มีเครื่องมือติดตาม และไม่มีคู่มือพิธีการพิเศษ จึงต้องแก้ที่ระบบก่อนสรุปว่าปัญหาอยู่ที่คน

## กระบวนการคิด
1. ระบุ Use Case, Job Family และระดับ Pipeline — Use Case คือการนำเข้าอุปกรณ์ GIS สำหรับ Substation ของ EGAT สองสถานี (J2412) ที่เคลียร์สินค้าล่าช้า Job Family หลักคือ Project Management (PSP102) และเกี่ยวข้องกับ Procurement/Logistics และ Customs Clearance ผู้ที่เกี่ยวข้องอยู่ในหลายระดับของ Leadership Pipeline ได้แก่ ผู้ปฏิบัติ (เจ้าหน้าที่ออกของ) หัวหน้างาน (Manage Others) PM (Manage Managers หรือ Functional) และผู้บริหารที่อนุมัติ ข้อสรุปคือปัญหาเป็นรอยต่อข้ามสายและข้ามระดับ จึงต้องแก้ทั้งชั้น Operational และชั้น Tactical/Business ใช้ leadership-pipeline และ level-of-strategy ตรวจว่าการตัดสินใจแต่ละเรื่องถูกวางไว้ถูกชั้นหรือไม่ เช่น เรื่อง free-time ที่ไม่มีใครเป็นเจ้าของการตัดสินใจ
2. ดึง Paradigm 3 ชุด — common.core: business-philosophy, output-outcome-impact, scientific-problem-solving, power-of-change, 7-thinking | common.leveled: leadership-pipeline, individual-performance, fifth-discipline, the-hierarchies-of-planning | jobFamilies (Project Management/Logistics): supply-chain-management, feasibility-paradigm, bid-tender-proposals, tendering-revenue-stream-flow, total-quality-control-tqc-management, total-quality-management-concept-tqm, marginal-concept, digital-engineering-and-life-cycle-costi, total-customer-solution-process-tcs-proc ข้อสรุปคือโจทย์ซับซ้อนหลายชั้น จึงใช้ 7-thinking แบบผสม ได้แก่ Evidence-based จากบันทึก 5 ฉบับ, Systematic สำหรับ timeline, Holistic สำหรับทั้งโซ่ และ Practical สำหรับมาตรการที่ใช้ได้ทันที
3. ใช้ Principle ตั้งคำถามกับปัญหา — scientific-problem-solving: นิยามปัญหาว่าสินค้าราว 200 ตู้ค้างท่าเกิน free-time เพราะเอกสารและใบอนุญาตไม่พร้อมก่อนของถึง สมมติฐานคือไม่มี Gate ก่อนลงเรือและไม่มีเจ้าของ timeline ซึ่งหลักฐานยืนยันจาก timeline: shipment แรกถึง 7 ก.ค. 67 เอกสารหลายเที่ยวเรือเสร็จปลาย ก.ค. 67 เกิน free-time ราว 20 วัน | feasibility-paradigm: ด้านกฎหมายและความเสี่ยงไม่ได้ถูกประเมินตอน Bid | end-way-mean: End คือส่งของถึงไซต์ตรงเวลาโดยไม่มีค่าปรับ Way คือการเคลียร์ภายใน free-time ส่วน Mean ไม่พอ ทั้งคน ความรู้ใบขนหลายเที่ยวเรือ และเครื่องมือเตือน | marginal-concept: ต้นทุนรายวันของการรอสูงกว่าต้นทุนการแก้มาก | business-philosophy: ขั้น 'ส่งงาน' และ 'พิสูจน์กำไร' ล้มแม้ขั้น 'ขายได้' สำเร็จ ข้อสรุปคือรากเหตุอยู่ที่กระบวนการและโครงสร้าง ไม่ใช่อาการที่ท่าเรือ
4. ออกแบบ Solution อ้างอิง Paradigm — ออกแบบ 3 ระดับ Conservative คือมาตรฐานและ Checklist ปิดช่องโหว่ทันทีด้วย TQC, SCM และ intellectual-capital Medium คือปรับโครงสร้างเป็น Integrated Logistics Control พร้อม Gate และสัญญามาตรฐานด้วย the-hierarchies-of-planning, bid-tender-proposals, chase-sale-operation-planning และ feasibility-paradigm Aggressive คือแพลตฟอร์มดิจิทัลและเปลี่ยน Logistics เป็นความสามารถแข่งขันและบริการ TCS ด้วย digital-manufacturing-platform, bm-ai-002, delta-model และ moat-คูเมือง ทุก option แบ่ง Operation Scenario คือการทำงานหน้างาน และ Business Scenario คือการปกป้องกำไร การเรียกร้องค่าเสียหาย และการสร้างความได้เปรียบ อย่างสมดุล เปิดเอกสารเชิงลึกของแต่ละ Paradigm จาก docUrlPattern ก่อนลงรายละเอียด
5. ประเมินผลด้วย Output·Outcome·Impact และบันทึกกลับ Library — ตั้ง KPI ให้วัดถึง Outcome ตาม output-outcome-impact เช่น ค่า demurrage ต่อโครงการ และสัดส่วน shipment ที่ผ่าน Gate ก่อนลงเรือ ไม่ใช่แค่ 'มี checklist แล้ว' จากนั้นทบทวนรายไตรมาสตาม strategy-cycle-flow เพื่อเก็บ Emergent learning และบันทึกเคส J2412 เข้า Paradigm Library ตามกติกา welcome-guide ในรูป Case Study ที่ไม่ระบุตัวบุคคล ใช้สอนรุ่นถัดไปผ่าน fifth-discipline (Team Learning) และ power-of-change (Accountability ต่อผลลัพธ์)

## [Conservative] Import Readiness Checklist + RACI + Lessons Learned Case J2412
ปิดช่องโหว่ที่เห็นชัดด้วยมาตรฐานงาน เอกสารมาตรฐาน และเกณฑ์ escalation โดยไม่ต้องเปลี่ยนโครงสร้าง และเปลี่ยนเคส J2412 ให้เป็นองค์ความรู้ที่สอนได้
กรอบเวลา: 0–3 เดือน
การลงทุน: ต่ำ — ใช้เวลาของทีมภายในจัดทำเอกสาร คู่มือ และอบรม ไม่ต้องลงทุนระบบ
Operation Scenario:
  - จัดทำ Import Readiness Checklist สำหรับงาน Substation ครอบคลุม: พิกัด HS ที่ EGAT ยืนยันเป็นลายลักษณ์อักษร, AK Form/Certificate of Origin ตรงกับพิกัดที่ยืนยัน, test report ได้รับอนุมัติ, ใบอนุญาตพิเศษ (สมอ. สำหรับ SF6 และอื่นๆ), รูปภาพและ drawing ก่อนลงเรือ, แผนจำนวน shipment และความจำเป็นของใบขนหลายเที่ยวเรือ, free-time ที่ยืนยันแล้วต่อสายเรือ
  - กำหนด RACI ของการนำเข้าแต่ละโครงการ: ใครเจรจา free-time, ใครคุม timeline การออกของ, ใครยืนยันพิกัดกับ EGAT, ใครตรวจเอกสารก่อนส่ง (Maker-Checker บังคับสำหรับทุกเอกสารที่ส่งให้ EGAT หรือศุลกากร)
  - ตั้งกฎ Escalation: Arrival Notice หรืออีเมลเตือน demurrage ต้องยกระดับภายใน 24 ชม. ด้วยการโทรและบันทึกถึงหัวหน้างานและ PM เมื่อ free-time เหลือน้อยกว่า 5 วัน การ forward อย่างเดียวไม่ถือว่าสื่อสารแล้ว
  - ทำคู่มือพิธีการพิเศษ ได้แก่ ใบขนหลายเที่ยวเรือ (แยกตามสถานี), การขอสงวนสิทธิ์ภาษีกับศุลกากรเมื่อ Form ยังไม่ถูกต้อง, ขั้นตอน สมอ. พร้อมตัวอย่างเอกสารที่ถูกต้อง
  - เขียน Case Study J2412 แบบ blameless (ใช้บทบาท ไม่ใช้ชื่อบุคคล) พร้อม timeline สาเหตุ ตัวเลขความเสียหาย และบทเรียน เข้า Paradigm Library และใช้ในการ onboard PM และเจ้าหน้าที่ออกของใหม่
  - จัด Weekly Joint Meeting ของโครงการที่มีการนำเข้า โดยมี PM จัดซื้อ ฝ่ายออกของ และผู้ประสาน EGAT อยู่ในห้องเดียวกัน ใช้ control list เดียวกัน
Business Scenario:
  - รวบรวมหลักฐานเพื่อเรียกร้องค่าเสียหายจาก Supplier ในประเด็นที่อยู่ในความรับผิดของ Supplier เช่น การไม่แก้พิกัดบน AK Form 2 shipment ที่ทำให้เสียสิทธิภาษี 5%, ส่งของไม่ครบ (VT), Invoice/Packing ผิด และการเปลี่ยนจำนวน shipment โดยไม่แจ้งล่วงหน้า
  - ตรวจสอบกับศุลกากรว่ายังขอคืนอากรส่วนต่างได้หรือไม่ หากได้ Form ที่ถูกต้องภายหลัง และเร่งดำเนินการก่อนหมดอายุสิทธิ
  - เพิ่มบรรทัด Logistics & Customs Risk ใน Bid Template ของงานนำเข้า (ค่าขนส่งตามจำนวนตู้และ shipment จริง, buffer demurrage, ค่าใบอนุญาต) แทนการอ้างตัวเลขจากโครงการอื่นโดยไม่ปรับบริบท
  - แยกบันทึกค่า demurrage ออกจาก contingency ทางบัญชีโครงการ เพื่อให้เห็นเป็นต้นทุนจากความเสียหายที่ป้องกันได้ ไม่ถูกกลบใน GP
Paradigm ที่ใช้:
  - Total Quality Control (TQC): Checklist และ Maker-Checker คือมาตรฐานงานที่จุดเกิดงาน ทำให้เอกสารผิด (พิมพ์ผิด พิกัดไม่ตรง ไม่แยกตามสถานี) ถูกจับได้ก่อนส่ง EGAT แทนการแก้หลายรอบหลังของถึงท่า <https://jinnaphas.github.io/PCCkm/#/doc/total-quality-control-tqc-management>
  - Intellectual Capital: แปลงความรู้ใบขนหลายเที่ยวเรือที่อยู่กับคนเพียงคนเดียว ให้เป็น Structural Capital ในรูปคู่มือ ตัวอย่างเอกสาร และ Case Study ที่ใช้ซ้ำได้ทุกโครงการ <https://jinnaphas.github.io/PCCkm/#/doc/intellectual-capital>
  - Supply Chain Management: RACI และ Weekly Joint Meeting เชื่อมรอยต่อระหว่าง Supplier → จัดซื้อ → ฝ่ายออกของ → EGAT → ศุลกากร → ไซต์ ให้เป็นกระบวนการ Order Fulfillment เดียว <https://jinnaphas.github.io/PCCkm/#/doc/supply-chain-management>
  - Power of Change: นิยาม Accountability ใหม่จาก 'ส่งต่อแล้ว' เป็น 'ปิดเรื่องแล้ว' การยกระดับสัญญาณเตือนจนผู้ตัดสินใจรับทราบคือหน้าที่ ไม่ใช่การ forward <https://jinnaphas.github.io/PCCkm/#/doc/power-of-change>
  - Scientific Problem Solving: Case Study เขียนตามลำดับ นิยามปัญหา → สมมติฐาน → หลักฐานจาก timeline → รากเหตุ → มาตรการกันเกิดซ้ำ เพื่อสอนวิธีคิด ไม่ใช่แค่เล่าเหตุการณ์ <https://jinnaphas.github.io/PCCkm/#/doc/scientific-problem-solving>
KPI output: Import Readiness Checklist และ RACI template ใช้งานได้ภายใน 30 วัน · คู่มือพิธีการพิเศษ 3 เรื่อง (หลายเที่ยวเรือ, สงวนสิทธิ์ภาษี, สมอ.) เผยแพร่ใน Library · Case Study J2412 ถูกบันทึกและใช้ในการอบรม PM ทุกคนใน PSP102 · เอกสาร claim ถึง Supplier ยื่นครบ
KPI outcome: ค่า demurrage/detention ต่อโครงการนำเข้าลดลงเหลือใกล้ 0 · ไม่มีเคสสินค้าถึงท่าเกิน free-time โดยไม่มีการ escalate · จำนวนรอบแก้เอกสารต่อ shipment ไม่เกิน 1 รอบ · มูลค่าที่เรียกคืนได้จาก Supplier หรือศุลกากรเทียบกับความเสียหาย 15 ล้านบาท
KPI impact: ความเสียหายที่ป้องกันได้ไม่ถูกกลบใน contingency อีก และ GP จริงตรงกับที่ประเมิน · วัฒนธรรมการเรียนรู้แบบ blameless ในงานโครงการ · ความเชื่อมั่นของ EGAT ต่อการส่งมอบของ PSP
ความเสี่ยง:
  - Checklist กลายเป็นงานเอกสารที่ติ๊กโดยไม่ตรวจจริง หากไม่มีการ audit
  - เครื่องมือยังพึ่งวินัยคน ถ้ามีหลายโครงการพร้อมกันอาจหลุดอีก
  - การเรียกร้องจาก Supplier อาจไม่สำเร็จ หากสัญญาเดิมไม่มีข้อกำหนดรองรับ
  - บรรยากาศหลังการสอบสวนอาจทำให้คนไม่กล้าเปิดเผยปัญหา หากไม่สื่อสารว่าเป็น blameless learning

## [Medium] Integrated Project Logistics Control + Pre-shipment Gate + สัญญามาตรฐาน
ปรับโครงสร้างบางส่วนด้วยการตั้งเจ้าของ Logistics แบบ end-to-end ต่อโครงการ ใส่ Gate บังคับก่อนลงเรือ และเปลี่ยนสัญญากับ Supplier และ EGAT ให้โอนหรือจำกัดความเสี่ยงตั้งแต่ขั้น Bid
กรอบเวลา: 3–9 เดือน (นำร่องกับโครงการนำเข้าโครงการถัดไปทันที)
การลงทุน: กลาง — เพิ่มบทบาท PLC หรือ re-assign คน, ค่าที่ปรึกษากฎหมายสัญญา, ค่าสัญญา Broker ระยะยาว
Operation Scenario:
  - ตั้งบทบาท Project Logistics Coordinator (PLC) ต่อโครงการนำเข้า เป็นเจ้าของ timeline ตั้งแต่โรงงาน Supplier ถึงไซต์ และรายงานตรงต่อ PM
  - บังคับ Pre-shipment Gate (Go/No-Go) ก่อนอนุญาตให้ Supplier ลงเรือ: พิกัด HS ยืนยันโดย EGAT, test report อนุมัติแล้ว, ใบอนุญาตพิเศษพร้อม, เอกสาร Invoice/Packing/AK Form ผ่าน Maker-Checker, free-time ยืนยันเป็นลายลักษณ์อักษร หากไม่ผ่าน ให้เลื่อนการลงเรือ เพราะต้นทุนเลื่อนต่ำกว่าค่าปรับที่ท่า
  - จัด Logistics & Clearance Planning รายสัปดาห์แบบ S&OP: ใช้แผนส่งของจริงของ Supplier เทียบกับความพร้อมเอกสารและกำลังคนฝ่ายออกของในที่ประชุมเดียว ปรับแผนวิ่งตามการเปลี่ยนแปลงของ Supplier ทันที
  - ใช้ Demurrage Clock Board ที่แสดงจำนวนวันที่เหลือของ free-time ต่อ shipment และต้นทุนต่อวันหากเกิน (ΔCost/วัน) ให้ PM และผู้บริหารเห็นพร้อมกัน
  - ใช้ FAT เป็นจุดตรวจ Logistics ด้วย นอกจากตรวจอุปกรณ์ ให้ปิดประเด็นค้างกับ Supplier ระหว่าง FAT ได้แก่ free-time แผน shipment รูปภาพ drawing และของครบตาม Packing List
  - จัดทำ Customs Pre-clearance กับ EGAT ส่งรูปภาพ drawing และ spec ให้ EGAT ยืนยันพิกัดก่อนผลิตเสร็จ ไม่ใช่หลังลงเรือ
Business Scenario:
  - สัญญามาตรฐานกับ Supplier ต่างประเทศ: กำหนด free-time ขั้นต่ำต่อสายเรือ, ห้ามเปลี่ยนจำนวน shipment โดยไม่ได้รับอนุมัติ, Supplier รับผิดอากรส่วนต่างเมื่อ AK Form ผิดหรือไม่แก้ตามคำขอ, penalty กรณีส่งของไม่ครบ และพิจารณา Incoterm ที่เหมาะสมกับความสามารถของ PSP
  - ปรับกระบวนการ Bid ให้มี Logistics Feasibility เป็นส่วนหนึ่งของ Bid/No-Bid ประเมินจำนวนตู้ shipment พิกัด สิทธิ FTA และใบอนุญาต แล้วตีราคาความเสี่ยงเข้า Bid ด้วยหลัก Target Cost
  - เจรจาเงื่อนไขกับ EGAT ในสัญญาครั้งถัดไป ให้กำหนดระยะเวลาการยืนยันพิกัดและการลงนามเอกสารของ EGAT ชัดเจน และกำหนดว่าความล่าช้าจากฝั่งผู้ว่าจ้างไม่ใช่ความรับผิดของ PSP
  - ทำสัญญาระยะยาวกับ Customs Broker และ Freight Forwarder ที่มีประสบการณ์งานอุปกรณ์ไฟฟ้าขนาดใหญ่และใบขนหลายเที่ยวเรือ เพื่อเติมความสามารถที่ขาดได้เร็วโดยไม่ต้องสร้างเองทั้งหมด
  - สร้าง Logistics Cost Database จากโครงการจริง (ต่อตู้ ต่อ shipment ต่อประเภทอุปกรณ์) เพื่อใช้ประมาณการ Bid ครั้งถัดไป
Paradigm ที่ใช้:
  - Feasibility Paradigm (Go / No-Go): ใช้ Gate Go/No-Go สองจุด: ตอน Bid ประเมินด้านกฎหมาย/ความเสี่ยงและการเงินของพิธีการนำเข้า และตอน Pre-shipment ตัดสินว่าจะปล่อยให้ลงเรือหรือไม่ ป้องกันไม่ให้ทรัพยากรถูกปล่อยออกไปก่อนความพร้อมครบ <https://jinnaphas.github.io/PCCkm/#/doc/feasibility-paradigm>
  - Bid, Tender & Proposals: ประเมินความเสี่ยงสัญญาก่อนยื่นและออกแบบเงื่อนไข Supplier และผู้ว่าจ้างให้แบ่งความรับผิดชัด เปลี่ยนจากการรับความเสี่ยงทั้งหมดไว้เอง เป็นการโอนความเสี่ยงไปยังฝ่ายที่ควบคุมความเสี่ยงนั้นได้ <https://jinnaphas.github.io/PCCkm/#/doc/bid-tender-proposals>
  - Chase Sale & Operation Planning (S&OP): ประยุกต์ S&OP แบบ Chase กับ Logistics: เมื่อ Supplier เปลี่ยนจำนวน shipment ให้ปรับแผนเอกสารและกำลังคนเคลียร์ของทันทีในที่ประชุมเดียว แทนการรู้ทีหลังแบบที่เกิดในเคสนี้ <https://jinnaphas.github.io/PCCkm/#/doc/chase-sale-operation-planning>
  - Marginal Concept (ΔOutput/ΔInput): Demurrage Clock Board แสดง ΔCost ต่อวันของการรอ ใช้ตัดสินใจลงทุนเพิ่มที่หน่วยสุดท้าย เช่น จ้าง Broker เร่งด่วนหรือขอขยาย free-time เมื่อมูลค่าการรอสูงกว่าต้นทุนการแก้ <https://jinnaphas.github.io/PCCkm/#/doc/marginal-concept>
  - The New Price/Profit/Cost Equation: ใน Bid ใช้สมการ Market Price − Profit = Target Cost โดยต้นทุน Logistics และความเสี่ยงพิธีการต้องอยู่ใน Target Cost ตั้งแต่ต้น ไม่ใช่ปล่อยให้ไปกิน contingency และ GP ภายหลัง <https://jinnaphas.github.io/PCCkm/#/doc/the-new-price-profit-cost-equation>
  - The Hierarchies of Planning: เชื่อม Tactical Plan (แผน Logistics ของโครงการ) ลงสู่ Operational Plan (Checklist และ Clock Board รายวัน) ไม่ให้ขาดตอนระหว่างแผนโครงการกับงานหน้าท่า <https://jinnaphas.github.io/PCCkm/#/doc/the-hierarchies-of-planning>
KPI output: Pre-shipment Gate ถูกใช้ใน 100% ของโครงการนำเข้าใหม่ · สัญญามาตรฐานกับ Supplier ต่างประเทศพร้อมข้อกำหนด Logistics · Logistics Feasibility อยู่ใน Bid/No-Bid ทุกงานที่มีการนำเข้า · Logistics Cost Database ครบทุกโครงการย้อนหลัง 3 ปี
KPI outcome: สัดส่วน shipment ที่ผ่าน Gate ครบก่อนลงเรือมากกว่า 95% · ค่า demurrage/detention ต่อมูลค่าอุปกรณ์นำเข้าลดลงอย่างมีนัยสำคัญเทียบกับ J2412 · ส่วนต่างงบ Logistics ระหว่าง Bid กับ Actual แคบลงเหลือไม่เกิน ±15% · ไม่มีการเสียสิทธิ FTA จากความผิดพลาดของเอกสาร
KPI impact: GP จริงของโครงการ Substation ตรงกับ GP ที่ Bid อย่างสม่ำเสมอ · ความสามารถยื่น Bid ที่มีการนำเข้าซับซ้อนด้วยความมั่นใจและราคาแข่งขันได้ · Positive Cashflow ของงานโครงการดีขึ้นจากการไม่มีค่าปรับที่ไม่คาดคิด
ความเสี่ยง:
  - Supplier รายใหญ่อาจไม่ยอมรับเงื่อนไขสัญญาใหม่ ต้องใช้อำนาจต่อรองหรือยอมจ่ายเพิ่ม
  - การเลื่อนลงเรือเพื่อรอ Gate อาจกระทบ timeline ส่งมอบให้ EGAT จึงต้องวาง Gate ให้เร็วพอในแผน
  - เพิ่มบทบาท PLC ต้องใช้คนที่มีทั้งความรู้ Logistics และโครงการ ซึ่งหายาก
  - การพึ่ง Broker ภายนอกอาจทำให้ความรู้ไม่สะสมในองค์กร หากไม่มีการถ่ายทอด

## [Aggressive] Digital Project Logistics Platform + Logistics เป็นความสามารถแข่งขัน (TCS ครบวงจร)
เปลี่ยนเกมด้วยแพลตฟอร์มข้อมูลกลางที่ติดตามทุก shipment และเอกสารแบบ real-time พร้อม AI ช่วยเตือนและตรวจเอกสาร แล้วยกระดับความสามารถส่งมอบอุปกรณ์นำเข้าครบวงจรให้เป็นจุดขาย TCS และ Moat ของ PSP
กรอบเวลา: 9–24 เดือน (นำร่อง 12 สัปดาห์ตาม Accelerator Playbook แล้วขยาย)
การลงทุน: สูง — พัฒนาแพลตฟอร์มและ AI, เชื่อมระบบภายนอก, ทีมดูแลระบบ และงานเปลี่ยนแปลงองค์กร ควรตัดสินใจหลัง Conservative/Medium พิสูจน์ผลแล้ว
Operation Scenario:
  - สร้าง Project Logistics Platform เป็น Single Source of Truth เชื่อมแผน shipment จาก Supplier, สถานะเอกสาร, Arrival Notice จากสายเรือ, free-time และสถานะใบอนุญาต ให้ทุกฝ่ายเห็นข้อมูลชุดเดียวกัน
  - ใช้ AI อ่านอีเมลสายเรือและ Supplier (Arrival Notice, demurrage warning, การเปลี่ยนแผน shipment) แล้วสร้าง alert และ escalation อัตโนมัติ ตัดปัญหาการ forward แล้วไม่มีคนอ่าน
  - ใช้ AI ช่วยตรวจความสอดคล้องของเอกสาร ระหว่าง Invoice, Packing List, AK Form, พิกัด HS ที่ EGAT ยืนยัน และแบบฟอร์มใบขนหลายเที่ยวเรือ ก่อนส่ง โดยมีคนตรวจรับรองขั้นสุดท้าย
  - สร้างฐานความรู้พิกัด HS และใบอนุญาตของอุปกรณ์ Substation (GIS, Transformer, SF6, VT/CT ฯลฯ) จากทุกโครงการ ให้ค้นและใช้ซ้ำได้
  - พัฒนาตามโปรแกรม AI ของกลุ่มด้วย Stage-Gate G1–G5 เริ่มนำร่องกับโครงการนำเข้าโครงการเดียว แล้วขยายทั้ง PSP
Business Scenario:
  - ยกระดับข้อเสนอต่อ EGAT และ กฟภ./กฟน. เป็น Total Customer Solution ที่รวม Delivery & Customs Assurance (ส่งถึงไซต์ตรงเวลา พร้อมเอกสารครบ) เป็นจุดต่างใน Bid เทียบกับคู่แข่งที่ขายเพียงอุปกรณ์และติดตั้ง
  - ใช้ข้อมูล Logistics สะสมจากทุกโครงการเป็นสินทรัพย์ เพื่อประมาณการ Bid ได้แม่นกว่าคู่แข่ง เจรจา Supplier และสายเรือด้วยข้อมูลจริง และลดต้นทุนรวม
  - พิจารณาเปิดบริการ Project Logistics & Customs ให้บริษัทในกลุ่ม PCC ที่มีงานนำเข้าอุปกรณ์ เป็นรายได้หรือการลดต้นทุนแบบ shared service
  - ทำ Long-term Contract กับ Freight Forwarder และ Broker ในรูป partnership แบ่งผลประโยชน์ตาม KPI ส่งตรงเวลา ไม่ใช่จ่ายต่อครั้ง
  - ใส่ Logistics Excellence เป็นส่วนหนึ่งของ Smart Grid Bets ของกลุ่ม เพราะงาน Smart Transformer, AMI และ Data Center ล้วนพึ่งการนำเข้าอุปกรณ์
Paradigm ที่ใช้:
  - Digital Manufacturing Platform: ประยุกต์แนวคิด Single Source of Truth จากแพลตฟอร์มการผลิต มาใช้กับ Logistics ของโครงการ เชื่อม Supplier สายเรือ ฝ่ายออกของ PM และ EGAT ให้เห็นสถานะเดียวกัน แก้ปัญหาข้อมูลกระจายและรู้ทีหลัง <https://jinnaphas.github.io/PCCkm/#/doc/digital-manufacturing-platform>
  - AI Transformation — คู่มือโค้ช COO & Accelerator Playbook: ใช้ Playbook 12 สัปดาห์และ Stage-Gate G1–G5 พัฒนา AI alert และ AI ตรวจเอกสาร จากไอเดียถึงใช้งานจริง ตามหลัก Human-AI ที่ให้คนตัดสินใจขั้นสุดท้าย <https://jinnaphas.github.io/PCCkm/#/doc/bm-ai-002>
  - Delta Model (Hax): ย้ายตำแหน่งจากการแข่งที่ตัวอุปกรณ์ (Best Product) ไปสู่ Total Customer Solution ที่รับประกันการส่งมอบครบวงจร ทำให้ลูกค้าผูกพันกับความสามารถส่งมอบของ PSP <https://jinnaphas.github.io/PCCkm/#/doc/delta-model>
  - Total Customer Solution Process (TCS): ออกแบบข้อเสนอที่วิเคราะห์ปัญหาลูกค้าทั้งระบบ ซึ่ง EGAT เองก็เจ็บจากความล่าช้า แล้วรวม Delivery & Customs Assurance เข้าในโซลูชันและดูแลต่อเนื่อง <https://jinnaphas.github.io/PCCkm/#/doc/total-customer-solution-process-tcs-proc>
  - Moat (คูเมือง): ข้อมูล Logistics และฐานความรู้พิกัด HS ของอุปกรณ์ Substation ที่สะสมหลายโครงการ คือ Moat ด้านข้อมูลและต้นทุนต่ำกว่า ที่คู่แข่งเห็นแล้วตามไม่ทัน <https://jinnaphas.github.io/PCCkm/#/doc/moat-%E0%B8%84%E0%B8%B9%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87>
  - PCC Smart Grid — 6 Strategic Bets: เชื่อม Logistics Excellence เข้ากับ 6 Strategic Bets ของ Smart Grid เพราะทุกเดิมพันต้องนำเข้าอุปกรณ์ ความสามารถนี้จึงทำซ้ำได้และสะสมความได้เปรียบข้ามธุรกิจ <https://jinnaphas.github.io/PCCkm/#/doc/bm-str-001>
KPI output: Project Logistics Platform ใช้งานจริงกับโครงการนำร่อง ผ่าน Gate G5 · AI alert และ AI document check ครอบคลุม 100% ของ shipment ในระบบ · ฐานความรู้พิกัด HS ของอุปกรณ์ Substation ครอบคลุมอุปกรณ์หลักทั้งหมด · TCS Factsheet ที่รวม Delivery & Customs Assurance
KPI outcome: เวลาตั้งแต่สินค้าถึงท่าจนเคลียร์ออกเฉลี่ยน้อยกว่า free-time อย่างสม่ำเสมอ · สัญญาณเตือนถูกยกระดับภายใน 24 ชม. 100% · Win Rate ของงาน Bid ที่ใช้ TCS แบบรวม Logistics สูงขึ้น · ต้นทุน Logistics ต่อมูลค่าโครงการต่ำกว่าค่าเฉลี่ยในอดีต
KPI impact: PSP เป็นผู้นำด้านความน่าเชื่อถือในการส่งมอบงาน Substation ในสายตา EGAT และการไฟฟ้า · Logistics Data เป็นสินทรัพย์และ Moat ของกลุ่ม PCC · รองรับการขยายสู่ Platform/Ecosystem ด้านพลังงานโดยไม่ติดคอขวดการนำเข้า
ความเสี่ยง:
  - ลงทุนระบบสูงแต่ปริมาณโครงการนำเข้าต่อปีอาจไม่มากพอให้คุ้ม ต้องตรวจด้วย Feasibility ก่อน
  - การเชื่อมข้อมูลกับ Supplier ต่างประเทศและสายเรือหลายรายทำได้ยาก
  - AI อาจตรวจเอกสารพลาด หากข้อมูลฝึกไม่พอ ต้องคงขั้น Human Check
  - การขาย Delivery Assurance เท่ากับรับความเสี่ยงเพิ่ม หากระบบยังไม่สุก อาจเสียหายมากขึ้น
  - ความเสี่ยงด้านการเปลี่ยนแปลงพฤติกรรม หากผู้ใช้ไม่ใช้ระบบจริง

## ควรตรวจสอบก่อนตัดสินใจ
- ข้อมูล free-time ขัดกัน: บันทึกหนึ่งระบุ 14 วัน อีกบันทึกระบุ 5–15 วัน ควรตรวจเงื่อนไขจริงของแต่ละสายเรือ (Sinokor, Maersk) และว่ามีการยืนยันเป็นลายลักษณ์อักษรหรือไม่
- ข้อมูลงบขัดกัน: บันทึกหนึ่งระบุงบเริ่ม 2 ล้านแล้วปรับเป็น 8 ล้าน อีกบันทึกระบุ 8 ล้านตั้งแต่แรก ควรตรวจเอกสาร Bid และ Budget revision จริง
- แยกตัวเลข 15 ล้านบาท (ความเสียหาย) กับ 28 ล้านบาท (actual ค่าขนส่งและออกของ) ให้ชัด: ส่วนใดเป็น demurrage, rent, detention, อากรส่วนต่าง และส่วนใดเป็นค่าขนส่งปกติที่ประมาณการต่ำเกินไป แยกตามสถานีลำพูนและแม่เมาะ
- ตรวจสัญญากับ Hyundai: Incoterm, เงื่อนไข free-time, ความรับผิดเรื่องเอกสาร/AK Form/การส่งของไม่ครบ (VT) เพื่อประเมินโอกาสเรียกร้องค่าเสียหาย
- ตรวจสัญญากับ EGAT: ใครเป็นผู้นำเข้า ใครรับผิดอากร และเงื่อนไขเมื่อความล่าช้าเกิดจากฝั่ง EGAT (การเปลี่ยนพิกัด การอนุมัติเอกสารช้า)
- ตรวจกับศุลกากรว่ายังขอคืนอากรส่วนต่าง 5% ของ 2 shipment ได้หรือไม่ หากได้ AK Form ที่ถูกต้องภายหลัง และกรอบเวลาของสิทธิ
- สร้าง timeline รายวันของทุก shipment (วันลงเรือ วันถึงท่า วันหมด free-time วันเอกสารพร้อม วันได้ใบอนุญาต สมอ. วันนำของออก) เพื่อหาคอขวดที่แท้จริง
- ตรวจเหตุผลที่ EGAT เปลี่ยนพิกัด HS และว่ามีกระบวนการยืนยันพิกัดล่วงหน้ากับ EGAT ได้ตั้งแต่ขั้นใด
- ตรวจว่าเหตุใดอุปกรณ์ลงเรือก่อน test report ได้รับอนุมัติ ใครตัดสินใจ และมีเกณฑ์อะไร
- ตรวจการใช้ contingency 10% ของโครงการแม่เมาะ และสถานะ GP จริงของทั้งสองสถานีหลังรวมความเสียหาย
- ตรวจว่าโครงการอื่นใน PSP ที่มีการนำเข้าแบบหลาย shipment ในอดีตหรือปัจจุบันมีความเสี่ยงแบบเดียวกันหรือไม่ เพื่อประเมินขอบเขตของปัญหาเชิงระบบ
