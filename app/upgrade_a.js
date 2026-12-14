// ===== Upgrade A: spectrograph, spectrumHalftone, arcs (full redefinitions) =====
// Load after sections.js / sections2.js (needs SECTIONS, PROP_UI, PROP_LABEL, T, helpers) and engine.js (A).
// Specs: analysis/CATALOG.md B-8 / B-9 / B-10, reels DgFWALUTqRa, DgG1B1jRKve, DgLBjOxzKAs, DgR1Q8Tz9Oi, DgAPDotzqnp, DgBydYST3qk, DgMYqLlTohN, Df_AO4nzUB2, DgO0vSUT8N_.
(() => {
  // ---------------------------------------------------------------- shared helpers (file-local)
  const hasSpec = () => !!(A.spec && A.specS && A.specDb && A.binOf);
  const dbAt = (f, smooth = true) => { if (!hasSpec()) return -120; const v = (smooth ? A.specS : A.specDb)[A.binOf(f)]; return isFinite(v) ? v : -120; };
  const hex2 = hx => { let q = String(hx || '#000').replace('#', ''); if (q.length === 3) q = q.split('').map(c => c + c).join(''); const n = parseInt(q.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mixC = (a, b, t) => { const ca = hex2(a), cb = hex2(b); return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`; };
  const rgbaC = (a, al) => { const c = hex2(a); return `rgba(${c[0]},${c[1]},${c[2]},${al})`; };
  const fmtHz = f => f >= 1000 ? (f / 1000).toFixed(1) + 'k' : String(Math.round(f));
  const midiOf = f => Math.round(69 + 12 * Math.log2(Math.max(1, f) / 440));
  const frameDt = () => A.running ? clamp(A.dt || 1 / 60, 0.001, 0.1) : 1 / 60;
  const frameOnly = (g, s, opt) => panelFrame(g, { ...s, props: { ...(s.props || {}), title: '' } }, opt); // panel box without panelFrame's own title text
  const bandOf = f => f < 60 ? 'SUB' : f < 250 ? 'LOW' : f < 500 ? 'LOW MID' : f < 2000 ? 'MID' : f < 6000 ? 'HIGH' : 'AIR';

  // ================================================================ SPECTROGRAPH (film exposure / waterfall)
  const SG_F0 = 30, SG_F1 = 10000, SG_LN = Math.log(SG_F1 / SG_F0);
  const sgU = f => Math.log(f / SG_F0) / SG_LN;
  const SG_AXIS = [[50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k']];
  const SG_BG = {
    '크림 필름': { panel: '#e9e7df', film: '#e4e4d8', film2: '#d8d8cc', stripe: '#8c97b2', ink: '#2a2a33', mark: '#55555c', dust: 10, grain: 30 },                 // DgFW
    '수채 얼룩': { panel: '#eceef0', film: '#eef0f2', film2: '#e4e8ec', stripe: '#7e98ac', ink: '#2a2a33', mark: '#5f6874', hex: true, blob: '#a8c0cc', grain: 60 }, // DgLB
    '라벤더': { panel: '#e6e7f0', film: '#9ca8cc', film2: '#8490b4', stripe: '#3a4676', ink: '#2a2a33', mark: '#3c4470', grain: 140 },                            // Df_A
    '연청': { panel: '#e7e9ee', film: '#ccd8e4', film2: '#a8b4cc', stripe: '#52638f', ink: '#2a2a33', mark: '#5a6474', dust: 14, grain: 80 },                       // DgR1
    '연청 비네팅': { panel: '#e6e7f0', film: '#d5d7e4', film2: '#b0bcd4', stripe: '#56689c', ink: '#2a2a33', mark: '#898c91', vignette: true, grain: 400 },          // DgAP
    '밝은 회색': { panel: '#eef0f0', film: '#f0f0f0', film2: '#e4f0f0', stripe: '#6c7c90', ink: '#2a2a33', mark: '#898c91', streak: true, diag: true, grain: 300 }, // DgBy
    '파란 이중테두리': { panel: '#eef0f6', film: '#eef0f6', film2: '#e2e6f0', stripe: '#4a64b8', ink: '#2a2a33', mark: '#3f5fd0', double: '#3f5fd0', diamond: true, grain: 40 }, // DgMY
    '틴트 색': { panel: '#e9e7df', film: '#ecebe3', film2: '#e2e1d8', stripe: '#5d78b8', ink: '#2a2a33', mark: '#55555c', dust: 10, grain: 60 },
  };
  function sgBgLayer(s, st, name, pr, iw, ih) {
    const c = off('sgbg' + s.id, iw, ih); const key = name + '|' + iw + '|' + ih;
    if (st.bgKey === key) return c; st.bgKey = key;
    const cg = c.getContext('2d'); const R = hashRand(s.id * 7919 + 13); cg.clearRect(0, 0, iw, ih);
    let gr; if (pr.vignette) { gr = cg.createRadialGradient(iw / 2, ih / 2, Math.min(iw, ih) * 0.2, iw / 2, ih / 2, Math.hypot(iw, ih) / 2); } else gr = cg.createLinearGradient(0, 0, 0, ih);
    gr.addColorStop(0, pr.film); gr.addColorStop(1, pr.film2); cg.fillStyle = gr; cg.fillRect(0, 0, iw, ih);
    if (pr.streak) { const s2 = cg.createLinearGradient(0, 0, 0, ih * 0.16); s2.addColorStop(0, 'rgba(120,120,128,.28)'); s2.addColorStop(1, 'rgba(120,120,128,0)'); cg.fillStyle = s2; cg.fillRect(0, 0, iw, ih * 0.16); }
    if (pr.hex) { cg.fillStyle = 'rgba(110,130,150,.18)'; const P = 6; for (let r = 0, yy = 3; yy < ih; r++, yy += P * 0.87) for (let xx = (r % 2 ? P / 2 : 0) + 2; xx < iw; xx += P) cg.fillRect(xx, yy, 1.2, 1.2); }
    if (pr.diag) { cg.strokeStyle = 'rgba(140,150,160,.28)'; cg.lineWidth = 0.7; for (const o of [0.66, 0.78]) { cg.beginPath(); cg.moveTo(iw * o, ih); cg.lineTo(iw * o + ih * 0.35, 0); cg.stroke(); } }
    for (let i = 0; i < (pr.grain || 0); i++) { cg.fillStyle = `rgba(60,60,70,${(0.05 + R() * 0.2).toFixed(3)})`; cg.fillRect(R() * iw, R() * ih, 1, 1); }
    for (let i = 0; i < (pr.dust || 0); i++) { cg.fillStyle = 'rgba(40,40,40,.55)'; const d = 1 + R(); cg.fillRect(R() * iw, R() * ih, d, d); }
    return c;
  }
  // exposure streak texture: per frequency column a broken streak pattern along the time axis
  function sgTex(s, st, L, M, dirV, stripe) {
    const tw = dirV ? L : M, th = dirV ? M : L; const c = off('sgtx' + s.id, tw, th); const key = tw + '|' + th + '|' + stripe + '|' + dirV;
    if (st.texKey === key) return c; st.texKey = key;
    const cg = c.getContext('2d'); cg.clearRect(0, 0, tw, th); cg.fillStyle = stripe; const R = hashRand(s.id * 31 + 7);
    for (let k = 0; k < L;) {
      const gw = 1 + Math.floor(R() * 4); let m = 0;
      while (m < M) { const len = 2 + R() * R() * 40; cg.globalAlpha = 0.25 + R() * 0.75; if (dirV) cg.fillRect(k, m, gw, len); else cg.fillRect(m, L - k - gw, len, gw); m += len; }
      k += gw;
    }
    cg.globalAlpha = 1; return c;
  }
  function sgPeaks(n) {
    const G = 160, d = new Float32Array(G); let mx = -200;
    for (let i = 0; i < G; i++) { d[i] = dbAt(40 * Math.pow(9000 / 40, i / (G - 1))); if (d[i] > mx) mx = d[i]; }
    const cand = []; for (let i = 2; i < G - 2; i++) { const v = d[i]; if (v >= d[i - 1] && v >= d[i + 1] && v >= d[i - 2] && v >= d[i + 2] && v > -82 && v > mx - 30) cand.push([v, i]); }
    cand.sort((a, b) => b[0] - a[0]); const out = []; const S_ = A.specS;
    for (const [v, i] of cand) {
      if (out.length >= n) break; if (out.some(o => Math.abs(o.i - i) < 12)) continue;
      let f = 40 * Math.pow(9000 / 40, i / (G - 1)); let b = A.binOf(f); const b0 = b;
      for (let j = b0 - 3; j <= b0 + 3; j++) if (j > 0 && j < S_.length - 1 && S_[j] > S_[b]) b = j;
      if (b > 0 && b < S_.length - 1) { const a1 = S_[b - 1], b1 = S_[b], c1 = S_[b + 1]; const den = a1 - 2 * b1 + c1; const o = den ? 0.5 * (a1 - c1) / den : 0; f = A.freqOf(b + clamp(isFinite(o) ? o : 0, -0.5, 0.5)); }
      if (f > 20 && !out.some(o => midiOf(o.f) === midiOf(f))) out.push({ i, f, v });
    }
    return out.sort((a, b) => a.f - b.f);
  }
  function sgMark(g, cx, cy, kind, col, diamond) {
    g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath();
    if (diamond) { const r = 4; g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.moveTo(cx - 6, cy); g.lineTo(cx + 6, cy); g.moveTo(cx, cy - 6); g.lineTo(cx, cy + 6); }
    else if (kind === '⌖') { g.arc(cx, cy, 3, 0, Math.PI * 2); g.moveTo(cx - 7, cy); g.lineTo(cx + 7, cy); g.moveTo(cx, cy - 7); g.lineTo(cx, cy + 7); }
    else { g.arc(cx, cy, 3.6, 0, Math.PI * 2); g.moveTo(cx - 3.6, cy); g.lineTo(cx + 3.6, cy); g.moveTo(cx, cy - 3.6); g.lineTo(cx, cy + 3.6); }
    g.stroke();
  }

  SECTIONS.spectrograph = {
    label: 'SPECTROGRAPH (필름 노광 스펙트로그램)', group: '스펙트럼',
    defaults: { tint: '#5d78b8', sgMode: '장노출', sgDir: '세로', sgBg: '크림 필름', sgPeaks: 3, sgMark: '⊕', sgSpeed: 40, sgFooter: 'SPECTROGRAPH  EXP 1/30 S', sgTime: '0.01초', sgHead: '', sgHeadSub: '', sgTri: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      const bgName = SG_BG[p.sgBg] ? p.sgBg : '크림 필름';
      const pr = bgName === '틴트 색' ? { ...SG_BG[bgName], stripe: p.tint || '#5d78b8' } : SG_BG[bgName];
      frameOnly(g, s, { fill: pr.panel, brackets: false });
      const dirV = p.sgDir !== '가로', wide = w > h * 1.05, hy = p.sgHead ? 24 : 0;
      let ix, iy, iw, ih;
      if (dirV) { ix = x + 6; iy = y + 22 + hy; iw = w - 12; ih = h - 50 - hy; } else { ix = x + 26; iy = y + 14 + hy; iw = w - 32; ih = h - 40 - hy; }
      ix = Math.round(ix); iy = Math.round(iy); iw = Math.round(iw); ih = Math.round(ih);
      g.save(); clipTo(g, s, 1);
      if (p.sgHead) { g.font = `700 10px ${T.sans}`; g.fillStyle = T.ink; g.textBaseline = 'alphabetic'; g.fillText(p.sgHead, x + 10, y + 15); if (p.sgHeadSub) monoText(g, p.sgHeadSub, x + 10, y + 24, 6, T.inkSoft); }
      if (iw < 8 || ih < 8) { g.restore(); return; }
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) st.clear = true; st.lastT = A.t;
      const L = dirV ? iw : ih, M = dirV ? ih : iw, step = Math.max(1, Math.ceil(L / 160));
      if (!st.acc || st.acc.length !== L) { st.acc = new Float32Array(L); st.e = new Float32Array(L); st.clear = true; }
      if (st.dims !== iw + 'x' + ih) { st.dims = iw + 'x' + ih; st.clear = true; }
      const live = A.running && hasSpec(); const dt = frameDt(); const e = st.e;
      // adaptive level: tracks the loudest recent column so loud masters don't saturate and quiet ones still expose
      let fmx = -200; for (let k = 0; k < L; k += step) { const f = SG_F0 * Math.pow(SG_F1 / SG_F0, (k + step / 2) / L); e[k] = live ? dbAt(f) : -120; if (e[k] > fmx) fmx = e[k]; }
      st.ref = Math.max((st.ref ?? fmx) - 6 * dt, fmx, -60);
      for (let k = 0; k < L; k += step) e[k] = live ? clamp((e[k] - (st.ref - 54)) / 54, 0, 1) * clamp((e[k] + 100) / 30, 0, 1) : 0;
      const lowW = k => 1 - 0.35 * k / L;
      g.drawImage(sgBgLayer(s, st, bgName, pr, iw, ih), ix, iy);
      // waterfall scroll amount (fractional accumulator)
      let dy = 0; if (live && p.sgMode === '워터폴') { st.wAcc = (st.wAcc || 0) + (p.sgSpeed ?? p.speed ?? 40) * dt; dy = Math.min(M, Math.floor(st.wAcc)); st.wAcc -= dy; }
      // ---- watercolour blobs (수채 얼룩 preset)
      if (pr.blob) {
        const bl = off('sgbl' + s.id, iw, ih); const bg = bl.getContext('2d'); if (st.clear) bg.clearRect(0, 0, iw, ih);
        if (live) {
          if (dy > 0) { bg.globalCompositeOperation = 'copy'; if (dirV) bg.drawImage(bl, 0, dy); else bg.drawImage(bl, -dy, 0); bg.globalCompositeOperation = 'source-over'; }
          bg.globalCompositeOperation = 'destination-out'; bg.fillStyle = `rgba(0,0,0,${(0.004 * dt * 60).toFixed(4)})`; bg.fillRect(0, 0, iw, ih); bg.globalCompositeOperation = 'source-over';
          let n = 0; for (const ht of A.newHits) {
            if (n >= 2 || !(ht.band === 'LOW' || ht.strength > 1.3)) continue; n++;
            const pk = (st.peaks && st.peaks.length) ? st.peaks[Math.floor(rnd(st.peaks.length))].f : 60 * Math.pow(60, rnd());
            const kp = clamp(sgU(pk), 0, 1) * L; const tp = p.sgMode === '워터폴' ? rnd(0, 20) : rnd(M);
            const bx = dirV ? kp : (iw - tp), by = dirV ? tp : (ih - kp); const r = rnd(10, 30);
            const gr = bg.createRadialGradient(bx, by, 0, bx, by, r); gr.addColorStop(0, rgbaC(pr.blob, 0.45)); gr.addColorStop(0.7, rgbaC(pr.blob, 0.25)); gr.addColorStop(1, rgbaC(pr.blob, 0));
            bg.fillStyle = gr; bg.beginPath(); bg.arc(bx, by, r, 0, Math.PI * 2); bg.fill();
          }
        }
        g.drawImage(bl, ix, iy);
      }
      // ---- stripes
      if (p.sgMode === '워터폴') {
        const wf = off('sgwf' + s.id, iw, ih); const cg = wf.getContext('2d'); if (st.clear) cg.clearRect(0, 0, iw, ih);
        if (dy > 0) {
          cg.globalCompositeOperation = 'copy'; if (dirV) cg.drawImage(wf, 0, dy); else cg.drawImage(wf, -dy, 0); cg.globalCompositeOperation = 'source-over'; // 'copy' = shift without alpha build-up
          cg.fillStyle = pr.stripe;
          for (let k = 0; k < L; k += step) { const a = Math.pow(e[k], 1.6) * 0.7 * lowW(k) * (0.7 + rnd(0.3)); if (a < 0.01) continue; cg.globalAlpha = a; if (dirV) cg.fillRect(k, 0, step, dy); else cg.fillRect(iw - dy, ih - k - step, dy, step); }
          cg.globalAlpha = 1;
        }
        g.drawImage(wf, ix, iy);
      } else {
        if (st.clear) st.acc.fill(0);
        const a = live ? 1 - Math.pow(0.97, dt * 60) : 0; const acc = st.acc;
        for (let k = 0; k < L; k += step) acc[k] += (e[k] - acc[k]) * a;
        const tex = sgTex(s, st, L, M, dirV, pr.stripe);
        for (let k = 0; k < L; k += step) {
          const al = Math.pow(acc[k], 1.1) * 0.85 * lowW(k); if (al < 0.01) continue; g.globalAlpha = Math.min(1, al); const sw = Math.min(step, L - k);
          if (dirV) g.drawImage(tex, k, 0, sw, M, ix + k, iy, sw, ih); else g.drawImage(tex, 0, L - k - sw, M, sw, ix, iy + ih - k - sw, iw, sw);
        }
        g.globalAlpha = 1;
      }
      st.clear = false;
      if (live) for (let i = 0; i < 2; i++) { g.fillStyle = `rgba(50,50,45,${rnd(0.15, 0.4).toFixed(2)})`; g.fillRect(ix + rnd(iw), iy + rnd(ih), 1.2, 1.2); } // flickering film specks
      // ---- peaks (top 2-3, note + Hz) with dotted guides
      const nP = clamp(Math.round(p.sgPeaks ?? 3), 0, 3);
      if (!live || A.rmsDb < -70 || !nP) st.peaks = []; else if (!st.peaks || A.t - (st.pkT || 0) > 0.1 || A.t < (st.pkT || 0)) { st.peaks = sgPeaks(nP); st.pkT = A.t; }
      g.strokeStyle = rgbaC(pr.ink, 0.5); g.lineWidth = 1; g.setLineDash([1, 2]);
      g.font = `600 6px ${T.mono}`;
      if (dirV) {
        let cursor = x + 5;
        for (const pk of st.peaks) {
          const px_ = ix + clamp(sgU(pk.f), 0, 1) * iw; g.beginPath(); g.moveTo(px_ + 0.5, iy); g.lineTo(px_ + 0.5, iy + ih); g.stroke();
          const txt = `${A.midiName(midiOf(pk.f))} ${fmtHz(pk.f)}`; g.font = `600 6px ${T.mono}`; const tw = g.measureText(txt).width;
          const tx = Math.max(cursor, Math.min(px_ - tw / 2, x + w - 5 - tw)); monoText(g, txt, tx, iy - 6, 6, pr.ink, 600); cursor = tx + tw + 5;
        }
      } else {
        let lastY = -1e9;
        for (const pk of [...st.peaks].reverse()) {
          const py = iy + ih - clamp(sgU(pk.f), 0, 1) * ih; g.beginPath(); g.moveTo(ix, py + 0.5); g.lineTo(ix + iw, py + 0.5); g.stroke();
          const ty = Math.max(py - 2, lastY + 8, iy + 7); monoText(g, `${A.midiName(midiOf(pk.f))} ${fmtHz(pk.f)}`, ix + 4, ty, 6, pr.ink, 600); lastY = ty;
        }
      }
      g.setLineDash([]);
      // ---- frame decorations
      if (pr.double) { g.strokeStyle = pr.double; g.lineWidth = 1; g.strokeRect(ix - 1.5, iy - 1.5, iw + 3, ih + 3); g.strokeRect(ix - 3.5, iy - 3.5, iw + 7, ih + 7); }
      if (p.sgMark !== '없음' || pr.diamond) { const m = 7; [[ix + m, iy + m], [ix + iw - m, iy + m], [ix + m, iy + ih - m], [ix + iw - m, iy + ih - m]].forEach(([cx, cy]) => sgMark(g, cx, cy, p.sgMark, pr.mark, pr.diamond)); }
      // ---- footer + axis
      const tStr = p.sgTime === '정수초' ? A.fmtTime(Math.floor(A.t)) : A.fmtTime(A.t);
      const foot = p.sgFooter ?? 'SPECTROGRAPH  EXP 1/30 S'; const hz = wide ? 'HZ' : 'Hz';
      g.strokeStyle = rgbaC(pr.ink, 0.7); g.lineWidth = 0.6;
      if (dirV) {
        const fy = y + h - 17;
        if (wide) { monoText(g, foot, x + 8, fy, 4.8, pr.ink); monoText(g, tStr, x + w - 8, fy, 4.8, pr.ink, 400, 'right'); } else monoText(g, `${foot}  ${tStr}`, x + 8, fy, 4.8, pr.ink);
        for (const [f, l] of SG_AXIS) { const xx = ix + sgU(f) * iw; g.beginPath(); g.moveTo(xx, iy + ih + 1); g.lineTo(xx, iy + ih + 4); g.stroke(); monoText(g, l, xx, y + h - 7, 4.8, pr.ink, 400, 'center'); if (f === 2000 && p.sgTri) { g.fillStyle = pr.ink; g.beginPath(); g.moveTo(xx, y + h - 4.5); g.lineTo(xx - 2, y + h - 1.5); g.lineTo(xx + 2, y + h - 1.5); g.closePath(); g.fill(); } }
        if (iw - sgU(5000) * iw > 14) monoText(g, hz, ix + iw, y + h - 7, 4.8, pr.ink, 400, 'right');
      } else {
        const fy = y + h - 9;
        if (wide) { monoText(g, foot, x + 8, fy, 4.8, pr.ink); monoText(g, tStr, x + w - 8, fy, 4.8, pr.ink, 400, 'right'); } else monoText(g, `${foot}  ${tStr}`, x + 8, fy, 4.8, pr.ink);
        for (const [f, l] of SG_AXIS) { const yy = iy + ih - sgU(f) * ih; g.beginPath(); g.moveTo(ix - 4, yy); g.lineTo(ix - 1, yy); g.stroke(); monoText(g, l, ix - 5, yy + 2, 4.8, pr.ink, 400, 'right'); }
        monoText(g, hz, ix - 5, iy + 4, 4.8, pr.ink, 400, 'right');
      }
      g.restore();
    }
  };

  // ================================================================ FIG. SPECTRUM / HALFTONE
  const HT_PAL = {
    '청보라': { dark: '#48549c', light: '#a0a8d8', brk: '#5060a0', line: '#505870', mark: '#5060a0' },   // DgFW
    '슬레이트': { dark: '#6c7884', light: '#c0ccd8', brk: '#8a929c', line: '#505862', mark: '#6c7884' }, // DgLB
    '회청': { dark: '#84909c', light: '#c8d8e4', brk: '#9a9aa6', line: '#5a5a66', mark: '#8080d0' },     // DgG1 / DgO0
  };
  const htPal = p => HT_PAL[p.htPreset] || { dark: p.color || '#48549c', light: mixC(p.color || '#48549c', '#f4f4fa', 0.55), brk: mixC(p.color || '#48549c', '#808090', 0.3), line: '#505870', mark: p.color || '#48549c' };
  function htBrackets(g, fr, col) {
    g.strokeStyle = col; g.lineWidth = 1.5; const L = 10, i = 4; const { x, y, w, h } = fr;
    [[x + i, y + i, 1, 1], [x + w - i, y + i, -1, 1], [x + i, y + h - i, 1, -1], [x + w - i, y + h - i, -1, -1]].forEach(([cx, cy, dx, dy]) => { g.beginPath(); g.moveTo(cx, cy + L * dy); g.lineTo(cx, cy); g.lineTo(cx + L * dx, cy); g.stroke(); });
  }
  const HT_BANDS = [['SUB', 40], ['LOW', 120], ['LOW MID', 350], ['MID', 1000], ['HIGH', 4000], ['AIR', 12000]];

  SECTIONS.spectrumHalftone = {
    label: 'FIG. SPECTRUM / HALFTONE (망점 스펙트럼)', group: '스펙트럼',
    defaults: { title: 'FIG. SPECTRUM / HALFTONE', color: '#48549c', htPreset: '색 속성 사용', htDot: 5.2, htHold: true, htLabelPos: '로그 위치', htHead: '', htHeadSub: '' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const pal = htPal(p);
      frameOnly(g, s, { brackets: false });
      g.save(); clipTo(g, s, 1);
      let fr = { x, y, w, h };
      if (p.htHead) {
        g.font = `700 10px ${T.sans}`; g.fillStyle = T.ink; g.textBaseline = 'alphabetic'; g.fillText(p.htHead, x + 12, y + 17);
        if (p.htHeadSub) monoText(g, p.htHeadSub, x + 12, y + 27, 6.5, T.inkSoft);
        fr = { x: x + 8, y: y + 34, w: w - 16, h: h - 42 }; g.strokeStyle = '#cfd0d6'; g.lineWidth = 0.8; g.strokeRect(fr.x + 0.5, fr.y + 0.5, fr.w - 1, fr.h - 1);
      }
      if (p.brackets !== false) htBrackets(g, fr, pal.brk);
      if (p.title) monoText(g, p.title, fr.x + 12, fr.y + 16, 6.8, T.ink, 600);
      const px = fr.x + 20, pw = fr.w - 40, top = fr.y + (p.title ? 26 : 12), base = fr.y + fr.h - 30, ph = base - top;
      if (pw < 10 || ph < 6) { g.restore(); return; }
      const N = 96, fx = u => 20 * Math.pow(1000, u); const live = A.running && hasSpec(); const dt = frameDt();
      if (!st.sm || st.sm.length !== N + 1) { st.sm = new Float32Array(N + 1).fill(0.438); st.hold = new Float32Array(N + 1).fill(0.438); }
      const sm = st.sm, hold = st.hold; const decay = Math.pow(0.985, dt * 60);
      for (let i = 0; i <= N; i++) {
        if (live) { const v = clamp((dbAt(fx(i / N)) + 100) / 75, 0, 1); sm[i] = sm[i] * 0.55 + v * 0.45; hold[i] = Math.max(hold[i] * decay, sm[i]); }
        else { sm[i] = sm[i] * 0.8 + 0.438 * 0.2; hold[i] = sm[i]; } // flat block before audio
      }
      const interp = (arr, u) => { const fi = clamp(u, 0, 1) * N, i0 = Math.floor(fi), i1 = Math.min(N, i0 + 1); return lerp(arr[i0], arr[i1], fi - i0); };
      // ---- halftone dots (hex grid; bottom big/dark -> top small/light), one path per row
      const dot = (p.htDot ?? (typeof p.dot === 'number' ? p.dot : 5.2)) || 5.2;
      const pitch = dot * 1.25, dyR = pitch * 0.866, rMax = dot * 0.62, rMin = Math.max(0.6, dot * 0.15);
      for (let r = 0; ; r++) {
        const yb = r * dyR; if (yb > ph) break; const yy = base - yb - dyR / 2; const t = yb / ph; const rr = lerp(rMax, rMin, t);
        g.fillStyle = mixC(pal.dark, pal.light, Math.pow(t, 0.8)); g.beginPath(); let any = false;
        for (let c = 0; ; c++) {
          const xx = px + pitch / 2 + c * pitch + (r % 2 ? pitch / 2 : 0); if (xx > px + pw) break;
          const hh = interp(sm, (xx - px) / pw) * ph; if (yb >= hh) continue;
          const rad = rr * clamp((hh - yb) / dyR, 0.3, 1); g.moveTo(xx + rad, yy); g.arc(xx, yy, rad, 0, Math.PI * 2); any = true;
        }
        if (any) g.fill();
      }
      // ---- envelope + dotted peak hold
      g.strokeStyle = pal.line; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i <= N; i++) { const xx = px + i / N * pw, yy = base - sm[i] * ph - 2; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
      if (p.htHold !== false) { g.fillStyle = pal.line; for (let xx = px; xx <= px + pw; xx += 3) g.fillRect(xx - 0.5, base - interp(hold, (xx - px) / pw) * ph - 5.5, 1, 1); }
      // ---- base double line + ruler + band labels
      g.strokeStyle = pal.line; g.lineWidth = 0.8; g.beginPath(); g.moveTo(px, base + 2); g.lineTo(px + pw, base + 2); g.moveTo(px, base + 4.5); g.lineTo(px + pw, base + 4.5); g.stroke();
      g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i <= 40; i++) { const xx = px + i / 40 * pw; g.moveTo(xx, base + 6); g.lineTo(xx, base + (i % 5 ? 8 : 10.5)); } g.stroke();
      HT_BANDS.forEach(([n, f], i) => monoText(g, n, p.htLabelPos === '균등' ? px + (i + 0.5) / 6 * pw : px + Math.log(f / 20) / Math.log(1000) * pw, base + 19, 5.8, T.ink, 400, 'center'));
      // ---- peak annotation: square marker + diagonal leader + "PEAK / BAND" + value, tick on the axis
      let pk = 0; for (let i = 1; i <= N; i++) if (sm[i] > sm[pk] + 1e-6) pk = i;
      const pu = pk / N, pxk = px + pu * pw, pyk = base - sm[pk] * ph - 2; const flip = pxk > px + pw - 70;
      g.strokeStyle = pal.mark; g.fillStyle = pal.mark; g.lineWidth = 0.8; g.fillRect(pxk - 2, pyk - 2, 4, 4);
      const lx = flip ? pxk - 14 : pxk + 14, ly = Math.max(pyk - 14, fr.y + (p.title ? 30 : 16)), ex = flip ? lx - 26 : lx + 26;
      g.strokeStyle = T.ink; g.beginPath(); g.moveTo(pxk + (flip ? -2 : 2), pyk - 2); g.lineTo(lx, ly); g.lineTo(ex, ly); g.stroke();
      const tx = flip ? ex : lx + 2, al = flip ? 'left' : 'left';
      monoText(g, `PEAK / ${bandOf(fx(pu))}`, tx, ly - 3, 6, T.ink, 400, al); monoText(g, sm[pk].toFixed(3), tx, ly + 8, 7, T.ink, 600, al);
      g.strokeStyle = pal.mark; g.lineWidth = 1.2; g.beginPath(); g.moveTo(pxk, base + 5); g.lineTo(pxk, base + 12); g.stroke();
      g.restore();
    }
  };

  // ================================================================ ARCS — "Sample" arc panel
  SECTIONS.arcs = {
    label: '아크 (Sample · 노트 연결 곡선)', group: '데이터',
    defaults: { title: 'Sample', color: '#6070c0', arcBox: '#8090c0', arcAlpha: 0.6, arcMax: 20, arcSource: '자동', arcLabel: 'MIDI 번호', arcProg: true },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; frameOnly(g, s, { fill: '#e6e7f0', brackets: false });
      g.save(); clipTo(g, s, 1);
      const cx = x + w / 2, L = x + w * 0.29, R = x + w * 0.71, base = y + h - 22, avail = Math.max(8, base - (y + 26));
      const mx = m => L + (clamp(m, 36, 84) - 36) / 48 * (R - L);
      st.arcs = st.arcs || []; st.seen = st.seen || new WeakSet();
      if (st.lastT !== undefined && A.t < st.lastT - 0.5) { st.arcs = []; st.seen = new WeakSet(); } st.lastT = A.t;
      const spawn = m => {
        const ax = mx(m), ay = base - rnd(0.25, 1) * avail, cxp = lerp(cx, ax, 0.3), cyp = Math.max(y + 22, ay - 30 * h / 128);
        // quadratic bbox
        let ymin = Math.min(base, ay); const den = base - 2 * cyp + ay; if (den) { const tt = (base - cyp) / den; if (tt > 0 && tt < 1) ymin = Math.min(ymin, (1 - tt) * (1 - tt) * base + 2 * (1 - tt) * tt * cyp + tt * tt * ay); }
        st.arcs.push({ m, ax, ay, cxp, cyp, bx0: Math.min(cx, ax), bx1: Math.max(cx, ax), by0: ymin, by1: Math.max(base, ay), born: A.t });
        st.lastSpawn = A.t; st.lastMidi = m;
      };
      if (A.running) {
        let n = 0; const src = p.arcSource || '자동';
        if (src !== '타격') for (const nt of A.activeNotes.values()) { if (st.seen.has(nt)) continue; st.seen.add(nt); if (n < 3) { spawn(nt.midi); n++; } }
        if (src === '타격' || (src === '자동' && A.t - (st.lastSpawn ?? -9) > 0.8)) for (const ht of A.newHits) {
          if (n >= 2) break; const ms = [...A.activeNotes.keys()];
          const m = ms.length ? ms[Math.floor(rnd(ms.length))] : (A.specCentroid > 0 ? clamp(midiOf(A.specCentroid) - 24, 36, 84) : 48 + Math.floor(rnd(24)));
          spawn(m); n++;
        }
      }
      const maxN = clamp(Math.round(p.arcMax || 20), 1, 200); if (st.arcs.length > maxN) st.arcs.splice(0, st.arcs.length - maxN);
      // ---- title, small value, progress line
      g.font = `700 6.5px ${T.sans}`; g.fillStyle = T.ink; g.textBaseline = 'alphabetic'; g.fillText(p.title || '', x + 8, y + 10);
      monoText(g, st.lastMidi !== undefined ? String(st.lastMidi).padStart(2, '0') : '--', x + 8, y + 16, 4.5, T.inkSoft);
      if (p.arcProg !== false) {
        let prog = 0; if (A.sourceKind === 'file' && A.el && isFinite(A.el.duration) && A.el.duration > 0) prog = A.t / A.el.duration; else prog = ((A.bar || 1) - 1) % 16 / 16 + (A.barFrac || 0) / 16;
        g.fillStyle = 'rgba(136,152,176,.35)'; g.fillRect(x + 3, y + 19, cx - x - 3, 1); g.fillStyle = '#8898b0'; g.fillRect(x + 3, y + 18.5, clamp(prog, 0, 1) * (cx - x - 3), 2);
      }
      // ---- baseline + ticks (MIDI 36..84, numbers every octave)
      g.strokeStyle = '#3a3a48'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(L, base); g.lineTo(R, base); g.stroke();
      g.lineWidth = 0.5; g.beginPath(); for (let m = 36; m <= 84; m++) { const xx = mx(m); g.moveTo(xx, base + 1); g.lineTo(xx, base + (m % 12 ? 2.5 : 4.5)); } g.stroke();
      for (let m = 36; m <= 84; m += 12) monoText(g, String(m), mx(m), base + 10, 4, T.inkSoft, 400, 'center');
      // ---- arcs: convergence point (cx, base) -> node; bounding box; node dot + label
      for (const q of st.arcs) {
        const gr = clamp((A.t - q.born) / 0.18, 0, 1);
        g.strokeStyle = rgbaC(p.arcBox || '#8090c0', 0.9); g.lineWidth = 0.5; g.strokeRect(q.bx0 + 0.25, q.by0 + 0.25, q.bx1 - q.bx0, q.by1 - q.by0);
        const q1x = lerp(cx, q.cxp, gr), q1y = lerp(base, q.cyp, gr), q2x = lerp(q1x, lerp(q.cxp, q.ax, gr), gr), q2y = lerp(q1y, lerp(q.cyp, q.ay, gr), gr);
        g.globalAlpha = clamp(p.arcAlpha ?? 0.6, 0.05, 1); g.strokeStyle = p.color || '#6070c0'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, base); g.quadraticCurveTo(q1x, q1y, q2x, q2y); g.stroke(); g.globalAlpha = 1;
        if (gr >= 1) { g.fillStyle = p.color || '#6070c0'; g.beginPath(); g.arc(q.ax, q.ay, 1.5, 0, Math.PI * 2); g.fill(); monoText(g, p.arcLabel === '음이름' ? A.midiName(q.m) : String(q.m), q.ax - 3, q.ay + 1.5, 5, T.ink, 400, 'right'); }
      }
      g.fillStyle = T.ink; g.beginPath(); g.arc(cx, base, 1.6, 0, Math.PI * 2); g.fill();
      // ---- "n / a % / b %" (low share / high share of band energy)
      const b = A.bands || {}; const tot = (b.sub || 0) + (b.low || 0) + (b.lowmid || 0) + (b.mid || 0) + (b.high || 0) + (b.air || 0);
      const ta = A.running && tot > 1e-6 ? 100 * ((b.sub || 0) + (b.low || 0) + (b.lowmid || 0)) / tot : 0, tb = A.running && tot > 1e-6 ? 100 * ((b.high || 0) + (b.air || 0) + (b.mid || 0) * 0.5) / tot : 0;
      st.pa = lerp(st.pa || 0, ta, 0.08); st.pb = lerp(st.pb || 0, tb, 0.08);
      monoText(g, `${st.arcs.length} / ${Math.round(st.pa)} % / ${Math.round(st.pb)} %`, x + 8, y + h - 6, 5, T.ink);
      g.restore();
    }
  };

  // ---------------------------------------------------------------- property UI + Korean labels
  Object.assign(PROP_UI, {
    sgMode: ['장노출', '워터폴'], sgDir: ['세로', '가로'], sgBg: Object.keys(SG_BG), sgPeaks: [0, 3, 1], sgMark: ['⊕', '⌖', '없음'], sgSpeed: [5, 200, 5],
    sgFooter: 'text', sgTime: ['0.01초', '정수초'], sgHead: 'text', sgHeadSub: 'text', sgTri: 'bool',
    htPreset: ['색 속성 사용', '청보라', '슬레이트', '회청'], htDot: [2, 12, 0.2], htHold: 'bool', htLabelPos: ['로그 위치', '균등'], htHead: 'text', htHeadSub: 'text',
    arcBox: 'color', arcAlpha: [0.1, 1, 0.05], arcMax: [4, 60, 1], arcSource: ['자동', '노트', '타격'], arcLabel: ['MIDI 번호', '음이름'], arcProg: 'bool',
  });
  Object.assign(PROP_LABEL, {
    sgMode: '노광 방식', sgDir: '흐르는 방향', sgBg: '배경 프리셋', sgPeaks: '피크 라벨 수', sgMark: '코너 마크', sgSpeed: '워터폴 속도(px/초)',
    sgFooter: '하단 글자', sgTime: '시간 표기', sgHead: '머리글 1줄', sgHeadSub: '머리글 2줄', sgTri: '2k ▲ 표시',
    htPreset: '색 프리셋', htDot: '망점 크기', htHold: '피크홀드 점선', htLabelPos: '대역 라벨 위치', htHead: '머리글 1줄', htHeadSub: '머리글 2줄',
    arcBox: '바운딩 박스 색', arcAlpha: '곡선 투명도', arcMax: '최대 아크 수', arcSource: '아크 생기는 때', arcLabel: '노드 라벨', arcProg: '진행 막대',
  });
})();
