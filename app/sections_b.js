// ===== sections_b.js — extra section types measured from @milkoi124 reels =====
// deepField · highway · network · tracker · pointCloud · mascot · liquid · ticker · thumbStrip
// Load after sections.js (needs SECTIONS, PROP_UI, PROP_LABEL, T, helpers) and engine.js (A).
(() => {
  // ---------------------------------------------------------------- local helpers
  const RGB = h => { const s = String(h || '#000').replace('#', ''); const f = s.length === 3 ? s.split('').map(c => c + c).join('') : s.padEnd(6, '0').slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const p = RGB(a), q = RGB(b); return `rgb(${Math.round(p[0] + (q[0] - p[0]) * k)},${Math.round(p[1] + (q[1] - p[1]) * k)},${Math.round(p[2] + (q[2] - p[2]) * k)})`; };
  const rgba = (h, al) => { const p = RGB(h); return `rgba(${p[0]},${p[1]},${p[2]},${al})`; };
  const pad = (n, k) => String(Math.max(0, Math.floor(n))).padStart(k, '0');
  const hex = (n, k = 2) => Math.max(0, Math.floor(n)).toString(16).toUpperCase().padStart(k, '0');
  const hex4 = () => Math.floor(rnd(0x10000)).toString(16).toUpperCase().padStart(4, '0');
  const pick = arr => arr[Math.floor(rnd(arr.length))];
  const live = () => A.running && !!A.spec;
  const noTitle = s => ({ ...s, props: { ...s.props, title: '' } }); // panelFrame without its built-in title
  // wall-clock dt per section (decays keep running while paused)
  const wdt = st => { const now = performance.now() / 1000; const d = st._now ? Math.min(0.1, now - st._now) : 0; st._now = now; return d; };
  // dB at a frequency, safe before audio
  const dbAt = (f, smooth = true) => { if (!A.spec || !A.specS) return -100; return specDbAt(f, smooth); };
  const lvDb = (db, lo = -78, hi = -24) => clamp((db - lo) / (hi - lo), 0, 1);
  // adaptive 0..1 band level (per-band running peak so quiet bands still move)
  const BL = { t: -1, v: {}, ref: {} };
  const bl = name => {
    if (BL.t !== A.t) {
      BL.t = A.t;
      for (const n of ['sub', 'low', 'lowmid', 'mid', 'high', 'air']) {
        const db = 20 * Math.log10((A.bands[n] || 0) + 1e-9);
        const ref = BL.ref[n] = Math.max(db, (BL.ref[n] ?? -40) - 0.03, -60);
        BL.v[n] = A.running ? clamp((db - (ref - 40)) / 40, 0, 1) : 0;
      }
    }
    return BL.v[name] || 0;
  };
  const peakDb = () => Math.max(A.peakL, A.peakR);
  const step16 = () => clamp((A.beat - 1) * 4 + (A.sub - 1), 0, 15);
  const beatIndex = () => Math.floor((A.t - A.beatPhase0) / (60 / (A.bpm || 120)));
  function bracket(g, x, y, w, h, L, col, lw = 1) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, dx, dy]) => { g.moveTo(cx, cy + L * dy); g.lineTo(cx, cy); g.lineTo(cx + L * dx, cy); }); g.stroke(); }
  function pill(g, x, y, txt, bg, fg, size = 6, outline = false) { g.font = `700 ${size}px ${T.mono}`; const tw = g.measureText(txt).width + size * 1.4, ph = size * 1.7; roundRect(g, x, y, tw, ph, ph / 2); if (outline) { g.strokeStyle = bg; g.lineWidth = 0.8; g.stroke(); } else { g.fillStyle = bg; g.fill(); } monoText(g, txt, x + tw / 2, y + ph * 0.72, size, fg, 700, 'center'); return tw; }
  // diagonal hatch pattern (cached per colour)
  const HATCH = {};
  function hatchPat(g, col, step = 4) { const k = col + step; if (!HATCH[k]) { const c = document.createElement('canvas'); c.width = c.height = step; const cg = c.getContext('2d'); cg.strokeStyle = col; cg.lineWidth = 1; cg.beginPath(); cg.moveTo(-1, step + 1); cg.lineTo(step + 1, -1); cg.stroke(); HATCH[k] = c; } return g.createPattern(HATCH[k], 'repeat'); }
  // spectral peaks (Hz, dB), strongest first, at least ~a semitone apart
  function peaks(maxN, f0 = 60, f1 = 8000) {
    if (!A.specS) return [];
    const b0 = A.binOf(f0), b1 = A.binOf(f1); let mx = -200; for (let i = b0; i <= b1; i++) mx = Math.max(mx, A.specS[i]);
    if (mx < -85) return [];
    const out = [];
    for (let i = b0 + 2; i < b1 - 2; i++) { const v = A.specS[i]; if (v > mx - 30 && v > A.specS[i - 1] && v >= A.specS[i + 1] && v > A.specS[i - 2] && v >= A.specS[i + 2]) out.push([A.freqOf(i), v]); }
    out.sort((a, b) => b[1] - a[1]); const res = [];
    for (const p of out) { if (res.every(q => Math.abs(Math.log2(p[0] / q[0])) > 0.08)) res.push(p); if (res.length >= maxN) break; }
    return res;
  }

  // ================================================================ 1. DEEP-FIELD ARRAY console
  const CODES0 = ['R92', 'HRX', 'P6B', 'A', 'RDC', 'MXL', 'SU9'];
  const ALIGN = [['AIR', 'air', 'HIGH'], ['PRS', 'high', 'HIGH'], ['HMD', 'mid', 'MID'], ['MID', 'lowmid', 'MID'], ['LOW', 'low', 'LOW'], ['SUB', 'sub', 'LOW']];
  const randCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'; const n = rnd() < 0.15 ? 1 : 3; let s = ''; for (let i = 0; i < n; i++) s += L[Math.floor(rnd(L.length))]; return s; };
  SECTIONS.deepField = {
    label: 'DEEP-FIELD ARRAY (정렬 콘솔·스텝 그리드)', group: '데이터',
    defaults: { title: 'DEEP-FIELD ARRAY', accent: '#3f57c8' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s)); g.save(); clipTo(g, s, 1);
      const acc = p.accent || '#3f57c8', dark = mix(acc, '#14101c', 0.62), light = mix(acc, '#ffffff', 0.55), ink = mix(acc, '#2a2a33', 0.6);
      // --- state ---
      st.codes = st.codes || CODES0.slice(); st.pulse = st.pulse || new Array(6).fill(0); st.chk = st.chk || new Array(6).fill(0);
      st.stepHit = st.stepHit || new Array(16).fill(0); st.lastBand = st.lastBand ?? -1;
      if (A.barTick) st.stepHit.fill(0);
      for (const ht of A.newHits) {
        const rows = ALIGN.map((a, i) => a[2] === ht.band ? i : -1).filter(i => i >= 0);
        rows.forEach(i => { st.pulse[i] = 1; st.chk[i] = 1; }); st.lastBand = rows[0];
        st.stepHit[clamp((ht.beat - 1) * 4 + ht.sub - 1, 0, 15)] = Math.min(3, st.stepHit[clamp((ht.beat - 1) * 4 + ht.sub - 1, 0, 15)] + 1);
        st.codes[Math.floor(rnd(7))] = randCode();
      }
      st.pulse = st.pulse.map(v => v * Math.exp(-dt / 0.18)); st.chk = st.chk.map(v => v * Math.exp(-dt / 0.6));
      const step = live() ? step16() : 0;
      // --- header ---
      const sc = clamp(w / 420, 0.75, 1.25), fs = 6 * sc;
      const pw = pill(g, x + 8, y + 7, 'ORBIT', acc, '#fff', 5.2 * sc);
      monoText(g, p.title || 'DEEP-FIELD ARRAY', x + 14 + pw, y + 7 + 7 * sc, 7.2 * sc, T.ink, 700);
      monoText(g, `SIGNAL ALIGNMENT / NODE ${pad(((A.bar - 1) % 99) + 1, 2)} / BAR ${pad(A.bar, 3)}`, x + 14 + pw, y + 7 + 14 * sc, 4.8 * sc, T.inkSoft, 500);
      const onTxt = live() ? '● ONLINE' : '○ STANDBY'; g.font = `700 ${5 * sc}px ${T.mono}`; const onW = g.measureText(onTxt).width + 7 * sc;
      pill(g, x + w - 8 - onW, y + 7, onTxt, acc, acc, 5 * sc, true);
      // --- regions ---
      const top = y + 7 + 20 * sc, foot = y + h - 7 - 22 * sc; const bh = Math.max(20, foot - top - 4);
      const lw = w * (w > 380 ? 0.36 : 0.4), cw = w * 0.17, mw = w - 16 - lw - cw - 8;
      const lx = x + 8, mx = lx + lw + 4, cx = mx + mw + 4;
      // ALIGN / 6 BANDS
      bracket(g, lx, top, lw, bh, 5, '#8a8a96'); monoText(g, 'ALIGN / 6 BANDS', lx + 5, top + 7 * sc, 4.8 * sc, ink, 700);
      const rowsTop = top + 11 * sc, rowsH = bh * 0.68 - 11 * sc, rh = rowsH / 6;
      const mL = lx + 34 * sc, mR = lx + lw - 16 * sc, mH = Math.min(7 * sc, rh * 0.62);
      ALIGN.forEach(([sub, band], i) => {
        const yy = rowsTop + i * rh, lv = bl(band);
        g.strokeStyle = '#8a8a96'; g.lineWidth = 0.6; g.strokeRect(lx + 4, yy + rh * 0.5 - 2, 4, 4);
        if (st.chk[i] > 0.15) { g.fillStyle = rgba(acc, clamp(st.chk[i] * 1.3, 0, 1)); g.fillRect(lx + 4.5, yy + rh * 0.5 - 1.5, 3, 3); }
        monoText(g, 'ALIGN ' + pad(i + 1, 2), lx + 10, yy + rh * 0.5 + 0.5, 4.3 * sc, T.ink, 700); monoText(g, sub, lx + 10, yy + rh * 0.5 + 5 * sc, 3.6 * sc, T.inkSoft);
        roundRect(g, mL, yy + rh * 0.5 - mH / 2, mR - mL, mH, mH / 2); g.fillStyle = '#ececf0'; g.fill(); g.strokeStyle = '#c5c6ca'; g.lineWidth = 0.5; g.stroke();
        g.fillStyle = '#b4b4be'; for (let k = 1; k < 16; k++) g.fillRect(mL + k * (mR - mL) / 16, yy + rh * 0.5 - 0.5, 0.6, 1);
        const fw = (mR - mL) * lv; if (fw > 1) { g.fillStyle = st.pulse[i] > 0.4 ? acc : dark; g.fillRect(mL + 1, yy + rh * 0.5 - mH / 2 + 1, fw - 2, mH - 2); }
        monoText(g, pad(lv * 100, 3), lx + lw - 3, yy + rh * 0.5 + 2, 4.3 * sc, T.ink, 600, 'right');
      });
      // DRIFT scope
      const dy0 = rowsTop + rowsH + 3, dh = top + bh - dy0 - 4;
      monoText(g, 'DRIFT ' + (A.running ? (A.rmsDb).toFixed(1) : '---.-'), lx + 4, dy0 + 5 * sc, 4 * sc, T.inkSoft, 600);
      [0, 25, 50, 75, 100].forEach((v, k) => monoText(g, String(v), mL + k * (mR - mL) / 4, dy0 + 5 * sc, 3.6 * sc, T.inkSoft, 400, 'center'));
      const wy = dy0 + 6 * sc + (dh - 6 * sc) / 2; g.strokeStyle = mix(acc, '#8a9aa8', 0.5); g.lineWidth = 0.8; g.beginPath();
      const N = 80; for (let k = 0; k <= N; k++) { const v = A.wave ? A.wave[Math.floor(k / N * (A.wave.length - 1))] : 0; const xx = lx + 4 + k / N * (lw - 8), yy = wy - clamp(v * 3, -1, 1) * (dh - 6 * sc) * 0.45; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
      // STEP GRID / 1-16 (+ routing graph when wide)
      bracket(g, mx, top, mw, bh, 5, '#8a8a96'); monoText(g, 'STEP GRID / 1-16', mx + 5, top + 7 * sc, 4.8 * sc, ink, 700);
      const gTop = top + 14 * sc, gSize = Math.max(16, Math.min(mw * (mw > 150 ? 0.52 : 0.9), bh - 18 * sc)), tile = gSize / 4;
      const gx = mw > 150 ? mx + mw - gSize - 6 : mx + (mw - gSize) / 2;
      ['.1', '.2', '.3', '.4'].forEach((l, k) => monoText(g, l, gx + k * tile + tile * 0.5, gTop - 1, 3.8 * sc, T.inkSoft, 400, 'center'));
      if (mw > 150) { // routing nodes → bus → tile rows; edges pulse on hits
        const busX = gx - 10, nodes = ALIGN.map((a, i) => ({ x: mx + 8 + (i % 2) * 22 * sc, y: gTop + 2 + i * (gSize - 4) / 5, lab: a[0] }));
        nodes.forEach((n, i) => {
          const row = i % 4, ty = gTop + row * tile + tile / 2, pu = st.pulse[i], act = Math.floor(step / 4) === row && st.lastBand === i;
          g.strokeStyle = pu > 0.05 ? mix('#b9b9c2', acc, pu) : act ? light : '#c8c8d0'; g.lineWidth = 0.6 + pu * 1.2;
          g.beginPath(); g.moveTo(n.x + 18 * sc, n.y); g.lineTo(busX, n.y); g.lineTo(busX, ty); g.lineTo(gx - 1, ty); g.stroke();
          g.fillStyle = pu > 0.3 ? acc : dark; g.fillRect(busX - 1.5, ty - 1.5, 3, 3);
          g.fillStyle = pu > 0.3 ? light : '#f4f4f6'; g.fillRect(n.x, n.y - 4 * sc, 18 * sc, 8 * sc); g.strokeStyle = pu > 0.3 ? acc : '#8a8a96'; g.lineWidth = 0.6; g.strokeRect(n.x, n.y - 4 * sc, 18 * sc, 8 * sc);
          monoText(g, n.lab, n.x + 9 * sc, n.y + 1.6 * sc, 4 * sc, T.ink, 600, 'center');
        });
      }
      for (let i = 0; i < 16; i++) {
        const tx = gx + (i % 4) * tile, ty = gTop + Math.floor(i / 4) * tile, cur = i === step, past = i < step;
        g.fillStyle = cur ? acc : st.stepHit[i] ? mix(light, acc, Math.min(1, st.stepHit[i] * 0.25)) : past ? mix('#e4e4ea', light, 0.45) : '#e4e4ea';
        g.fillRect(tx + 1, ty + 1, tile - 3, tile - 2); g.fillRect(tx + tile - 2, ty + tile * 0.35, 1.5, tile * 0.3); // notch
        g.strokeStyle = cur ? dark : '#b9b9c2'; g.lineWidth = cur ? 1.2 : 0.5; g.strokeRect(tx + 1, ty + 1, tile - 3, tile - 2);
        monoText(g, pad(i + 1, 2), tx + 2.5, ty + 2 + 4 * sc, 3.6 * sc, cur ? '#fff' : T.inkSoft, 600);
      }
      // code list
      const ch = bh / 7; st.codes.forEach((c, i) => {
        const yy = top + i * ch + ch * 0.7; const col = mix(ink, '#b6c0c8', i / 7);
        monoText(g, pad(i + 1, 2), cx, yy, 3.8 * sc, T.inkSoft); g.strokeStyle = '#c5c6ca'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx + 9 * sc, yy - 2); g.lineTo(cx + cw - 22 * sc, yy - 2); g.stroke();
        g.font = `800 ${Math.min(11 * sc, ch * 0.72)}px ${T.sans}`; g.fillStyle = col; g.textAlign = 'right'; g.fillText(c, cx + cw - 2, yy + 1); g.textAlign = 'left';
      });
      // progress bar + status line
      const py = foot + 2, ph = 10 * sc, prog = (((A.bar - 1) % 4) + A.barFrac) / 4;
      roundRect(g, x + 8, py, w - 16, ph, 2); g.fillStyle = '#dcdce6'; g.fill(); g.strokeStyle = '#c0c4cc'; g.lineWidth = 0.6; g.stroke();
      if (A.running) { g.save(); g.beginPath(); g.rect(x + 9, py + 1, (w - 18) * prog, ph - 2); g.clip(); g.fillStyle = hatchPat(g, rgba(acc, 0.55), 4); g.fillRect(x + 9, py + 1, w - 18, ph - 2); g.restore(); }
      const calib = Math.floor((A.bar - 1) / 4) % 2 === 1; const msg = calib ? 'CALIBRATING ' + (A.beatFrac < 0.5 ? '█' : ' ') : 'ALIGNMENT IN PROGRESS';
      monoText(g, msg, x + w / 2, py + ph * 0.72, 5.4 * sc, ink, 700, 'center'); monoText(g, pad(A.bandCount.LOW || 0, 4), x + w - 12, py + ph * 0.72, 4 * sc, T.inkSoft, 500, 'right');
      const lufs = A.running && A.lufsS > -70 ? A.lufsS.toFixed(1) : '--', pk = A.running ? peakDb().toFixed(1) : '-100.0';
      monoText(g, `LUFS ${lufs} / PEAK ${pk} DB / BPM ${Math.round(A.bpm)} / KICK ${pad(A.bandCount.LOW || 0, 4)} / STEP ${pad(step + 1, 2)}/16`, x + 9, py + ph + 7 * sc, 4.6 * sc, T.ink, 500);
      g.restore();
    }
  };

  // ================================================================ 2. RHYTHM-GAME HIGHWAY
  SECTIONS.highway = {
    label: '리듬게임 하이웨이 (7레인·콤보·판정)', group: '데이터',
    defaults: { accent: '#fda4c6', travel: 1.0, hl: '#d73d53', fill: '#e8e6e9' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s)); g.save(); clipTo(g, s, 1);
      const acc = p.accent || '#fda4c6', hl = p.hl || '#d73d53', travel = Math.max(0.2, +p.travel || 1);
      st.notes = st.notes || []; st.pops = st.pops || []; st.score = st.score || 0; st.combo = st.combo || 0; st.glow = st.glow || 0; st.flash = st.flash || new Array(7).fill(0);
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.notes = []; st.score = 0; st.combo = 0; } st.lastT = A.t;
      // spawn: every onset becomes a note at the far end, landing `travel` s later
      for (const ht of A.newHits) {
        const groups = { LOW: [0, 1], MID: [2, 3, 4], HIGH: [5, 6] }; const grp = groups[ht.band] || [3];
        let midi = -1; for (const m of A.activeNotes.keys()) if (midi < 0 || (ht.band === 'LOW' ? m < midi : m > midi)) midi = m;
        const lane = grp[midi >= 0 ? midi % grp.length : ht.no % grp.length];
        st.notes.push({ t: A.t, lane, s: ht.strength || 1, name: midi >= 0 ? A.midiName(midi) : ht.band, long: ht.band === 'LOW' && (ht.strength || 0) > 1.8 });
      }
      // geometry
      const cx = x + w / 2, topY = y + h * 0.13, botY = y + h - 18, topHW = w * 0.045, botHW = Math.min(w * 0.38, (botY - topY) * 1.2);
      const yAt = z => topY + (botY - topY) * z * z; const hwAt = yy => lerp(topHW, botHW, (yy - topY) / (botY - topY));
      const laneX = (lane, yy) => cx + ((lane + 0.5) / 7 - 0.5) * 2 * hwAt(yy);
      // edge glow
      st.glow *= Math.exp(-dt / 0.25); if (A.bigHit) st.glow = 1;
      const gl = g.createLinearGradient(x, 0, x + w, 0); gl.addColorStop(0, rgba(acc, 0.35 + 0.4 * st.glow)); gl.addColorStop(0.18, rgba(acc, 0)); gl.addColorStop(0.82, rgba(acc, 0)); gl.addColorStop(1, rgba(acc, 0.35 + 0.4 * st.glow)); g.fillStyle = gl; g.fillRect(x, y, w, h);
      // lanes
      for (let l = 0; l < 7; l++) {
        const a0 = l / 7, a1 = (l + 1) / 7; g.beginPath(); g.moveTo(cx + (a0 - 0.5) * 2 * topHW, topY); g.lineTo(cx + (a1 - 0.5) * 2 * topHW, topY); g.lineTo(cx + (a1 - 0.5) * 2 * botHW, botY); g.lineTo(cx + (a0 - 0.5) * 2 * botHW, botY); g.closePath();
        g.fillStyle = l % 2 ? mix(acc, '#ffffff', 0.45) : acc; g.globalAlpha = 0.75 + 0.25 * st.flash[l]; g.fill(); g.globalAlpha = 1;
        st.flash[l] *= Math.exp(-dt / 0.15);
      }
      g.strokeStyle = '#9a88d8'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - topHW, topY); g.lineTo(cx - botHW, botY); g.moveTo(cx + topHW, topY); g.lineTo(cx + botHW, botY); g.moveTo(cx - topHW, topY); g.lineTo(cx + topHW, topY); g.stroke();
      const midY = yAt(0.35); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(cx - hwAt(midY), midY); g.lineTo(cx + hwAt(midY), midY); g.stroke();
      // beat lines scrolling toward the player (from the beat clock)
      if (A.running) { const per = 60 / A.bpm; for (let k = 0; k < 8; k++) { const tb = A.beatPhase0 + (beatIndex() + k + 1) * per; const z = 1 - (tb - A.t) / travel; if (z < 0 || z > 1) continue; const yy = yAt(z); g.strokeStyle = 'rgba(154,136,216,.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx - hwAt(yy), yy); g.lineTo(cx + hwAt(yy), yy); g.stroke(); } }
      // notes
      const keep = [];
      for (const n of st.notes) {
        const z = (A.t - n.t) / travel;
        if (z >= 1) { // judgement
          const judge = n.s > 1.6 ? 'PERFECT' : 'GREAT'; st.combo++; st.score += Math.round((judge === 'PERFECT' ? 1000 : 600) * (1 + Math.min(st.combo, 100) / 100));
          st.flash[n.lane] = 1; st.pops.push({ lane: n.lane, txt: judge, name: n.name, t: A.t }); continue;
        }
        keep.push(n); if (z < 0) continue;
        const yy = yAt(z), lwid = 2 * hwAt(yy) / 7, nw = lwid * 0.82, nh = 1.5 + 6 * z;
        if (n.long) { const y0 = yAt(Math.max(0, z - 0.35)); g.fillStyle = 'rgba(120,110,130,.25)'; g.beginPath(); g.moveTo(laneX(n.lane, y0) - lwid * 0.3 * (y0 - topY) / (botY - topY + 1e-6), y0); g.lineTo(laneX(n.lane, yy) - nw * 0.4, yy); g.lineTo(laneX(n.lane, yy) + nw * 0.4, yy); g.lineTo(laneX(n.lane, y0) + lwid * 0.3 * (y0 - topY) / (botY - topY + 1e-6), y0); g.fill(); g.strokeStyle = hl; g.lineWidth = 0.8; g.beginPath(); g.moveTo(laneX(n.lane, y0), y0); g.lineTo(laneX(n.lane, yy), yy); g.stroke(); }
        roundRect(g, laneX(n.lane, yy) - nw / 2, yy - nh / 2, nw, nh, Math.min(2, nh / 2)); g.fillStyle = '#d8b0b8'; g.fill(); g.strokeStyle = '#b07888'; g.lineWidth = 0.6; g.stroke();
      }
      st.notes = keep.slice(-120);
      if (st.combo && A.running && A.hits.length && A.t - A.hits[A.hits.length - 1].t > 4) st.combo = 0; // silence breaks the combo
      // judgement line + popups
      g.strokeStyle = '#7a6a9a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - botHW, botY); g.lineTo(cx + botHW, botY); g.stroke();
      st.pops = st.pops.filter(q => A.t - q.t < 0.6 && A.t >= q.t - 0.1);
      for (const q of st.pops) {
        const a = 1 - (A.t - q.t) / 0.6, lx = laneX(q.lane, botY), lwid = 2 * botHW / 7;
        if (A.t - q.t < 0.12) { g.fillStyle = hl; g.fillRect(lx - lwid * 0.45, botY - 4, lwid * 0.9, 8); }
        g.globalAlpha = a; monoText(g, q.name, lx, botY + 12, 6, hl, 700, 'center');
        monoText(g, q.txt, lx + (q.lane < 3 ? -lwid * 0.7 : lwid * 0.7), botY - 10 - (1 - a) * 14, 7, '#8a78b8', 800, q.lane < 3 ? 'right' : 'left'); g.globalAlpha = 1;
      }
      // HUD
      monoText(g, 'SCORE ' + pad(st.score % 1e7, 7), x + 8, y + 14, 7, T.ink, 700);
      const dur = A.sourceKind === 'file' && A.el && isFinite(A.el.duration) ? A.el.duration : 0;
      g.fillStyle = '#d0ccd6'; g.fillRect(x + 8, y + 18, 70, 1.5); g.fillStyle = hl; g.fillRect(x + 8, y + 18, 70 * (dur ? clamp(A.t / dur, 0, 1) : ((A.bar - 1) % 16 + A.barFrac) / 16), 1.5);
      monoText(g, `BAR ${A.bar}.${A.beat}`, x + w - 8, y + 14, 7, T.ink, 700, 'right');
      const pop = st.pops.length ? 1 + 0.25 * Math.max(0, 1 - (A.t - st.pops[st.pops.length - 1].t) / 0.15) : 1;
      if (st.combo > 1) { monoText(g, String(st.combo), cx, y + 17, 14 * pop, T.ink, 800, 'center'); monoText(g, 'COMBO', cx, y + 24, 5, T.inkSoft, 600, 'center'); }
      g.restore();
    }
  };

  // ================================================================ 3. NETWORK graph (cream, Japanese words)
  SECTIONS.network = {
    label: '네트워크 그래프 (단어 노드·미니맵·줌 펀치)', group: '생성',
    defaults: { title: 'FIG. NETWORK / 残響', fill: '#fcfcf0', words: 'きらめき\n残響\n消えないで\n終電\n圏外\n帰り道\n知らない街\n夜明け\nおぼえてる\n雨上がり\n通信中\n星屑', maxNodes: 48 },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s), { fill: p.fill || '#fcfcf0' }); g.save(); clipTo(g, s, 1);
      const words = (p.words || '').split('\n').map(t => t.trim()).filter(Boolean); const maxN = clamp(+p.maxNodes || 48, 8, 120);
      st.nodes = st.nodes || []; st.edges = st.edges || []; st.path = st.path || []; st.cam = st.cam || { x: 0, y: 0, z: 1 }; st.punch = st.punch || 0; st.wi = st.wi || 0;
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.nodes = []; st.edges = []; st.path = []; st.wi = 0; } st.lastT = A.t;
      // spawn on LOW hits (any hit while the graph is tiny)
      for (const ht of A.newHits) {
        if (!(ht.band === 'LOW' || st.nodes.length < 3) || A.t - (st.lastSpawn || -9) < 0.12) continue; st.lastSpawn = A.t;
        const par = st.nodes[st.nodes.length - 1]; const a = rnd(Math.PI * 2), d = 34 + rnd(30);
        const n = { x: par ? par.x + Math.cos(a) * d : 0, y: par ? par.y + Math.sin(a) * d : 0, vx: 0, vy: 0, r: 3 + 9 * clamp(((ht.strength || 1) - 1) / 2, 0, 1), word: words.length ? words[st.wi++ % words.length] : 'NODE', t: ht.t, seed: Math.floor(rnd(1e6)) };
        st.nodes.push(n);
        if (par) st.edges.push({ a: par, b: n });
        const near = st.nodes.filter(q => q !== n && q !== par).map(q => [q, Math.hypot(q.x - n.x, q.y - n.y)]).sort((u, v) => u[1] - v[1]).slice(0, Math.floor(rnd(1, 3)));
        near.forEach(([q]) => st.edges.push({ a: q, b: n }));
        if (st.nodes.length > maxN) { const old = st.nodes.shift(); st.edges = st.edges.filter(e => e.a !== old && e.b !== old); }
        let mx = 0, my = 0; st.nodes.forEach(q => { mx += q.x; my += q.y; }); st.path.push([mx / st.nodes.length, my / st.nodes.length]); if (st.path.length > 200) st.path.shift();
      }
      // relax layout
      const N = st.nodes;
      for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j]; const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + 0.01; if (d2 > 8100) continue; const f = 260 / d2; a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f; }
      for (const e of st.edges) { const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1, f = (d - 50) * 0.02; e.a.vx += dx / d * f; e.a.vy += dy / d * f; e.b.vx -= dx / d * f; e.b.vy -= dy / d * f; }
      for (const n of N) { n.vx *= 0.82; n.vy *= 0.82; n.x += clamp(n.vx, -4, 4); n.y += clamp(n.vy, -4, 4); }
      // camera fit + zoom punch on big hits
      if (N.length) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; N.forEach(n => { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); }); const tz = clamp(Math.min((w - 40) / (x1 - x0 + 90), (h - 50) / (y1 - y0 + 70)), 0.25, 2.2); const k = 1 - Math.exp(-dt * 3); st.cam.x += ((x0 + x1) / 2 - st.cam.x) * k; st.cam.y += ((y0 + y1) / 2 - st.cam.y) * k; st.cam.z += (tz - st.cam.z) * k; }
      if (A.bigHit) { st.punch = 1; st.pdx = rnd(-1, 1) * 20; st.pdy = rnd(-1, 1) * 20; }
      st.punch *= Math.exp(-dt / 0.35);
      const z = st.cam.z * (1 + 0.3 * st.punch), ox = x + w / 2 + (st.pdx || 0) * st.punch, oy = y + h / 2 + 6 + (st.pdy || 0) * st.punch;
      const P = n => [ox + (n.x - st.cam.x) * z, oy + (n.y - st.cam.y) * z];
      // edges + spines
      g.strokeStyle = '#b4b4a8'; g.lineWidth = 0.5; g.beginPath();
      for (const e of st.edges) { const [ax, ay] = P(e.a), [bx, by] = P(e.b); g.moveTo(ax, ay); g.lineTo(bx, by); }
      for (const n of N) { const R = hashRand(n.seed), [nx, ny] = P(n); const k = 3 + Math.floor(R() * 4); for (let i = 0; i < k; i++) { const a = R() * 6.283, L = (6 + R() * 16) * z * (1 + 0.5 * bl('high')); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a) * L, ny + Math.sin(a) * L); } }
      g.stroke();
      // spheres + labels
      N.forEach((n, i) => {
        const [nx, ny] = P(n), r = Math.max(1.5, n.r * z * (i === N.length - 1 ? 1 + 0.3 * st.punch : 1));
        const gr = g.createRadialGradient(nx - r * 0.35, ny - r * 0.4, r * 0.05, nx, ny, r); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(0.3, '#3a3a3a'); gr.addColorStop(1, '#141414');
        g.fillStyle = gr; g.beginPath(); g.arc(nx, ny, r, 0, 6.283); g.fill();
        if (n.r > 5 || i >= N.length - 10) { g.font = `700 ${7}px ${T.sans}`; g.fillStyle = '#242424'; g.fillText(n.word, nx + r + 3, ny - 1); monoText(g, 'T+' + n.t.toFixed(2), nx + r + 3, ny + 6, 4.6, '#6a6a60'); }
      });
      const last = N[N.length - 1]; if (last && A.t - last.t < 1.2) { const [nx, ny] = P(last); g.globalAlpha = 1 - (A.t - last.t) / 1.2; monoText(g, '…calling, please stand by', nx - 4, ny + last.r * z + 14, 4.8, '#55554c', 400, 'right'); g.globalAlpha = 1; }
      // title + minimap
      monoText(g, p.title || '', x + 10, y + 12, 5.5, T.ink, 700); monoText(g, `NODES ${pad(N.length, 3)}  LINKS ${pad(st.edges.length, 3)}`, x + 10, y + 19, 4.6, T.inkSoft);
      const mmS = Math.min(50, w * 0.18), mmx = x + 10, mmy = y + 24; g.strokeStyle = '#a8a89c'; g.lineWidth = 0.6; g.strokeRect(mmx, mmy, mmS, mmS);
      if (st.path.length > 1) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; st.path.forEach(([a, b]) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }); const k = (mmS - 8) / Math.max(x1 - x0, y1 - y0, 1); const M = ([a, b]) => [mmx + 4 + (a - x0) * k, mmy + 4 + (b - y0) * k]; g.strokeStyle = '#3a3a34'; g.beginPath(); st.path.forEach((q, i) => { const [a, b] = M(q); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); const [sx, sy] = M(st.path[0]); g.beginPath(); g.arc(sx, sy, 2, 0, 6.283); g.stroke(); const [ex, ey] = M(st.path[st.path.length - 1]); g.fillStyle = '#242424'; g.fillRect(ex - 1.5, ey - 1.5, 3, 3); }
      monoText(g, 'CENTROID / PATH', mmx, mmy + mmS + 7, 4.2, T.inkSoft);
      // legend
      const ly = y + h - 8; monoText(g, `● NODE  — LINK  SUB 帯域 ${bl('sub').toFixed(2)}  T+${A.fmtTime(A.t)}`, x + 10, ly, 4.6, '#55554c');
      g.restore();
    }
  };

  // ================================================================ 4. FIG. HISTORY / TRACKER
  SECTIONS.tracker = {
    label: 'FIG. HISTORY / TRACKER (16진 스텝·마젠타 타격점)', group: '데이터',
    defaults: { title: 'FIG. HISTORY / TRACKER', rows: 18, cols: 10, stepRate: '박', hl: '#e0106a' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      panelFrame(g, noTitle(s)); g.save(); clipTo(g, s, 1);
      const NC = clamp(Math.round(+p.cols || 10), 4, 24), NR = clamp(Math.round(+p.rows || 18), 4, 40), hl = p.hl || '#e0106a';
      // log-spaced band centres 30 Hz–14 kHz
      if (!st.fc || st.fc.length !== NC) { st.fc = Array.from({ length: NC }, (_, i) => 30 * Math.pow(14000 / 30, (i + 0.5) / NC)); st.rows = []; }
      const div = p.stepRate === '16분' ? 4 : p.stepRate === '8분' ? 2 : 1; const per = 60 / (A.bpm || 120) / div;
      const idx = Math.floor((A.t - A.beatPhase0) / per);
      const mk = () => ({ id: st.stepNo = (st.stepNo ?? -1) + 1, e: new Array(NC).fill(0), hit: new Array(NC).fill(0) });
      if (!st.cur) st.cur = mk();
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.rows = []; st.stepNo = -1; st.cur = mk(); } st.lastT = A.t;
      if (live() && st.idx !== undefined && idx !== st.idx) { st.rows.push(st.cur); if (st.rows.length > NR) st.rows.shift(); st.cur = mk(); }
      if (live()) st.idx = idx;
      if (live()) { for (let b = 0; b < NC; b++) st.cur.e[b] = Math.max(st.cur.e[b], lvDb(dbAt(st.fc[b]), -80, -28)); }
      for (const ht of A.newHits) { const [f0, f1] = ht.band === 'LOW' ? [0, 150] : ht.band === 'MID' ? [150, 2500] : [2500, 1e5]; let best = -1; for (let b = 0; b < NC; b++) if (st.fc[b] >= f0 && st.fc[b] < f1 && (best < 0 || st.cur.e[b] > st.cur.e[best])) best = b; if (best < 0) best = ht.band === 'LOW' ? 0 : ht.band === 'HIGH' ? NC - 1 : NC >> 1; st.cur.hit[best] = Math.max(st.cur.hit[best], ht.strength || 1); st.cur.hitT = A.t; }
      // header
      monoText(g, p.title || '', x + 10, y + 13, 6.5, T.ink, 700); monoText(g, 'STEP ' + hex(st.cur.id), x + w - 10, y + 13, 7, T.ink, 700, 'right');
      const gx = x + 26, gy = y + 22, gw = w - 34, gh = h - 22 - 18, cw = gw / NC, rh = gh / NR, R = Math.min(cw, rh) * 0.42;
            const all = st.rows.concat([st.cur]); const pat = hatchPat(g, '#b8b8d8', 3);
      g.save(); g.beginPath(); g.rect(x + 2, gy, w - 4, gh); g.clip();
      all.forEach((r, i) => {
        const cy = gy + (NR - (all.length - i)) * rh + rh / 2; const isCur = i === all.length - 1;
        monoText(g, hex(r.id), x + 8, cy + 2, 4.8, isCur ? hl : T.inkSoft, isCur ? 700 : 400);
        for (let b = 0; b < NC; b++) {
          const ccx = gx + b * cw + cw / 2, rr = 1 + R * r.e[b];
          g.beginPath(); g.arc(ccx, cy, rr, 0, 6.283); g.fillStyle = pat; g.fill(); g.strokeStyle = 'rgba(160,160,200,.8)'; g.lineWidth = 0.5; g.stroke();
          if (r.hit[b]) { const age = isCur ? A.t - (r.hitT || A.t) : 9; const gs = 2 + (age < 0.3 ? 3 * (1 - age / 0.3) : 0), hr = R * clamp(0.45 + 0.12 * r.hit[b], 0.5, 0.8);
            g.globalAlpha = 0.55; g.fillStyle = '#e8d020'; g.beginPath(); g.arc(ccx + gs, cy, hr, 0, 6.283); g.fill(); g.globalAlpha = 0.45; g.fillStyle = '#30c0e0'; g.beginPath(); g.arc(ccx - gs, cy, hr, 0, 6.283); g.fill();
            g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = hl; g.beginPath(); g.arc(ccx, cy, hr, 0, 6.283); g.fill(); g.globalCompositeOperation = 'source-over'; }
        }
        if (isCur) { g.strokeStyle = hl; g.lineWidth = 0.8; g.beginPath(); g.moveTo(gx, cy + rh / 2); g.lineTo(gx + gw, cy + rh / 2); g.stroke(); g.fillStyle = hl; g.beginPath(); g.moveTo(x + 19, cy - 3); g.lineTo(x + 24, cy); g.lineTo(x + 19, cy + 3); g.fill(); }
      });
      g.restore();
      // axis labels
      const nm = f => f < 60 ? 'SUB' : f < 250 ? 'LOW' : f < 2000 ? 'MID' : f < 6000 ? 'HIGH' : 'AIR';
      st.fc.forEach((f, b) => { if (cw < 13 && b && nm(st.fc[b - 1]) === nm(f)) return; monoText(g, nm(f), gx + b * cw + cw / 2, y + h - 7, Math.min(4.6, cw * 0.38), T.inkSoft, 500, 'center'); });
      bracket(g, x + 4, y + 4, w - 8, h - 8, 6, '#9a9aa6');
      g.restore();
    }
  };

  // ================================================================ 5. BLUEPRINT POINT CLOUD / CCTV
  function figurePts(n) { // procedural mascot-ish figure: head, twin tails, body, halo, star pedestal
    const R = hashRand(1234567), pts = [];
    const push = (px, py, pz) => pts.push(px, py, pz);
    for (let i = 0; i < n; i++) {
      const k = R(), u = R() * 6.283, v = Math.acos(2 * R() - 1);
      if (k < 0.3) push(0.24 * Math.sin(v) * Math.cos(u), -0.55 + 0.24 * Math.cos(v), 0.24 * Math.sin(v) * Math.sin(u));
      else if (k < 0.42) { const side = R() < 0.5 ? -1 : 1, tt = R(); push(side * (0.25 + 0.12 * tt), -0.62 + tt * 0.55, 0.06 * Math.sin(u)); }
      else if (k < 0.72) { const tt = R(), rr = 0.08 + 0.22 * tt; push(rr * Math.cos(u), -0.3 + tt * 0.6, rr * Math.sin(u)); }
      else if (k < 0.82) push(0.2 * Math.cos(u), -0.88, 0.2 * Math.sin(u));
      else { const sp = 0.5 + 0.5 * Math.abs(Math.cos(u * 2.5)); push(0.45 * sp * Math.cos(u) * R(), 0.34, 0.45 * sp * Math.sin(u) * R()); }
    }
    return new Float32Array(pts);
  }
  function imagePts(im, n) { // points from dark/opaque pixels of a user image, depth from luminance
    const c = document.createElement('canvas'); const gw = 64, gh = Math.max(16, Math.round(64 * im.naturalHeight / im.naturalWidth)); c.width = gw; c.height = gh; const cg = c.getContext('2d'); cg.drawImage(im, 0, 0, gw, gh);
    let d; try { d = cg.getImageData(0, 0, gw, gh).data; } catch (e) { return null; }
    const cand = []; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const o = (j * gw + i) * 4, l = (d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11) / 255; if (d[o + 3] > 128 && l < 0.62) cand.push([i, j, l]); }
    if (cand.length < 20) return null; const R = hashRand(99), pts = [], sc = 1.6 / Math.max(gw, gh);
    for (let k = 0; k < n; k++) { const [i, j, l] = cand[Math.floor(R() * cand.length)]; pts.push((i + R() - gw / 2) * sc, (j + R() - gh / 2) * sc, (l - 0.35) * 0.6 + (R() - 0.5) * 0.08); }
    return new Float32Array(pts);
  }
  function drawCloud(g, st, pts, cx, cy, S, ang, col, chars, every = 1) {
    const ca = Math.cos(ang), sa = Math.sin(ang), tilt = 0.18, ct = Math.cos(tilt), stt = Math.sin(tilt), b = st.burst || 0;
    g.fillStyle = col; g.font = `400 6px ${T.mono}`;
    for (let i = 0, k = 0; i < pts.length; i += 3 * every, k++) {
      let px = pts[i], py = pts[i + 1], pz = pts[i + 2];
      if (b > 0.01) { const j = ((k * 2654435761) >>> 0) % 1000 / 1000; px *= 1 + b * j; py *= 1 + b * j * 0.5; pz *= 1 + b * j; }
      const rx = px * ca + pz * sa, rz = -px * sa + pz * ca; const ry = py * ct - rz * stt, rz2 = py * stt + rz * ct;
      const pr = 1 / (1 + rz2 * 0.45), sx = cx + rx * S * pr, sy = cy + ry * S * pr;
      g.globalAlpha = clamp(0.85 - rz2 * 0.6, 0.15, 1);
      if (chars && k % 7 === 0) g.fillText('.:+#'[clamp(Math.floor((0.6 - rz2) * 3), 0, 3)], sx, sy); else g.fillRect(sx, sy, 1.1, 1.1);
    }
    g.globalAlpha = 1;
  }
  SECTIONS.pointCloud = {
    label: '블루프린트 포인트 클라우드 / CCTV 4분할', group: '생성',
    defaults: { mode: '포인트 클라우드', bg: '#274075', srcs: [], stamp: '2026-10-31 23:00' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s), { fill: p.bg || '#274075', brackets: false }); g.save(); clipTo(g, s, 1);
      const srcs = Array.isArray(p.srcs) ? p.srcs : []; const im0 = getImg(srcs[0]);
      const key = im0 ? srcs[0].length + ':' + srcs[0].slice(-40) : 'fig';
      if (st.ptsKey !== key) { const ip = im0 ? imagePts(im0, 1100) : null; st.pts = ip || figurePts(1100); st.ptsKey = ip || !im0 ? key : 'fig'; }
      // audio-driven rotation and burst
      st.ang = (st.ang || 0) + (A.running ? A.dt : 0) * (0.15 + 1.4 * bl('mid') + 0.8 * bl('low'));
      st.burst = (st.burst || 0) * Math.exp(-dt / 0.2); for (const ht of A.newHits) st.burst = Math.max(st.burst, 0.08 * (ht.strength || 1)); if (A.bigHit) st.burst = 0.5;
      st.flash = Math.max(0, (st.flash || 0) - dt); if (A.bigHit) st.flash = 0.13;
      // mode
      if (st.cctv === undefined) st.cctv = false;
      if (p.mode === 'CCTV 4분할') st.cctv = true; else if (p.mode === '포인트 클라우드') st.cctv = false;
      else if (A.bigHit && A.t - (st.lastSwitch || -9) > 2) { st.cctv = !st.cctv; st.lastSwitch = A.t; }
      const sec = Math.floor(A.t), stamp = `${p.stamp || ''}:${pad(sec % 60, 2)}`.replace(/(\d\d):(\d\d):(\d\d)$/, (m0, hh, mm, ss) => `${hh}:${pad((+mm + Math.floor(sec / 60)) % 60, 2)}:${ss}`);
      const inv = st.flash > 0; const ink = inv ? '#274075' : '#ffffff', bg = inv ? '#f2f4fa' : (st.cctv ? '#0b0b0e' : (p.bg || '#274075'));
      g.fillStyle = bg; g.fillRect(x, y, w, h);
      if (!st.cctv) {
        g.strokeStyle = inv ? 'rgba(39,64,117,.35)' : 'rgba(110,140,210,.45)'; g.lineWidth = 0.5; g.beginPath(); for (let gx = x + 13; gx < x + w; gx += 26) { g.moveTo(gx, y); g.lineTo(gx, y + h); } for (let gy = y + 13; gy < y + h; gy += 26) { g.moveTo(x, gy); g.lineTo(x + w, gy); } g.stroke();
        g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
        const cx = x + w / 2, cy = y + h * 0.52, S = Math.min(w, h) * 0.42;
        // ring (back half), cloud, ring (front half)
        const ringTxt = '// SIGNAL_LOST * ERR_0x' + hex(A.hitCount * 37 % 4096, 3) + ' * LOCK WAITING ';
        const ring = front => { g.font = `600 5.5px ${T.mono}`; for (let i = 0; i < ringTxt.length; i++) { const a = st.ang * 1.3 + i / ringTxt.length * 6.283, sn = Math.sin(a); if ((sn > 0) !== front) continue; g.globalAlpha = front ? 0.95 : 0.35; g.fillStyle = ink; g.fillText(ringTxt[i], cx + Math.cos(a) * S * 0.85, cy + 0.05 * S + sn * S * 0.17); } g.globalAlpha = 1; };
        ring(false); drawCloud(g, st, st.pts, cx, cy, S, st.ang, ink, true); ring(true);
        // HUD
        monoText(g, '▮ VOLTAGE OVERLOAD', x + 10, y + 15, 6, ink, 700); monoText(g, `${Math.round(220 + A.rms * 1800)} V`, x + 10, y + 23, 6, ink, 500);
        const bi = A.running ? beatIndex() + 1 : 0; monoText(g, 'BEAT ' + pad(bi, 3), x + w - 10, y + h - 10, 6.5, ink, 700, 'right');
        st.pops = (st.pops || []).filter(q => q.until > A.t);
        if (A.beatTick && A.running && rnd() < 0.7) st.pops.push({ txt: pick(['SWF', `LOADING ${1 + Math.floor(rnd(6))}/6`, 'CHECKSUM', 'LOCK WAITING', 'too cute (' + (100 + Math.floor(A.rms * 300)) + '%)']), u: rnd(0.05, 0.7), v: rnd(0.15, 0.8), until: A.t + 60 / A.bpm });
        for (const q of st.pops) { g.font = `600 5.5px ${T.mono}`; const tw = g.measureText(q.txt).width + 6; const px = x + q.u * w, py = y + q.v * h; g.fillStyle = inv ? '#ffffff' : '#274075'; g.fillRect(px, py, tw, 9); g.strokeStyle = ink; g.lineWidth = 0.7; g.strokeRect(px, py, tw, 9); monoText(g, q.txt, px + 3, py + 6.5, 5.5, ink, 600); }
        // focus box follows the strongest recent band
        const fb = 18 + 30 * bl('low'); g.strokeStyle = ink; g.lineWidth = 0.8; bracket(g, cx - fb, cy - S * 0.55 - fb * 0.5, fb * 2, fb, 4, ink);
      } else {
        const gap = 3, tw = (w - gap * 3) / 2, th = (h - gap * 3) / 2;
        st.noSig = st.noSig || [0, 0, 0, 0]; for (const ht of A.newHits) if (ht.band === 'HIGH' && (ht.strength || 0) > 1.6 && rnd() < 0.25) st.noSig[Math.floor(rnd(4))] = A.t + 0.3;
        st.tear = (A.newHits.length ? A.t : st.tear || -9);
        for (let k = 0; k < 4; k++) {
          const tx = x + gap + (k % 2) * (tw + gap), ty = y + gap + Math.floor(k / 2) * (th + gap);
          g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip(); g.fillStyle = '#121418'; g.fillRect(tx, ty, tw, th);
          const im = srcs.length ? getImg(srcs[k % srcs.length]) : null;
          if (A.t < st.noSig[k]) { for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.05, 0.4)})`; g.fillRect(tx + rnd(tw), ty + rnd(th), rnd(2, 10), 1.5); } monoText(g, 'NO SIGNAL', tx + tw / 2, ty + th / 2 + 3, 8, '#ffffff', 700, 'center'); }
          else if (im) {
            const zm = 1.08 + 0.12 * k + 0.04 * bl('low'), drift = Math.sin(st.ang + k) * 8;
            g.globalAlpha = 0.9; drawCover(g, im, tx, ty, tw, th, zm, drift, 0); g.globalAlpha = 1;
            g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.globalAlpha = 0.85; g.fillRect(tx, ty, tw, th); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
            if (A.t - st.tear < 0.08) { const sy = ty + rnd(th), sh = rnd(3, 16); g.save(); g.beginPath(); g.rect(tx, sy, tw, sh); g.clip(); drawCover(g, im, tx + rnd(-12, 12), ty, tw, th, zm, drift, 0); g.restore(); g.fillStyle = 'rgba(255,40,60,.25)'; g.fillRect(tx, sy, tw, sh); }
          } else drawCloud(g, st, st.pts, tx + tw / 2, ty + th * 0.55, Math.min(tw, th) * 0.42, st.ang + k * Math.PI / 2, '#d8e0f0', false, 2);
          g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = ty; yy < ty + th; yy += 2) g.fillRect(tx, yy, tw, 1);
          monoText(g, 'CAM ' + pad(k + 1, 2), tx + 5, ty + 10, 6, '#ffffff', 700);
          if (A.beatFrac < 0.5 || !A.running) monoText(g, '● REC', tx + tw - 5, ty + 10, 5.5, '#ff4050', 700, 'right');
          monoText(g, stamp, tx + 5, ty + th - 5, 5, '#ffffff', 500); monoText(g, 'SUBJECT ' + pad(k + 1, 2), tx + tw - 5, ty + th - 5, 4.6, 'rgba(255,255,255,.7)', 500, 'right');
          g.restore(); g.strokeStyle = '#3a3e48'; g.lineWidth = 0.6; g.strokeRect(tx, ty, tw, th);
        }
        if (inv) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }
      }
      g.restore();
    }
  };

  // ================================================================ 6. MASCOT — PLAYER SELECT
  SECTIONS.mascot = {
    label: '캐릭터 선택 화면 (PLAYER SELECT·스탯)', group: '이미지',
    defaults: { src: '', name: 'ORBI', no: 27, stats: 'flow,power,control', bg: '#4050c0', accent: '#e8304a', ringText: '?????? ERR_0x1A9 // SIGNAL_LOST // LOCK WAITING // ' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s), { fill: '#101018', brackets: false }); g.save(); clipTo(g, s, 1);
      const acc = p.accent || '#e8304a';
      // background: gradient + dot grid breathing with highs
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, p.bg || '#4050c0'); gr.addColorStop(1, mix(p.bg || '#4050c0', '#c8c8ff', 0.6)); g.fillStyle = gr; g.fillRect(x, y, w, h);
      const hi = bl('high'); g.fillStyle = `rgba(255,255,255,${0.12 + 0.3 * hi})`; for (let gy = y + 6; gy < y + h; gy += 10) for (let gx = x + 6; gx < x + w; gx += 10) g.fillRect(gx, gy, 1, 1);
      // state
      st.low = (st.low || 0) * Math.exp(-dt / 0.15); st.inv = Math.max(0, (st.inv || 0) - dt); st.slices = (st.slices || []).filter(q => q.until > A.t); st.tags = (st.tags || []).filter(q => q.until > A.t);
      st.sv = st.sv || [0, 0, 0]; st.pk = st.pk || [0, 0, 0];
      for (const ht of A.newHits) {
        if (ht.band === 'LOW') st.low = 1;
        if ((ht.band === 'LOW' || ht.band === 'MID') && (ht.strength || 0) > 1.2 && A.t - (st.lastInv || -9) > 0.35 && rnd() < 0.3) { st.inv = 0.067; st.lastInv = A.t; }
        if ((ht.strength || 0) > 1.3) st.slices.push({ v: rnd(), hh: rnd(0.02, 0.12), dx: rnd(-1, 1) * 14, until: A.t + rnd(0.05, 0.18) });
        if (rnd() < 0.3) st.tags.push({ a: rnd(6.283), txt: 'ERR_0x' + hex4(), until: A.t + 0.6 });
      }
      st.ring = (st.ring || 0) + (A.running ? A.dt : 0) * (0.25 + 2 * bl('mid'));
      // layout
      const topH = 14, cardH = Math.max(40, h * 0.24), areaY = y + topH + 4, areaH = h - topH - cardH - 18, cx = x + w / 2;
      g.fillStyle = 'rgba(10,10,30,.55)'; g.fillRect(x, y, w, topH);
      monoText(g, 'PLAYER SELECT', x + 6, y + 10, 6.5, '#ffffff', 700);
      if (!A.running || A.beatFrac < 0.55) monoText(g, 'PRESS [X] TO START', x + w - 6, y + 10, 6, '#ffe860', 700, 'right');
      // ring behind
      const rx = w * 0.42, ry = rx * 0.16, ringY = areaY + areaH * 0.55, txt = p.ringText || '';
      const ring = front => { if (!txt) return; g.font = `600 6px ${T.mono}`; const n = Math.max(24, txt.length); for (let i = 0; i < n; i++) { const a = st.ring + i / n * 6.283, sn = Math.sin(a); if ((sn > 0) !== front) continue; g.globalAlpha = front ? 0.95 : 0.35; g.fillStyle = '#ffffff'; g.fillText(txt[i % txt.length], cx + Math.cos(a) * rx, ringY + sn * ry); } g.globalAlpha = 1; };
      ring(false);
      // pedestal star
      const pedY = areaY + areaH - 4; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, r = (i % 2 ? 0.45 : 1) * rx * 0.55; g.lineTo(cx + Math.cos(a) * r, pedY + Math.sin(a) * r * 0.22); } g.fill();
      // character
      const im = getImg(p.src); const bounce = 1 + 0.035 * st.low;
      let box = null;
      if (im) {
        const sc = Math.min((w * 0.78) / im.naturalWidth, areaH / im.naturalHeight) * bounce, dw = im.naturalWidth * sc, dh = im.naturalHeight * sc, dx = cx - dw / 2, dy = pedY - dh;
        g.drawImage(im, dx, dy, dw, dh); box = { dx, dy, dw, dh };
        for (const q of st.slices) { const sy = q.v * dh, sh = q.hh * dh; g.drawImage(im, 0, sy / sc, im.naturalWidth, sh / sc, dx + q.dx, dy + sy, dw, sh); }
      } else {
        const R = areaH * 0.13 * bounce; g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(cx, pedY - areaH * 0.72, R, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(cx, pedY - areaH * 0.6); g.lineTo(cx + R * 1.5, pedY - 2); g.lineTo(cx - R * 1.5, pedY - 2); g.fill();
        monoText(g, '이미지를 넣어 주세요', cx, pedY - areaH * 0.3, 7, '#ffffff', 600, 'center'); box = { dx: cx - R * 1.5, dy: pedY - areaH * 0.85, dw: R * 3, dh: areaH * 0.85 };
      }
      // halo
      g.strokeStyle = `rgba(255,240,170,${0.6 + 0.4 * st.low})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, box.dy + 4, box.dw * 0.18, box.dw * 0.045, 0, 0, 6.283); g.stroke();
      ring(true);
      for (const q of st.tags) { const tx = cx + Math.cos(q.a) * rx * 0.9, ty = ringY + Math.sin(q.a) * ry - 8; g.font = `700 5.5px ${T.mono}`; const tw = g.measureText(q.txt).width + 6; g.fillStyle = acc; g.fillRect(tx - tw / 2, ty - 6, tw, 9); monoText(g, q.txt, tx, ty + 0.5, 5.5, '#ffffff', 700, 'center'); }
      // selection arrows pulsing on beats
      const pulse = A.running ? (1 - A.beatFrac) : 0.5; const ay = areaY + areaH * 0.5; g.fillStyle = '#ffffff';
      [[-1, x + 10 - pulse * 3], [1, x + w - 10 + pulse * 3]].forEach(([d, ax]) => { g.globalAlpha = 0.5 + 0.5 * pulse; g.beginPath(); g.moveTo(ax, ay - 7); g.lineTo(ax + d * 7, ay); g.lineTo(ax, ay + 7); g.fill(); }); g.globalAlpha = 1;
      // card: name + stat bars
      const cy0 = y + h - cardH - 14; g.fillStyle = 'rgba(10,10,30,.6)'; g.fillRect(x + 6, cy0, w - 12, cardH); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.7; g.strokeRect(x + 6, cy0, w - 12, cardH);
      monoText(g, `${p.name || ''}`, x + 12, cy0 + 12, 10, '#ffffff', 800); monoText(g, 'No.' + pad(p.no ?? 0, 2), x + w - 12, cy0 + 12, 7, '#ffe860', 700, 'right');
      const labels = String(p.stats || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 4); const srcB = ['low', 'mid', 'high', 'air'];
      const sh = (cardH - 20) / Math.max(1, labels.length);
      labels.forEach((l, i) => {
        const v = bl(srcB[i]); st.sv[i] = (st.sv[i] || 0) + (v - (st.sv[i] || 0)) * clamp(dt * 8, 0, 1); st.pk[i] = Math.max(st.sv[i], (st.pk[i] || 0) - dt * 0.4);
        const yy = cy0 + 18 + i * sh, bx = x + 50, bw = w - 70, seg = 12;
        monoText(g, l, x + 12, yy + sh * 0.55, 6, '#d8dcff', 600);
        for (let k = 0; k < seg; k++) { g.fillStyle = k / seg < st.sv[i] ? (k > seg * 0.75 ? acc : '#ffffff') : 'rgba(255,255,255,.15)'; g.fillRect(bx + k * bw / seg, yy + sh * 0.2, bw / seg - 1.5, Math.max(2, sh * 0.45)); }
        g.fillStyle = '#ffe860'; g.fillRect(bx + bw * st.pk[i] - 1, yy + sh * 0.1, 1.5, Math.max(3, sh * 0.65));
      });
      monoText(g, '< character >', cx, y + h - 4, 6.5, '#ffffff', 600, 'center');
      if (st.inv > 0) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }
      g.restore();
    }
  };

  // ================================================================ 7. LIQUID — TRACKING nn / BLOB / LIQUID
  const TONES = { '시안 (액체)': { top: '#eaf7f9', bot: '#6ccad8', base: [96, 150, 172], alpha: 0.82, spike: '#5a8a9a' }, '블루 (광택)': { top: '#f4f6fa', bot: '#849ccc', base: [72, 108, 204], alpha: 1, spike: '#486ccc' }, '크롬': { top: '#f4f4f4', bot: '#b9b9bd', base: [128, 128, 132], alpha: 1, spike: '#5c5c62', chrome: true } };
  SECTIONS.liquid = {
    label: 'TRACKING / BLOB / LIQUID (메타볼·추적 박스)', group: '생성',
    defaults: { tone: '블루 (광택)', tracking: true, halftone: false },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      const tn = TONES[p.tone] || TONES['블루 (광택)'];
      panelFrame(g, noTitle(s), { fill: tn.top }); g.save(); clipTo(g, s, 1);
      // state: beat pulse, spikes on big hits, phase driven by energy
      const E = Math.max(bl('low'), bl('sub') * 0.8, A.running ? clamp((A.rmsDb + 50) / 40, 0, 1) : 0);
      st.E = (st.E || 0) + (E - (st.E || 0)) * clamp(dt * 6, 0, 1);
      st.pulse = (st.pulse || 0) * Math.exp(-dt / 0.15); if (A.beatTick && A.running) st.pulse = Math.max(st.pulse, 0.6); for (const ht of A.newHits) if (ht.band === 'LOW') st.pulse = 1;
      st.spike = (st.spike || 0) * Math.exp(-dt / 0.22); if (A.bigHit) { st.spike = 1; st.dirs = Array.from({ length: 7 }, (_, i) => i / 7 * 6.283 + rnd(-0.3, 0.3)); }
      for (const ht of A.newHits) if ((ht.strength || 0) > 2.2) st.spike = Math.max(st.spike, 0.5);
      if (!st.dirs) st.dirs = Array.from({ length: 7 }, (_, i) => i / 7 * 6.283);
      st.ph = (st.ph || 0) + (A.running ? A.dt : 0) * (0.4 + 2.2 * st.E);
      // background bowl gradient
      const cx = x + w / 2, cy = y + h * 0.52, Rb = Math.min(w, h) * (0.11 + 0.07 * st.E + 0.03 * st.pulse);
      const bgG = g.createRadialGradient(cx, cy - h * 0.1, Math.min(w, h) * 0.1, cx, cy, Math.max(w, h) * 0.75); bgG.addColorStop(0, tn.top); bgG.addColorStop(1, st.spike > 0.5 ? mix(tn.bot, '#3050c0', 0.35 * st.spike) : tn.bot); g.fillStyle = bgG; g.fillRect(x, y, w, h);
      // optional halftone diamonds from the spectrum
      if (p.halftone) {
        const step = 10; g.fillStyle = rgba(tn.spike, 0.35); g.beginPath();
        for (let gx = x + step / 2, i = 0; gx < x + w; gx += step, i++) { const f = 40 * Math.pow(12000 / 40, Math.abs((gx - cx) / (w / 2))); const lv = lvDb(dbAt(f), -85, -30); for (let gy = y + step / 2; gy < y + h; gy += step) { const r = step * 0.48 * lv * (0.4 + 0.6 * (gy - y) / h); if (r < 0.4) continue; g.moveTo(gx, gy - r); g.lineTo(gx + r, gy); g.lineTo(gx, gy + r); g.lineTo(gx - r, gy); } }
        g.fill();
      }
      // floor shadow
      g.fillStyle = 'rgba(20,30,80,.18)'; g.beginPath(); g.ellipse(cx, cy + Rb * 1.9, Rb * (1.6 + st.E * 0.5), Rb * 0.28, 0, 0, 6.283); g.fill();
      // spikes (cones) behind the blob
      if (st.spike > 0.03) { st.dirs.forEach((a, k) => { const L = Rb * (1 + 2.6 * st.spike * (0.6 + 0.4 * Math.sin(k * 3.7))), bw = Rb * 0.32; const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.85; const nx = -Math.sin(a) * bw, ny = Math.cos(a) * bw; const lg = g.createLinearGradient(cx, cy, ex, ey); lg.addColorStop(0, tn.spike); lg.addColorStop(1, mix(tn.spike, '#ffffff', 0.6)); g.fillStyle = lg; g.beginPath(); g.moveTo(cx + nx, cy + ny); g.lineTo(ex, ey); g.lineTo(cx - nx, cy - ny); g.fill(); }); }
      // metaballs (field rendered on a 1/3-res grid with fake 3D shading)
      const n = 4 + Math.round(st.E * 4); const balls = [];
      for (let i = 0; i < n; i++) { const a = st.ph * (0.6 + i * 0.13) + i * 2.1, d = Rb * (0.55 + 0.75 * Math.abs(Math.sin(st.ph * 0.37 + i))) * (i ? 1 : 0.15); balls.push([cx - x + Math.cos(a) * d, cy - y + Math.sin(a * 1.3) * d * 0.7, Rb * (i ? 0.38 + 0.16 * Math.sin(i * 1.7 + st.ph) : 0.72) * (1 + 0.18 * st.pulse)]); }
      const S3 = 3, gw = Math.max(8, Math.ceil(w / S3)), gh = Math.max(8, Math.ceil(h / S3));
      const c = off('liq' + s.id, gw, gh), cg = c.getContext('2d');
      if (!st.img || st.img.width !== gw || st.img.height !== gh) st.img = cg.createImageData(gw, gh);
      const D = st.img.data, base = tn.base; const L = [-0.45, -0.65, 0.62]; const Hn = Math.hypot(L[0], L[1], L[2] + 1); const H0 = L[0] / Hn, H1 = L[1] / Hn, H2 = (L[2] + 1) / Hn;
      for (let j = 0; j < gh; j++) {
        const py = j * S3 + 1.5;
        for (let i = 0; i < gw; i++) {
          const px = i * S3 + 1.5; let f = 0, gx = 0, gy = 0;
          for (let b = 0; b < balls.length; b++) { const dx = px - balls[b][0], dy = py - balls[b][1], r2 = balls[b][2] * balls[b][2], d2 = dx * dx + dy * dy + 1; const q = r2 / d2; f += q; const q2 = q / d2; gx -= 2 * dx * q2; gy -= 2 * dy * q2; }
          const o = (j * gw + i) * 4; if (f < 0.85) { D[o + 3] = 0; continue; }
          const k = Rb * 0.9; let nx = gx * k, ny = gy * k; const nl = Math.hypot(nx, ny, 1); nx /= nl; ny /= nl; const nz = 1 / nl;
          const dif = Math.max(0, -(nx * L[0] + ny * L[1]) + nz * L[2]); const sp = Math.pow(Math.max(0, -(nx * H0 + ny * H1) + nz * H2), 28); const fr = Math.pow(1 - nz, 2);
          let r, gg, bb;
          if (tn.chrome) { const hz = (ny - 0.18) / 0.16, vb = (nx + 0.45) / 0.12; const env = 215 - 175 * Math.exp(-hz * hz) - 70 * Math.exp(-vb * vb) - (ny > 0.18 ? 40 * (1 - nz) : 0) + 25 * dif; const v = env * 0.85 + 40 * dif; r = gg = bb = v + 255 * sp; bb += 6; }
          else { r = base[0] * (0.35 + 0.75 * dif) + 255 * (sp * 0.95 + fr * 0.35); gg = base[1] * (0.35 + 0.75 * dif) + 255 * (sp * 0.95 + fr * 0.35); bb = base[2] * (0.35 + 0.75 * dif) + 255 * (sp * 0.95 + fr * 0.4); }
          D[o] = r > 255 ? 255 : r; D[o + 1] = gg > 255 ? 255 : gg; D[o + 2] = bb > 255 ? 255 : bb; D[o + 3] = 255 * tn.alpha * clamp((f - 0.85) * 5, 0, 1);
        }
      }
      cg.putImageData(st.img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, gw, gh, x, y, gw * S3, gh * S3);
      // tracking overlay
      const pk = live() ? peaks(16) : [];
      monoText(g, 'TRACKING ' + pad(pk.length, 2), x + 8, y + 13, 7, T.ink, 700); monoText(g, 'BLOB / LIQUID', x + 8, y + 20, 5, T.inkSoft, 500);
      if (p.tracking) {
        g.lineWidth = 0.6;
        balls.slice(0, 4).forEach((b, i) => { const bx = x + b[0], by = y + b[1]; const rx = (b[0] / w - 0.5) * 2, ry = (b[1] / h - 0.5) * 2; monoText(g, (i ? 'ID ' + pad(i, 2) : 'CORE 00') + `  ${rx >= 0 ? '+' : ''}${rx.toFixed(2)} ${ry >= 0 ? '+' : ''}${ry.toFixed(2)}`, bx + 4, by - b[2] * 0.4, 4.4, '#23305a', 500); g.fillStyle = '#23305a'; g.fillRect(bx - 1, by - 1, 2, 2); });
        pk.slice(0, 10).forEach(([f, db], i) => {
          const a = (Math.log2(f / 60) / Math.log2(8000 / 60)) * 6.283 - Math.PI / 2, rr = Rb * (1.45 + 0.4 * lvDb(db, -90, -30)) + (i % 2) * 10;
          const bx = clamp(cx + Math.cos(a) * rr, x + 12, x + w - 40), by = clamp(cy + Math.sin(a) * rr * 0.8, y + 28, y + h - 16), bs = 6 + 6 * lvDb(db, -90, -30);
          bracket(g, bx - bs / 2, by - bs / 2, bs, bs, 2.5, '#23305a', 0.7);
          monoText(g, `${Math.round(f)} Hz`, bx + bs / 2 + 2, by - 1, 4.4, '#23305a', 600); monoText(g, `${db.toFixed(1)} dB`, bx + bs / 2 + 2, by + 4.5, 4.2, '#5a6488', 400);
        });
      }
      g.restore();
    }
  };

  // ================================================================ 8. NOW PLAYING ticker
  SECTIONS.ticker = {
    label: 'NOW PLAYING 티커 (흐르는 글자띠)', group: '공통',
    defaults: { name: '250809 HARDCORE 2', text: "DON'T LOOK AWAY * ⊙_⊙ *", speed: 1, fill: '#274075', color: '#ffffff', frame: 'box', brackets: false },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = wdt(st);
      panelFrame(g, noTitle(s), { fill: p.fill || '#274075', brackets: false }); g.save(); clipTo(g, s, 1);
      g.fillStyle = p.fill || '#274075'; g.fillRect(x, y, w, h);
      st.boost = (st.boost || 0) * Math.exp(-dt / 0.35); for (const ht of A.newHits) st.boost = Math.min(4, st.boost + 0.35 * (ht.strength || 1)); if (A.bigHit) st.boost = Math.min(5, st.boost + 1.5);
      st.skew = (st.skew || 0) * Math.exp(-dt / 0.12); if (A.bigHit) st.skew = rnd(-1, 1) * 0.08;
      const v = 60 * (+p.speed || 1) * (1 + st.boost); if (A.running) st.off = (st.off || 0) + v * Math.min(0.1, A.dt);
      const size = clamp(h * 0.5, 6, 40); const tcW = Math.min(w * 0.3, size * 6.5);
      const msg = `${(p.text || '').trim()} ${Math.round(A.bpm)} BPM * NOW PLAYING: ${p.name || ''} * TRACKING: ${A.running ? 'ON' : 'OFF'} *   `;
      g.font = `700 ${size}px ${T.mono}`; const mw = Math.max(20, g.measureText(msg).width);
      g.save(); g.beginPath(); g.rect(x, y, w - tcW, h); g.clip(); g.translate(0, y + h / 2); g.transform(1, st.skew, 0, 1, 0, 0);
      g.fillStyle = p.color || '#ffffff'; g.textBaseline = 'middle'; let sx = x - ((st.off || 0) % mw); while (sx < x + w) { g.fillText(msg, sx, 0); sx += mw; } g.textBaseline = 'alphabetic'; g.restore();
      // time code box
      g.fillStyle = mix(p.fill || '#274075', '#000000', 0.35); g.fillRect(x + w - tcW, y, tcW, h); g.fillStyle = p.color || '#fff'; g.fillRect(x + w - tcW, y, 1, h);
      monoText(g, 'T+' + A.fmtTime(A.t), x + w - tcW / 2, y + h / 2 + size * 0.3, size * 0.75, p.color || '#ffffff', 700, 'center');
      if (st.boost > 0.5) { g.fillStyle = rgba(p.color || '#ffffff', Math.min(0.25, st.boost * 0.05)); g.fillRect(x, y + h - 2, (w - tcW) * Math.min(1, st.boost / 4), 2); }
      g.restore();
    }
  };

  // ================================================================ 9. THUMB STRIP — route.log
  SECTIONS.thumbStrip = {
    label: '썸네일 스트립 (사진 조각·route.log)', group: '이미지',
    defaults: { title: 'route.log', srcs: [], cells: 6, log: 'write 0010 1101\nsource unknown\ncrc 0x22\nsegment 07/12\ntrace lost\nsignal held\necho 0x14\nlink 01\ndepth 0.4m\nhandshake ok', color: '#2f8f9a' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      panelFrame(g, noTitle(s), { fill: '#ebf6fa', brackets: false }); g.save(); clipTo(g, s, 1);
      const srcs = Array.isArray(p.srcs) ? p.srcs : []; const N = clamp(Math.round(+p.cells || 6), 1, 16); const vert = h >= w;
      const vocab = (p.log || '').split('\n').map(t => t.trim()).filter(Boolean);
      const newCrop = (born) => ({ i: Math.floor(rnd(Math.max(1, srcs.length))), z: rnd(1.2, 3), ox: rnd(-1, 1), oy: rnd(-1, 1), born });
      if (!st.cells || st.cells.length !== N || st.nsrc !== srcs.length) { st.cells = Array.from({ length: N }, () => newCrop(-9)); st.nsrc = srcs.length; st.k = 0; st.lines = st.lines || []; }
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) st.lines = []; st.lastT = A.t;
      for (const ht of A.newHits) {
        if (ht.band === 'LOW' || (ht.strength || 0) > 1.5) { st.cells[st.k++ % N] = newCrop(A.t); }
        if (vocab.length && A.t - (st.lastLog || -9) > 0.08) { st.lastLog = A.t; st.lines.push({ txt: `${pick(vocab)}  0x${hex4()}  ${pick(vocab)}`, bold: rnd() < 0.5, ind: rnd() < 0.35, t: A.t }); if (st.lines.length > 40) st.lines.shift(); }
      }
      const gap = 2, cw = vert ? w - 8 : (w - 8 - gap * (N - 1)) / N, chh = vert ? (h - 18 - gap * (N - 1)) / N : h - 18;
      st.cells.forEach((c, k) => {
        const cx = x + 4 + (vert ? 0 : k * (cw + gap)), cy = y + 14 + (vert ? k * (chh + gap) : 0);
        const im = srcs.length ? getImg(srcs[c.i % srcs.length]) : null;
        g.save(); g.beginPath(); g.rect(cx, cy, cw, chh); g.clip();
        if (im) {
          const age = A.t - c.born;
          if (age >= 0 && age < 0.12) { // pixelated arrival
            const B = Math.max(2, Math.round(Math.min(cw, chh) / 6)), tw = Math.max(1, Math.round(cw / B)), th = Math.max(1, Math.round(chh / B)); const oc = off('thumbpx', tw, th), og = oc.getContext('2d'); og.clearRect(0, 0, tw, th); drawCover(og, im, 0, 0, tw, th, c.z, c.ox * tw * 0.3, c.oy * th * 0.3);
            g.imageSmoothingEnabled = false; g.drawImage(oc, cx, cy, cw, chh); g.imageSmoothingEnabled = true;
          } else drawCover(g, im, cx, cy, cw, chh, c.z, c.ox * cw * 0.3, c.oy * chh * 0.3);
          if (age >= 0 && age < 0.25) { g.fillStyle = `rgba(63,208,224,${0.35 * (1 - age / 0.25)})`; g.fillRect(cx, cy, cw, chh); }
        } else { g.fillStyle = k % 2 ? '#d6e4ea' : '#c9d8e0'; g.fillRect(cx, cy, cw, chh); g.fillStyle = hatchPat(g, 'rgba(90,120,140,.35)', 5); g.fillRect(cx, cy, cw, chh); if (k === 0) monoText(g, '이미지를 넣어 주세요', cx + 4, cy + 10, 6, '#55606a'); }
        g.restore(); g.strokeStyle = 'rgba(80,100,110,.45)'; g.lineWidth = 0.5; g.strokeRect(cx, cy, cw, chh);
      });
      // log lines (newest at the bottom), teal, alternating weight
      const fs = clamp(Math.min(w, h) / 22, 4.5, 7), lh = fs * 1.35, maxL = Math.floor((h - 20) / lh);
      st.lines.slice(-maxL).forEach((l, i, arr) => { const yy = y + h - 5 - (arr.length - 1 - i) * lh; g.globalAlpha = l.bold ? 0.95 : 0.65; monoText(g, l.txt, x + 6 + (l.ind ? fs * 2.5 : 0), yy, fs, l.bold ? mix(p.color || '#2f8f9a', '#1a3a4a', 0.35) : mix(p.color || '#2f8f9a', '#ffffff', 0.3), l.bold ? 700 : 400); }); g.globalAlpha = 1;
      // left rule + tab
      g.fillStyle = '#9ad8a8'; g.fillRect(x + 1.5, y + 12, 1, h - 14);
      g.font = `600 6px ${T.mono}`; const tw = g.measureText(p.title || '').width + 8; if (p.title) { g.fillStyle = '#3f57c8'; g.fillRect(x + 4, y + 3, tw, 9); monoText(g, p.title, x + 8, y + 10, 6, '#ffffff', 600); }
      g.restore();
    }
  };

  // ---------------------------------------------------------------- property UI + Korean labels
  Object.assign(PROP_UI, {
    accent: 'color', travel: [0.3, 3, 0.1], maxNodes: [8, 120, 1], stepRate: ['박', '8분', '16분'],
    mode: ['포인트 클라우드', 'CCTV 4분할', '자동(큰 타격마다 전환)'], srcs: 'images', stamp: 'text',
    stats: 'text', ringText: 'text', tone: ['시안 (액체)', '블루 (광택)', '크롬'], tracking: 'bool', halftone: 'bool',
    log: 'textarea', cells: [1, 16, 1],
  });
  Object.assign(PROP_LABEL, {
    accent: '강조 색', travel: '노트 낙하 시간(초)', maxNodes: '최대 노드 수', stepRate: '한 줄 길이', mode: '보기 방식', srcs: '이미지들', stamp: 'CCTV 날짜·시각',
    stats: '스탯 이름(쉼표)', ringText: '링 글자', tone: '재질', tracking: '추적 박스', halftone: '망점 배경', log: '로그 단어(줄마다)', cells: '조각 수',
  });
})();
