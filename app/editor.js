// ===== Editor / app shell =====
const BW = 720, BH = 1280, OUT = 1.5; // base coords, output scale -> 1080x1920
const $ = id => document.getElementById(id);
const stage = $('stage'), g = stage.getContext('2d'), ui = $('ui'), u = ui.getContext('2d');
const S = { sections: [], bg: '#e8e6eb', sel: null, arm: null, grid: true, showEdit: true, snap: 4, nextId: 1 };
const state = new Map(); // runtime state per section id

function mkSection(type, x, y, w, h, props = {}) { return { id: S.nextId++, type, x, y, w, h, props: { ...JSON.parse(JSON.stringify(SECTIONS[type].defaults)), ...props } }; }
function loadPreset(name) { const p = PRESETS[name]; const miss = p.sections.filter(q => !SECTIONS[q[0]]).map(q => q[0]); S.sections = p.sections.filter(q => SECTIONS[q[0]]).map(([t, x, y, w, h, pr]) => mkSection(t, x, y, w, h, pr)); if (miss.length) toast('아직 없는 섹션은 빠졌어요: ' + miss.join(', '), true); S.bg = p.bg; $('bgColor').value = S.bg; S.sel = null; state.clear(); renderProps(); save(); }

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
  for (const s of S.sections) {
    const def = SECTIONS[s.type]; if (!def) continue;
    let st = state.get(s.id); if (!st) { st = {}; state.set(s.id, st); }
    g.save();
    try { def.draw(g, s, st, T); } catch (e) { g.restore(); g.save(); g.strokeStyle = 'red'; g.strokeRect(s.x, s.y, s.w, s.h); g.fillStyle = 'red'; g.font = '10px monospace'; g.fillText(String(e.message).slice(0, 60), s.x + 4, s.y + 14); if (!st.errLogged) { console.error(s.type, e); st.errLogged = true; } }
    g.restore();
  }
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
    if (sel && !S.multi.length) for (const [hx, hy] of handles(s)) { u.fillStyle = '#fff'; u.strokeStyle = '#ff3b6b'; const hs = 7 / view.s; u.fillRect(hx - hs / 2, hy - hs / 2, hs, hs); u.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs); }
  }
  if (drag && drag.mode === 'band') { const r = normRect(drag); u.strokeStyle = '#ff3b6b'; u.setLineDash([6 / view.s, 4 / view.s]); u.lineWidth = 1.5 / k; u.strokeRect(r.x, r.y, r.w, r.h); u.setLineDash([]); u.fillStyle = 'rgba(255,59,107,.07)'; u.fillRect(r.x, r.y, r.w, r.h); }
  if (drag && drag.mode === 'create') { const r = normRect(drag); u.strokeStyle = '#18c07a'; u.lineWidth = 2 / k; u.strokeRect(r.x, r.y, r.w, r.h); u.fillStyle = 'rgba(24,192,122,.08)'; u.fillRect(r.x, r.y, r.w, r.h); u.fillStyle = '#18c07a'; u.font = `${11 / view.s}px sans-serif`; u.fillText(`${Math.round(r.w)}×${Math.round(r.h)}`, r.x + 4, r.y + r.h - 4); }
  if (S.arm) { u.fillStyle = 'rgba(24,192,122,.9)'; u.font = `${12 / view.s}px sans-serif`; u.fillText('드래그해서 「' + SECTIONS[S.arm].label.split(' (')[0] + '」 칸 그리기 (Esc 취소)', 10, BH - 12); }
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
  drag = { mode: 'move', group: selected().map(s => [s, s.x, s.y]), mx, my };
});
window.addEventListener('mousemove', e => {
  if (!drag) { if (S.sel) { const [mx, my] = toBase(e); const hs = 8 / view.s; const hi = handles(S.sel).findIndex(([hx, hy]) => Math.abs(hx - mx) < hs && Math.abs(hy - my) < hs); ui.style.cursor = hi >= 0 ? ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'][hi] : (S.arm ? 'crosshair' : 'default'); } return; }
  const [mx, my] = toBase(e);
  if (drag.mode === 'create') { drag.x1 = snap(mx); drag.y1 = snap(my); }
  if (drag.mode === 'move') { const dx = snap(mx - drag.mx), dy = snap(my - drag.my); for (const [s, ox, oy] of drag.group) { s.x = ox + dx; s.y = oy + dy; } }
  if (drag.mode === 'band') { drag.x1 = mx; drag.y1 = my; const r = normRect(drag); setSel([...drag.add, ...S.sections.filter(s => inRect(s, r) && !drag.add.includes(s))]); }
  if (drag.mode === 'resize') { const s = drag.s, o = drag.orig, dx = mx - drag.mx, dy = my - drag.my, hi = drag.hi; let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h; if ([0, 6, 7].includes(hi)) x0 = snap(o.x + dx); if ([2, 3, 4].includes(hi)) x1 = snap(o.x + o.w + dx); if ([0, 1, 2].includes(hi)) y0 = snap(o.y + dy); if ([4, 5, 6].includes(hi)) y1 = snap(o.y + o.h + dy); s.x = Math.min(x0, x1 - 16); s.y = Math.min(y0, y1 - 16); s.w = Math.max(16, x1 - x0); s.h = Math.max(16, y1 - y0); state.delete(s.id); }
});
window.addEventListener('mouseup', () => {
  if (!drag) return;
  if (drag.mode === 'create') { const r = normRect(drag); if (r.w >= 16 && r.h >= 16) { const s = mkSection(S.arm, r.x, r.y, r.w, r.h); S.sections.push(s); S.sel = s; } if (!window.event || !window.event.shiftKey) armType(null); renderProps(); }
  if (drag.mode === 'band') renderProps();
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
  if ('srcs' in s.props) { s.props.srcs = s.props.srcs || []; for (const f of files) s.props.srcs.push(await readImage(f)); state.delete(s.id); toast(`이미지 ${s.props.srcs.length}장 (순서대로 넘어가요)`); }
  else { s.props.src = await readImage(files[0]); toast(files.length > 1 ? '이 칸은 1장만 돼요 — 여러 장은 「사진 슬라이드」 칸에 놓으세요' : '이미지를 넣었어요'); }
  setSel([s]); renderProps(); save();
});
async function readImage(file) { // downscale big images so layouts stay saveable
  const url = URL.createObjectURL(file); const im = new Image(); im.src = url; await im.decode(); const max = 1400; const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
}

// ---------- palette & properties ----------
function armType(t) { S.arm = t; document.querySelectorAll('#palette button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); ui.style.cursor = t ? 'crosshair' : 'default'; }
function buildPalette() {
  const pal = $('palette'); pal.innerHTML = ''; const groups = {};
  for (const [t, d] of Object.entries(SECTIONS)) (groups[d.group] = groups[d.group] || []).push([t, d]);
  for (const [gname, items] of Object.entries(groups)) { const h = document.createElement('div'); h.className = 'group'; h.textContent = gname; pal.appendChild(h); for (const [t, d] of items) { const b = document.createElement('button'); b.textContent = d.label; b.dataset.t = t; b.onclick = () => armType(S.arm === t ? null : t); pal.appendChild(b); } }
}
function renderProps() {
  const box = $('props'); const s = S.sel;
  if (!s) { box.className = 'hint'; box.innerHTML = '칸을 선택하면 설정이 나와요.'; return; }
  box.className = ''; box.innerHTML = '';
  if (S.multi.length) {
    const sel = selected(); box.innerHTML = `<div class="hint"><b>${sel.length}개 칸 선택됨</b><br>드래그로 같이 이동 · 방향키로 미세 이동 · Ctrl+D 복제 · Delete 삭제 · Ctrl+Z 되돌리기</div>`;
    const del = document.createElement('button'); del.className = 'danger'; del.textContent = `선택한 ${sel.length}개 삭제`; del.onclick = () => { S.sections = S.sections.filter(s => !sel.includes(s)); setSel([]); renderProps(); save(); toast(`칸 ${sel.length}개 삭제 (Ctrl+Z로 되돌리기)`); };
    const all = document.createElement('button'); all.textContent = '전체 선택'; all.onclick = () => { setSel([...S.sections]); renderProps(); };
    const none = document.createElement('button'); none.textContent = '선택 해제'; none.onclick = () => { setSel([]); renderProps(); };
    const row = document.createElement('div'); row.className = 'row'; row.append(del, all, none); box.appendChild(row); return;
  }
  const head = document.createElement('div'); head.className = 'row';
  const typeSel = document.createElement('select'); for (const [t, d] of Object.entries(SECTIONS)) { const o = document.createElement('option'); o.value = t; o.textContent = d.label; typeSel.appendChild(o); } typeSel.value = s.type;
  typeSel.onchange = () => { s.type = typeSel.value; s.props = { ...JSON.parse(JSON.stringify(SECTIONS[s.type].defaults)), ...(s.props.src ? { src: s.props.src } : {}) }; state.delete(s.id); renderProps(); save(); };
  head.appendChild(typeSel); box.appendChild(head);
  const geo = document.createElement('div'); geo.className = 'row';
  ['x', 'y', 'w', 'h'].forEach(k => { const i = document.createElement('input'); i.type = 'number'; i.title = k; i.dataset.geo = k; i.value = Math.round(s[k]); i.oninput = () => { s[k] = +i.value; state.delete(s.id); save(); }; geo.appendChild(i); });
  box.appendChild(geo);
  const order = document.createElement('div'); order.className = 'row';
  [['맨 앞', () => { S.sections = S.sections.filter(q => q !== s).concat([s]); }], ['맨 뒤', () => { S.sections = [s].concat(S.sections.filter(q => q !== s)); }], ['초기화', () => state.delete(s.id)], ['삭제', () => { S.sections = S.sections.filter(q => q !== s); S.sel = null; }]].forEach(([l, f]) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { f(); renderProps(); save(); }; order.appendChild(b); });
  box.appendChild(order);
  for (const [key, val] of Object.entries(s.props)) {
    const kind = PROP_UI[key]; if (!kind) continue;
    const row = document.createElement('div'); row.className = 'prop'; const lab = document.createElement('label'); lab.textContent = (typeof PROP_LABEL !== 'undefined' && PROP_LABEL[key]) || key; lab.title = key; row.appendChild(lab);
    let inp;
    if (kind === 'text') { inp = document.createElement('input'); inp.type = 'text'; inp.value = val; inp.oninput = () => { s.props[key] = inp.value; save(); }; }
    else if (kind === 'textarea') { inp = document.createElement('textarea'); inp.value = val; inp.oninput = () => { s.props[key] = inp.value; save(); }; }
    else if (kind === 'bool') { inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!val; inp.style.justifySelf = 'start'; inp.onchange = () => { s.props[key] = inp.checked; save(); }; }
    else if (kind === 'color') { inp = document.createElement('input'); inp.type = 'color'; inp.value = val || '#000000'; inp.oninput = () => { s.props[key] = inp.value; save(); }; }
    else if (kind === 'images') { // several images, shown in order; drag thumbnails to reorder
      inp = document.createElement('div'); inp.className = 'imglist'; const arr = s.props[key] = Array.isArray(val) ? val : [];
      arr.forEach((src, i) => { const c = document.createElement('div'); c.className = 'thumb'; c.draggable = true; const im = document.createElement('img'); im.src = src; const n = document.createElement('span'); n.textContent = i + 1; const x = document.createElement('button'); x.textContent = '✕'; x.title = '빼기'; x.onclick = () => { arr.splice(i, 1); state.delete(s.id); renderProps(); save(); };
        c.ondragstart = ev => ev.dataTransfer.setData('text/idx', i); c.ondragover = ev => ev.preventDefault(); c.ondrop = ev => { ev.preventDefault(); ev.stopPropagation(); const from = +ev.dataTransfer.getData('text/idx'); if (isNaN(from)) return; const [m] = arr.splice(from, 1); arr.splice(i, 0, m); state.delete(s.id); renderProps(); save(); };
        c.append(im, n, x); inp.appendChild(c); });
      const add = document.createElement('button'); add.className = 'addimg'; add.textContent = '+ 이미지 추가 (여러 장 선택 가능)'; add.onclick = () => { const fi = $('imgIn'); fi.multiple = true; fi.onchange = async () => { for (const f of fi.files) arr.push(await readImage(f)); fi.value = ''; fi.multiple = false; state.delete(s.id); renderProps(); save(); toast(`이미지 ${arr.length}장`); }; fi.click(); };
      const clr = document.createElement('button'); clr.textContent = '전부 빼기'; clr.onclick = () => { arr.length = 0; state.delete(s.id); renderProps(); save(); };
      inp.append(add); if (arr.length) inp.append(clr);
    }
    else if (kind === 'image') { inp = document.createElement('div'); inp.className = 'imgbox'; const im = document.createElement('img'); if (val) im.src = val; const b = document.createElement('button'); b.textContent = val ? '이미지 바꾸기' : '이미지 넣기'; b.onclick = () => { const fi = $('imgIn'); fi.onchange = async () => { if (!fi.files[0]) return; s.props[key] = await readImage(fi.files[0]); fi.value = ''; renderProps(); save(); }; fi.click(); }; const x = document.createElement('button'); x.textContent = '✕'; x.onclick = () => { s.props[key] = ''; renderProps(); save(); }; inp.append(im, b, x); }
    else if (Array.isArray(kind) && typeof kind[0] === 'string') { inp = document.createElement('select'); kind.forEach(o => { const op = document.createElement('option'); op.value = o; op.textContent = o; inp.appendChild(op); }); inp.value = val; inp.onchange = () => { s.props[key] = inp.value; save(); }; }
    else if (Array.isArray(kind)) { inp = document.createElement('input'); inp.type = 'number'; inp.min = kind[0]; inp.max = kind[1]; inp.step = kind[2]; inp.value = val; inp.oninput = () => { s.props[key] = +inp.value; state.delete(s.id); save(); }; }
    row.appendChild(inp); box.appendChild(row);
  }
}
function renderPropsValues() { document.querySelectorAll('#props [data-geo]').forEach(i => { if (S.sel) i.value = Math.round(S.sel[i.dataset.geo]); }); }

// ---------- persistence ----------
let saveT = 0;
// undo: cheap snapshots (image strings are shared, not copied)
const undoStack = []; let lastSnap = null;
const snap0 = () => ({ bg: S.bg, sections: S.sections.map(s => ({ ...s, props: { ...s.props, ...(Array.isArray(s.props.srcs) ? { srcs: [...s.props.srcs] } : {}) } })) });
const snapKey = sn => JSON.stringify(sn.sections.map(s => [s.id, s.type, s.x, s.y, s.w, s.h, Object.entries(s.props).map(([k, v]) => Array.isArray(v) ? v.length + ':' + v.map(x => String(x).length).join(',') : typeof v === 'string' && v.length > 200 ? v.length : v)]));
function pushUndo() { const sn = snap0(), k = snapKey(sn); if (lastSnap && lastSnap.k === k) return; if (lastSnap) { undoStack.push(lastSnap.sn); if (undoStack.length > 40) undoStack.shift(); } lastSnap = { sn, k }; }
function undo() { const sn = undoStack.pop(); if (!sn) { toast('되돌릴 게 없어요'); return; } S.bg = sn.bg; S.sections = sn.sections; lastSnap = { sn: snap0(), k: snapKey(snap0()) }; state.clear(); setSel([]); renderProps(); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('reelviz.layout', JSON.stringify({ bg: S.bg, sections: S.sections })); } catch (e) { } }, 300); toast('되돌렸어요'); }
function save() { pushUndo(); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('reelviz.layout', JSON.stringify({ bg: S.bg, sections: S.sections })); } catch (e) { toast('자동 저장 용량 초과 — 「레이아웃 저장」으로 파일로 저장하세요', true); } }, 300); }
function restore() { try { const d = JSON.parse(localStorage.getItem('reelviz.layout')); if (d && d.sections) { S.bg = d.bg; S.sections = d.sections.filter(s => SECTIONS[s.type]).map(s => ({ ...s, props: { ...SECTIONS[s.type].defaults, ...s.props } })); S.nextId = Math.max(0, ...S.sections.map(s => s.id)) + 1; return true; } } catch (e) { } return false; }
$('btnSave').onclick = () => { const blob = new Blob([JSON.stringify({ bg: S.bg, sections: S.sections }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'layout.json'; a.click(); };
$('btnLoad').onclick = () => $('jsonIn').click();
$('jsonIn').onchange = async () => { const f = $('jsonIn').files[0]; if (!f) return; const d = JSON.parse(await f.text()); S.bg = d.bg || S.bg; S.sections = d.sections.filter(s => SECTIONS[s.type]); S.nextId = Math.max(0, ...S.sections.map(s => s.id)) + 1; state.clear(); S.sel = null; $('bgColor').value = S.bg; renderProps(); save(); $('jsonIn').value = ''; };

// ---------- audio buttons ----------
function status(msg, err) { const el = $('status'); el.textContent = msg; el.className = err ? 'err' : ''; }
function resetStates() { state.clear(); }
$('btnCapture').onclick = async () => { try { await A.startCapture(); resetStates(); status('소리 잡는 중 — 공유한 탭/화면에서 음악을 트세요.'); } catch (e) { status(e.message || String(e), true); } };
$('btnMic').onclick = async () => { try { await A.startMic(); resetStates(); status('마이크 입력 중'); } catch (e) { status(e.message || String(e), true); } };
$('btnFile').onclick = () => $('fileIn').click();
$('fileIn').onchange = async () => { const f = $('fileIn').files[0]; if (!f) return; try { await A.startFile(f); resetStates(); status('재생 중: ' + f.name); } catch (e) { status(e.message || String(e), true); } $('fileIn').value = ''; };
$('btnDemo').onclick = () => { A.startDemo(); resetStates(); status('데모음 재생 중 (107 BPM)'); };
$('btnStop').onclick = () => { A.stop(); status('멈춤'); };
A.listeners.push(ev => { if (ev === 'ended') status('소스가 끝났어요.'); });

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
  const vs = stage.captureStream(30); const tracks = [...vs.getVideoTracks()];
  if (A.recDest) tracks.push(...A.recDest.stream.getAudioTracks()); else toast('소리 소스가 없어서 화면만 녹화돼요', true);
  const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const mime = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 16e6 }); chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => { const blob = new Blob(chunks, { type: mime || 'video/webm' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'reel-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '') + (mime.includes('mp4') ? '.mp4' : '.webm'); a.click(); rec = null; b.classList.remove('on'); b.textContent = '● 녹화 시작'; toast('녹화 파일을 저장했어요'); };
  rec.start(500); b.classList.add('on'); b.textContent = '■ 녹화 멈추고 저장';
};

// ---------- misc UI ----------
function toast(msg, err) { const t = $('toast'); t.textContent = msg; t.style.color = err ? '#ff9a9a' : ''; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 2600); }
$('btnGrid').onclick = () => { S.grid = !S.grid; $('btnGrid').classList.toggle('on', S.grid); };
$('btnEdit').onclick = () => { S.showEdit = !S.showEdit; $('btnEdit').classList.toggle('on', S.showEdit); };
$('bgColor').oninput = () => { S.bg = $('bgColor').value; save(); };
const ps = $('presetSel'); Object.keys(PRESETS).forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; ps.appendChild(o); });
$('btnPreset').onclick = () => { if (S.sections.length && !confirm('지금 배치를 지우고 프리셋을 불러올까요?')) return; loadPreset(ps.value); };

buildPalette();
if (!restore()) loadPreset(Object.keys(PRESETS)[0]);
$('bgColor').value = S.bg;
fit(); requestAnimationFrame(frame);
