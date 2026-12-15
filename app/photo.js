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
const PH_MODES = ['color', 'mono', 'duo', 'invert'];
function phTreat(cg, w, h, mode, duoColor, mix = 1) {
  if (mode === 'color' || mix <= 0) return;
  const id = cg.getImageData(0, 0, w, h), d = id.data; const orig = mix < 1 ? new Uint8ClampedArray(d) : null;
  const dc = hexRgb(duoColor || '#90a8fc');
  for (let i = 0; i < d.length; i += 4) {
    const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    if (mode === 'mono') { const v = l > 118 ? 235 : 28; d[i] = d[i + 1] = d[i + 2] = v; }
    else if (mode === 'duo') { const k = l / 255; d[i] = 60 + (dc[0] - 60) * k + (255 - dc[0]) * k * k * 0.5; d[i + 1] = 60 + (dc[1] - 60) * k + (255 - dc[1]) * k * k * 0.5; d[i + 2] = 72 + (dc[2] - 72) * k + (255 - dc[2]) * k * k * 0.5; }
    else if (mode === 'invert') { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  }
  if (orig) for (let i = 0; i < d.length; i += 4) { d[i] = orig[i] + (d[i] - orig[i]) * mix; d[i + 1] = orig[i + 1] + (d[i + 1] - orig[i + 1]) * mix; d[i + 2] = orig[i + 2] + (d[i + 2] - orig[i + 2]) * mix; }
  cg.putImageData(id, 0, 0);
}
function hexRgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// render one "scene" (image with treatment, or a title card) into an offscreen canvas, cached per scene
function phScene(s, st, scene, w, h) {
  const key = 'phs' + s.id + '_' + scene.key;
  st.cache = st.cache || new Map();
  if (st.cache.has(scene.key)) return st.cache.get(scene.key);
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const cg = c.getContext('2d');
  if (scene.kind === 'img') {
    const im = getImg(scene.src); if (!im) return null;
    drawCover(cg, im, 0, 0, w, h, 1 + (scene.zoom || 0), scene.ox || 0, scene.oy || 0);
    phTreat(cg, c.width, c.height, scene.mode, s.props.duoColor, s.props.treatMix ?? 1);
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
    fxStair: true, fxSlice: true, fxStrips: true, fxSmear: true, fxBlocks: true, fxRgb: true, fxScan: true, fxInk: true, glitch: 0.6,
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
        const mode = p.modes === '원본 위주' ? (i === 0 || rnd() < 0.75 ? 'color' : PH_MODES[1 + Math.floor(rnd(3))]) : p.modes === '랜덤' ? (i === 0 ? 'color' : PH_MODES[Math.floor(rnd(PH_MODES.length))]) : p.modes === '원본' ? 'color' : p.modes === '흑백 1-bit' ? 'mono' : p.modes === '듀오톤' ? 'duo' : 'invert';
        st.list.push({ kind: 'img', src, mode, key: 'i' + i + mode, zoom: rnd(0, 0.08), ox: rnd(-10, 10), oy: rnd(-10, 10) });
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
    if (list.length > 1 && trig && A.running && A.t - st.lastSwap >= hold) {
      const prev = st.idx; st.idx = p.order === '랜덤' ? Math.floor(rnd(list.length)) : (st.idx + 1) % list.length; if (st.idx === prev) st.idx = (st.idx + 1) % list.length;
      st.lastSwap = A.t;
      if (p.fxStair && rnd() < 0.35) st.trans = { from: prev, start: A.t, dur: 0.2, seed: Math.floor(rnd(1e6)) };
      if (p.fxInk && rnd() < 0.08) st.ink = { start: A.t, dur: 2.3, seed: Math.floor(rnd(1e6)) };
    }
    const scene = list.length ? list[st.idx % list.length] : null;
    const img = scene ? phScene(s, st, scene, w, h) : null;
    const zoom = 1 + p.zoomPulse * clamp(A.bands.low * 8, 0, 1);
    if (img) g.drawImage(img, x - (zoom - 1) * w / 2, y - (zoom - 1) * h / 2, w * zoom, h * zoom);
    else { monoText(g, '이미지를 넣어 주세요 (여러 장 가능)', x + 10, y + 20, 8, '#8a8a96'); }
    // ---- pixel-stair transition (old scene eaten by 8 px blocks along a diagonal) ----
    if (st.trans && img) {
      const tr = st.trans, k = (A.t - tr.start) / tr.dur; const old = phScene(s, st, list[tr.from], w, h);
      if (k >= 1 || !old) st.trans = null; else { const B = 8, R = hashRand(tr.seed); for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const thr = (bx / w * 0.6 + by / h * 0.4) + (R() - 0.5) * 0.25; if (thr > k) g.drawImage(old, bx, by, B, B, x + bx, y + by, B, B); } }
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
      if (f.kind === 'slice') { const n = 2 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { const sy = R() * h, sh = 3 + R() * 34, dx = (R() - 0.5) * w * 0.5 * p.glitch; g.drawImage(img, 0, sy, w, sh, x + dx, y + sy, w, sh); } }
      if (f.kind === 'strips') { const alt = list[f.alt] ? phScene(s, st, list[f.alt], w, h) : img; let sx = 0; while (sx < w) { const sw = 20 + R() * 40; const src = R() < 0.5 ? alt : img; if (src) g.drawImage(src, Math.min(w - 1, sx + (R() - 0.5) * 60), 0, sw, h, x + sx, y, sw, h); sx += sw; } }
      if (f.kind === 'smear') { const sy = f.y0, sh = 6 + R() * 40; g.drawImage(img, w * 0.3, sy, 4, sh, x, y + sy, w, sh); }
      if (f.kind === 'blocks') { g.fillStyle = '#3fd0e0'; const n = 3 + Math.floor(R() * 8); for (let i = 0; i < n; i++) { const bw = 8 * (1 + Math.floor(R() * 5)), bh = 8 * (1 + Math.floor(R() * 3)); g.globalAlpha = 0.55 + R() * 0.4; g.fillRect(x + Math.floor(R() * w / 8) * 8, y + Math.floor(R() * h / 8) * 8, bw, bh); } g.globalAlpha = 1; }
    }
    // ---- RGB split on strong flux ----
    const split = p.fxRgb && img ? clamp(A.flux.ALL * 30 * p.glitch, 0, 6) : 0;
    if (split > 0.8) { g.globalAlpha = 0.45; g.globalCompositeOperation = 'screen'; g.drawImage(img, x + split, y); g.globalCompositeOperation = 'multiply'; g.drawImage(img, x - split, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // ---- ink spread (8 px black blocks grow over ~2.3 s, then recede) ----
    if (st.ink) {
      const k = (A.t - st.ink.start) / st.ink.dur; if (k >= 1) st.ink = null; else {
        const cov = k < 0.75 ? k / 0.75 : 1 - (k - 0.75) / 0.25; const B = 8, R = hashRand(st.ink.seed); g.fillStyle = '#0b0b0d';
        for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const n = R() * 0.35 + (Math.abs(bx / w - 0.5) + Math.abs(by / h - 0.6)) * 0.65; if (n < cov * 0.9) g.fillRect(x + bx, y + by, B, B); }
      }
    }
    // ---- inversion flash on big hits (first one guaranteed, later ones 30%) ----
    st.flashUntil = st.flashUntil || 0;
    if (p.flash && A.bigHit && (!st.didFlash || rnd() < 0.3)) { st.flashUntil = A.t + 0.7; st.didFlash = true; }
    if (A.t < st.flashUntil) {
      g.fillStyle = p.flashColor; g.fillRect(x, y, w, h);
      if (img) { g.globalCompositeOperation = 'difference'; g.globalAlpha = 0.85; g.drawImage(img, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (p.bigWord && !(scene && scene.kind === 'card')) { g.fillStyle = '#eef3f3'; const sz = Math.min(w * 0.3, h / (p.bigWord.length + 1)); g.font = `900 ${sz}px ${T.sans}`; g.textAlign = 'center'; [...p.bigWord].forEach((ch, i) => g.fillText(ch, x + w * 0.7, y + h * 0.1 + (i + 1) * sz * 1.02)); g.textAlign = 'left'; monoText(g, 'NOT YET  /  T+' + A.fmtTime(A.t), x + 10, y + h - 12, 7, '#cfe3e3'); }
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
    if (p.fxScan && img) { g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = 0; yy < h; yy += 2) g.fillRect(x, y + yy, w, 1); }
    g.restore();
  }
};
Object.assign(PROP_UI, {
  srcs: 'images', advance: ['LOW 타격', '모든 타격', '마디', '2마디', '1초', '2초', '4초'], hold: [0.1, 5, 0.1], order: ['순서대로', '랜덤'],
  modes: ['원본 위주', '랜덤', '원본', '흑백 1-bit', '듀오톤', '반전'], treatMix: [0, 1, 0.05], duoColor: 'color',
  fxStair: 'bool', fxSlice: 'bool', fxStrips: 'bool', fxSmear: 'bool', fxBlocks: 'bool', fxRgb: 'bool', fxScan: 'bool', fxInk: 'bool',
  cards: 'textarea', cardEvery: [0, 20, 1], typing: 'bool', strike: 'bool',
});
Object.assign(PROP_LABEL, {
  srcs: '이미지들', advance: '넘기는 때', hold: '최소 유지(초)', order: '넘기는 순서', modes: '이미지 색 처리', treatMix: '색 처리 세기 (0=원본)', duoColor: '듀오톤 색',
  fxStair: '계단 픽셀 전환', fxSlice: '가로 슬라이스', fxStrips: '세로 띠 섞기', fxSmear: '가로 번짐', fxBlocks: '청록 블록', fxRgb: 'RGB 분리', fxScan: '스캔라인', fxInk: '잉크 번짐',
  cards: '타이틀 카드', cardEvery: '카드 간격(장)', typing: '타자 효과', strike: '취소선 단어', lyrics: '가사(한 줄씩)',
});
