// ===== Section batch 2 — panels found in the full reel analysis (analysis/reels/*.md) =====
const dbN = (db, lo = -72, hi = 0) => clamp((db - lo) / (hi - lo), 0, 1);
const bandDb = v => 20 * Math.log10((v || 0) + 1e-6);
const BAND6 = [['SUB', 'sub'], ['BASS', 'low'], ['BODY', 'lowmid'], ['PRESENCE', 'mid'], ['HIGH', 'high'], ['AIR', 'air']];
// adaptive dB→0..1: tracks the loudest recent level so quiet captures still fill the panel
function adaptN(st, dbs, range = 45) { const mx = Math.max(...dbs); st.ref = Math.max((st.ref ?? mx) - 0.08, mx); return dbs.map(d => clamp((d - (st.ref - range)) / range, 0, 1)); }
const logFreq = (k, f0 = 50, f1 = 10000) => f0 * Math.pow(f1 / f0, k);
function figTitle(g, s, title, sub) { const { x, y } = s; if (title) monoText(g, title, x + 12, y + 17, 6.8, T.ink, 600); if (sub) monoText(g, sub, x + 12, y + 26, 5.6, T.inkSoft); }
function dbl(g, x0, x1, yy) { g.strokeStyle = '#9d9da8'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.moveTo(x0, yy + 2.5); g.lineTo(x1, yy + 2.5); g.stroke(); }

// ---------------------------------------------------------------- FIG. WAVEFORM / CONTOUR
// Df8UwjnzxRq S7, DgtHgczzxmo, DgAPDotzqnp "03 VISUAL": mirrored peak envelope scrolling over ~4 bars,
// newest beat hatched blue, "LOUDEST HIT v T+x.xS" annotation that moves when beaten, RMS / AMP readout.
SECTIONS.waveContour = {
  label: 'FIG. WAVEFORM / CONTOUR (파형 외곽선·최대 타격)', group: '스펙트럼',
  defaults: { title: 'FIG. WAVEFORM / CONTOUR', subtitle: '', bars: 4, hatch: '#4aa0d8', readout: 'RMS' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1);
    figTitle(g, s, p.title, p.subtitle);
    st.env = st.env || []; st.best = st.best || { v: 0, t: 0 };
    if (A.running && A.wave) { let pk = 0; for (let i = 0; i < A.wave.length; i += 4) pk = Math.max(pk, Math.abs(A.wave[i])); st.env.push([A.t, pk]); if (pk > st.best.v) st.best = { v: pk, t: A.t }; }
    if (st.env.length && st.env[st.env.length - 1][0] < A.t - 1) { st.env = []; st.best = { v: 0, t: 0 }; }
    const win = p.bars * 4 * 60 / (A.bpm || 120); while (st.env.length && st.env[0][0] < A.t - win) st.env.shift();
    const top = y + (p.subtitle ? 34 : 28), bot = y + h - 16, cy = (top + bot) / 2, amp = (bot - top) / 2 * 0.95, L = x + 12, R = x + w - 12;
    const X = t => R - (A.t - t) / win * (R - L);
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(L, cy); g.lineTo(R, cy); g.stroke();
    // bar ticks
    const per = 4 * 60 / (A.bpm || 120); for (let b = Math.ceil((A.t - win - A.beatPhase0) / per); ; b++) { const tb = A.beatPhase0 + b * per; if (tb > A.t) break; const xx = X(tb); g.fillStyle = '#c8c8d0'; g.fillRect(xx, bot + 2, 0.6, 4); monoText(g, String(b + 1), xx + 2, bot + 9, 5.2, T.inkSoft); }
    // hatched latest beat
    const beatLen = 60 / (A.bpm || 120); g.strokeStyle = p.hatch; g.lineWidth = 0.8;
    for (const [t, v] of st.env) if (t > A.t - beatLen) { const xx = X(t); g.beginPath(); g.moveTo(xx, cy - v * amp); g.lineTo(xx, cy + v * amp); g.stroke(); }
    g.strokeStyle = '#5a5a66'; g.lineWidth = 1;
    for (const sgn of [-1, 1]) { g.beginPath(); st.env.forEach(([t, v], i) => { const xx = X(t), yy = cy + sgn * v * amp; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }); g.stroke(); }
    if (st.best.v > 0 && st.best.t > A.t - win) { const bx = X(st.best.t), by = cy - st.best.v * amp; g.strokeStyle = T.ink; g.lineWidth = 0.6; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 10, top + 2); g.lineTo(bx + 16, top + 2); g.stroke(); monoText(g, `LOUDEST HIT ${st.best.v.toFixed(2)} T+${st.best.t.toFixed(1)}S`, Math.min(bx + 18, R - 90), top + 4, 5.6, T.ink, 600); }
    const db = A.running ? A.rmsDb : -100; monoText(g, p.readout === 'AMP' ? `AMP ${Math.max(-100, db).toFixed(1)} DB` : `RMS ${Math.max(-100, db).toFixed(1)} DB`, R, y + 17, 6, T.inkSoft, 500, 'right');
    g.restore();
  }
};

// ---------------------------------------------------------------- FIG. STEREO / DOT SCOPE
// Df8UwjnzxRq S2, DgkR374TLsX, Dgcn_R7zZAZ: M/S rotated dot cloud with afterimage, ring of radial ticks, L / R markers,
// CORRELATION / WIDTH / BALANCE readouts.
SECTIONS.stereoScope = {
  label: 'FIG. STEREO / DOT SCOPE (스테레오 점 구름)', group: '스펙트럼',
  defaults: { title: 'FIG. STEREO / DOT SCOPE', dot: '#8db7d1', trail: 0.82 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    const cx = x + w / 2, cy = y + 30 + (h - 80) / 2, R0 = Math.min(w - 24, h - 80) / 2;
    g.strokeStyle = '#9d9da8'; g.lineWidth = 0.6;
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, near = Math.abs(Math.sin(a)) > 0.7; const l = near ? 4 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.lineTo(cx + Math.cos(a) * (R0 - l), cy + Math.sin(a) * (R0 - l)); g.stroke(); }
    monoText(g, 'L', cx - R0 * 0.72, cy - R0 * 0.72, 6, T.inkSoft); monoText(g, 'R', cx + R0 * 0.68, cy - R0 * 0.72, 6, T.inkSoft);
    // dot cloud with afterimage (offscreen)
    const c = off('ss' + s.id, Math.round(w), Math.round(h)); const cg = c.getContext('2d');
    cg.globalCompositeOperation = 'destination-out'; cg.fillStyle = `rgba(0,0,0,${1 - p.trail})`; cg.fillRect(0, 0, w, h); cg.globalCompositeOperation = 'source-over';
    let sLL = 0, sRR = 0, sLR = 0;
    if (A.running && A.waveL) {
      cg.fillStyle = p.dot; const k = R0 * 0.9;
      for (let i = 0; i < A.waveL.length; i += 2) { const l = A.waveL[i], r = A.waveR[i]; sLL += l * l; sRR += r * r; sLR += l * r; const m = (l + r) * 0.7071, sd = (l - r) * 0.7071; const gain = 1 / Math.max(0.05, Math.sqrt((A.rms || 0.1) * 2)); cg.globalAlpha = 0.4; cg.fillRect(w / 2 + clamp(sd * k * gain, -k, k), (cy - y) - clamp(m * k * gain, -k, k), 1.5, 1.5); }
      cg.globalAlpha = 1;
    }
    g.drawImage(c, x, y);
    const corr = sLL && sRR ? sLR / Math.sqrt(sLL * sRR) : 0, width = sLL + sRR ? 1 - Math.abs(corr) : 0, bal = sLL + sRR ? (Math.sqrt(sRR) - Math.sqrt(sLL)) / (Math.sqrt(sRR) + Math.sqrt(sLL)) : 0;
    st.c = lerp(st.c || 0, corr, 0.2); st.wd = lerp(st.wd || 0, width, 0.2); st.b = lerp(st.b || 0, bal, 0.2);
    const ry = y + h - 34; dbl(g, x + 10, x + w - 10, ry);
    [['CORRELATION', (st.c >= 0 ? '+' : '') + st.c.toFixed(2)], ['WIDTH', (st.wd * 100).toFixed(0) + '%'], ['BALANCE', (st.b >= 0 ? 'R ' : 'L ') + Math.abs(st.b * 100).toFixed(0)]].forEach(([k, v], i) => { monoText(g, k, x + 12, ry + 13 + i * 8, 5.6, T.inkSoft); monoText(g, v, x + w - 12, ry + 13 + i * 8, 5.8, T.ink, 600, 'right'); });
    g.restore();
  }
};

// ---------------------------------------------------------------- FIG. HISTORY / HALFTONE strip (+ BANDS vertical variant)
// Dgunw32z6-T (circles + diamonds, "PEAK 0.711"), DgtHgczzxmo (vertical HISTORY / BANDS, axis HIGH LOW HIGH).
SECTIONS.history = {
  label: 'FIG. HISTORY / HALFTONE (흐르는 망점 기록)', group: '스펙트럼',
  defaults: { title: 'FIG. HISTORY', direction: '가로', rows: 14, cell: 7, color: '#405090', speed: 1 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    const vert = p.direction === '세로'; st.cols = st.cols || []; st.acc = (st.acc || 0) + (A.running ? p.speed : 0);
    if (st.acc >= 1 && A.running) { st.acc = 0; const raw = []; for (let i = 0; i < p.rows; i++) { const k = vert ? Math.abs(i / (p.rows - 1) * 2 - 1) : i / (p.rows - 1); raw.push(specDbAt(logFreq(1 - k, 40, 12000))); } const col = adaptN(st, raw, 40); st.cols.push(col); st.peak = Math.max(...col); }
    const top = y + 26, L = x + 10, cw = p.cell; const n = Math.floor(((vert ? h - 36 : w - 20)) / cw); while (st.cols.length > n) st.cols.shift();
    const span = vert ? (w - 20) : (h - 36); const rh = span / p.rows;
    g.fillStyle = p.color;
    st.cols.forEach((col, ci) => {
      const age = st.cols.length - 1 - ci;
      col.forEach((v, ri) => {
        if (v < 0.08) return; const r = Math.min(cw, rh) * 0.5 * v; let cx, cy;
        if (vert) { cx = L + (ri + 0.5) * rh; cy = top + age * cw + cw / 2; } else { cx = x + w - 10 - age * cw - cw / 2; cy = top + (ri + 0.5) * rh; }
        g.globalAlpha = 0.35 + 0.65 * v;
        if (v > 0.7) { g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.fill(); } else { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
      });
    });
    g.globalAlpha = 1;
    if (vert) ['HIGH', 'LOW', 'HIGH'].forEach((t, i) => monoText(g, t, L + i * (w - 20) / 2, y + h - 4, 5, T.inkSoft, 400, i === 0 ? 'left' : i === 1 ? 'center' : 'right'));
    monoText(g, `PEAK ${(st.peak || 0).toFixed(3)}`, x + w - 12, y + 17, 6, T.ink, 600, 'right');
    g.restore();
  }
};

// ---------------------------------------------------------------- FIG. HISTORY / RIDGES (Joy-Division ridge lines)
// Df9Ttzwxymr S7, DgVAXtyT88P, DgZwW7GTNtB: ~16 mirrored spectrum lines, newest at the bottom in pink, PEAK label.
SECTIONS.ridges = {
  label: 'FIG. HISTORY / RIDGES (산맥 스펙트럼)', group: '스펙트럼',
  defaults: { title: 'FIG. HISTORY / RIDGES', lines: 16, newest: '#e07a90', every: 2 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    st.hist = st.hist || []; st.f = (st.f || 0) + 1;
    if (A.running && st.f % p.every === 0) { const raw = []; for (let i = 0; i < 24; i++) raw.push(specDbAt(logFreq(i / 23, 40, 12000))); const half = adaptN(st, raw, 50); st.hist.unshift([...half.slice().reverse(), ...half]); if (st.hist.length > p.lines) st.hist.pop(); }
    const L = x + 12, R = x + w - 12, base = y + h - 14, gap = (h - 44) / p.lines, amp = Math.min(gap * 5, h * 0.4);
    for (let i = st.hist.length - 1; i >= 0; i--) {
      const row = st.hist[i], yy = base - i * gap; g.beginPath(); row.forEach((v, k) => { const xx = L + k / (row.length - 1) * (R - L); const env = Math.sin(k / (row.length - 1) * Math.PI); k ? g.lineTo(xx, yy - v * amp * env) : g.moveTo(xx, yy - v * amp * env); });
      g.lineTo(R, yy + 1); g.lineTo(L, yy + 1); g.closePath(); g.fillStyle = T.panel; g.fill();
      g.strokeStyle = i === 0 ? p.newest : `rgba(80,80,90,${Math.max(0.15, 0.6 - i * 0.03)})`; g.lineWidth = i === 0 ? 1.2 : 0.8; g.stroke();
    }
    ['HIGH', 'LOW', 'HIGH'].forEach((t, i) => monoText(g, t, L + i * (R - L) / 2, y + h - 3, 5, T.inkSoft, 400, i === 0 ? 'left' : i === 1 ? 'center' : 'right'));
    const pk = st.hist[0] ? Math.max(...st.hist[0]) : 0; monoText(g, `PK ${pk.toFixed(2)}  T=${A.t.toFixed(2)}`, x + w - 12, y + 17, 5.8, T.ink, 600, 'right');
    g.restore();
  }
};

// ---------------------------------------------------------------- six-band envelope history
// DgkR374TLsX: SUB/BASS/BODY/PRESENCE/HIGH/AIR stacked lanes, -6.4s → now.
SECTIONS.bandEnv = {
  label: '6대역 엔벌로프 기록 (SUB~AIR, -6.4초)', group: '스펙트럼',
  defaults: { title: 'FIG. BANDS / ENVELOPE', seconds: 6.4, color: '#3f57c8', fillOn: true },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    st.h = st.h || []; if (A.running) st.h.push([A.t, BAND6.map(([, k]) => dbN(bandDb(A.bands[k]), -70, -10))]);
    while (st.h.length && st.h[0][0] < A.t - p.seconds) st.h.shift();
    const L = x + 52, R = x + w - 10, top = y + 26, lane = (h - 44) / 6, X = t => R - (A.t - t) / p.seconds * (R - L);
    BAND6.forEach(([name], bi) => {
      const by = top + (bi + 1) * lane; monoText(g, name, x + 12, by - lane * 0.35, 5.6, T.ink, 600);
      g.strokeStyle = '#d0d2dc'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(L, by); g.lineTo(R, by); g.stroke();
      g.beginPath(); st.h.forEach(([t, v], i) => { const xx = X(t), yy = by - v[bi] * lane * 0.9; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); });
      if (p.fillOn && st.h.length) { g.lineTo(X(st.h[st.h.length - 1][0]), by); g.lineTo(X(st.h[0][0]), by); g.globalAlpha = 0.18; g.fillStyle = p.color; g.fill(); g.globalAlpha = 1; }
      g.strokeStyle = p.color; g.lineWidth = 0.9; g.stroke();
      const cur = st.h.length ? st.h[st.h.length - 1][1][bi] : 0; monoText(g, (cur * 60 - 70).toFixed(0), x + 12, by - 2, 5, T.inkSoft);
    });
    [-6.4, -3.2, 0].forEach(t => monoText(g, t === 0 ? 'NOW' : t.toFixed(1) + 's', X(A.t + t * p.seconds / 6.4), y + h - 6, 5, T.inkSoft, 400, 'center'));
    g.restore();
  }
};

// ---------------------------------------------------------------- dB spectrum line graph
// DgkR374TLsX (50 Hz–10k, 0 to -72), Df8UwjnzxRq "07 PIANO", DgVAXtyT88P (ghost line), DgR1Q8Tz9Oi (stacked afterimages).
SECTIONS.specLine = {
  label: 'dB 스펙트럼 라인 (50Hz~10k, 잔상)', group: '스펙트럼',
  defaults: { title: 'FIG. SPECTRUM / dB', subtitle: '', color: '#2a2a33', ghost: '잔상 겹침', grad: true, f0: 50, f1: 10000 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title, p.subtitle);
    const L = x + 30, R = x + w - 10, top = y + (p.subtitle ? 36 : 28), bot = y + h - 16, N = Math.max(48, Math.floor((R - L) / 2));
    for (const db of [0, -24, -48, -72]) { const yy = top + (-db / 72) * (bot - top); g.fillStyle = '#d6d8e2'; g.fillRect(L, yy, R - L, 0.5); monoText(g, String(db), L - 4, yy + 2, 5, T.inkSoft, 400, 'right'); }
    for (const f of [100, 1000, 10000]) { if (f < p.f0 || f > p.f1) continue; const xx = L + Math.log(f / p.f0) / Math.log(p.f1 / p.f0) * (R - L); g.fillStyle = '#d6d8e2'; g.fillRect(xx, top, 0.5, bot - top); monoText(g, f >= 1000 ? f / 1000 + 'k' : String(f), xx, bot + 8, 5, T.inkSoft, 400, 'center'); }
    const raw = []; for (let i = 0; i < N; i++) raw.push(A.running ? specDbAt(logFreq(i / (N - 1), p.f0, p.f1)) : -200); const mx = Math.max(...raw); st.ref = Math.max((st.ref ?? mx) - 0.05, mx);
    const pts = []; for (let i = 0; i < N; i++) { const db = A.running ? clamp(raw[i] - st.ref + 3, -72, 0) : -72; pts.push([L + i / (N - 1) * (R - L), top + (-db / 72) * (bot - top)]); }
    st.ghosts = st.ghosts || []; st.peak = st.peak || [];
    if (A.running) { if (p.ghost === '잔상 겹침' && (A.newHits.length || !st.ghosts.length)) { st.ghosts.unshift(pts.map(q => q[1])); if (st.ghosts.length > 6) st.ghosts.pop(); } pts.forEach((q, i) => { st.peak[i] = Math.min(st.peak[i] ?? 1e9, q[1]) + 0.25; }); }
    if (p.ghost === '잔상 겹침') st.ghosts.forEach((gy, gi) => { g.strokeStyle = `rgba(63,87,200,${0.32 - gi * 0.045})`; g.lineWidth = 0.7; g.beginPath(); gy.forEach((yy, i) => i ? g.lineTo(pts[i][0], yy) : g.moveTo(pts[i][0], yy)); g.stroke(); });
    if (p.ghost === '피크 유지') { g.strokeStyle = 'rgba(63,87,200,.45)'; g.setLineDash([2, 2]); g.lineWidth = 0.7; g.beginPath(); st.peak.forEach((yy, i) => i ? g.lineTo(pts[i][0], Math.min(bot, yy)) : g.moveTo(pts[i][0], Math.min(bot, yy))); g.stroke(); g.setLineDash([]); }
    if (p.grad) { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.lineTo(R, bot); g.lineTo(L, bot); g.closePath(); const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, 'rgba(210,58,58,.35)'); gr.addColorStop(0.4, 'rgba(63,87,200,.25)'); gr.addColorStop(1, 'rgba(63,87,200,0)'); g.fillStyle = gr; g.fill(); }
    g.strokeStyle = p.color; g.lineWidth = 1; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
    g.restore();
  }
};

// ---------------------------------------------------------------- step sequencer strip "GRID 32 x 15"
// Dgunw32z6-T (STEP nn / 16, BASS <note>, fixed cursor at column 9, jumps every 16th), Df9Ttzwxymr (GRID 32 x 14, 0/X row).
SECTIONS.stepSeq = {
  label: '스텝 시퀀서 (GRID 32 x 15)', group: '데이터',
  defaults: { title: 'GRID 32 x 15', cols: 32, rows: 15, cursorCol: 9, color: '#5b4fc4', xRow: true },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1);
    const stepLen = 60 / (A.bpm || 120) / 4; const step = Math.floor((A.t - (A.beatPhase0 || 0)) / stepLen);
    st.grid = st.grid || new Map(); // step -> {rows:Set, hit:bool}
    const cell = st.grid.get(step) || { rows: new Set(), hit: false }; st.grid.set(step, cell);
    for (const n of (A.activeNotes ? A.activeNotes.values() : [])) cell.rows.add(((n.midi ?? n.m ?? 48) % p.rows));
    if (A.newHits.length) cell.hit = true;
    for (const k of st.grid.keys()) if (k < step - p.cols) st.grid.delete(k);
    const L = x + 26, R = x + w - 10, top = y + 26, bot = y + h - (p.xRow ? 22 : 10), cw = (R - L) / p.cols, rh = (bot - top) / p.rows;
    monoText(g, p.title, x + 12, y + 17, 6.8, T.ink, 600);
    const bass = A.activeNotes ? [...A.activeNotes.keys()].reduce((m, k) => Math.min(m, k), 999) : 999;
    monoText(g, `STEP ${String((((step % 16) + 16) % 16) + 1).padStart(2, '0')} / 16   BASS ${bass < 999 ? A.midiName(bass) : '--'}`, R, y + 17, 6, T.ink, 500, 'right');
    ['C4', 'C3', 'C2'].forEach((t, i) => monoText(g, t, x + 10, top + (i + 0.5) * (bot - top) / 3, 5, T.inkSoft));
    for (let c = 0; c < p.cols; c++) {
      const sIdx = step - p.cursorCol + c; const cx = L + c * cw; const cl = st.grid.get(sIdx);
      if (sIdx % 4 === 0) { g.fillStyle = '#d6d8e2'; g.fillRect(cx, top, 0.5, bot - top); }
      if (cl) { const lvl = cl.rows.size / 4; g.fillStyle = 'rgba(120,120,135,.18)'; g.fillRect(cx + 1, bot - Math.min(1, lvl) * (bot - top), cw - 2, Math.min(1, lvl) * (bot - top)); g.fillStyle = c === p.cursorCol ? p.color : T.ink; for (const r of cl.rows) { g.beginPath(); g.arc(cx + cw / 2, bot - (r + 0.5) * rh, Math.min(cw, rh) * 0.28, 0, 7); g.fill(); } }
      if (p.xRow && sIdx <= step) monoText(g, cl && cl.hit ? 'X' : '0', cx + cw / 2, y + h - 8, 6, cl && cl.hit ? p.color : T.inkFaint, 600, 'center');
    }
    const ccx = L + p.cursorCol * cw; g.strokeStyle = p.color; g.lineWidth = 1; g.strokeRect(ccx + 0.5, top - 2, cw - 1, bot - top + 4);
    g.restore();
  }
};

// ---------------------------------------------------------------- VORTEX rose-curve scope
// DgR1Q8Tz9Oi group: rose curve r = cos(kθ) modulated by the waveform; k follows the dominant band.
SECTIONS.vortex = {
  label: 'VORTEX (장미곡선 스코프)', group: '생성',
  defaults: { title: 'VORTEX', color: '#3f57c8', trail: 0.86, petals: 5 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    const c = off('vx' + s.id, Math.round(w), Math.round(h)); const cg = c.getContext('2d');
    cg.globalCompositeOperation = 'destination-out'; cg.fillStyle = `rgba(0,0,0,${1 - p.trail})`; cg.fillRect(0, 0, w, h); cg.globalCompositeOperation = 'source-over';
    st.rot = (st.rot || 0) + (A.running ? 0.004 + (A.bands.low || 0) * 0.05 : 0); if (A.bigHit) st.k = 2 + Math.floor(rnd(6));
    const k = (st.k || p.petals) / (A.bands.high > A.bands.low ? 2 : 1); const cx = w / 2, cy = h / 2 + 6, R0 = Math.min(w, h) * 0.42;
    if (A.running && A.wave) { cg.strokeStyle = p.color; cg.lineWidth = 0.8; cg.globalAlpha = 0.8; cg.beginPath(); const N = 720; for (let i = 0; i <= N; i++) { const th = i / N * Math.PI * 2 * 2; const wv = A.wave[Math.floor(i / N * (A.wave.length - 1))] || 0; const r = R0 * (Math.cos(k * th) * 0.7 + wv * 1.6) * clamp(0.4 + A.rms * 6, 0.4, 1.1); const xx = cx + Math.cos(th + st.rot) * r, yy = cy + Math.sin(th + st.rot) * r; i ? cg.lineTo(xx, yy) : cg.moveTo(xx, yy); } cg.stroke(); cg.globalAlpha = 1; }
    g.drawImage(c, x, y);
    monoText(g, `k=${k.toFixed(1)}  θ=${(st.rot % 6.283).toFixed(2)}`, x + w - 12, y + h - 8, 5.6, T.inkSoft, 400, 'right');
    g.restore();
  }
};

// ---------------------------------------------------------------- FIG. LEVELS / HELIX
// DgG1B1jRKve S4: 3D double helix of diamond particles + six band readouts (AIR→SUB) + "LOUDNESS LUFS M".
SECTIONS.helix = {
  label: 'FIG. LEVELS / HELIX (이중 나선 + 대역 수치)', group: '생성',
  defaults: { title: 'FIG. LEVELS / HELIX', color: '#3f57c8', color2: '#d23a3a', turns: 3 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); g.save(); clipTo(g, s, 1); figTitle(g, s, p.title);
    st.ph = (st.ph || 0) + (A.running ? 0.02 + (A.bands.mid || 0) * 0.3 : 0.005);
    const hx = x + w * 0.36, top = y + 30, bot = y + h - 24, amp = w * 0.2, N = 60;
    const lv = BAND6.map(([, k]) => dbN(bandDb(A.bands[k]), -70, -10));
    const pts = [];
    for (let i = 0; i < N; i++) { const k = i / (N - 1); const yy = top + k * (bot - top); const band = lv[Math.min(5, Math.floor((1 - k) * 6))]; for (const strand of [0, Math.PI]) { const a = k * p.turns * Math.PI * 2 + st.ph + strand; pts.push({ x: hx + Math.sin(a) * amp * (0.6 + band * 0.6), y: yy, z: Math.cos(a), c: strand ? p.color2 : p.color, sz: 1.5 + band * 3.5 }); } }
    pts.sort((a, b) => a.z - b.z);
    for (const q of pts) { const r = q.sz * (0.7 + 0.3 * (q.z + 1) / 2); g.globalAlpha = 0.35 + 0.65 * (q.z + 1) / 2; g.fillStyle = q.c; g.beginPath(); g.moveTo(q.x, q.y - r); g.lineTo(q.x + r, q.y); g.lineTo(q.x, q.y + r); g.lineTo(q.x - r, q.y); g.fill(); }
    g.globalAlpha = 1;
    const rx = x + w * 0.66; [...BAND6].reverse().forEach(([name], i) => { const v = lv[5 - i]; const yy = top + 6 + i * 13; monoText(g, name, rx, yy, 5.6, T.inkSoft); g.fillStyle = '#d6d8e2'; g.fillRect(rx, yy + 2, w * 0.28, 2); g.fillStyle = p.color; g.fillRect(rx, yy + 2, w * 0.28 * v, 2); monoText(g, (v * 60 - 70).toFixed(1), x + w - 10, yy, 5.6, T.ink, 600, 'right'); });
    monoText(g, 'LOUDNESS', rx, bot - 8, 5.6, T.inkSoft); monoText(g, `LUFS M ${(A.running && isFinite(A.lufsS) ? A.lufsS : -70).toFixed(1)}`, rx, bot + 2, 6.4, T.ink, 700);
    g.restore();
  }
};

// ---------------------------------------------------------------- black vertical title column
// DgR1Q8Tz9Oi group: black bar with the song title in large vertical glyphs + small meta; glyphs jitter on hits.
SECTIONS.titleColumn = {
  label: '검은 세로 타이틀 컬럼', group: '공통',
  defaults: { text: '증바람', meta: 'SIDE A / TRACK 01', bg: '#0d0d10', color: '#f2f2f2', size: 0 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; g.save(); g.fillStyle = p.bg; g.fillRect(x, y, w, h); clipTo(g, s, 0);
    const chars = [...(p.text || '')]; const sz = p.size || Math.min(w * 0.72, (h - 40) / Math.max(1, chars.length) / 1.05);
    st.j = st.j || {}; for (const ht of A.newHits) if (ht.band === 'LOW') st.j = { i: Math.floor(rnd(chars.length)), until: A.t + 0.1, dx: rnd(-4, 4) };
    g.fillStyle = p.color; g.font = `900 ${sz}px ${T.sans}`; g.textAlign = 'center'; g.textBaseline = 'top';
    chars.forEach((ch, i) => { const jit = st.j.i === i && A.t < st.j.until ? st.j.dx : 0; g.fillText(ch, x + w / 2 + jit, y + 14 + i * sz * 1.05); });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.save(); g.translate(x + w - 6, y + h - 8); g.rotate(-Math.PI / 2); monoText(g, `${p.meta}   T+${A.fmtTime(A.t)}`, 0, 0, 5.6, 'rgba(242,242,242,.7)'); g.restore();
    g.restore();
  }
};

// ---------------------------------------------------------------- screen effects (inversion, inferno, collapse, strobe, white-out)
// Df9Ttzwxymr collapse sequence (inferno palette → panels vanish → frozen empty → strobe text rings → back),
// 2-frame inversion flashes on onsets, Dgunw32z6-T 1-frame white-out, DgVAXtyT88P bright/dark strobing.
// Put this section LAST (on top) and make it as big as the area it should affect.
SECTIONS.fx = {
  label: '화면 효과 (반전·스트로브·붕괴 시퀀스) — 맨 위에', group: '공통',
  defaults: { invert: true, invertChance: 0.25, whiteout: true, strobe: true, collapse: true, collapseAt: '큰 타격 3번째', ringText: 'NO SIGNAL · STAY · ', frame: 'none' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; g.save(); clipTo(g, s, 0);
    st.big = st.big || 0;
    if (A.bigHit) { st.big++; if (p.whiteout && rnd() < 0.3) st.white = A.t + 0.034; if (p.collapse && !st.col && (p.collapseAt === '큰 타격마다' || (p.collapseAt === '큰 타격 3번째' && st.big === 3) || (p.collapseAt === '마디 9' && false))) st.col = A.t; }
    if (p.collapse && p.collapseAt === '마디 9' && A.barTick && A.bar === 9) st.col = A.t;
    if (p.invert) for (const ht of A.newHits) if (ht.strength > 1.6 && rnd() < p.invertChance) st.inv = A.t + 0.067;
    if (p.strobe && A.newHits.some(hh => hh.band === 'HIGH') && A.bands.high > 0.02 && rnd() < 0.15) st.str = { until: A.t + rnd(0.033, 0.13), dark: rnd() < 0.5 };
    // collapse: 0–0.57 s inferno, 0.57/0.87 s panels vanish, 1.17–1.44 s frozen empty, 1.47–1.8 s strobe rings, then back
    if (st.col !== undefined && st.col !== null) {
      const k = A.t - st.col;
      if (k < 0 || k > 1.8) st.col = null;
      else if (k < 0.57) { g.globalCompositeOperation = 'color'; g.fillStyle = '#c4361a'; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffb347'; g.fillRect(x, y, w, h); }
      else if (k < 1.17) { g.fillStyle = T.bg; const R = hashRand(7); for (let i = 0; i < (k < 0.87 ? 6 : 14); i++) g.fillRect(x + R() * w * 0.8, y + R() * h * 0.85, w * (0.2 + R() * 0.3), h * (0.1 + R() * 0.2)); }
      else if (k < 1.47) { g.fillStyle = T.bg; g.fillRect(x, y, w, h); }
      else { g.fillStyle = '#0b0b0e'; g.fillRect(x, y, w, h); const cx = x + w / 2, cy = y + h / 2; g.fillStyle = '#f2f2f2'; for (let r = 30, i = 0; r < Math.max(w, h); r += 34, i++) { const txt = p.ringText.repeat(12); const n = Math.floor(r * 0.45); g.font = `700 ${9 + i}px ${T.mono}`; for (let c = 0; c < n; c++) { const a = c / n * Math.PI * 2 + k * (i % 2 ? 3 : -3); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(txt[c % txt.length], 0, 0); g.restore(); } } }
    }
    if (st.inv && A.t < st.inv) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); }
    if (st.str && A.t < st.str.until) { g.globalCompositeOperation = st.str.dark ? 'multiply' : 'screen'; g.fillStyle = st.str.dark ? '#4a4a55' : '#bdbdc6'; g.fillRect(x, y, w, h); }
    if (st.white && A.t < st.white) { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); }
    g.restore();
  }
};

Object.assign(PROP_UI, {
  bars: [1, 16, 1], hatch: 'color', readout: ['RMS', 'AMP'], dot: 'color', trail: [0.5, 0.98, 0.01],
  direction: ['가로', '세로'], cell: [3, 16, 1], speed: [0.1, 3, 0.1], lines: [4, 40, 1], newest: 'color', every: [1, 10, 1],
  seconds: [1, 20, 0.1], fillOn: 'bool', ghost: ['잔상 겹침', '피크 유지', '없음'], grad: 'bool', f0: [20, 500, 10], f1: [2000, 20000, 500],
  cursorCol: [0, 31, 1], xRow: 'bool', petals: [1, 12, 1], color2: 'color', turns: [1, 8, 0.5], meta: 'text',
  invert: 'bool', invertChance: [0, 1, 0.05], whiteout: 'bool', strobe: 'bool', collapse: 'bool', collapseAt: ['큰 타격 3번째', '큰 타격마다', '마디 9'], ringText: 'text',
});
Object.assign(PROP_LABEL, {
  bars: '보이는 마디 수', hatch: '최근 박 색', readout: '수치 표시', dot: '점 색', trail: '잔상 길이', direction: '방향', cell: '칸 크기', speed: '흐르는 속도',
  lines: '줄 수', newest: '최신 줄 색', every: '갱신 간격(프레임)', seconds: '기록 길이(초)', fillOn: '아래 채우기', ghost: '잔상', grad: '색 그라데이션', f0: '최저 Hz', f1: '최고 Hz',
  cursorCol: '커서 위치(열)', xRow: '0/X 줄', petals: '꽃잎 수', turns: '꼬임 수', meta: '작은 글자',
  invert: '타격 반전', invertChance: '반전 확률', whiteout: '화이트아웃', strobe: '밝기 스트로브', collapse: '붕괴 시퀀스', collapseAt: '붕괴 시점', ringText: '링 글자',
});
