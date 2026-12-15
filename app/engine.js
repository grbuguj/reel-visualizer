// ===== Audio analysis engine =====
// Everything a section can read lives in `A` (updated every animation frame).
const A = {
  ctx: null, src: null, stream: null, sourceKind: '',
  running: false, t0: 0, t: 0, dt: 0,
  sr: 48000, fftSize: 4096,
  spec: null, specDb: null, prevSpec: null, wave: null, waveL: null, waveR: null,
  rms: 0, rmsDb: -90, peakL: -90, peakR: -90, lufsS: -70, lufsI: -70,
  bands: { sub: 0, low: 0, lowmid: 0, mid: 0, high: 0, air: 0 },
  bandDefs: [['sub', 20, 60], ['low', 60, 250], ['lowmid', 250, 500], ['mid', 500, 2000], ['high', 2000, 6000], ['air', 6000, 16000]],
  hitBands: { LOW: [20, 150], MID: [150, 2500], HIGH: [2500, 16000] },
  flux: { LOW: 0, MID: 0, HIGH: 0, ALL: 0 },
  fluxHist: { LOW: [], MID: [], HIGH: [], ALL: [] },
  lastHit: { LOW: -9, MID: -9, HIGH: -9 },
  hits: [], hitCount: 0, bandCount: { LOW: 0, MID: 0, HIGH: 0 },
  newHits: [],            // hits produced this frame
  bigHit: false,           // strong broadband hit this frame
  bpm: 120, bpmConf: 0, beatPhase0: 0, bar: 1, beat: 1, sub: 1, beatFrac: 0, barFrac: 0, beatTick: false, barTick: false,
  envAll: [],             // 100 Hz onset envelope for tempo
  chroma: new Array(12).fill(0), chromaLong: new Array(12).fill(0), key: '—', keyConf: 0,
  notes: [], activeNotes: new Map(), // piano roll events {midi, t0, t1, vel}
  levelHist: [], specCentroid: 0,
  listeners: [],
};
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KS_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

A.fmtTime = (t, cs = true) => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + (cs ? s.toFixed(2).padStart(5, '0') : String(Math.floor(s)).padStart(2, '0')); };
A.midiName = m => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

A.ensureCtx = () => {
  if (!A.ctx) {
    A.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); A.sr = A.ctx.sampleRate;
    A.workletReady = A.ctx.audioWorklet ? A.ctx.audioWorklet.addModule('worklet.js?v=' + (window.BUILD || 0)).then(() => true, e => { console.warn('worklet failed, using frame-based onsets', e); return false; }) : Promise.resolve(false);
    setInterval(() => { if (A.running && A.envAll.length > 200) A.estimateTempo(); }, 500); // independent of rendering
  }
  if (A.ctx.state === 'suspended') A.ctx.resume();
  return A.ctx;
};
A.pending = []; A.pendingBig = false;
A.onWorklet = (m) => {
  const d = m.data; const toMedia = t => t + A.mediaOffset;
  if (d.type === 'hit') A.pending.push({ t: toMedia(d.t), band: d.band, db: d.db, strength: d.strength });
  else if (d.type === 'big') A.pendingBig = true;
  else if (d.type === 'env') { d.data.forEach((v, i) => A.envAll.push([toMedia(d.t0 + i * d.hop), v[0] + v[1] * 0.7 + v[2] * 0.5])); while (A.envAll.length && A.envAll[A.envAll.length - 1][0] - A.envAll[0][0] > 8) A.envAll.shift(); }
};

A.buildGraph = async (node) => {
  const ctx = A.ctx;
  A.input = node;
  A.useWorklet = await A.workletReady;
  if (A.useWorklet) {
    A.wk = new AudioWorkletNode(ctx, 'onset-proc', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit' });
    A.wk.port.onmessage = A.onWorklet; const z = ctx.createGain(); z.gain.value = 0; node.connect(A.wk); A.wk.connect(z); z.connect(ctx.destination);
  }
  A.an = ctx.createAnalyser(); A.an.fftSize = A.fftSize; A.an.smoothingTimeConstant = 0;
  A.anS = ctx.createAnalyser(); A.anS.fftSize = A.fftSize; A.anS.smoothingTimeConstant = 0.6; // smoothed for display
  const split = ctx.createChannelSplitter(2);
  A.anL = ctx.createAnalyser(); A.anL.fftSize = 2048; A.anR = ctx.createAnalyser(); A.anR.fftSize = 2048;
  node.connect(A.an); node.connect(A.anS); node.connect(split); split.connect(A.anL, 0); split.connect(A.anR, 1);
  // K-weighting for LUFS
  const hs = ctx.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 1681; hs.gain.value = 4;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
  A.anK = ctx.createAnalyser(); A.anK.fftSize = 2048;
  node.connect(hs); hs.connect(hp); hp.connect(A.anK);
  // destination for recording
  A.recDest = ctx.createMediaStreamDestination(); node.connect(A.recDest);
  const N = A.an.frequencyBinCount;
  A.spec = new Float32Array(N); A.specDb = new Float32Array(N); A.specS = new Float32Array(N); A.prevSpec = new Float32Array(N);
  A.wave = new Float32Array(A.fftSize); A.waveL = new Float32Array(2048); A.waveR = new Float32Array(2048); A.waveK = new Float32Array(2048);
  A.kBlocks = [];
};

A.stop = () => {
  if (A.stream) A.stream.getTracks().forEach(t => t.stop());
  if (A.el) { A.el.pause(); }
  try { A.input && A.input.disconnect(); } catch (e) { }
  try { A.wk && A.wk.disconnect(); A.wk = null; } catch (e) { }
  try { A.delay && A.delay.disconnect(); A.liveSrc && A.liveSrc.disconnect(); } catch (e) { } A.delay = null; A.anF = null; A.liveSrc = null;
  A.running = false; A.stream = null;
};

A.reset = () => {
  A.hits = []; A.hitCount = 0; A.bandCount = { LOW: 0, MID: 0, HIGH: 0 }; A.notes = []; A.activeNotes = new Map(); A.futNotes = []; A.futActive = new Map(); A.futMaxDur = 0;
  A.envAll = []; for (const k in A.fluxHist) A.fluxHist[k] = []; A.levelHist = []; A.kBlocks = [];
  A.chromaLong = new Array(12).fill(0); A.lastHit = { LOW: -9, MID: -9, HIGH: -9 }; A.beatPhase0 = 0; A.bpmConf = 0;
  A.t0 = performance.now() / 1000; A.t = 0; A.ctxT0 = A.ctx ? A.ctx.currentTime : 0; A.mediaOffset = -A.ctxT0; A.pending = []; A.pendingBig = false; A._lI = 0; A._lIn = 0; A.bandRef = {}; A.lastBeatIdx = -1; A.lastBarIdx = -1;
  A.listeners.forEach(f => f('reset'));
};

// Source 1: capture a tab / the system (user picks in Chrome's dialog, must tick "share audio")
A.startCapture = async () => {
  A.ensureCtx(); A.stop();
  const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 1 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: A.lookahead > 0 }, systemAudio: 'include', selfBrowserSurface: 'exclude' });
  if (!s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw new Error('오디오가 공유되지 않았어요. 공유 창에서 "탭 오디오 공유"/"시스템 오디오 공유"를 켜 주세요.'); }
  s.getVideoTracks().forEach(t => t.stop());
  const src = A.ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks()));
  A.stream = s; A.look = A.lookahead > 0 ? A.lookahead : 0;
  if (A.look) {
    // lookahead: everything (visuals, recording, what you hear) runs on audio delayed by `look` seconds;
    // a separate ear on the live signal finds notes `look` seconds early -> piano roll shows future notes
    A.delay = A.ctx.createDelay(12); A.delay.delayTime.value = A.look; src.connect(A.delay); A.delay.connect(A.ctx.destination);
    A.anF = A.ctx.createAnalyser(); A.anF.fftSize = A.fftSize; A.anF.smoothingTimeConstant = 0; src.connect(A.anF); A.liveSrc = src;
    A.specF = new Float32Array(A.anF.frequencyBinCount); A.waveF = new Float32Array(A.fftSize);
    await A.buildGraph(A.delay);
  } else { A.anF = null; await A.buildGraph(src); }
  A.sourceKind = 'capture'; A.reset(); A.running = true;
  s.getAudioTracks()[0].addEventListener('ended', () => { A.running = false; A.listeners.forEach(f => f('ended')); });
};
// Source 2: microphone / line in
A.startMic = async () => {
  A.ensureCtx(); A.stop();
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } });
  A.stream = s; await A.buildGraph(A.ctx.createMediaStreamSource(s)); A.sourceKind = 'mic'; A.reset(); A.running = true;
};
// Source 3: audio file (plays through speakers)
A.startFile = async (file) => {
  A.ensureCtx(); A.stop();
  if (!A.el) { A.el = new Audio(); A.el.crossOrigin = 'anonymous'; A.elNode = A.ctx.createMediaElementSource(A.el); }
  A.el.src = URL.createObjectURL(file); A.fileName = file.name;
  await A.buildGraph(A.elNode); A.elNode.connect(A.ctx.destination);
  await A.el.play(); A.sourceKind = 'file'; A.reset(); A.running = true;
  if (A.fileNotesName !== file.name || !A.fileNotes) { A.fileNotesName = file.name; A.analyzeFileNotes(file); }
  A.el.onended = () => { A.running = false; A.listeners.forEach(f => f('ended')); };
};
// Files: pre-analyse the whole song once (same tracker as live, in a worker) so the piano roll can show FUTURE notes
A.fileNotes = null; A.fileNotesState = '';
A.lookahead = +(localStorage.getItem('reelviz.look') || 0);
const NOTE_WORKER_SRC = `
onmessage = e => {
  const { x, sr, N } = e.data; const hop = Math.round(sr / 60); const half = N >> 1;
  // Blackman window (what AnalyserNode uses) + radix-2 FFT
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N);
  const rev = new Uint32Array(N); const bits = Math.log2(N); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float32Array(half), sin = new Float32Array(half); for (let i = 0; i < half; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
  const re = new Float32Array(N), im = new Float32Array(N), db = new Float32Array(half);
  const binOf = f => Math.max(1, Math.min(half - 1, Math.round(f / (sr / N)))); const b0 = binOf(62), b1 = binOf(2100);
  const notes = [], active = new Map(); const frames = Math.floor(x.length / hop);
  for (let fi = 0; fi < frames; fi++) {
    const t = fi * hop / sr, c0 = fi * hop - half; let s2 = 0;
    for (let i = 0; i < N; i++) { const v = x[c0 + i] || 0; s2 += v * v; re[rev[i]] = v * win[i]; im[rev[i]] = 0; }
    const rmsDb = 10 * Math.log10(s2 / N + 1e-18); const found = new Map();
    if (rmsDb > -52) {
      for (let size = 2; size <= N; size <<= 1) { const h2 = size >> 1, step = N / size; for (let i = 0; i < N; i += size) for (let j = 0; j < h2; j++) { const k = j * step, a = i + j, b = a + h2; const tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
      let mx = -200; for (let i = b0 - 1; i <= b1 + 1; i++) { db[i] = 20 * Math.log10(Math.hypot(re[i], im[i]) / N + 1e-12); if (i >= b0 && i <= b1) mx = Math.max(mx, db[i]); }
      const peaks = []; for (let i = b0 + 1; i < b1; i++) { const v = db[i]; if (v > db[i - 1] && v >= db[i + 1] && v > mx - 22) peaks.push([v, i]); }
      peaks.sort((a, b) => b[0] - a[0]);
      for (const [v, i] of peaks.slice(0, 6)) {
        const a = db[i - 1], b = db[i], c = db[i + 1]; const p = 0.5 * (a - c) / (a - 2 * b + c || 1);
        const m = Math.round(69 + 12 * Math.log2((i + p) * sr / N / 440)); if (m < 36 || m > 96) continue;
        let harm = false; for (const k of found.keys()) { const d = m - k; if (d === 12 || d === 19 || d === 24) harm = true; }
        if (!harm && !found.has(m)) found.set(m, (v - (mx - 22)) / 22); if (found.size >= 4) break;
      }
    }
    for (const [m, vel] of found) { const n = active.get(m); if (!n) { const nn = { midi: m, t0: t, t1: t, vel }; active.set(m, nn); notes.push(nn); } else { n.t1 = t; n.vel = Math.max(n.vel, vel); } }
    for (const [m, n] of [...active]) if (!found.has(m) && t - n.t1 > 0.06) active.delete(m);
    if (fi % 600 === 0) postMessage({ progress: fi / frames });
  }
  const out = notes.filter(n => n.t1 - n.t0 > 0.05).map(n => ({ midi: n.midi, t0: n.t0, t1: n.t1 + 1 / 60, vel: Math.min(1, n.vel) }));
  out.sort((a, b) => a.t0 - b.t0 || a.midi - b.midi); postMessage({ notes: out });
};`;
A.analyzeFileNotes = async (file) => {
  const token = A.fileNotesToken = Math.random(); A.fileNotes = null; A.fileNotesState = '분석 준비';
  try {
    const buf = await A.ctx.decodeAudioData(await file.arrayBuffer());
    const n = buf.length, x = new Float32Array(n); for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) x[i] += d[i] / buf.numberOfChannels; }
    const w = new Worker(URL.createObjectURL(new Blob([NOTE_WORKER_SRC], { type: 'text/javascript' })));
    await new Promise((res, rej) => {
      w.onmessage = e => { if (token !== A.fileNotesToken) { w.terminate(); return res(); } if (e.data.progress !== undefined) A.fileNotesState = '음 분석 중 ' + Math.round(e.data.progress * 100) + '%'; if (e.data.notes) { A.fileNotes = e.data.notes; A.fileNotesMaxDur = e.data.notes.reduce((m, q) => Math.max(m, q.t1 - q.t0), 0); A.fileNotesState = '완료 · 음 ' + e.data.notes.length + '개'; w.terminate(); res(); } };
      w.onerror = err => { w.terminate(); rej(err); };
      w.postMessage({ x, sr: buf.sampleRate, N: A.fftSize }, [x.buffer]);
    });
  } catch (e) { if (token === A.fileNotesToken) A.fileNotesState = '분석 실패'; console.warn('file note analysis failed', e); }
};

function median(arr) { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
const binOf = f => Math.max(1, Math.min(A.spec.length - 1, Math.round(f / (A.sr / A.fftSize))));
A.binOf = binOf;
A.freqOf = i => i * A.sr / A.fftSize;

A.update = () => {
  const now = performance.now() / 1000;
  if (!A.running || !A.an) { A.newHits = []; A.bigHit = false; A.beatTick = A.barTick = false; return; }
  const tPrev = A.t;
  if (A.sourceKind === 'file' && A.el) { A.t = A.el.currentTime; A.mediaOffset = A.el.currentTime - A.ctx.currentTime; } else A.t = A.ctx.currentTime - A.ctxT0;
  A.dt = Math.max(0.001, A.t - tPrev);
  A.an.getFloatFrequencyData(A.specDb); A.anS.getFloatFrequencyData(A.specS);
  A.an.getFloatTimeDomainData(A.wave); A.anL.getFloatTimeDomainData(A.waveL); A.anR.getFloatTimeDomainData(A.waveR); A.anK.getFloatTimeDomainData(A.waveK);
  const N = A.spec.length;
  for (let i = 0; i < N; i++) { A.prevSpec[i] = A.spec[i]; A.spec[i] = Math.pow(10, Math.max(-140, A.specDb[i]) / 20); }
  // level
  let s2 = 0; for (let i = 0; i < A.wave.length; i++) s2 += A.wave[i] * A.wave[i];
  A.rms = Math.sqrt(s2 / A.wave.length); A.rmsDb = 20 * Math.log10(A.rms + 1e-9);
  let pl = 0, pr = 0; for (let i = 0; i < 2048; i++) { pl = Math.max(pl, Math.abs(A.waveL[i])); pr = Math.max(pr, Math.abs(A.waveR[i])); }
  A.peakL = 20 * Math.log10(pl + 1e-9); A.peakR = 20 * Math.log10(pr + 1e-9);
  // loudness (approx BS.1770: K-weighted mean square, 400ms blocks)
  let k2 = 0; for (let i = 0; i < 2048; i++) k2 += A.waveK[i] * A.waveK[i]; k2 /= 2048;
  A.kBlocks.push([A.t, k2]); while (A.kBlocks.length && A.t - A.kBlocks[0][0] > 3) A.kBlocks.shift();
  const ms3 = A.kBlocks.reduce((a, b) => a + b[1], 0) / Math.max(1, A.kBlocks.length);
  A.lufsS = -0.691 + 10 * Math.log10(ms3 + 1e-12);
  if (A.lufsS > -70) { A._lI = (A._lI || 0) + ms3; A._lIn = (A._lIn || 0) + 1; A.lufsI = -0.691 + 10 * Math.log10(A._lI / A._lIn); }
  // bands
  for (const [name, f0, f1] of A.bandDefs) { let e = 0; const b0 = binOf(f0), b1 = binOf(f1); for (let i = b0; i <= b1; i++) e += A.spec[i] * A.spec[i]; A.bands[name] = Math.sqrt(e / (b1 - b0 + 1)); }
  let cw = 0, ct = 0; for (let i = 1; i < N; i++) { cw += A.spec[i] * i; ct += A.spec[i]; } A.specCentroid = ct ? A.freqOf(cw / ct) : 0;
  A.levelHist.push([A.t, A.rmsDb]); if (A.levelHist.length > 600) A.levelHist.shift();
  // onsets: from the audio-thread worklet when available (10 ms accuracy, frame-rate independent)
  A.newHits = []; A.bigHit = false;
  if (A.useWorklet) {
    const pend = A.pending.sort((a, b) => a.t - b.t); A.pending = [];
    for (const h of pend) { A.hitCount++; A.bandCount[h.band]++; const hit = { no: A.hitCount, t: h.t, band: h.band, db: h.db, strength: h.strength, bar: 0, beat: 0, sub: 0 }; A.posOf(hit); A.hits.push(hit); A.newHits.push(hit); A.lastHit[h.band] = h.t; }
    if (A.hits.length > 400) A.hits.splice(0, A.hits.length - 400);
    if (A.pendingBig && A.t - (A.lastBig || -9) > 0.35) { A.bigHit = true; A.lastBig = A.t; } A.pendingBig = false;
    let fa = 0; for (const band in A.hitBands) { const [f0, f1] = A.hitBands[band]; const b0 = binOf(f0), b1 = binOf(f1); let fl = 0; for (let i = b0; i <= b1; i++) { const d = Math.log1p(A.spec[i] * 1000) - Math.log1p(A.prevSpec[i] * 1000); if (d > 0) fl += d; } fl /= (b1 - b0 + 1); A.flux[band] = fl; fa += fl; } A.flux.ALL = fa;
  } else {
  let allFlux = 0;
  for (const band in A.hitBands) {
    const [f0, f1] = A.hitBands[band]; const b0 = binOf(f0), b1 = binOf(f1); let fl = 0;
    for (let i = b0; i <= b1; i++) { const d = Math.log1p(A.spec[i] * 1000) - Math.log1p(A.prevSpec[i] * 1000); if (d > 0) fl += d; }
    fl /= (b1 - b0 + 1); allFlux += fl; A.flux[band] = fl;
    const h = A.fluxHist[band]; h.push(fl); if (h.length > 90) h.shift();
    const thr = median(h) * 1.6 + 0.012 + (band === 'HIGH' ? 0.006 : 0);
    const minGap = band === 'LOW' ? 0.17 : 0.07;
    if (fl > thr && A.t - A.lastHit[band] > minGap && A.rmsDb > -55) {
      A.lastHit[band] = A.t; A.hitCount++; A.bandCount[band]++;
      const b = binOf(f0), e = binOf(f1); let mx = -200; for (let i = b; i <= e; i++) mx = Math.max(mx, A.specDb[i]);
      // dB relative to this band's recent loudest hit (reference ledger shows ~0 … -10 dB)
      A.bandRef = A.bandRef || {}; const ref = A.bandRef[band] = Math.max(mx, (A.bandRef[band] ?? mx) - 0.02);
      const hit = { no: A.hitCount, t: A.t, band, db: Math.max(-12, Math.min(0, mx - ref)), strength: fl / (thr || 1), bar: 0, beat: 0, sub: 0 };
      A.posOf(hit); A.hits.push(hit); A.newHits.push(hit); if (A.hits.length > 400) A.hits.shift();
    }
  }
  A.flux.ALL = allFlux; const ha = A.fluxHist.ALL; ha.push(allFlux); if (ha.length > 120) ha.shift();
  if (allFlux > median(ha) * 3 + 0.06 && A.t - (A.lastBig || -9) > 0.35 && A.rmsDb > -40) { A.bigHit = true; A.lastBig = A.t; }
  A.envAll.push([A.t, allFlux]); while (A.envAll.length && A.t - A.envAll[0][0] > 8) A.envAll.shift();
  }
  // beat clock
  const period = 60 / A.bpm; const beatPos = (A.t - A.beatPhase0) / period;
  const beatIdx = Math.floor(beatPos); A.beatFrac = beatPos - beatIdx;
  A.beatTick = beatIdx !== A.lastBeatIdx; A.lastBeatIdx = beatIdx;
  const barIdx = Math.floor(beatIdx / 4); A.barTick = barIdx !== A.lastBarIdx; A.lastBarIdx = barIdx;
  A.bar = Math.max(1, barIdx + 1); A.beat = ((beatIdx % 4) + 4) % 4 + 1; A.sub = Math.floor(A.beatFrac * 4) + 1; A.barFrac = (((beatPos / 4) % 1) + 1) % 1;
  // chroma + key
  const ch = new Array(12).fill(0);
  for (let i = binOf(55); i <= binOf(2000); i++) { const f = A.freqOf(i); const m = 69 + 12 * Math.log2(f / 440); const pc = ((Math.round(m) % 12) + 12) % 12; ch[pc] += A.spec[i] * A.spec[i]; }
  const cm = Math.max(...ch) || 1; for (let i = 0; i < 12; i++) { A.chroma[i] = ch[i] / cm; A.chromaLong[i] = A.chromaLong[i] * 0.995 + A.chroma[i] * 0.005 * (A.rmsDb > -50 ? 1 : 0); }
  A._keyTimer = (A._keyTimer || 0) + A.dt; if (A._keyTimer > 1) { A._keyTimer = 0; A.estimateKey(); }
  A.trackNotes();
};

A.posOf = (hit) => { const period = 60 / A.bpm; const bp = (hit.t - A.beatPhase0) / period; const bi = Math.floor(bp); hit.bar = Math.max(1, Math.floor(bi / 4) + 1); hit.beat = ((bi % 4) + 4) % 4 + 1; hit.sub = Math.floor((bp - bi) * 4) + 1; return hit; };

A.estimateTempo = () => {
  // resample envelope to 100 Hz
  const e = A.envAll; const tStart = e[0][0], tEnd = e[e.length - 1][0]; const n = Math.floor((tEnd - tStart) * 100); if (n < 200) return;
  const x = new Float32Array(n); let j = 0; for (let i = 0; i < n; i++) { const t = tStart + i / 100; while (j < e.length - 1 && e[j + 1][0] < t) j++; x[i] = e[j][1]; }
  const mean = x.reduce((a, b) => a + b, 0) / n; for (let i = 0; i < n; i++) x[i] = Math.max(0, x[i] - mean);
  let best = 0, bestLag = 0; const scores = [];
  for (let lag = 33; lag <= 86; lag++) { // 70..180 BPM
    let s = 0; for (let i = 0; i + lag < n; i++) s += x[i] * x[i + lag];
    for (let i = 0; i + 2 * lag < n; i++) s += 0.5 * x[i] * x[i + 2 * lag];
    const bpm = 6000 / lag; const w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2)); s *= w; scores.push(s);
    if (s > best) { best = s; bestLag = lag; }
  }
  if (!bestLag) return;
  const sm = scores.reduce((a, b) => a + b, 0) / scores.length; A.bpmConf = best / (sm || 1);
  const newBpm = 6000 / bestLag;
  if (A.bpmConf > 1.3) A.bpm = Math.abs(newBpm - A.bpm) < 3 ? A.bpm * 0.8 + newBpm * 0.2 : (A._bpmCand === Math.round(newBpm) ? newBpm : A.bpm), A._bpmCand = Math.round(newBpm);
  // phase: circular mean of strong LOW hits
  const period = 60 / A.bpm; let cx = 0, cy = 0;
  A.hits.filter(h => h.band === 'LOW' && A.t - h.t < 8).forEach(h => { const a = 2 * Math.PI * (h.t / period); cx += Math.cos(a) * h.strength; cy += Math.sin(a) * h.strength; });
  if (cx || cy) { const ph = Math.atan2(cy, cx) / (2 * Math.PI) * period; let target = ph; // keep bar alignment stable: shift by whole beats toward previous
    const prev = A.beatPhase0; const k = Math.round((prev - target) / period); target += k * period; A.beatPhase0 = prev + (target - prev) * 0.5; }
};

A.estimateKey = () => {
  let best = -9, name = '—';
  const c = A.chromaLong; const cmn = c.reduce((a, b) => a + b, 0) / 12; if (cmn < 1e-4) return;
  const corr = (p, r) => { const pm = p.reduce((a, b) => a + b, 0) / 12; let num = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { const a = c[(i + r) % 12] - cmn, b = p[i] - pm; num += a * b; da += a * a; db += b * b; } return num / Math.sqrt(da * db || 1); };
  for (let r = 0; r < 12; r++) { const mj = corr(KS_MAJ, r), mn = corr(KS_MIN, r); if (mj > best) { best = mj; name = NOTE_NAMES[r] + ' major'; } if (mn > best) { best = mn; name = NOTE_NAMES[r] + ' minor'; } }
  A.key = name; A.keyConf = best;
};

// polyphonic-ish note tracker for the piano roll: spectral peaks 65-2100 Hz -> midi
A.findNotes = (specDb, rmsDb) => {
  const found = new Map(); const sd = specDb;
  if (rmsDb > -52) {
    const b0 = binOf(62), b1 = binOf(2100); const peaks = [];
    let mx = -200; for (let i = b0; i <= b1; i++) mx = Math.max(mx, sd[i]);
    for (let i = b0 + 1; i < b1; i++) { const v = sd[i]; if (v > sd[i - 1] && v >= sd[i + 1] && v > mx - 22) peaks.push([v, i]); }
    peaks.sort((a, b) => b[0] - a[0]);
    for (const [v, i] of peaks.slice(0, 6)) {
      // parabolic interpolation
      const a = sd[i - 1], b = sd[i], c = sd[i + 1]; const p = 0.5 * (a - c) / (a - 2 * b + c || 1);
      const f = A.freqOf(i + p); const m = Math.round(69 + 12 * Math.log2(f / 440));
      if (m < 36 || m > 96) continue;
      // suppress harmonics of a stronger lower note already found
      let harm = false; for (const k of found.keys()) { const d = m - k; if (d === 12 || d === 19 || d === 24) harm = true; }
      if (!harm && !found.has(m)) found.set(m, (v - (mx - 22)) / 22);
      if (found.size >= 4) break;
    }
  }
  return found;
};
A.trackNotes = () => {
  const found = A.findNotes(A.specDb, A.rmsDb);
  if (A.anF) { // lookahead ear: notes stamped `look` seconds ahead of the (delayed) song time
    A.anF.getFloatFrequencyData(A.specF); A.anF.getFloatTimeDomainData(A.waveF); let s2 = 0; for (let i = 0; i < A.waveF.length; i++) s2 += A.waveF[i] * A.waveF[i];
    const ff = A.findNotes(A.specF, 20 * Math.log10(Math.sqrt(s2 / A.waveF.length) + 1e-9)), tf = A.t + A.look;
    for (const [m, vel] of ff) { const n = A.futActive.get(m); if (!n) { const nn = { midi: m, t0: tf, t1: tf, vel }; A.futActive.set(m, nn); A.futNotes.push(nn); } else { n.t1 = tf; n.vel = Math.max(n.vel, vel); A.futMaxDur = Math.max(A.futMaxDur, n.t1 - n.t0); } }
    for (const [m, n] of [...A.futActive]) if (!ff.has(m) && tf - n.t1 > 0.06) { A.futActive.delete(m); if (n.t1 - n.t0 < 0.05) { const k = A.futNotes.lastIndexOf(n); if (k >= 0) A.futNotes.splice(k, 1); } else n.t1 += 1 / 60; }
    while (A.futNotes.length && A.t - A.futNotes[0].t1 > 40) A.futNotes.shift();
  }
  for (const [m, vel] of found) { if (!A.activeNotes.has(m)) { const n = { midi: m, t0: A.t, t1: A.t, vel }; A.activeNotes.set(m, n); A.notes.push(n); } else { const n = A.activeNotes.get(m); n.t1 = A.t; n.vel = Math.max(n.vel, vel); } }
  for (const [m, n] of [...A.activeNotes]) { if (!found.has(m)) { if (A.t - n.t1 > 0.06) A.activeNotes.delete(m); } }
  // drop blips & old notes
  while (A.notes.length && A.t - A.notes[0].t1 > 30) A.notes.shift();
  if (A.notes.length > 1500) A.notes.splice(0, A.notes.length - 1500);
};
A.visibleNotes = (tFrom, tTo) => A.notes.filter(n => n.t1 >= tFrom && n.t0 <= tTo && (n.t1 - n.t0 > 0.05 || A.activeNotes.get(n.midi) === n));

// ---- demo signal: lets the app animate with no music (synth loop in the page) ----
A.startDemo = async () => {
  A.ensureCtx(); A.stop();
  const ctx = A.ctx; const out = ctx.createGain(); out.gain.value = 0.5; const bus = ctx.createGain();
  bus.connect(out); await A.buildGraph(out); out.connect(ctx.destination);
  const bpm = 107, beat = 60 / bpm; const start = ctx.currentTime + 0.1; const prog = [[56, 59, 63], [52, 56, 59], [54, 57, 61], [49, 52, 56]];
  A.demoNodes = [];
  const sched = (k) => {
    const t = start + k * beat;
    // kick
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.3);
    // hat on offbeat
    const nb = ctx.createBuffer(1, 2048, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < 2048; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 2048);
    const ns = ctx.createBufferSource(); ns.buffer = nb; const hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 7000; const hg = ctx.createGain(); hg.gain.value = 0.25; ns.connect(hf); hf.connect(hg); hg.connect(bus); ns.start(t + beat / 2);
    // piano-ish chord every 2 beats + melody
    if (k % 2 === 0) { const ch = prog[Math.floor(k / 8) % 4]; ch.forEach(m => { const po = ctx.createOscillator(); po.type = 'triangle'; po.frequency.value = 440 * Math.pow(2, (m - 69) / 12); const pg = ctx.createGain(); pg.gain.setValueAtTime(0.12, t); pg.gain.exponentialRampToValueAtTime(0.001, t + beat * 1.9); po.connect(pg); pg.connect(bus); po.start(t); po.stop(t + beat * 2); }); }
    const mel = [75, 73, 71, 68, 70, 71, 73, 75][k % 8] + (k % 16 >= 8 ? 0 : 0); if (k % 1 === 0 && Math.random() > 0.25) { const mo = ctx.createOscillator(); mo.type = 'sine'; mo.frequency.value = 440 * Math.pow(2, (mel - 69) / 12); const mg = ctx.createGain(); mg.gain.setValueAtTime(0.1, t + beat / 4); mg.gain.exponentialRampToValueAtTime(0.001, t + beat); mo.connect(mg); mg.connect(bus); mo.start(t + beat / 4); mo.stop(t + beat); }
  };
  let k = 0; A.demoTimer = setInterval(() => { while (start + k * beat < ctx.currentTime + 0.5) sched(k++); }, 100);
  A.stream = { getTracks: () => [{ stop: () => { clearInterval(A.demoTimer); out.disconnect(); } }] };
  A.sourceKind = 'demo'; A.reset(); A.running = true;
};
