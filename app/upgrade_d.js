// ===== Upgrade D — OTO parts (spiral · meters · waveBurst · hexHeat · playerBar) + textStorm (camera, cursor, character variants, route.log mode)
// Specs: analysis/CATALOG.md B-3 / B-26, analysis/reels/DgZ8-t8zTv5.md (OTO), DgFWALUTqRa.md S1, DgBydYST3qk.md S3 (route.log).
// Loads after all section files. Only reassigns SECTIONS.<key> and extends PROP_UI / PROP_LABEL.
(() => {
  // ---------------------------------------------------------------- local helpers
  const rgbOf = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); const n = m ? parseInt(m[1], 16) : 0x808080; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const gauss = () => { let u = 0; for (let i = 0; i < 3; i++) u += Math.random(); return (u - 1.5) / 0.5; };
  const ease3 = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const dbTxt = v => (v > -80 && isFinite(v)) ? v.toFixed(1) : '—';
  // time-jump guard + frame delta (A.dt only advances while running)
  const tick = st => { const jumped = st._lt !== undefined && A.t < st._lt - 0.5; const dt = jumped ? 0 : clamp(A.t - (st._lt ?? A.t), 0, 0.1); st._lt = A.t; return { jumped, dt }; };
  // dominant note: strongest active tracked note, else top chroma class
  const domNote = () => {
    let best = null; if (A.activeNotes) for (const n of A.activeNotes.values()) if (!best || n.vel > best.vel) best = n;
    if (best) return A.midiName(best.midi);
    if (A.running && A.chroma && A.rms > 0.003) { const top = A.chroma.indexOf(Math.max(...A.chroma)); return NOTE_NAMES[top] + '3'; }
    return null;
  };
  // sample-and-hold every `every` seconds on exact multiples (5.00, 10.00 …)
  const hold = (st, key, every, sample) => { const slot = Math.floor(A.t / Math.max(0.05, every)); const h = st[key] = st[key] || { slot: -1, cur: null, prev: null }; if (slot !== h.slot) { h.slot = slot; h.prev = h.cur; h.cur = sample(); } return h; };
  const serif = (g, txt, x, y, size, color = '#55555e', italic = true) => { g.font = `${italic ? 'italic ' : ''}${size}px ${T.serif}`; g.fillStyle = color; g.fillText(txt, x, y); };
  const metaLines = (p, label) => [`tempo  ${Math.round(A.bpm)}`, `key  ${A.key}`, `loudness  ${A.lufsS > -69 ? A.lufsS.toFixed(1) : '—'} LUFS`, `bar  ${A.bar}  ·  beat  ${A.beat}`, `${label}  ·  no.  ${p.no ?? 26}`];

  // ================================================================ SPIRAL (OTO S1)
  // 2-arm log spiral of deposited particles, very slow audio-modulated rotation, satellite dots on the outer ring,
  // "heart · {note}" node with glow + leader, meta 6 lines, bottom-right L·R readout held for `spEvery` s (5.00 s in the reel).
  SECTIONS.spiral = {
    label: '나선 입자 + 메타 정보 (oto)', group: '생성',
    defaults: { name: '261113 Piano House', no: 26, color1: '#2f9a9a', color2: '#2a2a30', spRot: 0.1, spEvery: 5, spSats: 8, spLabel: 'spiral' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
      g.save(); clipTo(g, s, 1);
      const { jumped, dt } = tick(st);
      const R = Math.min(w * 0.34, h * 0.41), cx = x + w * 0.54, cy = y + h * 0.43, kR = R / 109;
      const k = clamp(Math.min(w / 320, h / 265), 0.6, 1.6);
      // offscreen deposit canvas in un-rotated spiral space (centre = canvas centre)
      const S2 = Math.max(8, Math.ceil(R * 2.3)); const c = off('spd' + s.id, S2, S2); const cg = c.getContext('2d');
      if (!st.init || jumped || st.S2 !== S2) { cg.clearRect(0, 0, S2, S2); st.init = true; st.S2 = S2; st.rot = st.rot || 0; st.sw = []; st.fade = 0; }
      const energy = A.running ? clamp(A.rms * 8, 0, 1) : 0;
      st.rot += dt * (p.spRot ?? 0.1) * (0.25 + 1.5 * energy);
      if (A.running) {
        const th0 = Math.PI * 4.2, kk = Math.log(17.3) / th0, hc = S2 / 2;
        const c1 = rgbOf(p.color1), c2 = rgbOf(p.color2), sky = [191, 224, 236], deep = [40, 110, 104];
        const n = Math.round(clamp(A.rms * 900, 0, 60));
        const lowShare = A.bands.low / (A.bands.low + A.bands.high + 1e-6);
        for (let i = 0; i < n; i++) {
          const arm = rnd() < lowShare ? 0 : 1; const th = th0 * Math.sqrt(rnd());
          const r = R * 0.95 * Math.exp(kk * (th - th0)); const a = th + arm * Math.PI;
          const sig = (2 + 0.06 * r / kR) * kR; const fr = r / R;
          const col = arm ? (fr < 0.22 ? deep : mix(c1, sky, clamp((fr - 0.3) / 0.7, 0, 1))) : c2;
          cg.fillStyle = rgba(col, (0.8 - 0.6 * fr) * rnd(0.5, 1));
          cg.fillRect(hc + Math.cos(a) * r + gauss() * sig, hc + Math.sin(a) * r + gauss() * sig, 1.2, 1.2);
        }
        // slow fade keeps the arms dense but never solid
        if (++st.fade % 8 === 0) { cg.globalCompositeOperation = 'destination-out'; cg.fillStyle = 'rgba(0,0,0,0.035)'; cg.fillRect(0, 0, S2, S2); cg.globalCompositeOperation = 'source-over'; }
      }
      // guides: outer ring, dashed inner ring, cross axes + ticks
      g.strokeStyle = '#99aaaa'; g.lineWidth = 0.8; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      g.strokeStyle = '#3a3a40'; g.lineWidth = 0.6; g.setLineDash([2, 3]); g.beginPath(); g.arc(cx, cy, R * 0.68, 0, 7); g.stroke(); g.setLineDash([]);
      const ax = R * 1.24; g.beginPath(); g.moveTo(cx - ax, cy); g.lineTo(cx + ax, cy); g.moveTo(cx, cy - ax); g.lineTo(cx, cy + ax);
      [-0.9, -0.45, 0.45, 0.9].forEach(f => { g.moveTo(cx - 2.5, cy + f * R); g.lineTo(cx + 2.5, cy + f * R); }); g.stroke();
      // rotated deposit
      g.save(); g.translate(cx, cy); g.rotate(st.rot); g.drawImage(c, -S2 / 2, -S2 / 2); g.restore();
      // satellites on the outer ring (rotate at half speed, LOW hits make one swell)
      const ns = Math.round(p.spSats ?? 8); const hr = hashRand(s.id * 7919 + 13);
      if (!st.sats || st.sats.length !== ns) st.sats = Array.from({ length: ns }, (_, i) => ({ a: (i + hr() * 0.6) / Math.max(1, ns) * Math.PI * 2, s: 2 + hr() * 1, mint: i === 2 }));
      for (const ht of A.newHits) if (ht.band === 'LOW' && ns) st.sw[Math.floor(rnd(ns))] = 1;
      st.sats.forEach((q, i) => {
        const a = q.a + st.rot * 0.5; const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; const sw = st.sw[i] || 0; st.sw[i] = sw * Math.pow(0.02, dt);
        const glow = Math.abs(Math.sin(a)) > 0.85 || sw > 0.1;
        if (glow) { const gr = g.createRadialGradient(px, py, 0, px, py, (6 + sw * 6) * kR); gr.addColorStop(0, 'rgba(60,170,170,.55)'); gr.addColorStop(1, 'rgba(60,170,170,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, (6 + sw * 6) * kR, 0, 7); g.fill(); }
        g.fillStyle = q.mint ? '#78ccb4' : '#242a2a'; g.beginPath(); g.arc(px, py, (q.s + sw * 1.8) * kR, 0, 7); g.fill();
      });
      // heart node at the teal arm's end + leader + note label (label changes on beats)
      const thE = Math.PI * 4.2 - 0.25, rE = R * 0.95 * Math.exp(Math.log(17.3) / (Math.PI * 4.2) * -0.25), aE = thE + Math.PI + st.rot;
      const nx = cx + Math.cos(aE) * rE, ny = cy + Math.sin(aE) * rE;
      if (A.beatTick || !st.heart) { const nn = domNote(); if (nn) st.heart = nn; }
      const pulse = clamp(A.bands.low * 10, 0, 1);
      const gr = g.createRadialGradient(nx, ny, 0, nx, ny, (8 + pulse * 6) * kR); gr.addColorStop(0, 'rgba(36,96,204,.6)'); gr.addColorStop(1, 'rgba(36,96,204,0)'); g.fillStyle = gr; g.beginPath(); g.arc(nx, ny, (8 + pulse * 6) * kR, 0, 7); g.fill();
      g.fillStyle = '#1a2a5a'; g.beginPath(); g.arc(nx, ny, 3.2 * kR, 0, 7); g.fill();
      const lx = nx + Math.cos(aE) * 16 * kR, ly = ny + Math.sin(aE) * 16 * kR + 3;
      g.strokeStyle = '#55555e'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(lx, ly); g.stroke();
      g.textAlign = Math.cos(aE) >= 0 ? 'left' : 'right'; serif(g, `heart  ·  ${st.heart || '—'}`, lx + (Math.cos(aE) >= 0 ? 2 : -2), ly - 1, 8.5 * k); g.textAlign = 'left';
      // meta block (title ≈15px, rest ≈9px in the reel)
      const rd = hold(st, 'rd', p.spEvery ?? 5, () => ({ L: A.running ? A.peakL : -99, R: A.running ? A.peakR : -99, lufs: A.lufsS }));
      serif(g, p.name || '', x + 10 * k, y + 20 * k, 14 * k, '#4a4a52');
      metaLines(p, p.spLabel || 'spiral').forEach((l, i) => serif(g, l, x + 11 * k, y + (36 + i * 11) * k, 8.5 * k));
      // bottom-right two-channel readout, stepped every spEvery seconds (current + previous)
      g.textAlign = 'left'; const rx = cx + R * 0.6, ry = cy + R + 4 * k;
      if (rd.cur) serif(g, `${dbTxt(rd.cur.L)}  ·  ${dbTxt(rd.cur.R)}`, rx, ry, 7.5 * k);
      if (rd.prev) serif(g, `${dbTxt(rd.prev.L)}  ·  ${dbTxt(rd.prev.R)}`, rx, ry + 9.5 * k, 7.5 * k, '#8a8a92');
      g.restore();
    }
  };

  // ================================================================ METERS (OTO S4a–d)
  // (a) level history: circular sweep of `mtBars` slots sampled every `mtStep` s (0.433 s) — written this sweep black,
  //     previous sweep light grey, blue smoothed line + blue write cursor, "0" tag.
  // (b) envelope line: grey raw + 2 px blue low-passed, fast scroll, 4×4 grid.
  // (c) 24 log bands, black bars, loudest band blue, blue peak-hold dashes.
  // (d) polar stereo scope: circle + 8 rays, older dots black, newest blue.
  SECTIONS.meters = {
    label: '소형 미터 4종 (레벨·라인·막대·스코프)', group: '스펙트럼',
    defaults: { mtStep: 0.433, mtBars: 24, mtFall: 0.35 },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const { jumped, dt } = tick(st);
      const wts = [90, 115, 115, 116], gap = clamp(h * 0.028, 3, 14), tot = wts.reduce((a, b) => a + b, 0), avail = h - gap * 3;
      const N = Math.max(4, Math.round(p.mtBars ?? 24));
      if (!st.lv || st.lv.length !== N || jumped) { st.lv = new Float32Array(N).fill(-1); st.idx = 0; st.slot = -1; st.acc = 0; st.accN = 0; st.eb = []; st.es = []; st.pk = new Float32Array(24); }
      let by = y;
      for (let kq = 0; kq < 4; kq++) {
        const bh = avail * wts[kq] / tot;
        g.fillStyle = '#f1f2f2'; g.strokeStyle = '#c0c4c4'; g.lineWidth = 1; g.fillRect(x, by, w, bh); g.strokeRect(x + 0.5, by + 0.5, w - 1, bh - 1);
        g.save(); g.beginPath(); g.rect(x + 1, by + 1, w - 2, bh - 2); g.clip();
        g.strokeStyle = '#dcdee0'; g.lineWidth = 0.5; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(x + i * w / 4, by); g.lineTo(x + i * w / 4, by + bh); g.moveTo(x, by + i * bh / 4); g.lineTo(x + w, by + i * bh / 4); } g.stroke();
        if (kq === 0) {
          if (A.running) { st.acc += A.rmsDb; st.accN++; }
          const step = Math.max(0.05, p.mtStep ?? 0.433); const slot = Math.floor(A.t / step);
          if (slot !== st.slot && A.running) { if (st.slot >= 0 && st.accN) { const db = st.acc / st.accN; st.lv[st.idx] = clamp((db + 54) / 48, 0, 1); st.idx = (st.idx + 1) % N; } st.slot = slot; st.acc = 0; st.accN = 0; }
          const L = x + 4, W = w - 8, sw = W / N, base = by + bh - 4, H = bh - 10;
          for (let i = 0; i < N; i++) { const v = st.lv[i]; const xx = L + i * sw; if (v < 0) { g.fillStyle = '#d6d8da'; g.fillRect(xx, base - 1, sw * 0.62, 1); continue; } g.fillStyle = i < st.idx ? '#141a1a' : '#c4c6cc'; g.fillRect(xx, base - v * H, sw * 0.62, Math.max(1, v * H)); }
          g.strokeStyle = '#2460c0'; g.lineWidth = 1.5; g.beginPath(); let started = false;
          for (let i = 0; i < N; i++) { const a = st.lv[(i - 1 + N) % N], b = st.lv[i], c = st.lv[(i + 1) % N]; if (b < 0) { started = false; continue; } const v = (Math.max(a, 0) * (a >= 0) + b * 2 + Math.max(c, 0) * (c >= 0)) / (2 + (a >= 0) + (c >= 0)); const xx = L + (i + 0.31) * sw, yy = base - v * H - 2; started ? g.lineTo(xx, yy) : g.moveTo(xx, yy); started = true; }
          g.stroke();
          g.fillStyle = '#2460c0'; g.fillRect(L + st.idx * sw - 1, by + 2, 1.4, bh - 4);
          monoText(g, '0', x + w - 6, by + bh - 4, 5.5, '#8a8a96', 400, 'right');
        }
        if (kq === 1) {
          if (A.running && dt > 0) { const v = clamp((A.rmsDb + 60) / 54, 0, 1) * 0.6 + clamp(A.bands.low * 6, 0, 1) * 0.4; st.eb.push(v); const prev = st.es.length ? st.es[st.es.length - 1] : v; st.es.push(lerp(prev, v, 0.18)); if (st.eb.length > 100) { st.eb.shift(); st.es.shift(); } }
          [[st.eb, '#9a9aa6', 0.7], [st.es, '#2460c0', 2]].forEach(([arr, col, lw]) => { if (arr.length < 2) return; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); arr.forEach((v, i) => { const xx = x + 3 + i / 99 * (w - 6), yy = by + bh * 0.88 - v * bh * 0.76; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }); g.stroke(); });
        }
        if (kq === 2) {
          const nb = 24, W = w - 10, sw = W / nb, H = bh - 12, base = by + bh - 3; const vals = new Array(nb).fill(0); let mi = -1, mv = 0;
          if (A.specS) { for (let i = 0; i < nb; i++) { const b0 = A.binOf(40 * Math.pow(400, i / nb)), b1 = Math.max(b0, A.binOf(40 * Math.pow(400, (i + 1) / nb)) - 1); let m = -200; for (let b = b0; b <= b1; b++) m = Math.max(m, A.specS[b]); vals[i] = A.running ? clamp((m + 88) / 62, 0, 1) : 0; if (vals[i] > mv) { mv = vals[i]; mi = i; } } }
          for (let i = 0; i < nb; i++) {
            st.pk[i] = Math.max(st.pk[i] - dt * (p.mtFall ?? 0.35), vals[i]); const xx = x + 5 + i * sw;
            g.fillStyle = i === mi ? '#2460c0' : '#0c1818'; g.fillRect(xx, base - vals[i] * H, sw * 0.62, vals[i] * H);
            if (st.pk[i] > 0.02) { g.fillStyle = '#2460c0'; g.fillRect(xx, base - st.pk[i] * H - 3, sw * 0.62, 1.2); }
          }
        }
        if (kq === 3) {
          const cx = x + w / 2, cy = by + bh / 2, r = Math.min(w, bh) * 0.28;
          g.strokeStyle = '#a8acb2'; g.lineWidth = 0.6; g.beginPath(); g.arc(cx, cy, r, 0, 7);
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.moveTo(cx - Math.cos(a) * r * 1.3, cy - Math.sin(a) * r * 1.3); g.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3); } g.stroke();
          if (A.running && A.waveL && A.waveR) {
            let pk = 0; for (let i = 0; i < 2048; i += 16) pk = Math.max(pk, Math.abs(A.waveL[i]), Math.abs(A.waveR[i]));
            st.sg = Math.max((st.sg || 0.05) * 0.995, pk, 0.02); const gn = r * 1.35 / st.sg;
            for (let i = 0; i < 2048; i += 4) { const l = A.waveL[i], rr = A.waveR[i]; const m = (l + rr) * 0.707, sd = (l - rr) * 0.707; g.fillStyle = i < 1536 ? 'rgba(20,24,28,.45)' : 'rgba(36,96,192,.7)'; g.fillRect(cx + sd * gn, cy - m * gn, 1, 1); }
          }
        }
        g.restore(); by += bh + gap;
      }
    }
  };

  // ================================================================ WAVE BURST / SYNAPSE (OTO S5)
  // Branches ACCUMULATE (baked into an offscreen layer) — sparse at first, grows ~8 s, then holds (wbMax trees);
  // after the cap hits only flash transient twigs. 3 vertical waveforms, centre node, dashed + solid circle, long ellipse, satellites.
  SECTIONS.waveBurst = {
    label: '세로 파형 + 신경망 입자 폭발 (누적)', group: '생성',
    defaults: { name: '261113 Piano House', no: 26, wbLabel: 'synapse', wbMax: 70 },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; panelFrame(g, s, { fill: '#eef0f1', brackets: false });
      g.save(); clipTo(g, s, 1);
      const { jumped, dt } = tick(st);
      const k = clamp(w / 175, 0.6, 1.6), cx = x + w * 0.5, cy = y + h * 0.51, U = Math.min(w, h * 0.6);
      const W = Math.round(w), H = Math.round(h); const c = off('wb' + s.id, W, H); const cg = c.getContext('2d');
      if (!st.trees || jumped) { st.trees = []; st.dots = []; st.live = []; st.tw = []; cg.clearRect(0, 0, W, H); st.W = W; st.H = H; }
      const lcx = cx - x, lcy = cy - y;
      const drawTree = (ctx, t, frac, ox, oy, alpha) => { const n = Math.ceil(t.seg.length * frac); ctx.strokeStyle = t.col; ctx.lineWidth = 0.55; ctx.globalAlpha = alpha; ctx.beginPath(); for (let i = 0; i < n; i++) { const q = t.seg[i]; ctx.moveTo(ox + q[0] * U, oy + q[1] * U); ctx.lineTo(ox + q[2] * U, oy + q[3] * U); } ctx.stroke(); ctx.globalAlpha = 1; };
      const bakeDots = (ctx, arr) => { for (const d of arr) { ctx.fillStyle = d[2] ? 'rgba(58,163,154,.35)' : 'rgba(110,110,120,.3)'; ctx.fillRect(lcx + d[0] * U, lcy + d[1] * U, 1, 1); } };
      if (st.W !== W || st.H !== H) { cg.clearRect(0, 0, W, H); st.W = W; st.H = H; st.trees.forEach(t => drawTree(cg, t, 1, lcx, lcy, 0.7)); bakeDots(cg, st.dots); }
      const mkTree = (big, scale) => {
        const seg = []; const grow = (px, py, a, len, d) => { let qx = px, qy = py; const steps = 3; for (let i = 0; i < steps; i++) { a += rnd(-0.45, 0.45); const nx = qx + Math.cos(a) * len / steps, ny = qy + Math.sin(a) * len / steps; seg.push([qx, qy, nx, ny]); qx = nx; qy = ny; } if (d > 0) { grow(qx, qy, a + rnd(0.3, 0.8), len * 0.6, d - 1); grow(qx, qy, a - rnd(0.3, 0.8), len * 0.6, d - 1); } };
        grow(0, 0, rnd(Math.PI * 2), rnd(0.12, 0.26) * scale * (big ? 1.4 : 1), big ? 3 : 2);
        return { seg, col: rnd() < 0.45 ? '#3a6ad0' : (rnd() < 0.2 ? '#3aa39a' : '#22262a'), born: A.t };
      };
      const max = Math.round(p.wbMax ?? 70);
      for (const ht of A.newHits) {
        const big = ht.band === 'LOW';
        if (st.trees.length < max) { const scale = clamp(0.35 + st.trees.length / 30, 0.35, 1); const t = mkTree(big, scale); st.trees.push(t); st.live.push(t); const nd = big ? 26 : 12; const nds = []; for (let i = 0; i < nd; i++) nds.push([gauss() * 0.17, gauss() * 0.17, rnd() < 0.6]); st.dots.push(...nds); bakeDots(cg, nds); }
        else if (rnd() < 0.6) st.tw.push(mkTree(big, 0.8));
      }
      if (st.dots.length > 5000) st.dots.splice(0, st.dots.length - 5000);
      // bake finished growth
      st.live = st.live.filter(t => { if (A.t - t.born >= 0.35) { drawTree(cg, t, 1, lcx, lcy, 0.7); return false; } return true; });
      g.drawImage(c, x, y);
      for (const t of st.live) drawTree(g, t, clamp((A.t - t.born) / 0.35, 0.05, 1), cx, cy, 0.7);
      st.tw = st.tw.filter(t => A.t - t.born < 0.7); for (const t of st.tw) { const a = (A.t - t.born) / 0.7; drawTree(g, t, clamp(a * 3, 0, 1), cx, cy, (1 - a) * 0.5); }
      // vertical waveforms (3 colours, full height, small amplitude)
      if (A.wave) { [['#5fc0b0', -4, 0], ['#4a7ad0', 0, 300], ['#aaaaaa', 4, 700]].forEach(([col, dx, o]) => { g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath(); const n = 160; for (let i = 0; i < n; i++) { const v = A.running ? A.wave[(i * 8 + o) % A.wave.length] : 0; const yy = y + 4 + i / (n - 1) * (h - 8); const xx = cx + dx * k + v * w * 0.08; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }); }
      // rings, ellipse, satellites
      g.strokeStyle = '#3a3a40'; g.lineWidth = 0.5; g.setLineDash([1.5, 2.5]); g.beginPath(); g.arc(cx, cy, w * 0.46, 0, 7); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#7a7a84'; g.beginPath(); g.arc(cx, cy, w * 0.3, 0, 7); g.stroke();
      g.beginPath(); g.ellipse(cx, cy, w * 0.56, w * 0.13, 0, 0, 7); g.stroke();
      st.rot = (st.rot || 0) + dt * 0.08;
      for (let i = 0; i < 5; i++) { const a = i * 1.27 + st.rot; g.fillStyle = i === 1 ? '#5fc0b0' : '#26262c'; g.beginPath(); g.arc(cx + Math.cos(a) * w * 0.46, cy + Math.sin(a) * w * 0.46, 1.8 * k, 0, 7); g.fill(); }
      // centre node: black disc + teal core, pulses with low band
      const pr = (3.2 + clamp(A.bands.low * 10, 0, 1) * 3) * k;
      g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.fill(); g.fillStyle = '#5fc0b0'; g.beginPath(); g.arc(cx, cy, pr * 0.45, 0, 7); g.fill();
      // labels
      if (A.beatTick || !st.note) { const nn = domNote(); if (nn) st.note = nn; }
      if (st.note) serif(g, st.note, cx + w * 0.34, cy - w * 0.05, 7.5 * k);
      serif(g, p.name || '', x + 9 * k, y + 16 * k, 9.5 * k, '#4a4a52');
      metaLines(p, p.wbLabel || 'synapse').forEach((l, i) => serif(g, l, x + 10 * k, y + (28 + i * 9.5) * k, 7 * k));
      const rd = hold(st, 'rd', 5, () => ({ L: A.running ? A.peakL : -99, R: A.running ? A.peakR : -99 }));
      if (rd.cur) { g.textAlign = 'center'; serif(g, `${dbTxt(rd.cur.L)}  ·  ${dbTxt(rd.cur.R)}`, cx, Math.min(y + h - 8, cy + w * 0.58), 7 * k, '#8a8a92'); g.textAlign = 'left'; }
      g.restore();
    }
  };

  // ================================================================ HEX HEATMAP (OTO S7)
  // Default: note-accumulation histogram — x = pitch (lo..hi), y = position in bar, no decay (hxDecay optional).
  // Flat-top hexes, ramp #8fd8b8→#54b4b4→#3c90cc→#1c4ca8, blue glow under dense cells. Old spectrum behaviour kept as hxMode option.
  const HX_STOPS = ['#8fd8b8', '#54b4b4', '#3c90cc', '#1c4ca8'].map(rgbOf);
  const HX_LV = 14; const HX_COL = Array.from({ length: HX_LV }, (_, i) => { const t = i / (HX_LV - 1) * 3; const j = Math.min(2, Math.floor(t)); return rgba(mix(HX_STOPS[j], HX_STOPS[j + 1], t - j), 0.55 + 0.45 * i / (HX_LV - 1)); });
  let hxGlow = null;
  const glowSprite = () => { if (hxGlow) return hxGlow; hxGlow = document.createElement('canvas'); hxGlow.width = hxGlow.height = 32; const q = hxGlow.getContext('2d'); const gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(36,110,216,.55)'); gr.addColorStop(1, 'rgba(36,110,216,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return hxGlow; };
  SECTIONS.hexHeat = {
    label: '육각형 히트맵 (노트 누적)', group: '스펙트럼',
    defaults: { cols: 30, rows: 11, lo: 36, hi: 96, hxMode: '노트 누적', hxDecay: 0 },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const { jumped, dt } = tick(st);
      const cols = Math.max(2, Math.round(p.cols || 30)), rows = Math.max(1, Math.round(p.rows || 11)), n = cols * rows;
      if (!st.heat || st.heat.length !== n || jumped || st.mode !== p.hxMode) { st.heat = new Float32Array(n); st.maxV = 1; st.seen = new WeakSet(); st.mode = p.hxMode; }
      const H = st.heat; const lo = p.lo ?? 36, hi = Math.max(lo + 1, p.hi ?? 96);
      const colOf = m => clamp(Math.round((m - lo) / (hi - lo) * (cols - 1)), 0, cols - 1);
      const add = (c, r, v) => { if (c < 0 || c >= cols || r < 0 || r >= rows) return; const i = r * cols + c; H[i] += v; if (H[i] > st.maxV) st.maxV = H[i]; };
      const splat = (c, r, v) => { add(c, r, v); add(c - 1, r, v * 0.3); add(c + 1, r, v * 0.3); add(c, r - 1, v * 0.3); add(c, r + 1, v * 0.3); };
      if (p.hxMode === '스펙트럼 (감쇠)') {
        if (A.specS) for (let c = 0; c < cols; c++) { const f = 50 * Math.pow(160, c / (cols - 1)); const v = A.running ? clamp((specDbAt(f) + 85) / 60, 0, 1) : 0; for (let r = 0; r < rows; r++) { const i = r * cols + c; const tgt = v > (r + 0.5) / rows * 0.9 ? 1 : 0; H[i] = Math.max(H[i] * Math.pow(0.4, dt), tgt * (0.6 + v * 0.4)); } }
        st.maxV = 1;
      } else if (A.running) {
        const row = clamp(Math.floor(A.barFrac * rows), 0, rows - 1);
        if (A.activeNotes) for (const nt of A.activeNotes.values()) { const c = colOf(nt.midi); if (!st.seen.has(nt)) { st.seen.add(nt); splat(c, row, 1); } add(c, row, dt * 1.5 * (0.5 + (nt.vel || 0))); }
        for (const ht of A.newHits) { const f = ht.band === 'LOW' ? 0.12 : ht.band === 'MID' ? 0.5 : 0.85; splat(colOf(lo + (hi - lo) * f) + Math.round(rnd(-2, 2)), row, 0.45); }
        if (p.hxDecay > 0 && dt > 0) { const kf = Math.pow(1 - clamp(p.hxDecay, 0, 0.95), dt); let mx = 1; for (let i = 0; i < n; i++) { H[i] *= kf; if (H[i] > mx) mx = H[i]; } st.maxV = mx; }
      }
      // flat-top hex grid geometry
      const r = Math.max(1, Math.min(w / ((cols - 1) * 1.5 + 2), h / ((rows + 0.5) * Math.sqrt(3)))); const rh = r * Math.sqrt(3) / 2;
      const gw = (cols - 1) * 1.5 * r + 2 * r, gh = (rows + 0.5) * 2 * rh; const ox = x + (w - gw) / 2 + r, oy = y + (h - gh) / 2 + rh;
      const norm = i => { const v = H[i] / st.maxV; return v <= 0 ? 0 : Math.sqrt(v); };
      const spr = glowSprite();
      for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) { const v = norm(rr * cols + c); if (v < 0.55) continue; const px = ox + c * 1.5 * r, py = oy + rr * 2 * rh + (c % 2) * rh; g.globalAlpha = clamp((v - 0.5) * 1.4, 0, 0.8); g.drawImage(spr, px - r * 2.6, py - r * 2.6, r * 5.2, r * 5.2); }
      g.globalAlpha = 1;
      const paths = Array.from({ length: HX_LV }, () => new Path2D());
      for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
        const v = norm(rr * cols + c); if (v < 0.04) continue; const lv = Math.min(HX_LV - 1, Math.floor(v * HX_LV)); const P = paths[lv];
        const px = ox + c * 1.5 * r, py = oy + rr * 2 * rh + (c % 2) * rh; const q = r * 0.9;
        P.moveTo(px + q, py); for (let i = 1; i < 6; i++) { const a = i * Math.PI / 3; P.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } P.closePath();
      }
      paths.forEach((P, i) => { g.fillStyle = HX_COL[i]; g.fill(P); });
    }
  };

  // ================================================================ PLAYER BAR (OTO S8)
  SECTIONS.playerBar = {
    label: '재생바 + 로고 (oto)', group: '공통',
    defaults: { logo: 'oto', total: '', frame: 'none', pbLen: 0.4, pbLag: 0.5 },
    draw(g, s) {
      const p = s.props; const { x, y, w, h } = s; panelFrame(g, s); const cy = y + h / 2, k = clamp(h / 30, 0.5, 2);
      const dur = A.sourceKind === 'file' && A.el && isFinite(A.el.duration) ? A.el.duration : (parseFloat(p.total) || 60);
      const mmss = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
      const L = w * clamp(p.pbLen ?? 0.4, 0.05, 0.85);
      g.strokeStyle = '#c5c5cc'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, cy); g.lineTo(x + 2 + L, cy); g.stroke();
      g.strokeStyle = '#44444c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, cy); g.lineTo(x + 2 + L * clamp(A.t / dur, 0, 1), cy); g.stroke();
      monoText(g, `${mmss(A.t - (p.pbLag ?? 0.5))} / ${mmss(dur)}`, x + L + 14 * k, cy + 3.5 * k, 10 * k, '#777777');
      g.font = `700 ${15 * k}px ${T.sans}`; g.fillStyle = '#1c1c22'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText(p.logo || '', x + w - 8 * k, cy + 5.5 * k); g.textAlign = 'left';
      g.fillStyle = '#2460cc'; g.beginPath(); g.arc(x + w - 3.5 * k, cy + 3.5 * k, 2.2 * k, 0, 7); g.fill();
    }
  };

  // ================================================================ TEXT STORM (DgFWALUTqRa S1 3D corridor / DgBydYST3qk S3 route.log)
  // Keeps every original prop & behaviour (lyrics order/unit/LRC, noise words with {hex}{deg}{min}{tc}{hz}, textScale, image + boil,
  // first-big-hit inverse card with bigWord). Adds: real camera (slow dolly / pan / yaw sway, scene whips + zoom punch on big hits),
  // typing + ▌ cursor, 3 font variants (Courier ink / small teal mono / CJK gothic), floor plane, character image variants with
  // slice+RGB glitch on entry, card text "NOT YET / T+…", and a flat route.log mode.
  const TS_FAM = [`"Courier New",${T.mono}`, T.mono, T.sans];
  const hasCJK = t => /[぀-ヿ㐀-鿿가-힯Ѐ-ӿ]/.test(t);
  const fitDraw = (ctx, im, rx, ry, rw, rh, ax, ay, crop = 1) => { const iw = im.naturalWidth, ih = im.naturalHeight * crop; if (!iw || !ih) return; const sc = Math.min(rw / iw, rh / ih); const dw = iw * sc, dh = ih * sc; ctx.drawImage(im, 0, 0, iw, ih, rx + (rw - dw) * ax, ry + (rh - dh) * ay, dw, dh); };
  SECTIONS.textStorm = {
    label: '텍스트 폭풍 (3D 복도·카메라·route.log)', group: '이미지',
    defaults: {
      lyrics: '', lyricOrder: '순서대로', lyricUnit: '줄', lyricSize: 22, textScale: 1.8, lyricEvery: 'LOW 타격', noise: 0.6,
      words: '解析中…\nSYNC LOST\nTRACK LOST\nFATAL 0x{hex}\nE{deg}°{min}\' {tc}\nPLAY {tc}\n{hz} Hz\nT+{tc}\nSEGFAULT 0x{hex}\nDO NOT LOOK AWAY', src: '', imgFrom: 9, color: '#3a9a98', max: 140, perspective: true, boil: true, flash: true, flashColor: '#1f4f55', bigWord: '',
      tsMode: '3D 복도', tsCam: 0.6, tsPunch: true, tsCursor: true, tsType: 0.15, tsChar: '장면마다 변형', tsInk: '#303030',
      tsLogTitle: 'route.log', tsLogWords: 'write 0010 1101\nsource unknown\ncrc 0x22\nsegment 07/12\ntrace lost\nsignal held\necho 0x14\nlink 01\ndepth 0.4m\nhandshake ok', tsCardText: 'NOT YET',
    },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      const logMode = p.tsMode === '평면 로그 (route.log)';
      panelFrame(g, s, { fill: logMode ? '#ebf6fa' : '#dfe5eb', brackets: false });
      g.save(); clipTo(g, s, 1);
      st.items = st.items || []; st.log = st.log || [];
      const jumped = st.lastT !== undefined && A.t < st.lastT - 0.5;
      if (jumped) { st.items = []; st.log = []; st.lyIdx = 0; st.lrcIdx = 0; st.didFirst = false; st.flashUntil = 0; st.cam = null; st.charShown = false; st.charVar = 0; }
      const dt = jumped ? 0 : clamp(A.t - (st.lastT ?? A.t), 0, 0.1); st.lastT = A.t;
      const words = (p.words || '').split('\n').filter(Boolean);
      const fill = wd => wd.replace('{hex}', () => Math.floor(rnd(0xFFFFFF)).toString(16).toUpperCase().padStart(6, '0')).replace('{deg}', () => 100 + Math.floor(rnd(40))).replace('{min}', () => Math.floor(rnd(60))).replace(/\{tc\}/g, () => A.fmtTime(A.t, false)).replace('{hz}', () => Math.round(A.specCentroid || 909));
      const sizes = [5.5, 6.5, 7.5, 8.5, 10, 13, 18]; const pickSize = () => sizes[Math.min(sizes.length - 1, Math.floor(Math.pow(rnd(), 2.2) * sizes.length))];
      const vocab = (p.tsLogWords || '').split('\n').map(l => l.trim()).filter(Boolean);
      const hex4 = () => Math.floor(rnd(0x10000)).toString(16).toUpperCase().padStart(4, '0');
      const noiseText = () => logMode ? (vocab.length ? `${pick(vocab)}  0x${hex4()}  ${pick(vocab)}` : (words.length ? fill(pick(words)) : '')) : (words.length ? fill(pick(words)) : '');
      const spawn = (txt, size, lyric) => {
        if (!txt) return;
        if (logMode) { st.logN = (st.logN || 0) + 1; st.log.push({ txt, born: A.t, lyric, bold: lyric || st.logN % 2 === 1, indent: !lyric && rnd() < 0.3 }); return; }
        const cjk = hasCJK(txt); const pr = rnd();
        st.items.push({ txt, u: rnd(0.0, 1), v: rnd(0.03, 0.97), d: rnd(), fx: rnd(-0.85, 0.85), size, plane: pr < 0.41 ? 0 : pr < 0.82 ? 1 : 2, fv: cjk ? 2 : (!lyric && rnd() < 0.3 ? 1 : 0), born: A.t, dark: lyric || rnd() < 0.3, hl: lyric ? rnd() < 0.25 : rnd() < 0.05, lyric });
      };
      // ---- user lyrics (unchanged logic) ----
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
        const trig = p.lyricEvery === '모든 타격' || (p.lyricEvery === 'LOW 타격' && ht.band === 'LOW');
        if (units.length && p.lyricOrder !== 'LRC 타임코드' && trig && !lyricUsed) {
          st.lyIdx = st.lyIdx || 0; const t = p.lyricOrder === '랜덤' ? units[Math.floor(rnd(units.length))] : units[st.lyIdx++ % units.length];
          spawn(t, lyricSz(), true); lyricUsed = true; continue;
        }
        if (rnd() > (ht.band === 'LOW' ? 0.75 : 0.4) * (units.length || lrc.length ? p.noise : 1)) continue;
        spawn(noiseText(), pickSize(), false);
      }
      if (p.lyricEvery === '마디' && A.barTick && units.length && p.lyricOrder !== 'LRC 타임코드') { st.lyIdx = st.lyIdx || 0; spawn(p.lyricOrder === '랜덤' ? units[Math.floor(rnd(units.length))] : units[st.lyIdx++ % units.length], lyricSz(), true); }
      if (st.items.length > p.max) st.items.splice(0, st.items.length - p.max);
      if (st.log.length > p.max) st.log.splice(0, st.log.length - p.max);

      // ---- camera: slow dolly/pan/yaw sway (speed follows energy) + scene whips (big hit / every 8 bars) + zoom punch ----
      const cam = st.cam = st.cam || { ph: rnd(10), from: [0, 0, 0], to: [0, 0, 0], t0: -9, punchT: -9, lastScene: -9 };
      const energy = A.running ? clamp(A.rms * 8, 0, 1) : 0;
      cam.ph += dt * (0.22 + energy * 0.8);
      const kE = ease3((A.t - cam.t0) / 0.45); const base = cam.from.map((v, i) => lerp(v, cam.to[i], kE));
      let scene = false;
      if (A.running) {
        if (A.bigHit && p.tsPunch) { cam.punchT = A.t; if (A.t - cam.lastScene > 2.5) scene = true; }
        if (A.barTick && A.bar > 1 && (A.bar - 1) % 8 === 0 && A.t - cam.lastScene > 4) scene = true;
      }
      if (scene) {
        cam.from = base; cam.to = [rnd(-0.4, 0.4), rnd(0, 0.45), rnd(-0.3, 0.3)]; cam.t0 = A.t; cam.lastScene = A.t;
        if (p.tsChar === '장면마다 변형') { st.charVar = ((st.charVar || 0) + 1 + Math.floor(rnd(3))) % 5; if (st.charShown) st.charGlitch = A.t; }
      }
      const amt = p.tsCam ?? 0.6;
      const camX = (base[0] + 0.22 * Math.sin(cam.ph * 0.9) + 0.08 * Math.sin(cam.ph * 2.3 + 1)) * amt;
      const camZ = (base[1] + 0.22 + 0.22 * Math.sin(cam.ph * 0.5)) * amt;
      const yaw = (base[2] + 0.09 * Math.sin(cam.ph * 0.7 + 2)) * amt;
      const camY = 0.06 * Math.sin(cam.ph * 1.1) * amt;
      const pz = p.tsPunch ? 1 + 0.08 * Math.exp(-Math.max(0, A.t - cam.punchT) * 7) : 1;
      const ccx = x + w / 2, ccy = y + h / 2;

      const im = getImg(p.src);
      if (im && A.t >= p.imgFrom && !st.charShown) { st.charShown = true; st.charGlitch = A.t; }
      // character image (variants + entry glitch). Log mode: fixed line-art at lower right, under the text.
      const drawChar = () => {
        if (!im || A.t < p.imgFrom) return;
        const j = p.boil ? 1.2 : 0; const al = clamp((A.t - p.imgFrom) * 2, 0, 1);
        const vr = logMode ? -1 : (p.tsChar === '장면마다 변형' ? (st.charVar || 0) : 0);
        const paint = (ctx, ox, oy) => {
          const jx = rnd(-j, j), jy = rnd(-j, j);
          if (vr === -1) fitDraw(ctx, im, ox + w * 0.36 + jx, oy + h * 0.22 + jy, w * 0.62, h * 0.76, 1, 1);
          else if (vr === 0 || vr === 1) drawCover(ctx, im, ox + jx, oy + jy, w, h, 1 + rnd(0, 0.01) * (p.boil ? 1 : 0));
          else if (vr === 2) fitDraw(ctx, im, ox - w * 0.04 + jx, oy + h * 0.22 + jy, w * 0.75, h * 0.78, 0, 1);
          else if (vr === 3) fitDraw(ctx, im, ox + w * 0.3 + jx, oy + h * 0.74 + jy, w * 0.4, h * 0.24, 0.5, 1);
          else fitDraw(ctx, im, ox + w * 0.3 + jx, oy + h * 0.02 + jy, w * 0.7, h * 0.4, 1, 0, 0.55);
        };
        const glitching = A.t - (st.charGlitch ?? -9) < 0.18;
        g.globalCompositeOperation = 'multiply';
        if (vr === 1) g.filter = 'grayscale(1) contrast(0.6) brightness(1.15)'; // pencil-sketch variant
        g.globalAlpha = vr === 1 ? al * 0.75 : al;
        if (!glitching) paint(g, x, y);
        else {
          const c = off('tsc' + s.id, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); const cg = c.getContext('2d'); cg.clearRect(0, 0, c.width, c.height); paint(cg, 0, 0);
          g.globalAlpha = 0.5; g.drawImage(c, x - 2, y); g.drawImage(c, x + 2, y); g.globalAlpha = al;
          for (let i = 0; i < 6; i++) { const sy = rnd(h), sh = rnd(8, 20), dx = rnd(-1, 1) * w * 0.15; g.drawImage(c, 0, sy, c.width, sh, x + dx, y + sy, w, sh); }
          g.globalCompositeOperation = 'source-over'; g.filter = 'none'; const by = y + rnd(h * 0.2, h * 0.8);
          g.globalAlpha = 0.45; g.fillStyle = p.color; g.fillRect(x, by, w, 10); g.globalAlpha = 1; monoText(g, 'nl (r,m) ' + hex4(), x + 6, by + 7.5, 6, '#ffffff', 600);
        }
        g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      };

      const tp = it => (p.tsType > 0 ? clamp((A.t - it.born) / p.tsType, 0, 1) : 1);
      const shownTxt = (it, k) => k < 1 ? it.txt.slice(0, Math.ceil(it.txt.length * k)) : it.txt;
      const cursor = (gx, gy, fsz, typing) => { if (!p.tsCursor) return; if (typing || ((A.t * 2.4) | 0) % 2 === 0) { g.globalAlpha = 0.9; g.fillStyle = p.color; g.fillRect(gx + 1, gy - fsz * 0.78, Math.max(2, fsz * 0.5), fsz * 0.95); } };

      if (logMode) {
        // ---------------- flat route.log ----------------
        drawChar();
        const fs = 6.2 * (p.textScale || 1), lh = fs * 1.38, th = fs + 6;
        g.font = `600 ${fs * 0.9}px ${T.mono}`; const tabW = g.measureText(p.tsLogTitle || '').width + 12;
        if (p.tsLogTitle) { g.fillStyle = '#3f6fb8'; g.fillRect(x + 6, y + 6, tabW, th); monoText(g, p.tsLogTitle, x + 12, y + 6 + th * 0.5 + fs * 0.32, fs * 0.9, '#ffffff', 600); }
        const top = y + 6 + th + 4, bot = y + h - 6; const nVis = Math.max(1, Math.floor((bot - top) / lh));
        g.save(); g.beginPath(); g.rect(x + 1, top, w - 2, bot - top); g.clip();
        const L = st.log, n = L.length; const newest = L[n - 1];
        const off0 = newest && n > nVis ? (1 - clamp((A.t - newest.born) / 0.12, 0, 1)) * lh : 0;
        const first = Math.max(0, n - nVis - 1);
        for (let i = first; i < n; i++) {
          const it = L[i]; const row = n > nVis ? i - (n - nVis) : i; const yy = top + (row + 1) * lh - lh * 0.22 + off0;
          const k = tp(it); const txt = shownTxt(it, k); const fsz = it.lyric ? Math.min(fs * 1.25, p.lyricSize) : fs;
          g.font = it.lyric ? `700 ${fsz}px ${T.sans}` : `${it.bold ? 700 : 400} ${fsz}px ${T.mono}`;
          g.globalAlpha = it.lyric ? 1 : it.bold ? 0.95 : 0.55; g.fillStyle = it.lyric ? (p.tsInk || '#303030') : p.color;
          const xx = x + 10 + (it.indent ? fs * 2.6 : 0); g.fillText(txt, xx, yy);
          if (it === newest || k < 1) cursor(xx + g.measureText(txt).width, yy, fsz, k < 1);
          g.globalAlpha = 1;
        }
        g.restore();
      } else {
        // ---------------- 3D corridor (or flat scatter when perspective is off) ----------------
        const f = w / 2 * pz, Hc = h / w, cyw = Math.cos(yaw), syw = Math.sin(yaw);
        const vpx = ccx - f * Math.tan(yaw), vpy = ccy;
        const list = [];
        for (const it of st.items) {
          if (p.perspective) {
            const Z = 1 / (1 - (it.d ?? it.u) * 0.62); const X = it.plane === 0 ? -1 : it.plane === 1 ? 1 : (it.fx ?? 0); const Y = it.plane === 2 ? Hc * 0.98 : (it.v - 0.5) * 2 * Hc * 0.97;
            const xr = X - camX, zr = Z - camZ; const X2 = xr * cyw - zr * syw, Z2 = xr * syw + zr * cyw; if (Z2 < 0.3) continue;
            const px = ccx + f * X2 / Z2, py = ccy + f * (Y - camY) / Z2; if (px < x - w || px > x + w * 2 || py < y - h * 0.5 || py > y + h * 1.5) continue;
            list.push([it, px, py, 1 / Z2]);
          } else list.push([it, ccx + (x + it.u * w - ccx - camX * w * 0.25) * pz, ccy + (y + it.v * h - ccy - camY * h * 0.5) * pz, pz]);
        }
        if (p.perspective) list.sort((a, b) => a[3] - b[3]);
        const newest = st.items[st.items.length - 1];
        for (const [it, px, py, sc0] of list) {
          const age = A.t - it.born; const a = Math.min(1, age * 10);
          const fsz = it.size * (it.lyric ? 1 : (p.textScale || 1)) * (it.fv === 1 ? 0.8 : 1);
          const font = `${it.lyric || it.size > 12 ? 700 : 500} ${fsz}px ${TS_FAM[it.fv ?? 0]}`;
          g.save(); g.font = font; if (it._f !== font) { it._f = font; it._w = g.measureText(it.txt).width; }
          let tx = 0; const sc = Math.min(sc0, 1.5);
          g.translate(px, py);
          if (p.perspective) {
            if (it.plane === 2) { g.scale(sc, sc * 0.55); tx = -it._w / 2; }
            else { const m = clamp((vpy - py) / ((vpx - px) || 1e-3) * 0.45, -0.6, 0.6); g.transform(1, m, 0, 1, 0, 0); g.scale(sc, sc); tx = it.plane === 1 ? -it._w : 0; }
          } else g.scale(sc, sc);
          const fade = p.perspective ? clamp(0.45 + sc0 * 0.66, 0.45, 1) : 1;
          g.globalAlpha = a * (it.dark ? 0.95 : 0.78) * fade;
          if (it.hl) { g.fillStyle = 'rgba(80,170,160,.55)'; g.fillRect(tx - 2, -fsz, it._w + 4, fsz * 1.2); }
          const k = tp(it); const txt = shownTxt(it, k);
          g.fillStyle = it.fv === 1 ? p.color : (it.dark ? (p.tsInk || '#303030') : p.color); g.fillText(txt, tx, 0);
          if (it === newest || k < 1) cursor(tx + (k < 1 ? g.measureText(txt).width : it._w), 0, fsz, k < 1);
          g.restore();
        }
        drawChar();
      }

      // ---- inverse card on the first big hit (C-1): solid colour, white line-art, vertical big letters, "NOT YET / T+…" ----
      st.flashUntil = st.flashUntil || 0; if (A.bigHit && p.flash && !st.didFirst) { st.flashUntil = A.t + 0.7; st.flashStart = A.t; st.didFirst = true; }
      if (A.t < st.flashUntil) {
        g.fillStyle = p.flashColor; g.fillRect(x, y, w, h);
        if (im) { g.globalCompositeOperation = 'screen'; g.filter = 'invert(1) grayscale(1)'; drawCover(g, im, x - w * 0.15, y + h * 0.35, w * 0.7, h * 0.6); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; }
        if (p.bigWord) {
          const ch = [...p.bigWord]; const fb = Math.min(w * 0.28, (h - 60) / Math.max(1, ch.length) / 1.05); g.font = `900 ${fb}px ${T.sans}`; g.fillStyle = '#e9efef'; g.textAlign = 'right';
          ch.forEach((c, i) => { const yy = y + 40 + (i + 1) * fb * 1.05, xx = x + w - 12;
            if (i === 0) { const dx = w * 0.04 * (((A.t * 20) | 0) % 2 ? 1 : -1); g.save(); g.beginPath(); g.rect(x, yy - fb, w, fb * 0.45); g.clip(); g.fillText(c, xx + dx, yy); g.restore(); g.save(); g.beginPath(); g.rect(x, yy - fb * 0.55, w, fb * 0.7); g.clip(); g.fillText(c, xx - dx * 0.5, yy); g.restore(); }
            else g.fillText(c, xx, yy); });
          g.textAlign = 'left';
        }
        if (p.tsCardText) { const fsC = clamp(w / 256 * 7.5, 6, 12); String(p.tsCardText).split('\n').concat([`T+${A.fmtTime(st.flashStart || 0)}`]).forEach((l, i) => monoText(g, l, x + 10, y + 16 + i * fsC * 1.35, fsC, '#ffffff', 600)); g.fillStyle = '#ffffff'; g.fillRect(x + 9, y + 16 + (String(p.tsCardText).split('\n').length + 0.5) * fsC * 1.35, w * 0.46, 1); }
      }
      g.restore();
    }
  };

  // ---------------------------------------------------------------- property UI + Korean labels
  Object.assign(PROP_UI, {
    tsMode: ['3D 복도', '평면 로그 (route.log)'], tsCam: [0, 1.5, 0.05], tsPunch: 'bool', tsCursor: 'bool', tsType: [0, 1, 0.05],
    tsChar: ['장면마다 변형', '고정'], tsInk: 'color', tsLogTitle: 'text', tsLogWords: 'textarea', tsCardText: 'text',
    spRot: [0, 0.6, 0.01], spEvery: [0.5, 20, 0.5], spSats: [0, 16, 1], spLabel: 'text',
    mtStep: [0.05, 2, 0.01], mtBars: [8, 64, 1], mtFall: [0.05, 2, 0.05],
    wbLabel: 'text', wbMax: [10, 300, 5],
    hxMode: ['노트 누적', '스펙트럼 (감쇠)'], hxDecay: [0, 0.3, 0.01],
    pbLen: [0.1, 0.8, 0.01], pbLag: [0, 2, 0.1],
  });
  Object.assign(PROP_LABEL, {
    tsMode: '보기 방식', tsCam: '카메라 움직임', tsPunch: '큰 타격 카메라 펀치', tsCursor: '▌ 타자 커서', tsType: '타자 속도(초)',
    tsChar: '캐릭터 버전', tsInk: '진한 글자 색', tsLogTitle: '로그 탭 이름', tsLogWords: '로그 단어(줄마다)', tsCardText: '반전 카드 작은 글자',
    spRot: '회전 속도', spEvery: '수치 갱신 간격(초)', spSats: '위성 점 수', spLabel: '메타 이름(spiral)',
    mtStep: '레벨 기록 간격(초)', mtBars: '레벨 막대 수', mtFall: '피크 떨어지는 속도',
    wbLabel: '메타 이름(synapse)', wbMax: '최대 가지 수',
    hxMode: '쌓는 방식', hxDecay: '흐려짐(초당)',
    pbLen: '재생선 길이', pbLag: '시간 표시 지연(초)',
  });
})();
