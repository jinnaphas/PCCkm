/*
 * War Room — Paradigm Assistant (โหมด Kiosk)
 * ถามตอบด้วยเสียงกับ AI ที่รู้ Paradigm Knowledge — เวอร์ชันฝังใน PCCkm
 * ใช้ Claude API (key เดียวกับ Scenario Studio ใน localStorage เครื่องผู้ใช้)
 * เสียง: Web Speech API (ไมค์) + speechSynthesis (ตอบ)
 */

let wrTurns = [];          // บทสนทนา {role, content}
let wrState = 'idle';      // idle | listening | thinking | speaking
let wrAbort = null;
let wrRec = null;
let wrPinned = false;
let wrHideTimer = null;

const WR_STATE_TXT = {
  idle: 'พร้อมรับคำถาม',
  listening: 'กำลังฟัง… พูดได้เลย',
  thinking: 'กำลังคิดด้วย Paradigm…',
  speaking: 'กำลังตอบ'
};

function wrSetState(s) {
  wrState = s;
  const root = document.getElementById('wr-root');
  if (!root) return;
  root.dataset.state = s;
  const st = document.getElementById('wr-orb-state');
  if (st) st.textContent = WR_STATE_TXT[s] || '';
}

function wrRules(K) {
  const ps = K.paradigms || {};
  const ctx = Object.keys(ps).map((id) => `${ps[id].title || id} :: ${ps[id].principle || ''}`).join('\n');
  return [
    'คุณคือ Paradigm Assistant ของ PCC ในห้อง War Room — ที่ปรึกษาเสียงสำหรับผู้บริหาร',
    'องค์ความรู้ Paradigm ของ PCC (ชื่อ :: หลักการ):',
    ctx,
    '',
    'กติกาการตอบ:',
    '- ตอบภาษาไทย กระชับแบบพูดฟังรู้เรื่อง ยาวไม่เกิน ~120 คำ (คำตอบจะถูกอ่านออกเสียง)',
    '- อ้างชื่อ Paradigm ที่ใช้ 1-3 ตัวเสมอ โดยพูดชื่อแทรกในเนื้อหา ไม่ต้องทำรายการแยก',
    '- ถ้าคำถามใหญ่เกินจะตอบสั้น ให้ตอบประเด็นหลักแล้วชวนให้ไปวิเคราะห์เต็มรูปแบบใน Scenario Studio',
    '- ไม่ใช้ markdown ไม่ใช้หัวข้อ ไม่ใช้สัญลักษณ์พิเศษ — ข้อความล้วนที่อ่านออกเสียงได้ทันที',
    '- วิเคราะห์เชิงโครงสร้าง ไม่โทษตัวบุคคล'
  ].join('\n');
}

/* เรียก Claude API แบบหลายเทิร์น (system + บทสนทนา) */
async function wrCallClaude(apiKey, system, messages, { signal, onText }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({ model: 'claude-opus-5-5', max_tokens: 2048, stream: true, system, messages })
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const err = await res.json(); msg = (err.error && err.error.message) || msg; } catch (_) {}
    const e = new Error(msg); e.status = res.status; throw e;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '', text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload) continue;
      let ev;
      try { ev = JSON.parse(payload); } catch (_) { continue; }
      if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
        text += ev.delta.text;
        if (onText) onText(text);
      }
      if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || 'stream error');
    }
  }
  return text;
}

/* ---------- view ---------- */

function renderWarroomPage(app) {
  app.innerHTML = `
  <div class="wr-root" id="wr-root" data-state="idle">
    <div class="wr-topbar">
      <span class="wr-brand">PCC WAR ROOM <small>· PARADIGM ASSISTANT</small></span>
      <div class="wr-chips">
        <span class="wr-chip">องค์ความรู้ <b id="wr-chip-k">กำลังโหลด…</b></span>
        <span class="wr-chip" id="wr-chip-mic">ไมค์ <b>—</b></span>
        <button class="wr-chip wr-chip-btn" id="wr-btn-present" type="button">🗺 แผนภาพ</button>
        <a class="wr-chip" href="https://claude.ai/artifact/HMnTNgriXRG61ZMotzYMbg#warroom" target="_blank" rel="noopener" title="เวอร์ชัน claude.ai — เสียงเสถียรกว่า ไม่ต้องมี API key">☁️ เปิดบน claude.ai</a>
      </div>
    </div>

    <div class="wr-main">
      <div class="wr-orb-zone">
        <div class="wr-orb" id="wr-orb" role="button" tabindex="0" aria-label="แตะเพื่อพูดกับผู้ช่วย">
          <div class="wr-ring wr-r1"></div>
          <div class="wr-ring wr-r2"></div>
          <div class="wr-ring wr-r3"></div>
          <div class="wr-core">
            <svg class="wr-av" viewBox="0 0 120 92" aria-hidden="true">
              <g class="wr-eye-l"><rect x="33" y="18" width="14" height="20" rx="7"/></g>
              <g class="wr-eye-r"><rect x="73" y="18" width="14" height="20" rx="7"/></g>
              <circle class="wr-cheek" cx="24" cy="48" r="5"/>
              <circle class="wr-cheek" cx="96" cy="48" r="5"/>
              <rect class="wr-mouth" x="43" y="56" width="34" height="11" rx="5.5"/>
            </svg>
            <span class="wr-st" id="wr-orb-state">พร้อมรับคำถาม</span>
          </div>
        </div>
        <p class="wr-hint">แตะวงแหวน หรือกด <b>Space</b> แล้วถามได้เลย — ผู้ช่วยรู้จัก Paradigm ทั้ง 72 เรื่องของ PCC</p>
      </div>

      <aside class="wr-panel">
        <div class="wr-present" id="wr-present" hidden>
          <div class="wr-present-head"><span>🗺 PARADIGM INFORMATION FLOW</span>
            <span class="wr-present-cap" id="wr-present-cap"></span>
            <button id="wr-present-close" type="button">ปิด ✕</button></div>
          <div class="wr-present-body">${SC_FLOW_SVG}</div>
        </div>
        <div class="wr-panel-head">บทสนทนา
          <button id="wr-btn-clear" type="button">ล้างบทสนทนา</button>
        </div>
        <div class="wr-feed" id="wr-feed">
          <div class="wr-feed-empty" id="wr-feed-empty">ตัวอย่างคำถาม:
            <ul>
              <li>"โรงงานผลิตได้แค่ 60% ของกำลังผลิต ควรเริ่มดูจาก Paradigm ไหน"</li>
              <li>"อธิบาย Delta Model สั้นๆ แล้ว PEM ควรใช้ยังไง"</li>
              <li>"งานประมูลแข่งราคาหนัก มีทางเลือกเชิงกลยุทธ์อะไรบ้าง"</li>
            </ul>
          </div>
        </div>
      </aside>
    </div>

    <div class="wr-bottom">
      <button class="wr-mic" id="wr-btn-mic" title="พูด (Space)" aria-label="พูดกับผู้ช่วย">🎙</button>
      <input id="wr-ask" type="text" placeholder="หรือพิมพ์คำถามที่นี่…" autocomplete="off">
      <button class="wr-send" id="wr-btn-send" type="button">ถาม</button>
      <a class="wr-deep" href="#/scenario" id="wr-deep">วิเคราะห์เต็มรูปแบบ → Scenario Studio</a>
    </div>
  </div>`;

  /* knowledge */
  scLoadKnowledge().then((K) => {
    const el = document.getElementById('wr-chip-k');
    if (el) el.textContent = Object.keys(K.paradigms || {}).length + ' Paradigms พร้อม';
  }).catch(() => {
    const el = document.getElementById('wr-chip-k');
    if (el) el.textContent = 'โหลดไม่สำเร็จ';
  });

  /* mic availability */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micChip = document.getElementById('wr-chip-mic');
  micChip.innerHTML = SR ? 'ไมค์ <b>พร้อม</b>' : 'ไมค์ <b>ไม่รองรับ — ใช้พิมพ์</b>';
  if (!SR) document.getElementById('wr-btn-mic').hidden = true;

  /* wiring */
  document.getElementById('wr-orb').onclick = wrToggleMic;
  document.getElementById('wr-orb').onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wrToggleMic(); }
  };
  document.getElementById('wr-btn-mic').onclick = wrToggleMic;
  const sendTyped = () => {
    const q = document.getElementById('wr-ask').value.trim();
    if (!q) return;
    document.getElementById('wr-ask').value = '';
    wrAsk(q);
  };
  document.getElementById('wr-btn-send').onclick = sendTyped;
  document.getElementById('wr-ask').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendTyped(); });
  document.getElementById('wr-btn-clear').onclick = () => {
    wrTurns = [];
    speechSynthesis.cancel();
    if (wrAbort) wrAbort.abort();
    document.querySelectorAll('#wr-feed .wr-msg').forEach((m) => m.remove());
    document.getElementById('wr-feed-empty').hidden = false;
    wrSetState('idle');
  };
  document.getElementById('wr-btn-present').onclick = () => {
    wrPinned = !wrPinned;
    document.getElementById('wr-btn-present').classList.toggle('pinned', wrPinned);
    if (wrPinned) wrShowPresent('โหมดนำเสนอ — ระบบทำงานตามผังนี้');
    else document.getElementById('wr-present').hidden = true;
  };
  document.getElementById('wr-present-close').onclick = () => {
    wrPinned = false;
    document.getElementById('wr-btn-present').classList.remove('pinned');
    document.getElementById('wr-present').hidden = true;
  };
  // ส่งต่อบทสนทนาไปวิเคราะห์เต็มที่ Scenario Studio
  document.getElementById('wr-deep').onclick = () => {
    if (wrTurns.length) scPrefillProblem = wrComposeProblem();
  };
}

/* ---------- presentation ---------- */

function wrShowPresent(cap) {
  clearTimeout(wrHideTimer);
  const p = document.getElementById('wr-present');
  if (!p) return;
  p.hidden = false;
  document.getElementById('wr-present-cap').textContent = cap || '';
}

function wrDonePresent() {
  const cap = document.getElementById('wr-present-cap');
  if (cap) cap.textContent = 'ส่งผลเข้า Report Analysis แล้ว · Knowledge พร้อมวนกลับเข้าคลัง';
  if (!wrPinned) {
    clearTimeout(wrHideTimer);
    wrHideTimer = setTimeout(() => {
      const p = document.getElementById('wr-present');
      if (p && !wrPinned) p.hidden = true;
    }, 3500);
  }
}

/* ---------- conversation ---------- */

function wrAddMsg(who, text) {
  const empty = document.getElementById('wr-feed-empty');
  if (empty) empty.hidden = true;
  const feed = document.getElementById('wr-feed');
  const m = document.createElement('div');
  m.className = 'wr-msg ' + who;
  const w = document.createElement('div');
  w.className = 'who';
  w.textContent = who === 'user' ? 'คุณ' : 'PARADIGM ASSISTANT';
  const t = document.createElement('div');
  t.className = 'txt';
  t.textContent = text;
  m.appendChild(w); m.appendChild(t);
  feed.appendChild(m);
  feed.scrollTop = feed.scrollHeight;
  return t;
}

async function wrAsk(q) {
  if (wrState === 'thinking') return;
  const apiKey = localStorage.getItem(SC_KEY_STORAGE);
  if (!apiKey) {
    wrAddMsg('ai', 'ยังไม่ได้ตั้งค่า Anthropic API key — ไปที่หน้า Scenario Studio กดปุ่ม "🔑 ตั้งค่า API key" ครั้งเดียว แล้วกลับมาคุยที่นี่ได้เลย');
    return;
  }
  speechSynthesis.cancel();
  wrAddMsg('user', q);
  const bubble = wrAddMsg('ai', '…');
  wrSetState('thinking');
  wrShowPresent('องค์ความรู้จาก Pool + โจทย์ → AI กำลังวิเคราะห์…');
  wrAbort = new AbortController();
  wrTurns.push({ role: 'user', content: q });
  try {
    const K = await scLoadKnowledge();
    const feed = document.getElementById('wr-feed');
    const text = await wrCallClaude(apiKey, wrRules(K), wrTurns.slice(-10), {
      signal: wrAbort.signal,
      onText: (t) => { bubble.textContent = t; feed.scrollTop = feed.scrollHeight; }
    });
    wrTurns.push({ role: 'assistant', content: text });
    bubble.textContent = text;
    wrDonePresent();
    wrSpeak(text);
  } catch (e) {
    wrTurns.pop();
    if (!wrPinned) { clearTimeout(wrHideTimer); const p = document.getElementById('wr-present'); if (p) p.hidden = true; }
    bubble.textContent = e.name === 'AbortError' ? '(ยกเลิกแล้ว)'
      : e.status === 401 ? 'API key ไม่ถูกต้องหรือหมดอายุ — ตั้งค่าใหม่ที่หน้า Scenario Studio'
      : e.status === 429 ? 'เรียกใช้ถี่เกินไปหรือโควตาเต็ม — พักครู่แล้วลองใหม่'
      : 'ขัดข้องชั่วคราว — ลองถามอีกครั้ง (' + (e.message || e) + ')';
    wrSetState('idle');
  }
}

/* ---------- voice ---------- */

function wrSpeak(text) {
  if (!('speechSynthesis' in window)) { wrSetState('idle'); return; }
  // แบ่งเป็นท่อนตามประโยค ~250 ตัวอักษร เสียงไทยอ่านลื่นกว่า
  const chunks = [];
  let buf = '';
  String(text).split(/(?<=[.!?।ฯ\n])|(?<=[ ])/).forEach((w) => {
    buf += w;
    if (buf.length > 250) { chunks.push(buf); buf = ''; }
  });
  if (buf.trim()) chunks.push(buf);
  if (!chunks.length) { wrSetState('idle'); return; }
  const thaiVoice = speechSynthesis.getVoices().find((v) => /^th/i.test(v.lang));
  wrSetState('speaking');
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c);
    u.lang = 'th-TH';
    if (thaiVoice) u.voice = thaiVoice;
    if (i === chunks.length - 1) u.onend = () => { if (wrState === 'speaking') wrSetState('idle'); };
    speechSynthesis.speak(u);
  });
}

let wrMicTimer = null;

function wrToggleMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { document.getElementById('wr-ask').focus(); return; }
  if (wrState === 'listening' && wrRec) { wrRec.stop(); return; }
  if (wrState === 'thinking') return;
  speechSynthesis.cancel();
  let finals = '';
  let lastInterim = '';
  let errored = false;
  wrRec = new SR();
  wrRec.lang = 'th-TH';
  wrRec.continuous = false;        // หยุดเองเมื่อเงียบ แล้วส่งคำถามทันที
  wrRec.interimResults = true;
  wrRec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i += 1) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finals += t; else interim += t;
    }
    if (interim) lastInterim = interim;
    const st = document.getElementById('wr-orb-state');
    if (st) st.textContent = '“' + (finals + interim).slice(-60) + '”';
  };
  wrRec.onend = () => {
    clearTimeout(wrMicTimer);
    // บางครั้งระบบถอดเสียงไม่ส่งผล final — ใช้ผลชั่วคราวล่าสุดแทน
    const q = (finals || lastInterim).trim();
    if (q && !errored) wrAsk(q);
    else if (wrState === 'listening') {
      wrSetState('idle');
      if (!errored) wrAddMsg('ai', 'ไม่ได้ยินเสียงพูด — กดไมค์แล้วลองพูดอีกครั้ง หรือพิมพ์คำถามแทนได้ครับ');
    }
  };
  wrRec.onerror = (e) => {
    errored = true;
    clearTimeout(wrMicTimer);
    if (wrState === 'listening') wrSetState('idle');
    const code = (e && e.error) || '';
    if (code === 'aborted') return;
    wrAddMsg('ai',
      code === 'not-allowed' ? 'เบราว์เซอร์ยังไม่อนุญาตใช้ไมโครโฟน — กดไอคอนรูปกุญแจ/ไมค์ข้างช่อง URL แล้วเลือก อนุญาต (Allow) จากนั้นลองใหม่'
      : code === 'network' ? 'บริการถอดเสียงของเบราว์เซอร์ขัดข้อง (ฟีเจอร์นี้ต้องใช้ Chrome หรือ Edge และเชื่อมเน็ตปกติ) — พิมพ์คำถามแทนได้ หรือใช้เวอร์ชันบน claude.ai ซึ่งถอดเสียงเสถียรกว่า (ปุ่ม ☁️ มุมขวาบน)'
      : code === 'no-speech' ? 'ไม่ได้ยินเสียงพูด — ลองพูดให้ใกล้ไมค์ขึ้น หรือตรวจว่าเลือกไมค์ถูกตัว'
      : code === 'audio-capture' ? 'ไม่พบไมโครโฟนในเครื่องนี้ — เสียบไมค์หรือพิมพ์คำถามแทน'
      : 'ไมค์ขัดข้อง (' + code + ') — ลองใหม่อีกครั้ง หรือพิมพ์คำถามแทน');
  };
  try { wrRec.start(); } catch (_) { return; }
  wrSetState('listening');
  // กันค้างสถานะฟัง: ตัดอัตโนมัติที่ 20 วินาที
  clearTimeout(wrMicTimer);
  wrMicTimer = setTimeout(() => { try { if (wrRec) wrRec.stop(); } catch (_) {} }, 20000);
}

/* รวมบทสนทนาเป็นโจทย์ ส่งต่อให้ Scenario Studio วิเคราะห์เต็มรูปแบบ */
function wrComposeProblem() {
  const L = ['[โจทย์สรุปจากบทสนทนาใน War Room Assistant]', ''];
  wrTurns.forEach((t) => {
    if (t.role === 'user') L.push('คำถาม: ' + t.content);
    else L.push('ข้อสังเกตเบื้องต้นจากผู้ช่วย: ' + t.content);
    L.push('');
  });
  L.push('โปรดวิเคราะห์เชิงลึกเต็มรูปแบบจากประเด็นข้างต้น');
  return L.join('\n');
}

/* Space = พูด (เฉพาะตอนอยู่หน้า warroom และไม่ได้พิมพ์อยู่) */
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  if (!document.getElementById('wr-root')) return;
  if (e.target.closest('input, textarea, select, [role=button], button, a')) return;
  e.preventDefault();
  wrToggleMic();
});
