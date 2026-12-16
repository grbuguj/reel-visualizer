// ===== Christmas theme: light-tree section, Christmas mood images, preset =====

// ---- mood images drawn in code (original art, no downloads) ----
Object.assign(MOOD_DRAW, {
  // snowy window, warm room light behind frosted glass
  'xm-window': (g, w, h, R) => {
    vgrad(g, w, h, [[0, '#1b2a3d'], [1, '#0e1724']]);
    glow(g, w * 0.5, h * 0.62, w * 0.55, 'rgba(255,176,96,.75)');
    for (let i = 0; i < 26; i++) glow(g, w * (0.15 + R() * 0.7), h * (0.45 + R() * 0.4), 8 + R() * 22, ['rgba(255,70,70,.9)', 'rgba(255,214,120,.95)', 'rgba(90,220,140,.85)'][i % 3], 0.8);
    softBlur(g, w, h, 6);
    g.fillStyle = '#2a1d17'; const fw = w * 0.04; g.fillRect(0, 0, w, fw); g.fillRect(0, h - fw, w, fw); g.fillRect(0, 0, fw, h); g.fillRect(w - fw, 0, fw, h); g.fillRect(w / 2 - fw / 2, 0, fw, h); g.fillRect(0, h * 0.48, w, fw);
    for (const [x0, x1] of [[fw, w / 2 - fw / 2], [w / 2 + fw / 2, w - fw]]) { const gr = g.createLinearGradient(0, h - fw - h * 0.12, 0, h - fw); gr.addColorStop(0, 'rgba(240,244,250,0)'); gr.addColorStop(1, 'rgba(240,244,250,.9)'); g.fillStyle = gr; g.fillRect(x0, h - fw - h * 0.12, x1 - x0, h * 0.12); }
    g.fillStyle = '#f4f6fa'; for (let i = 0; i < 380; i++) { const r = Math.pow(R(), 3) * 3 + 0.5; g.globalAlpha = 0.5 + R() * 0.5; g.beginPath(); g.arc(R() * w, R() * h, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  },
  // red / green / gold bokeh of tree lights
  'xm-bokeh': (g, w, h, R) => {
    vgrad(g, w, h, [[0, '#10221a'], [1, '#2b1416']]);
    for (let i = 0; i < 70; i++) glow(g, R() * w, R() * h, 18 + R() * 70, ['rgba(255,60,60,.85)', 'rgba(255,205,110,.9)', 'rgba(70,200,120,.8)', 'rgba(255,240,220,.7)'][i % 4], 0.65);
    softBlur(g, w, h, 4);
    for (let i = 0; i < 18; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 30; g.strokeStyle = 'rgba(255,240,210,.35)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  },
  // one red glass ornament hanging in front of warm lights
  'xm-ornament': (g, w, h, R) => {
    vgrad(g, w, h, [[0, '#0f1f18'], [1, '#1c120f']]);
    for (let i = 0; i < 40; i++) glow(g, R() * w, R() * h, 20 + R() * 60, ['rgba(255,200,110,.75)', 'rgba(255,90,80,.55)', 'rgba(90,200,130,.5)'][i % 3], 0.55);
    softBlur(g, w, h, 10);
    const cx = w * 0.5, cy = h * 0.56, r = w * 0.28;
    g.strokeStyle = '#c9a24a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, cy - r - 18); g.stroke();
    g.fillStyle = '#c9a24a'; g.fillRect(cx - 16, cy - r - 22, 32, 22);
    const bg = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r); bg.addColorStop(0, '#ff8a80'); bg.addColorStop(0.35, '#d0242e'); bg.addColorStop(1, '#4a0a10');
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    glow(g, cx - r * 0.38, cy - r * 0.42, r * 0.28, 'rgba(255,255,255,.85)');
    g.strokeStyle = 'rgba(255,215,140,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy + r * 0.05, r * 0.98, r * 0.2, 0, 0, Math.PI); g.stroke();
  },
  // wrapped gift on a wooden floor, ribbon and bow
  'xm-gift': (g, w, h, R) => {
    vgrad(g, w, h, [[0, '#2a1f1a'], [0.62, '#3b2a20'], [0.621, '#5a3b26'], [1, '#2b1b12']]);
    for (let i = 0; i < 30; i++) glow(g, R() * w, R() * h * 0.6, 15 + R() * 50, ['rgba(255,200,110,.7)', 'rgba(255,90,80,.5)'][i % 2], 0.5);
    softBlur(g, w, h, 8);
    const bx = w * 0.22, by = h * 0.42, bw = w * 0.56, bh = h * 0.34;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(w / 2, by + bh + 8, bw * 0.6, 18, 0, 0, 7); g.fill();
    g.fillStyle = '#1f5a3a'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#26704a'; g.fillRect(bx - 10, by - 30, bw + 20, 36);
    g.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 9; k++) g.fillRect(bx + k * bw / 9, by, 3, bh);
    g.fillStyle = '#c8202c'; g.fillRect(w / 2 - 14, by - 30, 28, bh + 30); g.fillRect(bx - 10, by - 14, bw + 20, 14);
    g.fillStyle = '#e0303c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 40, by - 44, 44, 20, s * 0.5, 0, 7); g.fill(); }
    g.fillStyle = '#9c1822'; g.beginPath(); g.arc(w / 2, by - 36, 14, 0, 7); g.fill();
  },
  // snowy cabin at night, one lit window, pines
  'xm-cabin': (g, w, h, R) => {
    vgrad(g, w, h, [[0, '#0b1428'], [0.65, '#24375a'], [0.651, '#dfe7f2'], [1, '#b9c7dc']]);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 160; i++) { g.globalAlpha = R() * 0.8; g.fillRect(R() * w, R() * h * 0.55, 1.5, 1.5); } g.globalAlpha = 1;
    const tree = (x, base, s) => { g.fillStyle = '#0f2a22'; for (let k = 0; k < 4; k++) { const ty = base - k * s * 0.55; g.beginPath(); g.moveTo(x, ty - s); g.lineTo(x - s * (0.55 - k * 0.1), ty); g.lineTo(x + s * (0.55 - k * 0.1), ty); g.fill(); } g.fillStyle = 'rgba(240,245,250,.85)'; for (let k = 0; k < 4; k++) { const ty = base - k * s * 0.55; g.fillRect(x - s * (0.5 - k * 0.1), ty - 4, s * (1 - k * 0.2), 4); } };
    for (let i = 0; i < 9; i++) tree(R() * w, h * (0.64 + R() * 0.06), 60 + R() * 80);
    const cx = w * 0.5, cy = h * 0.66; g.fillStyle = '#3a2419'; g.fillRect(cx - 110, cy - 90, 220, 95);
    g.fillStyle = '#eef3f9'; g.beginPath(); g.moveTo(cx - 135, cy - 88); g.lineTo(cx, cy - 175); g.lineTo(cx + 135, cy - 88); g.fill();
    g.fillStyle = '#ffc468'; g.fillRect(cx - 70, cy - 65, 44, 36); g.fillRect(cx + 30, cy - 65, 44, 36); glow(g, cx - 48, cy - 47, 90, 'rgba(255,180,90,.55)'); glow(g, cx + 52, cy - 47, 90, 'rgba(255,180,90,.55)');
    g.fillStyle = '#f4f6fa'; for (let i = 0; i < 420; i++) { const r = Math.pow(R(), 3) * 2.6 + 0.4; g.globalAlpha = 0.4 + R() * 0.6; g.beginPath(); g.arc(R() * w, R() * h, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  },
});
for (const k in MOOD_DRAW) if (!(('gen:' + k) in MOOD)) MOOD['gen:' + k] = null;

// ---- light tree: bulbs along a zig-zag garland, each bulb listens to one frequency (bottom = bass, top = treble) ----
SECTIONS.xmasTree = {
  label: '크리스마스 트리 (음악에 반짝이는 전구 + 눈)', group: '생성',
  defaults: { title: 'FIG. 12/25 — TREE LIGHTS', night: '#0f2a22', treeColor: '#1d4a37', bulbs: 64, snow: 0.6, star: '#ffd36a', palette: '레드·골드·그린', twinkle: 0.7, sparks: true },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: p.night }); g.save(); clipTo(g, s, 1);
    if (p.title) monoText(g, p.title, x + 12, y + 17, 6.8, 'rgba(255,240,220,.85)', 600);
    const t = A.t || 0, run = A.running;
    // layout: triangle tree
    const top = y + h * 0.13, base = y + h * 0.86, cx = x + w / 2, halfW = Math.min(w * 0.42, (base - top) * 0.42);
    const halfAt = yy => halfW * (yy - top) / (base - top);
    // tree body: 5 tiers with soft edge
    g.fillStyle = p.treeColor;
    const tiers = 5; for (let k = 0; k < tiers; k++) { const a = top + (base - top) * (k / tiers) * 0.92, b = top + (base - top) * ((k + 1) / tiers); g.beginPath(); g.moveTo(cx, a - (k ? 6 : 0)); g.lineTo(cx - halfAt(b) * 1.04, b); g.quadraticCurveTo(cx, b + 10, cx + halfAt(b) * 1.04, b); g.closePath(); g.fill(); }
    g.fillStyle = '#3a2419'; g.fillRect(cx - halfW * 0.09, base, halfW * 0.18, h * 0.05);
    // snow ground
    const gr = g.createLinearGradient(0, base + h * 0.03, 0, y + h); gr.addColorStop(0, 'rgba(235,242,250,.0)'); gr.addColorStop(0.3, 'rgba(235,242,250,.9)'); gr.addColorStop(1, '#dfe8f2'); g.fillStyle = gr; g.fillRect(x, base + h * 0.02, w, y + h - base);
    // bulbs on a zig-zag garland
    const N = Math.max(12, Math.round(p.bulbs)), pts = [];
    if (!st.bulbs || st.bulbs.length !== N || st.bw !== w || st.bh !== h) {
      st.bw = w; st.bh = h; st.bulbs = [];
      const rows = 7; for (let i = 0; i < N; i++) {
        const u = i / (N - 1); const row = Math.min(rows - 1, Math.floor(u * rows)), f = u * rows - row; const dir = row % 2 ? -1 : 1;
        const yy = top + (base - top) * (0.1 + 0.88 * u) + Math.sin(f * Math.PI) * 10; const hw = halfAt(yy) * 0.88;
        st.bulbs.push({ bx: cx + dir * (f * 2 - 1) * hw, by: yy, band: 1 - u, col: i % 4, phase: Math.random() * 6.28, kick: 0 });
      }
    }
    const pal = { '레드·골드·그린': ['#ff3b3b', '#ffd36a', '#4fe08a', '#fff4dc'], '따뜻한 전구색': ['#ffcf7a', '#ffe7b0', '#ffb45a', '#fff4dc'], '파랑·하양': ['#7fb6ff', '#ffffff', '#a8d4ff', '#d8ecff'], '무지개': ['#ff4d4d', '#ffd24d', '#4dff88', '#4db8ff'] }[p.palette] || ['#ff3b3b', '#ffd36a', '#4fe08a', '#fff4dc'];
    // levels per bulb from the spectrum (bottom bass -> top treble), auto-ranged
    const dbs = st.bulbs.map(b => { const d = specDbAt(logFreq(1 - b.band, 60, 9000)); return Number.isFinite(d) ? Math.max(-140, d) : -140; }); // silence reads as -Infinity
    if (!Number.isFinite(st.ref)) st.ref = undefined;
    const lv = adaptN(st, dbs, 42);
    if (run) for (const ht of A.newHits || []) { const n = ht.band === 'LOW' ? 6 : 3; for (let k = 0; k < n; k++) { const b = st.bulbs[Math.floor(Math.random() * N)]; b.kick = 1; } }
    // garland line
    g.strokeStyle = 'rgba(255,235,190,.25)'; g.lineWidth = 0.8; g.beginPath(); st.bulbs.forEach((b, i) => i ? g.lineTo(b.bx, b.by) : g.moveTo(b.bx, b.by)); g.stroke();
    g.globalCompositeOperation = 'lighter';
    st.bulbs.forEach((b, i) => {
      b.kick *= 0.9;
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + b.phase);
      const e = clamp((run && Number.isFinite(lv[i]) ? lv[i] : 0.25) * 1.1 + b.kick * 0.8 + tw * 0.15 * p.twinkle, 0.08, 1.4);
      const c = pal[b.col]; const r = 2.2 + e * 2.2;
      const gl = g.createRadialGradient(b.bx, b.by, 0, b.bx, b.by, r * 5); gl.addColorStop(0, c); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = clamp(e * 0.55, 0.05, 0.75); g.fillStyle = gl; g.fillRect(b.bx - r * 5, b.by - r * 5, r * 10, r * 10);
      g.globalAlpha = clamp(0.35 + e * 0.65, 0, 1); g.fillStyle = c; g.beginPath(); g.arc(b.bx, b.by, r, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
    // star: breathes with the bass, bursts on big hits
    st.burst = Math.max(0, (st.burst || 0) - 0.04); if (run && A.bigHit) st.burst = 1;
    const sb = clamp((A.bands ? A.bands.low : 0) * 6, 0, 1); const sr = 9 + sb * 4 + st.burst * 5, sy = top - 4;
    const sg = g.createRadialGradient(cx, sy, 0, cx, sy, sr * 4 + st.burst * 30); sg.addColorStop(0, p.star); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5 + st.burst * 0.5; g.fillStyle = sg; g.fillRect(cx - 200, sy - 200, 400, 400); g.globalAlpha = 1;
    if (st.burst > 0.05) { g.strokeStyle = p.star; g.lineWidth = 1; g.globalAlpha = st.burst; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + t * 0.3, r0 = sr * 1.4, r1 = sr * 1.4 + st.burst * 40 * (k % 2 ? 0.6 : 1); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, sy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, sy + Math.sin(a) * r1); g.stroke(); } g.globalAlpha = 1; }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = p.star; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? sr * 0.45 : sr; g.lineTo(cx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.fill();
    // sparks rising from the star on big hits
    st.sp = st.sp || []; if (p.sparks && run && A.bigHit) for (let k = 0; k < 18; k++) st.sp.push({ x: cx, y: sy, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5 - 0.5, life: 1 });
    g.fillStyle = p.star; st.sp = st.sp.filter(q => (q.life -= 0.025) > 0); for (const q of st.sp) { q.x += q.vx; q.y += q.vy; q.vy += 0.06; g.globalAlpha = q.life; g.fillRect(q.x, q.y, 1.6, 1.6); } g.globalAlpha = 1;
    // snow: falls faster with loudness, wind sways on the beat
    const nSnow = Math.round(160 * p.snow); st.snow = st.snow || [];
    while (st.snow.length < nSnow) st.snow.push({ x: Math.random(), y: Math.random(), r: Math.pow(Math.random(), 2) * 2.2 + 0.5, v: 0.4 + Math.random() * 0.8, ph: Math.random() * 6.28 });
    st.snow.length = nSnow;
    const loud = clamp(((A.rmsDb ?? -60) + 50) / 40, 0, 1), wind = Math.sin(t * 0.7) * 0.6 + (A.beatTick ? 0.8 : 0);
    st.wind = lerp(st.wind || 0, wind, 0.05);
    g.fillStyle = '#f4f7fb';
    for (const f of st.snow) {
      if (run) { f.y += (0.0012 + loud * 0.002) * f.v * (1 + f.r * 0.3); f.x += (st.wind * 0.0008 + Math.sin(t * 1.3 + f.ph) * 0.0004) * f.v; }
      if (f.y > 1) { f.y = -0.02; f.x = Math.random(); } if (f.x > 1.02) f.x = -0.02; if (f.x < -0.02) f.x = 1.02;
      g.globalAlpha = 0.45 + f.r * 0.22; g.beginPath(); g.arc(x + f.x * w, y + f.y * h, f.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    monoText(g, `${(A.bpm || 0).toFixed(0)} BPM · ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`, x + w - 12, y + h - 10, 6.5, '#2c3f55', 600, 'right');
    g.restore();
  },
};
Object.assign(PROP_UI, { night: 'color', treeColor: 'color', bulbs: [16, 140, 1], snow: [0, 2, 0.05], star: 'color', palette: ['레드·골드·그린', '따뜻한 전구색', '파랑·하양', '무지개'], twinkle: [0, 1, 0.05], sparks: 'bool' });
Object.assign(PROP_LABEL, { night: '밤하늘 색', treeColor: '트리 색', bulbs: '전구 개수', snow: '눈 양', star: '별 색', palette: '전구 색 조합', twinkle: '반짝임', sparks: '큰 타격 때 별 불꽃' });

// ---- preset ----
PRESETS['테마 · 크리스마스 (Merry Christmas)'] = { theme: '크리스마스', bg: '#f1e9db', sections: [
  ['header', 44, 70, 632, 52, { brand: 'MERRY CHRISTMAS', title: '12 · 25 — silent night, warm lights', showBpm: true }],
  ['xmasTree', 44, 138, 300, 560, {}],
  ['photo', 356, 138, 320, 560, {
    srcs: [], // your own photos (Ctrl+V); Christmas mood art is available as gen:xm-window / xm-bokeh / xm-ornament / xm-gift / xm-cabin
    advance: '마디', hold: 1, order: '랜덤', modes: '원본 위주', treatMix: 0.7, glitch: 0.15, mixAmt: 0.35,
    fxStair: true, fxSlice: false, fxStrips: false, fxSmear: true, fxBlocks: false, fxRgb: false, fxScan: false, fxMosh: false, fxMosaic: true, fxDouble: true, fxDroste: false, fxTear: false, fxMelt: false, fxMirror: false, fxCrop: true,
    cards: 'merry christmas | 12.25\nsilent night | all is calm\nlet it snow | wall', cardEvery: 4,
    flash: true, flashColor: '#b3262e', bigWord: 'MERRY CHRISTMAS', bigWordMode: '시작할 때 (제목)', bigWordDir: '가로', bigX: 0.5, bigY: 0.4, bigColor: '#fff4dc',
    lyrics: 'merry christmas\n메리 크리스마스\nlet it snow\n눈이 와요\nwarm lights / cold nights\nhome for the holidays\nall is calm\n12.25\n올해도 고마웠어', lyricPlace: '랜덤 위치', lyricTiming: '마디마다', lyricMax: 3, lyricSize: 22, lyricColor: '#fff4dc', typing: true, strike: false, zoomPulse: 0.01 }],
  ['pianoRoll', 44, 712, 632, 200, { title: 'FIG. CAROL / PIANO ROLL', color: '#e7a3a3', prStroke: '#b3262e', prActive: '#b3262e', prKeyHl: '#2f7a4f', numColor: '#2f7a4f' }],
  ['specLine', 44, 926, 310, 220, { title: 'FIG. SPECTRUM / JINGLE', color: '#b3262e', ghost: '잔상 겹침' }],
  ['ridges', 366, 926, 310, 220, { title: 'FIG. HISTORY / SNOWFALL', newest: '#2f7a4f' }],
  ['playerBar', 44, 1160, 632, 30, {}],
] };
