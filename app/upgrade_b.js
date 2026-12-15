// ===== upgrade_b.js — blob (5 render modes) · polarDial (ORBIT / OTO) · lineGraphs (6-band envelope / 5-line) =====
// Specs: analysis/CATALOG.md B-14 (blob), B-20 (lineGraphs), B-21 (polarDial).
// Loads after all section files; replaces the three definitions. Old props (bg, color, title) keep working.
(() => {
  // ---------------------------------------------------------------- local helpers
  const RGB = h => { const s = String(h || '#000').replace('#', ''); const f = s.length === 3 ? s.split('').map(c => c + c).join('') : s.padEnd(6, '0').slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const p = RGB(a), q = RGB(b); return `rgb(${Math.round(p[0] + (q[0] - p[0]) * k)},${Math.round(p[1] + (q[1] - p[1]) * k)},${Math.round(p[2] + (q[2] - p[2]) * k)})`; };
  const rgba = (h, al) => { const p = RGB(h); return `rgba(${p[0]},${p[1]},${p[2]},${al})`; };
  const pad = (n, k) => String(Math.max(0, Math.floor(n))).padStart(k, '0');
  const sg = v => (v >= 0 ? '+' : '') + v.toFixed(2);
  const live = () => !!(A.running && A.spec && A.specDb && A.specS);
  const TAU = Math.PI * 2;
  // wall-clock dt per section (decays keep running while paused)
  const wdt = st => { const now = performance.now() / 1000; const d = st._now ? Math.min(0.1, now - st._now) : 0; st._now = now; return d; };
  const dbAt = f => live() ? specDbAt(f, true) : -100;
  const lvDb = (db, lo = -78, hi = -24) => clamp((db - lo) / (hi - lo), 0, 1);
  // adaptive 0..1 band level (running per-band peak so quiet captures still move)
  const BL = { t: -1, v: {}, ref: {} };
  const bl = name => {
    if (BL.t !== A.t) {
      BL.t = A.t;
      for (const n of ['sub', 'low', 'lowmid', 'mid', 'high', 'air']) {
        const db = 20 * Math.log10(((A.bands && A.bands[n]) || 0) + 1e-9);
        const ref = BL.ref[n] = Math.max(db, (BL.ref[n] ?? -40) - 0.03, -60);
        BL.v[n] = A.running ? clamp((db - (ref - 40)) / 40, 0, 1) : 0;
      }
    }
    return BL.v[name] || 0;
  };
  // power-average dB of a frequency range
  function rangeDb(f0, f1) { if (!live()) return -120; const b0 = A.binOf(f0), b1 = Math.max(b0, A.binOf(f1)); let e = 0; for (let i = b0; i <= b1; i++) e += A.spec[i] * A.spec[i]; return 10 * Math.log10(e / (b1 - b0 + 1) + 1e-14); }
  // spectral peaks: local maxima of the smoothed spectrum, loudest first → [[Hz, dB]]
  function peaks(n, f0 = 60, f1 = 8000) {
    if (!live()) return [];
    const S = A.specS, b0 = A.binOf(f0), b1 = A.binOf(f1); let mx = -200; for (let i = b0; i <= b1; i++) if (S[i] > mx) mx = S[i];
    const out = []; const hz = A.sr / A.fftSize;
    for (let i = b0 + 1; i < b1; i++) { const v = S[i]; if (v > S[i - 1] && v >= S[i + 1] && v > mx - 30 && v > -95) out.push([i * hz, v]); }
    out.sort((a, b) => b[1] - a[1]); return out.slice(0, n);
  }
  function bracket(g, x, y, w, h, L, col, lw = 1) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, dx, dy]) => { g.moveTo(cx, cy + L * dy); g.lineTo(cx, cy); g.lineTo(cx + L * dx, cy); }); g.stroke(); }
  // batch of diamonds [x, y, halfDiagonal, ...] drawn as rects in a 45°-rotated frame (generic moveTo/lineTo paths are ~50x slower)
  function diaBatch(g, arr, fill, dx = 0, dy = 0, k = 1) { if (!arr.length) return; g.save(); g.rotate(Math.PI / 4); g.fillStyle = fill; g.beginPath(); for (let i = 0; i < arr.length; i += 3) { const r = arr[i + 2] * k; if (r <= 0.05) continue; const px = arr[i] + dx, py = arr[i + 1] + dy, u = (px + py) * Math.SQRT1_2, v = (py - px) * Math.SQRT1_2, sd = r * Math.SQRT2; g.rect(u - sd / 2, v - sd / 2, sd, sd); } g.fill(); g.restore(); }

  // ================================================================ BLOB — TRACKING nn / BLOB / LIQUID
  const BLOB_MODES = ['glass3D', 'halftoneDiamond', 'cyanLiquid', 'diamondTerrain', 'chrome'];
  const LIGHT = [-0.45, -0.65, 0.62]; const HN = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2] + 1); const HV = [LIGHT[0] / HN, LIGHT[1] / HN, (LIGHT[2] + 1) / HN];

  // metaball field rendered at 1/3–1/4 resolution with fake 3D shading. kind: 0 glass, 1 smoke+contours, 2 chrome
  function metaImg(s, st, balls, Rb, kind) {
    const w = s.w, h = s.h, S3 = w * h > 150000 ? 4 : 3, gw = Math.max(8, Math.ceil(w / S3)), gh = Math.max(8, Math.ceil(h / S3));
    const c = off('ub' + s.id, gw, gh), cg = c.getContext('2d');
    if (!st.img || st.img.width !== gw || st.img.height !== gh) st.img = cg.createImageData(gw, gh);
    const D = st.img.data, nb = balls.length, thr = kind === 1 ? 0.55 : 0.85, kk = Rb * 0.9;
    for (let j = 0; j < gh; j++) {
      const py = j * S3 + S3 / 2;
      for (let i = 0; i < gw; i++) {
        const px = i * S3 + S3 / 2; let f = 0, gx = 0, gy = 0;
        for (let b = 0; b < nb; b++) { const B = balls[b], dx = px - B[0], dy = py - B[1], d2 = dx * dx + dy * dy + 1, q = B[2] * B[2] / d2; f += q; const q2 = q / d2; gx -= 2 * dx * q2; gy -= 2 * dy * q2; }
        const o = (j * gw + i) * 4; if (f < thr) { D[o + 3] = 0; continue; }
        let nx = gx * kk, ny = gy * kk; const nl = Math.hypot(nx, ny, 1); nx /= nl; ny /= nl; const nz = 1 / nl;
        const dif = Math.max(0, -(nx * LIGHT[0] + ny * LIGHT[1]) + nz * LIGHT[2]); const sp = Math.pow(Math.max(0, -(nx * HV[0] + ny * HV[1]) + nz * HV[2]), 28); const fr = (1 - nz) * (1 - nz);
        let r, gg, bb, al;
        if (kind === 0) { // glass: cobalt body + white highlight + refracted light pool opposite the light
          const lift = sp * 0.95 + fr * 0.45, caus = Math.max(0, nx * 0.45 + ny * 0.65) * nz;
          r = 72 * (0.35 + 0.75 * dif) + 255 * lift + 80 * caus; gg = 108 * (0.35 + 0.75 * dif) + 255 * lift + 105 * caus; bb = 204 * (0.35 + 0.75 * dif) + 255 * (sp * 0.95 + fr * 0.6) + 50 * caus;
          al = (0.78 + 0.22 * Math.min(1, sp * 2 + fr)) * clamp((f - thr) * 5, 0, 1);
        } else if (kind === 1) { // smoke: soft grey-blue body + 3 contour lines
          const gm = Math.hypot(gx, gy) + 1e-6; let line = false; for (const L of [0.8, 1.3, 2.2]) if (Math.abs(f - L) / gm < S3 * 0.55) line = true;
          const sh = 0.78 + 0.3 * dif; r = 112 * sh; gg = 136 * sh; bb = 152 * sh; al = 0.45 * clamp((f - thr) * 2.5, 0, 1);
          if (line) { r *= 0.62; gg *= 0.66; bb *= 0.7; al = 0.75; }
        } else { // chrome: studio environment reflection (horizon band + window bar) + hard highlight
          const hz = (ny - 0.18) / 0.16, vb = (nx + 0.45) / 0.12; const env = 215 - 175 * Math.exp(-hz * hz) - 70 * Math.exp(-vb * vb) - (ny > 0.18 ? 40 * (1 - nz) : 0) + 25 * dif;
          r = gg = bb = env * 0.85 + 40 * dif + 255 * sp; bb += 6; al = clamp((f - thr) * 5, 0, 1);
        }
        D[o] = r > 255 ? 255 : r; D[o + 1] = gg > 255 ? 255 : gg; D[o + 2] = bb > 255 ? 255 : bb; D[o + 3] = 255 * al;
      }
    }
    cg.putImageData(st.img, 0, 0); return { c, gw, gh, S3 };
  }
  function trackTitle(g, x, y, n, sub, col = T.ink) { monoText(g, 'TRACKING ' + pad(n, 2), x + 8, y + 13, 7, col, 700); monoText(g, sub, x + 8, y + 20, 5, col === T.ink ? T.inkSoft : col, 500); }
  // corner boxes on blobs + spectral peaks (glass3D, cyanLiquid)
  function trackBoxes(g, s, balls, pk, cx, cy, Rb, col, col2) {
    const { x, y, w, h } = s; g.lineWidth = 0.6;
    balls.slice(0, 5).forEach((b, i) => {
      const bx = x + b[0], by = y + b[1], bs = Math.max(6, b[2] * 1.5), rx = (b[0] / w - 0.5) * 2, ry = (b[1] / h - 0.5) * 2;
      bracket(g, bx - bs / 2, by - bs / 2, bs, bs, 3, col, 0.7);
      monoText(g, i ? 'ID ' + pad(i, 2) : 'CORE 00', bx + bs / 2 + 2, by - bs / 2 + 4, 4.6, col, 600); monoText(g, `${sg(rx)} ${sg(ry)}`, bx + bs / 2 + 2, by - bs / 2 + 9, 4.3, col2, 400);
    });
    pk.slice(0, 11).forEach(([f, db], i) => {
      const a = (Math.log2(f / 60) / Math.log2(8000 / 60)) * TAU - Math.PI / 2, rr = Rb * (1.5 + 0.45 * lvDb(db, -90, -30)) + (i % 2) * 9;
      const bx = clamp(cx + Math.cos(a) * rr, x + 10, x + w - 40), by = clamp(cy + Math.sin(a) * rr * 0.8, y + 28, y + h - 14), bs = 5 + 6 * lvDb(db, -90, -30);
      bracket(g, bx - bs / 2, by - bs / 2, bs, bs, 2.2, col, 0.6);
      monoText(g, `${Math.round(f)} Hz`, bx + bs / 2 + 2, by - 1, 4.4, col, 600); monoText(g, `${db.toFixed(1)} dB`, bx + bs / 2 + 2, by + 4.5, 4.2, col2, 400);
    });
  }
  function cones(g, cx, cy, dirs, lens, bw, c0, c1, chrome) {
    dirs.forEach((a, k) => {
      const L = lens[k]; if (L < bw * 1.2) return;
      const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.85, nx = -Math.sin(a) * bw, ny = Math.cos(a) * bw;
      let lg; if (chrome) { lg = g.createLinearGradient(cx + nx, cy + ny, cx - nx, cy - ny); lg.addColorStop(0, '#5c5c62'); lg.addColorStop(0.45, '#f6f6f6'); lg.addColorStop(1, '#77777d'); }
      else { lg = g.createLinearGradient(cx, cy, ex, ey); lg.addColorStop(0, c0); lg.addColorStop(1, c1); }
      g.fillStyle = lg; g.beginPath(); g.moveTo(cx + nx, cy + ny); g.lineTo(ex, ey); g.lineTo(cx - nx, cy - ny); g.fill();
    });
  }

  SECTIONS.blob = {
    label: 'TRACKING / BLOB (3D 블롭 5종·추적 박스·가시)', group: '생성',
    defaults: { bg: '#cfd9f5', blobMode: 'glass3D', blobTrack: true, blobSpike: 1, blobLabel: '250922 HOUSE 2' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      const mode = BLOB_MODES.includes(p.blobMode) ? p.blobMode : 'glass3D';
      const spikeAmt = p.blobSpike ?? 1, track = p.blobTrack !== false, sc = Math.min(w, h) / 230;
      // ---- shared audio state: smoothed energy, beat pulse, spike burst, flash, bar expansion
      const rmsN = A.running ? clamp((A.rmsDb + 50) / 40, 0, 1) : 0;
      const E = Math.max(bl('low'), bl('sub') * 0.8, rmsN * 0.9);
      st.E = (st.E || 0) + (E - (st.E || 0)) * clamp(dt * 4, 0, 1);
      st.pulse = (st.pulse || 0) * Math.exp(-dt / 0.15); if (A.running && A.beatTick) st.pulse = Math.max(st.pulse, mode === 'cyanLiquid' ? 1 : 0.6);
      for (const ht of A.newHits || []) if (ht.band === 'LOW') st.pulse = 1;
      st.spike = (st.spike || 0) * Math.exp(-dt / 0.25); st.flash = (st.flash || 0) * Math.exp(-dt / 0.12); st.barK = (st.barK || 0) * Math.exp(-dt / 0.4);
      if (!st.dirs) st.dirs = Array.from({ length: 7 }, (_, i) => i / 7 * TAU);
      if (A.bigHit) { st.spike = 1; st.flash = 1; const n = 6 + Math.floor(rnd(3)); st.dirs = Array.from({ length: n }, (_, i) => i / n * TAU + rnd(-0.3, 0.3)); st.arms = 4 + Math.floor(rnd(3)); }
      for (const ht of A.newHits || []) if ((ht.strength || 0) > 2.2) st.spike = Math.max(st.spike, 0.5);
      if (A.running && A.barTick) st.barK = 1;
      if (A.running && (A.beatTick || (A.newHits || []).some(q => q.band === 'LOW'))) st.seed = (st.seed || 1) + 1;
      st.ph = (st.ph || 0) + (A.running ? Math.min(0.1, A.dt) : dt * 0.3) * (0.4 + 2.2 * st.E);
      const white = A.bigHit; // 1-frame whiteout (diamondTerrain)
      const pk = peaks(23); const nTrack = pk.length;
      panelFrame(g, { ...s, props: { ...p, title: '' } }, { fill: p.bg || '#cfd9f5', brackets: false });
      g.save(); clipTo(g, s, 1);
      const cx = x + w / 2;
      // ---- balls (section-local coords) shared by the field modes
      const mkBalls = (ccx, ccy, Rb, n) => { const out = []; for (let i = 0; i < n; i++) { const a = st.ph * (0.6 + i * 0.13) + i * 2.1, d = Rb * (0.55 + 0.75 * Math.abs(Math.sin(st.ph * 0.37 + i))) * (i ? 1 : 0.15); out.push([ccx - x + Math.cos(a) * d, ccy - y + Math.sin(a * 1.3) * d * 0.7, Rb * (i ? 0.38 + 0.16 * Math.sin(i * 1.7 + st.ph) : 0.72) * (1 + 0.18 * st.pulse)]); } return out; };
      const blit = r => { g.imageSmoothingEnabled = true; g.drawImage(r.c, 0, 0, r.gw, r.gh, x, y, r.gw * r.S3, r.gh * r.S3); };

      if (mode === 'glass3D') {
        const cy = y + h * 0.5, Rb = Math.min(w, h) * (0.11 + 0.08 * st.E + 0.03 * st.pulse);
        // bowl: white centre → bg tint → cobalt rim, with an elliptical bowl edge
        const bg = g.createRadialGradient(cx, cy - h * 0.12, Math.min(w, h) * 0.08, cx, cy, Math.max(w, h) * 0.72); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, p.bg || '#cfd9f5'); bg.addColorStop(1, '#496dde'); g.fillStyle = bg; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(73,109,222,.22)'; g.beginPath(); g.ellipse(cx, y + h * 1.08, w * 0.78, h * 0.5, 0, Math.PI, TAU); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
        g.strokeStyle = 'rgba(73,109,222,.45)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(cx, y + h * 1.08, w * 0.78, h * 0.5, 0, Math.PI, TAU); g.stroke();
        // grey halftone dot grid (spectrum per column)
        const step = 7 * Math.max(0.8, sc); g.fillStyle = 'rgba(90,96,120,.22)'; g.beginPath();
        for (let gx = x + step / 2; gx < x + w; gx += step) { const lv = lvDb(dbAt(40 * Math.pow(300, (gx - x) / w)), -90, -35); for (let gy = y + step / 2; gy < y + h * 0.55; gy += step) { const r = step * 0.22 * (0.3 + lv); g.rect(gx - r, gy - r, r * 2, r * 2); } }
        g.fill();
        if (st.flash > 0.05) { g.fillStyle = `rgba(29,47,138,${0.5 * st.flash})`; g.fillRect(x, y, w, h); }
        // shadow when lows are strong
        const lo = bl('low'); g.fillStyle = `rgba(20,36,110,${0.12 + 0.4 * lo * lo})`; g.beginPath(); g.ellipse(cx, cy + Rb * 1.9, Rb * (1.5 + st.E * 0.6), Rb * 0.26, 0, 0, TAU); g.fill();
        cones(g, cx, cy, st.dirs, st.dirs.map((_, k) => Rb + Math.min(w, h) * 0.5 * st.spike * spikeAmt * (0.6 + 0.4 * Math.sin(k * 3.7))), Rb * 0.3, '#486ccc', '#c8d4f4');
        const balls = mkBalls(cx, cy, Rb, 3 + Math.round(st.E * 5));
        blit(metaImg(s, st, balls, Rb, 0));
        trackTitle(g, x, y, nTrack, 'BLOB / LIQUID');
        if (track) trackBoxes(g, s, balls, pk, cx, cy, Rb, '#23305a', '#5a6488');
      }

      else if (mode === 'cyanLiquid') {
        const cy = y + h * 0.46, Rb = Math.min(w, h) * (0.12 + 0.07 * st.E) * (1 + 0.25 * st.pulse);
        const bg = g.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, '#ccf0f0'); bg.addColorStop(1, '#78ccd8'); g.fillStyle = bg; g.fillRect(x, y, w, h);
        const balls = mkBalls(cx, cy, Rb, 3 + Math.round(st.E * 5));
        blit(metaImg(s, st, balls, Rb, 1));
        trackTitle(g, x, y, nTrack, 'BLOB / LIQUID');
        if (track) trackBoxes(g, s, balls, pk, cx, cy, Rb, '#2c4652', '#4c6a78');
        // cyan label box, lower right, rotated song name
        if (p.blobLabel) {
          const bw2 = clamp(w * 0.5, 22, 54), bh2 = clamp(h * 0.24, 40, 90), bx = x + w - bw2 - 5, by = y + h - bh2 - 5;
          g.fillStyle = '#48cccc'; g.fillRect(bx, by, bw2, bh2); monoText(g, 'Hz', bx + 3, by + 7, 4.5, 'rgba(255,255,255,.7)');
          g.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 12; k++) g.fillRect(bx + 4, by + 11 + k * (bh2 - 15) / 12, k % 4 ? 2 : 4, 0.7);
          g.save(); g.translate(bx + bw2 * 0.62, by + bh2 - 4); g.rotate(-Math.PI / 2); const fs = clamp(bw2 * 0.22, 5, 10);
          g.font = `800 ${fs}px ${T.mono}`; g.fillStyle = '#ffffff'; g.fillText(String(p.blobLabel), 0, 0, bh2 - 8);
          g.font = `400 ${fs * 0.5}px ${T.mono}`; g.fillText(`${(A.bpm || 120).toFixed(1)} BPM`, 0, fs * 0.75, bh2 - 8); g.restore();
        }
      }

      else if (mode === 'chrome') {
        const horizon = y + h * 0.68, cy = y + h * 0.55, Rb = Math.min(w, h) * (0.12 + 0.07 * st.E + 0.02 * st.pulse);
        const bg = g.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, '#fbfbfb'); bg.addColorStop((horizon - y) / h, '#e6e6e8'); bg.addColorStop(Math.min(1, (horizon - y) / h + 0.02), '#f1f1f3'); bg.addColorStop(1, '#d4d4d8'); g.fillStyle = bg; g.fillRect(x, y, w, h);
        g.fillStyle = `rgba(30,30,40,${0.18 + 0.2 * st.E})`; g.beginPath(); g.ellipse(cx, cy + Rb * 1.35, Rb * (1.7 + st.E), Rb * 0.22, 0, 0, TAU); g.fill();
        // cones driven by band energy (+ burst on big hits)
        const BN = ['sub', 'low', 'lowmid', 'mid', 'high', 'air', 'low'];
        const dirs = BN.map((_, k) => -Math.PI + (k + 0.5) / 7 * Math.PI + 0.15 * Math.sin(st.ph * 0.5 + k));
        cones(g, cx, cy, dirs, BN.map(b => Rb * (0.9 + 3.2 * bl(b)) * (0.5 + 0.5 * Math.max(st.spike * spikeAmt, st.E))), Rb * 0.26, '', '', true);
        const balls = mkBalls(cx, cy, Rb, 3 + Math.round(st.E * 4));
        for (let k = 0; k < 3; k++) { const a = st.ph * 0.4 + k * 2.1; balls.push([cx - x + Math.cos(a) * Rb * 2.4, cy - y + Rb * 0.9 + Math.sin(a) * Rb * 0.25, Rb * 0.13]); } // small beads
        blit(metaImg(s, st, balls, Rb, 2));
        monoText(g, `TRACKING ${pad(nTrack, 2)} / FRAME ${pad(A.t * 30, 4)}`, x + 8, y + 13, 6, '#6a6a74', 600);
        if (track) { // callouts: leader → round thumbnail → label
          const lab = ['SUB', 'LO', 'LM', 'MID', 'HI', 'AIR'], bnd = ['sub', 'low', 'lowmid', 'mid', 'high', 'air'];
          const nC = 5 + Math.round(st.E * 2);
          for (let i = 0; i < nC; i++) {
            const b = balls[i % Math.max(1, balls.length - 3)], a = i / nC * TAU + 0.35, ax = x + b[0] + Math.cos(a) * b[2], ay = y + b[1] + Math.sin(a) * b[2];
            const ex = clamp(ax + Math.cos(a) * Rb * 1.1, x + 10, x + w - 60), ey = clamp(ay + Math.sin(a) * Rb * 0.9, y + 22, y + h - 10), dx = Math.cos(a) >= 0 ? 1 : -1, tx = ex + dx * 8;
            g.strokeStyle = '#23305a'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.lineTo(tx, ey); g.stroke();
            const rg = g.createRadialGradient(tx - 1, ey - 1, 0.5, tx, ey, 4); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.6, '#a8a8b0'); rg.addColorStop(1, '#4c4c54'); g.fillStyle = rg; g.beginPath(); g.arc(tx + dx * 4, ey, 4, 0, TAU); g.fill();
            const txt = i === 0 ? `.TOOP NODE ${pad(A.hitCount % 1000, 3)}` : `.${i + 1}PK ${lab[i % 6]} ${(bl(bnd[i % 6]) * 5).toFixed(2)}%`;
            monoText(g, txt, dx > 0 ? tx + 10 : tx - 10, ey + 2, 5.2, '#23305a', 600, dx > 0 ? 'left' : 'right');
          }
        }
      }

      else if (mode === 'halftoneDiamond') {
        const cy = y + h * 0.5, Rb = Math.min(w, h) * (0.1 + 0.05 * st.E) * (1 + 0.15 * st.pulse);
        g.fillStyle = '#e8eef8'; g.fillRect(x, y, w, h);
        const ds = 9 * Math.max(0.7, sc); g.fillStyle = '#a8c0e4'; g.beginPath(); const hiE = bl('high');
        for (let gy = y + ds / 2; gy < y + h; gy += ds) { const r = 0.3 + 2 * Math.max(0.7, sc) * ((gy - y) / h) * (0.6 + 0.5 * hiE); for (let gx = x + ds / 2; gx < x + w; gx += ds) g.rect(gx - r, gy - r, r * 2, r * 2); }
        g.fill();
        // star / cross: core + 4–6 arms of shrinking balls
        const arms = st.arms || 4, armLen = 0.5 + st.E * 0.5 + st.spike * 0.6 * spikeAmt, rot = st.ph * 0.2; const balls = [[cx, cy, Rb * 0.95]]; const tips = [];
        for (let a = 0; a < arms; a++) { const ang = rot + a / arms * TAU; for (let k = 1; k <= 3; k++) { const d = Rb * (0.45 + k * 0.48) * armLen; const bx = cx + Math.cos(ang) * d, by = cy + Math.sin(ang) * d; balls.push([bx, by, Rb * 0.42 * (1 - k * 0.2)]); if (k === 3) tips.push([bx, by]); } }
        const reach = Rb * (0.45 + 3 * 0.48) * armLen + Rb * 1.6, reach2 = reach * reach;
        const P = 7 * Math.max(0.8, sc), halo = [], core = []; const nb = balls.length;
        for (let j = 0, gy = y + P / 2; gy < y + h; j++, gy += P / 2) for (let gx = x + P / 2 + (j % 2) * P / 2; gx < x + w; gx += P) {
          if ((gx - cx) * (gx - cx) + (gy - cy) * (gy - cy) > reach2) continue; let f = 0; for (let b = 0; b < nb; b++) { const dx = gx - balls[b][0], dy = gy - balls[b][1]; f += balls[b][2] * balls[b][2] / (dx * dx + dy * dy + 1); }
          if (f > 0.25) halo.push(gx, gy, P * 0.5 * clamp((f - 0.25) / 0.9, 0, 1));
          if (f > 0.6) core.push(gx, gy, P * 0.5 * clamp((f - 0.6) / 1.1, 0.15, 1));
        }
        diaBatch(g, halo, 'rgba(156,212,228,.85)', 1, 1); diaBatch(g, core, '#486ccc');
        trackTitle(g, x, y, nTrack, 'BLOB / LIQUID');
        if (track) { // thin circles + connecting lines + labels
          const pts = [[cx, cy], ...tips]; g.strokeStyle = '#23305a'; g.lineWidth = 0.5; g.beginPath(); pts.forEach(([px, py], i) => { if (i) { g.moveTo(cx, cy); g.lineTo(px, py); } }); g.stroke();
          pts.forEach(([px, py], i) => { const r = (i ? 9 : 15) * Math.max(0.8, sc) * (1 + 0.2 * st.pulse); g.beginPath(); g.arc(px, py, r, 0, TAU); g.stroke(); const rx = (px - cx) / (w / 2), ry = (py - cy) / (h / 2); monoText(g, i ? 'ID ' + pad(i + 1, 2) : 'CORE 00', px + r + 2, py - 1, 4.6, '#23305a', 600); monoText(g, `${sg(rx)} ${sg(ry)}`, px + r + 2, py + 4.5, 4.2, '#5a6488'); });
          monoText(g, `SPR 01 ${(bl('mid') * 100).toFixed(1)}`, x + 8, y + h - 14, 5, '#7a5ac8', 600); monoText(g, `SPR 02 ${(bl('high') * 100).toFixed(1)}`, x + 8, y + h - 7, 5, '#7a5ac8', 600);
        }
      }

      else { // diamondTerrain
        const k = Math.max(0.7, sc); if (st.dense) { if (st.E < 0.55) st.dense = false; } else if (st.E > 0.72) st.dense = true;
        const dense = !!st.dense, cy = y + h * 0.48;
        g.fillStyle = dense ? '#5879ee' : '#ccd8e4'; g.fillRect(x, y, w, h);
        // top-corner circle halftone
        const hs = 12 * k, Dm = Math.min(w, h) * 0.55, hiE = bl('high'); g.fillStyle = dense ? '#c8d6f8' : '#90a8e4'; g.beginPath();
        for (let gy = y + hs / 2; gy < y + h * 0.45; gy += hs) for (let gx = x + hs / 2; gx < x + w; gx += hs) { const d = Math.min(Math.hypot(gx - x, gy - y), Math.hypot(gx - x - w, gy - y)); if (d >= Dm) continue; const r = (1 + 3 * (1 - d / Dm)) * (0.55 + 0.6 * hiE) * k; g.moveTo(gx + r, gy); g.arc(gx, gy, r, 0, TAU); }
        g.fill();
        // bottom V-shaped terrain = mirrored spectrum (low freq at the centre)
        const P = 10 * k; const cols = []; for (let j = 0; ; j++) { const gy = y + h - P / 2 - j * P / 2; if (gy < y + h * 0.35) break; for (let gx = x + P / 2 + (j % 2) * P / 2; gx < x + w; gx += P) { const u = Math.abs(gx - cx) / (w / 2); const lv = lvDb(dbAt(40 * Math.pow(300, u)), -92, -32); const H = h * (0.12 + 0.38 * u) * (0.5 + 0.5 * lv) * (1 + 0.25 * st.barK); const hy = y + h - gy; if (hy < H) cols.push(gx, gy, hy / Math.max(1, H)); } }
        const NB = dense ? 1 : 6, buck = Array.from({ length: NB }, () => []); for (let i = 0; i < cols.length; i += 3) buck[Math.min(NB - 1, Math.floor(cols[i + 2] * NB))].push(cols[i], cols[i + 1], P * 0.46);
        buck.forEach((arr, b) => diaBatch(g, arr, dense ? 'rgba(255,255,255,.85)' : mix('#5879ee', '#cce4f0', (b + 0.5) / NB)));
        if (!dense) { g.fillStyle = '#ffffff'; for (let i = 0; i < cols.length; i += 3) g.fillRect(cols[i] - 0.5, cols[i + 1] - 0.5, 1, 1); }
        // centre cluster of dark diamond tiles, re-laid on every beat / low hit, max expansion on the bar downbeat
        const Tz = 14 * k, count = 4 + Math.round(st.E * 16 + st.barK * 12 + st.spike * 6 * spikeAmt), rr = hashRand(st.seed || 1);
        const set = new Set(['0,0']), list = [[0, 0]];
        for (let guard = 0; list.length < count && guard < 400; guard++) { const [i0, j0] = list[Math.floor(rr() * list.length)]; const d = Math.floor(rr() * 4); const ni = i0 + (d === 0) - (d === 1), nj = j0 + (d === 2) - (d === 3); const key = ni + ',' + nj; if (!set.has(key)) { set.add(key); list.push([ni, nj]); } }
        const tpos = list.map(([i0, j0]) => [cx + (i0 - j0) * Tz / 2, cy + (i0 + j0) * Tz / 2]);
        const tflat = tpos.flatMap(([tx, ty]) => [tx, ty, Tz / 2 * 0.92]); diaBatch(g, tflat, dense ? '#1d2a7a' : '#5879ee'); diaBatch(g, tflat, 'rgba(255,255,255,.35)', -Tz * 0.1, -Tz * 0.12, 0.15);
        const tc = dense ? '#ffffff' : '#253643';
        trackTitle(g, x, y, nTrack, 'DIAMOND / FIELD', tc);
        if (track) pk.slice(0, Math.min(10, Math.max(6, tpos.length))).forEach(([f, db], i) => {
          const [tx, ty] = tpos[(i * 3 + 1) % tpos.length]; const lx = clamp(tx + (i % 2 ? 12 : -12) * k, x + 6, x + w - 34), ly = clamp(ty + (i - 4) * 3, y + 28, y + h - 8);
          g.strokeStyle = tc; g.lineWidth = 0.4; g.beginPath(); g.moveTo(tx, ty); g.lineTo(lx, ly); g.stroke(); g.fillStyle = tc; g.fillRect(lx - 1, ly - 1, 2, 2);
          monoText(g, `${Math.round(f)} Hz`, lx + 3, ly, 5, dense ? '#ffffff' : '#38444f', 600); monoText(g, `${db.toFixed(0)} dB`, lx + 3, ly + 5.5, 4.4, dense ? '#dfe6ff' : '#5a6670');
        });
        if (white) { g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(x, y, w, h); }
      }
      g.restore();
    }
  };

  // ================================================================ POLAR DIAL — ORBIT (5-ring range legend) / OTO (octave rings)
  const isOtoLayout = () => { try { return typeof S !== 'undefined' && S && Array.isArray(S.sections) && S.sections.some(q => q.type === 'spiral' || q.type === 'waveBurst' || q.type === 'hexHeat'); } catch (e) { return false; } };
  function arcSeg(g, cx, cy, r, a0, a1) { g.beginPath(); g.arc(cx, cy, r, a0, Math.max(a0 + 0.03, a1)); g.stroke(); }

  function dialOrbit(g, s, st) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { brackets: false }); g.save(); clipTo(g, s, 1);
    const barLen = 240 / (A.bpm || 120), bf = clamp(A.barFrac || 0, 0, 1), barStart = A.t - bf * barLen;
    const R = Math.max(10, Math.min(w / 2 - 16, h / 2 - 16)), cx = x + w / 2, cy = y + h / 2 + Math.min(6, h * 0.02), r0 = R * 0.24, bw = (R - r0) / 5;
    const angOf = t => -Math.PI / 2 + (t - barStart) / barLen * TAU;
    // pitch range (recent notes, refreshed every 0.5 s) split into 5 rings
    if (!st.rt || Math.abs(A.t - st.rt) > 0.5) { st.rt = A.t; let lo = 999, hi = -1; for (const n of A.notes) if (A.t - n.t1 < 20) { if (n.midi < lo) lo = n.midi; if (n.midi > hi) hi = n.midi; } if (hi < 0) { lo = 41; hi = 86; } if (hi - lo < 19) { const m = (lo + hi) / 2; lo = Math.round(m - 10); hi = lo + 19; } st.lo = lo; st.span = Math.ceil((hi - lo + 1) / 5); }
    const lo = st.lo, span = st.span;
    const ringOf = m => clamp(Math.floor((m - lo) / span), 0, 4), radOf = m => { const k = ringOf(m); return r0 + (k + clamp((m - lo - k * span + 0.5) / span, 0.1, 0.9)) * bw; };
    // checkered quadrants (ring × quadrant)
    if (p.dialChecker !== false) { g.fillStyle = 'rgba(179,194,220,.42)'; for (let k = 0; k < 5; k++) for (let q = 0; q < 4; q++) if ((k + q) % 2 === 0) { const a0 = -Math.PI / 2 + q * Math.PI / 2; g.beginPath(); g.arc(cx, cy, r0 + (k + 1) * bw, a0, a0 + Math.PI / 2); g.arc(cx, cy, r0 + k * bw, a0 + Math.PI / 2, a0, true); g.closePath(); g.fill(); } }
    // swept sector (bar so far)
    const ang = angOf(A.t); g.fillStyle = 'rgba(40,44,60,.07)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -Math.PI / 2, ang); g.closePath(); g.fill();
    const wg = g.createRadialGradient(cx, cy, r0, cx, cy, R); wg.addColorStop(0, rgba(p.dialNote || '#39b6ed', 0)); wg.addColorStop(1, rgba(p.dialNote || '#39b6ed', 0.16)); g.fillStyle = wg; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, ang - 0.45, ang); g.closePath(); g.fill();
    // rings
    g.strokeStyle = '#c3c6d0'; g.lineWidth = 0.6; for (let k = 0; k <= 5; k++) { g.beginPath(); g.arc(cx, cy, r0 + k * bw, 0, TAU); g.stroke(); }
    // ticks: 16 per bar, long on beats; beat labels 1 2 3 4
    g.strokeStyle = '#6a6a76'; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i / 16 * TAU, L = i % 4 ? 3 : 6; g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + L), cy + Math.sin(a) * (R + L)); } g.stroke();
    for (let b = 0; b < 4; b++) { const a = -Math.PI / 2 + b * Math.PI / 2; monoText(g, String(b + 1), cx + Math.cos(a) * (R + 11), cy + Math.sin(a) * (R + 11) + 2.2, 6.5, (A.beat === b + 1 && A.running) ? T.ink : T.inkSoft, 600, 'center'); }
    // ghost: last bar's notes still ahead of the needle (dashed = expected)
    const lw = Math.min(6, bw * 0.6), noteC = p.dialNote || '#39b6ed';
    if (p.dialGhost !== false) { g.strokeStyle = mix(noteC, '#ffffff', 0.55); g.lineWidth = Math.max(1, lw * 0.35); g.setLineDash([2, 2]); for (const n of A.visibleNotes(barStart - barLen, barStart)) { const a0 = angOf(n.t0 + barLen), a1 = angOf(Math.min(n.t1, barStart) + barLen); if (a1 <= ang) continue; arcSeg(g, cx, cy, radOf(n.midi), Math.max(a0, ang), a1); } g.setLineDash([]); }
    // played notes this bar
    g.strokeStyle = noteC; g.lineWidth = lw; g.lineCap = 'butt';
    for (const n of A.visibleNotes(barStart, A.t)) arcSeg(g, cx, cy, radOf(n.midi), Math.max(-Math.PI / 2, angOf(n.t0)), angOf(Math.min(n.t1, A.t)));
    // current notes = dark block at the needle tip
    g.strokeStyle = mix(noteC, '#0a2a44', 0.6); g.lineWidth = lw + 1.5; for (const n of A.activeNotes.values()) arcSeg(g, cx, cy, radOf(n.midi), ang - 0.07, ang);
    // needle + tip dot
    const nc = p.dialNeedle || '#3a3a44'; g.strokeStyle = nc; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang) * (R + 2), cy + Math.sin(ang) * (R + 2)); g.stroke();
    g.fillStyle = nc; g.beginPath(); g.arc(cx + Math.cos(ang) * (R + 2), cy + Math.sin(ang) * (R + 2), 2, 0, TAU); g.fill();
    // hub: BAR / n / beat
    g.fillStyle = '#ffffff'; g.strokeStyle = '#a0a2ac'; g.lineWidth = 0.7; g.beginPath(); g.arc(cx, cy, r0 * 0.94, 0, TAU); g.fill(); g.stroke();
    monoText(g, 'BAR', cx, cy - r0 * 0.42, Math.max(4, r0 * 0.2), T.inkSoft, 600, 'center');
    g.font = `700 ${Math.max(7, r0 * 0.62)}px ${T.sans}`; g.fillStyle = T.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(A.bar || 1), cx, cy + r0 * 0.05); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    monoText(g, `${A.beat || 1} / 4`, cx, cy + r0 * 0.66, Math.max(4, r0 * 0.2), T.inkSoft, 500, 'center');
    // legend: 5 ranges, highest first, dark → light squares
    const lf = clamp(Math.min(w, h) / 45, 4.2, 6);
    for (let k = 4; k >= 0; k--) { const row = 4 - k, ly = y + 10 + row * lf * 1.5; g.fillStyle = mix('#3a3a44', '#d4d6dc', row / 4); g.fillRect(x + 8, ly - lf * 0.7, lf * 0.8, lf * 0.8); monoText(g, `${A.midiName(lo + k * span)}–${A.midiName(lo + (k + 1) * span - 1)}`, x + 8 + lf * 1.3, ly, lf, T.inkSoft, 500); }
    g.restore();
  }

  function dialOto(g, s) {
    const p = s.props; const { x, y, w, h } = s;
    panelFrame(g, s, { fill: '#eef0f1', brackets: false }); g.save(); clipTo(g, s, 1);
    const barLen = 240 / (A.bpm || 120), bf = clamp(A.barFrac || 0, 0, 1), barStart = A.t - bf * barLen;
    const R = Math.max(10, Math.min(w, h) * 0.38), cx = x + w * 0.5, cy = y + h * 0.5, hub = R * 0.17, ringK = [0.286, 0.53, 0.765, 1.0], outer = R * 1.1;
    const angOf = t => -Math.PI / 2 + (t - barStart) / barLen * TAU, ang = angOf(A.t);
    const radOf = m => { const o = clamp((m - 36) / 12, -0.4, 3.6), i = Math.floor(clamp(o, 0, 2.999)); return R * (o < 0 ? ringK[0] + o * 0.2 : ringK[i] + (ringK[i + 1] - ringK[i]) * (o - i)); };
    g.fillStyle = T.blue; g.globalAlpha = 0.55; g.beginPath(); g.arc(x + 12, y + 12, 2.2, 0, TAU); g.fill(); monoText(g, String(A.hitCount % 100), x + 18, y + 15, 7, T.inkSoft, 600); g.globalAlpha = 1;
    // rings C2..C5 + outer
    g.strokeStyle = '#c7c9d2'; g.lineWidth = 0.6; [...ringK, 1.1].forEach(k => { g.beginPath(); g.arc(cx, cy, R * k, 0, TAU); g.stroke(); });
    ['C2', 'C3', 'C4', 'C5'].forEach((l, i) => monoText(g, l, cx + 3, cy - R * ringK[i] - 2, 5.5, T.inkSoft));
    // 16 ticks on the outer ring + beat labels "1"(|) "—2" "3" "4—"
    g.strokeStyle = '#8a8c96'; g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i / 16 * TAU, L = i % 4 ? 2.5 : 5; g.moveTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer); g.lineTo(cx + Math.cos(a) * (outer + L), cy + Math.sin(a) * (outer + L)); } g.stroke();
    const lo = outer + 12; monoText(g, '1', cx, cy - lo + 2, 6.5, T.ink, 400, 'center'); monoText(g, '—2', cx + lo, cy + 2, 6.5, T.ink, 400, 'center'); monoText(g, '3', cx, cy + lo + 2, 6.5, T.ink, 400, 'center'); monoText(g, '4—', cx - lo, cy + 2, 6.5, T.ink, 400, 'center');
    // mint wedge (60°) + needle
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, outer); grd.addColorStop(0, 'rgba(192,216,204,0)'); grd.addColorStop(1, 'rgba(192,216,204,.75)');
    g.fillStyle = grd; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, outer, ang - Math.PI / 3, ang); g.closePath(); g.fill();
    g.strokeStyle = '#5a7a70'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer); g.stroke();
    // note arcs: newer = darker/thicker
    const col = p.color || '#3f57c8'; g.lineCap = 'butt';
    for (const n of A.visibleNotes(barStart, A.t)) { const age = clamp((A.t - n.t1) / barLen, 0, 1); g.strokeStyle = mix(col, '#c4d2ee', age * 0.8); g.lineWidth = 3 - 1.6 * age; arcSeg(g, cx, cy, radOf(n.midi), Math.max(-Math.PI / 2, angOf(n.t0)), angOf(Math.min(n.t1, A.t))); }
    // hub with bar number
    g.fillStyle = '#fff'; g.strokeStyle = '#9a9aa6'; g.lineWidth = 0.7; g.beginPath(); g.arc(cx, cy, hub, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = T.ink; g.font = `700 ${Math.max(6, hub * 1.05)}px ${T.sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(A.bar || 1), cx, cy + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.restore();
  }

  SECTIONS.polarDial = {
    label: '원형 다이얼 (BAR·음역 링, ORBIT/OTO)', group: '데이터',
    defaults: { color: '#3f57c8', dialStyle: '자동', dialNote: '#39b6ed', dialNeedle: '#3a3a44', dialChecker: true, dialGhost: true },
    draw(g, s, st) {
      const ds = s.props.dialStyle || '자동';
      const oto = ds === 'OTO' || (ds !== 'ORBIT' && isOtoLayout());
      if (oto) dialOto(g, s, st); else dialOrbit(g, s, st);
    }
  };

  // ================================================================ LINE GRAPHS — 6-band envelope / 5-line HIGH…LOW / classic
  const LG_MODES = ['6대역 엔벨로프', '5선 HIGH–LOW', '기존 (자동 스케일)'];
  const ENV6 = [['SUB', 20, 60, '#c4e0e8'], ['BASS', 60, 250, '#b4d8e4'], ['BODY', 250, 800, '#9ccbe0'], ['PRESENCE', 800, 3000, '#84b4d8'], ['HIGH', 3000, 8000, '#7a7acc'], ['AIR', 8000, 16000, '#6a5ab8']];

  function lgSample(st, p) {
    st.hist = st.hist || []; st.env = st.env || new Array(6).fill(0); st.ref = st.ref || new Array(6).fill(-50);
    if (st.lt !== undefined && A.t < st.lt - 0.5) { st.hist = []; st.env.fill(0); }
    if (!A.running || A.t === st.lt) { st.lt = A.t; return; }
    const dtA = st.lt === undefined ? 1 / 60 : clamp(A.t - st.lt, 0, 0.2); st.lt = A.t;
    const dec = Math.pow(clamp(p.lgDecay ?? 0.93, 0.5, 0.999), dtA * 60), row = [A.t];
    ENV6.forEach(([, f0, f1], i) => {
      const db = rangeDb(f0, f1); st.ref[i] = Math.max(db, st.ref[i] - 1.5 * dtA, -75);
      const lv = clamp((db - (st.ref[i] - 42)) / 42, 0, 1); st.env[i] = Math.max(lv, st.env[i] * dec); row.push(st.env[i]);
    });
    st.hist.push(row);
    const keep = Math.max(1, p.lgWindow ?? 6.4) + 0.5; while (st.hist.length && st.hist[0][0] < A.t - keep) st.hist.shift();
  }

  SECTIONS.lineGraphs = {
    label: '라인 그래프 (6대역 엔벨로프 / 5선 HIGH–LOW)', group: '스펙트럼',
    defaults: { title: '', lgMode: '6대역 엔벨로프', lgWindow: 6.4, lgDecay: 0.93 },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const mode = LG_MODES.includes(p.lgMode) ? p.lgMode : LG_MODES[0];
      panelFrame(g, s, { brackets: false }); g.save(); clipTo(g, s, 1);
      if (mode === LG_MODES[2]) { // classic (original behaviour)
        const names = ['sub', 'low', 'lowmid', 'mid', 'high', 'air']; st.h = st.h || names.map(() => []);
        names.forEach((n, i) => { st.h[i].push((A.bands && A.bands[n]) || 0); if (st.h[i].length > 150) st.h[i].shift(); });
        const lx = x + 34, lw = w - 50, rowH = (h - 24) / names.length;
        names.forEach((n, i) => { const yy = y + 14 + i * rowH; monoText(g, n.toUpperCase(), x + 8, yy + rowH * 0.6, 5, T.inkSoft); const arr = st.h[i]; let mx = 1e-6; for (const v of arr) if (v > mx) mx = v; g.strokeStyle = i % 2 ? T.blue : '#5a6fd0'; g.lineWidth = 0.8; g.beginPath(); arr.forEach((v, k) => { const xx = lx + k / 150 * lw, y2 = yy + rowH * 0.85 - v / mx * rowH * 0.7; k ? g.lineTo(xx, y2) : g.moveTo(xx, y2); }); g.stroke(); g.strokeStyle = '#d4d4dc'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(lx, yy + rowH * 0.85); g.lineTo(lx + lw, yy + rowH * 0.85); g.stroke(); });
        g.strokeStyle = '#3a3a48'; g.beginPath(); g.moveTo(x + w - 14, y + 10); g.lineTo(x + w - 14, y + h - 10); g.stroke(); const vy = y + h - 10 - clamp((A.rms || 0) * 6, 0, 1) * (h - 20); g.fillStyle = T.blue; g.fillRect(x + w - 17, vy, 6, 1.5);
        g.restore(); return;
      }
      lgSample(st, p);
      const win = Math.max(1, p.lgWindow ?? 6.4), H = st.hist || [];
      const top = y + (p.title ? 22 : 9);

      if (mode === LG_MODES[0]) { // ---- 6-band envelope history
        const labW = clamp(w * 0.22, 30, 60), L = x + labW, R = x + w - 10, bot = y + h - 14, rowH = (bot - top) / 6;
        const X = t => R - (A.t - t) / win * (R - L);
        const fs = clamp(Math.min(rowH * 0.3, (labW - 12) / 4.8), 4.5, 9);
        // now line + time axis
        g.strokeStyle = '#8a9096'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(R, top - 2); g.lineTo(R, bot + 2); g.stroke();
        for (let k = 0; k <= 4; k++) { const xx = L + (R - L) * k / 4; monoText(g, k === 4 ? 'now' : `-${(win * (4 - k) / 4).toFixed(1)}s`, xx, y + h - 4, clamp(fs * 0.75, 4.2, 6.5), T.inkSoft, 400, k === 0 ? 'left' : k === 4 ? 'right' : 'center'); }
        ENV6.forEach(([name, , , col], i) => {
          const base = top + (i + 1) * rowH - 2, amp = rowH * 0.82;
          g.font = `500 ${fs}px ${T.sans}`; g.fillStyle = '#8a8e98'; g.fillText(name, x + 8, top + i * rowH + rowH * 0.62);
          g.strokeStyle = '#e1e3e8'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(L, base); g.lineTo(R, base); g.stroke();
          if (!H.length) return;
          g.strokeStyle = col; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); let lastX = -1e9, n = 0;
          for (let k = 0; k < H.length; k++) { const xx = X(H[k][0]); if (xx < L - 1) continue; if (xx - lastX < 1 && k < H.length - 1) continue; lastX = xx; const yy = base - H[k][i + 1] * amp; n++ ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
          g.stroke();
          const last = H[H.length - 1]; g.fillStyle = col; g.beginPath(); g.arc(X(last[0]), base - last[i + 1] * amp, 2, 0, TAU); g.fill();
        });
      } else { // ---- 5 lines HIGH (top) … LOW (bottom) + peak cursor
        const L = x + 10, R = x + w - 12, b0 = y + h - 14, gap = (b0 - top - 8) / 4.8, t0 = top + 8 + gap * 0.8;
        const X = t => R - (A.t - t) / win * (R - L);
        const rowsV = [r => Math.max(r[5], r[6]), r => r[4], r => r[3], r => r[2], r => Math.max(r[1], r[0] * 0.9)];
        monoText(g, 'HIGH', x + 8, top + 4, 6, '#b0b2b7', 600); monoText(g, 'LOW', x + 8, y + h - 5, 6, '#b0b2b7', 600);
        const grad = g.createLinearGradient(L, 0, R, 0); grad.addColorStop(0, '#a8acb2'); grad.addColorStop(1, '#9cc0c8');
        let pkV = 0.12, pkT = null, pkY = 0;
        rowsV.forEach((fn, i) => {
          const base = t0 + i * gap, amp = gap * 0.8;
          g.strokeStyle = grad; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); let lastX = -1e9, n = 0;
          if (!H.length) { g.moveTo(L, base); g.lineTo(R, base); }
          for (let k = 0; k < H.length; k++) { const xx = X(H[k][0]); if (xx < L - 1) continue; const v = fn(H[k]); if (v > pkV) { pkV = v; pkT = H[k][0]; pkY = base - v * amp; } if (xx - lastX < 1 && k < H.length - 1) continue; lastX = xx; const yy = base - v * amp; n++ ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
          g.stroke();
        });
        // dotted cursor at "now" + PK crosshair
        g.strokeStyle = '#8a9096'; g.lineWidth = 0.6; g.setLineDash([1.5, 2]); g.beginPath(); g.moveTo(R, top); g.lineTo(R, y + h - 6); g.stroke(); g.setLineDash([]);
        if (pkT !== null) {
          const px = X(pkT); g.strokeStyle = T.ink; g.lineWidth = 0.7; g.beginPath(); g.moveTo(px - 4, pkY); g.lineTo(px + 4, pkY); g.moveTo(px, pkY - 4); g.lineTo(px, pkY + 4); g.stroke();
          g.strokeStyle = 'rgba(42,42,51,.35)'; g.lineWidth = 0.5; g.setLineDash([1, 2]); g.beginPath(); g.moveTo(px + 4, pkY); g.lineTo(R, pkY); g.stroke(); g.setLineDash([]);
          monoText(g, `+PK T=${(A.t - pkT).toFixed(2)}`, R - 3, clamp(pkY - 4, top + 6, y + h - 8), 6, T.ink, 600, 'right');
        }
      }
      g.restore();
    }
  };

  // ---------------------------------------------------------------- property UI + Korean labels
  Object.assign(PROP_UI, {
    blobMode: BLOB_MODES, blobTrack: 'bool', blobSpike: [0, 2, 0.1], blobLabel: 'text',
    dialStyle: ['자동', 'ORBIT', 'OTO'], dialNote: 'color', dialNeedle: 'color', dialChecker: 'bool', dialGhost: 'bool',
    lgMode: LG_MODES, lgWindow: [1, 15, 0.1], lgDecay: [0.8, 0.99, 0.01],
  });
  Object.assign(PROP_LABEL, {
    blobMode: '블롭 렌더 방식', blobTrack: '추적 박스·주석', blobSpike: '강타 가시 세기', blobLabel: '라벨 박스 글자(cyanLiquid)',
    dialStyle: '다이얼 스타일 (자동=OTO 부품 있으면 OTO)', dialNote: '음표 호 색(ORBIT)', dialNeedle: '바늘 색(ORBIT)', dialChecker: '사분면 체커 음영', dialGhost: '지난 마디 음표 점선',
    lgMode: '그래프 방식', lgWindow: '보이는 시간(초)', lgDecay: '엔벨로프 감쇠(프레임당)',
  });
})();
