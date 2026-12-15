// ===== Section renderers =====
// Coordinates: base 720x1280. Each section: { id, type, x, y, w, h, props }
// SECTIONS[type] = { label, group, defaults, draw(g, s, st, T) }   st = per-section runtime state, T = theme
const T = {
  bg: '#e8e6eb', panel: '#e7e5e7', panelAlt: '#e6e7f0', border: '#c5c6ca', ink: '#2a2a33', inkSoft: '#8a8a96', inkFaint: '#b9b9c2',
  blue: '#3f57c8', blueDeep: '#2f3f92', blueSoft: '#8ea0dc', teal: '#2f8f8f', tealSoft: '#5fb0ad', violet: '#5b4fc4', red: '#d23a3a',
  mono: '"JetBrains Mono","Consolas","Menlo",monospace', serif: '"Georgia","Times New Roman",serif', sans: '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif',
};
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hashRand(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

function panelFrame(g, s, opt = {}) {
  const { x, y, w, h } = s; const p = s.props || {};
  if (p.frame === 'none') return;
  g.save();
  g.fillStyle = opt.fill || p.fill || T.panel; g.strokeStyle = T.border; g.lineWidth = 1;
  roundRect(g, x + 0.5, y + 0.5, w - 1, h - 1, 3); g.fill(); g.stroke();
  if (p.brackets !== false && opt.brackets !== false) {
    g.strokeStyle = '#9a9aa6'; g.lineWidth = 1.2; const L = 8, i = 0.6; // brackets sit on the frame corners (no doubled inner frame)
    [[x + i, y + i, 1, 1], [x + w - i, y + i, -1, 1], [x + i, y + h - i, 1, -1], [x + w - i, y + h - i, -1, -1]].forEach(([cx, cy, dx, dy]) => { g.beginPath(); g.moveTo(cx, cy + L * dy); g.lineTo(cx, cy); g.lineTo(cx + L * dx, cy); g.stroke(); });
  }
  if (p.title) { g.fillStyle = T.ink; g.font = `600 7.5px ${T.mono}`; g.textBaseline = 'top'; g.fillText(p.title, x + 12, y + 10); }
  g.restore();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function clipTo(g, s, pad = 0) { g.beginPath(); g.rect(s.x + pad, s.y + pad, s.w - pad * 2, s.h - pad * 2); g.clip(); }
function monoText(g, txt, x, y, size = 7, color = T.ink, weight = 400, align = 'left') { g.font = `${weight} ${size}px ${T.mono}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(txt, x, y); g.textAlign = 'left'; }
function specAt(freq) { if (!A.spec) return 0; return A.spec[A.binOf(freq)] || 0; }
function specDbAt(freq, smooth = true) { if (!A.specS) return -100; const i = A.binOf(freq); return (smooth ? A.specS : A.specDb)[i]; }
const IMG_CACHE = new Map();
var getImg = function (src) { if (!src) return null; let im = IMG_CACHE.get(src); if (!im) { im = new Image(); im.src = src; IMG_CACHE.set(src, im); } return im.complete && im.naturalWidth ? im : null; }
function drawCover(g, im, x, y, w, h, zoom = 1, ox = 0, oy = 0) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * zoom; const dw = im.naturalWidth * s, dh = im.naturalHeight * s; g.drawImage(im, x + (w - dw) / 2 + ox, y + (h - dh) / 2 + oy, dw, dh); }
const offs = {}; function off(key, w, h) { let c = offs[key]; if (!c || c.width !== w || c.height !== h) { c = offs[key] = document.createElement('canvas'); c.width = w; c.height = h; } return c; }

const SECTIONS = {};

// ---------------------------------------------------------------- HEADER
SECTIONS.header = {
  label: '헤더 (브랜드·제목·BPM/시간)', group: '공통',
  defaults: { brand: 'ORBIT', title: '곡 제목', showBpm: true, bpmFixed: 0, rule: true, frame: 'none' },
  draw(g, s) {
    const p = s.props; const { x, y, w, h } = s;
    g.save(); g.fillStyle = '#34343c'; g.font = `600 17px ${T.sans}`; g.letterSpacing = '6px'; g.textBaseline = 'alphabetic';
    g.fillText(p.brand || '', x, y + h - 14); g.letterSpacing = '0px';
    g.textAlign = 'right'; g.font = `700 11px ${T.sans}`; g.fillStyle = '#26262c'; g.fillText(p.title || '', x + w, y + h - 26);
    if (p.showBpm) { g.font = `400 6.5px ${T.mono}`; g.fillStyle = T.inkSoft; g.fillText(`${(p.bpmFixed || A.bpm).toFixed(1)} BPM  /  ${A.fmtTime(A.t).slice(0, 7)}`, x + w, y + h - 14); }
    g.textAlign = 'left';
    if (p.rule) { g.strokeStyle = '#d9d7dc'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + h - 0.5); g.lineTo(x + w, y + h - 0.5); g.stroke(); }
    g.restore();
  }
};

// ---------------------------------------------------------------- IMAGE (+glitch, flash, lyric)
SECTIONS.image = {
  label: '이미지 (글리치·반전 플래시·가사)', group: '이미지',
  defaults: { src: '', fit: 'cover', glitch: 0.6, flash: true, flashColor: '#1f4f55', lyric: '', lyricSize: 22, lyricColor: '#ffffff', duotone: false, zoomPulse: 0.02, brackets: false, rgb: true },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: '#dfe5eb' });
    g.save(); clipTo(g, s, 1);
    const im = getImg(p.src);
    st.slices = st.slices || []; st.flashUntil = st.flashUntil || 0;
    if (A.bigHit && p.flash) { st.flashUntil = A.t + 0.7; st.flashStart = A.t; }
    for (const ht of A.newHits) if (ht.strength > 1.4 && rnd() < p.glitch) { const n = 1 + Math.floor(rnd(4)); for (let i = 0; i < n; i++) st.slices.push({ y: rnd(h), hh: rnd(4, 40), dx: rnd(-1, 1) * w * 0.25 * p.glitch, until: A.t + rnd(0.05, 0.25) }); }
    st.slices = st.slices.filter(q => q.until > A.t);
    const zoom = 1 + p.zoomPulse * clamp(A.bands.low * 8, 0, 1);
    if (im) {
      const c = off('img' + s.id, Math.round(w), Math.round(h)); const cg = c.getContext('2d'); cg.clearRect(0, 0, w, h);
      drawCover(cg, im, 0, 0, w, h, zoom);
      if (p.duotone) { cg.globalCompositeOperation = 'color'; cg.fillStyle = '#3f57c8'; cg.fillRect(0, 0, w, h); cg.globalCompositeOperation = 'source-over'; }
      const split = p.rgb ? clamp(A.flux.ALL * 30 * p.glitch, 0, 6) : 0;
      if (split > 0.6) { g.globalAlpha = 0.55; g.globalCompositeOperation = 'multiply'; g.drawImage(c, x - split, y); g.globalCompositeOperation = 'screen'; g.drawImage(c, x + split, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      g.drawImage(c, x, y);
      for (const q of st.slices) { g.drawImage(c, 0, q.y, w, q.hh, x + q.dx, y + q.y, w, q.hh); }
    }
    if (A.t < st.flashUntil) { // inverse flash: solid colour + inverted image silhouette
      g.fillStyle = p.flashColor; g.fillRect(x, y, w, h);
      if (im) { g.globalCompositeOperation = 'difference'; g.globalAlpha = 0.9; drawCover(g, im, x, y, w, h, 1.03); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    }
    if (p.lyric) { const lines = p.lyric.split('\n'); g.font = `700 ${p.lyricSize}px ${T.sans}`; g.fillStyle = p.lyricColor; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6; lines.forEach((l, i) => g.fillText(l, x + 14 + (st.slices.length ? rnd(-3, 3) : 0), y + h * 0.55 + i * p.lyricSize * 1.15)); g.shadowBlur = 0; }
    g.restore();
  }
};

// ---------------------------------------------------------------- TEXT STORM (accumulating tilted text fragments)
SECTIONS.textStorm = {
  label: '텍스트 폭풍 (타격마다 쌓이는 글자)', group: '이미지',
  defaults: {
    lyrics: '', lyricOrder: '순서대로', lyricUnit: '줄', lyricSize: 22, textScale: 1.8, lyricEvery: 'LOW 타격', noise: 0.6,
    words: '解析中…\nSYNC LOST\nTRACK LOST\nFATAL 0x{hex}\nE{deg}°{min}\' {tc}\nPLAY {tc}\n{hz} Hz\nT+{tc}\nSEGFAULT 0x{hex}\nDO NOT LOOK AWAY', src: '', imgFrom: 9, color: '#3a9a98', max: 140, perspective: true, boil: true, flash: true, flashColor: '#1f4f55', bigWord: ''
  },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: '#dfe5eb', brackets: false });
    g.save(); clipTo(g, s, 1);
    st.items = st.items || []; if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.items = []; st.lyIdx = 0; st.lrcIdx = 0; } st.lastT = A.t;
    const words = p.words.split('\n').filter(Boolean);
    const fill = wd => wd.replace('{hex}', () => Math.floor(rnd(0xFFFFFF)).toString(16).toUpperCase().padStart(6, '0')).replace('{deg}', () => 100 + Math.floor(rnd(40))).replace('{min}', () => Math.floor(rnd(60))).replace(/\{tc\}/g, () => A.fmtTime(A.t, false)).replace('{hz}', () => Math.round(A.specCentroid || 909));
    const sizes = [5.5, 6.5, 7.5, 8.5, 10, 13, 18]; const pickSize = () => sizes[Math.min(sizes.length - 1, Math.floor(Math.pow(rnd(), 2.2) * sizes.length))];
    const spawn = (txt, size, lyric) => st.items.push({ txt, u: rnd(0.0, 1), v: rnd(0.03, 0.97), size, plane: rnd() < 0.5 ? 0 : 1, born: A.t, dark: lyric || rnd() < 0.3, hl: lyric ? rnd() < 0.25 : rnd() < 0.05, lyric });
    // ---- user lyrics ----
    // 순서대로: next line/word on each trigger hit · 랜덤: random line/word · LRC: lines with [mm:ss.xx] appear at that time
    const rawLines = (p.lyrics || '').split('\n').map(l => l.trim()).filter(Boolean);
    const lrc = []; const plain = [];
    for (const l of rawLines) { const m = l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/); if (m) { lrc.push([+m[1] * 60 + +m[2], m[3]]); if (p.lyricOrder !== 'LRC 타임코드' && m[3]) plain.push(m[3]); } else plain.push(l); }
    const units = p.lyricUnit === '단어' ? plain.flatMap(l => l.split(/\s+/)) : plain;
    const lyricSz = () => p.lyricSize * (0.8 + rnd(0.5));
    if (p.lyricOrder === 'LRC 타임코드' && lrc.length) {
      lrc.sort((a, b) => a[0] - b[0]); st.lrcIdx = st.lrcIdx || 0;
      while (st.lrcIdx < lrc.length && lrc[st.lrcIdx][0] <= A.t) { const line = lrc[st.lrcIdx++][1]; if (line) (p.lyricUnit === '단어' ? line.split(/\s+/) : [line]).forEach(t => spawn(t, lyricSz(), true)); }
    }
    let lyricUsed = false;
    for (const ht of A.newHits) {
      const trig = p.lyricEvery === '모든 타격' || (p.lyricEvery === 'LOW 타격' && ht.band === 'LOW') || (p.lyricEvery === '마디' && false);
      if (units.length && p.lyricOrder !== 'LRC 타임코드' && trig && !lyricUsed) {
        st.lyIdx = st.lyIdx || 0; const t = p.lyricOrder === '랜덤' ? units[Math.floor(rnd(units.length))] : units[st.lyIdx++ % units.length];
        spawn(t, lyricSz(), true); lyricUsed = true; continue;
      }
      // reference: ~1 noise fragment per hit, small typewriter text
      if (rnd() > (ht.band === 'LOW' ? 0.75 : 0.4) * (units.length || lrc.length ? p.noise : 1)) continue;
      if (words.length) spawn(fill(words[Math.floor(rnd(words.length))]), pickSize(), false);
    }
    if (p.lyricEvery === '마디' && A.barTick && units.length && p.lyricOrder !== 'LRC 타임코드') { st.lyIdx = st.lyIdx || 0; spawn(p.lyricOrder === '랜덤' ? units[Math.floor(rnd(units.length))] : units[st.lyIdx++ % units.length], lyricSz(), true); }
    if (st.items.length > p.max) st.items.splice(0, st.items.length - p.max);
    for (const it of st.items) {
      const age = A.t - it.born; const a = Math.min(1, age * 10);
      g.save(); g.font = `${it.lyric || it.size > 12 ? 700 : 500} ${it.size * (it.lyric ? 1 : (p.textScale || 1))}px "Courier New",${T.mono}`;
      let px = x + it.u * w, py = y + it.v * h;
      if (p.perspective) {
        // corridor: left wall occupies u 0..0.5 and shrinks toward the centre line, right wall mirrors it
        const side = it.plane === 0 ? -1 : 1; const depth = it.plane === 0 ? it.u : 1 - it.u; // 0 = near edge, 1 = centre
        const sc = 1 - depth * 0.55; const cx0 = x + w / 2 + side * (w / 2) * (1 - depth);
        px = cx0; py = y + h / 2 + (it.v - 0.5) * h * sc;
        g.translate(px, py); g.transform(1, side * -0.32, 0, 1, 0, 0); g.scale(sc, sc); px = side > 0 ? -g.measureText(it.txt).width : 0; py = 0;
      }
      g.globalAlpha = a * (it.dark ? 0.95 : 0.78); g.font = `${it.lyric || it.size > 12 ? 700 : 500} ${it.size * (it.lyric ? 1 : (p.textScale || 1))}px "Courier New",${T.mono}`;
      if (it.hl) { const tw = g.measureText(it.txt).width; g.fillStyle = 'rgba(80,170,160,.55)'; g.fillRect(px - 2, py - it.size * (it.lyric ? 1 : (p.textScale || 1)), tw + 4, it.size * (it.lyric ? 1 : (p.textScale || 1)) * 1.2); }
      g.fillStyle = it.dark ? '#2f6f70' : p.color; g.fillText(it.txt, px, py); g.restore();
    }
    const im = getImg(p.src);
    if (im && A.t >= p.imgFrom) { const j = p.boil ? 1.2 : 0; const k = A.t - p.imgFrom; const al = clamp(k * 2, 0, 1); g.globalAlpha = al; g.globalCompositeOperation = 'multiply'; drawCover(g, im, x + rnd(-j, j), y + rnd(-j, j), w, h, 1 + rnd(0, 0.01) * (p.boil ? 1 : 0)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    st.flashUntil = st.flashUntil || 0; if (A.bigHit && p.flash && !st.didFirst) { st.flashUntil = A.t + 0.7; st.didFirst = true; }
    if (A.t < st.flashUntil) { g.fillStyle = p.flashColor; g.fillRect(x, y, w, h); if (p.bigWord) { g.fillStyle = '#e9efef'; g.font = `900 ${w * 0.28}px ${T.sans}`; [...p.bigWord].forEach((ch, i) => g.fillText(ch, x + w * 0.55, y + 30 + (i + 1) * w * 0.3)); } if (im) { g.globalCompositeOperation = 'screen'; g.filter = 'invert(1) grayscale(1)'; drawCover(g, im, x - w * 0.15, y + h * 0.35, w * 0.7, h * 0.6); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; } }
    g.restore();
  }
};

// ---------------------------------------------------------------- HITS / LEDGER table
SECTIONS.ledger = {
  label: 'FIG. HITS / LEDGER (타격 기록표)', group: '데이터',
  defaults: { title: 'FIG. HITS / LEDGER', rows: 12, columns: '5열 (NO·TIME·BAR·BAND·dB)', hl: '#7a5cff' },
  draw(g, s) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s);
    g.save(); clipTo(g, s, 1);
    monoText(g, '● REC', x + w - 12, y + 17, 6.5, T.violet, 600, 'right');
    // reference variants: 5 columns (ORBIT-A), 3 columns NO/TIME/BAND (ORBIT-C/D/E), 2 columns NO/BAND (DgkR374TLsX, Dgcn_R7zZAZ)
    const nc = p.columns.startsWith('2') ? 2 : p.columns.startsWith('3') ? 3 : 5;
    const keys = nc === 2 ? [0, 3] : nc === 3 ? [0, 1, 3] : [0, 1, 2, 3, 4];
    const cols = (nc === 2 ? [0.06, 0.6] : nc === 3 ? [0.06, 0.36, 0.72] : [0.06, 0.24, 0.47, 0.67, 0.84]).map(c => x + 12 + c * (w - 24));
    const hy = y + 36; keys.forEach((k, i) => monoText(g, ['NO.', 'TIME', 'BAR', 'BAND', 'dB'][k], cols[i], hy, 6, T.inkSoft));
    g.strokeStyle = '#9d9da8'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 10, hy + 6); g.lineTo(x + w - 10, hy + 6); g.moveTo(x + 10, hy + 8.5); g.lineTo(x + w - 10, hy + 8.5); g.stroke();
    const rowsH = (h - 36 - 14 - 30) / p.rows; const list = A.hits.slice(-p.rows).reverse();
    list.forEach((ht, i) => {
      const slide = i === 0 ? clamp((A.t - ht.t) / 0.067, 0, 1) : 1; // new row slides in over 2 frames
      const ry = hy + 22 + (i - 1 + slide) * rowsH; const fade = i === 0 ? slide : clamp(1 - (i - 2) / (p.rows - 1), 0.22, 1); const col = i === 0 ? p.hl : T.ink;
      g.globalAlpha = fade; const fs = Math.min(7.2, rowsH * 0.62);
      const vals = [String(ht.no).padStart(4, '0'), A.fmtTime(ht.t), `${ht.bar}.${ht.beat}.${ht.sub}`, ht.band, (ht.db >= 0 ? '+' : '') + ht.db.toFixed(1)];
      keys.forEach((k, j) => monoText(g, vals[k], cols[j], ry, fs, col, i === 0 ? 600 : 500));
      if (i === 0) { g.strokeStyle = p.hl; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x + 10, ry + 4); g.lineTo(x + w - 10, ry + 4); g.stroke(); }
    });
    g.globalAlpha = 1;
    const fy = y + h - 16; g.strokeStyle = '#9d9da8'; g.beginPath(); g.moveTo(x + 10, fy - 9); g.lineTo(x + w - 10, fy - 9); g.moveTo(x + 10, fy - 6.5); g.lineTo(x + w - 10, fy - 6.5); g.stroke();
    // "4 BARS n": hits inside the last 4 bars (rolling), split by band
    const since = A.t - 4 * 4 * 60 / (A.bpm || 120); const recent = A.hits.filter(q => q.t > since);
    const bc = b => recent.filter(q => q.band === b).length;
    monoText(g, `4 BARS ${recent.length}  L${bc('LOW')} M${bc('MID')} H${bc('HIGH')}`, x + 12, fy + 4, 6.3, T.ink, 600);
    g.restore();
  }
};

// ---------------------------------------------------------------- PIANO ROLL
SECTIONS.pianoRoll = {
  label: '피아노롤 (감지된 음 + 마디)', group: '데이터',
  defaults: { title: '', subtitle: '', lo: 36, hi: 84, window: 8, playhead: 0.27, keys: true, color: '#5b7bd6' },
  draw(g, s) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: T.panelAlt, brackets: false });
    g.save(); clipTo(g, s, 1);
    let top = y + 4; if (p.title) { monoText(g, p.title, x + 10, y + 14, 7.5, T.teal, 700); top = y + 20; } if (p.subtitle) { monoText(g, p.subtitle, x + 10, top + 6, 6, T.inkSoft); top += 10; }
    const kw = p.keys ? 24 : 0; const rx = x + 2 + kw, rw = w - 4 - kw, headH = 16, ry = top + headH, rh = y + h - 3 - ry;
    const n = p.hi - p.lo + 1, nh = rh / n;
    for (let i = 0; i < n; i++) { const m = p.hi - i; const black = [1, 3, 6, 8, 10].includes(m % 12); g.fillStyle = black ? '#dfe0ea' : '#eceef5'; g.fillRect(rx, ry + i * nh, rw, nh); if (m % 12 === 0) { g.fillStyle = '#c9cbd6'; g.fillRect(rx, ry + (i + 1) * nh - 0.5, rw, 0.5); } }
    if (p.keys) { for (let i = 0; i < n; i++) { const m = p.hi - i; const black = [1, 3, 6, 8, 10].includes(m % 12); g.fillStyle = black ? '#2b2b33' : '#fafafa'; g.fillRect(x + 2, ry + i * nh, black ? kw * 0.6 : kw - 2, nh - 0.3); if (m % 12 === 0) monoText(g, 'C' + (m / 12 - 1), x + kw - 3, ry + (i + 1) * nh - 1, 5.5, T.inkSoft, 400, 'right'); } }
    const tNow = A.t, t0 = Math.max(0, tNow - p.window * p.playhead), t1 = t0 + p.window; /* pinned at 0 until the playhead reaches its slot */ const X = t => rx + (t - t0) / p.window * rw;
    // bar lines + numbers
    const period = 60 / A.bpm; const firstBeat = Math.floor((t0 - A.beatPhase0) / period);
    for (let b = firstBeat; ; b++) { const tb = A.beatPhase0 + b * period; if (tb > t1) break; const xx = X(tb); const isBar = ((b % 4) + 4) % 4 === 0; g.fillStyle = isBar ? '#b4b6c4' : '#d6d8e2'; g.fillRect(xx, ry, isBar ? 1 : 0.5, rh); if (isBar) monoText(g, String(Math.floor(b / 4) + 1), xx + 3, top + 11, 7, T.ink); }
    g.fillStyle = '#d0d2dc'; g.fillRect(rx, ry - 0.5, rw, 0.5);
    for (const nt of A.visibleNotes(t0, t1)) {
      if (nt.midi < p.lo || nt.midi > p.hi) continue; const i = p.hi - nt.midi; const active = A.activeNotes.get(nt.midi) === nt && nt.t0 <= tNow;
      const x0 = X(nt.t0), x1 = Math.min(X(nt.t1), X(tNow)); g.fillStyle = active ? '#2f53c9' : p.color; g.globalAlpha = active ? 1 : clamp(0.45 + nt.vel * 0.6, 0.4, 0.95);
      g.fillRect(x0, ry + i * nh + nh * 0.12, Math.max(2, x1 - x0), Math.max(1.5, nh * 0.76));
    }
    g.globalAlpha = 1; g.fillStyle = '#2a2a33'; g.fillRect(X(tNow), top + 2, 1.2, rh + headH);
    g.restore();
  }
};

// ---------------------------------------------------------------- SPECTRUM HALFTONE
SECTIONS.spectrumHalftone = {
  label: 'FIG. SPECTRUM / HALFTONE (망점 스펙트럼)', group: '스펙트럼',
  defaults: { title: 'FIG. SPECTRUM / HALFTONE', dot: 5.2, color: '#3f4fa6' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s);
    g.save(); clipTo(g, s, 1);
    const px = x + 24, pw = w - 48, base = y + h - 34, top = y + 34, ph = base - top;
    const fx = u => 20 * Math.pow(1000, u); // 20 Hz..20 kHz log
    const N = 120; const vals = []; for (let i = 0; i <= N; i++) { const db = specDbAt(fx(i / N)); vals.push(clamp((db + 100) / 75, 0, 1)); }
    st.sm = st.sm || vals.slice(); for (let i = 0; i <= N; i++) st.sm[i] = st.sm[i] * 0.55 + vals[i] * 0.45;
    const hAt = u => st.sm[Math.round(clamp(u, 0, 1) * N)] * ph;
    const r = p.dot / 2; const dx = p.dot * 1.05, dy = p.dot * 0.92;
    for (let row = 0; base - row * dy > top; row++) { const yy = base - row * dy - r; for (let col = 0; px + col * dx < px + pw; col++) { const xx = px + col * dx + (row % 2 ? dx / 2 : 0); const u = (xx - px) / pw; const hh = hAt(u); if (row * dy > hh) continue; const depth = 1 - (row * dy) / Math.max(1, hh); g.fillStyle = p.color; g.globalAlpha = 0.35 + depth * 0.65; g.beginPath(); g.arc(xx, yy, r * (0.55 + depth * 0.45), 0, Math.PI * 2); g.fill(); } }
    g.globalAlpha = 1; g.strokeStyle = '#3a3a48'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= N; i++) { const xx = px + i / N * pw, yy = base - st.sm[i] * ph - 3; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
    g.strokeStyle = '#9a9aaa'; g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i <= N; i++) { const xx = px + i / N * pw, yy = base - st.sm[i] * ph - 7; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
    // peak annotation
    let pk = 0; for (let i = 1; i <= N; i++) if (st.sm[i] > st.sm[pk]) pk = i; const pu = pk / N; const pf = fx(pu);
    const bandName = pf < 60 ? 'SUB' : pf < 250 ? 'LOW' : pf < 500 ? 'LOW MID' : pf < 2000 ? 'MID' : pf < 6000 ? 'HIGH' : 'AIR';
    const pxk = px + pu * pw, pyk = base - st.sm[pk] * ph - 3; g.strokeStyle = '#3a3a48'; g.beginPath(); g.arc(pxk, pyk, 3, 0, 7); g.moveTo(pxk + 2, pyk - 2); g.lineTo(pxk + 18, pyk - 16); g.lineTo(pxk + 40, pyk - 16); g.stroke();
    monoText(g, `PEAK / ${bandName}`, pxk + 20, pyk - 24, 6, T.ink); monoText(g, st.sm[pk].toFixed(3), pxk + 20, pyk - 18 + 8, 7, T.ink, 600);
    // axis
    g.strokeStyle = '#3a3a48'; g.beginPath(); g.moveTo(px, base + 3); g.lineTo(px + pw, base + 3); g.stroke();
    for (let i = 0; i <= 40; i++) { const xx = px + i / 40 * pw; g.beginPath(); g.moveTo(xx, base + 3); g.lineTo(xx, base + (i % 5 ? 5 : 7)); g.stroke(); }
    [['SUB', 40], ['LOW', 120], ['LOW MID', 350], ['MID', 1000], ['HIGH', 4000], ['AIR', 12000]].forEach(([n, f]) => monoText(g, n, px + Math.log(f / 20) / Math.log(1000) * pw, base + 17, 5.8, T.ink, 400, 'center'));
    g.restore();
  }
};

// ---------------------------------------------------------------- SPECTROGRAPH strip (film exposure)
SECTIONS.spectrograph = {
  label: 'SPECTROGRAPH (세로 필름 스펙트로그램)', group: '스펙트럼',
  defaults: { tint: '#5d78b8', speed: 40 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#e9e7df' });
    const ix = x + 6, iy = y + 22, iw = w - 12, ih = h - 50;
    const c = off('sg' + s.id, Math.round(iw), Math.round(ih)); const cg = c.getContext('2d');
    if (!st.init) { cg.fillStyle = '#ecebe3'; cg.fillRect(0, 0, iw, ih); for (let i = 0; i < 400; i++) { cg.fillStyle = `rgba(80,80,70,${rnd(0.05, 0.25)})`; cg.fillRect(rnd(iw), rnd(ih), 1, 1); } st.init = true; }
    // scroll down by speed px/s, new row at top
    const dy = Math.max(1, Math.round(p.speed * A.dt)); if (A.running) { cg.drawImage(c, 0, dy); }
    for (let xx = 0; xx < iw; xx++) { const u = xx / iw; const f = 30 * Math.pow(10000 / 30, u); const v = clamp((specDbAt(f, false) + 95) / 70, 0, 1); cg.fillStyle = `rgba(70,90,150,${v * v * 0.5})`; cg.fillRect(xx, 0, 1, dy); cg.fillStyle = '#ecebe3'; cg.globalAlpha = 0.35; cg.fillRect(xx, 0, 1, dy); cg.globalAlpha = 1; }
    if (rnd() < 0.3) { cg.fillStyle = 'rgba(60,60,50,.4)'; cg.fillRect(rnd(iw), rnd(ih), 1.5, 1.5); }
    g.drawImage(c, ix, iy);
    // dotted guide verticals
    g.strokeStyle = 'rgba(120,120,110,.35)'; g.setLineDash([1, 3]); [50, 100, 200, 500, 1000, 2000, 5000].forEach(f => { const xx = ix + Math.log(f / 30) / Math.log(10000 / 30) * iw; g.beginPath(); g.moveTo(xx, iy); g.lineTo(xx, iy + ih); g.stroke(); }); g.setLineDash([]);
    // labels
    const top2 = [...Array(12).keys()].map(i => [i, A.chroma[i]]).sort((a, b) => b[1] - a[1]).slice(0, 2);
    monoText(g, `${NOTE_NAMES[top2[0][0]]}2 ${Math.round(65 * Math.pow(2, top2[0][0] / 12))}`, x + 14, y + 15, 6, T.ink, 600); monoText(g, `${NOTE_NAMES[top2[1][0]]}4 ${Math.round(261 * Math.pow(2, top2[1][0] / 12))}`, x + w * 0.55, y + 15, 6, T.ink, 600);
    monoText(g, `SPECTROGRAPH  EXP 1/30 S  ${A.fmtTime(A.t)}`, x + 8, y + h - 18, 4.8, T.ink);
    ['50', '100', '200', '500', '1k', '2k', '5k'].forEach((l, i) => { const f = [50, 100, 200, 500, 1000, 2000, 5000][i]; monoText(g, l, ix + Math.log(f / 30) / Math.log(10000 / 30) * iw, y + h - 8, 4.8, T.ink, 400, 'center'); });
  }
};

// ---------------------------------------------------------------- ARCS (note connection arcs)
SECTIONS.arcs = {
  label: '아크 (노트 연결 곡선)', group: '데이터',
  defaults: { title: 'Sample', color: '#4a62d0' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#e6e7f0', brackets: false });
    g.save(); clipTo(g, s, 1); monoText(g, p.title, x + 8, y + 10, 5, T.ink);
    st.arcs = st.arcs || []; const base = y + h - 30;
    const mx = m => x + 40 + ((m - 36) / 60) * (w - 80);
    for (const ht of A.newHits) { const ms = [...A.activeNotes.keys()]; const a = ms.length ? ms[Math.floor(rnd(ms.length))] : 60 + Math.floor(rnd(12)); const b = 60 + Math.floor(rnd(24)) - 6; st.arcs.push({ a, b, born: A.t, hgt: rnd(0.3, 1) * (h - 50), lab: A.midiName(b) }); }
    st.arcs = st.arcs.filter(q => A.t - q.born < 6).slice(-60);
    g.strokeStyle = '#3a3a48'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + 40, base); g.lineTo(x + w - 40, base); g.stroke();
    for (const q of st.arcs) { const age = (A.t - q.born) / 6; g.globalAlpha = 1 - age; g.strokeStyle = p.color; g.lineWidth = 0.7; const xa = mx(q.a), xb = mx(q.b); const cx = (xa + xb) / 2; g.beginPath(); g.moveTo(xa, base); g.bezierCurveTo(xa, base - q.hgt, xb, base - q.hgt, xb, base); g.stroke(); g.fillStyle = T.ink; monoText(g, q.lab, cx, base - q.hgt * 0.75 - 2, 4.5, T.ink, 400, 'center'); g.strokeStyle = 'rgba(60,60,80,.5)'; g.beginPath(); g.moveTo(xb, base); g.lineTo(xb, base - q.hgt * 0.75); g.stroke(); }
    g.globalAlpha = 1; [['', A.hitCount], ['', Math.round(clamp(A.rms * 300, 0, 99)) + '%'], ['', Math.round(clamp(A.bands.high * 900, 0, 99)) + '%']].forEach(([l, v], i) => monoText(g, String(v), x + 14 + i * 70, y + h - 8, 5, T.ink));
    g.restore();
  }
};

// ---------------------------------------------------------------- SPIRAL (oto)
SECTIONS.spiral = {
  label: '나선 입자 + 메타 정보 (oto)', group: '생성',
  defaults: { name: '261113 Piano House', no: 26, color1: '#2f9a9a', color2: '#2a2a30' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
    g.save(); clipTo(g, s, 1);
    const R = Math.min(w * 0.36, h * 0.42), cx = x + w * 0.55, cy = y + h * 0.5;
    g.strokeStyle = '#3a3a40'; g.lineWidth = 0.6; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([2, 3]); g.beginPath(); g.arc(cx, cy, R * 0.7, 0, 7); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(cx - R - 8, cy); g.lineTo(cx + R + 8, cy); g.moveTo(cx, cy - R - 8); g.lineTo(cx, cy + R + 14); g.stroke();
    const c = off('sp' + s.id, Math.round(w), Math.round(h)); const cg = c.getContext('2d'); if (!st.init || st.reset) { cg.clearRect(0, 0, w, h); st.init = true; st.reset = false; st.planets = []; }
    // deposit particles along spiral arms; amount follows level, arm by band
    const lx = cx - x, ly = cy - y; const n = Math.round(clamp(A.rms * 900, 0, 60));
    for (let i = 0; i < n; i++) { const arm = rnd() < A.bands.low / (A.bands.low + A.bands.high + 1e-6) ? 0 : 1; const th = rnd(0.2, 1) * Math.PI * 4.2; const r = (th / (Math.PI * 4.2)) * R * 0.95; const a = th + arm * Math.PI; const jitter = rnd(-1, 1) * (3 + r * 0.08); cg.fillStyle = arm ? p.color1 : p.color2; cg.globalAlpha = rnd(0.15, 0.6); cg.fillRect(lx + Math.cos(a) * r + jitter, ly + Math.sin(a) * r + jitter, 1.1, 1.1); }
    cg.globalAlpha = 1; g.drawImage(c, x, y);
    for (const ht of A.newHits) if (ht.band === 'LOW' && st.planets.length < 9) { const a = rnd(Math.PI * 2); st.planets.push({ a, r: R * (0.98 + rnd(0.06)), s: rnd(2, 4.5), teal: rnd() < 0.3 }); }
    st.planets.forEach(q => { g.fillStyle = q.teal ? p.color1 : '#26262c'; g.beginPath(); g.arc(cx + Math.cos(q.a) * q.r, cy + Math.sin(q.a) * q.r, q.s, 0, 7); g.fill(); });
    // meta text
    g.fillStyle = '#333'; g.font = `italic 9px ${T.serif}`; g.fillText(p.name, x + 10, y + 16);
    g.font = `italic 6.5px ${T.serif}`; [`tempo  ${Math.round(A.bpm)}`, `key  ${A.key}`, `loudness  ${A.lufsS > -69 ? A.lufsS.toFixed(1) : '—'} LUFS`, `bar  ${A.bar}  ·  beat  ${A.beat}`, `spiral  ·  no.  ${p.no}`].forEach((l, i) => g.fillText(l, x + 12, y + 30 + i * 9));
    const top = A.chroma.indexOf(Math.max(...A.chroma)); g.font = `italic 6.5px ${T.serif}`; g.fillText(`heart  ·  ${NOTE_NAMES[top]}1`, cx + R * 0.35, cy - R * 0.12);
    g.font = `italic 5.5px ${T.serif}`; g.fillText(`${A.peakL.toFixed(1)}  ·  ${A.peakR.toFixed(1)}`, cx + R * 0.55, cy + R + 8);
    g.restore();
  }
};

// ---------------------------------------------------------------- LINE DRAWING (generative pen)
SECTIONS.lineDrawing = {
  label: '선 드로잉 (생성 펜 선화)', group: '생성',
  defaults: { name: '261113 Piano House' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
    const c = off('ld' + s.id, Math.round(w), Math.round(h)); const cg = c.getContext('2d');
    if (!st.init) { cg.clearRect(0, 0, w, h); st.init = true; st.px = w * 0.5; st.py = h * 0.55; st.a = 0; st.circles = []; }
    if (A.running) {
      const steps = 3; for (let k = 0; k < steps; k++) { st.a += (A.bands.mid * 40 - A.bands.low * 25 + Math.sin(A.t * 0.7) * 0.2) * 0.12 + rnd(-0.08, 0.08); const sp = 0.6 + A.rms * 40; const nx = clamp(st.px + Math.cos(st.a) * sp, 10, w - 10), ny = clamp(st.py + Math.sin(st.a) * sp, 26, h - 10); if (nx <= 10 || nx >= w - 10 || ny <= 26 || ny >= h - 10) st.a += Math.PI * 0.7; cg.strokeStyle = 'rgba(40,40,44,.55)'; cg.lineWidth = 0.7; cg.beginPath(); cg.moveTo(st.px, st.py); cg.lineTo(nx, ny); cg.stroke(); st.px = nx; st.py = ny; }
      for (const ht of A.newHits) if (ht.band !== 'HIGH' && rnd() < 0.3) { cg.strokeStyle = 'rgba(90,90,96,.35)'; cg.lineWidth = 0.5; cg.beginPath(); cg.arc(st.px + rnd(-30, 30), st.py + rnd(-20, 20), rnd(8, 28), 0, 7); cg.stroke(); }
      if (A.barTick) { cg.strokeStyle = 'rgba(120,120,130,.3)'; cg.beginPath(); cg.moveTo(rnd(w), rnd(26, h)); cg.lineTo(rnd(w), rnd(26, h)); cg.stroke(); cg.fillStyle = '#222'; cg.beginPath(); cg.arc(st.px, st.py, 1.6, 0, 7); cg.fill(); }
    }
    g.drawImage(c, x, y);
    g.fillStyle = '#333'; g.font = `italic 8px ${T.serif}`; g.fillText(p.name, x + 10, y + 14); g.font = `italic 5.5px ${T.serif}`; g.fillText(`${Math.round(A.bpm)} bpm · ${A.key}`, x + 10, y + 22); g.fillText(`${A.hitCount} phrases · drawn`, x + 10, y + 29);
  }
};

// ---------------------------------------------------------------- POLAR DIAL
SECTIONS.polarDial = {
  label: '원형 다이얼 (마디·박·옥타브 링)', group: '데이터',
  defaults: { color: '#3f57c8' },
  draw(g, s) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
    g.save(); clipTo(g, s, 1);
    const cx = x + w * 0.5, cy = y + h * 0.5, R = Math.min(w, h) * 0.4;
    g.fillStyle = T.blue; g.beginPath(); g.arc(x + 12, y + 12, 2.2, 0, 7); g.fill(); monoText(g, String(A.hitCount % 100), x + 18, y + 15, 7, T.ink, 700);
    g.strokeStyle = '#c7c9d2'; g.lineWidth = 0.6; [1, 0.82, 0.64, 0.46].forEach(k => { g.beginPath(); g.arc(cx, cy, R * k, 0, 7); g.stroke(); });
    ['C5', 'C4', 'C3', 'C2'].forEach((l, i) => monoText(g, l, cx + 2, cy - R * [0.9, 0.73, 0.55, 0.37][i], 5.5, T.inkSoft));
    [['1', 0], ['2', 1], ['3', 2], ['4', 3]].forEach(([l, k]) => { const a = -Math.PI / 2 + k * Math.PI / 2; monoText(g, l, cx + Math.cos(a) * (R + 9), cy + Math.sin(a) * (R + 9) + 2, 6, T.ink, 400, 'center'); g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2)); g.lineTo(cx + Math.cos(a) * (R + 5), cy + Math.sin(a) * (R + 5)); g.stroke(); });
    const ang = -Math.PI / 2 + A.barFrac * Math.PI * 2;
    // sweep wedge
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, R); grd.addColorStop(0, 'rgba(80,170,150,.0)'); grd.addColorStop(1, 'rgba(80,170,150,.28)');
    g.fillStyle = grd; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, ang - 0.9, ang); g.closePath(); g.fill();
    g.strokeStyle = '#2d5e55'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * R * 1.05, cy + Math.sin(ang) * R * 1.05); g.stroke();
    // notes as arcs on octave rings
    for (const nt of A.visibleNotes(A.t - 60 / A.bpm * 4 * A.barFrac, A.t)) { const oct = clamp(Math.floor(nt.midi / 12) - 2, 0, 3); const rr = R * (0.46 + oct * 0.18) + ((nt.midi % 12) / 12) * R * 0.17; const startBar = A.t - (60 / A.bpm) * 4 * A.barFrac; const a0 = -Math.PI / 2 + ((nt.t0 - startBar) / ((60 / A.bpm) * 4)) * Math.PI * 2; const a1 = -Math.PI / 2 + ((Math.min(nt.t1, A.t) - startBar) / ((60 / A.bpm) * 4)) * Math.PI * 2; g.strokeStyle = p.color; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, rr, Math.max(-Math.PI / 2, a0), Math.max(a0 + 0.03, a1)); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#9a9aa6'; g.lineWidth = 0.7; g.beginPath(); g.arc(cx, cy, R * 0.16, 0, 7); g.fill(); g.stroke();
    g.fillStyle = T.ink; g.font = `600 ${R * 0.17}px ${T.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(A.bar), cx, cy + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.restore();
  }
};

// ---------------------------------------------------------------- METERS (4 small graphs)
SECTIONS.meters = {
  label: '소형 미터 4종 (레벨·라인·막대·스코프)', group: '스펙트럼',
  defaults: {},
  draw(g, s, st) {
    const { x, y, w, h } = s; const n = 4, gap = 6, bh = (h - gap * (n - 1)) / n;
    for (let k = 0; k < n; k++) {
      const by = y + k * (bh + gap); g.fillStyle = '#f1f1f3'; g.strokeStyle = '#8f8f9a'; g.lineWidth = 0.8; g.fillRect(x, by, w, bh); g.strokeRect(x + 0.5, by + 0.5, w - 1, bh - 1);
      g.save(); g.beginPath(); g.rect(x + 2, by + 2, w - 4, bh - 4); g.clip();
      g.strokeStyle = '#d7d7de'; g.lineWidth = 0.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + i * w / 6, by); g.lineTo(x + i * w / 6, by + bh); g.stroke(); } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, by + i * bh / 4); g.lineTo(x + w, by + i * bh / 4); g.stroke(); }
      if (k === 0) { const hist = A.levelHist.slice(-120); hist.forEach(([t, db], i) => { const v = clamp((db + 60) / 60, 0, 1); const xx = x + 4 + i / 120 * (w - 8); g.fillStyle = i > hist.length - 40 ? '#bdbdc6' : '#1e1e24'; g.fillRect(xx, by + bh - 4 - v * (bh - 8), (w - 8) / 120 * 0.7, v * (bh - 8)); }); g.fillStyle = T.blue; g.fillRect(x + 4 + (hist.length - 40) / 120 * (w - 8), by + 2, 1.2, bh - 4); }
      if (k === 1) { st.l1 = st.l1 || []; st.l2 = st.l2 || []; st.l1.push(A.bands.mid); st.l2.push(A.bands.low); if (st.l1.length > 90) { st.l1.shift(); st.l2.shift(); } [[st.l2, '#9a9aa6', 0.7], [st.l1, T.blue, 1.2]].forEach(([arr, c, lw]) => { const mx = Math.max(...arr, 1e-6); g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); arr.forEach((v, i) => { const xx = x + 3 + i / 90 * (w - 6), yy = by + bh * 0.85 - v / mx * bh * 0.7; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }); g.stroke(); }); }
      if (k === 2) { const nb = 16; for (let i = 0; i < nb; i++) { const f = 40 * Math.pow(400, i / (nb - 1)); const v = clamp((specDbAt(f) + 90) / 65, 0, 1); const xx = x + 5 + i * (w - 10) / nb; g.fillStyle = i === Math.floor(nb * 0.45) ? T.blue : '#1e1e24'; g.fillRect(xx, by + bh - 3 - v * (bh - 10), (w - 10) / nb * 0.62, v * (bh - 10)); g.fillStyle = T.blue; g.fillRect(xx, by + bh - 6 - v * (bh - 10) - 4, (w - 10) / nb * 0.62, 1.2); } }
      if (k === 3) { const cx = x + w / 2, cy = by + bh / 2, r = Math.min(w, bh) * 0.4; g.strokeStyle = '#b5b5bf'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.moveTo(cx - r * 0.7, cy - r * 0.7); g.lineTo(cx + r * 0.7, cy + r * 0.7); g.moveTo(cx + r * 0.7, cy - r * 0.7); g.lineTo(cx - r * 0.7, cy + r * 0.7); g.stroke(); g.fillStyle = T.blueDeep; g.globalAlpha = 0.5; for (let i = 0; i < 2048; i += 4) { const l = A.waveL ? A.waveL[i] : 0, rr = A.waveR ? A.waveR[i] : 0; const m = (l + rr) * 0.707, sd = (l - rr) * 0.707; g.fillRect(cx + sd * r * 2.2, cy - m * r * 2.2, 1, 1); } g.globalAlpha = 1; }
      g.restore();
    }
  }
};

// ---------------------------------------------------------------- VERTICAL WAVE + neuron burst
SECTIONS.waveBurst = {
  label: '세로 파형 + 신경망 입자 폭발', group: '생성',
  defaults: { name: '261113 Piano House' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
    g.save(); clipTo(g, s, 1);
    const cx = x + w * 0.5, cy = y + h * 0.55;
    g.fillStyle = '#333'; g.font = `italic 6px ${T.serif}`; g.fillText(p.name, x + 8, y + 12); g.font = `italic 4.5px ${T.serif}`; [`tempo ${Math.round(A.bpm)}`, `key ${A.key}`, `loudness ${A.lufsS.toFixed(1)} LUFS`, `bar ${A.bar} · beat ${A.beat}`].forEach((l, i) => g.fillText(l, x + 9, y + 19 + i * 5.5));
    if (A.wave) { [['#7a9ad6', 0], ['#7fc0b8', 400]].forEach(([c, off0]) => { g.strokeStyle = c; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 512; i++) { const v = A.wave[(i * 4 + off0) % A.wave.length]; const yy = y + 8 + i / 512 * (h - 16); const xx = cx + v * w * 0.25; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }); }
    g.strokeStyle = '#3a3a40'; g.lineWidth = 0.5; g.setLineDash([1.5, 2.5]); g.beginPath(); g.arc(cx, cy, w * 0.32, 0, 7); g.stroke(); g.setLineDash([]);
    st.br = st.br || []; for (const ht of A.newHits) { const n = ht.band === 'LOW' ? 14 : 6; for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 2); st.br.push({ a, len: rnd(8, w * (ht.band === 'LOW' ? 0.42 : 0.25)), born: A.t, kink: rnd(-0.6, 0.6), teal: rnd() < 0.5 }); } }
    st.br = st.br.filter(b => A.t - b.born < 1.6).slice(-220);
    for (const b of st.br) { const age = (A.t - b.born) / 1.6; const L = b.len * Math.min(1, (A.t - b.born) * 6); g.globalAlpha = (1 - age) * 0.7; g.strokeStyle = b.teal ? '#3aa39a' : '#4a5ca8'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx, cy); const mx = cx + Math.cos(b.a) * L * 0.5, my = cy + Math.sin(b.a) * L * 0.5; g.lineTo(mx, my); g.lineTo(mx + Math.cos(b.a + b.kink) * L * 0.5, my + Math.sin(b.a + b.kink) * L * 0.5); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, 2 + A.bands.low * 20, 0, 7); g.fill();
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + A.t * 0.1; g.fillStyle = '#26262c'; g.beginPath(); g.arc(cx + Math.cos(a) * w * 0.36, cy + Math.sin(a) * w * 0.36, 1.6, 0, 7); g.fill(); }
    g.restore();
  }
};

// ---------------------------------------------------------------- HEX HEATMAP
SECTIONS.hexHeat = {
  label: '육각형 히트맵 (음역 누적)', group: '스펙트럼',
  defaults: { cols: 22, rows: 5 },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    st.heat = st.heat || new Float32Array(p.cols * p.rows);
    const r = Math.min(w / (p.cols * 1.75), h / (p.rows * 1.6));
    for (let c = 0; c < p.cols; c++) { const f = 50 * Math.pow(160, c / (p.cols - 1)); const v = clamp((specDbAt(f) + 85) / 60, 0, 1); for (let rr = 0; rr < p.rows; rr++) { const k = rr * p.cols + c; const target = v > (rr + 0.5) / p.rows * 0.9 ? 1 : 0; st.heat[k] = Math.max(st.heat[k] * 0.985, target * (0.6 + v * 0.4)); } }
    for (let rr = 0; rr < p.rows; rr++) for (let c = 0; c < p.cols; c++) { const hv = st.heat[rr * p.cols + c]; if (hv < 0.04) continue; const cx = x + r * 1.1 + c * r * 1.75 + (rr % 2) * r * 0.87, cy = y + h - r * 1.2 - rr * r * 1.5; const col = hv > 0.7 ? `rgba(40,80,200,${hv})` : `rgba(70,180,165,${hv * 0.9})`; g.save(); g.shadowColor = col; g.shadowBlur = 6; g.fillStyle = col; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const px = cx + Math.cos(a) * r * 0.9, py = cy + Math.sin(a) * r * 0.9; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); g.restore(); }
  }
};

// ---------------------------------------------------------------- PARTICLE SCATTER (ORBIT-C top right)
SECTIONS.scatter = {
  label: '파티클 산점도 (스펙트럼 구름)', group: '생성',
  defaults: { title: 'FIG. FIELD / SCATTER' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s);
    g.save(); clipTo(g, s, 1); const cx = x + w / 2, cy = y + h * 0.45, R = Math.min(w, h) * 0.32;
    st.pts = st.pts || [];
    const n = Math.round(clamp(A.rms * 500, 0, 40)); for (let i = 0; i < n; i++) { const f = 60 * Math.pow(200, rnd()); const e = specAt(f) * 25; const a = rnd(Math.PI * 2); const rr = R * Math.pow(rnd(), 0.6) * (0.4 + e); st.pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 1.25, born: A.t, s: rnd(0.6, 1.8) }); }
    st.pts = st.pts.filter(q => A.t - q.born < 2.5).slice(-1400);
    for (const q of st.pts) { const age = (A.t - q.born) / 2.5; g.fillStyle = `rgba(70,120,200,${(1 - age) * 0.7})`; g.fillRect(cx + q.x, cy + q.y, q.s, q.s); }
    g.strokeStyle = '#9a9aa6'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx - 6, cy); g.lineTo(cx + 6, cy); g.moveTo(cx, cy - 6); g.lineTo(cx, cy + 6); g.stroke();
    const fy = y + h - 22; [['RMS', A.rmsDb.toFixed(1)], ['PEAK', A.peakL.toFixed(1)], ['CENT', Math.round(A.specCentroid)], ['HITS', A.hitCount]].forEach(([l, v], i) => { monoText(g, l, x + 10 + i * (w - 20) / 4, fy, 5, T.inkSoft); monoText(g, String(v), x + 10 + i * (w - 20) / 4, fy + 9, 6.5, T.ink, 600); });
    g.restore();
  }
};

// ---------------------------------------------------------------- BLOB (blue star blob, ORBIT-C bottom left)
SECTIONS.blob = {
  label: '3D 블롭 (촉수형 파란 덩어리)', group: '생성',
  defaults: { bg: '#cfd9f5' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: p.bg, brackets: false });
    g.save(); clipTo(g, s, 1); const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) * 0.22;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7); grd.addColorStop(0, 'rgba(255,255,255,.7)'); grd.addColorStop(1, 'rgba(120,150,230,.25)'); g.fillStyle = grd; g.fillRect(x, y, w, h);
    st.sp = st.sp || Array.from({ length: 9 }, (_, i) => ({ a: i / 9 * Math.PI * 2 + rnd(0.3), len: 0, tw: rnd(0.5, 1.5) }));
    const lowE = clamp(A.bands.low * 12, 0, 1), hiE = clamp(A.bands.high * 40, 0, 1);
    for (const ht of A.newHits) if (ht.band === 'LOW') st.sp.forEach(q => q.len = Math.max(q.len, rnd(0.6, 1.4)));
    st.sp.forEach(q => q.len *= 0.94);
    for (let layer = 0; layer < 3; layer++) { g.fillStyle = ['rgba(40,60,170,.85)', 'rgba(70,100,210,.6)', 'rgba(160,180,240,.5)'][layer]; g.beginPath(); const N = 90; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 + A.t * 0.15 * (layer + 1); let r = R * (1 - layer * 0.18) * (1 + 0.12 * Math.sin(a * 5 + A.t * 2) * (0.3 + hiE)); st.sp.forEach(q => { const d = Math.atan2(Math.sin(a - q.a - A.t * 0.15), Math.cos(a - q.a - A.t * 0.15)); r += R * (q.len + lowE * 0.4) * 1.6 * Math.exp(-d * d * 60 * q.tw); }); const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.85; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); }
    for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(30,50,150,.5)'; g.fillRect(cx + rnd(-1, 1) * R * 2, cy + rnd(-1, 1) * R * 2, 1, 1); }
    monoText(g, 'FIG. ' + String(A.bar).padStart(2, '0'), x + 8, y + 12, 5, T.ink);
    g.restore();
  }
};

// ---------------------------------------------------------------- MULTI LINE GRAPH (ORBIT-C bottom right)
SECTIONS.lineGraphs = {
  label: '다중 라인 그래프 (대역별 에너지)', group: '스펙트럼',
  defaults: { title: '' },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { brackets: false });
    g.save(); clipTo(g, s, 1); const names = ['sub', 'low', 'lowmid', 'mid', 'high', 'air']; st.h = st.h || names.map(() => []);
    names.forEach((n, i) => { st.h[i].push(A.bands[n]); if (st.h[i].length > 150) st.h[i].shift(); });
    const lx = x + 34, lw = w - 50, rowH = (h - 24) / names.length;
    names.forEach((n, i) => { const yy = y + 14 + i * rowH; monoText(g, n.toUpperCase(), x + 8, yy + rowH * 0.6, 5, T.inkSoft); const arr = st.h[i]; const mx = Math.max(...arr, 1e-6); g.strokeStyle = i % 2 ? T.blue : '#5a6fd0'; g.lineWidth = 0.8; g.beginPath(); arr.forEach((v, k) => { const xx = lx + k / 150 * lw, y2 = yy + rowH * 0.85 - v / mx * rowH * 0.7; k ? g.lineTo(xx, y2) : g.moveTo(xx, y2); }); g.stroke(); g.strokeStyle = '#d4d4dc'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(lx, yy + rowH * 0.85); g.lineTo(lx + lw, yy + rowH * 0.85); g.stroke(); });
    g.strokeStyle = '#3a3a48'; g.beginPath(); g.moveTo(x + w - 14, y + 10); g.lineTo(x + w - 14, y + h - 10); g.stroke(); const vy = y + h - 10 - clamp(A.rms * 6, 0, 1) * (h - 20); g.fillStyle = T.blue; g.fillRect(x + w - 17, vy, 6, 1.5);
    g.restore();
  }
};

// ---------------------------------------------------------------- PLAYER BAR (oto)
SECTIONS.playerBar = {
  label: '재생바 + 로고 (oto)', group: '공통',
  defaults: { logo: 'oto', total: '' , frame: 'none'},
  draw(g, s) {
    const p = s.props; const { x, y, w, h } = s; const cy = y + h / 2;
    const dur = A.sourceKind === 'file' && A.el && isFinite(A.el.duration) ? A.el.duration : (parseFloat(p.total) || 60);
    g.strokeStyle = '#c5c5cc'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + w * 0.5, cy); g.stroke();
    g.strokeStyle = '#2a2a30'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + w * 0.5 * clamp(A.t / dur, 0, 1), cy); g.stroke();
    monoText(g, `${A.fmtTime(A.t, false).replace(/^0/, '')} / ${A.fmtTime(dur, false).replace(/^0/, '')}`, x + w * 0.56, cy + 3, 8, '#55555e');
    g.font = `700 13px ${T.sans}`; g.fillStyle = '#1c1c22'; g.textAlign = 'right'; g.fillText(p.logo, x + w - 6, cy + 5); g.textAlign = 'left'; g.fillStyle = T.blue; g.beginPath(); g.arc(x + w - 2, cy + 3.5, 1.8, 0, 7); g.fill();
  }
};

// ---------------------------------------------------------------- PLAIN TEXT / LABEL
SECTIONS.text = {
  label: '텍스트 라벨', group: '공통',
  defaults: { text: '01 VISUAL', size: 9, color: '#2a2a33', font: 'mono', frame: 'none', weight: 600 },
  draw(g, s) { const p = s.props; panelFrame(g, s); g.font = `${p.weight} ${p.size}px ${p.font === 'serif' ? T.serif : p.font === 'sans' ? T.sans : T.mono}`; g.fillStyle = p.color; g.textBaseline = 'top'; String(p.text).split('\n').forEach((l, i) => g.fillText(l, s.x + 6, s.y + 6 + i * p.size * 1.3)); g.textBaseline = 'alphabetic'; }
};

// ---------------------------------------------------------------- PROPERTY SCHEMA for the editor (which props are editable and how)
const PROP_UI = {
  brand: 'text', title: 'text', subtitle: 'text', showBpm: 'bool', rule: 'bool', frame: ['box', 'none'], brackets: 'bool', fill: 'color',
  src: 'image', glitch: [0, 1, 0.05], flash: 'bool', flashColor: 'color', lyric: 'textarea', lyricSize: [8, 60, 1], lyricColor: 'color', duotone: 'bool', zoomPulse: [0, 0.1, 0.005], rgb: 'bool',
  words: 'textarea', imgFrom: [0, 60, 0.5], color: 'color', max: [10, 400, 10], perspective: 'bool', boil: 'bool', bigWord: 'text',
  rows: [4, 24, 1], lo: [21, 100, 1], hi: [30, 108, 1], window: [2, 20, 0.5], playhead: [0, 1, 0.05], keys: 'bool',
  dot: [2, 12, 0.2], tint: 'color', speed: [5, 200, 5], name: 'text', no: [0, 999, 1], color1: 'color', color2: 'color',
  bpmFixed: [0, 240, 0.5],
  columns: ['5열 (NO·TIME·BAR·BAND·dB)', '3열 (NO·TIME·BAND)', '2열 (NO·BAND)'], hl: 'color',
  lyrics: 'textarea', lyricOrder: ['순서대로', '랜덤', 'LRC 타임코드'], lyricUnit: ['줄', '단어'], textScale: [0.5, 4, 0.1], lyricEvery: ['LOW 타격', '모든 타격', '마디'], noise: [0, 1, 0.05],
  cols: [6, 40, 1], logo: 'text', total: 'text', text: 'textarea', size: [5, 80, 1], font: ['mono', 'serif', 'sans'], weight: [100, 900, 100], bg: 'color',
};

// Korean labels for the property panel
const PROP_LABEL = {
  lyrics: '내 가사', lyricOrder: '가사 순서', lyricUnit: '가사 단위', lyricSize: '가사 크기', textScale: '글자 크기 배율', lyricEvery: '가사 나오는 때', noise: '잡음 글자 비율',
  words: '잡음 글자 목록', src: '이미지', imgFrom: '이미지 등장(초)', color: '색', max: '최대 글자 수', perspective: '원근 벽', boil: '선 떨림', flash: '반전 플래시', flashColor: '플래시 색', bigWord: '플래시 큰 글자',
  brand: '브랜드', title: '제목', subtitle: '부제', showBpm: 'BPM/시간 표시', rule: '밑줄', frame: '테두리', brackets: '코너 브래킷', fill: '배경색',
  glitch: '글리치 세기', lyric: '가사 글자', lyricColor: '가사 색', duotone: '듀오톤', zoomPulse: '킥 줌', rgb: 'RGB 분리',
  rows: '행 수', lo: '최저음(MIDI)', hi: '최고음(MIDI)', window: '보이는 시간(초)', playhead: '재생선 위치', keys: '건반 표시',
  dot: '망점 크기', tint: '색조', speed: '흐르는 속도', name: '이름', no: '번호', color1: '색 1', color2: '색 2', cols: '열 수',
  logo: '로고', bpmFixed: '표시 BPM 고정(0=자동)', columns: '열 구성', hl: '강조 색', total: '총 길이(초)', text: '글자', size: '크기', font: '글꼴', weight: '굵기', bg: '배경색',
};
