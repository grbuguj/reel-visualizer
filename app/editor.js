// ===== Editor / app shell =====
const BW = 720, BH = 1280, OUT = 1.5; // base coords, output scale -> 1080x1920
const $ = id => document.getElementById(id);
const stage = $('stage'), g = stage.getContext('2d'), ui = $('ui'), u = ui.getContext('2d');
// global small-text scale: every font up to 14px drawn on the stage is enlarged by S.labelScale (reference labels are 6–8px)
{ const desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
  Object.defineProperty(g, 'font', { get() { return desc.get.call(this); }, set(v) { const k = S.labelScale || 1; if (k !== 1) v = String(v).replace(/(\d+(?:\.\d+)?)px/, (m, n) => (+n <= 14 ? (+n * k).toFixed(2) : n) + 'px'); desc.set.call(this, v); }, configurable: true }); }
const S = { sections: [], bg: '#e8e6eb', labelScale: 1.4, tone: null, sel: null, arm: null, grid: true, showEdit: true, snap: 4, nextId: 1 };
const state = new Map(); // runtime state per section id

function mkSection(type, x, y, w, h, props = {}) { return { id: S.nextId++, type, x, y, w, h, props: { ...JSON.parse(JSON.stringify(SECTIONS[type].defaults)), ...props } }; }
function loadPreset(name) { const p = PRESETS[name]; if (p.theme && typeof applyTheme === 'function') applyTheme(p.theme, false); const miss = p.sections.filter(q => !SECTIONS[q[0]]).map(q => q[0]); S.sections = p.sections.filter(q => SECTIONS[q[0]]).map(([t, x, y, w, h, pr]) => mkSection(t, x, y, w, h, pr)); if (miss.length) toast('아직 없는 섹션은 빠졌어요: ' + miss.join(', '), true); S.bg = p.bg; $('bgColor').value = S.bg; S.sel = null; state.clear(); renderProps(); save(); }

// ---------- layout / scaling ----------
let view = { s: 1, ox: 0, oy: 0 };
function fit() {
  const wrap = $('stageWrap').getBoundingClientRect(); const pad = 24;
  const s = Math.min((wrap.width - pad * 2) / BW, (wrap.height - pad * 2) / BH);
  const cw = BW * s, ch = BH * s; const ox = (wrap.width - cw) / 2, oy = (wrap.height - ch) / 2;
  for (const c of [stage, ui]) { c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.left = ox + 'px'; c.style.top = oy + 'px'; }
  const dpr = window.devicePixelRatio || 1; ui.width = Math.round(cw * dpr); ui.height = Math.round(ch * dpr);
  view = { s, dpr };
}
window.addEventListener('resize', fit);

// ---------- render loop ----------
function frame() {
  A.update();
  g.setTransform(OUT, 0, 0, OUT, 0, 0);
  g.fillStyle = S.bg; g.fillRect(0, 0, BW, BH);
  THEME_ACTIVE = (S.theme && THEMES[S.theme]) || null;
  for (const s of S.sections) {
    const def = SECTIONS[s.type]; if (!def) continue;
    let st = state.get(s.id); if (!st) { st = {}; state.set(s.id, st); }
    g.save();
    try { def.draw(g, themed(s), st, T); } catch (e) { g.restore(); g.save(); g.strokeStyle = 'red'; g.strokeRect(s.x, s.y, s.w, s.h); g.fillStyle = 'red'; g.font = '10px monospace'; g.fillText(String(e.message).slice(0, 60), s.x + 4, s.y + 14); if (!st.errLogged) { console.error(s.type, e); st.errLogged = true; } }
    g.restore();
  }
  THEME_ACTIVE = null;
  applyTone();
  drawUI();
  liveInfo();
  requestAnimationFrame(frame);
}

function drawUI() {
  const k = view.s * view.dpr; u.setTransform(1, 0, 0, 1, 0, 0); u.clearRect(0, 0, ui.width, ui.height);
  if (!S.showEdit) return;
  u.setTransform(k, 0, 0, k, 0, 0);
  if (S.grid) { u.strokeStyle = 'rgba(80,90,255,.08)'; u.lineWidth = 1 / k; for (let x = 0; x <= BW; x += 20) { u.beginPath(); u.moveTo(x, 0); u.lineTo(x, BH); u.stroke(); } for (let y = 0; y <= BH; y += 20) { u.beginPath(); u.moveTo(0, y); u.lineTo(BW, y); u.stroke(); } }
  for (const s of S.sections) {
    const sel = s === S.sel || S.multi.includes(s); u.strokeStyle = sel ? '#ff3b6b' : 'rgba(80,90,255,.45)'; u.lineWidth = (sel ? 2 : 1) / k; u.setLineDash(sel ? [] : [4 / k, 3 / k]); u.strokeRect(s.x, s.y, s.w, s.h); u.setLineDash([]);
    u.font = `${10 / view.s}px sans-serif`; const lab = SECTIONS[s.type] ? SECTIONS[s.type].label.split(' (')[0] : s.type; const tw = u.measureText(lab).width;
    u.fillStyle = sel ? '#ff3b6b' : 'rgba(80,90,255,.75)'; u.fillRect(s.x, s.y - 13 / view.s, tw + 8 / view.s, 13 / view.s); u.fillStyle = '#fff'; u.fillText(lab, s.x + 4 / view.s, s.y - 3 / view.s);
    if (sel && !S.multi.length) drawAnchors(s);
    if (sel && !S.multi.length) for (const [hx, hy] of handles(s)) { u.fillStyle = '#fff'; u.strokeStyle = '#ff3b6b'; const hs = 7 / view.s; u.fillRect(hx - hs / 2, hy - hs / 2, hs, hs); u.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs); }
  }
  if (drag && drag.mode === 'band') { const r = normRect(drag); u.strokeStyle = '#ff3b6b'; u.setLineDash([6 / view.s, 4 / view.s]); u.lineWidth = 1.5 / k; u.strokeRect(r.x, r.y, r.w, r.h); u.setLineDash([]); u.fillStyle = 'rgba(255,59,107,.07)'; u.fillRect(r.x, r.y, r.w, r.h); }
  if (drag && drag.mode === 'create') { const r = normRect(drag); u.strokeStyle = '#18c07a'; u.lineWidth = 2 / k; u.strokeRect(r.x, r.y, r.w, r.h); u.fillStyle = 'rgba(24,192,122,.08)'; u.fillRect(r.x, r.y, r.w, r.h); u.fillStyle = '#18c07a'; u.font = `${11 / view.s}px sans-serif`; u.fillText(`${Math.round(r.w)}×${Math.round(r.h)}`, r.x + 4, r.y + r.h - 4); }
  if (S.arm) { u.fillStyle = 'rgba(24,192,122,.9)'; u.font = `${12 / view.s}px sans-serif`; u.fillText('드래그해서 「' + SECTIONS[S.arm].label.split(' (')[0] + '」 칸 그리기 (Esc 취소)', 10, BH - 12); }
}

// ---------- draggable text anchors (photo slideshow: lyrics / big word / title card) ----------
function textAnchors(s) {
  if (!s || s.type !== 'photo') return [];
  const p = s.props, first = v => String(v || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  return [
    ...((p.lyricPlace || '랜덤 위치') === '랜덤 위치' ? [] : [{ label: '가사', xk: 'lyricX', yk: 'lyricY', x: p.lyricX ?? 0.03, y: p.lyricY ?? 0.58, sample: first(p.lyrics).split('/')[0] || '(가사 없음)' }]),
    { label: '큰 글자', xk: 'bigX', yk: 'bigY', x: p.bigX ?? 0.7, y: p.bigY ?? 0.1, sample: p.bigWord || '(큰 글자 없음)' },
    { label: '카드', xk: 'cardX', yk: 'cardY', x: p.cardX ?? 0.5, y: p.cardY ?? 0.5, sample: first(p.cards).split('|')[0] || '(카드 없음)' },
  ].map(a => ({ ...a, px: s.x + s.w * a.x, py: s.y + s.h * a.y }));
}
function drawAnchors(s) {
  for (const a of textAnchors(s)) {
    const r = 6 / view.s; u.fillStyle = '#ffd23f'; u.strokeStyle = '#1b1b22'; u.lineWidth = 1.5 / view.s;
    u.beginPath(); u.arc(a.px, a.py, r, 0, Math.PI * 2); u.fill(); u.stroke();
    u.font = `600 ${11 / view.s}px sans-serif`; const txt = `${a.label} · ${a.sample.slice(0, 14)}`; const tw = u.measureText(txt).width;
    u.fillStyle = 'rgba(27,27,34,.85)'; u.fillRect(a.px + r + 3 / view.s, a.py - 8 / view.s, tw + 8 / view.s, 16 / view.s);
    u.fillStyle = '#ffd23f'; u.fillText(txt, a.px + r + 7 / view.s, a.py + 4 / view.s);
  }
}
// ---------- mouse editing ----------
const handles = s => [[s.x, s.y], [s.x + s.w / 2, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h / 2], [s.x + s.w, s.y + s.h], [s.x + s.w / 2, s.y + s.h], [s.x, s.y + s.h], [s.x, s.y + s.h / 2]];
const toBase = e => { const r = ui.getBoundingClientRect(); return [(e.clientX - r.left) / view.s, (e.clientY - r.top) / view.s]; };
const snap = v => Math.round(v / S.snap) * S.snap;
const normRect = d => ({ x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) });
let drag = null;
S.multi = []; // additional selected sections (S.sel is the primary one)
const selected = () => S.sel ? [S.sel, ...S.multi.filter(m => m !== S.sel)] : [];
function setSel(list) { list = list.filter(Boolean); S.sel = list[0] || null; S.multi = list.slice(1); }
const inRect = (s, r) => s.x < r.x + r.w && s.x + s.w > r.x && s.y < r.y + r.h && s.y + s.h > r.y;
ui.addEventListener('mousedown', e => {
  const [mx, my] = toBase(e); const hs = 8 / view.s;
  if (S.sel && !S.multi.length) { const an = textAnchors(S.sel).find(a => Math.hypot(a.px - mx, a.py - my) < 10 / view.s); if (an) { drag = { mode: 'anchor', s: S.sel, an }; return; } }
  if (S.sel && !S.multi.length) { const hi = handles(S.sel).findIndex(([hx, hy]) => Math.abs(hx - mx) < hs && Math.abs(hy - my) < hs); if (hi >= 0) { drag = { mode: 'resize', hi, s: S.sel, orig: { ...S.sel }, mx, my }; return; } }
  if (S.arm) { drag = { mode: 'create', x0: snap(mx), y0: snap(my), x1: snap(mx), y1: snap(my) }; return; }
  const hit = [...S.sections].reverse().find(s => mx >= s.x && mx <= s.x + s.w && my >= s.y && my <= s.y + s.h);
  if (e.shiftKey || e.ctrlKey || e.metaKey) { // toggle in selection
    if (hit) { const cur = selected(); setSel(cur.includes(hit) ? cur.filter(c => c !== hit) : [...cur, hit]); renderProps(); }
    else drag = { mode: 'band', x0: mx, y0: my, x1: mx, y1: my, add: selected() };
    return;
  }
  if (!hit) { setSel([]); renderProps(); drag = { mode: 'band', x0: mx, y0: my, x1: mx, y1: my, add: [] }; return; }
  if (!selected().includes(hit)) { setSel([hit]); renderProps(); }
  showTab('props');
  drag = { mode: 'move', group: selected().map(s => [s, s.x, s.y]), mx, my };
});
window.addEventListener('mousemove', e => {
  if (!drag) { if (S.sel) { const [mx, my] = toBase(e); const hs = 8 / view.s; const hi = handles(S.sel).findIndex(([hx, hy]) => Math.abs(hx - mx) < hs && Math.abs(hy - my) < hs); ui.style.cursor = (!S.multi.length && textAnchors(S.sel).some(an => Math.hypot(an.px - mx, an.py - my) < 10 / view.s)) ? 'grab' : hi >= 0 ? ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'][hi] : (S.arm ? 'crosshair' : 'default'); } return; }
  const [mx, my] = toBase(e);
  if (drag.mode === 'create') { drag.x1 = snap(mx); drag.y1 = snap(my); }
  if (drag.mode === 'anchor') { const s = drag.s; s.props[drag.an.xk] = Math.round(Math.min(1, Math.max(0, (mx - s.x) / s.w)) * 100) / 100; s.props[drag.an.yk] = Math.round(Math.min(1, Math.max(0, (my - s.y) / s.h)) * 100) / 100; }
  if (drag.mode === 'move') { const dx = snap(mx - drag.mx), dy = snap(my - drag.my); for (const [s, ox, oy] of drag.group) { s.x = ox + dx; s.y = oy + dy; } }
  if (drag.mode === 'band') { drag.x1 = mx; drag.y1 = my; const r = normRect(drag); setSel([...drag.add, ...S.sections.filter(s => inRect(s, r) && !drag.add.includes(s))]); }
  if (drag.mode === 'resize') { const s = drag.s, o = drag.orig, dx = mx - drag.mx, dy = my - drag.my, hi = drag.hi; let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h; if ([0, 6, 7].includes(hi)) x0 = snap(o.x + dx); if ([2, 3, 4].includes(hi)) x1 = snap(o.x + o.w + dx); if ([0, 1, 2].includes(hi)) y0 = snap(o.y + dy); if ([4, 5, 6].includes(hi)) y1 = snap(o.y + o.h + dy); s.x = Math.min(x0, x1 - 16); s.y = Math.min(y0, y1 - 16); s.w = Math.max(16, x1 - x0); s.h = Math.max(16, y1 - y0); state.delete(s.id); }
});
window.addEventListener('mouseup', () => {
  if (!drag) return;
  if (drag.mode === 'create') { const r = normRect(drag); if (r.w >= 16 && r.h >= 16) { const s = mkSection(S.arm, r.x, r.y, r.w, r.h); S.sections.push(s); setSel([s]); showTab('props'); } if (!window.event || !window.event.shiftKey) armType(null); renderProps(); }
  if (drag.mode === 'band' || drag.mode === 'anchor') renderProps();
  drag = null; save(); if (S.sel && !S.multi.length) renderPropsValues();
});
window.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (e.key === 'Escape') { armType(null); setSel([]); renderProps(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { undo(); e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { setSel([...S.sections]); renderProps(); e.preventDefault(); return; }
  if (!S.sel) return;
  if (S.multi.length) { // group actions
    const sel = selected(); const st = e.shiftKey ? 10 : 1;
    if (e.key === 'Delete' || e.key === 'Backspace') { const n = sel.length; S.sections = S.sections.filter(s => !sel.includes(s)); setSel([]); renderProps(); save(); toast(`칸 ${n}개 삭제 (Ctrl+Z로 되돌리기)`); e.preventDefault(); }
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (mv) { sel.forEach(s => { s.x += mv[0]; s.y += mv[1]; }); save(); e.preventDefault(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { const cp = sel.map(s => mkSection(s.type, s.x + 12, s.y + 12, s.w, s.h, JSON.parse(JSON.stringify(s.props)))); S.sections.push(...cp); setSel(cp); renderProps(); save(); e.preventDefault(); }
    return;
  }
  const st = e.shiftKey ? 10 : 1;
  if (e.key === 'Delete' || e.key === 'Backspace') { S.sections = S.sections.filter(s => s !== S.sel); setSel([]); renderProps(); save(); toast('칸 삭제 (Ctrl+Z로 되돌리기)'); e.preventDefault(); }
  if (e.key === 'ArrowLeft') { S.sel.x -= st; e.preventDefault(); } if (e.key === 'ArrowRight') { S.sel.x += st; e.preventDefault(); } if (e.key === 'ArrowUp') { S.sel.y -= st; e.preventDefault(); } if (e.key === 'ArrowDown') { S.sel.y += st; e.preventDefault(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { const c = mkSection(S.sel.type, S.sel.x + 12, S.sel.y + 12, S.sel.w, S.sel.h, JSON.parse(JSON.stringify(S.sel.props))); S.sections.push(c); S.sel = c; renderProps(); save(); e.preventDefault(); }
  if (e.key.startsWith('Arrow')) { save(); renderPropsValues(); }
});
// drag & drop image onto a section
ui.addEventListener('dragover', e => e.preventDefault());
ui.addEventListener('drop', async e => {
  e.preventDefault(); const files = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')); if (!files.length) return;
  const [mx, my] = toBase(e);
  let s = [...S.sections].reverse().find(s => mx >= s.x && mx <= s.x + s.w && my >= s.y && my <= s.y + s.h && ('src' in s.props || 'srcs' in s.props));
  if (!s) { s = mkSection(files.length > 1 ? 'photo' : 'image', snap(mx - 120), snap(my - 160), 240, 320); S.sections.push(s); }
  toSlideshow(s);
  if ('srcs' in s.props) { s.props.srcs = s.props.srcs || []; for (const f of files) s.props.srcs.push(await readImage(f)); state.delete(s.id); toast(`이미지 ${s.props.srcs.length}장 (순서대로 넘어가요)`); }
  else { s.props.src = await readImage(files[0]); toast(files.length > 1 ? '이 칸은 1장만 돼요 — 여러 장은 「사진 슬라이드」 칸에 놓으세요' : '이미지를 넣었어요'); }
  setSel([s]); renderProps(); save();
});
// a single-image box that already has a picture becomes a photo slideshow when more pictures arrive (keeps the old one first)
function toSlideshow(s) {
  if (s.type !== 'image' || !s.props.src || !SECTIONS.photo) return false;
  const old = s.props.src; s.type = 'photo';
  s.props = { ...JSON.parse(JSON.stringify(SECTIONS.photo.defaults)), cards: '', srcs: [old], frame: s.props.frame, brackets: s.props.brackets, title: s.props.title };
  for (const k of Object.keys(s.props)) if (s.props[k] === undefined) delete s.props[k];
  state.delete(s.id); toast('이미지 칸 → 사진 슬라이드 칸으로 바꿨어요 (기존 사진 유지 + 추가)'); return true;
}
// Ctrl+V: paste copied images into the selected section (photo slideshow appends; single-image sections replace)
window.addEventListener('paste', async e => {
  const cd = e.clipboardData; let files = [...(cd?.files || [])].filter(f => f.type.startsWith('image/'));
  if (!files.length) files = [...(cd?.items || [])].filter(it => it.kind === 'file' && it.type.startsWith('image/')).map(it => it.getAsFile()).filter(Boolean);
  if (!files.length) return; // plain text paste keeps working in text fields
  e.preventDefault();
  let s = S.sel && ('srcs' in S.sel.props || 'src' in S.sel.props) ? S.sel : null;
  if (s) toSlideshow(s);
  if (!s) { s = mkSection('photo', 160, 300, 400, 500); S.sections.push(s); toast('선택한 칸이 없어서 사진 슬라이드 칸을 새로 만들었어요'); }
  if ('srcs' in s.props) { s.props.srcs = Array.isArray(s.props.srcs) ? s.props.srcs : []; for (const f of files) s.props.srcs.push(await readImage(f)); toast(`붙여넣기 완료 · 이미지 ${s.props.srcs.length}장`); }
  else { s.props.src = await readImage(files[0]); toast('붙여넣기 완료'); }
  state.delete(s.id); setSel([s]); renderProps(); showTab('props'); save();
});
async function readImage(file) { // downscale big images so layouts stay saveable
  const url = URL.createObjectURL(file); const im = new Image(); im.src = url; await im.decode(); const max = 1400; const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', 0.88); // jpeg keeps layouts small enough for autosave
}

// ---------- palette & properties ----------
function armType(t) { S.arm = t; document.querySelectorAll('#palette button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); ui.style.cursor = t ? 'crosshair' : 'default'; }
function showTab(name) { document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name)); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + name)); }
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
const GROUP_ORDER = ['이미지', '데이터', '스펙트럼', '생성', '공통'];
function buildPalette() {
  const pal = $('palette'); pal.innerHTML = ''; const q = ($('palSearch').value || '').trim().toLowerCase(); const groups = {};
  for (const [t, d] of Object.entries(SECTIONS)) { if (q && !(d.label + ' ' + t).toLowerCase().includes(q)) continue; (groups[d.group] = groups[d.group] || []).push([t, d]); }
  const names = Object.keys(groups).sort((a, b) => (GROUP_ORDER.indexOf(a) + 99) % 99 - (GROUP_ORDER.indexOf(b) + 99) % 99);
  for (const gname of names) {
    const gw = document.createElement('div'); gw.className = 'pgroup'; gw.innerHTML = `<div class="gname">${gname} · ${groups[gname].length}</div>`; const grid = document.createElement('div'); grid.className = 'palette-grid';
    for (const [t, d] of groups[gname]) { const m = d.label.match(/^(.*?)\s*(?:\((.*)\))?\s*(?:—.*)?$/); const b = document.createElement('button'); b.dataset.t = t; b.title = d.label; b.innerHTML = `${m[1]}<small>${m[2] || '&nbsp;'}</small>`; b.onclick = () => { armType(S.arm === t ? null : t); if (S.arm) toast('화면에 드래그해서 칸을 그리세요 (Esc 취소)'); }; grid.appendChild(b); }
    gw.appendChild(grid); pal.appendChild(gw);
  }
  if (!names.length) pal.innerHTML = '<div class="empty">검색 결과가 없어요</div>';
}
$('palSearch').oninput = buildPalette;
const shortLabel = t => (SECTIONS[t].label.split(' (')[0]).split(' —')[0];
function propKindGroup(kind) { if (kind === 'text' || kind === 'textarea' || kind === 'image' || kind === 'images') return 'content'; if (kind === 'bool') return 'toggle'; if (kind === 'color') return 'color'; return 'tune'; }
function renderProps() {
  const box = $('props'); const s = S.sel; const badge = $('selBadge');
  const n = selected().length; badge.hidden = !n; badge.textContent = n;
  if (!s) { box.innerHTML = '<div class="empty"><div class="big">▢</div>화면에서 칸을 클릭하면<br>여기서 내용·색·효과를 바꿀 수 있어요.</div>'; return; }
  box.innerHTML = '';
  if (S.multi.length) {
    const sel = selected(); box.innerHTML = `<div class="phead"><div class="tname">${sel.length}개 칸 선택됨</div></div><div class="hint" style="margin-bottom:10px">드래그로 같이 이동 · 방향키 미세 이동 · Ctrl+D 복제 · Del 삭제 · Ctrl+Z 되돌리기</div>`;
    const row = document.createElement('div'); row.className = 'acts'; row.style.gridTemplateColumns = '1fr 1fr 1fr';
    [['전체 선택', '', () => setSel([...S.sections])], ['선택 해제', '', () => setSel([])], [`${sel.length}개 삭제`, 'danger', () => { S.sections = S.sections.filter(q => !sel.includes(q)); setSel([]); save(); toast(`칸 ${sel.length}개 삭제 (Ctrl+Z로 되돌리기)`); }]].forEach(([l, c, f]) => { const b = document.createElement('button'); b.textContent = l; b.className = c; b.onclick = () => { f(); renderProps(); }; row.appendChild(b); });
    box.appendChild(row); return;
  }
  // header: type + geometry + actions
  const head = document.createElement('div'); head.className = 'phead'; head.innerHTML = `<div class="tname">${shortLabel(s.type)}</div>`; box.appendChild(head);
  const typeSel = document.createElement('select'); for (const [t] of Object.entries(SECTIONS)) { const o = document.createElement('option'); o.value = t; o.textContent = shortLabel(t); typeSel.appendChild(o); } typeSel.value = s.type; typeSel.title = '섹션 종류 바꾸기';
  typeSel.onchange = () => { s.type = typeSel.value; s.props = { ...JSON.parse(JSON.stringify(SECTIONS[s.type].defaults)), ...(s.props.src ? { src: s.props.src } : {}), ...(s.props.srcs ? { srcs: s.props.srcs } : {}) }; state.delete(s.id); renderProps(); save(); };
  const tr = document.createElement('div'); tr.className = 'row'; tr.appendChild(typeSel); box.appendChild(tr);
  const geo = document.createElement('div'); geo.className = 'geo';
  [['x', 'X'], ['y', 'Y'], ['w', 'W'], ['h', 'H']].forEach(([k, l]) => { const lb = document.createElement('label'); lb.innerHTML = `<span>${l}</span>`; const i = document.createElement('input'); i.type = 'number'; i.dataset.geo = k; i.value = Math.round(s[k]); i.oninput = () => { s[k] = +i.value; state.delete(s.id); save(); }; lb.appendChild(i); geo.appendChild(lb); });
  box.appendChild(geo);
  const acts = document.createElement('div'); acts.className = 'acts';
  [['⤒ 앞으로', '', () => { S.sections = S.sections.filter(q => q !== s).concat([s]); }], ['⤓ 뒤로', '', () => { S.sections = [s].concat(S.sections.filter(q => q !== s)); }], ['⧉ 복제', '', () => { const c = mkSection(s.type, s.x + 12, s.y + 12, s.w, s.h, JSON.parse(JSON.stringify(s.props))); S.sections.push(c); setSel([c]); }], ['삭제', 'danger', () => { S.sections = S.sections.filter(q => q !== s); setSel([]); }]].forEach(([l, c, f]) => { const b = document.createElement('button'); b.textContent = l; b.className = c; b.onclick = () => { f(); renderProps(); save(); }; acts.appendChild(b); });
  box.appendChild(acts);
  // grouped props
  const groups = { content: [], tune: [], toggle: [], color: [] };
  for (const [key, val] of Object.entries(s.props)) { const kind = PROP_UI[key]; if (!kind) continue; groups[propKindGroup(kind)].push([key, val, kind]); }
  const titles = { content: '내용 (글자·가사·이미지)', tune: '동작·크기', toggle: '효과 켜기/끄기', color: '색' };
  const lab = key => (typeof PROP_LABEL !== 'undefined' && PROP_LABEL[key]) || key;
  for (const g of ['content', 'tune', 'toggle', 'color']) {
    if (!groups[g].length) continue;
    const det = document.createElement('details'); det.className = 'pg'; det.open = g !== 'color' || groups[g].length <= 4; det.innerHTML = `<summary>${titles[g]}</summary>`;
    const body = document.createElement('div'); body.className = g === 'toggle' ? 'toggles' : g === 'color' ? 'colors' : '';
    for (const [key, val, kind] of groups[g]) {
      if (g === 'toggle') { const l = document.createElement('label'); l.className = 'sw'; const i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!val; i.onchange = () => { s.props[key] = i.checked; save(); }; l.append(i, lab(key)); body.appendChild(l); continue; }
      if (g === 'color') { const l = document.createElement('label'); const i = document.createElement('input'); i.type = 'color'; i.value = val || '#000000'; i.oninput = () => { s.props[key] = i.value; save(); }; l.append(i, lab(key)); body.appendChild(l); continue; }
      const row = document.createElement('div'); row.className = 'prop'; const l = document.createElement('label'); l.textContent = lab(key); l.title = key; row.appendChild(l);
      let inp;
      if (kind === 'text') { inp = document.createElement('input'); inp.type = 'text'; inp.value = val; inp.oninput = () => { s.props[key] = inp.value; save(); }; }
      else if (kind === 'textarea') { inp = document.createElement('textarea'); inp.value = val; inp.placeholder = /lyric/i.test(key) ? '한 줄에 한 소절씩 붙여 넣으세요' : ''; inp.oninput = () => { s.props[key] = inp.value; save(); }; }
      else if (kind === 'images') {
        inp = document.createElement('div'); inp.className = 'imglist'; const arr = s.props[key] = Array.isArray(val) ? val : [];
        arr.forEach((src, i) => { const c = document.createElement('div'); c.className = 'thumb'; c.draggable = true; const im = document.createElement('img'); im.src = src.startsWith('gen:') ? (typeof moodSrc === 'function' ? moodSrc(src) : '') : src; const nn = document.createElement('span'); nn.textContent = i + 1; const x = document.createElement('button'); x.textContent = '✕'; x.title = '빼기'; x.onclick = () => { arr.splice(i, 1); state.delete(s.id); renderProps(); save(); };
          c.ondragstart = ev => ev.dataTransfer.setData('text/idx', i); c.ondragover = ev => ev.preventDefault(); c.ondrop = ev => { ev.preventDefault(); ev.stopPropagation(); const from = +ev.dataTransfer.getData('text/idx'); if (isNaN(from)) return; const [m] = arr.splice(from, 1); arr.splice(i, 0, m); state.delete(s.id); renderProps(); save(); };
          c.append(im, nn, x); inp.appendChild(c); });
        const add = document.createElement('button'); add.className = 'primary'; add.textContent = '+ 이미지 추가 (여러 장 가능 · Ctrl+V 붙여넣기)'; add.onclick = () => { const fi = $('imgIn'); fi.multiple = true; fi.onchange = async () => { for (const f of fi.files) arr.push(await readImage(f)); fi.value = ''; fi.multiple = false; state.delete(s.id); renderProps(); save(); toast(`이미지 ${arr.length}장`); }; fi.click(); };
        inp.append(add); if (arr.length) { const clr = document.createElement('button'); clr.className = 'ghost'; clr.textContent = '전부 빼기'; clr.onclick = () => { arr.length = 0; state.delete(s.id); renderProps(); save(); }; inp.append(clr); }
        l.innerHTML = `${lab(key)} <b>${arr.length}장 · 끌어서 순서 변경</b>`;
      }
      else if (kind === 'image') { inp = document.createElement('div'); inp.className = 'imgbox'; const im = document.createElement('img'); if (val) im.src = val.startsWith('gen:') && typeof moodSrc === 'function' ? moodSrc(val) : val; const b = document.createElement('button'); b.textContent = val ? '바꾸기' : '이미지 넣기'; b.onclick = () => { const fi = $('imgIn'); fi.onchange = async () => { if (!fi.files[0]) return; s.props[key] = await readImage(fi.files[0]); fi.value = ''; renderProps(); save(); }; fi.click(); }; const x = document.createElement('button'); x.className = 'ghost'; x.textContent = '빼기'; x.onclick = () => { s.props[key] = ''; renderProps(); save(); }; inp.append(im, b, x); }
      else if (Array.isArray(kind) && typeof kind[0] === 'string') { inp = document.createElement('select'); kind.forEach(o => { const op = document.createElement('option'); op.value = o; op.textContent = o; inp.appendChild(op); }); inp.value = val; inp.onchange = () => { s.props[key] = inp.value; state.delete(s.id); save(); }; }
      else if (Array.isArray(kind)) { inp = document.createElement('input'); inp.type = 'range'; inp.min = kind[0]; inp.max = kind[1]; inp.step = kind[2]; inp.value = val; const out = document.createElement('b'); const fmt = v => (+v).toFixed(String(kind[2]).includes('.') ? String(kind[2]).split('.')[1].length : 0); out.textContent = fmt(val); l.appendChild(out); inp.oninput = () => { s.props[key] = +inp.value; out.textContent = fmt(inp.value); save(); }; inp.onchange = () => state.delete(s.id); }
      if (inp) row.appendChild(inp); body.appendChild(row);
    }
    det.appendChild(body); box.appendChild(det);
  }
  // file helpers provided by upgrade files (MIDI for piano roll, video for video panels)
  const pick = (accept, fn) => { const fi = document.createElement('input'); fi.type = 'file'; fi.accept = accept; fi.onchange = () => fi.files[0] && fn(fi.files[0]); fi.click(); };
  if (s.type === 'pianoRoll' && typeof window.importMidiToSection === 'function') { const b = document.createElement('button'); b.textContent = '🎹 MIDI 파일 불러오기 (미래 음표 미리 보기)'; b.style.width = '100%'; b.style.marginTop = '10px'; b.onclick = () => pick('.mid,.midi,audio/midi', async f => { try { window.importMidiToSection(s, await f.arrayBuffer()); state.delete(s.id); renderProps(); save(); toast('MIDI를 불러왔어요'); } catch (err) { toast('MIDI를 못 읽었어요: ' + err.message, true); } }); box.appendChild(b); }
  // lyrics tidy: drop blank / decoration lines and repeated lines, pair lines as "a / b" so each stays on screen longer
  if (s.type === 'photo') { const hn = document.createElement('div'); hn.className = 'hint'; hn.style.marginTop = '10px'; hn.textContent = '💡 화면의 노란 점(큰 글자 · 카드, 가사는 고정 위치일 때)을 끌면 글자 위치가 바뀌어요.'; box.prepend(hn); }
  if (s.type === 'photo' && 'lyrics' in s.props) {
    const b = document.createElement('button'); b.textContent = '✂ 가사 정리 (두 줄씩 묶기 · 반복 줄 빼기)'; b.style.width = '100%'; b.style.marginTop = '10px';
    b.onclick = () => {
      const seen = new Set(); const ls = String(s.props.lyrics || '').split('\n').map(l => l.trim()).filter(l => l && /[\p{L}\p{N}]/u.test(l) && !l.includes(' / '))
        .filter(l => { const k = l.replace(/\s+/g, ''); if (seen.has(k)) return false; seen.add(k); return true; });
      if (!ls.length) { toast(String(s.props.lyrics || '').includes(' / ') ? '이미 정리된 가사예요' : '가사 칸에 먼저 가사를 붙여 넣으세요'); return; }
      const out = []; for (let i = 0; i < ls.length; i += 2) out.push(ls[i] + (ls[i + 1] ? ' / ' + ls[i + 1] : ''));
      s.props.lyrics = out.join('\n'); state.delete(s.id); renderProps(); save(); toast(`가사 ${out.length}칸으로 정리했어요`);
    };
    box.appendChild(b);
  }
  if (s.type === 'video' && typeof window.setSectionVideo === 'function') { const b = document.createElement('button'); b.className = 'primary'; b.textContent = '🎬 영상 파일 넣기'; b.style.width = '100%'; b.style.marginTop = '10px'; b.onclick = () => pick('video/*', f => { window.setSectionVideo(s, f); state.delete(s.id); renderProps(); toast('영상을 넣었어요 (영상 파일은 레이아웃 저장에 포함되지 않아요)'); }); box.appendChild(b); }
}
function renderPropsValues() { document.querySelectorAll('#props [data-geo]').forEach(i => { if (S.sel) i.value = Math.round(S.sel[i.dataset.geo]); }); }

// ---------- persistence ----------
let saveT = 0;
// undo: cheap snapshots (image strings are shared, not copied)
const undoStack = []; let lastSnap = null;
const snap0 = () => ({ bg: S.bg, sections: S.sections.map(s => ({ ...s, props: { ...s.props, ...(Array.isArray(s.props.srcs) ? { srcs: [...s.props.srcs] } : {}) } })) });
const snapKey = sn => JSON.stringify(sn.sections.map(s => [s.id, s.type, s.x, s.y, s.w, s.h, Object.entries(s.props).map(([k, v]) => Array.isArray(v) ? v.length + ':' + v.map(x => String(x).length).join(',') : typeof v === 'string' && v.length > 200 ? v.length : v)]));
function pushUndo() { const sn = snap0(), k = snapKey(sn); if (lastSnap && lastSnap.k === k) return; if (lastSnap) { undoStack.push(lastSnap.sn); if (undoStack.length > 40) undoStack.shift(); } lastSnap = { sn, k }; }
function undo() { const sn = undoStack.pop(); if (!sn) { toast('되돌릴 게 없어요'); return; } S.bg = sn.bg; S.sections = sn.sections; lastSnap = { sn: snap0(), k: snapKey(snap0()) }; state.clear(); setSel([]); renderProps(); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('reelviz.layout', JSON.stringify({ bg: S.bg, labelScale: S.labelScale, tone: S.tone, theme: S.theme, sections: S.sections })); } catch (e) { } }, 300); toast('되돌렸어요'); }
function save() { pushUndo(); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('reelviz.layout', JSON.stringify({ bg: S.bg, labelScale: S.labelScale, tone: S.tone, theme: S.theme, sections: S.sections })); } catch (e) { toast('자동 저장 용량 초과 — 「레이아웃 저장」으로 파일로 저장하세요', true); } }, 300); }
function restore() { try { const d = JSON.parse(localStorage.getItem('reelviz.layout')); if (d && d.sections) { S.bg = d.bg; if (d.labelScale) S.labelScale = d.labelScale; if (d.tone) S.tone = d.tone; S.theme = d.theme || null; S.sections = d.sections.filter(s => SECTIONS[s.type]).map(s => ({ ...s, props: { ...SECTIONS[s.type].defaults, ...s.props } })); S.nextId = Math.max(0, ...S.sections.map(s => s.id)) + 1; return true; } } catch (e) { } return false; }
$('btnSave').onclick = () => { const blob = new Blob([JSON.stringify({ bg: S.bg, labelScale: S.labelScale, tone: S.tone, theme: S.theme, sections: S.sections }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'layout.json'; a.click(); };
$('btnLoad').onclick = () => $('jsonIn').click();
$('jsonIn').onchange = async () => { const f = $('jsonIn').files[0]; if (!f) return; const d = JSON.parse(await f.text()); S.bg = d.bg || S.bg; S.sections = d.sections.filter(s => SECTIONS[s.type]); S.nextId = Math.max(0, ...S.sections.map(s => s.id)) + 1; state.clear(); S.sel = null; $('bgColor').value = S.bg; renderProps(); save(); $('jsonIn').value = ''; };

// ---------- audio buttons ----------
function status(msg, err) { const el = $('status'); el.textContent = msg; el.className = err ? 'err' : ''; }
function resetStates() { state.clear(); }
$('btnCapture').onclick = async () => { try { await A.startCapture(); resetStates(); status(A.look ? `소리 잡는 중 — 미래 음 모드: 화면·소리가 ${A.look}초 늦게 나와요(녹화도 맞춰져요).` : '소리 잡는 중 — 공유한 탭/화면에서 음악을 트세요.'); } catch (e) { status(e.message || String(e), true); } };
$('lookSel').value = String(A.lookahead || 0); $('lookSel').onchange = () => { A.lookahead = +$('lookSel').value; localStorage.setItem('reelviz.look', A.lookahead); status(A.lookahead ? `탭 소리를 ${A.lookahead}초 늦춰서 미래 음을 보여줘요 — 「탭 소리」를 다시 눌러 주세요.` : '미래 음 끔 — 「탭 소리」를 다시 눌러 주세요.'); };
$('btnMic').onclick = async () => { try { await A.startMic(); resetStates(); status('마이크 입력 중'); } catch (e) { status(e.message || String(e), true); } };
$('btnFile').onclick = () => $('fileIn').click();
$('fileIn').onchange = async () => { const f = $('fileIn').files[0]; if (!f) return; try { await A.startFile(f); resetStates(); status('재생 중: ' + f.name); } catch (e) { status(e.message || String(e), true); } $('fileIn').value = ''; };
$('btnDemo').onclick = () => { A.startDemo(); resetStates(); status('데모음 재생 중 (107 BPM)'); };
$('btnStop').onclick = () => { A.stop(); status('멈춤'); };
A.listeners.push(ev => { if (ev === 'ended') status('소스가 끝났어요.'); });

// ---- colour theme: one switch recolours every box (frames, text, chart colours); pictures are untouched
const T_BASE = { ...T };
const THEMES = {
  '기본': null,
  '크리스마스': { bg: '#f1e9db', hues: [356, 148, 356, 148, 42], neutral: 32, sat: 1.1,
    T: { panel: '#f7f1e6', panelAlt: '#f3ebdc', border: '#d8c6a8', ink: '#2a1c16', inkSoft: '#8c6f5c', inkFaint: '#c9b59c', blue: '#b3262e', blueDeep: '#7d1820', blueSoft: '#e3a3a6', teal: '#2f7a4f', tealSoft: '#86bd9a', violet: '#b8862b', red: '#c8202c' } },
  '겨울 눈': { bg: '#e9eef4', hues: [212, 196, 228], neutral: 212, sat: 0.9,
    T: { panel: '#f4f7fb', panelAlt: '#eef3f9', border: '#c8d3e0', ink: '#1f2a3a', inkSoft: '#7b8aa0', inkFaint: '#b8c4d4', blue: '#3c6fb0', blueDeep: '#25497a', blueSoft: '#9dbbe0', teal: '#5f9cc0', tealSoft: '#a5cbe0', violet: '#6a7fc4', red: '#c0485a' } },
  '따뜻한 필름': { bg: '#efe5d6', hues: [16, 34, 6], neutral: 30, sat: 0.85,
    T: { panel: '#f6eee2', panelAlt: '#f2e8d8', border: '#d6c3a6', ink: '#3a2c24', inkSoft: '#8f7663', inkFaint: '#cdb89d', blue: '#b5603a', blueDeep: '#7e3d22', blueSoft: '#e2b49a', teal: '#8a8a4a', tealSoft: '#c2bf8e', violet: '#a5694a', red: '#b8432f' } },
};
const hexToHsl = h => { const n = parseInt(h.slice(1), 16), r = (n >> 16 & 255) / 255, g2 = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let hh = mx === r ? ((g2 - b) / d) % 6 : mx === g2 ? (b - r) / d + 2 : (r - g2) / d + 4; return [(hh * 60 + 360) % 360, s, l]; };
const hslToHex = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x2 = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g2, b] = h < 60 ? [c, x2, 0] : h < 120 ? [x2, c, 0] : h < 180 ? [0, c, x2] : h < 240 ? [0, x2, c] : h < 300 ? [x2, 0, c] : [c, 0, x2]; return '#' + [r, g2, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''); };
const THEME_CACHE = new Map();
function themeColor(th, hex, slot) {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const k = S.theme + hex + slot; let v = THEME_CACHE.get(k); if (v) return v;
  const [, s, l] = hexToHsl(hex);
  v = s < 0.12 || l > 0.86 ? hslToHex(th.neutral, Math.min(0.25, s * 0.5 + 0.08), l) : hslToHex(th.hues[slot % th.hues.length], clamp(s * th.sat, 0.25, 0.85), l);
  THEME_CACHE.set(k, v); return v;
}
function themed(s) {
  const th = S.theme && THEMES[S.theme]; if (!th) return s;
  const p = { ...s.props }; let slot = s.id || 0;
  for (const key in p) if (PROP_UI[key] === 'color') p[key] = themeColor(th, p[key], slot++);
  return { ...s, props: p };
}
// every colour string drawn on the stage canvas goes through the theme too (photos/images are drawImage → untouched)
let THEME_ACTIVE = null; const THEME_OUT = new Set();
function themeAny(v) {
  const th = THEME_ACTIVE; if (THEME_OUT.has(v)) return v;
  let k = S.theme + '|' + v, o = THEME_CACHE.get(k); if (o) return o;
  let m, hex = null, a = null;
  if ((m = /^#([0-9a-f]{3})$/i.exec(v))) hex = '#' + m[1].split('').map(c => c + c).join('');
  else if (/^#[0-9a-f]{6}$/i.test(v)) hex = v;
  else if ((m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(v))) { hex = '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join(''); a = m[4]; }
  if (!hex) return v;
  let h = 0; for (const c of hex) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const mapped = themeColor(th, hex.toLowerCase(), h % 7);
  if (a !== undefined && a !== null) { const n = parseInt(mapped.slice(1), 16); o = `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; } else o = mapped;
  THEME_CACHE.set(k, o); THEME_OUT.add(o); return o;
}
for (const prop of ['fillStyle', 'strokeStyle', 'shadowColor']) {
  const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, prop);
  Object.defineProperty(CanvasRenderingContext2D.prototype, prop, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, THEME_ACTIVE && this === g && typeof v === 'string' ? themeAny(v) : v); } });
}
function applyTheme(name, setBg) {
  S.theme = THEMES[name] ? name : null; Object.assign(T, T_BASE, S.theme ? THEMES[name].T : {});
  if (setBg) { S.bg = S.theme ? THEMES[name].bg : '#e8e6eb'; const bgc = $('bgColor'); if (bgc) bgc.value = S.bg; }
  document.querySelectorAll('#themeChips .chip').forEach(b => b.classList.toggle('on', b.textContent === (S.theme || '기본')));
}
// ---- global tone: one filter over the whole picture (baked into the canvas so recordings get it too)
const TONE0 = { hue: 0, sat: 1, bright: 1, contrast: 1, warm: 0, tint: '#2f6bff', tintAmt: 0, fade: 0 };
const TONE_PRESETS = {
  '원본': {}, '차갑게': { warm: -0.35, sat: 0.9 }, '따뜻하게': { warm: 0.4, sat: 1.05 }, '빈티지 필름': { warm: 0.3, sat: 0.7, contrast: 0.9, fade: 0.12 },
  '흑백': { sat: 0, contrast: 1.1 }, '블루 틴트': { tint: '#2f6bff', tintAmt: 0.45, sat: 0.9 }, '민트': { tint: '#3fc8a8', tintAmt: 0.4 },
  '노을 핑크': { tint: '#ff7a9a', tintAmt: 0.35, warm: 0.15 }, '밤 (어둡게)': { bright: 0.75, contrast: 1.15, warm: -0.2 }, '파스텔': { sat: 0.6, bright: 1.08, fade: 0.15 },
};
let toneBuf = null;
function toneOn(o) { return o && (o.hue || o.sat !== 1 || o.bright !== 1 || o.contrast !== 1 || o.warm || o.tintAmt > 0 || o.fade > 0); }
function applyTone() {
  const o = S.tone && { ...TONE0, ...S.tone }; if (!toneOn(o)) return;
  if (!toneBuf || toneBuf.width !== stage.width || toneBuf.height !== stage.height) { toneBuf = document.createElement('canvas'); toneBuf.width = stage.width; toneBuf.height = stage.height; }
  const b = toneBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'copy'; b.drawImage(stage, 0, 0); b.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const f = []; if (o.hue) f.push(`hue-rotate(${o.hue}deg)`); if (o.sat !== 1) f.push(`saturate(${o.sat})`); if (o.bright !== 1) f.push(`brightness(${o.bright})`); if (o.contrast !== 1) f.push(`contrast(${o.contrast})`);
  g.filter = f.join(' ') || 'none'; g.globalCompositeOperation = 'copy'; g.drawImage(toneBuf, 0, 0); g.filter = 'none';
  const W = stage.width, H = stage.height;
  if (o.warm) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, Math.abs(o.warm)); g.fillStyle = o.warm > 0 ? '#ff9a3c' : '#3c8cff'; g.fillRect(0, 0, W, H); }
  if (o.tintAmt > 0) { g.globalCompositeOperation = 'color'; g.globalAlpha = Math.min(1, o.tintAmt); g.fillStyle = o.tint; g.fillRect(0, 0, W, H); }
  if (o.fade > 0) { g.globalCompositeOperation = 'lighten'; g.globalAlpha = 1; g.fillStyle = `rgb(${Math.round(o.fade * 255)},${Math.round(o.fade * 250)},${Math.round(o.fade * 240)})`; g.fillRect(0, 0, W, H); }
  g.restore();
}
function toneUI() {
  const o = { ...TONE0, ...(S.tone || {}) };
  for (const k of ['hue', 'sat', 'bright', 'contrast', 'warm', 'tintAmt', 'fade']) { const el = $('tone_' + k); if (el) { el.value = o[k]; $('tone_' + k + 'V').textContent = k === 'hue' ? Math.round(o[k]) + '°' : (+o[k]).toFixed(2); } }
  $('tone_tint').value = o.tint;
}
function setTone(patch, reset) { S.tone = { ...(reset ? TONE0 : { ...TONE0, ...(S.tone || {}) }), ...patch }; toneUI(); save(); }
function liveInfo() {
  $('lvl').style.width = Math.round(Math.max(0, Math.min(1, (A.rmsDb + 60) / 60)) * 100) + '%';
  if (!A.running) { $('live').textContent = ''; return; }
  liveInfo.n = (liveInfo.n || 0) + 1; if (liveInfo.n % 10) return;
  $('live').textContent = `${A.fmtTime(A.t)} · ${A.bpm.toFixed(1)} BPM · ${A.key} · ${A.lufsS > -69 ? A.lufsS.toFixed(1) : '—'} LUFS · 마디 ${A.bar}.${A.beat} · 타격 ${A.hitCount} (L${A.bandCount.LOW} M${A.bandCount.MID} H${A.bandCount.HIGH})`;
}

// ---------- recording ----------
let rec = null, chunks = [];
$('btnRec').onclick = () => {
  const b = $('btnRec');
  if (rec) { rec.stop(); return; }
  const [fps, mbps] = ($('recQ').value || '60|40').split('|').map(Number); try { localStorage.setItem('reelviz.recQ', $('recQ').value); } catch (e) { }
  const vs = stage.captureStream(fps); const tracks = [...vs.getVideoTracks()];
  if (A.recDest) tracks.push(...A.recDest.stream.getAudioTracks()); else toast('소리 소스가 없어서 화면만 녹화돼요', true);
  const types = ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const mime = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: mbps * 1e6, audioBitsPerSecond: 256000 }); chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => { const blob = new Blob(chunks, { type: mime || 'video/webm' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'reel-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '') + (mime.includes('mp4') ? '.mp4' : '.webm'); a.click(); rec = null; b.classList.remove('on'); b.textContent = '● 녹화 시작'; toast('녹화 파일을 저장했어요'); };
  rec.start(500); b.classList.add('on'); b.textContent = '■ 녹화 멈추고 저장';
};

// ---------- misc UI ----------
function toast(msg, err) { const t = $('toast'); t.textContent = msg; t.style.color = err ? '#ff9a9a' : ''; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 2600); }
$('btnGrid').onclick = () => { S.grid = !S.grid; $('btnGrid').classList.toggle('on', S.grid); };
function setEdit(on) { S.showEdit = on; $('btnEdit').classList.toggle('on', on); $('btnView').classList.toggle('on', !on); $('btnView').textContent = on ? '👁 미리보기' : '✎ 편집 화면'; }
$('btnEdit').onclick = () => setEdit(!S.showEdit);
$('btnView').onclick = () => setEdit(!S.showEdit);
window.addEventListener('keydown', e => { if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return; if (e.key === 'h' || e.key === 'H' || e.key === 'ㅗ') setEdit(!S.showEdit); });
{ const box = $('themeChips'); for (const n of Object.keys(THEMES)) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = n; b.onclick = () => { applyTheme(n, true); save(); }; box.appendChild(b); } applyTheme(S.theme || '기본', false); }
{ const box = $('tonePresets'); for (const n of Object.keys(TONE_PRESETS)) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = n; b.onclick = () => setTone(TONE_PRESETS[n], true); box.appendChild(b); }
  for (const k of ['hue', 'sat', 'bright', 'contrast', 'warm', 'tintAmt', 'fade']) $('tone_' + k).oninput = e => setTone({ [k]: +e.target.value });
  $('tone_tint').oninput = e => setTone({ tint: e.target.value, tintAmt: Math.max(0.3, (S.tone && S.tone.tintAmt) || 0) }); toneUI(); }
{ const q = localStorage.getItem('reelviz.recQ'); if (q && [...$('recQ').options].some(o => o.value === q)) $('recQ').value = q; }
$('labelScale').value = S.labelScale; $('labelScaleV').textContent = S.labelScale.toFixed(1) + '×';
$('labelScale').oninput = () => { S.labelScale = +$('labelScale').value; $('labelScaleV').textContent = S.labelScale.toFixed(1) + '×'; save(); };
$('bgColor').oninput = () => { S.bg = $('bgColor').value; save(); };
const ps = $('presetSel'); { const grp = { '기본': [], '노래': [], '레퍼런스 릴스': [] }; Object.keys(PRESETS).forEach(n => (n.startsWith('노래') ? grp['노래'] : n.startsWith('릴스') ? grp['레퍼런스 릴스'] : grp['기본']).push(n)); for (const [g, list] of Object.entries(grp)) { if (!list.length) continue; const og = document.createElement('optgroup'); og.label = g; list.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n.replace(/^(노래|릴스) · /, ''); og.appendChild(o); }); ps.appendChild(og); } }
$('btnPreset').onclick = () => { if (S.sections.length && !confirm('지금 배치를 지우고 프리셋을 불러올까요?')) return; loadPreset(ps.value); };

buildPalette();
if (!restore()) loadPreset(Object.keys(PRESETS)[0]);
pushUndo(); // baseline so the first edit after a reload can be undone
$('bgColor').value = S.bg;
fit(); requestAnimationFrame(frame);
