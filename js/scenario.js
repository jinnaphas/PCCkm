/*
 * Scenario Studio — Module วิเคราะห์ Use Case/ปัญหา ด้วย Paradigm Knowledge
 * เรียก Claude API ตรงจาก browser (ผู้ใช้ใส่ API key เอง เก็บใน localStorage เครื่องตัวเอง)
 * อีกทางเลือก: ใช้ผ่าน claude.ai artifact (ไม่ต้องมี key) — ลิงก์อยู่ในหน้า
 */

const SC_KEY_STORAGE = 'pl_scenario_api_key';
const SC_MODEL = 'claude-opus-5-5';
const SC_ARTIFACT_URL = 'https://claude.ai/artifact/HMnTNgriXRG61ZMotzYMbg';

let scKnowledge = null;   // paradigm-knowledge.json (โหลดครั้งเดียว)
let scPrefillProblem = ''; // โจทย์ที่ส่งต่อมาจาก War Room (เติมให้ครั้งเดียวตอนเปิดหน้า)
let scAbort = null;       // AbortController ของการเรียกที่กำลังทำงาน
let scLastResult = null;

/* ---------- knowledge ---------- */

async function scLoadKnowledge() {
  if (scKnowledge) return scKnowledge;
  const res = await fetch('data/paradigm-knowledge.json');
  if (!res.ok) throw new Error('โหลด paradigm-knowledge.json ไม่สำเร็จ');
  scKnowledge = await res.json();
  return scKnowledge;
}

function scParadigmLines(K) {
  const ps = K.paradigms || {};
  return Object.keys(ps)
    .map((id) => `${id} | ${ps[id].title || id} | ${ps[id].principle || ''}`)
    .join('\n');
}

function scParadigmTitle(K, id) {
  return (K.paradigms && K.paradigms[id] && K.paradigms[id].title) || id;
}

/* ---------- attachments ---------- */

const scAtts = []; // {id, file, kind:'image'|'pdf'|'doc', name, status, text, note}
let scAttSeq = 0;
const scLibs = {};

function scLoadScript(src) {
  if (!scLibs[src]) {
    scLibs[src] = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = () => no(new Error('โหลดไลบรารีอ่านไฟล์ไม่สำเร็จ'));
      document.head.appendChild(s);
    });
  }
  return scLibs[src];
}

async function scExtractDocx(file) {
  await scLoadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
  const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return (r.value || '').trim();
}

async function scExtractXlsx(file) {
  await scLoadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return wb.SheetNames.map((nm) =>
    `== Sheet: ${nm} ==\n${window.XLSX.utils.sheet_to_csv(wb.Sheets[nm])}`).join('\n\n').trim();
}

function scFileToBase64(file) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = () => no(new Error('อ่านไฟล์ไม่สำเร็จ'));
    r.readAsDataURL(file);
  });
}

/* ย่อรูปให้ด้านยาวสุด 1568px แล้วแปลงเป็น JPEG — ลดขนาด request และพอดีกับที่โมเดลอ่าน */
async function scImageToBlock(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => no(new Error('เปิดรูปไม่สำเร็จ'));
      i.src = url;
    });
    const scale = Math.min(1, 1568 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: dataUrl.split(',')[1] } };
  } finally { URL.revokeObjectURL(url); }
}

function scRenderAtts() {
  const box = document.getElementById('sc-att-list');
  if (!box) return;
  box.innerHTML = scAtts.map((a) => `
    <div class="att-row" data-att="${a.id}">
      <span>${a.kind === 'image' ? '🖼' : '📄'}</span>
      <span class="att-name" title="${escapeHtml(a.name)}">${escapeHtml(a.name)}</span>
      <span class="att-status${a.status === 'error' ? ' err' : ''}">${a.status === 'processing' ? 'กำลังอ่านไฟล์…' : escapeHtml(a.note || '')}</span>
      <button type="button" aria-label="ลบไฟล์">✕</button>
    </div>`).join('');
  box.querySelectorAll('.att-row button').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.closest('.att-row').dataset.att);
      const i = scAtts.findIndex((a) => a.id === id);
      if (i >= 0) scAtts.splice(i, 1);
      scRenderAtts();
    };
  });
}

async function scAddFiles(files) {
  for (const file of files) {
    const nm = file.name.toLowerCase();
    const kind = (file.type || '').startsWith('image/') ? 'image' : nm.endsWith('.pdf') ? 'pdf' : 'doc';
    const a = { id: ++scAttSeq, file, kind, name: file.name, status: 'processing', text: '', note: '' };
    scAtts.push(a);
    scRenderAtts();
    try {
      if (kind === 'image') {
        a.status = 'ready'; a.note = 'รูปแนบ — AI จะดูภาพโดยตรง';
      } else if (kind === 'pdf') {
        if (file.size > 25 * 1024 * 1024) throw new Error('PDF ใหญ่เกิน 25MB — แยกไฟล์หรือเลือกเฉพาะส่วนที่ต้องใช้');
        a.status = 'ready'; a.note = 'PDF แนบ — AI อ่านทั้งข้อความและหน้าสแกนโดยตรง';
      } else if (nm.endsWith('.docx')) {
        a.text = await scExtractDocx(file);
      } else if (nm.endsWith('.xlsx') || nm.endsWith('.xls')) {
        a.text = await scExtractXlsx(file);
      } else if (nm.endsWith('.csv') || nm.endsWith('.txt') || (file.type || '').startsWith('text/')) {
        a.text = (await file.text()).trim();
      } else {
        throw new Error('ไม่รองรับไฟล์ชนิดนี้ — รองรับ PDF, .docx, .xlsx, .csv, .txt และรูปภาพ');
      }
      if (kind === 'doc') {
        if (!a.text) { a.status = 'error'; a.note = 'ไม่พบข้อความในไฟล์'; }
        else { a.status = 'ready'; a.note = `ดึงข้อความแล้ว ${a.text.length.toLocaleString()} ตัวอักษร`; }
      }
    } catch (e) {
      a.status = 'error'; a.note = String((e && e.message) || e);
    }
    scRenderAtts();
  }
}

function scDocsText(cap) {
  const docs = scAtts.filter((a) => a.kind === 'doc' && a.status === 'ready' && a.text);
  if (!docs.length) return '';
  return docs.map((a) => {
    let t = a.text;
    if (t.length > cap) t = t.slice(0, cap) + `\n…(ตัดเหลือ ${cap.toLocaleString()} ตัวอักษรแรก)`;
    return `--- ไฟล์: ${a.name} ---\n${t}`;
  }).join('\n\n');
}

/* ---------- prompt ---------- */

function scBuildPrompt(K, problem, scope, jfId, context, docsText, extraNote) {
  const guide = ((K.usageGuide && K.usageGuide.scenarioAnalysis) || []).join('\n');
  const jfInfo = jfId && K.jobFamilies && K.jobFamilies[jfId]
    ? `Job Family ที่ผู้ใช้ระบุ: ${K.jobFamilies[jfId].name || jfId}`
    : 'ผู้ใช้ไม่ระบุ Job Family — ให้วิเคราะห์เองว่าเกี่ยวกับสายงานใด';
  const scopeTxt = scope === 'operation'
    ? 'เน้น Operation Scenario (การแก้ปัญหาหน้างาน/กระบวนการ) เป็นหลัก แต่ใส่ Business Scenario โดยย่อ'
    : scope === 'business'
      ? 'เน้น Business Scenario (กลยุทธ์/รายได้/โมเดลธุรกิจ) เป็นหลัก แต่ใส่ Operation Scenario โดยย่อ'
      : 'ให้ครบทั้ง Operation Scenario และ Business Scenario อย่างสมดุล';

  const schema = {
    title: 'ชื่อ Scenario สั้นๆ',
    analysis: {
      summary: 'สรุปการวิเคราะห์ปัญหา 3-5 ประโยค ชี้ root cause chain',
      rootCauses: [{ cause: 'สาเหตุราก', paradigmId: 'id จากรายการ', note: 'มุมมองจาก paradigm นั้น' }]
    },
    thinking: [{ step: 1, name: 'ชื่อขั้น', detail: 'ทำอะไร คิดอย่างไร ได้ข้อสรุปอะไร' }],
    options: [{
      level: 'Conservative', name: 'ชื่อ option', summary: 'แนวคิดหลัก 1-2 ประโยค',
      operationScenario: ['ขั้นตอนปฏิบัติ...'],
      businessScenario: ['การเคลื่อนไหวเชิงธุรกิจ...'],
      paradigms: [{ id: 'id จากรายการ', how: 'ใช้หลักการนี้อย่างไรใน option นี้' }],
      risks: ['ความเสี่ยง...'],
      kpis: { output: ['...'], outcome: ['...'], impact: ['...'] },
      timeframe: 'กรอบเวลา', investment: 'ต่ำ/กลาง/สูง + คำอธิบายสั้น'
    }],
    verification: ['สิ่งที่ควรตรวจสอบเพิ่มก่อนตัดสินใจ']
  };

  return [
    'คุณคือที่ปรึกษากลยุทธ์อาวุโสของกลุ่ม PCC (Precise) ที่เชี่ยวชาญการใช้ Paradigm Knowledge ขององค์กรวิเคราะห์ปัญหาและออกแบบ Scenario Solution',
    '',
    '== องค์ความรู้ Paradigm ของ PCC (id | ชื่อ | หลักการ) ==',
    scParadigmLines(K),
    '',
    '== วิธีวิเคราะห์มาตรฐานของ PCC (5 ขั้น) ==',
    guide,
    '',
    '== โจทย์จากผู้บริหาร ==',
    `ขอบเขต: ${scopeTxt}`,
    jfInfo,
    context ? `บริบทเพิ่มเติม: ${context}` : '',
    'ปัญหา/Use Case:',
    '"""',
    problem,
    '"""',
    docsText ? `\n== เอกสาร/ข้อมูลแนบจากผู้ใช้ (ข้อความที่ดึงจากไฟล์ — ใช้เป็นหลักฐานประกอบการวิเคราะห์) ==\n${docsText}` : '',
    extraNote || '',
    '',
    '== สิ่งที่ต้องส่งมอบ ==',
    'ตอบเป็น JSON เท่านั้น (ไม่มีข้อความอื่นนอก JSON, ไม่ต้องใส่ code fence) ภาษาไทย ตามโครงนี้:',
    JSON.stringify(schema, null, 1),
    '',
    'ข้อกำหนด:',
    '- options ต้องมีอย่างน้อย 3 ระดับ: Conservative (ปรับน้อย เสี่ยงต่ำ), Medium (ปรับโครงสร้างบางส่วน), Aggressive (เปลี่ยนเกม ลงทุนสูง) — level ใช้คำว่า Conservative, Medium, Aggressive เท่านั้น',
    '- ทุก option ต้องอ้าง paradigms ด้วย id ที่มีจริงในรายการด้านบนเท่านั้น อย่างน้อย option ละ 3 paradigm และอธิบาย how ให้เห็นว่าหลักการถูกใช้จริง ไม่ใช่แค่ติดป้าย',
    '- thinking ต้องครบ 5 ขั้นตามวิธีวิเคราะห์มาตรฐาน และอ้างว่าแต่ละขั้นใช้ paradigm ใด',
    '- KPI แยก Output (สิ่งที่ส่งมอบ) / Outcome (การเปลี่ยนแปลงที่วัดได้) / Impact (ผลระยะยาว) ตามหลัก output-outcome-impact',
    '- ถ้าข้อมูลในโจทย์ไม่พอให้ชี้ว่าต้องตรวจสอบอะไรเพิ่มใน verification',
    '- วิเคราะห์เชิงโครงสร้างและระบบ ไม่โทษตัวบุคคล'
  ].filter(Boolean).join('\n');
}

/* ---------- Claude API (streaming) ---------- */

async function scCallClaude(apiKey, content, { signal, onProgress }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: SC_MODEL,
      max_tokens: 32000,
      stream: true,
      messages: [{ role: 'user', content }]
    })
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      msg = (err.error && err.error.message) || msg;
    } catch (_) { /* ไม่มี body */ }
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }

  // อ่าน SSE stream สะสมเฉพาะ text delta
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      let ev;
      try { ev = JSON.parse(payload); } catch (_) { continue; }
      if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
        text += ev.delta.text;
        if (onProgress) onProgress(text.length);
      }
      if (ev.type === 'error') {
        throw new Error((ev.error && ev.error.message) || 'stream error');
      }
    }
  }
  return text;
}

function scExtractJson(text) {
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('ไม่พบ JSON ในคำตอบ');
  return JSON.parse(t.slice(start, end + 1));
}

/* ---------- Paradigm Information Flow (conceptual view) ---------- */

const SC_FLOW_SVG = `
<svg class="pf-svg" viewBox="0 0 1080 430" xmlns:xlink="http://www.w3.org/1999/xlink" role="img" aria-label="ผังการไหลของข้อมูล: แหล่งองค์ความรู้ PCCkm และ Paradigm จาก CEO รวมเป็น Pool กลาง ส่งเข้า AI วิเคราะห์ร่วมกับปัญหาที่ผู้ใช้ใส่ โดยเลือกโหมดได้ 7 โหมด: องค์รวม หรือ Vertical AI ผู้เชี่ยวชาญราย Function (Company Secretary, Finance Capital, Business Manager, Human Resources, Strategy & Business Development, Risk Governance & Compliance) รวมถึงคำถามเสียงจากโหมด War Room ซึ่ง AI ตอบกลับทันทีด้วยเสียง ออกเป็น Report 3 Options แล้วบันทึกกลับเป็น Knowledge">
  <defs>
    <marker id="pf-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 z" style="fill:var(--pf-accent)"/>
    </marker>
    <marker id="pf-ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 z" style="fill:var(--pf-amber)"/>
    </marker>
    <linearGradient id="pfm-f" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#1550ae"/><stop offset="1" stop-color="#2f86df"/>
    </linearGradient>
    <radialGradient id="pfm-s" cx="50%" cy="38%" r="75%">
      <stop offset="0" stop-color="#fff2e2"/><stop offset="100%" stop-color="#ffdcbb"/>
    </radialGradient>
    <radialGradient id="pf-g-ai" cx="50%" cy="35%" r="80%">
      <stop offset="0%" style="stop-color:var(--pf-ai-1,#1a9d8b)"/>
      <stop offset="100%" style="stop-color:var(--pf-ai-2,#0a5248)"/>
    </radialGradient>
  </defs>

  <text class="pf-zone" x="127" y="26" text-anchor="middle">① แหล่งองค์ความรู้</text>
  <text class="pf-zone" x="600" y="16" text-anchor="middle">② AI ประมวลผล</text>
  <text class="pf-zone" x="900" y="26" text-anchor="middle">③ REPORT ANALYSIS</text>

  <path id="pf-p1" class="pf-flow" d="M225 79 C262 79, 250 118, 281 118" marker-end="url(#pf-ar)"/>
  <path id="pf-p2" class="pf-flow" d="M225 183 C262 183, 250 161, 281 159" marker-end="url(#pf-ar)"/>
  <text class="pf-lbl" x="243" y="143" text-anchor="middle">รวม Pool</text>
  <path id="pf-p3" class="pf-flow" d="M449 140 L528 140" marker-end="url(#pf-ar)"/>
  <text class="pf-lbl" x="489" y="126" text-anchor="middle">องค์ความรู้</text>
  <path id="pf-p4" class="pf-flow" d="M661 292 C661 254, 640 222, 618 198" marker-end="url(#pf-ar)"/>
  <text class="pf-lbl" x="668" y="252" text-anchor="start">โจทย์</text>
  <path id="pf-p5" class="pf-flow" d="M660 140 L742 140" marker-end="url(#pf-ar)"/>
  <path id="pf-p8" class="pf-flow" d="M505 288 C525 250, 545 220, 560 199" marker-end="url(#pf-ar)"/>
  <text class="pf-lbl" x="556" y="252" text-anchor="start">ถาม 🎙</text>
  <path id="pf-p7" class="pf-flow" d="M545 203 C505 232, 465 258, 438 286" marker-end="url(#pf-ar)"/>
  <text class="pf-lbl" x="430" y="244" text-anchor="end">ตอบ 🔊</text>
  <path id="pf-p6" class="pf-loop" d="M903 284 L903 388 Q903 402 889 402 L332 402 Q318 402 318 388 L318 202" marker-end="url(#pf-ar2)"/>
  <text class="pf-lbl-loop" x="165" y="346" text-anchor="middle">💾 Knowledge วนกลับเข้าคลัง</text>
  <text class="pf-lbl-loop" x="165" y="366" text-anchor="middle">ใช้อ้างอิงการวิเคราะห์รอบถัดไป</text>

  <a href="https://jinnaphas.github.io/PCCkm/" target="_blank" rel="noopener">
    <rect class="pf-node" x="30" y="46" width="195" height="66" rx="10"/>
    <text class="pf-t" x="127" y="74" text-anchor="middle">📚 PCCkm Library</text>
    <text class="pf-s" x="127" y="95" text-anchor="middle">jinnaphas.github.io/PCCkm</text>
  </a>
  <a href="https://claude.ai/artifact/RrWL1j6hSXa8fSH1ZiCQ6Q?sk=LEKvlfaqoGLKXtN_K43KJg" target="_blank" rel="noopener">
    <rect class="pf-node" x="30" y="150" width="195" height="66" rx="10"/>
    <text class="pf-t" x="127" y="178" text-anchor="middle">👑 Paradigm จาก CEO</text>
    <text class="pf-s" x="127" y="199" text-anchor="middle">LMS–KMS · Textbook อ้างอิง</text>
  </a>

  <rect class="pf-pool" x="285" y="88" width="160" height="104" rx="14"/>
  <text class="pf-t" x="365" y="120" text-anchor="middle">PCCkm Pool</text>
  <text class="pf-s" id="pf-count" x="365" y="142" text-anchor="middle" style="font-size:12.5px">99 Paradigms</text>
  <text class="pf-s" x="365" y="162" text-anchor="middle">มาตรฐานอ้างอิง (Standard)</text>

  <circle class="pf-halo" cx="600" cy="140" r="66" stroke-width="9"/>
  <g id="pf-vai-modes">
    <rect class="pf-node" x="395" y="26" width="80" height="26" rx="13" style="stroke:#8a978f"/>
    <text x="435" y="43" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#53655f">🧭 องค์รวม</text>
    <rect class="pf-node" x="483" y="26" width="54" height="26" rx="13" style="stroke:#7c4dbe"/>
    <text x="510" y="43" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#7c4dbe">🏛️ CS</text>
    <rect class="pf-node" x="545" y="26" width="78" height="26" rx="13" style="stroke:#b26a00"/>
    <text x="584" y="43" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#b26a00">💰 Finance</text>
    <rect class="pf-node" x="631" y="26" width="58" height="26" rx="13" style="stroke:#00796b"/>
    <text x="660" y="43" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#00796b">🛡️ RGC</text>
    <rect class="pf-node" x="395" y="56" width="86" height="26" rx="13" style="stroke:#1565c0"/>
    <text x="438" y="73" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#1565c0">🎯 Business</text>
    <rect class="pf-node" x="489" y="56" width="54" height="26" rx="13" style="stroke:#2e7d32"/>
    <text x="516" y="73" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#2e7d32">👥 HR</text>
    <rect class="pf-node" x="551" y="56" width="104" height="26" rx="13" style="stroke:#ad1457"/>
    <text x="603" y="73" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#ad1457">♟️ Strategy·BD</text>
    <path d="M560 82 C560 88, 580 86, 594 92" style="stroke:#8a978f;stroke-width:1.4;stroke-dasharray:3 3;fill:none"/>
  </g>
  <circle cx="600" cy="140" r="56" fill="url(#pf-g-ai)"/>
  <text class="pf-ai-text" x="600" y="126" text-anchor="middle" style="font-size:20px">🤖</text>
  <text class="pf-ai-text" x="600" y="150" text-anchor="middle" style="font-size:15px;font-weight:700">AI วิเคราะห์</text>
  <text class="pf-ai-text" x="600" y="169" text-anchor="middle" style="font-size:11px">ตามวิธีคิด 5 ขั้น</text>
  <g>
    <rect x="648" y="88" width="62" height="21" rx="10.5" style="fill:var(--pf-amber, #d99a06)"/>
    <text x="679" y="103" text-anchor="middle" style="font-size:10.5px;font-weight:800;fill:#fff">7 โหมด</text>
  </g>

  <a href="https://claude.ai/artifact/HMnTNgriXRG61ZMotzYMbg#warroom" target="_blank" rel="noopener">
    <rect class="pf-pool" x="336" y="288" width="206" height="100" rx="14"/>
    <g transform="translate(348,302) scale(0.56) translate(-58,-8)">
      <path d="M62 80 C62 46 84 30 110 30 C136 30 158 46 158 80 C158 102 148 116 128 121 C116 124 104 124 92 121 C72 116 62 102 62 80 Z" fill="url(#pfm-s)"/>
      <path d="M58 80 C52 40 78 10 110 10 C138 10 157 26 161 46 C166 32 175 20 187 14 C181 28 179 40 182 52 C175 46 168 50 165 58 C164 66 162 74 158 80 C144 60 76 60 58 80 Z" fill="url(#pfm-f)"/>
      <path d="M66 76 C64 44 86 18 110 18 C132 18 149 32 153 50 C157 40 163 31 171 26 C167 37 166 45 168 54 C163 50 158 53 156 59 C155 67 153 73 150 78 C138 60 80 60 66 76 Z" fill="#3b9be8" opacity=".85"/>
      <path d="M84 26 C94 18 110 16 122 20 C111 22 99 29 92 40 C88 33 86 29 84 26 Z" fill="#8fd4ff" opacity=".9"/>
      <rect x="54" y="72" width="14" height="24" rx="7" fill="#16233d"/>
      <rect x="152" y="72" width="14" height="24" rx="7" fill="#16233d"/>
      <rect x="68" y="60" width="84" height="32" rx="13" fill="#152a4e" stroke="#9fd8ff" stroke-width="2.4"/>
      <circle cx="93" cy="73" r="5" fill="#7ff3ff"/>
      <circle cx="127" cy="73" r="5" fill="#7ff3ff"/>
      <circle cx="82" cy="101" r="5" fill="#ffc09a" opacity=".75"/>
      <circle cx="138" cy="101" r="5" fill="#ffc09a" opacity=".75"/>
      <path d="M94 101 C100 111 120 111 126 101 C120 117 100 117 94 101 Z" fill="#7c3a2d"/>
      <path d="M96 102.5 C103 108 117 108 124 102.5 C117 107.5 103 107.5 96 102.5 Z" fill="#fff"/>
    </g>
    <text class="pf-t" x="478" y="318" text-anchor="middle">🎙 War Room</text>
    <text class="pf-s" x="478" y="340" text-anchor="middle">ถาม–ตอบด้วยเสียง</text>
    <text class="pf-s" x="478" y="358" text-anchor="middle">เรียก "Kitty" · การ์ด Paradigm</text>
  </a>

  <rect class="pf-node" x="566" y="296" width="190" height="86" rx="12"/>
  <text class="pf-t" x="661" y="318" text-anchor="middle">ปัญหา / Use Case</text>
  <text class="pf-s" x="661" y="337" text-anchor="middle">จากพนักงาน · ผู้บริหาร</text>
  <a href="#/scenario">
    <rect class="pf-link" x="574" y="350" width="104" height="22" rx="11"/>
    <text class="pf-link-t" x="626" y="365" text-anchor="middle">เว็บ PCCkm · API</text>
  </a>
  <a href="https://claude.ai/artifact/HMnTNgriXRG61ZMotzYMbg" target="_blank" rel="noopener">
    <rect class="pf-link" x="684" y="350" width="64" height="22" rx="11"/>
    <text class="pf-link-t" x="716" y="365" text-anchor="middle">claude.ai</text>
  </a>

  <rect class="pf-node" x="748" y="46" width="305" height="236" rx="14"/>
  <text class="pf-t" x="765" y="78">① Paradigm ที่ใช้ + กระบวนคิด 5 ขั้น</text>
  <text class="pf-t" x="765" y="108">② Business · Operation Scenario</text>
  <text class="pf-t" x="765" y="138">③ 3 Options</text>
  <rect class="pf-chip-soft" x="765" y="150" width="96" height="24" rx="12"/>
  <text class="pf-chip-soft-t" x="813" y="166" text-anchor="middle">Conservative</text>
  <rect class="pf-chip-med" x="869" y="150" width="70" height="24" rx="12"/>
  <text class="pf-chip-med-t" x="904" y="166" text-anchor="middle">Medium</text>
  <rect class="pf-chip-agg" x="947" y="150" width="88" height="24" rx="12"/>
  <text class="pf-chip-agg-t" x="991" y="166" text-anchor="middle">Aggressive</text>
  <text class="pf-t" x="765" y="210">④ 💾 บันทึกเป็น Knowledge</text>
  <text class="pf-s" x="765" y="232">อ่านย้อนหลัง · จัดหมวดหมู่ · รายงาน A4/PDF</text>

  <circle class="pf-dot" r="4"><animateMotion dur="2s" repeatCount="indefinite"><mpath xlink:href="#pf-p1" href="#pf-p1"/></animateMotion></circle>
  <circle class="pf-dot" r="4"><animateMotion dur="2s" begin="-1s" repeatCount="indefinite"><mpath xlink:href="#pf-p2" href="#pf-p2"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.6s" repeatCount="indefinite"><mpath xlink:href="#pf-p3" href="#pf-p3"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.6s" begin="-0.8s" repeatCount="indefinite"><mpath xlink:href="#pf-p3" href="#pf-p3"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.5s" repeatCount="indefinite"><mpath xlink:href="#pf-p4" href="#pf-p4"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.6s" repeatCount="indefinite"><mpath xlink:href="#pf-p5" href="#pf-p5"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.6s" repeatCount="indefinite"><mpath xlink:href="#pf-p8" href="#pf-p8"/></animateMotion></circle>
  <circle class="pf-dot" r="4.5"><animateMotion dur="1.8s" repeatCount="indefinite"><mpath xlink:href="#pf-p7" href="#pf-p7"/></animateMotion></circle>
  <circle class="pf-dot-amb" r="4.5"><animateMotion dur="5.5s" repeatCount="indefinite"><mpath xlink:href="#pf-p6" href="#pf-p6"/></animateMotion></circle>
  <circle class="pf-dot-amb" r="4.5"><animateMotion dur="5.5s" begin="-2.7s" repeatCount="indefinite"><mpath xlink:href="#pf-p6" href="#pf-p6"/></animateMotion></circle>
</svg>`;

/* ---------- view ---------- */

function renderScenarioPage(app) {
  const hasKey = !!localStorage.getItem(SC_KEY_STORAGE);
  const jfOptions = scKnowledge
    ? Object.entries(scKnowledge.jobFamilies || {})
        .map(([id, jf]) => `<option value="${escapeHtml(id)}">${escapeHtml(jf.name || id)}</option>`)
        .join('')
    : '';

  app.innerHTML = `
    <div class="sc-page">
      <div class="page-head">
        <h1>🧭 Scenario Studio</h1>
        <p class="page-sub">ใส่ Use Case / ปัญหา แล้วให้ AI วิเคราะห์ด้วยองค์ความรู้ Paradigm ของ PCC
          — ออกแบบ Operation + Business Scenario Solution 3 ระดับ (Conservative · Medium · Aggressive)
          · <a href="${SC_ARTIFACT_URL}" target="_blank" rel="noopener">หรือใช้ผ่าน claude.ai โดยไม่ต้องมี API key →</a></p>
      </div>

      <details class="sc-panel pf-wrap" open>
        <summary>🔄 Paradigm Information Flow <span class="pf-sub">— ระบบทำงานอย่างไร (กดเพื่อย่อ/ขยาย)</span></summary>
        <figure style="margin:0">
          <div class="pf-scroll">${SC_FLOW_SVG}</div>
          <figcaption class="pf-cap">องค์ความรู้จาก PCCkm Library และ Paradigm จาก CEO รวมเป็น Pool กลางที่ PCCkm →
            AI วิเคราะห์ร่วมกับโจทย์ที่ใส่เข้ามา (ผ่านหน้านี้แบบเรียก API — พร้อมต่อยอด AI ตัวอื่นเมื่อ Scale
            ผ่าน claude.ai หรือถามด้วยเสียงในโหมด 🎙 War Room ที่เรียก "Kitty" แล้ว AI ตอบกลับทันทีพร้อมการ์ด Paradigm
            และส่งต่อเข้าวิเคราะห์เต็มรูปแบบได้) → ได้ Scenario Solution 3 ระดับ แล้วบันทึกกลับเป็น Knowledge ครบวงจร</figcaption>
        </figure>
      </details>

      <div class="sc-panel" style="margin-top:16px">
        <label class="sc-field">ปัญหา / Use Case <span class="sc-hint">— พิมพ์ หรือกดไมค์แล้วเล่าปากเปล่าได้เลย</span>
          <div class="sc-ta-wrap">
            <textarea id="sc-problem" rows="5" placeholder="เล่าสถานการณ์ อาการ ตัวเลขที่รู้ และสิ่งที่อยากได้ เช่น โรงงานผลิตได้ 120 จาก 200 กก./ชม. …"></textarea>
            <button type="button" class="sc-mic" id="sc-mic" title="พูดแทนการพิมพ์" aria-label="พูดแทนการพิมพ์">🎙</button>
          </div>
        </label>
        <label class="sc-field">เอกสาร / รูปแนบ <span class="sc-hint">— PDF, Word (.docx), Excel (.xlsx/.csv), TXT หรือรูปภาพ แนบได้หลายไฟล์</span>
          <input type="file" id="sc-files" multiple accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,image/png,image/jpeg,image/webp,image/gif">
        </label>
        <div class="att-list" id="sc-att-list"></div>
        <div class="sc-row">
          <label class="sc-field">ขอบเขตที่ต้องการ
            <select id="sc-type">
              <option value="both">Operation + Business Scenario (ครบทั้งสอง)</option>
              <option value="operation">เน้น Operation Scenario</option>
              <option value="business">เน้น Business Scenario</option>
            </select>
          </label>
          <label class="sc-field">Job Family ที่เกี่ยวข้อง
            <select id="sc-jf"><option value="">ไม่ระบุ — ให้ AI เลือก</option>${jfOptions}</select>
          </label>
          <label class="sc-field">บริบทเพิ่มเติม
            <input type="text" id="sc-context" placeholder="เช่น PBI101, งบจำกัด, ต้องเห็นผลใน 1 ไตรมาส">
          </label>
        </div>
        <div class="sc-actions">
          <button class="btn btn-primary" id="sc-run">วิเคราะห์และออกแบบ Scenario</button>
          <button class="btn btn-ghost" id="sc-stop" hidden>หยุด</button>
          <button class="btn btn-ghost" id="sc-copy" hidden>คัดลอกผลเป็นข้อความ</button>
          <button class="btn btn-ghost" id="sc-key-btn">${hasKey ? '🔑 เปลี่ยน API key' : '🔑 ตั้งค่า API key'}</button>
        </div>
        <div class="sc-keybox" id="sc-keybox" hidden>
          <p>Module นี้เรียก Claude API ตรงจากเครื่องคุณ — ใช้ Anthropic API key ของบริษัท
            (สร้างได้ที่ <a href="https://platform.claude.com/" target="_blank" rel="noopener">platform.claude.com</a>)
            key ถูกเก็บใน browser เครื่องนี้เท่านั้น ไม่ถูกส่งไปที่อื่นนอกจาก api.anthropic.com</p>
          <div class="sc-keyrow">
            <input type="password" id="sc-key-input" placeholder="sk-ant-api03-…" autocomplete="off">
            <button class="btn btn-primary" id="sc-key-save">บันทึก</button>
            <button class="btn btn-ghost" id="sc-key-clear">ลบ key</button>
          </div>
        </div>
        <div class="sc-status" id="sc-status"></div>
        <div class="sc-error" id="sc-error" hidden></div>
      </div>

      <div id="sc-result" hidden>
        <h2 class="sc-rtitle" id="sc-rtitle"></h2>
        <div class="sc-label">① การวิเคราะห์ปัญหา</div>
        <p id="sc-rsummary"></p>
        <div id="sc-rcauses"></div>
        <details class="sc-think"><summary>กระบวนการคิด (PCC Scenario Analysis 5 ขั้น)</summary><div id="sc-rthink"></div></details>
        <div class="sc-label">② Scenario Solutions — 3 ระดับ</div>
        <div class="sc-options" id="sc-roptions"></div>
        <div class="sc-verify" id="sc-rverify-wrap" hidden>
          <h3>ข้อมูลที่ควรตรวจสอบ / ยืนยันก่อนลงมือ</h3>
          <ul id="sc-rverify"></ul>
        </div>
        <div class="sc-actions" style="margin-top:16px">
          <button class="btn btn-ghost" id="sc-speak">🔊 ฟังสรุปผล</button>
          <button class="btn btn-primary" id="sc-print">🖨 รายงาน A4 / พิมพ์เป็น PDF</button>
          <button class="btn btn-ghost" id="sc-save">💾 บันทึกเข้า Library</button>
        </div>
        <div class="sc-keybox" id="sc-savebox" hidden>
          <p>เก็บผลวิเคราะห์นี้เป็น Knowledge ในคลัง (รายงาน A4 .html + ไฟล์ .md สำหรับ LLM) — เลือกหมวดหมู่แล้วกด "บันทึกเข้า Library" อีกครั้ง</p>
          <div class="sc-keyrow">
            <select id="sc-save-cat" style="flex:1 1 260px"></select>
            <input type="text" id="sc-save-note" placeholder="บันทึกเพิ่มเติม (ไม่บังคับ)" style="flex:1 1 200px">
          </div>
        </div>
        <p class="sc-note">ผลวิเคราะห์เป็นข้อเสนอจาก AI อ้างอิง Paradigm Library — ตรวจสอบกับข้อมูลจริงก่อนตัดสินใจ</p>
      </div>

      <div id="sc-saved"></div>
    </div>`;

  // อัปเดตจำนวนองค์ความรู้ในผังตามคลังจริง
  scLoadKnowledge().then((K) => {
    const pc = document.getElementById('pf-count');
    if (pc) pc.textContent = Object.keys(K.paradigms || {}).length + ' Paradigms';
  }).catch(() => {});

  // โจทย์ที่ส่งต่อมาจาก War Room
  if (scPrefillProblem) {
    document.getElementById('sc-problem').value = scPrefillProblem;
    scPrefillProblem = '';
    toast('นำบทสนทนาจาก War Room มาใส่เป็นโจทย์แล้ว — กด "วิเคราะห์และออกแบบ Scenario" ได้เลย');
  }

  // โหลดองค์ความรู้แล้วเติม job family (ถ้ายังไม่เคยโหลด)
  if (!scKnowledge) {
    scLoadKnowledge().then(() => {
      const sel = document.getElementById('sc-jf');
      if (!sel || sel.options.length > 1) return;
      Object.entries(scKnowledge.jobFamilies || {}).forEach(([id, jf]) => {
        const o = document.createElement('option');
        o.value = id;
        o.textContent = jf.name || id;
        sel.appendChild(o);
      });
    }).catch(() => {
      const st = document.getElementById('sc-status');
      if (st) st.textContent = 'โหลดองค์ความรู้ไม่สำเร็จ — ลองรีเฟรชหน้า';
    });
  }

  /* -- key management -- */
  const keybox = document.getElementById('sc-keybox');
  document.getElementById('sc-key-btn').onclick = () => { keybox.hidden = !keybox.hidden; };
  document.getElementById('sc-key-save').onclick = () => {
    const v = document.getElementById('sc-key-input').value.trim();
    if (!v) return;
    try { localStorage.setItem(SC_KEY_STORAGE, v); } catch (_) {}
    keybox.hidden = true;
    document.getElementById('sc-key-btn').textContent = '🔑 เปลี่ยน API key';
    toast('บันทึก API key ในเครื่องนี้แล้ว');
  };
  document.getElementById('sc-key-clear').onclick = () => {
    try { localStorage.removeItem(SC_KEY_STORAGE); } catch (_) {}
    document.getElementById('sc-key-input').value = '';
    document.getElementById('sc-key-btn').textContent = '🔑 ตั้งค่า API key';
    toast('ลบ API key แล้ว');
  };

  /* -- attachments -- */
  scRenderAtts(); // ไฟล์ที่แนบไว้ก่อนหน้า (ยังอยู่ระหว่าง session)
  document.getElementById('sc-files').onchange = (e) => {
    scAddFiles(Array.from(e.target.files || []));
    e.target.value = '';
  };

  /* -- voice: mic + speak -- */
  scInitMic();
  const speakBtn = document.getElementById('sc-speak');
  speakBtn.hidden = true; // โชว์เมื่อมีผลวิเคราะห์
  speakBtn.onclick = scToggleSpeak;

  /* -- save / print -- */
  document.getElementById('sc-save-cat').innerHTML = scCategoryOptions(SC_CAT_ID);
  document.getElementById('sc-save').onclick = scSaveToLibrary;
  document.getElementById('sc-print').onclick = () => {
    if (!scLastResult || !scKnowledge) return;
    const w = window.open('', '_blank');
    if (!w) { toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาต popup ของเว็บนี้แล้วลองอีกครั้ง', true); return; }
    const dateStr = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
    w.document.write(scReportHtml(scKnowledge, scLastResult, {
      dateStr,
      by: state.session ? state.session.name : '',
      problem: document.getElementById('sc-problem').value.trim()
    }));
    w.document.close();
  };
  scRenderSaved();

  /* -- run -- */
  document.getElementById('sc-run').onclick = scRun;
  document.getElementById('sc-stop').onclick = () => { if (scAbort) scAbort.abort(); };
  document.getElementById('sc-copy').onclick = async () => {
    if (!scLastResult || !scKnowledge) return;
    try {
      await navigator.clipboard.writeText(scResultAsText(scKnowledge, scLastResult));
      toast('คัดลอกผลวิเคราะห์แล้ว');
    } catch (_) { toast('คัดลอกไม่สำเร็จ', true); }
  };
}

async function scRun() {
  const problem = document.getElementById('sc-problem').value.trim();
  if (!problem) { document.getElementById('sc-problem').focus(); return; }
  const apiKey = localStorage.getItem(SC_KEY_STORAGE);
  if (!apiKey) {
    document.getElementById('sc-keybox').hidden = false;
    document.getElementById('sc-key-input').focus();
    return;
  }

  const status = document.getElementById('sc-status');
  const errBox = document.getElementById('sc-error');
  const btnRun = document.getElementById('sc-run');
  const btnStop = document.getElementById('sc-stop');
  const btnCopy = document.getElementById('sc-copy');
  errBox.hidden = true;
  document.getElementById('sc-result').hidden = true;
  btnRun.disabled = true;
  btnStop.hidden = false;
  btnCopy.hidden = true;
  scAbort = new AbortController();

  const t0 = Date.now();
  let chars = 0;
  const tick = () => {
    const s = Math.round((Date.now() - t0) / 1000);
    status.textContent = chars
      ? `กำลังเขียนผลวิเคราะห์… ${chars.toLocaleString()} ตัวอักษร`
      : `กำลังคิดวิเคราะห์ด้วย Paradigm Knowledge… (${s} วินาที — โจทย์ซับซ้อนอาจใช้ 1-2 นาที)`;
  };
  tick();
  const timer = setInterval(tick, 1000);

  try {
    if (scAtts.some((a) => a.status === 'processing')) {
      throw new Error('กำลังอ่านไฟล์แนบอยู่ — รอสักครู่แล้วกดอีกครั้ง');
    }
    const K = await scLoadKnowledge();

    // ประกอบ content: PDF และรูปส่งให้โมเดลอ่านโดยตรง ไฟล์อื่นแนบเป็นข้อความใน prompt
    const pdfs = scAtts.filter((a) => a.kind === 'pdf' && a.status === 'ready');
    const images = scAtts.filter((a) => a.kind === 'image' && a.status === 'ready').slice(0, 10);
    const notes = [];
    if (pdfs.length) notes.push(`มี PDF แนบ ${pdfs.length} ไฟล์ (${pdfs.map((a) => a.name).join(', ')}) — อ่านเนื้อหาในเอกสารประกอบการวิเคราะห์`);
    if (images.length) notes.push(`มีรูปภาพแนบ ${images.length} รูป — อ่านข้อมูลจากภาพ (ตาราง กราฟ แผนผัง รายงาน) ประกอบการวิเคราะห์`);

    const prompt = scBuildPrompt(K, problem,
      document.getElementById('sc-type').value,
      document.getElementById('sc-jf').value,
      document.getElementById('sc-context').value.trim(),
      scDocsText(150000),
      notes.join('\n'));

    const content = [];
    for (const a of pdfs) {
      content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: await scFileToBase64(a.file) } });
    }
    for (const a of images) {
      content.push(await scImageToBlock(a.file));
    }
    content.push({ type: 'text', text: prompt });

    const text = await scCallClaude(apiKey, content, {
      signal: scAbort.signal,
      onProgress: (n) => { chars = n; }
    });
    const data = scExtractJson(text);
    scLastResult = data;
    scRenderResult(K, data);
    status.textContent = `เสร็จแล้ว — ใช้เวลา ${Math.round((Date.now() - t0) / 1000)} วินาที`;
    btnCopy.hidden = false;
    document.getElementById('sc-speak').hidden = !('speechSynthesis' in window);
  } catch (e) {
    status.textContent = '';
    if (e.name === 'AbortError') {
      status.textContent = 'หยุดการวิเคราะห์แล้ว';
    } else {
      errBox.textContent = e.status === 401
        ? 'API key ไม่ถูกต้องหรือหมดอายุ — ตรวจสอบแล้วบันทึกใหม่'
        : e.status === 429
          ? 'เรียกใช้ถี่เกินไปหรือโควตาเต็ม — พักสักครู่แล้วลองใหม่'
          : `วิเคราะห์ไม่สำเร็จ: ${e.message || e}`;
      errBox.hidden = false;
    }
  } finally {
    clearInterval(timer);
    btnRun.disabled = false;
    btnStop.hidden = true;
    scAbort = null;
  }
}

/* ---------- render result (ทุกค่าเป็นข้อมูลจาก AI — escape เสมอ) ---------- */

function scChip(K, idOrObj) {
  const id = typeof idOrObj === 'string' ? idOrObj : (idOrObj && idOrObj.id);
  if (!id) return '';
  const known = K.paradigms && K.paradigms[id];
  return known
    ? `<a class="sc-chip" href="#/doc/${encodeURIComponent(id)}">${escapeHtml(scParadigmTitle(K, id))}</a>`
    : `<span class="sc-chip">${escapeHtml(String(id))}</span>`;
}

function scRenderResult(K, d) {
  document.getElementById('sc-rtitle').textContent = String(d.title || 'ผลการวิเคราะห์ Scenario');
  const an = d.analysis || {};
  document.getElementById('sc-rsummary').textContent = String(an.summary || '');

  document.getElementById('sc-rcauses').innerHTML =
    (Array.isArray(an.rootCauses) ? an.rootCauses : []).map((c) => `
      <div class="sc-cause">
        <div class="sc-cause-title">${escapeHtml(String((c && c.cause) || ''))}</div>
        ${c && c.paradigmId ? `<div class="sc-chips">${scChip(K, c.paradigmId)}</div>` : ''}
        ${c && c.note ? `<div class="sc-cause-note">${escapeHtml(String(c.note))}</div>` : ''}
      </div>`).join('');

  document.getElementById('sc-rthink').innerHTML =
    (Array.isArray(d.thinking) ? d.thinking : []).map((s, i) => `
      <div class="sc-step">
        <div class="sc-step-no">${escapeHtml(String((s && s.step) || i + 1))}</div>
        <div>
          <div class="sc-step-name">${escapeHtml(String((s && s.name) || ''))}</div>
          <div class="sc-step-detail">${escapeHtml(String((s && s.detail) || ''))}</div>
        </div>
      </div>`).join('');

  const arr = Array.isArray(d.options) ? d.options : [];
  document.getElementById('sc-roptions').innerHTML = arr.map((o) => {
    const lv = String((o && o.level) || '').toLowerCase();
    const cls = (lv.startsWith('soft') || lv.startsWith('conservative')) ? 'soft' : lv.startsWith('agg') ? 'agg' : 'med';
    const sec = (title, inner) => inner ? `<div class="sc-sec"><h4>${title}</h4>${inner}</div>` : '';
    const ul = (items) => (Array.isArray(items) && items.length)
      ? `<ul>${items.map((x) => `<li>${escapeHtml(String(x))}</li>`).join('')}</ul>` : '';
    const kpis = o && o.kpis && typeof o.kpis === 'object'
      ? [['output', 'Output'], ['outcome', 'Outcome'], ['impact', 'Impact']].map(([k, lbl]) =>
          (Array.isArray(o.kpis[k]) && o.kpis[k].length)
            ? `<div class="sc-kpi"><b>${lbl}:</b> ${escapeHtml(o.kpis[k].map(String).join(' · '))}</div>` : ''
        ).join('')
      : '';
    const paradigms = (o && Array.isArray(o.paradigms) ? o.paradigms : []).map((p) =>
      `<div class="sc-chips">${scChip(K, p)}</div>${p && p.how ? `<div class="sc-how">${escapeHtml(String(p.how))}</div>` : ''}`
    ).join('');
    return `
      <div class="sc-opt ${cls}">
        <div class="sc-opt-head">
          <span class="sc-opt-level">${escapeHtml(String((o && o.level) || ''))}</span>
          <div class="sc-opt-name">${escapeHtml(String((o && o.name) || ''))}</div>
          <div class="sc-opt-sum">${escapeHtml(String((o && o.summary) || ''))}</div>
          <div class="sc-opt-meta">
            ${o && o.timeframe ? `<span>⏱ ${escapeHtml(String(o.timeframe))}</span>` : ''}
            ${o && o.investment ? `<span>💰 ${escapeHtml(String(o.investment))}</span>` : ''}
          </div>
        </div>
        <div class="sc-opt-body">
          ${sec('Operation Scenario', ul(o && o.operationScenario))}
          ${sec('Business Scenario', ul(o && o.businessScenario))}
          ${sec('Paradigm ที่ใช้', paradigms)}
          ${sec('KPI (Output · Outcome · Impact)', kpis)}
          ${sec('ความเสี่ยงที่ต้องระวัง', ul(o && o.risks))}
        </div>
      </div>`;
  }).join('');
  document.getElementById('sc-roptions').classList.toggle('cols', arr.length === 3);

  const ver = Array.isArray(d.verification) ? d.verification : [];
  document.getElementById('sc-rverify-wrap').hidden = ver.length === 0;
  document.getElementById('sc-rverify').innerHTML = ver.map((x) => `<li>${escapeHtml(String(x))}</li>`).join('');

  const result = document.getElementById('sc-result');
  result.hidden = false;
  result.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- A4 report (print → PDF) ---------- */

function scReportHtml(K, d, meta) {
  const esc = escapeHtml;
  const docUrl = (id) => `https://jinnaphas.github.io/PCCkm/#/doc/${encodeURIComponent(id)}`;
  const ul = (items) => (Array.isArray(items) && items.length)
    ? `<ul>${items.map((x) => `<li>${esc(String(x))}</li>`).join('')}</ul>` : '';
  const levelCls = (lv) => {
    const s = String(lv || '').toLowerCase();
    return (s.startsWith('soft') || s.startsWith('conservative')) ? 'soft' : s.startsWith('agg') ? 'agg' : 'med';
  };
  const opt = (o) => `
    <section class="opt ${levelCls(o.level)}">
      <div class="opt-top"><span class="lv">${esc(String(o.level || ''))}</span>
        <span class="meta">${o.timeframe ? '⏱ ' + esc(String(o.timeframe)) : ''}${o.investment ? ' · 💰 ' + esc(String(o.investment)) : ''}</span></div>
      <h3>${esc(String(o.name || ''))}</h3>
      <p class="sum">${esc(String(o.summary || ''))}</p>
      ${(o.operationScenario || []).length ? `<h4>Operation Scenario</h4>${ul(o.operationScenario)}` : ''}
      ${(o.businessScenario || []).length ? `<h4>Business Scenario</h4>${ul(o.businessScenario)}` : ''}
      ${(o.paradigms || []).length ? `<h4>Paradigm ที่ใช้</h4><ul>${o.paradigms.map((p) =>
        `<li><b>${esc(scParadigmTitle(K, p.id))}</b>${p.how ? ' — ' + esc(String(p.how)) : ''}<br><span class="url">${esc(docUrl(p.id))}</span></li>`).join('')}</ul>` : ''}
      ${o.kpis ? `<h4>KPI</h4><ul>${[['output', 'Output'], ['outcome', 'Outcome'], ['impact', 'Impact']].map(([k, lbl]) =>
        (Array.isArray(o.kpis[k]) && o.kpis[k].length) ? `<li><b>${lbl}:</b> ${esc(o.kpis[k].map(String).join(' · '))}</li>` : '').join('')}</ul>` : ''}
      ${(o.risks || []).length ? `<h4>ความเสี่ยงที่ต้องระวัง</h4>${ul(o.risks)}` : ''}
    </section>`;

  const an = d.analysis || {};
  return `<!DOCTYPE html>
<html lang="th"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(String(d.title || 'Scenario Report'))}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Noto Sans Thai', system-ui, sans-serif; font-size: 10.5pt; line-height: 1.6;
         color: #1c2b27; margin: 0; padding: 24px; max-width: 860px; margin-inline: auto; background: #fff; }
  h1, h2, h3 { font-family: 'IBM Plex Sans Thai', 'Noto Sans Thai', sans-serif; }
  .bar { display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
         border-bottom: 3px solid #0e6e63; padding-bottom: 8px; }
  .bar .brand { font-weight: 700; color: #0e6e63; font-size: 10pt; letter-spacing: .08em; }
  .bar .when { color: #5d6f6a; font-size: 9pt; }
  h1 { font-size: 17pt; margin: 14px 0 2px; }
  .byline { color: #5d6f6a; font-size: 9.5pt; margin: 0 0 14px; }
  h2 { font-size: 12.5pt; color: #0e6e63; border-left: 4px solid #0e6e63; padding-left: 8px; margin: 22px 0 8px; }
  h3 { font-size: 12pt; margin: 6px 0 2px; }
  h4 { font-size: 10pt; color: #0e6e63; margin: 10px 0 3px; }
  ul { margin: 2px 0; padding-left: 18px; }
  li { margin: 2px 0; }
  .case { background: #f2f6f5; border-radius: 8px; padding: 10px 14px; white-space: pre-wrap; }
  .cause { border-left: 3px solid #0e6e63; padding: 4px 10px; margin: 6px 0; }
  .cause .p { color: #0e6e63; font-size: 9pt; font-weight: 600; }
  .cause .n { color: #5d6f6a; font-size: 9.5pt; }
  .think td { vertical-align: top; padding: 3px 8px 3px 0; font-size: 9.5pt; }
  .think .no { font-weight: 700; color: #0e6e63; white-space: nowrap; }
  .opt { border: 1px solid #d8e0dd; border-top: 4px solid #999; border-radius: 8px;
         padding: 10px 14px; margin: 10px 0; break-inside: avoid; }
  .opt.soft { border-top-color: #2e7d32; } .opt.med { border-top-color: #b26a00; } .opt.agg { border-top-color: #b3362b; }
  .opt .lv { font-weight: 700; font-size: 9pt; padding: 1px 10px; border-radius: 99px; }
  .opt.soft .lv { background: #e8f3e9; color: #2e7d32; } .opt.med .lv { background: #fdf3e3; color: #b26a00; } .opt.agg .lv { background: #fbe9e7; color: #b3362b; }
  .opt-top { display: flex; justify-content: space-between; gap: 8px; }
  .opt .meta { color: #5d6f6a; font-size: 9pt; }
  .opt .sum { color: #444; margin: 2px 0 0; }
  .url { color: #777; font-size: 8pt; word-break: break-all; }
  .verify { background: #fdf3e3; border-radius: 8px; padding: 8px 14px; }
  .foot { margin-top: 20px; border-top: 1px solid #d8e0dd; padding-top: 6px;
          color: #889; font-size: 8.5pt; }
  .no-print { position: fixed; top: 14px; right: 14px; }
  .no-print button { background: #0e6e63; color: #fff; border: 0; border-radius: 8px;
          padding: 10px 18px; font: inherit; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  @media print { .no-print { display: none; } body { padding: 0; } }
</style></head><body>
<div class="no-print"><button onclick="window.print()">🖨 พิมพ์ / บันทึกเป็น PDF</button></div>
<div class="bar"><span class="brand">PCC · SCENARIO STUDIO REPORT</span><span class="when">${esc(meta.dateStr || '')}</span></div>
<h1>${esc(String(d.title || 'ผลการวิเคราะห์ Scenario'))}</h1>
<p class="byline">${meta.by ? 'จัดทำโดย: ' + esc(meta.by) + ' · ' : ''}วิเคราะห์ด้วย Paradigm Knowledge จาก PCC Paradigm Library</p>
${meta.problem ? `<h2>โจทย์ / Use Case</h2><div class="case">${esc(meta.problem)}</div>` : ''}
<h2>การวิเคราะห์ปัญหา</h2>
<p>${esc(String(an.summary || ''))}</p>
${(an.rootCauses || []).map((c) => `<div class="cause"><b>${esc(String(c.cause || ''))}</b>
  ${c.paradigmId ? `<div class="p">${esc(scParadigmTitle(K, c.paradigmId))}</div>` : ''}
  ${c.note ? `<div class="n">${esc(String(c.note))}</div>` : ''}</div>`).join('')}
${(d.thinking || []).length ? `<h2>กระบวนการคิด (5 ขั้น)</h2><table class="think">${d.thinking.map((s, i) =>
  `<tr><td class="no">${esc(String(s.step || i + 1))}. ${esc(String(s.name || ''))}</td><td>${esc(String(s.detail || ''))}</td></tr>`).join('')}</table>` : ''}
<h2>Scenario Solutions — 3 ระดับ</h2>
${(d.options || []).map(opt).join('')}
${(d.verification || []).length ? `<h2>ข้อมูลที่ควรตรวจสอบก่อนตัดสินใจ</h2><div class="verify">${ul(d.verification)}</div>` : ''}
<div class="foot">สร้างจาก Scenario Studio · PCC Knowledge Management · อ้างอิงองค์ความรู้ ${Object.keys((K && K.paradigms) || {}).length || ''} Paradigms —
ผลวิเคราะห์เป็นข้อเสนอจาก AI โปรดตรวจสอบกับข้อมูลจริงก่อนตัดสินใจ</div>
</body></html>`;
}

/* ---------- save to Library (อ่านย้อนหลัง + จัดหมวดหมู่) ---------- */

const SC_CAT_ID = 'scenario-solutions';

function scCategoryOptions(selected) {
  const opts = [`<option value="${SC_CAT_ID}" ${selected === SC_CAT_ID ? 'selected' : ''}>🧭 Scenario Solutions (หมวดหลักของผลวิเคราะห์)</option>`];
  const walk = (parentId, depth) => {
    (state.library.categories || []).filter((c) => (c.parentId || null) === parentId && c.id !== SC_CAT_ID)
      .forEach((c) => {
        opts.push(`<option value="${escapeHtml(c.id)}" ${selected === c.id ? 'selected' : ''}>${'&nbsp;'.repeat(depth * 3)}${escapeHtml(c.name)}</option>`);
        walk(c.id, depth + 1);
      });
  };
  walk(null, 0);
  return opts.join('');
}

async function scSaveToLibrary() {
  if (!scLastResult || !scKnowledge) return;
  if (!state.session) { toast('เข้าสู่ระบบ GitHub ก่อน (ปุ่ม "เข้าสู่ระบบ" มุมขวาบน) จึงจะบันทึกเข้า Library ได้', true); return; }
  const box = document.getElementById('sc-savebox');
  if (box.hidden) { box.hidden = false; return; }

  const catId = document.getElementById('sc-save-cat').value || SC_CAT_ID;
  const note = document.getElementById('sc-save-note').value.trim();
  const btn = document.getElementById('sc-save');
  btn.disabled = true;
  try {
    const K = scKnowledge;
    const d = scLastResult;
    const { token, name } = state.session;
    const now = new Date();
    const dateStr = now.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
    const title = String(d.title || 'ผลการวิเคราะห์ Scenario');
    const problem = document.getElementById('sc-problem').value.trim();
    const id = 'sc-' + now.toISOString().slice(0, 10) + '-' + Math.random().toString(36).slice(2, 6);

    const html = scReportHtml(K, d, { dateStr, by: name, problem });
    const md = scResultAsText(K, d);
    const htmlPath = `assets/${catId}/${id}/v1-report.html`;
    const mdPath = `assets/${catId}/${id}/v1-report.md`;

    toast('กำลังบันทึกรายงาน (1/3)…');
    await GitHub.putFile(htmlPath, encodeBase64Utf8(html), `Scenario Studio: ${title} — รายงาน A4`, token);
    toast('กำลังบันทึกไฟล์ .md (2/3)…');
    await GitHub.putFile(mdPath, encodeBase64Utf8(md), `Scenario Studio: ${title} — markdown`, token);

    toast('กำลังลงทะเบียนในคลัง (3/3)…');
    const nowIso = now.toISOString();
    const jfSel = document.getElementById('sc-jf');
    const jfName = jfSel.value && K.jobFamilies[jfSel.value] ? K.jobFamilies[jfSel.value].name : '';
    const tags = ['Scenario Studio', ...(jfName ? [jfName] : [])];
    const mdRole = (typeof isKnowledgeCategory === 'function' && isKnowledgeCategory(catId)) ? { role: 'llm-md' } : {};
    state.library = await GitHub.updateLibrary((lib) => {
      if (!lib.categories.some((c) => c.id === SC_CAT_ID) && catId === SC_CAT_ID) {
        lib.categories.push({
          id: SC_CAT_ID,
          name: 'Scenario Solutions',
          description: 'Knowledge จากการวิเคราะห์ Use Case/ปัญหา ด้วย Scenario Studio — เก็บไว้อ่านย้อนหลังและต่อยอด',
          icon: '🧭'
        });
      }
      lib.documents.push({
        id, title,
        description: String((d.analysis && d.analysis.summary) || '').slice(0, 300),
        categoryId: catId, tags,
        attachments: [
          { kind: 'file', path: htmlPath, name: 'report.html', type: 'html', size: html.length },
          { kind: 'file', path: mdPath, name: 'report.md', type: 'md', size: md.length, ...mdRole }
        ],
        version: 1, createdAt: nowIso, createdBy: name, updatedAt: nowIso, updatedBy: name,
        history: [{
          version: 1,
          attachments: [
            { kind: 'file', path: htmlPath, name: 'report.html' },
            { kind: 'file', path: mdPath, name: 'report.md', ...mdRole }
          ],
          updatedAt: nowIso, updatedBy: name,
          note: note || 'บันทึกจาก Scenario Studio'
        }]
      });
    }, `บันทึกผลวิเคราะห์ Scenario: ${title}`, token);
    box.hidden = true;
    renderSidebar();
    scRenderSaved();
    toast(`บันทึกแล้ว — เปิดอ่านย้อนหลังได้ที่เอกสาร "${title}"`);
    navigate(`#/doc/${encodeURIComponent(id)}`);
  } catch (e) {
    toast(`บันทึกไม่สำเร็จ: ${e.message || e}`, true);
  } finally {
    btn.disabled = false;
  }
}

/* รายการผลวิเคราะห์ที่บันทึกไว้ (tag "Scenario Studio") */
function scRenderSaved() {
  const box = document.getElementById('sc-saved');
  if (!box || !state.loaded) return;
  const docs = state.library.documents
    .filter((doc) => (doc.tags || []).includes('Scenario Studio'))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  box.innerHTML = docs.length
    ? `<div class="sc-label">ผลวิเคราะห์ที่บันทึกไว้ (${docs.length})</div><div class="doc-list">${docs.slice(0, 12).map(docCard).join('')}</div>`
    : '';
}

/* ---------- voice: พูดแทนพิมพ์ (Web Speech API) + ฟังสรุปผล (speechSynthesis) ---------- */

let scRec = null;
let scRecOn = false;

function scInitMic() {
  const btn = document.getElementById('sc-mic');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { btn.hidden = true; return; }
  btn.onclick = () => {
    if (scRecOn && scRec) { scRec.stop(); return; }
    const ta = document.getElementById('sc-problem');
    const base = ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '';
    let finals = '';
    scRec = new SR();
    scRec.lang = 'th-TH';
    scRec.continuous = true;
    scRec.interimResults = true;
    scRec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finals += t;
        else interim += t;
      }
      ta.value = base + finals + interim;
    };
    const done = () => {
      scRecOn = false;
      btn.textContent = '🎙';
      btn.classList.remove('rec');
      btn.title = 'พูดแทนการพิมพ์';
    };
    scRec.onend = done;
    scRec.onerror = (e) => {
      done();
      if (e.error === 'not-allowed') toast('ไม่ได้รับอนุญาตใช้ไมค์ — เปิดสิทธิ์ไมโครโฟนให้เว็บนี้ก่อน', true);
    };
    try { scRec.start(); } catch (_) { done(); return; }
    scRecOn = true;
    btn.textContent = '⏹';
    btn.classList.add('rec');
    btn.title = 'หยุดฟัง';
  };
}

function scSpeechChunks(d) {
  const cut = (s) => String(s || '').slice(0, 900);
  const L = [];
  L.push(cut(`ผลการวิเคราะห์ ${d.title || ''}`));
  const an = d.analysis || {};
  if (an.summary) L.push(cut(an.summary));
  const opts = Array.isArray(d.options) ? d.options : [];
  if (opts.length) L.push(`มีทางเลือก ${opts.length} ระดับ`);
  opts.forEach((o) => {
    let t = `ทางเลือกระดับ ${o.level || ''}: ${o.name || ''}. ${o.summary || ''}`;
    if (o.timeframe) t += ` กรอบเวลา ${o.timeframe}`;
    L.push(cut(t));
  });
  const ver = Array.isArray(d.verification) ? d.verification.slice(0, 2) : [];
  if (ver.length) L.push(cut(`ก่อนตัดสินใจ ควรตรวจสอบ: ${ver.join(' และ ')}`));
  return L.filter(Boolean);
}

function scToggleSpeak() {
  const btn = document.getElementById('sc-speak');
  if (!('speechSynthesis' in window)) { toast('เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง', true); return; }
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    btn.textContent = '🔊 ฟังสรุปผล';
    return;
  }
  if (!scLastResult) return;
  const chunks = scSpeechChunks(scLastResult);
  const thaiVoice = speechSynthesis.getVoices().find((v) => /^th/i.test(v.lang));
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c);
    u.lang = 'th-TH';
    if (thaiVoice) u.voice = thaiVoice;
    if (i === chunks.length - 1) u.onend = () => { btn.textContent = '🔊 ฟังสรุปผล'; };
    speechSynthesis.speak(u);
  });
  btn.textContent = '⏹ หยุดอ่าน';
}

/* ---------- export as text ---------- */

function scResultAsText(K, d) {
  const L = [];
  L.push(`# ${d.title || 'ผลการวิเคราะห์ Scenario'}`, '');
  L.push('## การวิเคราะห์', String((d.analysis && d.analysis.summary) || ''));
  ((d.analysis && d.analysis.rootCauses) || []).forEach((c) =>
    L.push(`- สาเหตุราก: ${c.cause || ''}${c.paradigmId ? ` [${scParadigmTitle(K, c.paradigmId)}]` : ''}${c.note ? ` — ${c.note}` : ''}`));
  L.push('', '## กระบวนการคิด');
  (d.thinking || []).forEach((s) => L.push(`${s.step || ''}. ${s.name || ''} — ${s.detail || ''}`));
  (d.options || []).forEach((o) => {
    L.push('', `## [${o.level || ''}] ${o.name || ''}`, String(o.summary || ''));
    if (o.timeframe) L.push(`กรอบเวลา: ${o.timeframe}`);
    if (o.investment) L.push(`การลงทุน: ${o.investment}`);
    if ((o.operationScenario || []).length) { L.push('Operation Scenario:'); o.operationScenario.forEach((x) => L.push(`  - ${x}`)); }
    if ((o.businessScenario || []).length) { L.push('Business Scenario:'); o.businessScenario.forEach((x) => L.push(`  - ${x}`)); }
    if ((o.paradigms || []).length) { L.push('Paradigm ที่ใช้:'); o.paradigms.forEach((p) => L.push(`  - ${scParadigmTitle(K, p.id)}${p.how ? `: ${p.how}` : ''}`)); }
    const k = o.kpis || {};
    ['output', 'outcome', 'impact'].forEach((kk) => { if ((k[kk] || []).length) L.push(`KPI ${kk}: ${k[kk].join(' · ')}`); });
    if ((o.risks || []).length) { L.push('ความเสี่ยง:'); o.risks.forEach((x) => L.push(`  - ${x}`)); }
  });
  if ((d.verification || []).length) {
    L.push('', '## ควรตรวจสอบก่อนตัดสินใจ');
    d.verification.forEach((x) => L.push(`- ${x}`));
  }
  return L.join('\n');
}
