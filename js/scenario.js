/*
 * Scenario Studio — Module วิเคราะห์ Use Case/ปัญหา ด้วย Paradigm Knowledge
 * เรียก Claude API ตรงจาก browser (ผู้ใช้ใส่ API key เอง เก็บใน localStorage เครื่องตัวเอง)
 * อีกทางเลือก: ใช้ผ่าน claude.ai artifact (ไม่ต้องมี key) — ลิงก์อยู่ในหน้า
 */

const SC_KEY_STORAGE = 'pl_scenario_api_key';
const SC_MODEL = 'claude-opus-5-5';
const SC_ARTIFACT_URL = 'https://claude.ai/artifact/HMnTNgriXRG61ZMotzYMbg';

let scKnowledge = null;   // paradigm-knowledge.json (โหลดครั้งเดียว)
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
      level: 'Soft', name: 'ชื่อ option', summary: 'แนวคิดหลัก 1-2 ประโยค',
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
    '- options ต้องมีอย่างน้อย 3 ระดับ: Soft (ปรับน้อย เสี่ยงต่ำ), Medium (ปรับโครงสร้างบางส่วน), Aggressive (เปลี่ยนเกม ลงทุนสูง) — level ใช้คำว่า Soft, Medium, Aggressive เท่านั้น',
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
          — ออกแบบ Operation + Business Scenario Solution 3 ระดับ (Soft · Medium · Aggressive)
          · <a href="${SC_ARTIFACT_URL}" target="_blank" rel="noopener">หรือใช้ผ่าน claude.ai โดยไม่ต้องมี API key →</a></p>
      </div>

      <div class="sc-panel">
        <label class="sc-field">ปัญหา / Use Case
          <textarea id="sc-problem" rows="5" placeholder="เล่าสถานการณ์ อาการ ตัวเลขที่รู้ และสิ่งที่อยากได้ เช่น โรงงานผลิตได้ 120 จาก 200 กก./ชม. …"></textarea>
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
        <p class="sc-note">ผลวิเคราะห์เป็นข้อเสนอจาก AI อ้างอิง Paradigm Library — ตรวจสอบกับข้อมูลจริงก่อนตัดสินใจ</p>
      </div>
    </div>`;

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
    const cls = lv.startsWith('soft') ? 'soft' : lv.startsWith('agg') ? 'agg' : 'med';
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
