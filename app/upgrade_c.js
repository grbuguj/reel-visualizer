// ===== Upgrade C — pianoRoll (MIDI import, OTO mode, particles), header (time offset), text (vertical / card), video inset =====
// Loads after all section files. Everything lives in an IIFE so helper names never collide with other upgrade files.
// Globals exported: window.importMidiToSection(section, arrayBuffer), window.parseMidiFile(arrayBuffer), window.setSectionVideo(section, File)
(function () {
  const PR_FILL = '#9cc0dc';
  const rr = (a, b) => a + Math.random() * (b - a);
  const BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

  // "04 호남두" → number in accent colour + bold name
  function numberedTitle(g, txt, x, y, size, numColor, inkColor) {
    const m = /^(\d+)(\s+)(.*)$/.exec(String(txt));
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (m) {
      g.font = `700 ${size}px ${T.mono}`; g.fillStyle = numColor; g.fillText(m[1], x, y);
      const nx = x + g.measureText(m[1] + ' ').width;
      g.font = `700 ${size}px ${T.sans}`; g.fillStyle = inkColor; g.fillText(m[3], nx, y);
    } else { g.font = `700 ${size}px ${T.sans}`; g.fillStyle = inkColor; g.fillText(String(txt), x, y); }
  }
  function rRect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect && w > 2 * r && h > 2 * r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

  // ================================================================ MIDI parser (standard MIDI file, format 0/1)
  function parseMidi(buf) {
    const d = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer); let p = 0;
    const u8 = () => d.getUint8(p++), u16 = () => { const v = d.getUint16(p); p += 2; return v; }, u32 = () => { const v = d.getUint32(p); p += 4; return v; };
    const id = () => String.fromCharCode(u8(), u8(), u8(), u8());
    const vlq = () => { let v = 0, b; do { b = u8(); v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
    if (d.byteLength < 14 || id() !== 'MThd') throw new Error('MIDI 파일이 아니에요 (MThd 없음)');
    const hl = u32(); const fmt = u16(), ntr = u16(), div = u16(); p = 8 + hl;
    const tempos = [], raw = []; let name = '';
    for (let tr = 0; tr < ntr && p + 8 <= d.byteLength; tr++) {
      const cid = id(), len = u32(); const end = Math.min(d.byteLength, p + len);
      if (cid !== 'MTrk') { p = end; tr--; continue; }
      let tick = 0, rs = 0; const open = new Map();
      while (p < end) {
        tick += vlq(); let stt = u8();
        if (stt < 0x80) { stt = rs; p--; } else if (stt < 0xf0) rs = stt;
        if (stt === 0xff) { const type = u8(), l = vlq(); if (type === 0x51 && l === 3) tempos.push([tick, (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2)]); if (type === 0x03 && !name) { let s = ''; for (let i = 0; i < l; i++) s += String.fromCharCode(d.getUint8(p + i)); name = s; } p += l; continue; }
        if (stt === 0xf0 || stt === 0xf7) { p += vlq(); continue; }
        const hi = stt & 0xf0, ch = stt & 0x0f; const a = u8(); const b = (hi === 0xc0 || hi === 0xd0) ? 0 : u8();
        const key = ch * 128 + a;
        if (hi === 0x90 && b > 0) { let q = open.get(key); if (!q) open.set(key, q = []); q.push([tick, b]); }
        else if (hi === 0x80 || (hi === 0x90 && b === 0)) { const q = open.get(key); if (q && q.length) { const [t0, v] = q.shift(); raw.push([a, t0, tick, v / 127, ch]); } }
      }
      for (const [key, q] of open) for (const [t0, v] of q) raw.push([key % 128, t0, Math.max(t0 + 1, tick), v / 127, Math.floor(key / 128)]);
      p = end;
    }
    // tick → seconds
    tempos.sort((a, b) => a[0] - b[0]); if (!tempos.length || tempos[0][0] > 0) tempos.unshift([0, 500000]);
    let toSec;
    if (div & 0x8000) { const fps = 256 - (div >> 8), tpf = div & 0xff; toSec = tk => tk / (fps * tpf); }
    else {
      const seg = []; let acc = 0; for (let i = 0; i < tempos.length; i++) { seg.push([tempos[i][0], acc, tempos[i][1]]); if (i + 1 < tempos.length) acc += (tempos[i + 1][0] - tempos[i][0]) * tempos[i][1] / 1e6 / div; }
      toSec = tk => { let i = seg.length - 1; while (i > 0 && seg[i][0] > tk) i--; const s = seg[i]; return s[1] + (tk - s[0]) * s[2] / 1e6 / div; };
    }
    const hasMelodic = raw.some(n => n[4] !== 9);
    const r3 = v => Math.round(v * 1000) / 1000;
    const notes = raw.filter(n => !hasMelodic || n[4] !== 9).map(n => [n[0], r3(toSec(n[1])), r3(toSec(n[2])), Math.round(n[3] * 100) / 100]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const firstTempo = tempos.find(t => t[0] === 0) || tempos[0];
    return { format: fmt, name, bpm: Math.round(60e6 / firstTempo[1] * 100) / 100, notes };
  }
  window.parseMidiFile = parseMidi;

  // MIDI if loaded, else the notes pre-analysed from the playing audio file (gives future notes too)
  function rollNotes(p, st) {
    const m = midiNotes(p, st); if (m) return m;
    if (A.anF && A.sourceKind === 'capture' && A.futNotes) { st.mBpm = 0; st.mMaxDur = Math.max(1, A.futMaxDur || 1); return A.futNotes; }
    if (p.prFileNotes !== false && A.sourceKind === 'file' && A.fileNotes && A.fileNotes.length) { st.mBpm = 0; st.mMaxDur = A.fileNotesMaxDur || 4; return A.fileNotes; }
    return null;
  }
  // midiData prop → normalized sorted note list [{midi,t0,t1,vel}] (cached per section state by string identity)
  function midiNotes(p, st) {
    const src = p.midiData;
    if (!src || typeof src !== 'string' || src.trim().length < 2) { st.mKey = null; st.mNotes = null; return null; }
    if (st.mKey === src) return st.mNotes;
    st.mKey = src; st.mNotes = null; st.mBpm = 0; st.mMaxDur = 0;
    try {
      const j = JSON.parse(src); const arr = Array.isArray(j) ? j : (j.n || j.notes || []);
      const out = [];
      for (const n of arr) {
        const o = Array.isArray(n) ? { midi: +n[0], t0: +n[1], t1: +n[2], vel: n[3] == null ? 0.8 : +n[3] } : { midi: +n.midi, t0: +n.t0, t1: +n.t1, vel: n.vel == null ? 0.8 : +n.vel };
        if (isFinite(o.midi) && isFinite(o.t0) && isFinite(o.t1)) { if (o.t1 <= o.t0) o.t1 = o.t0 + 0.05; out.push(o); }
      }
      out.sort((a, b) => a.t0 - b.t0);
      let md = 0; for (const n of out) md = Math.max(md, n.t1 - n.t0);
      st.mNotes = out; st.mMaxDur = md; st.mBpm = (!Array.isArray(j) && +j.bpm) || 0;
    } catch (e) { st.mNotes = []; }
    return st.mNotes;
  }

  window.importMidiToSection = function (section, arrayBuffer) {
    const r = parseMidi(arrayBuffer);
    if (!r.notes.length) throw new Error('음표가 없어요');
    const p = section.props;
    p.midiData = JSON.stringify({ v: 1, bpm: r.bpm, name: r.name, n: r.notes });
    let mn = 127, mx = 0; for (const n of r.notes) { mn = Math.min(mn, n[0]); mx = Math.max(mx, n[0]); }
    const lo = Math.max(21, Math.floor(mn / 12) * 12), hi = Math.min(108, Math.ceil((mx + 1) / 12) * 12);
    if (!(p.lo <= mn)) p.lo = lo; if (!(p.hi >= mx)) p.hi = hi;
    if (p.midiOffset == null) p.midiOffset = 0;
    return { count: r.notes.length, bpm: r.bpm, name: r.name, duration: r.notes.reduce((m, n) => Math.max(m, n[2]), 0) };
  };

  // ================================================================ PIANO ROLL
  SECTIONS.pianoRoll = {
    label: '피아노롤 (감지/MIDI 음 + 마디)', group: '데이터',
    defaults: {
      title: '', subtitle: '', prMode: '기본', prFuture: '자동', prFileNotes: true, lo: 36, hi: 84, window: 8, playhead: 0.27, keys: true,
      color: PR_FILL, prStroke: '#5f8fb0', prActive: '#5a7aa0', prKeyHl: '#8ec4e0', numColor: '#3a8aa0', prPastFade: 0.75,
      prParticles: true, prGlow: true, prMarker: true, barOrigin: 0, prBpm: 0, midiData: '', midiOffset: 0,
    },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s; const oto = p.prMode === 'OTO';
      panelFrame(g, s, { fill: oto ? '#eef0f1' : T.panelAlt, brackets: false });
      g.save(); clipTo(g, s, 1);
      let top = y + 4;
      if (p.title) { numberedTitle(g, p.title, x + 10, y + 15, 8, p.numColor || '#3a8aa0', T.ink); top = y + 20; }
      if (p.subtitle) { monoText(g, p.subtitle, x + 10, top + 6, 6, T.inkSoft); top += 10; }
      const tNow = A.t || 0;
      const win = Math.max(0.5, oto && p.window === 8 ? 9 : (+p.window || 8));
      // Reference reels show future notes (from MIDI) to the right of a 27% playhead. Live audio has no future,
      // so in '자동' the playhead moves to the right (82%) unless MIDI notes are loaded.
      let hasFuture = false; try { const mm = rollNotes(p, st); hasFuture = !!(mm && (mm.length || (mm.n && mm.n.length))); } catch (e) { }
      const fut = p.prFuture || '자동';
      const basePh = oto && p.playhead === 0.27 ? 0.31 : (p.playhead ?? 0.27);
      const ph = clamp(fut === '직접(재생선 위치)' || fut === '레퍼런스 27%' ? (fut === '레퍼런스 27%' ? 0.27 : basePh) : (hasFuture ? basePh : 0.82), 0, 1);
      const kw = !oto && p.keys ? 24 : 0, gw = oto ? 45 : 0;
      const headH = 16, rx = x + 2 + kw + gw, rw = w - 4 - kw - gw, ry = top + headH, rh = y + h - 3 - ry;
      if (rw < 8 || rh < 8) { g.restore(); return; }
      const lo = Math.round(Math.min(p.lo, p.hi)), hi = Math.round(Math.max(p.lo, p.hi)); const n = hi - lo + 1, nh = rh / n;
      const t0 = Math.max(0, tNow - win * ph), t1 = t0 + win; const pps = rw / win; const X = t => rx + (t - t0) * pps;
      // reset transient state when time jumps back (new source)
      if (st.lastT === undefined || tNow < st.lastT - 0.25) { st.parts = []; st.glows = []; st.fired = new WeakSet(); st.lastS = -1e9; }
      st.parts = st.parts || []; st.glows = st.glows || []; st.fired = st.fired || new WeakSet();
      // lanes
      for (let i = 0; i < n; i++) { const m = hi - i; g.fillStyle = BLACK[m % 12] ? (oto ? '#dde4e4' : '#dfe0ea') : (oto ? '#f2f4f4' : '#eceef5'); g.fillRect(rx, ry + i * nh, rw, nh); }
      for (let i = 0; i < n; i++) { const m = hi - i; if (m % 12 !== 0) continue; if (oto) { g.fillStyle = '#b4b9c0'; g.fillRect(rx, ry + i * nh, rw, 1); } else { g.fillStyle = '#c9cbd6'; g.fillRect(rx, ry + (i + 1) * nh - 0.5, rw, 0.5); } }
      // MIDI source
      const mNotes = rollNotes(p, st); const off = +p.midiOffset || 0; const sNow = tNow + off;
      // bar grid: fixed tempo (prBpm or MIDI tempo) → bar 1 at barOrigin; otherwise detected tempo/phase shifted by barOrigin
      const fixedBpm = +p.prBpm || (mNotes && st.mBpm) || 0;
      const bpm = fixedBpm || A.bpm || 120; const period = 60 / bpm;
      const origin = fixedBpm ? (+p.barOrigin || 0) - (!p.prBpm && mNotes ? off : 0) : (A.beatPhase0 || 0) + (+p.barOrigin || 0);
      const firstBeat = Math.floor((t0 - origin) / period);
      for (let b = firstBeat, k = 0; k < 400; b++, k++) {
        const tb = origin + b * period; if (tb > t1) break; const xx = X(tb); if (xx < rx) continue;
        const isBar = ((b % 4) + 4) % 4 === 0;
        g.fillStyle = isBar ? (oto ? '#55595f' : '#b4b6c4') : (oto ? '#dfe3e6' : '#d6d8e2'); g.fillRect(xx, ry, isBar ? 1 : 0.5, rh);
        if (isBar && b >= 0) monoText(g, String(Math.floor(b / 4) + 1), xx + 3, top + 11, 7, oto ? '#55595f' : '#6a6c78', 700);
      }
      g.fillStyle = '#d0d2dc'; g.fillRect(rx, ry - 0.5, rw, 0.5);
      if (S.showEdit && p.prFileNotes !== false && A.sourceKind === 'file' && A.fileNotesState && !A.fileNotesState.startsWith('완료') && !midiNotes(p, st)) monoText(g, '♪ ' + A.fileNotesState, rx + rw - 96, top + 11, 7, '#ff3b6b', 700);
      // colours
      const otoPal = oto && (!p.color || p.color === PR_FILL);
      const cFill = otoPal ? '#5484cc' : (p.color || PR_FILL), cAct = otoPal ? '#2460c0' : (p.prActive || '#5a7aa0'), cPast = otoPal ? '#a8c0e0' : cFill;
      const cStroke = otoPal ? null : (p.prStroke || null); const fade = clamp(p.prPastFade ?? 0.75, 0.05, 1);
      const noteH = Math.max(1.5, Math.min(6, nh * 0.8));
      const active = new Map(); const emit = [];
      const drawNote = (midi, xs, xe, isAct, isPast, alpha) => {
        const i = hi - midi; const ny = ry + i * nh + (nh - noteH) / 2; const ww = Math.max(2, xe - xs);
        g.globalAlpha = alpha * (isPast && !isAct ? fade : 1); g.fillStyle = isAct ? cAct : isPast ? cPast : cFill;
        rRect(g, xs, ny, ww, noteH, Math.min(2, noteH / 2)); g.fill();
        if (cStroke && !isAct) { g.strokeStyle = cStroke; g.lineWidth = 0.7; g.stroke(); }
      };
      if (mNotes) {
        // binary search first note that can still be visible
        const sFrom = t0 + off - st.mMaxDur, sTo = t1 + off; let a = 0, b = mNotes.length;
        while (a < b) { const mid = (a + b) >> 1; if (mNotes[mid].t0 < sFrom) a = mid + 1; else b = mid; }
        for (let k = a, c = 0; k < mNotes.length && c < 3000; k++, c++) {
          const nt = mNotes[k]; if (nt.t0 > sTo) break; if (nt.t1 < t0 + off || nt.midi < lo || nt.midi > hi) continue;
          const isAct = nt.t0 <= sNow && nt.t1 > sNow; const isPast = nt.t1 <= sNow;
          if (isAct) active.set(nt.midi, nt);
          if (nt.t0 > st.lastS && nt.t0 <= sNow && sNow - nt.t0 < 0.25 && A.running !== false) emit.push(nt.midi);
          drawNote(nt.midi, X(nt.t0 - off), X(nt.t1 - off), isAct, isPast, 1);
        }
      } else {
        const list = A.visibleNotes ? A.visibleNotes(t0, t1) : [];
        for (const nt of list) {
          if (nt.midi < lo || nt.midi > hi) continue;
          const isAct = A.activeNotes && A.activeNotes.get(nt.midi) === nt && nt.t0 <= tNow;
          if (isAct) { active.set(nt.midi, nt); if (!st.fired.has(nt)) { st.fired.add(nt); if (tNow - nt.t0 < 0.3) emit.push(nt.midi); } }
          drawNote(nt.midi, X(nt.t0), Math.min(X(nt.t1), X(tNow)), isAct, !isAct, isAct ? 1 : clamp(0.45 + (nt.vel || 0.5) * 0.6, 0.4, 0.95));
        }
      }
      g.globalAlpha = 1;
      st.lastS = sNow; st.lastT = tNow;
      // hit particles + glow at the playhead
      const phx = X(tNow);
      for (const m of emit) {
        const cy = ry + (hi - m) * nh + nh / 2;
        if (p.prParticles) { const cnt = 10 + Math.floor(Math.random() * 20); for (let k = 0; k < cnt && st.parts.length < 420; k++) st.parts.push({ x: phx, y: cy, vx: -pps + rr(-40, 40), vy: rr(-35, 35), b: tNow, life: rr(0.3, 0.6), s: rr(1, 2), dark: Math.random() < 0.3 }); }
        if (p.prGlow && st.glows.length < 16) st.glows.push({ x: phx, y: cy, b: tNow });
      }
      if (st.glows.length) {
        st.glows = st.glows.filter(q => tNow - q.b < 0.45);
        for (const q of st.glows) { const k = 1 - (tNow - q.b) / 0.45; const R = 18 * (0.7 + 0.3 * (1 - k)); const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, R); gr.addColorStop(0, `rgba(140,200,235,${0.45 * k})`); gr.addColorStop(1, 'rgba(140,200,235,0)'); g.fillStyle = gr; g.fillRect(q.x - R, q.y - R, R * 2, R * 2); }
      }
      if (st.parts.length) {
        st.parts = st.parts.filter(q => tNow - q.b < q.life);
        const light = oto ? '#54b4b4' : '#5fb0c8', dark = oto ? '#2460c0' : '#3a6a7a';
        for (const q of st.parts) { const age = tNow - q.b; g.globalAlpha = clamp(1 - age / q.life, 0, 1) * 0.85; g.fillStyle = q.dark ? dark : light; g.fillRect(q.x + q.vx * age, q.y + q.vy * age, q.s, q.s); }
        g.globalAlpha = 1;
      }
      // keyboard with active-key highlight
      if (kw) {
        for (let i = 0; i < n; i++) {
          const m = hi - i; const blk = BLACK[m % 12]; const on = active.has(m);
          g.fillStyle = on ? (p.prKeyHl || '#8ec4e0') : blk ? '#2b2b33' : '#fafafa'; g.fillRect(x + 2, ry + i * nh, blk ? kw * 0.6 : kw - 2, Math.max(0.5, nh - 0.3));
          if (m % 12 === 0) monoText(g, 'C' + (m / 12 - 1), x + kw - 3, ry + (i + 1) * nh - 1, 5.5, T.inkSoft, 400, 'right');
        }
      }
      // OTO held-note gutter
      if (gw) {
        const gx = x + 2;
        for (let i = 0; i < n; i++) { const m = hi - i; if (m % 12 === 0) { g.fillStyle = '#b4b9c0'; g.fillRect(gx, ry + i * nh, gw, 1); monoText(g, 'C' + (m / 12 - 1), gx + 3, ry + i * nh + Math.min(8, nh * 2 + 6), 5.5, '#6a6a6a'); } }
        for (const [m, nt] of active) { const held = (mNotes ? sNow : tNow) - nt.t0; const ww = (gw - 8) * clamp(0.25 + held / 0.4, 0.25, 1); g.fillStyle = '#2460c0'; g.fillRect(gx + gw - 4 - ww, ry + (hi - m) * nh + (nh - noteH) / 2, ww, noteH); }
        g.fillStyle = '#7a7e86'; g.fillRect(rx - 1, ry - headH + 2, 1, rh + headH - 2);
      }
      // playhead
      if (oto) { g.fillStyle = '#333'; g.fillRect(phx - 1, ry - headH + 2, 2, rh + headH - 2); }
      else {
        g.fillStyle = '#586e75'; g.fillRect(phx - 0.6, ry - 4, 1.2, rh + 4);
        if (p.prMarker !== false) { g.beginPath(); g.moveTo(phx - 4, ry - 9); g.lineTo(phx + 4, ry - 9); g.lineTo(phx, ry - 3); g.closePath(); g.fill(); }
      }
      g.restore();
    }
  };

  // ================================================================ HEADER
  const prevHeader = SECTIONS.header;
  SECTIONS.header = {
    label: (prevHeader && prevHeader.label) || '헤더 (브랜드·제목·BPM/시간)', group: (prevHeader && prevHeader.group) || '공통',
    defaults: { ...((prevHeader && prevHeader.defaults) || {}), brand: 'ORBIT', title: '곡 제목', showBpm: true, bpmFixed: 0, timeOffset: 0, rule: true, frame: 'none' },
    draw(g, s) {
      const p = s.props; const { x, y, w, h } = s;
      g.save(); g.fillStyle = '#34343c'; g.font = `600 17px ${T.sans}`; g.letterSpacing = '6px'; g.textBaseline = 'alphabetic';
      g.fillText(p.brand || '', x, y + h - 14); g.letterSpacing = '0px';
      g.textAlign = 'right'; g.font = `700 11px ${T.sans}`; g.fillStyle = '#26262c'; g.fillText(p.title || '', x + w, y + h - 26);
      if (p.showBpm) {
        const ds = Math.max(0, Math.floor(((A.t || 0) + (+p.timeOffset || 0)) * 10 + 1e-6)); // 0.1 s, rounded down
        const m = Math.floor(ds / 600), r = ds - m * 600;
        const tm = `${String(m).padStart(2, '0')}:${String(Math.floor(r / 10)).padStart(2, '0')}.${r % 10}`;
        g.font = `400 6.5px ${T.mono}`; g.fillStyle = '#8e8e8a'; g.fillText(`${(+p.bpmFixed || A.bpm || 0).toFixed(1)} BPM  /  ${tm}`, x + w, y + h - 14);
      }
      g.textAlign = 'left';
      if (p.rule) { g.fillStyle = '#d6d6d6'; g.fillRect(x, y + h - 1, w, 1); }
      g.restore();
    }
  };

  // ================================================================ TEXT (horizontal / vertical / rotated, optional filled card)
  const prevText = SECTIONS.text;
  SECTIONS.text = {
    label: '텍스트 라벨 (세로쓰기·카드)', group: (prevText && prevText.group) || '공통',
    defaults: { ...((prevText && prevText.defaults) || {}), text: '01 VISUAL', size: 9, color: '#2a2a33', font: 'mono', frame: 'none', weight: 600, txtDir: '가로', txtCard: false, cardColor: '#030fd9', txtNum: false, numColor: '#3a8aa0' },
    draw(g, s) {
      const p = s.props; const { x, y, w, h } = s;
      g.save();
      if (p.txtCard) { g.fillStyle = p.cardColor || '#030fd9'; g.fillRect(x, y, w, h); } else panelFrame(g, s);
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      const size = +p.size || 9; const fam = p.font === 'serif' ? T.serif : p.font === 'sans' ? T.sans : T.mono;
      g.font = `${p.weight || 600} ${size}px ${fam}`; g.textBaseline = 'top'; g.textAlign = 'left';
      const lines = String(p.text ?? '').split('\n'); const pad = p.txtCard ? 10 : 6;
      const numLen = l => (p.txtNum ? ((/^\d+/.exec(l) || [''])[0].length) : 0);
      const col = (l, k) => k < numLen(l) ? (p.numColor || '#3a8aa0') : (p.color || T.ink);
      if (p.txtDir === '세로쓰기') {
        // characters stacked top→bottom, columns right→left, block centred horizontally
        const cw = size * 1.35, ch = size * 1.12; const bw = lines.length * cw; const x0 = x + (w + bw) / 2 - cw;
        g.textAlign = 'center';
        lines.forEach((l, i) => { const cx = x0 - i * cw + cw / 2; [...l].forEach((c, k) => { g.fillStyle = col(l, k); g.fillText(c, cx, y + pad + k * ch); }); });
      } else if (p.txtDir === '회전 90°') {
        g.translate(x + w - pad, y + pad); g.rotate(Math.PI / 2);
        lines.forEach((l, i) => drawLine(l, 0, i * size * 1.3));
      } else lines.forEach((l, i) => drawLine(l, x + pad, y + pad + i * size * 1.3));
      function drawLine(l, lx, ly) { const nl = numLen(l); if (nl) { g.fillStyle = col(l, 0); g.fillText(l.slice(0, nl), lx, ly); g.fillStyle = col(l, nl); g.fillText(l.slice(nl), lx + g.measureText(l.slice(0, nl)).width, ly); } else { g.fillStyle = p.color || T.ink; g.fillText(l, lx, ly); } }
      g.restore();
    }
  };

  // ================================================================ VIDEO inset
  const VIDS = new Map(); // src → { v, err }
  function getVid(src) {
    let e = VIDS.get(src);
    if (!e) {
      const v = document.createElement('video'); e = { v, err: false };
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      if (/^https?:/i.test(src) && !src.startsWith(location.origin)) v.crossOrigin = 'anonymous';
      v.onerror = () => { e.err = true; }; v.src = src; try { v.load(); } catch (_) { }
      VIDS.set(src, e);
    }
    return e;
  }
  window.setSectionVideo = function (section, file) {
    const old = section.props.videoSrc;
    if (old && old.startsWith('blob:')) { const e = VIDS.get(old); if (e) { try { e.v.pause(); e.v.removeAttribute('src'); e.v.load(); } catch (_) { } VIDS.delete(old); } try { URL.revokeObjectURL(old); } catch (_) { } }
    const url = URL.createObjectURL(file); section.props.videoSrc = url; getVid(url); return url;
  };
  SECTIONS.video = {
    label: '영상 인셋 (내 영상·느린 패닝)', group: '이미지',
    defaults: { videoSrc: '', vidFit: 'cover', vidPan: 0, vidPanSec: 20, vidOffset: 0, vidSync: true, frame: 'none', brackets: false, title: '' },
    draw(g, s, st) {
      const p = s.props; const { x, y, w, h } = s;
      panelFrame(g, s, { fill: '#dfe2e6' });
      g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip();
      const e = p.videoSrc ? getVid(p.videoSrc) : null; const v = e && e.v;
      if (v && !e.err && v.readyState >= 2 && v.videoWidth) {
        // sync to audio clock
        const dur = isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
        if (A.running && p.vidSync !== false) {
          if (v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); }
          if (dur && !v.seeking) { const target = (((A.t || 0) + (+p.vidOffset || 0)) % dur + dur) % dur; let drift = Math.abs(v.currentTime - target); drift = Math.min(drift, dur - drift); if (drift > 0.3) { try { v.currentTime = target; } catch (_) { } } }
        } else if (A.running && v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); }
        else if (!A.running && !v.paused) v.pause();
        const vw = v.videoWidth, vh = v.videoHeight; const contain = p.vidFit === 'contain';
        const pan = contain ? 0 : clamp(+p.vidPan || 0, 0, 1);
        const sc = (contain ? Math.min(w / vw, h / vh) : Math.max(w / vw, h / vh)) * (1 + pan * 0.25);
        const dw = vw * sc, dh = vh * sc; let ox = 0, oy = 0;
        if (pan > 0) { const ph = (A.t || 0) / Math.max(2, +p.vidPanSec || 20) * Math.PI * 2; ox = Math.sin(ph) * (dw - w) / 2; oy = Math.sin(ph * 0.5) * (dh - h) / 2 * 0.5; }
        if (contain) { g.fillStyle = '#111'; g.fillRect(x, y, w, h); }
        g.drawImage(v, x + (w - dw) / 2 + ox, y + (h - dh) / 2 + oy, dw, dh);
      } else {
        // placeholder
        g.fillStyle = '#d4d8dd'; g.fillRect(x, y, w, h);
        g.strokeStyle = '#a4a8b0'; g.lineWidth = 1; g.setLineDash([4, 4]); g.strokeRect(x + 8.5, y + 8.5, w - 17, h - 17); g.setLineDash([]);
        const cx = x + w / 2, cy = y + h / 2; const r = Math.min(w, h) * 0.08 + 6;
        g.fillStyle = '#9a9ea8'; g.beginPath(); g.moveTo(cx - r * 0.5, cy - r * 0.7); g.lineTo(cx + r * 0.8, cy); g.lineTo(cx - r * 0.5, cy + r * 0.7); g.closePath(); g.fill();
        const msg = !p.videoSrc ? 'VIDEO · 영상 파일 넣기' : e && e.err ? '영상을 다시 넣어 주세요' : 'LOADING…';
        g.font = `600 7px ${T.mono}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#6a6e78'; g.fillText(msg, cx, cy + r + 14); g.textAlign = 'left';
      }
      if (p.title) monoText(g, p.title, x + 10, y + 16, 7, '#ffffff', 600);
      g.restore();
    }
  };

  // ================================================================ editor schema
  Object.assign(PROP_UI, {
    prFuture: ['자동', '레퍼런스 27%', '직접(재생선 위치)'], prFileNotes: 'bool', prMode: ['기본', 'OTO'], prStroke: 'color', prActive: 'color', prKeyHl: 'color', numColor: 'color', prPastFade: [0.05, 1, 0.05],
    prParticles: 'bool', prGlow: 'bool', prMarker: 'bool', barOrigin: [-10, 10, 0.01], prBpm: [0, 240, 0.5], midiData: 'textarea', midiOffset: [-30, 30, 0.01],
    timeOffset: [-5, 5, 0.1],
    txtDir: ['가로', '세로쓰기', '회전 90°'], txtCard: 'bool', cardColor: 'color', txtNum: 'bool',
    videoSrc: 'text', vidFit: ['cover', 'contain'], vidPan: [0, 1, 0.05], vidPanSec: [4, 60, 1], vidOffset: [-10, 10, 0.1], vidSync: 'bool',
  });
  Object.assign(PROP_LABEL, {
    prFuture: '재생선 위치 (자동=미래 음 없으면 오른쪽)', prFileNotes: '파일 음악은 미리 분석해서 미래 음 보이기', prMode: '롤 모드', prStroke: '노트 테두리 색', prActive: '울리는 노트 색', prKeyHl: '눌린 건반 색', numColor: '번호 색', prPastFade: '지난 노트 진하기',
    prParticles: '노트 파티클', prGlow: '재생선 글로우', prMarker: '재생선 ▼', barOrigin: '마디1 시작(초)', prBpm: '마디 BPM(0=자동/MIDI)', midiData: 'MIDI 음표 데이터(JSON)', midiOffset: 'MIDI 시간 보정(초)',
    timeOffset: '시간 보정(초)',
    txtDir: '쓰기 방향', txtCard: '배경 카드 채우기', cardColor: '카드 색', txtNum: '앞 번호 색 다르게',
    videoSrc: '영상 주소', vidFit: '영상 맞춤', vidPan: '느린 패닝 세기', vidPanSec: '패닝 주기(초)', vidOffset: '영상 시간 보정(초)', vidSync: '음악에 맞춰 재생',
  });
})();
