#!/usr/bin/env node
/*
 * สร้างไฟล์รายงานจากผลวิเคราะห์ Scenario Studio (ใช้โดยรอบ sync อัตโนมัติ
 * ที่ดึงรายการจากคลังบน claude.ai กลับเข้า Library)
 *
 * ใช้: node tools/scenario_report.js <entry.json> <paradigm-knowledge.json> <outDir>
 *   entry.json = { title, category, createdAt, problem, data: <ผลวิเคราะห์> }
 * เขียน <outDir>/report.html (A4 พิมพ์เป็น PDF ได้) และ <outDir>/report.md
 * รูปแบบเดียวกับ scReportHtml / scResultAsText ใน js/scenario.js
 */

const fs = require('fs');
const path = require('path');

const [entryPath, knowledgePath, outDir] = process.argv.slice(2);
if (!entryPath || !knowledgePath || !outDir) {
  console.error('usage: node tools/scenario_report.js <entry.json> <paradigm-knowledge.json> <outDir>');
  process.exit(1);
}
const entry = JSON.parse(fs.readFileSync(entryPath, 'utf8'));
const K = JSON.parse(fs.readFileSync(knowledgePath, 'utf8'));
const d = entry.data || {};

const esc = (s) => String(s == null ? '' : s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const pTitle = (id) => (K.paradigms && K.paradigms[id] && K.paradigms[id].title) || id;
const docUrl = (id) => `https://jinnaphas.github.io/PCCkm/#/doc/${encodeURIComponent(id)}`;
const ul = (items) => (Array.isArray(items) && items.length)
  ? `<ul>${items.map((x) => `<li>${esc(String(x))}</li>`).join('')}</ul>` : '';
const lvCls = (lv) => {
  const s = String(lv || '').toLowerCase();
  return (s.startsWith('soft') || s.startsWith('conservative')) ? 'soft' : s.startsWith('agg') ? 'agg' : 'med';
};

const dateStr = entry.createdAt
  ? new Date(entry.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })
  : '';

const opt = (o) => `
  <section class="opt ${lvCls(o.level)}">
    <div class="opt-top"><span class="lv">${esc(o.level)}</span>
      <span class="meta">${o.timeframe ? '⏱ ' + esc(o.timeframe) : ''}${o.investment ? ' · 💰 ' + esc(o.investment) : ''}</span></div>
    <h3>${esc(o.name)}</h3><p class="sum">${esc(o.summary)}</p>
    ${(o.operationScenario || []).length ? '<h4>Operation Scenario</h4>' + ul(o.operationScenario) : ''}
    ${(o.businessScenario || []).length ? '<h4>Business Scenario</h4>' + ul(o.businessScenario) : ''}
    ${(o.paradigms || []).length ? '<h4>Paradigm ที่ใช้</h4><ul>' + o.paradigms.map((p) =>
      `<li><b>${esc(pTitle(p.id))}</b>${p.how ? ' — ' + esc(p.how) : ''}<br><span class="url">${esc(docUrl(p.id))}</span></li>`).join('') + '</ul>' : ''}
    ${o.kpis ? '<h4>KPI</h4><ul>' + [['output', 'Output'], ['outcome', 'Outcome'], ['impact', 'Impact']].map(([k, lbl]) =>
      (Array.isArray(o.kpis[k]) && o.kpis[k].length) ? `<li><b>${lbl}:</b> ${esc(o.kpis[k].map(String).join(' · '))}</li>` : '').join('') + '</ul>' : ''}
    ${(o.risks || []).length ? '<h4>ความเสี่ยงที่ต้องระวัง</h4>' + ul(o.risks) : ''}
  </section>`;

const an = d.analysis || {};
const html = `<!DOCTYPE html>
<html lang="th"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title || 'Scenario Report')}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Noto Sans Thai', system-ui, sans-serif; font-size: 10.5pt; line-height: 1.6;
         color: #1c2b27; margin: 0 auto; padding: 24px; max-width: 860px; background: #fff; }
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
  ul { margin: 2px 0; padding-left: 18px; } li { margin: 2px 0; }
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
  .foot { margin-top: 20px; border-top: 1px solid #d8e0dd; padding-top: 6px; color: #889; font-size: 8.5pt; }
  .no-print { position: fixed; top: 14px; right: 14px; }
  .no-print button { background: #0e6e63; color: #fff; border: 0; border-radius: 8px;
          padding: 10px 18px; font: inherit; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  @media print { .no-print { display: none; } body { padding: 0; } }
</style></head><body>
<div class="no-print"><button onclick="window.print()">🖨 พิมพ์ / บันทึกเป็น PDF</button></div>
<div class="bar"><span class="brand">PCC · SCENARIO STUDIO REPORT</span><span class="when">${esc(dateStr)}</span></div>
<h1>${esc(d.title || 'ผลการวิเคราะห์ Scenario')}</h1>
<p class="byline">บันทึกจาก Scenario Studio บน claude.ai${entry.category ? ' · หมวด: ' + esc(entry.category) : ''} · วิเคราะห์ด้วย Paradigm Knowledge จาก PCC Paradigm Library</p>
${entry.problem ? `<h2>โจทย์ / Use Case</h2><div class="case">${esc(entry.problem)}</div>` : ''}
<h2>การวิเคราะห์ปัญหา</h2>
<p>${esc(an.summary || '')}</p>
${(an.rootCauses || []).map((c) => `<div class="cause"><b>${esc(c.cause || '')}</b>
  ${c.paradigmId ? `<div class="p">${esc(pTitle(c.paradigmId))}</div>` : ''}
  ${c.note ? `<div class="n">${esc(c.note)}</div>` : ''}</div>`).join('')}
${(d.thinking || []).length ? `<h2>กระบวนการคิด (5 ขั้น)</h2><table class="think">${d.thinking.map((s, i) =>
  `<tr><td class="no">${esc(s.step || i + 1)}. ${esc(s.name || '')}</td><td>${esc(s.detail || '')}</td></tr>`).join('')}</table>` : ''}
<h2>Scenario Solutions — 3 ระดับ</h2>
${(d.options || []).map(opt).join('')}
${(d.verification || []).length ? `<h2>ข้อมูลที่ควรตรวจสอบก่อนตัดสินใจ</h2><div class="verify">${ul(d.verification)}</div>` : ''}
<div class="foot">สร้างจาก Scenario Studio · PCC Knowledge Management — ผลวิเคราะห์เป็นข้อเสนอจาก AI โปรดตรวจสอบกับข้อมูลจริงก่อนตัดสินใจ</div>
</body></html>
`;

/* ---------- markdown ---------- */
const L = [];
L.push(`# ${d.title || 'ผลการวิเคราะห์ Scenario'}`, '');
if (entry.category) L.push(`หมวด: ${entry.category}`);
if (entry.createdAt) L.push(`บันทึกเมื่อ: ${entry.createdAt}`);
if (entry.problem) L.push('', '## โจทย์ / Use Case', String(entry.problem));
L.push('', '## การวิเคราะห์', String(an.summary || ''));
(an.rootCauses || []).forEach((c) =>
  L.push(`- สาเหตุราก: ${c.cause || ''}${c.paradigmId ? ` [${pTitle(c.paradigmId)}]` : ''}${c.note ? ` — ${c.note}` : ''}`));
L.push('', '## กระบวนการคิด');
(d.thinking || []).forEach((s) => L.push(`${s.step || ''}. ${s.name || ''} — ${s.detail || ''}`));
(d.options || []).forEach((o) => {
  L.push('', `## [${o.level || ''}] ${o.name || ''}`, String(o.summary || ''));
  if (o.timeframe) L.push(`กรอบเวลา: ${o.timeframe}`);
  if (o.investment) L.push(`การลงทุน: ${o.investment}`);
  if ((o.operationScenario || []).length) { L.push('Operation Scenario:'); o.operationScenario.forEach((x) => L.push(`  - ${x}`)); }
  if ((o.businessScenario || []).length) { L.push('Business Scenario:'); o.businessScenario.forEach((x) => L.push(`  - ${x}`)); }
  if ((o.paradigms || []).length) { L.push('Paradigm ที่ใช้:'); o.paradigms.forEach((p) => L.push(`  - ${pTitle(p.id)}${p.how ? `: ${p.how}` : ''} <${docUrl(p.id)}>`)); }
  const k = o.kpis || {};
  ['output', 'outcome', 'impact'].forEach((kk) => { if ((k[kk] || []).length) L.push(`KPI ${kk}: ${k[kk].join(' · ')}`); });
  if ((o.risks || []).length) { L.push('ความเสี่ยง:'); o.risks.forEach((x) => L.push(`  - ${x}`)); }
});
if ((d.verification || []).length) {
  L.push('', '## ควรตรวจสอบก่อนตัดสินใจ');
  d.verification.forEach((x) => L.push(`- ${x}`));
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'report.html'), html);
fs.writeFileSync(path.join(outDir, 'report.md'), L.join('\n') + '\n');
console.log(JSON.stringify({ html: 'report.html', md: 'report.md', title: d.title || '' }));
