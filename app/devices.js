// ===== Device-style sections: phosphor scope, VU needles, 4x4 pads, turntable, cassette =====
// Calm light panels + one accent colour (all colours pass through the colour theme). Driven only by the audio.
(() => {
  const RGB = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const p = RGB(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };
  const mixc = (a, b, k) => { const p = RGB(a), q = RGB(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0')).join(''); };
  const tick = st => { const now = performance.now() / 1000, dt = st._now ? Math.min(0.1, now - st._now) : 0; st._now = now; return dt; };
  const rmsOf = a => { if (!a) return 0; let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length); };
  const progressOf = len => { const dur = A.sourceKind === 'file' && A.el && isFinite(A.el.duration) ? A.el.duration : 0; return dur ? clamp((A.t || 0) / dur, 0, 1) : (((A.t || 0) % len) / len); };
  const titled = (g, s, title, sub, col = T.ink) => { if (title) monoText(g, title, s.x + 12, s.y + 17, 6.8, col, 600); if (sub) monoText(g, sub, s.x + s.w - 12, s.y + 17, 6.2, T.inkSoft, 500, 'right'); };
  const RR = (g, x, y, w, h, r) => roundRect(g, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));

  // ---------------------------------------------------------------- 1. PHOSPHOR SCOPE
  SECTIONS.phosphorScope = {
    label: '인광 오실로스코프 (잔상 파형 · XY)', group: '스펙트럼',
    defaults: { title: 'FIG. SCOPE / CH1', trace: '#7dffb0', screen: '#0c1410', scMode: '파형', persist: 0.82, scGain: 1.4, scGrid: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; tick(st);
      panelFrame(g, { ...s, props: { ...p, title: '' } }); g.save(); clipTo(g, s, 1);
      titled(g, s, p.title, p.scMode === 'XY' ? 'X: L  ·  Y: R' : 'TRIG ↑  ·  AUTO');
      const sx = x + 10, sy = y + 26, sw = w - 20, sh = h - 46;
      // bezel + screen
      RR(g, sx - 3, sy - 3, sw + 6, sh + 6, 8); g.fillStyle = mixc(T.border || '#c5c6ca', '#000000', 0.25); g.fill();
      RR(g, sx, sy, sw, sh, 6); g.fillStyle = p.screen; g.fill();
      // persistence buffer (device pixels)
      const K = 1.5, bw = Math.max(2, Math.round(sw * K)), bh = Math.max(2, Math.round(sh * K));
      if (!st.buf || st.buf.width !== bw || st.buf.height !== bh) { st.buf = document.createElement('canvas'); st.buf.width = bw; st.buf.height = bh; }
      const b = st.buf.getContext('2d');
      b.globalCompositeOperation = 'destination-out'; b.fillStyle = `rgba(0,0,0,${clamp(1 - p.persist, 0.03, 1)})`; b.fillRect(0, 0, bw, bh); b.globalCompositeOperation = 'lighter';
      if (A.running && A.wave) {
        const pts = [];
        if (p.scMode === 'XY' && A.waveL && A.waveR) {
          const n = 1024; for (let i = 0; i < n; i++) { const l = A.waveL[i * 2] * p.scGain, r = A.waveR[i * 2] * p.scGain; pts.push([bw / 2 + (l - r) * 0.7 * bw / 2, bh / 2 - (l + r) * 0.7 * bh / 2]); }
        } else {
          const wv = A.wave, N = wv.length; let t0 = 0; for (let i = 1; i < N / 2; i++) if (wv[i - 1] < 0 && wv[i] >= 0) { t0 = i; break; } // rising-edge trigger
          const span = Math.min(N - t0, 1400); for (let i = 0; i < span; i += 2) pts.push([i / span * bw, bh / 2 - clamp(wv[t0 + i] * p.scGain, -1, 1) * bh * 0.42]);
        }
        const bright = 0.55 + clamp(((A.rmsDb ?? -60) + 40) / 30, 0, 1) * 0.35 + (A.bigHit ? 0.3 : 0);
        const path = () => { b.beginPath(); pts.forEach((q, i) => i ? b.lineTo(q[0], q[1]) : b.moveTo(q[0], q[1])); };
        b.lineJoin = 'round'; b.lineCap = 'round';
        path(); b.strokeStyle = rgba(p.trace, 0.12 * bright); b.lineWidth = 7 * K / 1.5; b.stroke();
        path(); b.strokeStyle = rgba(p.trace, 0.35 * bright); b.lineWidth = 2.6 * K / 1.5; b.stroke();
        path(); b.strokeStyle = rgba(mixc(p.trace, '#ffffff', 0.6), 0.9 * bright); b.lineWidth = 0.9 * K / 1.5; b.stroke();
      }
      b.globalCompositeOperation = 'source-over';
      g.save(); RR(g, sx, sy, sw, sh, 6); g.clip();
      // graticule (10 x 8 with minor ticks on the centre lines)
      if (p.scGrid) {
        g.strokeStyle = rgba(p.trace, 0.13); g.lineWidth = 0.6;
        for (let i = 1; i < 10; i++) { const xx = sx + sw * i / 10; g.beginPath(); g.moveTo(xx, sy); g.lineTo(xx, sy + sh); g.stroke(); }
        for (let j = 1; j < 8; j++) { const yy = sy + sh * j / 8; g.beginPath(); g.moveTo(sx, yy); g.lineTo(sx + sw, yy); g.stroke(); }
        g.strokeStyle = rgba(p.trace, 0.28); for (let i = 0; i <= 50; i++) { const xx = sx + sw * i / 50; g.beginPath(); g.moveTo(xx, sy + sh / 2 - 2); g.lineTo(xx, sy + sh / 2 + 2); g.stroke(); } for (let j = 0; j <= 40; j++) { const yy = sy + sh * j / 40; g.beginPath(); g.moveTo(sx + sw / 2 - 2, yy); g.lineTo(sx + sw / 2 + 2, yy); g.stroke(); }
      }
      g.drawImage(st.buf, sx, sy, sw, sh);
      // glass: vignette + sheen
      const vg = g.createRadialGradient(sx + sw / 2, sy + sh / 2, Math.min(sw, sh) * 0.3, sx + sw / 2, sy + sh / 2, Math.hypot(sw, sh) * 0.6); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(sx, sy, sw, sh);
      const sg = g.createLinearGradient(sx, sy, sx + sw * 0.6, sy + sh); sg.addColorStop(0, 'rgba(255,255,255,.07)'); sg.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(sx, sy, sw, sh);
      // on-screen readouts
      const hz = A.peakHz || 0;
      monoText(g, 'CH1  0.2 V/div', sx + 6, sy + 10, 6, rgba(p.trace, 0.85), 600);
      monoText(g, `${(A.rmsDb ?? -99).toFixed(1)} dBFS`, sx + sw - 6, sy + 10, 6, rgba(p.trace, 0.85), 600, 'right');
      monoText(g, p.scMode === 'XY' ? 'XY  ·  CORR' : `TIME 2 ms/div${hz ? '  ·  ' + Math.round(hz) + ' Hz' : ''}`, sx + 6, sy + sh - 6, 6, rgba(p.trace, 0.7), 500);
      g.restore();
      // bottom knob row
      const ky = y + h - 10; for (let i = 0; i < 4; i++) { const kx = x + 18 + i * 22; g.fillStyle = T.panelAlt || '#e6e7f0'; g.beginPath(); g.arc(kx, ky, 5, 0, 7); g.fill(); g.strokeStyle = T.border; g.lineWidth = 0.8; g.stroke(); const a = -2.3 + ((A.bands ? [A.bands.low, A.bands.mid, A.bands.high, A.bands.air][i] : 0) * 40) % 4.6; g.strokeStyle = T.ink; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.cos(a) * 4, ky + Math.sin(a) * 4); g.stroke(); }
      monoText(g, ['POS', 'V/DIV', 'T/DIV', 'TRIG'].join('  '), x + 112, y + h - 7, 5.5, T.inkSoft, 600);
      g.fillStyle = A.running ? p.trace : T.inkFaint; g.beginPath(); g.arc(x + w - 16, y + h - 10, 2.5, 0, 7); g.fill(); monoText(g, 'RUN', x + w - 22, y + h - 7, 5.5, T.inkSoft, 600, 'right');
      g.restore();
    },
  };

  // ---------------------------------------------------------------- 2. VU NEEDLE PAIR
  const VU_MARKS = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3];
  const vuPos = vu => { const v = Math.pow(10, vu / 20), lo = Math.pow(10, -20 / 20), hi = Math.pow(10, 3 / 20); return clamp((v - lo) / (hi - lo), 0, 1.06); };
  SECTIONS.vuMeter = {
    label: 'VU 바늘 미터 (L/R 아날로그)', group: '데이터',
    defaults: { title: 'FIG. LEVEL / VU', vuFace: '#f4ecd8', needle: '#1d1d22', vuRed: '#d23a3a', vuCal: 10, backlight: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = tick(st);
      panelFrame(g, { ...s, props: { ...p, title: '' } }); g.save(); clipTo(g, s, 1); titled(g, s, p.title, 'L / R · 0 VU = -' + p.vuCal + ' dBFS');
      const side = w >= h * 1.25, n = 2;
      const cw = side ? (w - 24 - 10) / 2 : w - 24, ch = side ? h - 40 : (h - 40 - 10) / 2;
      st.nd = st.nd || [{ pos: 0, vel: 0, peak: 0 }, { pos: 0, vel: 0, peak: 0 }];
      const levels = [rmsOf(A.waveL), rmsOf(A.waveR)];
      for (let i = 0; i < n; i++) {
        const fx = x + 12 + (side ? i * (cw + 10) : 0), fy = y + 28 + (side ? 0 : i * (ch + 10));
        // housing + face
        RR(g, fx, fy, cw, ch, 6); g.fillStyle = mixc(T.border || '#c5c6ca', '#000000', 0.35); g.fill();
        const ix = fx + 4, iy = fy + 4, iw = cw - 8, ih = ch - 8;
        RR(g, ix, iy, iw, ih, 4); const fg = g.createLinearGradient(0, iy, 0, iy + ih); fg.addColorStop(0, mixc(p.vuFace, '#ffffff', 0.25)); fg.addColorStop(1, mixc(p.vuFace, '#000000', 0.08)); g.fillStyle = fg; g.fill();
        if (p.backlight) { const bl = g.createRadialGradient(ix + iw / 2, iy + ih * 0.95, 0, ix + iw / 2, iy + ih * 0.95, iw * 0.7); bl.addColorStop(0, 'rgba(255,200,120,.28)'); bl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = bl; g.fillRect(ix, iy, iw, ih); }
        // scale geometry: pivot below the face
        const px = ix + iw / 2, py = iy + ih * 1.02, R = Math.min(iw * 0.62, ih * 0.92), a0 = -Math.PI / 2 - 0.82, a1 = -Math.PI / 2 + 0.82;
        const angOf = q => a0 + (a1 - a0) * q;
        g.save(); RR(g, ix, iy, iw, ih, 4); g.clip();
        // red zone arc
        g.strokeStyle = p.vuRed; g.lineWidth = Math.max(2, R * 0.05); g.beginPath(); g.arc(px, py, R * 0.86, angOf(vuPos(0)), angOf(vuPos(3))); g.stroke();
        g.strokeStyle = T.ink; g.lineWidth = 0.8; g.beginPath(); g.arc(px, py, R * 0.8, a0, angOf(vuPos(0))); g.stroke();
        for (let v = -20; v <= 3; v++) { const q = vuPos(v), a = angOf(q), major = VU_MARKS.includes(v); const r0 = R * 0.8, r1 = R * (major ? 0.9 : 0.85); g.strokeStyle = v > 0 ? p.vuRed : T.ink; g.lineWidth = major ? 1 : 0.5; g.beginPath(); g.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); g.lineTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1); g.stroke(); }
        const fs = Math.max(5, Math.min(8, R * 0.075));
        for (const v of VU_MARKS) { const a = angOf(vuPos(v)); monoText(g, v > 0 ? '+' + v : String(Math.abs(v)), px + Math.cos(a) * R * 0.98, py + Math.sin(a) * R * 0.98 + fs * 0.35, fs, v > 0 ? p.vuRed : T.ink, 600, 'center'); }
        // % scale (inner)
        for (const pc of [0, 20, 40, 60, 80, 100]) { const a = angOf(vuPos(20 * Math.log10(Math.max(1e-3, pc / 100 * Math.pow(10, 0))) )); if (pc) monoText(g, String(pc), px + Math.cos(a) * R * 0.7, py + Math.sin(a) * R * 0.7 + 2, fs * 0.7, T.inkSoft, 500, 'center'); }
        monoText(g, 'VU', px, py - R * 0.42, Math.max(9, R * 0.16), T.ink, 800, 'center');
        monoText(g, i ? 'R' : 'L', ix + 8, iy + 12, 7, T.inkSoft, 700);
        // ballistics: 2nd-order needle (~300 ms rise, slight overshoot)
        const nd = st.nd[i]; const db = 20 * Math.log10(levels[i] + 1e-9); const target = A.running ? vuPos(db + p.vuCal) : 0;
        const wn = 2 * Math.PI * 2.1, zeta = 0.62; for (let k = 0, steps = Math.max(1, Math.ceil(dt / 0.004)); k < steps; k++) { const h2 = dt / steps; const acc = wn * wn * (target - nd.pos) - 2 * zeta * wn * nd.vel; nd.vel += acc * h2; nd.pos += nd.vel * h2; }
        nd.pos = clamp(nd.pos, -0.02, 1.08);
        if (A.running && db + p.vuCal > 0.5) nd.peak = 1; nd.peak = Math.max(0, nd.peak - dt * 2.5);
        // needle with shadow
        const a = angOf(nd.pos), L = R * 0.95;
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px + 2, py + 1); g.lineTo(px + 2 + Math.cos(a) * L, py + 1 + Math.sin(a) * L); g.stroke();
        g.strokeStyle = p.needle; g.lineWidth = 1.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); g.stroke();
        g.restore();
        // pivot cover, glass sheen
        g.fillStyle = mixc(T.border || '#c5c6ca', '#000000', 0.45); g.beginPath(); g.ellipse(ix + iw / 2, iy + ih, iw * 0.16, ih * 0.13, 0, Math.PI, 0); g.fill();
        const gl = g.createLinearGradient(ix, iy, ix, iy + ih * 0.5); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; RR(g, ix, iy, iw, ih * 0.45, 4); g.fill();
        // PEAK LED
        const lx = ix + iw - 12, ly = iy + 10; g.fillStyle = nd.peak > 0 ? p.vuRed : mixc(p.vuRed, '#ffffff', 0.7); g.beginPath(); g.arc(lx, ly, 3, 0, 7); g.fill();
        if (nd.peak > 0) { g.save(); g.globalAlpha = nd.peak; g.shadowColor = p.vuRed; g.shadowBlur = 10; g.fill(); g.restore(); }
        monoText(g, 'PEAK', lx - 6, ly + 2, 5, T.inkSoft, 700, 'right');
      }
      g.restore();
    },
  };

  // ---------------------------------------------------------------- 3. PAD GRID 4x4
  const PAD_NAMES = ['KICK', 'KICK 2', 'TOM L', 'TOM H', 'SNARE', 'CLAP', 'RIM', 'SNAP', 'CHORD', 'STAB', 'PLUCK', 'VOX', 'HAT C', 'HAT O', 'RIDE', 'CRASH'];
  SECTIONS.padGrid = {
    label: '드럼 패드 4×4 (타격마다 눌림)', group: '데이터',
    defaults: { title: 'FIG. PADS / GROUP A', accent: '#ff6a2a', padNames: true, padSteps: true, ripple: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = tick(st);
      panelFrame(g, { ...s, props: { ...p, title: '' } }); g.save(); clipTo(g, s, 1); titled(g, s, p.title, `${Math.round(A.bpm || 0)} BPM`);
      st.v = st.v || new Array(16).fill(0); st.rip = st.rip || [];
      // hits → pads (LOW: bottom row, MID: middle rows, HIGH: top row), strength → brightness
      if (A.running) for (const ht of A.newHits || []) {
        const pool = { LOW: [12, 13, 14, 15], MID: [4, 5, 6, 7, 8, 9, 10, 11], HIGH: [0, 1, 2, 3] }[ht.band] || [5];
        st.rr = (st.rr || 0) + 1; const k = pool[(st.rr * 7 + Math.floor((ht.strength || 1) * 3)) % pool.length]; st.v[k] = Math.max(st.v[k], clamp(0.55 + (ht.strength || 1) * 0.25, 0, 1));
      }
      if (p.ripple && A.running && A.bigHit) st.rip.push({ t: A.t });
      // step LEDs
      const top = y + 26 + (p.padSteps ? 12 : 0), gap = Math.max(4, Math.min(w, h) * 0.025);
      if (p.padSteps) { const step = Math.floor(((A.barFrac || 0) * 16)) % 16; for (let i = 0; i < 16; i++) { const lw = (w - 24 - 15 * 3) / 16, lx = x + 12 + i * (lw + 3); g.fillStyle = A.running && i === step ? p.accent : (i % 4 === 0 ? (T.inkFaint || '#b9b9c2') : mixc(T.panelAlt || '#e6e7f0', '#000000', 0.06)); RR(g, lx, y + 26, lw, 4, 1.5); g.fill(); } }
      const size = Math.min((w - 24 - gap * 3) / 4, (y + h - 12 - top - gap * 3) / 4), gx = x + (w - (size * 4 + gap * 3)) / 2, gy = top;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const k = r * 4 + c, px = gx + c * (size + gap), py = gy + r * (size + gap);
        // ripple from centre on big hits
        let rip = 0; for (const q of st.rip) { const d = Math.hypot(c - 1.5, r - 1.5) / 2.2, u = (A.t - q.t) * 5 - d; if (u > 0 && u < 1) rip = Math.max(rip, Math.sin(u * Math.PI) * 0.55); }
        const v = Math.max(st.v[k], rip); const sink = v > 0.2 ? 1.5 : 0;
        // pad body: lip + face
        RR(g, px, py + 2, size, size, size * 0.12); g.fillStyle = mixc(T.border || '#c5c6ca', '#000000', 0.15); g.fill();
        RR(g, px, py + sink, size, size, size * 0.12);
        const fg = g.createLinearGradient(0, py, 0, py + size);
        if (v > 0.05) { fg.addColorStop(0, mixc(p.accent, '#ffffff', 0.35 * (1 - v) + 0.15)); fg.addColorStop(1, mixc(p.accent, T.panel || '#e7e5e7', 1 - v)); }
        else { fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, mixc(T.panel || '#e7e5e7', '#ffffff', 0.25)); }
        g.fillStyle = fg; g.fill();
        if (v > 0.3) { g.save(); g.globalAlpha = v * 0.8; g.shadowColor = p.accent; g.shadowBlur = 14; g.fill(); g.restore(); }
        g.strokeStyle = v > 0.05 ? mixc(p.accent, '#000000', 0.25) : T.border; g.lineWidth = 0.8; g.stroke();
        const lab = v > 0.45 ? '#ffffff' : T.ink;
        monoText(g, String(k + 1).padStart(2, '0'), px + 6, py + sink + 11, Math.max(6, size * 0.11), lab, 700);
        if (p.padNames && size > 40) monoText(g, PAD_NAMES[k], px + 6, py + sink + size - 7, Math.max(5, size * 0.08), v > 0.45 ? 'rgba(255,255,255,.85)' : T.inkSoft, 600);
        // velocity bar
        if (v > 0.05) { g.fillStyle = v > 0.45 ? 'rgba(255,255,255,.8)' : p.accent; g.fillRect(px + size - 8, py + sink + size - 6 - (size - 18) * v, 2.5, (size - 18) * v); }
        st.v[k] *= Math.exp(-dt / 0.16);
      }
      st.rip = st.rip.filter(q => A.t - q.t < 1.2 && A.t >= q.t);
      g.restore();
    },
  };

  // ---------------------------------------------------------------- 4. TURNTABLE
  SECTIONS.turntable = {
    label: '턴테이블 (LP 홈이 파형으로 떨림)', group: '생성',
    defaults: { title: 'FIG. DECK / 33⅓', devLabel: 'SIDE A', labelColor: '#d23a3a', rpm: '33⅓', songLen: 180, grooves: 34, ttStrobe: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = tick(st);
      panelFrame(g, { ...s, props: { ...p, title: '' } }); g.save(); clipTo(g, s, 1); titled(g, s, p.title, `${Math.round(A.bpm || 0)} BPM`);
      const rps = (p.rpm === '45' ? 45 : 100 / 3) / 60; st.ang = (st.ang || 0) + (A.running ? rps : 0) * dt * Math.PI * 2;
      const R = Math.min(w * 0.4, (h - 40) * 0.46), cx = x + Math.min(w * 0.44, 18 + R * 1.08), cy = y + 26 + (h - 34) / 2;
      // plinth details: platter rim + strobe dots
      g.fillStyle = mixc(T.panelAlt || '#e6e7f0', '#000000', 0.06); g.beginPath(); g.arc(cx, cy, R * 1.07, 0, 7); g.fill();
      g.strokeStyle = T.border; g.lineWidth = 0.8; g.stroke();
      if (p.ttStrobe) { const nd = 72; g.fillStyle = T.ink; for (let i = 0; i < nd; i++) { const a = st.ang + i / nd * Math.PI * 2; g.globalAlpha = i % 2 ? 0.55 : 0.25; g.fillRect(cx + Math.cos(a) * R * 1.035 - 0.7, cy + Math.sin(a) * R * 1.035 - 0.7, 1.4, 1.4); } g.globalAlpha = 1; }
      // record
      g.fillStyle = '#121214'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      const wv = A.wave, N = wv ? wv.length : 0, amp = A.running ? R * 0.012 : 0, rings = Math.max(8, Math.round(p.grooves)), r0 = R * 0.36, r1 = R * 0.96;
      const prog = progressOf(p.songLen || 180);
      for (let k = 0; k < rings; k++) {
        const rr = r0 + (r1 - r0) * k / (rings - 1); const played = (rr - r0) / (r1 - r0) > 1 - prog;
        g.strokeStyle = played ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.16)'; g.lineWidth = 0.5; g.beginPath();
        for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2 + st.ang; const sm = N ? wv[Math.floor((i % 96) / 96 * N * 0.5 + k * 37) % N] : 0; const r = rr + sm * amp * (1 + 2 * (1 - k / rings)); const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
      }
      // light sheen (fixed to the room, not the disc)
      if (g.createConicGradient) { const cg = g.createConicGradient(-0.6, cx, cy); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.06, 'rgba(255,255,255,.16)'); cg.addColorStop(0.12, 'rgba(255,255,255,0)'); cg.addColorStop(0.5, 'rgba(255,255,255,0)'); cg.addColorStop(0.56, 'rgba(255,255,255,.12)'); cg.addColorStop(0.62, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.arc(cx, cy, R * 0.33, 0, 7, true); g.fill(); }
      // label (rotates)
      g.save(); g.translate(cx, cy); g.rotate(st.ang);
      g.fillStyle = p.labelColor; g.beginPath(); g.arc(0, 0, R * 0.32, 0, 7); g.fill();
      const pulse = clamp((A.bands ? A.bands.low : 0) * 5, 0, 1); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.6; g.beginPath(); g.arc(0, 0, R * (0.26 + pulse * 0.03), 0, 7); g.stroke();
      monoText(g, p.devLabel, 0, -R * 0.12, Math.max(6, R * 0.07), '#ffffff', 800, 'center');
      monoText(g, `${p.rpm} RPM · STEREO`, 0, R * 0.17, Math.max(4.5, R * 0.042), 'rgba(255,255,255,.8)', 600, 'center');
      g.restore();
      g.fillStyle = '#d9d9de'; g.beginPath(); g.arc(cx, cy, R * 0.025 + 1, 0, 7); g.fill();
      // tonearm: pivot top-right, sweeps inward with progress
      const ax = Math.min(x + w - 22, cx + R * 1.28), ay = cy - R * 0.85;
      const stylus = (rr, a) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
      const rNow = r1 - (r1 - r0) * prog; const [tx, ty] = stylus(rNow, -0.35 + 0.1 * prog);
      const bob = A.running ? (wv ? wv[0] : 0) * 0.6 : 0;
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax + 3, ay + 3); g.lineTo(tx + 3, ty + 3 + bob); g.stroke();
      g.strokeStyle = mixc(T.border || '#c5c6ca', '#000000', 0.35); g.lineWidth = 2.2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(tx, ty + bob); g.stroke();
      g.save(); g.translate(tx, ty + bob); g.rotate(Math.atan2(ty - ay, tx - ax)); g.fillStyle = T.ink; g.fillRect(-2, -4, 12, 8); g.restore();
      g.fillStyle = T.panel; g.strokeStyle = T.border; g.beginPath(); g.arc(ax, ay, 7, 0, 7); g.fill(); g.stroke(); g.fillStyle = T.ink; g.beginPath(); g.arc(ax, ay, 2.5, 0, 7); g.fill();
      // controls: start/stop, 33/45, pitch fader
      const bx = x + 12, by = y + h - 22;
      RR(g, bx, by, 34, 12, 3); g.fillStyle = A.running ? (T.blue || '#3f57c8') : T.panelAlt; g.fill(); g.strokeStyle = T.border; g.stroke(); monoText(g, A.running ? 'STOP' : 'START', bx + 17, by + 8.5, 5.5, A.running ? '#ffffff' : T.ink, 700, 'center');
      ['33', '45'].forEach((t, i) => { const on = (p.rpm === '45') === (i === 1); RR(g, bx + 40 + i * 22, by, 18, 12, 3); g.fillStyle = on ? T.ink : T.panelAlt; g.fill(); g.stroke(); monoText(g, t, bx + 49 + i * 22, by + 8.5, 5.5, on ? '#ffffff' : T.ink, 700, 'center'); });
      const fx = x + w - 16, fy0 = y + 34, fy1 = y + h - 30; g.strokeStyle = T.border; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy0); g.lineTo(fx, fy1); g.stroke();
      const pitch = clamp((A.bands ? A.bands.mid : 0) * 4, 0, 1); const fyy = fy0 + (fy1 - fy0) * (0.5 - (pitch - 0.3) * 0.25);
      RR(g, fx - 6, fyy - 3, 12, 6, 1.5); g.fillStyle = T.ink; g.fill(); monoText(g, 'PITCH', fx, fy1 + 9, 5, T.inkSoft, 600, 'center');
      g.restore();
    },
  };

  // ---------------------------------------------------------------- 5. CASSETTE
  SECTIONS.cassette = {
    label: '카세트 테이프 (릴이 돌고 테이프가 넘어감)', group: '생성',
    defaults: { title: 'FIG. TAPE / C-60', shell: '#2a2b31', labelBg: '#f3ecdc', accent: '#ff6a2a', devLabel: 'MIXTAPE — SIDE A', songLen: 180, tapeWindow: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const dt = tick(st);
      panelFrame(g, { ...s, props: { ...p, title: '' } }); g.save(); clipTo(g, s, 1);
      const prog = progressOf(p.songLen || 180);
      titled(g, s, p.title, `${String(Math.floor((A.t || 0) / 60)).padStart(2, '0')}:${String(Math.floor((A.t || 0) % 60)).padStart(2, '0')}`);
      // cassette shell (aspect ~1.58)
      let cw = w - 24, chh = cw / 1.58; if (chh > h - 40) { chh = h - 40; cw = chh * 1.58; }
      const cx0 = x + (w - cw) / 2, cy0 = y + 26 + (h - 34 - chh) / 2, u = cw / 100;
      g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 3; RR(g, cx0, cy0, cw, chh, 4 * u); g.fillStyle = p.shell; g.fill(); g.restore();
      // screws
      for (const [sx, sy] of [[3.5, 3.5], [96.5, 3.5], [3.5, chh / u - 3.5], [96.5, chh / u - 3.5], [50, chh / u - 4]]) { g.fillStyle = '#9a9ba3'; g.beginPath(); g.arc(cx0 + sx * u, cy0 + sy * u, 1.4 * u, 0, 7); g.fill(); g.strokeStyle = '#55565c'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx0 + (sx - 0.9) * u, cy0 + sy * u); g.lineTo(cx0 + (sx + 0.9) * u, cy0 + sy * u); g.stroke(); }
      // label
      const lx = cx0 + 7 * u, ly = cy0 + 6 * u, lw = 86 * u, lh = chh - 22 * u;
      RR(g, lx, ly, lw, lh, 2.5 * u); g.fillStyle = p.labelBg; g.fill();
      g.fillStyle = p.accent; g.fillRect(lx, ly + lh * 0.16, lw, 1.8 * u); g.fillStyle = mixc(p.accent, p.labelBg, 0.5); g.fillRect(lx, ly + lh * 0.16 + 2.4 * u, lw, 0.8 * u);
      monoText(g, p.devLabel, lx + 3 * u, ly + lh * 0.12, Math.max(6, 3.4 * u), T.ink, 800);
      monoText(g, 'A', lx + lw - 4 * u, ly + lh * 0.12, Math.max(7, 4.2 * u), p.accent, 800, 'right');
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 0.5; for (let i = 0; i < 3; i++) { const yy = ly + lh * (0.88 + i * 0.05); if (yy < ly + lh - 2) { g.beginPath(); g.moveTo(lx + 3 * u, yy); g.lineTo(lx + lw - 3 * u, yy); g.stroke(); } }
      // window with reels
      const wx = lx + 16 * u, wy = ly + lh * 0.3, ww = lw - 32 * u, wh = lh * 0.5;
      RR(g, wx, wy, ww, wh, wh / 2); g.fillStyle = '#1a1b20'; g.fill();
      const rcy = wy + wh / 2, rL = wx + wh / 2 + 2 * u, rR = wx + ww - wh / 2 - 2 * u, hubR = wh * 0.2, maxR = Math.min(wh * 0.95, (rR - rL) * 0.62);
      const area = (maxR * maxR - hubR * hubR); const packL = Math.sqrt(hubR * hubR + area * (1 - prog)), packR = Math.sqrt(hubR * hubR + area * prog);
      // constant tape speed → angular speed ∝ 1 / pack radius
      const speed = A.running ? (2.2 * u) * (1 + clamp(((A.rmsDb ?? -60) + 40) / 40, 0, 1) * 0.08) : 0;
      st.aL = (st.aL || 0) + speed * dt / Math.max(packL, 1) * 8; st.aR = (st.aR || 0) + speed * dt / Math.max(packR, 1) * 8;
      g.save(); RR(g, wx, wy, ww, wh, wh / 2); g.clip();
      for (const [rx, pr] of [[rL, packL], [rR, packR]]) { const tg = g.createRadialGradient(rx, rcy, hubR, rx, rcy, pr); tg.addColorStop(0, '#3a2a20'); tg.addColorStop(1, '#5a4030'); g.fillStyle = tg; g.beginPath(); g.arc(rx, rcy, pr, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 0.4; for (let r = hubR + 2; r < pr; r += 2.2) { g.beginPath(); g.arc(rx, rcy, r, 0, 7); g.stroke(); } }
      // tape path between packs (bottom)
      g.strokeStyle = '#4a3528'; g.lineWidth = 1; g.beginPath(); g.moveTo(rL, rcy + packL); g.lineTo(rR, rcy + packR); g.stroke();
      // glass sheen
      const gs = g.createLinearGradient(wx, wy, wx, wy + wh); gs.addColorStop(0, 'rgba(255,255,255,.12)'); gs.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gs; g.fillRect(wx, wy, ww, wh);
      g.restore();
      for (const [rx, a] of [[rL, st.aL], [rR, st.aR]]) { // hubs with 6 teeth
        g.fillStyle = '#f2f2f4'; g.beginPath(); g.arc(rx, rcy, hubR, 0, 7); g.fill();
        g.fillStyle = '#1a1b20'; g.beginPath(); g.arc(rx, rcy, hubR * 0.55, 0, 7); g.fill();
        g.fillStyle = '#f2f2f4'; for (let k = 0; k < 6; k++) { const aa = a + k * Math.PI / 3; g.save(); g.translate(rx + Math.cos(aa) * hubR * 0.55, rcy + Math.sin(aa) * hubR * 0.55); g.rotate(aa); g.fillRect(-hubR * 0.18, -hubR * 0.09, hubR * 0.26, hubR * 0.18); g.restore(); }
      }
      // counter + mini level in the label
      const cnt = String(Math.floor(prog * 999)).padStart(3, '0');
      RR(g, lx + 3 * u, ly + lh * 0.83 - 4.2 * u, 13 * u, 5 * u, 1 * u); g.fillStyle = '#1a1b20'; g.fill(); monoText(g, cnt, lx + 9.5 * u, ly + lh * 0.83 - 0.6 * u, Math.max(5, 3.2 * u), '#f5f5f5', 700, 'center');
      const lev = clamp(((A.rmsDb ?? -60) + 50) / 45, 0, 1); for (let i = 0; i < 10; i++) { g.fillStyle = i / 10 < lev ? (i > 7 ? '#d23a3a' : p.accent) : 'rgba(0,0,0,.1)'; g.fillRect(lx + lw - 3 * u - (10 - i) * 2.4 * u, ly + lh * 0.83 - 3.4 * u, 1.8 * u, 3.4 * u); }
      // bottom trapezoid (head opening)
      const tb = cy0 + chh, tw0 = 64 * u, tw1 = 74 * u, th = 12 * u;
      g.fillStyle = mixc(p.shell, '#ffffff', 0.08); g.beginPath(); g.moveTo(cx0 + (cw - tw0) / 2, tb - th); g.lineTo(cx0 + (cw + tw0) / 2, tb - th); g.lineTo(cx0 + (cw + tw1) / 2, tb); g.lineTo(cx0 + (cw - tw1) / 2, tb); g.closePath(); g.fill();
      for (const hx of [-24, -10, 10, 24]) { g.fillStyle = '#121216'; g.beginPath(); g.arc(cx0 + cw / 2 + hx * u, tb - th * 0.5, 1.8 * u, 0, 7); g.fill(); }
      g.fillStyle = '#8a6a50'; g.fillRect(cx0 + cw / 2 - 30 * u, tb - 1.4 * u, 60 * u, 1.2 * u);
      g.restore();
    },
  };

  Object.assign(PROP_UI, {
    trace: 'color', screen: 'color', scMode: ['파형', 'XY'], persist: [0.3, 0.97, 0.01], scGain: [0.3, 6, 0.1], scGrid: 'bool',
    vuFace: 'color', needle: 'color', vuRed: 'color', vuCal: [6, 30, 1], backlight: 'bool',
    padNames: 'bool', padSteps: 'bool', ripple: 'bool',
    labelColor: 'color', rpm: ['33⅓', '45'], songLen: [30, 600, 10], grooves: [8, 60, 1], ttStrobe: 'bool',
    shell: 'color', labelBg: 'color', tapeWindow: 'bool',
  });
  Object.assign(PROP_LABEL, {
    trace: '파형 색', screen: '화면 색', scMode: '보기 방식', persist: '잔상 길이', scGain: '파형 크기', scGrid: '눈금',
    vuFace: '다이얼 색', needle: '바늘 색', vuRed: '빨간 구간 색', vuCal: '0 VU 기준 (클수록 바늘이 더 올라감)', backlight: '뒤 조명',
    padNames: '패드 이름', padSteps: '위 스텝 LED', ripple: '큰 타격 때 물결',
    labelColor: '라벨 색', rpm: '회전 속도', songLen: '곡 길이(초, 파일이 아닐 때 진행도용)', grooves: '홈 개수', ttStrobe: '가장자리 점',
    shell: '케이스 색', labelBg: '라벨 바탕', tapeWindow: '창',
  });
})();
