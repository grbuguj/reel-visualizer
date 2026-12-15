// ===== Photo panel: several images shown in order, switched on the beat, with the reference effect set =====
// Reference behaviour (DgLBjOxzKAs, DgtHgczzxmo, DgR1Q8Tz9Oi, Df8UwjnzxRq, DgkR374TLsX, DgFWALUTqRa):
//  - image swaps land 0–2 frames after an onset; hard cuts, sometimes through a pixel-stair mask (8 px blocks)
//  - per-scene treatment: colour / 1-bit threshold / blue duotone (#90a8fc) / inverted
//  - hit glitches: horizontal slices, vertical strip shuffle (20–60 px strips, each strip another image/offset),
//    horizontal smear, cyan pixel blocks, RGB split, 2 px scanlines
//  - title cards between photos (~22 frames = 0.73 s): "消えないで" vertical, "do you remember?" + big number,
//    text wallpaper ("i'll wait here." repeated), 圏外 / out of range, 終電 / the last train
//  - inversion flash on the first big hit (21 frames, #244854) with big vertical glyphs
//  - lyric typography with typing reveal, optional struck-through word and superscript "(maybe)"
//  - ink-spread: black 8 px block mask eating the photo (≈70 frames), ending on a silhouette
// ---- photo looks: key -> Korean label. 'soft' looks keep the photo alive; 'graphic' looks are bold reference-style ----
const PH_LOOKS = {
  color: '원본', film: '필름 (따뜻한 포트라)', fade: '바랜 필름', polaroid: '폴라로이드', bluehour: '블루아워', tealorange: '시네마 틸·오렌지',
  dreamy: '몽환 글로우', highkey: '하이키 (화사)', lowkey: '로우키 (어둡게)', trix: '흑백 필름 (그레인)', sepia: '세피아', cyanotype: '시아노타입',
  infrared: '적외선 (핑크)', crossproc: '크로스 프로세스', duo: '듀오톤', riso: '리소 2색 인쇄', halftone: '망점 인쇄', dither: '도트 디더', mono: '흑백 1-bit',
  thermal: '열화상', posterize: '포스터', invert: '반전',
};
const PH_SOFT = ['film', 'fade', 'polaroid', 'bluehour', 'tealorange', 'dreamy', 'highkey', 'lowkey', 'trix', 'sepia', 'cyanotype'];
const PH_GRAPHIC = ['duo', 'riso', 'halftone', 'dither', 'mono', 'infrared', 'crossproc', 'thermal', 'posterize', 'invert'];
const PH_MODES = Object.keys(PH_LOOKS);
const PH_SETS = { '원본 위주': null, '감성 필름 세트': PH_SOFT, '그래픽 세트': PH_GRAPHIC, '랜덤 (전부)': PH_MODES.slice(1), '랜덤': ['mono', 'duo', 'invert'] };
const phC = v => v < 0 ? 0 : v > 255 ? 255 : v;
const phLum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
const PH_LUT = new Map();
function phCurve(v, lift, gain, gamma) { // lifted blacks / soft whites, via cached 256-entry lookup
  const key = lift * 1e6 + gain * 1e3 + gamma; let L = PH_LUT.get(key);
  if (!L) { L = new Float32Array(256); for (let i = 0; i < 256; i++) L[i] = phC(lift + (gain - lift) * Math.pow(i / 255, gamma)); PH_LUT.set(key, L); }
  return L[v <= 0 ? 0 : v >= 255 ? 255 : v | 0];
}
function phGradMap(stops) { const lut = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const t = i / 255; let a = stops[0], b = stops[stops.length - 1]; for (let k = 0; k < stops.length - 1; k++) if (t >= stops[k][0] && t <= stops[k + 1][0]) { a = stops[k]; b = stops[k + 1]; break; } const u = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]); const ca = hexRgb(a[1]), cb = hexRgb(b[1]); for (let c = 0; c < 3; c++) lut[i * 3 + c] = ca[c] + (cb[c] - ca[c]) * u; } return lut; }
const PH_GM = {};
function phGM(name, stops) { return PH_GM[name] || (PH_GM[name] = phGradMap(stops)); }
function phGrain(d, amt, mono = true) { for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; if (mono) { d[i] = phC(d[i] + n); d[i + 1] = phC(d[i + 1] + n); d[i + 2] = phC(d[i + 2] + n); } else { d[i] = phC(d[i] + n); d[i + 1] = phC(d[i + 1] + (Math.random() - 0.5) * amt); d[i + 2] = phC(d[i + 2] + (Math.random() - 0.5) * amt); } } }
function phVignette(cg, w, h, a, col = '0,0,0') { const gr = cg.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${a})`); cg.fillStyle = gr; cg.fillRect(0, 0, w, h); }
function phGlow(cg, w, h, blur, alpha, op = 'screen') { const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(cg.canvas, 0, 0); cg.save(); cg.filter = `blur(${blur}px)`; cg.globalCompositeOperation = op; cg.globalAlpha = alpha; cg.drawImage(t, 0, 0); cg.restore(); }
function phTreat(cg, w, h, mode, duoColor, mix = 1) {
  if (mode === 'color' || !mode || mix <= 0) return;
  const S = Math.max(1, Math.min(w, h) / 360); // pixel-size scale for dots/grain
  // canvas-level looks (need drawing, not just pixel maps)
  if (mode === 'halftone' || mode === 'dither') {
    const src = cg.getImageData(0, 0, w, h).data; const orig = mix < 1 ? new Uint8ClampedArray(src) : null;
    if (mode === 'halftone') {
      const cell = Math.round(5 * S); cg.fillStyle = '#f1ede4'; cg.fillRect(0, 0, w, h); cg.fillStyle = '#1b2440';
      for (let yy = 0; yy < h + cell; yy += cell) for (let xx = (Math.floor(yy / cell) % 2) * cell / 2; xx < w + cell; xx += cell) {
        const px = Math.min(w - 1, xx | 0), py = Math.min(h - 1, yy | 0), o = (py * w + px) * 4; const dk = 1 - phLum(src[o], src[o + 1], src[o + 2]) / 255; const r = cell * 0.62 * Math.sqrt(dk);
        if (r > 0.3) { cg.beginPath(); cg.arc(xx, yy, r, 0, 6.283); cg.fill(); }
      }
    } else {
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; const px = Math.max(1, Math.round(1.5 * S)); const dark = hexRgb('#1d2340'), light = hexRgb('#ece6da');
      const id = cg.getImageData(0, 0, w, h), d = id.data;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const o = (yy * w + xx) * 4; const l = phLum(src[o], src[o + 1], src[o + 2]) / 255; const th = (B[((yy / px | 0) % 4) * 4 + ((xx / px | 0) % 4)] + 0.5) / 16; const c = l > th ? light : dark; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
      cg.putImageData(id, 0, 0);
    }
    if (orig) { const id = cg.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i++) if ((i & 3) !== 3) d[i] = orig[i] + (d[i] - orig[i]) * mix; cg.putImageData(id, 0, 0); }
    return;
  }
  const id = cg.getImageData(0, 0, w, h), d = id.data; const orig = new Uint8ClampedArray(d);
  const dc = hexRgb(duoColor || '#90a8fc');
  const gm = mode === 'thermal' ? phGM('thermal', [[0, '#0b0630'], [0.3, '#5a1a8c'], [0.55, '#d8344a'], [0.78, '#f7a21b'], [1, '#fffbe0']])
    : mode === 'cyanotype' ? phGM('cyano', [[0, '#0b2550'], [0.5, '#2a64a6'], [1, '#e9f0f2']])
      : mode === 'sepia' ? phGM('sepia', [[0, '#2a1d14'], [0.5, '#8c6a4a'], [1, '#f3e6cf']])
        : mode === 'trix' ? phGM('trix', [[0, '#0d0d0d'], [0.25, '#2b2b2b'], [0.7, '#c9c9c7'], [1, '#f4f4f2']]) : null;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2]; const l = phLum(r, g, b);
    switch (mode) {
      case 'mono': { const v = l > 118 ? 235 : 28; r = g = b = v; break; }
      case 'invert': r = 255 - r; g = 255 - g; b = 255 - b; break;
      case 'duo': { const k = l / 255; r = 60 + (dc[0] - 60) * k + (255 - dc[0]) * k * k * 0.5; g = 60 + (dc[1] - 60) * k + (255 - dc[1]) * k * k * 0.5; b = 72 + (dc[2] - 72) * k + (255 - dc[2]) * k * k * 0.5; break; }
      case 'film': r = phCurve(r * 1.04 + 6, 18, 248, 0.95); g = phCurve(g * 1.0 + 2, 16, 244, 0.97); b = phCurve(b * 0.9, 22, 232, 1.0); { const m = phLum(r, g, b); r = m + (r - m) * 0.9; g = m + (g - m) * 0.9; b = m + (b - m) * 0.88; } break;
      case 'fade': { const m = l; r = phCurve(m + (r - m) * 0.78, 30, 240, 1.0) + 4; g = phCurve(m + (g - m) * 0.78, 28, 238, 1.0); b = phCurve(m + (b - m) * 0.78, 34, 230, 1.0); break; }
      case 'polaroid': r = phCurve(r, 30, 246, 0.92) + 8; g = phCurve(g, 26, 240, 0.95) + 2; b = phCurve(b, 40, 226, 1.0) - 4; if (l < 90) { b += (90 - l) * 0.25; g += (90 - l) * 0.1; } break;
      case 'bluehour': { const m = l; r = phCurve(m + (r - m) * 0.6, 14, 230, 1.08) * 0.88; g = phCurve(m + (g - m) * 0.6, 18, 236, 1.05) * 0.97; b = phCurve(m + (b - m) * 0.6, 34, 250, 0.98) * 1.08 + 8; break; }
      case 'tealorange': { const k = l / 255; const sh = 1 - k; r = r * (0.82 + 0.3 * k) + 6; g = g * (0.95 + 0.04 * k) + sh * 10; b = b * (1.15 - 0.4 * k) + sh * 18; r = phCurve(r, 10, 248, 1.06); break; }
      case 'dreamy': r = phCurve(r, 24, 255, 0.85) + 4; g = phCurve(g, 22, 252, 0.87); b = phCurve(b, 30, 255, 0.86) + 6; break;
      case 'highkey': r = phCurve(r, 50, 255, 0.72); g = phCurve(g, 48, 255, 0.72); b = phCurve(b, 54, 255, 0.74); { const m = phLum(r, g, b); r = m + (r - m) * 0.75; g = m + (g - m) * 0.75; b = m + (b - m) * 0.75; } break;
      case 'lowkey': r = phCurve(r, 4, 210, 1.45); g = phCurve(g, 4, 206, 1.45); b = phCurve(b, 8, 214, 1.4); break;
      case 'infrared': { const nr = phC(g * 1.25 + 30), ng = phC(r * 0.55 + b * 0.25), nb = phC(b * 0.9 + g * 0.35); r = nr; g = ng; b = nb; r = phCurve(r, 20, 255, 0.9); break; }
      case 'crossproc': r = phCurve(r, 10, 255, 0.85); g = phCurve(g, 0, 255, 0.95) * 1.04; b = phCurve(b, 60, 200, 1.1); break;
      case 'riso': {
        const w4 = w * 4, j = Math.min(d.length - 4, i + Math.round(3 * S) * 4 + Math.round(2 * S) * w4); const l2 = phLum(orig[j], orig[j + 1], orig[j + 2]);
        const a = Math.pow(1 - l / 255, 0.9), bb = Math.pow(1 - l2 / 255, 1.6); // pink ink from this pixel, blue ink misregistered
        r = 242 * (1 - a * 0.0) * (1 - bb * 1.0); g = 238 * (1 - a * 0.72) * (1 - bb * 0.53); b = 228 * (1 - a * 0.31) * (1 - bb * 0.25);
        break;
      }
      case 'posterize': { const q = v => Math.round(v / 255 * 4) / 4 * 255; r = q(r); g = q(g); b = q(b); break; }
      default: if (gm) { const k = (l | 0) * 3; r = gm[k]; g = gm[k + 1]; b = gm[k + 2]; }
    }
    if (gm && mode !== 'thermal') { const k = (Math.min(255, Math.max(0, l)) | 0) * 3; r = gm[k]; g = gm[k + 1]; b = gm[k + 2]; }
    d[i] = phC(r); d[i + 1] = phC(g); d[i + 2] = phC(b);
  }
  if (mode === 'thermal') for (let i = 0; i < d.length; i += 4) { const k = (phLum(orig[i], orig[i + 1], orig[i + 2]) | 0) * 3; d[i] = gm[k]; d[i + 1] = gm[k + 1]; d[i + 2] = gm[k + 2]; }
  // texture
  const grain = { film: 12, fade: 10, polaroid: 10, trix: 20, sepia: 18, cyanotype: 14, riso: 22, bluehour: 10, lowkey: 12, crossproc: 10, infrared: 10 }[mode];
  if (grain) phGrain(d, grain, mode !== 'film' && mode !== 'polaroid');
  if (mix < 1) for (let i = 0; i < d.length; i++) if ((i & 3) !== 3) d[i] = orig[i] + (d[i] - orig[i]) * mix;
  cg.putImageData(id, 0, 0);
  // light & lens
  const m = Math.min(1, mix);
  if (mode === 'film') { phGlow(cg, w, h, 10 * S, 0.18 * m); phVignette(cg, w, h, 0.28 * m); }
  if (mode === 'polaroid') phVignette(cg, w, h, 0.22 * m, '40,20,10');
  if (mode === 'dreamy') { phGlow(cg, w, h, 14 * S, 0.55 * m); phVignette(cg, w, h, 0.12 * m, '255,240,250'); }
  if (mode === 'highkey') phGlow(cg, w, h, 12 * S, 0.3 * m);
  if (mode === 'lowkey' || mode === 'trix' || mode === 'bluehour') phVignette(cg, w, h, 0.38 * m);
  if (mode === 'tealorange') phVignette(cg, w, h, 0.25 * m);
}
// draw a 2x scene canvas using base-unit coordinates (3-, 5- and 9-argument forms)
function phDI(g, im, ...a) { const k = im._k || 1; if (a.length === 2) return g.drawImage(im, a[0], a[1], im.width / k, im.height / k); if (a.length === 8) return g.drawImage(im, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]); return g.drawImage(im, ...a); }
// ================= photo mixing effects =================
function phMakeShatter(from, t0) {
  const cols = 5, rows = 8, P = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const edge = i === 0 || j === 0 || i === cols || j === rows; P.push([(i + (edge ? 0 : rnd(-0.4, 0.4))) / cols, (j + (edge ? 0 : rnd(-0.4, 0.4))) / rows]); }
  const sh = []; const at = (i, j) => P[j * (cols + 1) + i];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); const tris = rnd() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]; for (const t of tris) { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3; sh.push({ t, cx, cy, vx: (cx - 0.5) * rnd(0.6, 1.6), vy: (cy - 0.45) * rnd(0.6, 1.6) + rnd(0.1, 0.5), vr: rnd(-1.6, 1.6), delay: rnd(0, 0.12) }); } }
  return { from, start: t0, dur: 0.55, sh };
}
function phMix(g, s, st, p, list, img, x, y, w, h) {
  const amt = p.mixAmt ?? 0.6; if (amt <= 0) { st.mx = []; st.shatter = null; return; }
  const beat = 60 / Math.max(60, A.bpm || 120);
  const imgsIdx = list.map((l, i) => l.kind === 'img' ? i : -1).filter(i => i >= 0);
  const cachedIdx = imgsIdx.filter(i => st.cache && st.cache.has(list[i].key) && i !== st.idx);
  const pickAlt = () => { const pool = cachedIdx.length ? cachedIdx : imgsIdx; return pool[Math.floor(rnd(pool.length))]; };
  const sceneOf = i => phCached(st, list[i]); // cache only: a mix effect must never stall the frame
  st.mx = st.mx || [];
  // triggers
  const kinds = []; if (p.fxMosaic) kinds.push('mosaic'); if (p.fxTear) kinds.push('tear'); if (p.fxDouble) kinds.push('double'); if (p.fxMelt) kinds.push('melt');
  if (p.fxMask) kinds.push('mask'); if (p.fxMirror) kinds.push('mirror'); if (p.fxMosh) kinds.push('mosh'); if (p.fxCrop) kinds.push('crop'); if (p.fxDroste) kinds.push('droste');
  if (kinds.length && A.running) for (const ht of A.newHits) {
    if (st.mx.length >= 2) break;
    const strong = A.bigHit || ht.strength > 1.6;
    if (rnd() > amt * (strong ? 0.9 : 0.35)) continue;
    const kind = kinds[Math.floor(rnd(kinds.length))];
    const dur = { mosaic: rnd(0.15, 0.4), tear: rnd(0.1, 0.22), double: beat * rnd(1, 2), melt: rnd(0.3, 0.6), mask: rnd(0.35, 0.7), mirror: beat * rnd(1, 2), mosh: rnd(0.25, 0.5), crop: beat * rnd(0.5, 1), droste: rnd(0.3, 0.5) }[kind];
    st.mx.push({ kind, start: A.t, dur, seed: Math.floor(rnd(1e6)), alt: pickAlt(), alt2: pickAlt(), v: Math.floor(rnd(4)) });
  }
  st.mx = st.mx.filter(f => A.t - f.start < f.dur);
  for (const f of st.mx) {
    const k = (A.t - f.start) / f.dur, alt = sceneOf(f.alt) || img, alt2 = sceneOf(f.alt2) || img;
    const R = hashRand(f.seed + Math.floor((A.t - f.start) / 0.06) * 7919); // re-rolls every 60 ms -> stutter
    const R0 = hashRand(f.seed);
    g.save();
    switch (f.kind) {
      case 'mosaic': { // collage of tiles from several pictures, aligned or shuffled
        const cols = [2, 3, 4][f.v % 3], rows = [3, 4, 6][Math.floor(R0() * 3)], tw = w / cols, th = h / rows;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const r = R(); const src = r < 0.4 ? img : r < 0.75 ? alt : alt2; const shuffle = R() < 0.35;
          const sx = shuffle ? Math.floor(R() * cols) * tw : i * tw, sy = shuffle ? Math.floor(R() * rows) * th : j * th;
          phDI(g, src, sx, sy, tw, th, x + i * tw, y + j * th, tw, th);
          if (R() < 0.15) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(x + i * tw, y + j * th, tw, th); g.globalCompositeOperation = 'source-over'; }
        }
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1; for (let i = 1; i < cols; i++) { g.beginPath(); g.moveTo(x + i * tw, y); g.lineTo(x + i * tw, y + h); g.stroke(); } for (let j = 1; j < rows; j++) { g.beginPath(); g.moveTo(x, y + j * th); g.lineTo(x + w, y + j * th); g.stroke(); }
        break;
      }
      case 'tear': { // horizontal bands alternate pictures with big offsets
        let yy = 0; while (yy < h) { const bh = 3 + R() * 46; const src = R() < 0.5 ? alt : img; const dx = (R() - 0.5) * w * 0.6; phDI(g, src, 0, Math.min(yy, h - 1), w, Math.min(bh, h - yy), x + dx, y + yy, w, Math.min(bh, h - yy)); if (R() < 0.12) { g.fillStyle = R() < 0.5 ? '#ff2a6d' : '#2ad8ff'; g.globalAlpha = 0.5; g.fillRect(x, y + yy, w, Math.min(bh, 6)); g.globalAlpha = 1; } yy += bh; }
        break;
      }
      case 'double': { // double exposure: second picture blended over, slowly drifting
        const ops = ['screen', 'multiply', 'difference', 'luminosity']; g.globalCompositeOperation = ops[f.v]; g.globalAlpha = 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.2));
        const z = 1.08 + k * 0.12; phDI(g, alt, x - (z - 1) * w / 2 + (R0() - 0.5) * 30 * k, y - (z - 1) * h / 2, w * z, h * z);
        break;
      }
      case 'melt': { // columns dragged down from a scan row (pixel-sort look)
        const n = 6 + Math.floor(R0() * 10);
        for (let i = 0; i < n; i++) { const cx = R0() * w, cw = 3 + R0() * 34, y0 = h * (0.15 + R0() * 0.6), len = (h - y0) * Math.min(1, k * 1.6) * (0.4 + R0() * 0.6); const src = R0() < 0.3 ? alt : img; phDI(g, src, Math.min(cx, w - cw), y0, cw, 1, x + cx, y + y0, cw, len); }
        break;
      }
      case 'mask': { // another picture through a growing shape window
        const cx = x + w * (0.25 + R0() * 0.5), cy = y + h * (0.25 + R0() * 0.5), e = 1 - Math.pow(1 - Math.min(1, k * 1.4), 3), rr = Math.max(w, h) * (0.15 + 0.45 * e);
        g.beginPath();
        if (f.v === 0) g.arc(cx, cy, rr, 0, Math.PI * 2);
        else if (f.v === 1) { g.moveTo(cx, cy - rr); g.lineTo(cx + rr, cy); g.lineTo(cx, cy + rr); g.lineTo(cx - rr, cy); g.closePath(); }
        else if (f.v === 2) g.rect(x, cy - rr * 0.35, w, rr * 0.7);
        else g.rect(cx - rr * 0.5, y, rr, h);
        g.save(); g.clip(); phDI(g, alt, x, y, w, h); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
        break;
      }
      case 'mirror': { // left half folded onto the right (or quad)
        g.save(); g.translate(x + w, y); g.scale(-1, 1); phDI(g, img, 0, 0, w / 2, h, 0, 0, w / 2, h); g.restore();
        if (f.v >= 2) { g.save(); g.translate(x, y + h); g.scale(1, -1); phDI(g, g.canvas === img ? img : img, 0, 0, w, h / 2, 0, 0, w, h / 2); g.restore(); }
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
        break;
      }
      case 'mosh': { // 16 px blocks pulled from the other picture, drifting
        const B = 16, dx = Math.round(k * 40 * (R0() - 0.5)), dy = Math.round(k * 60 * R0());
        const RB = hashRand(f.seed + 3);
        for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { if (RB() > 0.32) continue; const src = RB() < 0.6 ? alt : img; const sx = Math.min(w - B, Math.max(0, bx + dx + (RB() - 0.5) * 60)), sy = Math.min(h - B, Math.max(0, by + dy)); phDI(g, src, sx, sy, B, B, x + bx, y + by, B, B); }
        break;
      }
      case 'crop': { // hard punch-in on a region, with corner marks
        const zw = w * (0.35 + R0() * 0.25), zh = zw * h / w, sx = R0() * (w - zw), sy = R0() * (h - zh);
        phDI(g, R0() < 0.3 ? alt : img, sx, sy, zw, zh, x, y, w, h);
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; const m = 10, L = 18; for (const [ax, ay, sxn, syn] of [[x + m, y + m, 1, 1], [x + w - m, y + m, -1, 1], [x + m, y + h - m, 1, -1], [x + w - m, y + h - m, -1, -1]]) { g.beginPath(); g.moveTo(ax, ay + L * syn); g.lineTo(ax, ay); g.lineTo(ax + L * sxn, ay); g.stroke(); }
        g.fillStyle = '#fff'; g.font = `600 8px ${T.mono}`; g.fillText(`CROP ×${(w / zw).toFixed(1)}  ${Math.round(sx)},${Math.round(sy)}`, x + m + 4, y + h - m - 6);
        break;
      }
      case 'droste': { // picture inside picture inside picture
        const n = 5; for (let i = 1; i <= n; i++) { const z = Math.pow(0.78, i) * (1 + k * 0.28); const ww = w * z, hh = h * z; const xx = x + (w - ww) / 2, yy = y + (h - hh) / 2; phDI(g, i % 2 ? alt : img, xx, yy, ww, hh); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(xx, yy, ww, hh); }
        break;
      }
    }
    g.restore();
  }
  // shatter transition: previous picture breaks into flying shards over the new one
  if (st.shatter) {
    const sh = st.shatter, k = (A.t - sh.start) / sh.dur, old = sceneOf(sh.from);
    if (k >= 1 || !old) st.shatter = null; else {
      for (const t of sh.sh) {
        const kk = Math.max(0, (k - t.delay) / (1 - t.delay)), e = kk * kk; const ox = t.vx * e * w * 0.9, oy = t.vy * e * h * 0.9 + e * e * h * 0.4;
        g.save(); g.globalAlpha = 1 - Math.max(0, (kk - 0.6) / 0.4);
        const cx = x + t.cx * w, cy = y + t.cy * h; g.translate(cx + ox, cy + oy); g.rotate(t.vr * e); g.translate(-cx, -cy);
        g.beginPath(); g.moveTo(x + t.t[0][0] * w, y + t.t[0][1] * h); g.lineTo(x + t.t[1][0] * w, y + t.t[1][1] * h); g.lineTo(x + t.t[2][0] * w, y + t.t[2][1] * h); g.closePath();
        g.save(); g.clip(); { const xs = t.t.map(q => q[0] * w), ys = t.t.map(q => q[1] * h); const bx = Math.max(0, Math.min(...xs) - 1), by = Math.max(0, Math.min(...ys) - 1), bw = Math.min(w, Math.max(...xs) + 1) - bx, bh = Math.min(h, Math.max(...ys) + 1) - by; if (bw > 0 && bh > 0) phDI(g, old, bx, by, bw, bh, x + bx, y + by, bw, bh); } g.restore();
        if (kk < 0.5) { g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - kk * 2)})`; g.lineWidth = 0.8; g.stroke(); }
        g.restore();
      }
    }
  }
}
function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// ===== background scene builder: photo looks are processed in a Web Worker (OffscreenCanvas) so cuts never stall =====
let PH_W = null, PH_WID = 0; const PH_WCB = new Map();
function phWorkerSrc() {
  return `const PH_LUT = new Map(); const PH_GM = {};
const phC = ${phC}; const phLum = ${phLum};
${hexRgb}
${phCurve}
${phGradMap}
${phGM}
${phGrain}
${phVignette}
${phTreat}
function phGlow(cg, w, h, blur, alpha, op = 'screen') { const t = new OffscreenCanvas(w, h); t.getContext('2d').drawImage(cg.canvas, 0, 0); cg.save(); cg.filter = 'blur(' + blur + 'px)'; cg.globalCompositeOperation = op; cg.globalAlpha = alpha; cg.drawImage(t, 0, 0); cg.restore(); }
onmessage = e => { const { id, bmp, W, H, K, zoom, ox, oy, mode, duo, mix } = e.data; try {
  const c = new OffscreenCanvas(W, H); const cg = c.getContext('2d', { willReadFrequently: true }); cg.scale(K, K);
  const w = W / K, h = H / K, sc = Math.max(w / bmp.width, h / bmp.height) * (1 + zoom), dw = bmp.width * sc, dh = bmp.height * sc;
  cg.drawImage(bmp, (w - dw) / 2 + ox, (h - dh) / 2 + oy, dw, dh); bmp.close();
  cg.setTransform(1, 0, 0, 1, 0, 0); phTreat(cg, W, H, mode, duo, mix);
  const out = c.transferToImageBitmap(); postMessage({ id, out }, [out]);
} catch (err) { postMessage({ id, err: String(err) }); } };`;
}
function phWorker() {
  if (PH_W === false) return null; if (PH_W) return PH_W;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') throw new Error('no offscreen');
    PH_W = new Worker(URL.createObjectURL(new Blob([phWorkerSrc()], { type: 'text/javascript' })));
    PH_W.onmessage = e => { const cb = PH_WCB.get(e.data.id); PH_WCB.delete(e.data.id); if (cb) cb(e.data); };
    PH_W.onerror = () => { PH_W = false; for (const cb of PH_WCB.values()) cb({}); PH_WCB.clear(); };
  } catch (e) { PH_W = false; }
  return PH_W || null;
}
const phCacheCap = st => Math.min(80, Math.max(40, (st.list ? st.list.length : 0) + 6));
// queue every picture of the list to the worker (2 in flight), nearest-upcoming first
function phWarm(s, st, w, h) {
  const wk = phWorker(); if (!wk || !st.list || !st.list.length) return false;
  st.cache = st.cache || new Map(); st.busy = st.busy || new Set(); st.warmN = st.warmN || 0;
  const n = st.list.length, base = (st.idx || 0) % n;
  while (st.warmN < 2) {
    if (s.props.order === '랜덤' && !(st.bag && st.bag.length)) { st.bag = st.list.map((_, i) => i).filter(i => i !== st.idx); for (let i = st.bag.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [st.bag[i], st.bag[j]] = [st.bag[j], st.bag[i]]; } }
    const ord = s.props.order === '랜덤' ? [st.idx || 0, ...st.bag, ...st.list.map((_, i) => i)] : st.list.map((_, o) => (base + o) % n);
    let next = null; for (const oi of ord) { if (next) break; const sc = st.list[oi]; if (sc.kind === 'img' && !st.cache.has(sc.key) && !st.busy.has(sc.key) && getImg(sc.src)) next = sc; }
    if (!next || st.cache.size >= phCacheCap(st)) break;
    const sig = st.sig, key = next.key, K = 2, W = Math.round(w * K), H = Math.round(h * K), im = getImg(next.src);
    st.busy.add(key); st.warmN++;
    const done = () => { st.warmN--; st.busy.delete(key); };
    createImageBitmap(im).then(bmp => {
      const id = ++PH_WID;
      PH_WCB.set(id, r => { done(); if (r.out && st.sig === sig) { r.out._k = K; st.cache.set(key, r.out); } });
      wk.postMessage({ id, bmp, W, H, K, zoom: next.zoom || 0, ox: next.ox || 0, oy: next.oy || 0, mode: next.mode, duo: s.props.duoColor, mix: s.props.treatMix ?? 1 }, [bmp]);
    }).catch(done);
  }
  return true;
}
const phReady = (st, sc) => !!sc && (sc.kind !== 'img' || (st.cache && st.cache.has(sc.key)));
const phCached = (st, sc) => sc && st.cache ? st.cache.get(sc.key) || null : null;
// render one "scene" (image with treatment, or a title card) into an offscreen canvas, cached per scene
function phScene(s, st, scene, w, h) {
  const key = 'phs' + s.id + '_' + scene.key;
  st.cache = st.cache || new Map();
  if (st.cache.has(scene.key)) return st.cache.get(scene.key);
  const K = 2; const c = document.createElement('canvas'); c.width = Math.round(w * K); c.height = Math.round(h * K); c._k = K; const cg = c.getContext('2d'); cg.scale(K, K);
  if (scene.kind === 'img') {
    const im = getImg(scene.src); if (!im) return null;
    drawCover(cg, im, 0, 0, w, h, 1 + (scene.zoom || 0), scene.ox || 0, scene.oy || 0);
    cg.setTransform(1, 0, 0, 1, 0, 0); phTreat(cg, c.width, c.height, scene.mode, s.props.duoColor, s.props.treatMix ?? 1);
  } else if (scene.bgSrc) {
    const im = getImg(scene.bgSrc); if (!im) return null;
    drawCover(cg, im, 0, 0, w, h, 1.04, 0, 0); drawCard(cg, w, h, scene, s.props, true);
  } else drawCard(cg, w, h, scene, s.props);
  st.cache.set(scene.key, c); if (st.cache.size > phCacheCap(st)) st.cache.delete(st.cache.keys().next().value);
  return c;
}
function drawCard(cg, w, h, sc, p, onImg = false) {
  const [big, small] = sc.text.split('|').map(t => (t || '').trim());
  const style = sc.style;
  const bg = style === 'dark' ? (p.flashColor || '#244854') : style === 'black' ? '#0d0d10' : style === 'blue' ? '#2f3fa8' : '#f3f3f1';
  const fg = style === 'light' && onImg !== 'text' ? '#111114' : '#f2f4f4';
  if (onImg === 'text') { // text only, over the live photo: soft shadow for legibility
    cg.shadowColor = 'rgba(0,0,0,.55)'; cg.shadowBlur = 10; cg.shadowOffsetY = 1;
  } else if (onImg) { // tint the picture so the text reads, keep the photo visible
    const gr = cg.createLinearGradient(0, 0, 0, h); const a = style === 'light' ? 0.42 : 0.5;
    cg.globalAlpha = a; cg.fillStyle = style === 'wall' ? '#0d0d10' : bg; cg.fillRect(0, 0, w, h); cg.globalAlpha = 1;
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, style === 'light' ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.35)'); cg.fillStyle = gr; cg.fillRect(0, 0, w, h);
  } else { cg.fillStyle = bg; cg.fillRect(0, 0, w, h); }
  const cjk = /[぀-ヿ㐀-鿿가-힯]/.test(big) && big.length <= 8;
  if (style === 'wall') { // repeated text wallpaper
    if (!onImg) { cg.fillStyle = '#0d0d10'; cg.fillRect(0, 0, w, h); } cg.fillStyle = onImg === 'text' ? 'rgba(240,240,240,.75)' : '#e8e8e8'; cg.font = `500 ${Math.max(9, w / 22)}px "Courier New",monospace`;
    const lh = Math.max(11, w / 18); for (let y = lh, k = 0; y < h + lh; y += lh, k++) cg.fillText((big + '  ').repeat(8), -((k * 37) % 80), y);
    return;
  }
  cg.fillStyle = fg;
  if (cjk) { // vertical glyphs, right side
    const sz = Math.min(w * 0.3, h / (big.length + 1.2)); cg.font = `900 ${sz}px "Pretendard","Malgun Gothic","Yu Gothic",sans-serif`; cg.textAlign = 'center';
    [...big].forEach((ch, i) => cg.fillText(ch, w * 0.68, h * 0.12 + (i + 1) * sz * 1.05)); cg.textAlign = 'left';
  } else {
    const sz = Math.max(14, Math.min(w * 0.13, 64)); cg.font = `800 ${sz}px "Pretendard","Malgun Gothic",sans-serif`;
    wrapText(cg, big, w * 0.08, h * 0.45, w * 0.84, sz * 1.08);
  }
  if (small) { cg.font = `500 ${Math.max(8, w * 0.035)}px "Courier New",monospace`; cg.fillStyle = style === 'light' ? '#444' : 'rgba(240,244,244,.85)'; small.split('/').forEach((l, i) => cg.fillText(l.trim(), w * 0.08, h * 0.12 + i * Math.max(10, w * 0.045))); }
  cg.font = `500 ${Math.max(7, w * 0.03)}px "Courier New",monospace`; cg.fillStyle = style === 'light' ? '#666' : 'rgba(240,244,244,.6)'; cg.fillText('T+' + A.fmtTime(A.t), w * 0.08, h - 12);
}
function wrapText(cg, text, x, y, maxW, lh) { const words = text.split(/\s+/); let line = '', yy = y; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (cg.measureText(t).width > maxW && line) { cg.fillText(line, x, yy); line = wd; yy += lh; } else line = t; } if (line) cg.fillText(line, x, yy); }

SECTIONS.photo = {
  label: '사진 슬라이드 (여러 장·타격 전환·효과·카드·가사)', group: '이미지',
  defaults: {
    srcs: [], advance: 'LOW 타격', hold: 0.6, order: '순서대로',
    modes: '원본 위주', treatMix: 0.7, duoColor: '#90a8fc',
    fxStair: true, fxSlice: true, fxStrips: true, fxSmear: true, fxBlocks: true, fxRgb: true, fxScan: true, fxInk: true, glitch: 0.6,
    mixAmt: 0.6, fxShatter: true, fxMosaic: true, fxTear: true, fxDouble: true, fxMelt: true, fxMask: true, fxMirror: true, fxMosh: true, fxCrop: true, fxDroste: true,
    cards: '消えないで | don\'t disappear / きえないで\ndo you remember? | 02\ni\'ll wait here. | wall\n圏外 | out of range\n終電 | the last train', cardEvery: 4, cardMax: 2, cardGap: 12, flashMax: 2, flashGap: 12, cardOnImage: true, flashOnImage: true,
    flash: true, flashColor: '#244854', bigWord: 'NOT-だ', bigWordMode: '시작할 때 (제목)', bigWordSec: 2, bigWordDir: '세로', bigX: 0.7, bigY: 0.1, bigScale: 1, bigColor: '#eef3f3',
    lyrics: '', lyricSize: 26, lyricColor: '#ffffff', lyricPlace: '랜덤 위치', lyricTiming: '마디마다', lyricPick: '랜덤', lyricMax: 3, lyricBurst: 1, lyricEvery: 1, lyricLife: 0, lyricX: 0.03, lyricY: 0.58, cardX: 0.5, cardY: 0.5, typing: true, strike: true,
    zoomPulse: 0.02, brackets: false,
  },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: '#dfe5eb' });
    g.save(); clipTo(g, s, 1);
    const srcs = (p.srcs && p.srcs.length ? p.srcs : (p.src ? [p.src] : []));
    const cards = (p.cards || '').split('\n').map(t => t.trim()).filter(Boolean);
    // ---- build playlist: images in order, a card after every `cardEvery` images ----
    const sig = srcs.length + '|' + cards.join('§') + '|' + p.cardEvery + '|' + p.modes + '|' + p.order + '|' + p.treatMix + '|' + p.cardOnImage;
    if (st.sig !== sig) {
      st.sig = sig; st.cache = new Map(); st.list = []; let ci = 0;
      srcs.forEach((src, i) => {
        const inv = Object.fromEntries(Object.entries(PH_LOOKS).map(([k, v]) => [v, k])); const legacy = { '흑백 1-bit': 'mono', '듀오톤': 'duo', '반전': 'invert', '원본': 'color' };
        const set = PH_SETS[p.modes]; const pickFrom = a => a[Math.floor(rnd(a.length))];
        const mode = p.modes === '원본 위주' ? (i === 0 || rnd() < 0.6 ? 'color' : pickFrom(PH_SOFT)) : set ? (i === 0 && p.modes === '랜덤' ? 'color' : pickFrom(set)) : (inv[p.modes] || legacy[p.modes] || 'color');
        st.list.push({ kind: 'img', src, mode, key: 'i' + i + mode, zoom: rnd(0, 0.08), ox: rnd(-10, 10), oy: rnd(-10, 10) });
        if (!p.cardOnImage && cards.length && p.cardEvery > 0 && (i + 1) % p.cardEvery === 0) { const t = cards[ci++ % cards.length]; const style = /\|\s*wall\s*$/i.test(t) ? 'wall' : ['dark', 'black', 'light', 'blue'][ci % 4]; st.list.push({ kind: 'card', text: t.replace(/\|\s*wall\s*$/i, ''), style, key: 'c' + ci, bgSrc: p.cardOnImage ? srcs[(i + 1) % srcs.length] : null }); }
      });
      if (!srcs.length && cards.length) cards.forEach((t, i) => st.list.push({ kind: 'card', text: t.replace(/\|\s*wall\s*$/i, ''), style: /\|\s*wall\s*$/i.test(t) ? 'wall' : ['dark', 'black', 'light', 'blue'][i % 4], key: 'c' + i }));
      st.idx = p.order === '랜덤' && st.list.length ? Math.floor(rnd(st.list.length)) : 0; st.bag = []; st.lastSwap = -9; st.trans = null;
    }
    const list = st.list;
    // ---- advance on the chosen trigger ----
    const trigHit = A.newHits.find(ht => p.advance === '모든 타격' || (p.advance === 'LOW 타격' && ht.band === 'LOW'));
    const trig = (p.advance === '마디' && A.barTick) || (p.advance === '2마디' && A.barTick && A.bar % 2 === 1) || (p.advance.endsWith('초') && A.t - st.lastSwap >= parseFloat(p.advance)) || !!trigHit;
    const cur = list[st.idx % Math.max(1, list.length)];
    const hold = cur && cur.kind === 'card' ? 0.73 : p.hold; // reference cards stay ~22 frames
    if (list.length > 1 && trig && A.running && A.t - st.lastSwap >= hold) {
      const prev = st.idx;
      if (p.order === '랜덤') { // shuffle bag: every picture once per round in random order, no back-to-back repeat
        st.bag = (st.bag || []).filter(i => i < list.length);
        if (!st.bag.length) { st.bag = list.map((_, i) => i).filter(i => i !== prev); for (let i = st.bag.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [st.bag[i], st.bag[j]] = [st.bag[j], st.bag[i]]; } }
        const bi = PH_W ? st.bag.findIndex(i => phReady(st, list[i])) : 0;
        st.idx = st.bag.splice(bi >= 0 ? bi : 0, 1)[0]; // nothing ready yet: take it anyway (one-off sync build) rather than sticking on one photo
      } else { st.idx = (st.idx + 1) % list.length; if (st.idx === prev) st.idx = (st.idx + 1) % list.length; }
      if (p.order !== '랜덤' && PH_W && !phReady(st, list[st.idx])) { let j = st.idx, n = 0; while (n++ < list.length && (!phReady(st, list[j]) || j === prev)) j = (j + 1) % list.length; if (phReady(st, list[j]) && j !== prev) st.idx = j; }
      // title cards: at most cardMax per song, at least cardGap seconds apart (0 = no limit)
      if (list[st.idx] && list[st.idx].kind === 'card') {
        const maxC = p.cardMax ?? 2, gap = p.cardGap ?? 12, over = (maxC > 0 && (st.cardCount || 0) >= maxC) || A.t - (st.lastCard ?? -1e9) < gap;
        if (over && list.some(l => l.kind === 'img')) { let n = 0; while (list[st.idx].kind === 'card' && n++ < list.length) st.idx = (st.idx + 1) % list.length; }
        else { st.cardCount = (st.cardCount || 0) + 1; st.lastCard = A.t; }
      }
      st.lastSwap = A.t;
      if (p.cardOnImage && cards.length && p.cardEvery > 0) {
        st.swapN = (st.swapN || 0) + 1;
        const maxC = p.cardMax ?? 2, gap = p.cardGap ?? 12;
        if (st.swapN % p.cardEvery === 0 && (maxC <= 0 || (st.cardCount || 0) < maxC) && A.t - (st.lastCard ?? -1e9) >= gap) {
          const ci = st.cardI = ((st.cardI ?? -1) + 1) % cards.length; const t = cards[ci];
          st.cardOv = { text: t.replace(/\|\s*wall\s*$/i, ''), style: /\|\s*wall\s*$/i.test(t) ? 'wall' : 'text', start: A.t };
          st.cardCount = (st.cardCount || 0) + 1; st.lastCard = A.t;
        }
      }
      if (p.fxShatter && list[prev] && list[prev].kind === 'img' && rnd() < p.mixAmt * 0.45) st.shatter = phMakeShatter(prev, A.t);
      else if (p.fxStair && rnd() < 0.35) st.trans = { from: prev, start: A.t, dur: 0.2, seed: Math.floor(rnd(1e6)) };
      if (p.fxInk && rnd() < 0.08) st.ink = { start: A.t, dur: 2.3, seed: Math.floor(rnd(1e6)) };
    }
    const scene = list.length ? list[st.idx % list.length] : null;
    const img = scene ? phScene(s, st, scene, w, h) : null;
    // pre-render the next scene between frames so the beat cut itself doesn't stall
    if (!phWarm(s, st, w, h)) {
      if (list.length > 1 && !st.pre && p.order !== '랜덤') { const nx = list[(st.idx + 1) % list.length]; if (nx && !(st.cache && st.cache.has(nx.key))) { st.pre = true; (window.requestIdleCallback || setTimeout)(() => { try { phScene(s, st, nx, w, h); } catch (e) { } st.pre = false; }); } }
    }
    const zoom = 1 + p.zoomPulse * clamp(A.bands.low * 8, 0, 1);
    if (img) phDI(g, img, x - (zoom - 1) * w / 2, y - (zoom - 1) * h / 2, w * zoom, h * zoom);
    else { monoText(g, '이미지를 넣어 주세요 (여러 장 가능)', x + 10, y + 20, 8, '#8a8a96'); }
    // ---- pixel-stair transition (old scene eaten by 8 px blocks along a diagonal) ----
    if (st.trans && img) {
      const tr = st.trans, k = (A.t - tr.start) / tr.dur; const old = phCached(st, list[tr.from]);
      if (k >= 1 || !old) st.trans = null; else { const B = 8, R = hashRand(tr.seed); g.save(); g.beginPath(); for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const thr = (bx / w * 0.6 + by / h * 0.4) + (R() - 0.5) * 0.25; if (thr > k) g.rect(x + bx, y + by, Math.min(B, w - bx), Math.min(B, h - by)); } g.clip(); phDI(g, old, x, y, w, h); g.restore(); }
    }
    // ---- hit glitches ----
    st.fx = st.fx || [];
    for (const ht of A.newHits) {
      if (ht.strength < 1.2 || rnd() > p.glitch) continue;
      const pick = []; if (p.fxSlice) pick.push('slice'); if (p.fxStrips) pick.push('strips'); if (p.fxSmear) pick.push('smear'); if (p.fxBlocks) pick.push('blocks');
      if (!pick.length) break; const kind = pick[Math.floor(rnd(pick.length))];
      st.fx.push({ kind, until: A.t + (kind === 'strips' ? rnd(0.07, 0.14) : rnd(0.05, 0.2)), seed: Math.floor(rnd(1e6)), y0: rnd(h), alt: Math.floor(rnd(list.length)) });
    }
    st.fx = st.fx.filter(f => f.until > A.t);
    if (img) for (const f of st.fx) {
      const R = hashRand(f.seed);
      if (f.kind === 'slice') { const n = 2 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { const sy = R() * h, sh = 3 + R() * 34, dx = (R() - 0.5) * w * 0.5 * p.glitch; phDI(g, img, 0, sy, w, sh, x + dx, y + sy, w, sh); } }
      if (f.kind === 'strips') { const alt = phCached(st, list[f.alt]) || img; let sx = 0; while (sx < w) { const sw = 20 + R() * 40; const src = R() < 0.5 ? alt : img; if (src) phDI(g, src, Math.min(w - 1, sx + (R() - 0.5) * 60), 0, sw, h, x + sx, y, sw, h); sx += sw; } }
      if (f.kind === 'smear') { const sy = f.y0, sh = 6 + R() * 40; phDI(g, img, w * 0.3, sy, 4, sh, x, y + sy, w, sh); }
      if (f.kind === 'blocks') { g.fillStyle = '#3fd0e0'; const n = 3 + Math.floor(R() * 8); for (let i = 0; i < n; i++) { const bw = 8 * (1 + Math.floor(R() * 5)), bh = 8 * (1 + Math.floor(R() * 3)); g.globalAlpha = 0.55 + R() * 0.4; g.fillRect(x + Math.floor(R() * w / 8) * 8, y + Math.floor(R() * h / 8) * 8, bw, bh); } g.globalAlpha = 1; }
    }
    // ---- photo mixing: cut / break / blend with the other pictures ----
    if (img && scene.kind === 'img') phMix(g, s, st, p, list, img, x, y, w, h);
    // ---- RGB split on strong flux ----
    const split = p.fxRgb && img ? clamp(A.flux.ALL * 30 * p.glitch, 0, 6) : 0;
    if (split > 0.8) { g.globalAlpha = 0.45; g.globalCompositeOperation = 'screen'; phDI(g, img, x + split, y); g.globalCompositeOperation = 'multiply'; phDI(g, img, x - split, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // ---- ink spread (8 px black blocks grow over ~2.3 s, then recede) ----
    if (st.ink) {
      const k = (A.t - st.ink.start) / st.ink.dur; if (k >= 1) st.ink = null; else {
        const cov = k < 0.75 ? k / 0.75 : 1 - (k - 0.75) / 0.25; const B = 8, R = hashRand(st.ink.seed); g.fillStyle = '#0b0b0d';
        for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const n = R() * 0.35 + (Math.abs(bx / w - 0.5) + Math.abs(by / h - 0.6)) * 0.65; if (n < cov * 0.9) g.fillRect(x + bx, y + by, B, B); }
      }
    }
    // ---- inversion flash on big hits (first one guaranteed, later ones 30%) ----
    st.flashUntil = st.flashUntil || 0;
    // ---- title card as text over the current photo (fades in/out, ~1.2 s) ----
    if (st.cardOv) {
      const u = (A.t - st.cardOv.start) / 1.2;
      if (u >= 1 || u < 0) st.cardOv = null; else {
        g.save(); g.globalAlpha = Math.min(1, u / 0.08, (1 - u) / 0.15); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
        g.translate(((p.cardX ?? 0.5) - 0.5) * w, ((p.cardY ?? 0.5) - 0.5) * h); drawCard(g, w, h, st.cardOv, p, 'text'); g.restore();
      }
    }
    // song restarted / seeked back -> counters reset
    if (A.t < (st.lastSeenT ?? 0) - 1) { st.swapN = 0; st.cardOv = null; st.cardCount = 0; st.flashCount = 0; st.lastCard = st.lastFlash = undefined; st.didFlash = false; } st.lastSeenT = A.t;
    // flash: first big hit always, then 30% — but at most flashMax per song, flashGap seconds apart (0 = no limit)
    { const maxF = p.flashMax ?? 2, gapF = p.flashGap ?? 12; const ok = (maxF <= 0 || (st.flashCount || 0) < maxF) && A.t - (st.lastFlash ?? -1e9) >= gapF;
      if ((p.bigWordMode || '시작할 때 (제목)') === '큰 타격 때' && p.flash && A.bigHit && ok && (!st.didFlash || rnd() < 0.3)) { st.flashUntil = A.t + 0.7; st.didFlash = true; st.flashCount = (st.flashCount || 0) + 1; st.lastFlash = A.t; } }
    // ---- big word: title at the start (default) or flash on a big hit ----
    {
      const startMode = (p.bigWordMode || '시작할 때 (제목)') !== '큰 타격 때';
      let a = 0;
      if (startMode) { const sec = p.bigWordSec ?? 2; if (p.flash && A.running && A.t < sec + 0.45) a = Math.max(0, Math.min(1, A.t / 0.25, (sec + 0.45 - A.t) / 0.45)); }
      else if (A.t < st.flashUntil) {
        if (!(p.flashOnImage && img)) { g.fillStyle = p.flashColor; g.fillRect(x, y, w, h); }
        if (img && !p.flashOnImage) { g.globalCompositeOperation = 'difference'; g.globalAlpha = 0.85; phDI(g, img, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        a = p.flashOnImage ? Math.max(0, Math.min(1, (st.flashUntil - A.t) / 0.15, (0.7 - (st.flashUntil - A.t)) / 0.06 + 0.2)) : 1;
      }
      if (a > 0 && p.bigWord && !(scene && scene.kind === 'card')) {
        g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.fillStyle = p.bigColor || '#eef3f3';
        const chars = [...p.bigWord], bx = x + w * (p.bigX ?? 0.7), by = y + h * (p.bigY ?? 0.1), k = p.bigScale ?? 1;
        if ((p.bigWordDir || '세로') === '세로') {
          const sz = Math.min(w * 0.3, h / (chars.length + 1)) * k; g.font = `900 ${sz}px ${T.sans}`; g.textAlign = 'center';
          chars.forEach((ch, i) => g.fillText(ch, bx, by + (i + 1) * sz * 1.02));
        } else {
          let sz = Math.min(h * 0.16, w * 0.9 / Math.max(1, chars.length * 0.62)) * k; g.font = `900 ${sz}px ${T.sans}`; const tw = g.measureText(p.bigWord).width; if (tw > w * 0.92) { sz *= w * 0.92 / tw; g.font = `900 ${sz}px ${T.sans}`; }
          g.textAlign = 'center'; g.fillText(p.bigWord, bx, by + sz);
        }
        g.textAlign = 'left'; g.restore();
        if (!startMode) monoText(g, 'NOT YET  /  T+' + A.fmtTime(A.t), x + 10, y + h - 12, 7, '#cfe3e3');
      }
    }

    // ---- lyrics ----
    const randomPlace = (p.lyricPlace || '랜덤 위치') === '랜덤 위치';
    const lines = (p.lyrics || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length && !randomPlace) {
      if (st.lyLast !== st.lastSwap) { st.lyLast = st.lastSwap; st.lyI = (p.lyricPick || '랜덤') === '랜덤' && lines.length > 1 ? (() => { let k; do { k = Math.floor(rnd(lines.length)); } while (k === st.lyI); return k; })() : (st.lyI === undefined ? 0 : st.lyI + 1) % lines.length; st.lyStart = A.t; st.lyStrike = p.strike && rnd() < 0.3; }
      const raw = lines[st.lyI || 0]; const shown = p.typing ? raw.slice(0, Math.floor((A.t - (st.lyStart || 0)) * 28) + 1) : raw;
      g.font = `800 ${p.lyricSize}px ${T.sans}`; g.fillStyle = p.lyricColor; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5;
      const parts = shown.split('/').map(t => t.trim()); const ly0 = y + h * (p.lyricY ?? 0.58); const lx = x + w * (p.lyricX ?? 0.03);
      parts.forEach((t, i) => { const yy = ly0 + i * p.lyricSize * 1.1; g.fillText(t, lx, yy); if (st.lyStrike && i === parts.length - 1 && t.length > 2 && shown.length === raw.length) { const words = t.split(' '); const last = words[words.length - 1]; const pre = g.measureText(words.slice(0, -1).join(' ') + (words.length > 1 ? ' ' : '')).width; const lw = g.measureText(last).width; g.fillRect(lx + pre, yy - p.lyricSize * 0.33, lw, 2); monoText(g, '(maybe)', x + 16 + pre + lw, yy - p.lyricSize * 0.7, p.lyricSize * 0.32, p.lyricColor); } });
      g.shadowBlur = 0;
    }
    // random place: each line appears somewhere new, drifts a little, fades out (lines overlap briefly)
    if (lines.length && randomPlace) {
      const beat = 60 / Math.max(60, A.bpm || 120);
      const per = { '사진 넘길 때': null, '마디마다': beat * 4, '2마디마다': beat * 8, '박자마다': beat, '2초': 2, '3초': 3, '직접 (초)': Math.max(0.05, p.lyricEvery ?? 1) }[p.lyricTiming || '마디마다'] ?? beat * 4;
      const due = per === null ? st.lyLast !== st.lastSwap : A.t - (st.lyT ?? -1e9) >= per;
      st.lyItems = st.lyItems || [];
      if (A.t < (st.lyT ?? 0) - 1) { st.lyItems = []; st.lyT = undefined; st.lyI = undefined; }
      if (A.running && due) {
        st.lyLast = st.lastSwap; st.lyT = A.t;
        const nMax = Math.max(1, Math.min(10, Math.round(p.lyricMax ?? 3))); const burst = Math.max(1, Math.min(5, Math.round(p.lyricBurst ?? 1)));
        const life = (p.lyricLife > 0 ? p.lyricLife : (per || 1.6) * Math.ceil(nMax / burst) + 0.4);
        for (let b = 0; b < burst; b++) {
          if ((p.lyricPick || '랜덤') === '랜덤' && lines.length > 1) { // random line, not one already on screen or just shown
            const onScr = new Set(st.lyItems.filter(it => A.t - it.start < it.life).map(it => it.text)); let cand = lines.map((_, i) => i).filter(i => !onScr.has(lines[i]) && i !== st.lyI); if (!cand.length) cand = lines.map((_, i) => i).filter(i => i !== st.lyI);
            st.lyI = cand[Math.floor(rnd(cand.length))];
          } else st.lyI = st.lyI === undefined ? 0 : (st.lyI + 1) % lines.length;
          // pick the spot farthest from lines still on screen (each line gets its own place)
          const alive = st.lyItems.filter(it => A.t - it.start < it.life - 0.7); let px = 0.5, py = 0.5, best = -1;
          for (let t = 0; t < 24; t++) { const cx = rnd(0.08, 0.92), cy = rnd(0.12, 0.88); const d = alive.length ? Math.min(...alive.map(it => Math.abs(cy - it.y) * 3 + Math.abs(cx - it.x) * 0.4)) : 1; if (d > best) { best = d; px = cx; py = cy; } }
          st.lyItems.push({ text: lines[st.lyI], x: px, y: py, align: px < 0.38 ? 'left' : px > 0.62 ? 'right' : 'center', k: rnd(0.85, 1.25), start: A.t + b * 0.08, life, dx: rnd(-6, 6), dy: rnd(-10, -3) });
        }
        // too many on screen: oldest ones fade out fast instead of vanishing
        const live = st.lyItems.filter(it => !it.kill && A.t - it.start < it.life); for (let q = 0; q < live.length - nMax; q++) { const it = live[q]; it.kill = true; const el = A.t - it.start; it.life = Math.min(it.life, el + 0.35); }
        while (st.lyItems.length > 20) st.lyItems.shift();
      }
      st.lyItems = st.lyItems.filter(it => A.t - it.start < it.life);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      for (const it of st.lyItems) {
        if (A.t < it.start) continue; const u = (A.t - it.start) / it.life, fin = Math.min(1, (A.t - it.start) / 0.45), fout = Math.min(1, (it.life - (A.t - it.start)) / (it.kill ? 0.35 : 0.7));
        const a = Math.max(0, Math.min(fin * fin * (3 - 2 * fin), fout)); if (a <= 0) continue;
        const sz = p.lyricSize * it.k; g.font = `800 ${sz}px ${T.sans}`;
        const shown = p.typing ? it.text.slice(0, Math.floor((A.t - it.start) * 22) + 1) : it.text;
        const parts = shown.split('/').map(t => t.trim()).filter(Boolean);
        const lh = sz * 1.15, maxW = Math.max(...[...it.text.split('/')].map(t => g.measureText(t.trim()).width), 1);
        let ax = x + w * it.x, ay = y + h * it.y + it.dy * u * 3 - (parts.length - 1) * lh / 2;
        const half = maxW / 2; ax = it.align === 'left' ? Math.min(ax, x + w - 10 - maxW) : it.align === 'right' ? Math.max(ax, x + 10 + maxW) : Math.min(Math.max(ax, x + 10 + half), x + w - 10 - half);
        ax += it.dx * u;
        g.globalAlpha = a; g.fillStyle = p.lyricColor; g.textAlign = it.align; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8;
        parts.forEach((t, i) => g.fillText(t, ax, ay + i * lh + (1 - fin) * 6));
      }
      g.restore(); g.textAlign = 'left'; g.globalAlpha = 1; g.shadowBlur = 0;
    }
    // ---- scanlines (2 px period) ----
    if (p.fxScan && img) { g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = 0; yy < h; yy += 2) g.fillRect(x, y + yy, w, 1); }
    g.restore();
  }
};
Object.assign(PROP_UI, {
  srcs: 'images', advance: ['LOW 타격', '모든 타격', '마디', '2마디', '1초', '2초', '4초'], hold: [0.1, 5, 0.1], order: ['순서대로', '랜덤'],
  modes: ['원본 위주', '감성 필름 세트', '그래픽 세트', '랜덤 (전부)', '랜덤', ...Object.values(PH_LOOKS)], treatMix: [0, 1, 0.05], duoColor: 'color',
  mixAmt: [0, 1, 0.05], fxShatter: 'bool', fxMosaic: 'bool', fxTear: 'bool', fxDouble: 'bool', fxMelt: 'bool', fxMask: 'bool', fxMirror: 'bool', fxMosh: 'bool', fxCrop: 'bool', fxDroste: 'bool', fxStair: 'bool', fxSlice: 'bool', fxStrips: 'bool', fxSmear: 'bool', fxBlocks: 'bool', fxRgb: 'bool', fxScan: 'bool', fxInk: 'bool',
  cards: 'textarea', bigWordMode: ['시작할 때 (제목)', '큰 타격 때'], bigWordSec: [0.5, 8, 0.1], bigWordDir: ['세로', '가로'], bigX: [0, 1, 0.01], bigY: [0, 1, 0.01], bigScale: [0.3, 2, 0.05], bigColor: 'color', lyricPlace: ['랜덤 위치', '고정 위치'], lyricPick: ['랜덤', '순서대로'], lyricMax: [1, 10, 1], lyricBurst: [1, 5, 1], lyricEvery: [0.1, 10, 0.1], lyricLife: [0, 20, 0.1], lyricTiming: ['마디마다', '2마디마다', '박자마다', '2초', '3초', '직접 (초)', '사진 넘길 때'], lyricX: [0, 1, 0.01], lyricY: [0, 1, 0.01], cardX: [0, 1, 0.01], cardY: [0, 1, 0.01], cardEvery: [0, 20, 1], cardMax: [0, 20, 1], cardGap: [0, 60, 1], flashMax: [0, 20, 1], flashGap: [0, 60, 1], cardOnImage: 'bool', flashOnImage: 'bool', typing: 'bool', strike: 'bool',
});
Object.assign(PROP_LABEL, {
  srcs: '이미지들', advance: '넘기는 때', hold: '최소 유지(초)', order: '넘기는 순서', modes: '이미지 색 처리', treatMix: '색 처리 세기 (0=원본)', duoColor: '듀오톤 색',
  mixAmt: '섞기·부수기 세기', fxShatter: '유리처럼 부서지며 전환', fxMosaic: '사진 모자이크 콜라주', fxTear: '가로로 찢어 섞기', fxDouble: '이중 노출 겹치기',
  fxMelt: '세로로 녹아내리기', fxMask: '도형 창으로 다른 사진', fxMirror: '거울 대칭', fxMosh: '데이터모시 블록', fxCrop: '확 잘라 클로즈업', fxDroste: '액자 속 액자 반복',
  fxStair: '계단 픽셀 전환', fxSlice: '가로 슬라이스', fxStrips: '세로 띠 섞기', fxSmear: '가로 번짐', fxBlocks: '청록 블록', fxRgb: 'RGB 분리', fxScan: '스캔라인', fxInk: '잉크 번짐',
  cards: '타이틀 카드', bigWordMode: '큰 글자 나오는 때', bigWordSec: '시작 큰 글자 보이는 시간(초)', bigWordDir: '큰 글자 방향', bigX: '큰 글자 가로 위치', bigY: '큰 글자 세로 위치', bigScale: '큰 글자 크기', bigColor: '큰 글자 색', lyricPlace: '가사 위치 방식', lyricPick: '가사 줄 고르는 순서', lyricMax: '화면에 최대 몇 줄', lyricBurst: '한 번에 뜨는 줄 수', lyricEvery: '뜨는 간격(초) — 「직접」일 때', lyricLife: '한 줄 머무는 시간(초, 0=자동)', lyricTiming: '가사 바뀌는 때', lyricX: '가사 가로 위치 (고정일 때)', lyricY: '가사 세로 위치 (고정일 때)', cardX: '카드 가로 위치', cardY: '카드 세로 위치', cardEvery: '카드 간격(장)', cardMax: '카드 최대 횟수 (0=제한 없음)', cardGap: '카드 사이 최소 초', flashMax: '플래시 최대 횟수 (0=제한 없음)', flashGap: '플래시 사이 최소 초', cardOnImage: '카드 글자만 사진 위에', flashOnImage: '플래시 글자만 사진 위에', typing: '타자 효과', strike: '취소선 단어', lyrics: '가사·문구 (한 줄에 하나)',
});
