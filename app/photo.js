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
// ================= smooth motion (premium) =================
const phE = {
  io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  expoOut: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  expoIO: t => t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
};
// one scene with slow Ken Burns drift + kick + optional crop zoom; (dx,dy) shift, sc = extra scale. Never shows the panel edge.
function phDrawScene(g, p, o, x, y, w, h, dx, dy, sc, crop) {
  const kb = p.kenBurns ?? 0.5, sd = (o.sc && o.sc.kb) || { dx: 0, dy: 0, z: 1 };
  const prog = Math.min(1, o.age / 9), m = kb * 0.09;
  let z = (1 + m * (sd.z > 0 ? prog : 1 - prog) + m * 0.15) * sc;
  let fx = 0.5 + sd.dx * kb * 0.04 * prog, fy = 0.5 + sd.dy * kb * 0.04 * prog;
  if (crop && crop.amt > 0) { z *= 1 + crop.amt * (crop.zoom - 1); fx += (crop.fx - fx) * crop.amt; fy += (crop.fy - fy) * crop.amt; }
  z = Math.max(1, z); const ww = w * z, hh = h * z;
  const px = x + w * 0.5 - ww * fx, py = y + h * 0.5 - hh * fy;
  phDI(g, o.im, dx + Math.min(x, Math.max(x + w - ww, px)), dy + Math.min(y, Math.max(y + h - hh, py)), ww, hh);
}
function phTransition(g, p, tr, from, to, x, y, w, h, kickZ, crop) {
  const k = clamp((A.t - tr.start) / tr.dur, 0, 1); const sc = 1 + kickZ;
  const [ux, uy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][tr.dir];
  switch (tr.type) {
    case 'fade':
      phDrawScene(g, p, from, x, y, w, h, 0, 0, sc, null);
      g.globalAlpha = phE.io(k); phDrawScene(g, p, to, x, y, w, h, 0, 0, sc * (1 + 0.07 * (1 - phE.expoOut(k))), crop); g.globalAlpha = 1; break;
    case 'push': {
      const e = phE.expoIO(k);
      phDrawScene(g, p, from, x, y, w, h, -ux * e * w * 0.3, -uy * e * h * 0.3, sc, null);
      g.fillStyle = `rgba(0,0,0,${0.35 * e})`; g.fillRect(x, y, w, h);
      const nx = ux * (1 - e) * w, ny = uy * (1 - e) * h;
      g.save(); g.beginPath(); g.rect(x + nx, y + ny, w, h); g.clip(); phDrawScene(g, p, to, x, y, w, h, nx, ny, sc, crop); g.restore();
      break;
    }
    case 'slices': {
      phDrawScene(g, p, from, x, y, w, h, 0, 0, sc, null);
      const n = 5, horiz = tr.dir < 2, stg = 0.07;
      for (let i = 0; i < n; i++) {
        const ki = clamp((k - i * stg) / (1 - stg * (n - 1)), 0, 1), e = phE.expoOut(ki); if (e <= 0) continue;
        const sgn = i % 2 ? 1 : -1; g.save(); g.beginPath();
        if (horiz) { g.rect(x, y + h * i / n, w, h / n + 0.5); g.clip(); phDrawScene(g, p, to, x, y, w, h, sgn * (1 - e) * w, 0, sc, crop); }
        else { g.rect(x + w * i / n, y, w / n + 0.5, h); g.clip(); phDrawScene(g, p, to, x, y, w, h, 0, sgn * (1 - e) * h, sc, crop); }
        g.restore();
      }
      break;
    }
    case 'grid': {
      phDrawScene(g, p, from, x, y, w, h, 0, 0, sc, null);
      const cols = 3, rows = 5, tw = w / cols, th = h / rows, span = 0.45;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const d = (i + j) / (cols + rows - 2) * span, ki = clamp((k - d) / (1 - span), 0, 1), e = phE.out(ki); if (e <= 0) continue;
        const cx = x + (i + 0.5) * tw, cy = y + (j + 0.5) * th;
        g.save(); g.beginPath(); g.rect(cx - tw * e / 2, cy - th * e / 2, tw * e + 0.5, th * e + 0.5); g.clip(); g.globalAlpha = Math.min(1, ki * 2.5);
        phDrawScene(g, p, to, x, y, w, h, 0, 0, sc, crop); g.restore();
      }
      break;
    }
    case 'wipe': {
      phDrawScene(g, p, from, x, y, w, h, 0, 0, sc * (1 + 0.04 * phE.io(k)), null);
      const e = phE.expoIO(k), cx = x + w * tr.cx, cy = y + h * tr.cy, r = Math.hypot(w, h) * e;
      g.save(); g.beginPath(); g.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2); g.clip(); phDrawScene(g, p, to, x, y, w, h, 0, 0, sc * (1 + 0.12 * (1 - e)), crop); g.restore();
      if (e > 0 && e < 1) { g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - e)})`; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
      break;
    }
    case 'zoom': {
      phDrawScene(g, p, to, x, y, w, h, 0, 0, sc * (1 + 0.18 * (1 - phE.expoOut(k))), crop);
      const e = phE.io(k); g.globalAlpha = 1 - e; g.filter = `blur(${(e * 8).toFixed(1)}px)`;
      phDrawScene(g, p, from, x, y, w, h, 0, 0, sc * (1 + 0.45 * e * e), null); g.filter = 'none'; g.globalAlpha = 1;
      break;
    }
  }
}
// slow punch-in on a region: ease in, hold, ease out
function phCropState(st, t) {
  const c = st.crop; if (!c) return null; const u = (t - c.start) / c.dur; if (u >= 1 || u < 0) { st.crop = null; return null; }
  const amt = u < 0.3 ? phE.expoOut(u / 0.3) : u < 0.7 ? 1 : 1 - phE.io((u - 0.7) / 0.3);
  return { amt, zoom: c.zoom, fx: c.fx, fy: c.fy };
}
function phAccents(g, s, st, p, list, img, x, y, w, h) {
  const amt = p.mixAmt ?? 0.5; if (amt <= 0) { st.acc = null; st.crop = null; return; }
  const imgsIdx = list.map((l, i) => l.kind === 'img' && i !== st.idx ? i : -1).filter(i => i >= 0);
  const cached = imgsIdx.filter(i => st.cache && st.cache.has(list[i].key)); const pool = cached.length ? cached : imgsIdx;
  const kinds = []; if (p.fxDouble && pool.length) kinds.push('double'); if (p.fxCrop) kinds.push('crop'); if (p.fxMosaic && pool.length) kinds.push('mosaic');
  if (kinds.length && A.running && !st.acc && !st.crop && !st.tr && A.newHits.length) {
    const strong = A.bigHit || A.newHits.some(ht => ht.strength > 1.6);
    if (rnd() < amt * (strong ? 0.6 : 0.12)) {
      const kind = kinds[Math.floor(rnd(kinds.length))];
      if (kind === 'crop') st.crop = { start: A.t, dur: rnd(1.4, 2.4), zoom: rnd(1.5, 2.1), fx: rnd(0.3, 0.7), fy: rnd(0.3, 0.7) };
      else st.acc = { kind, start: A.t, dur: kind === 'double' ? rnd(1.6, 2.6) : rnd(1.3, 1.8), alt: pool[Math.floor(rnd(pool.length))], seed: Math.floor(rnd(1e6)), op: ['screen', 'soft-light', 'lighten'][Math.floor(rnd(3))] };
    }
  }
  const c = phCropState(st, A.t);
  if (c && c.amt > 0.02) { // thin corner marks that follow the crop
    g.strokeStyle = `rgba(255,255,255,${0.85 * c.amt})`; g.lineWidth = 1; const m = 12, L = 16;
    for (const [ax, ay, sx, sy] of [[x + m, y + m, 1, 1], [x + w - m, y + m, -1, 1], [x + m, y + h - m, 1, -1], [x + w - m, y + h - m, -1, -1]]) { g.beginPath(); g.moveTo(ax, ay + L * sy); g.lineTo(ax, ay); g.lineTo(ax + L * sx, ay); g.stroke(); }
    g.globalAlpha = c.amt; monoText(g, `× ${(1 + c.amt * (c.zoom - 1)).toFixed(2)}`, x + m + 4, y + h - m - 4, 7, '#ffffff'); g.globalAlpha = 1;
  }
  const a = st.acc; if (!a) return;
  const u = (A.t - a.start) / a.dur; if (u >= 1 || u < 0) { st.acc = null; return; }
  const alt = list[a.alt] ? phScene(s, st, list[a.alt], w, h) : null; if (!alt) return;
  const env = Math.sin(Math.PI * phE.io(u));
  if (a.kind === 'double') { // soft double exposure, slowly drifting
    g.save(); g.globalCompositeOperation = a.op; g.globalAlpha = 0.55 * env; const z = 1.06 + 0.08 * u; phDI(g, alt, x - (z - 1) * w / 2 - 12 * u, y - (z - 1) * h / 2, w * z, h * z); g.restore();
  } else { // collage: a few tiles fade in from another picture, staggered, with fine gutters
    const cols = 3, rows = 4, tw = w / cols, th = h / rows, R = hashRand(a.seed);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const pickT = R(), d = R() * 0.25; if (pickT > 0.45) continue;
      const ui = clamp((u - d) / (1 - d), 0, 1), e = Math.sin(Math.PI * phE.io(ui)); if (e <= 0.001) continue;
      g.save(); g.globalAlpha = e; g.beginPath(); g.rect(x + i * tw + 1, y + j * th + 1, tw - 2, th - 2); g.clip(); phDI(g, alt, x, y, w, h); g.restore();
      g.strokeStyle = `rgba(255,255,255,${0.7 * e})`; g.lineWidth = 1; g.strokeRect(x + i * tw + 0.5, y + j * th + 0.5, tw - 1, th - 1);
    }
  }
}
function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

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
  } else drawCard(cg, w, h, scene, s.props);
  st.cache.set(scene.key, c); if (st.cache.size > 40) st.cache.delete(st.cache.keys().next().value);
  return c;
}
function drawCard(cg, w, h, sc, p) {
  const [big, small] = sc.text.split('|').map(t => (t || '').trim());
  const style = sc.style;
  const bg = style === 'dark' ? (p.flashColor || '#244854') : style === 'black' ? '#0d0d10' : style === 'blue' ? '#2f3fa8' : '#f3f3f1';
  const fg = style === 'light' ? '#111114' : '#f2f4f4';
  cg.fillStyle = bg; cg.fillRect(0, 0, w, h);
  const cjk = /[぀-ヿ㐀-鿿가-힯]/.test(big) && big.length <= 8;
  if (style === 'wall') { // repeated text wallpaper
    cg.fillStyle = '#0d0d10'; cg.fillRect(0, 0, w, h); cg.fillStyle = '#e8e8e8'; cg.font = `500 ${Math.max(9, w / 22)}px "Courier New",monospace`;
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
    fxStair: true, fxSlice: true, fxStrips: true, fxSmear: true, fxBlocks: true, fxRgb: true, fxScan: true, glitch: 0.6,
    motion: '부드럽게 (고급)', trDur: 0.7, kenBurns: 0.5, trFade: true, trPush: true, trSlices: true, trGrid: true, trWipe: true, trZoom: true,
    mixAmt: 0.5, fxDouble: true, fxCrop: true, fxMosaic: true,
    cards: '消えないで | don\'t disappear / きえないで\ndo you remember? | 02\ni\'ll wait here. | wall\n圏外 | out of range\n終電 | the last train', cardEvery: 4,
    flash: true, flashColor: '#244854', bigWord: 'NOT-だ',
    lyrics: '', lyricSize: 26, lyricColor: '#ffffff', typing: true, strike: true,
    zoomPulse: 0.02, brackets: false,
  },
  draw(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: '#dfe5eb' });
    g.save(); clipTo(g, s, 1);
    const srcs = (p.srcs && p.srcs.length ? p.srcs : (p.src ? [p.src] : []));
    const cards = (p.cards || '').split('\n').map(t => t.trim()).filter(Boolean);
    // ---- build playlist: images in order, a card after every `cardEvery` images ----
    const sig = srcs.length + '|' + cards.join('§') + '|' + p.cardEvery + '|' + p.modes + '|' + p.order + '|' + p.treatMix;
    if (st.sig !== sig) {
      st.sig = sig; st.cache = new Map(); st.list = []; let ci = 0;
      srcs.forEach((src, i) => {
        const inv = Object.fromEntries(Object.entries(PH_LOOKS).map(([k, v]) => [v, k])); const legacy = { '흑백 1-bit': 'mono', '듀오톤': 'duo', '반전': 'invert', '원본': 'color' };
        const set = PH_SETS[p.modes]; const pickFrom = a => a[Math.floor(rnd(a.length))];
        const mode = p.modes === '원본 위주' ? (i === 0 || rnd() < 0.6 ? 'color' : pickFrom(PH_SOFT)) : set ? (i === 0 && p.modes === '랜덤' ? 'color' : pickFrom(set)) : (inv[p.modes] || legacy[p.modes] || 'color');
        st.list.push({ kind: 'img', src, mode, key: 'i' + i + mode, zoom: 0, ox: 0, oy: 0, kb: { dx: rnd(-1, 1), dy: rnd(-1, 1), z: rnd() < 0.5 ? 1 : -1 } });
        if (cards.length && p.cardEvery > 0 && (i + 1) % p.cardEvery === 0) { const t = cards[ci++ % cards.length]; const style = /\|\s*wall\s*$/i.test(t) ? 'wall' : ['dark', 'black', 'light', 'blue'][ci % 4]; st.list.push({ kind: 'card', text: t.replace(/\|\s*wall\s*$/i, ''), style, key: 'c' + ci }); }
      });
      if (!srcs.length && cards.length) cards.forEach((t, i) => st.list.push({ kind: 'card', text: t.replace(/\|\s*wall\s*$/i, ''), style: /\|\s*wall\s*$/i.test(t) ? 'wall' : ['dark', 'black', 'light', 'blue'][i % 4], key: 'c' + i }));
      st.idx = 0; st.lastSwap = -9; st.trans = null;
    }
    const list = st.list;
    // ---- advance on the chosen trigger ----
    const trigHit = A.newHits.find(ht => p.advance === '모든 타격' || (p.advance === 'LOW 타격' && ht.band === 'LOW'));
    const trig = (p.advance === '마디' && A.barTick) || (p.advance === '2마디' && A.barTick && A.bar % 2 === 1) || (p.advance.endsWith('초') && A.t - st.lastSwap >= parseFloat(p.advance)) || !!trigHit;
    const cur = list[st.idx % Math.max(1, list.length)];
    const hold = cur && cur.kind === 'card' ? 0.73 : p.hold; // reference cards stay ~22 frames
    const smooth = p.motion !== '글리치 (레퍼런스)';
    const minGap = smooth ? Math.max(hold, (p.trDur || 0.7) * 0.9) : hold;
    if (list.length > 1 && trig && A.running && A.t - st.lastSwap >= minGap) {
      const prev = st.idx; st.idx = p.order === '랜덤' ? Math.floor(rnd(list.length)) : (st.idx + 1) % list.length; if (st.idx === prev) st.idx = (st.idx + 1) % list.length;
      st.prevStart = st.sceneStart ?? A.t; st.sceneStart = A.t; st.lastSwap = A.t;
      if (smooth) {
        const types = []; if (p.trFade) types.push('fade'); if (p.trPush) types.push('push'); if (p.trSlices) types.push('slices'); if (p.trGrid) types.push('grid'); if (p.trWipe) types.push('wipe'); if (p.trZoom) types.push('zoom');
        st.tr = types.length ? { from: prev, type: types[Math.floor(rnd(types.length))], start: A.t, dur: p.trDur || 0.7, dir: Math.floor(rnd(4)), cx: rnd(0.3, 0.7), cy: rnd(0.3, 0.7) } : null;
      } else if (p.fxStair && rnd() < 0.35) st.trans = { from: prev, start: A.t, dur: 0.2, seed: Math.floor(rnd(1e6)) };
    }
    if (st.sceneStart === undefined) st.sceneStart = A.t;
    const scene = list.length ? list[st.idx % list.length] : null;
    const img = scene ? phScene(s, st, scene, w, h) : null;
    // pre-render the next scene between frames so the beat cut itself doesn't stall
    if (list.length > 1 && !st.pre && p.order !== '랜덤') { const nx = list[(st.idx + 1) % list.length]; if (nx && !(st.cache && st.cache.has(nx.key))) { st.pre = true; (window.requestIdleCallback || setTimeout)(() => { try { phScene(s, st, nx, w, h); } catch (e) { } st.pre = false; }); } }
    // smooth beat kick (spring-like decay instead of a hard jump)
    const dt = clamp(A.t - (st.lastT ?? A.t), 0, 0.1); st.lastT = A.t;
    st.kick = (st.kick || 0) * Math.exp(-dt * 7); if (A.newHits.some(ht => ht.band === 'LOW')) st.kick = Math.min(1, st.kick + 0.7);
    st.kickS = (st.kickS || 0) + (st.kick - (st.kickS || 0)) * (1 - Math.exp(-dt * 22));
    const kickZ = p.zoomPulse * st.kickS;
    if (!img) monoText(g, '이미지를 넣어 주세요 (여러 장 가능)', x + 10, y + 20, 8, '#8a8a96');
    else if (smooth) {
      const crop = phCropState(st, A.t);
      const cur = { im: img, sc: scene, age: A.t - st.sceneStart };
      const tr = st.tr, old = tr && list[tr.from] ? phScene(s, st, list[tr.from], w, h) : null;
      if (tr && old && A.t - tr.start < tr.dur) phTransition(g, p, tr, { im: old, sc: list[tr.from], age: A.t - (st.prevStart ?? tr.start) }, cur, x, y, w, h, kickZ, crop);
      else { st.tr = null; phDrawScene(g, p, cur, x, y, w, h, 0, 0, 1 + kickZ, crop); }
      if (scene.kind === 'img') phAccents(g, s, st, p, list, img, x, y, w, h);
    } else {
      const zoom = 1 + p.zoomPulse * clamp(A.bands.low * 8, 0, 1);
      phDI(g, img, x - (zoom - 1) * w / 2, y - (zoom - 1) * h / 2, w * zoom, h * zoom);
      // ---- pixel-stair transition (old scene eaten by 8 px blocks along a diagonal) ----
      if (st.trans && img) {
        const tr = st.trans, k = (A.t - tr.start) / tr.dur; const old = phScene(s, st, list[tr.from], w, h);
        if (k >= 1 || !old) st.trans = null; else { const B = 8, R = hashRand(tr.seed); for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const thr = (bx / w * 0.6 + by / h * 0.4) + (R() - 0.5) * 0.25; if (thr > k) phDI(g, old, bx, by, B, B, x + bx, y + by, B, B); } }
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
        if (f.kind === 'strips') { const alt = list[f.alt] ? phScene(s, st, list[f.alt], w, h) : img; let sx = 0; while (sx < w) { const sw = 20 + R() * 40; const src = R() < 0.5 ? alt : img; if (src) phDI(g, src, Math.min(w - 1, sx + (R() - 0.5) * 60), 0, sw, h, x + sx, y, sw, h); sx += sw; } }
        if (f.kind === 'smear') { const sy = f.y0, sh = 6 + R() * 40; phDI(g, img, w * 0.3, sy, 4, sh, x, y + sy, w, sh); }
        if (f.kind === 'blocks') { g.fillStyle = '#3fd0e0'; const n = 3 + Math.floor(R() * 8); for (let i = 0; i < n; i++) { const bw = 8 * (1 + Math.floor(R() * 5)), bh = 8 * (1 + Math.floor(R() * 3)); g.globalAlpha = 0.55 + R() * 0.4; g.fillRect(x + Math.floor(R() * w / 8) * 8, y + Math.floor(R() * h / 8) * 8, bw, bh); } g.globalAlpha = 1; }
      }
      // ---- RGB split on strong flux ----
      const split = p.fxRgb && img ? clamp(A.flux.ALL * 30 * p.glitch, 0, 6) : 0;
      if (split > 0.8) { g.globalAlpha = 0.45; g.globalCompositeOperation = 'screen'; phDI(g, img, x + split, y); g.globalCompositeOperation = 'multiply'; phDI(g, img, x - split, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }

    }
    // ---- inversion flash on big hits (first one guaranteed, later ones 30%) ----
    st.flashUntil = st.flashUntil || 0;
    if (p.flash && A.bigHit && (!st.didFlash || rnd() < 0.3)) { st.flashUntil = A.t + 0.7; st.didFlash = true; }
    if (A.t < st.flashUntil) {
      // smooth mode: quick fade in, eased fade out (no hard on/off)
      const fu = 1 - (st.flashUntil - A.t) / 0.7; const fa = smooth ? Math.min(1, fu / 0.08) * (fu < 0.55 ? 1 : 1 - phE.io((fu - 0.55) / 0.45)) : 1; g.globalAlpha = fa;
      g.fillStyle = p.flashColor; g.fillRect(x, y, w, h);
      if (img) { g.globalCompositeOperation = 'difference'; g.globalAlpha = 0.85 * fa; phDI(g, img, x, y); g.globalAlpha = fa; g.globalCompositeOperation = 'source-over'; }
      if (p.bigWord && !(scene && scene.kind === 'card')) { g.fillStyle = '#eef3f3'; const sz = Math.min(w * 0.3, h / (p.bigWord.length + 1)); g.font = `900 ${sz}px ${T.sans}`; g.textAlign = 'center'; [...p.bigWord].forEach((ch, i) => g.fillText(ch, x + w * 0.7, y + h * 0.1 + (i + 1) * sz * 1.02)); g.textAlign = 'left'; monoText(g, 'NOT YET  /  T+' + A.fmtTime(A.t), x + 10, y + h - 12, 7, '#cfe3e3'); }
      g.globalAlpha = 1;
    }
    // ---- lyrics: one line per swap, typing reveal, optional strike-through word ----
    const lines = (p.lyrics || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length) {
      if (st.lyLast !== st.lastSwap) { st.lyLast = st.lastSwap; st.lyI = (st.lyI === undefined ? 0 : st.lyI + 1) % lines.length; st.lyStart = A.t; st.lyStrike = p.strike && rnd() < 0.3; }
      const raw = lines[st.lyI || 0]; const shown = p.typing ? raw.slice(0, Math.floor((A.t - (st.lyStart || 0)) * 28) + 1) : raw;
      g.font = `800 ${p.lyricSize}px ${T.sans}`; g.fillStyle = p.lyricColor; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5;
      const parts = shown.split('/').map(t => t.trim()); const ly0 = y + h * 0.58;
      parts.forEach((t, i) => { const yy = ly0 + i * p.lyricSize * 1.1; g.fillText(t, x + 14, yy); if (st.lyStrike && i === parts.length - 1 && t.length > 2 && shown.length === raw.length) { const words = t.split(' '); const last = words[words.length - 1]; const pre = g.measureText(words.slice(0, -1).join(' ') + (words.length > 1 ? ' ' : '')).width; const lw = g.measureText(last).width; g.fillRect(x + 14 + pre, yy - p.lyricSize * 0.33, lw, 2); monoText(g, '(maybe)', x + 16 + pre + lw, yy - p.lyricSize * 0.7, p.lyricSize * 0.32, p.lyricColor); } });
      g.shadowBlur = 0;
    }
    // ---- scanlines (2 px period) ----
    if (p.fxScan && img && !smooth) { g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = 0; yy < h; yy += 2) g.fillRect(x, y + yy, w, 1); }
    g.restore();
  }
};
Object.assign(PROP_UI, {
  srcs: 'images', advance: ['LOW 타격', '모든 타격', '마디', '2마디', '1초', '2초', '4초'], hold: [0.1, 5, 0.1], order: ['순서대로', '랜덤'],
  modes: ['원본 위주', '감성 필름 세트', '그래픽 세트', '랜덤 (전부)', '랜덤', ...Object.values(PH_LOOKS)], treatMix: [0, 1, 0.05], duoColor: 'color',
  motion: ['부드럽게 (고급)', '글리치 (레퍼런스)'], trDur: [0.3, 1.5, 0.05], kenBurns: [0, 1, 0.05], trFade: 'bool', trPush: 'bool', trSlices: 'bool', trGrid: 'bool', trWipe: 'bool', trZoom: 'bool',
  mixAmt: [0, 1, 0.05], fxDouble: 'bool', fxCrop: 'bool', fxMosaic: 'bool', fxStair: 'bool', fxSlice: 'bool', fxStrips: 'bool', fxSmear: 'bool', fxBlocks: 'bool', fxRgb: 'bool', fxScan: 'bool',
  cards: 'textarea', cardEvery: [0, 20, 1], typing: 'bool', strike: 'bool',
});
Object.assign(PROP_LABEL, {
  srcs: '이미지들', advance: '넘기는 때', hold: '최소 유지(초)', order: '넘기는 순서', modes: '이미지 색 처리', treatMix: '색 처리 세기 (0=원본)', duoColor: '듀오톤 색',
  motion: '움직임 스타일', trDur: '전환 길이(초)', kenBurns: '천천히 줌·패닝', trFade: '전환: 크로스페이드 줌', trPush: '전환: 밀어내기', trSlices: '전환: 슬라이스 커튼',
  trGrid: '전환: 그리드 리빌', trWipe: '전환: 원형 와이프', trZoom: '전환: 줌 스루', mixAmt: '사진 섞기 빈도', fxDouble: '이중 노출 (부드럽게)', fxCrop: '천천히 클로즈업', fxMosaic: '콜라주 타일',
  fxStair: '(글리치) 계단 픽셀 전환', fxSlice: '(글리치) 가로 슬라이스', fxStrips: '(글리치) 세로 띠 섞기', fxSmear: '(글리치) 가로 번짐', fxBlocks: '(글리치) 청록 블록', fxRgb: '(글리치) RGB 분리', fxScan: '스캔라인',
  cards: '타이틀 카드', cardEvery: '카드 간격(장)', typing: '타자 효과', strike: '취소선 단어', lyrics: '가사(한 줄씩)',
});
