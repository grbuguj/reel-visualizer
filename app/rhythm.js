// ===== Rhythm-game highway v2: calm light lanes + one accent colour, a real-looking key row that presses on hits =====
(() => {
  const RGB = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const p = RGB(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };
  const mixc = (a, b, k) => { const p = RGB(a), q = RGB(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0')).join(''); };
  const OLD_PINK = { '#fda4c6': 1, '#d73d53': 1 }; // v1 defaults → follow the new tone instead
  const pad = (n, k) => String(Math.max(0, Math.floor(n))).padStart(k, '0');
  const LANES = 7;

  SECTIONS.highway = {
    label: '리듬게임 하이웨이 (7레인·건반·콤보·판정)', group: '데이터',
    defaults: { accent: '#3f57c8', hl: '#ff3b6b', travel: 1.0, laneStyle: '밝게', keys: true, keyLabels: 'S D F ␣ J K L', beams: true, sparks: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      const now = performance.now() / 1000, dt = st._now ? Math.min(0.1, now - st._now) : 0; st._now = now;
      const acc = !p.accent || OLD_PINK[p.accent] ? '#3f57c8' : p.accent, hl = !p.hl || OLD_PINK[p.hl] ? '#ff3b6b' : p.hl;
      const dark = p.laneStyle === '어둡게', travel = Math.max(0.2, +p.travel || 1);
      const ink = dark ? '#eef0ff' : T.ink, inkSoft = dark ? 'rgba(238,240,255,.55)' : T.inkSoft;
      panelFrame(g, { ...s, props: { ...p, title: '' } }, dark ? { fill: '#14161f' } : {}); g.save(); clipTo(g, s, 1);
      st.notes = st.notes || []; st.pops = st.pops || []; st.parts = st.parts || []; st.score = st.score || 0; st.combo = st.combo || 0;
      st.press = st.press || new Array(LANES).fill(0); st.beam = st.beam || new Array(LANES).fill(0); st.glow = st.glow || 0;
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.notes = []; st.score = 0; st.combo = 0; st.pops = []; } st.lastT = A.t;
      // spawn: every onset → a note that lands `travel` s later (LOW → left keys, MID → middle, HIGH → right)
      for (const ht of A.newHits || []) {
        const grp = { LOW: [0, 1], MID: [2, 3, 4], HIGH: [5, 6] }[ht.band] || [3];
        let midi = -1; if (A.activeNotes) for (const m of A.activeNotes.keys()) if (midi < 0 || (ht.band === 'LOW' ? m < midi : m > midi)) midi = m;
        const lane = grp[midi >= 0 ? midi % grp.length : (st.rr = (st.rr || 0) + 1) % grp.length];
        st.notes.push({ t: A.t, lane, s: ht.strength || 1, name: midi >= 0 ? A.midiName(midi) : ht.band, long: ht.band === 'LOW' && (ht.strength || 0) > 1.8 });
      }
      // ---- geometry: perspective highway above a key row ----
      const keysOn = p.keys !== false, keyH = keysOn ? Math.min(46, h * 0.16) : 0;
      const cx = x + w / 2, topY = y + h * 0.12, botY = y + h - 14 - keyH - (keysOn ? 8 : 0);
      const botHW = Math.min(w * 0.42, (botY - topY) * 1.25), topHW = botHW * 0.12;
      const yAt = z => topY + (botY - topY) * z * z, hwAt = yy => topHW + (botHW - topHW) * (yy - topY) / (botY - topY);
      const laneX = (l, yy) => cx + ((l + 0.5) / LANES - 0.5) * 2 * hwAt(yy);
      const edge = (l, yy) => cx + (l / LANES - 0.5) * 2 * hwAt(yy);
      // backdrop glow on big hits
      st.glow *= Math.exp(-dt / 0.3); if (A.bigHit) st.glow = 1;
      if (st.glow > 0.02) { const gr = g.createRadialGradient(cx, botY, 0, cx, botY, botHW * 1.4); gr.addColorStop(0, rgba(acc, 0.18 * st.glow)); gr.addColorStop(1, rgba(acc, 0)); g.fillStyle = gr; g.fillRect(x, y, w, h); }
      // lanes
      for (let l = 0; l < LANES; l++) {
        g.beginPath(); g.moveTo(edge(l, topY), topY); g.lineTo(edge(l + 1, topY), topY); g.lineTo(edge(l + 1, botY), botY); g.lineTo(edge(l, botY), botY); g.closePath();
        const gr = g.createLinearGradient(0, topY, 0, botY);
        if (dark) { gr.addColorStop(0, 'rgba(30,34,50,0)'); gr.addColorStop(1, l % 2 ? '#1d2131' : '#191c2a'); }
        else { gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, l % 2 ? mixc(T.panelAlt || '#e6e7f0', '#ffffff', 0.35) : '#fbfbfd'); }
        g.fillStyle = gr; g.fill();
        // key beam: light rising up the lane after a press
        if (p.beams !== false && st.beam[l] > 0.02) {
          const bg = g.createLinearGradient(0, botY, 0, topY + (botY - topY) * 0.25); bg.addColorStop(0, rgba(acc, 0.55 * st.beam[l])); bg.addColorStop(1, rgba(acc, 0)); g.fillStyle = bg; g.fill();
        }
        st.beam[l] *= Math.exp(-dt / 0.18);
      }
      // separators + rails
      g.lineWidth = 0.6; g.strokeStyle = dark ? 'rgba(255,255,255,.08)' : rgba(T.border || '#c5c6ca', 0.9);
      for (let l = 1; l < LANES; l++) { g.beginPath(); g.moveTo(edge(l, topY), topY); g.lineTo(edge(l, botY), botY); g.stroke(); }
      g.lineWidth = 1.4; g.strokeStyle = rgba(acc, 0.65); g.beginPath(); g.moveTo(edge(0, topY), topY); g.lineTo(edge(0, botY), botY); g.moveTo(edge(LANES, topY), topY); g.lineTo(edge(LANES, botY), botY); g.stroke();
      // beat lines scrolling in
      if (A.running && A.bpm) { const per = 60 / A.bpm, bi = Math.floor((A.t - A.beatPhase0) / per); for (let k = 0; k < 10; k++) { const tb = A.beatPhase0 + (bi + k + 1) * per; const z = 1 - (tb - A.t) / travel; if (z < 0 || z > 1) continue; const yy = yAt(z), isBar = ((bi + k + 1) % 4 + 4) % 4 === 0; g.strokeStyle = isBar ? rgba(acc, 0.35) : (dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)'); g.lineWidth = isBar ? 1 : 0.6; g.beginPath(); g.moveTo(edge(0, yy), yy); g.lineTo(edge(LANES, yy), yy); g.stroke(); } }
      // notes
      const keep = [];
      for (const n of st.notes) {
        const z = (A.t - n.t) / travel;
        if (z >= 1) { // lands → judgement, key press, beam, burst
          const judge = n.s > 1.6 ? 'PERFECT' : 'GREAT'; st.combo++; st.score += Math.round((judge === 'PERFECT' ? 1000 : 600) * (1 + Math.min(st.combo, 100) / 100));
          st.press[n.lane] = 1; st.beam[n.lane] = 1; st.pops.push({ lane: n.lane, txt: judge, t: A.t, name: n.name });
          if (p.sparks !== false) for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.15 + Math.random() * 0.7); st.parts.push({ x: laneX(n.lane, botY), y: botY, vx: Math.cos(a) * (40 + Math.random() * 90), vy: Math.sin(a) * (60 + Math.random() * 110), life: 1 }); }
          continue;
        }
        keep.push(n); if (z < 0) continue;
        const yy = yAt(z), lw = 2 * hwAt(yy) / LANES, nw = lw * 0.86, nh = 2 + 7 * z, nx = laneX(n.lane, yy);
        if (n.long) { const z0 = Math.max(0, z - 0.4), y0 = yAt(z0), lw0 = 2 * hwAt(y0) / LANES; g.beginPath(); g.moveTo(laneX(n.lane, y0) - lw0 * 0.3, y0); g.lineTo(nx - nw * 0.36, yy); g.lineTo(nx + nw * 0.36, yy); g.lineTo(laneX(n.lane, y0) + lw0 * 0.3, y0); g.closePath(); g.fillStyle = rgba(acc, 0.22); g.fill(); }
        const big = n.s > 1.6; const col = big ? hl : acc;
        g.save(); g.shadowColor = rgba(col, 0.5); g.shadowBlur = 4 * z;
        roundRect(g, nx - nw / 2, yy - nh / 2, nw, nh, Math.min(2.5, nh / 2)); g.fillStyle = col; g.fill(); g.restore();
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(nx - nw / 2 + 1, yy - nh / 2 + 0.6, nw - 2, Math.max(0.6, nh * 0.22));
      }
      st.notes = keep.slice(-140);
      if (st.combo && A.running && A.hits && A.hits.length && A.t - A.hits[A.hits.length - 1].t > 4) st.combo = 0;
      // judgement line (glows when anything lands)
      const recent = st.pops.length ? Math.max(0, 1 - (A.t - st.pops[st.pops.length - 1].t) / 0.25) : 0;
      g.save(); g.shadowColor = rgba(acc, 0.8); g.shadowBlur = 4 + 10 * recent; g.fillStyle = mixc(acc, '#ffffff', 0.15 + 0.3 * recent); g.fillRect(edge(0, botY), botY - 1.2, 2 * botHW, 2.4); g.restore();
      // hit rings + sparks
      st.pops = st.pops.filter(q => A.t - q.t < 0.55 && A.t >= q.t - 0.1);
      for (const q of st.pops) { const k = (A.t - q.t) / 0.35; if (k < 1) { const lx = laneX(q.lane, botY), lw = 2 * botHW / LANES; g.strokeStyle = rgba(q.txt === 'PERFECT' ? hl : acc, 1 - k); g.lineWidth = 1.5; g.beginPath(); g.ellipse(lx, botY, lw * (0.3 + k * 0.6), lw * (0.12 + k * 0.25), 0, 0, Math.PI * 2); g.stroke(); } }
      st.parts = st.parts.filter(q => (q.life -= dt * 2.2) > 0);
      for (const q of st.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt; g.globalAlpha = q.life; g.fillStyle = acc; g.fillRect(q.x - 0.8, q.y - 0.8, 1.6, 1.6); } g.globalAlpha = 1;
      // ---- key row: physical-looking buttons that sink and light up ----
      if (keysOn) {
        const ky = botY + 8, kw = (2 * botHW) / LANES, labels = String(p.keyLabels || '').split(/\s+/);
        for (let l = 0; l < LANES; l++) {
          const pr = st.press[l]; st.press[l] *= Math.exp(-dt / 0.09);
          const kx = edge(l, botY) + 2, kww = kw - 4, depth = 4, sink = depth * Math.min(1, pr * 1.4);
          // base (side wall)
          roundRect(g, kx, ky + depth, kww, keyH - depth, 4); g.fillStyle = dark ? '#0b0c12' : mixc(T.border || '#c5c6ca', '#000000', 0.12); g.fill();
          // top face
          const fy = ky + sink, fh = keyH - depth; roundRect(g, kx, fy, kww, fh, 4);
          const fg = g.createLinearGradient(0, fy, 0, fy + fh);
          if (pr > 0.05) { fg.addColorStop(0, mixc(acc, '#ffffff', 0.35)); fg.addColorStop(1, acc); }
          else if (dark) { fg.addColorStop(0, '#2a2f44'); fg.addColorStop(1, '#20243a'); }
          else { fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, mixc(T.panel || '#e7e5e7', '#ffffff', 0.3)); }
          g.fillStyle = fg; g.fill();
          if (pr > 0.05) { g.save(); g.globalAlpha = Math.min(1, pr); g.shadowColor = acc; g.shadowBlur = 12; g.fill(); g.restore(); }
          g.strokeStyle = pr > 0.05 ? mixc(acc, '#000000', 0.2) : (dark ? 'rgba(255,255,255,.12)' : (T.border || '#c5c6ca')); g.lineWidth = 0.8; g.stroke();
          // centre LED + label
          g.fillStyle = pr > 0.05 ? '#ffffff' : rgba(acc, 0.35); g.fillRect(kx + kww / 2 - 4, fy + 4, 8, 1.6);
          monoText(g, labels[l] || '', kx + kww / 2, fy + fh / 2 + 4, Math.min(9, kww * 0.28), pr > 0.05 ? '#ffffff' : inkSoft, 700, 'center');
        }
      }
      // judgement text + combo (centre), score / bar (corners)
      const last = st.pops[st.pops.length - 1];
      if (last && A.t - last.t < 0.45) { const k = (A.t - last.t) / 0.45, sc = 1 + 0.25 * Math.max(0, 1 - k * 4); g.globalAlpha = 1 - k * k; monoText(g, last.txt, cx, topY + (botY - topY) * 0.42, 13 * sc, last.txt === 'PERFECT' ? hl : acc, 800, 'center'); g.globalAlpha = 1; }
      if (st.combo > 1) { const pop = last ? 1 + 0.2 * Math.max(0, 1 - (A.t - last.t) / 0.12) : 1; monoText(g, String(st.combo), cx, topY + (botY - topY) * 0.3, 22 * pop, ink, 800, 'center'); monoText(g, 'COMBO', cx, topY + (botY - topY) * 0.3 + 9, 6, inkSoft, 600, 'center'); }
      monoText(g, 'SCORE ' + pad(st.score % 1e7, 7), x + 10, y + 16, 7.5, ink, 700);
      const dur = A.sourceKind === 'file' && A.el && isFinite(A.el.duration) ? A.el.duration : 0;
      g.fillStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)'; g.fillRect(x + 10, y + 21, 80, 1.5); g.fillStyle = acc; g.fillRect(x + 10, y + 21, 80 * (dur ? clamp(A.t / dur, 0, 1) : (((A.bar || 1) - 1) % 16 + (A.barFrac || 0)) / 16), 1.5);
      monoText(g, `${Math.round(A.bpm || 0)} BPM · BAR ${A.bar || 1}.${A.beat || 1}`, x + w - 10, y + 16, 7.5, ink, 700, 'right');
      g.restore();
    },
  };
  Object.assign(PROP_UI, { laneStyle: ['밝게', '어둡게'], keys: 'bool', keyLabels: 'text', beams: 'bool', sparks: 'bool', hl: 'color', accent: 'color', travel: [0.3, 3, 0.05] });
  Object.assign(PROP_LABEL, { laneStyle: '레인 밝기', keys: '아래 건반 보이기', keyLabels: '건반 글자 (띄어쓰기로 7개)', beams: '눌릴 때 레인 빛', sparks: '판정 불꽃', hl: 'PERFECT 색', accent: '강조색 (레인·노트·건반)', travel: '노트 내려오는 시간(초)' });
})();
