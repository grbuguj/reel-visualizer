function __kit(){
// REEL ANALYSIS KIT — paste whole file into javascript_tool on https://www.instagram.com/reel/<ID>/embed/
// Then call:  await K.load()            -> {dur,w,h,fps}  (needs page to have a <video>; wait ~2.5s after navigate)
//             await K.sheet(times,[sx,sy,sw,sh])  -> draws crops of those times side by side into overlay (screenshot after)
//             await K.view(t,[sx,sy,sw,sh])       -> one crop, as large as fits (screenshot after)
//             await K.boxes(t)        -> panel border segments (H/V) in 720x1280 coords
//             await K.colors(t,[x0,y0,x1,y1])     -> dominant colours in a region
//             K.startMetrics()        -> runs per-frame + 10ms audio analysis in background; poll K.M.i / K.M.done
//             K.summary()             -> cuts, flashes, motion-audio correlation by lag, onset stats, per-region activity timeline
//             K.regionActivity([x0,y0,x1,y1]) -> per-frame motion inside a region (sec, value) list, compressed to events
//             K.hide() / K.show()     -> toggle overlay
window.K = (() => {
  const K = {};
  const W = 720, H = 1280;
  K.load = async () => {
    const vid = document.querySelector('video');
    if (!vid) return { noVideo: true };
    const src = vid.currentSrc || vid.src;
    K.src = src;
    const mk = async () => { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.preload = 'auto'; v.src = src; await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j('video error'); setTimeout(() => j('timeout'), 20000); }); return v; };
    K.v = await mk(); K.v2 = await mk();
    // fps
    const v = K.v; v.currentTime = Math.min(2, v.duration / 3); await new Promise(r => v.onseeked = r);
    const ts = [];
    await new Promise(res => { const cb = (n, m) => { ts.push(m.mediaTime); if (ts.length < 25) v.requestVideoFrameCallback(cb); else { v.pause(); res(); } }; v.requestVideoFrameCallback(cb); v.play(); setTimeout(() => { v.pause(); res(); }, 6000); });
    const d = ts.slice(1).map((t, i) => t - ts[i]).filter(x => x > 0.005);
    K.fps = d.length ? Math.round(10 / (d.reduce((a, b) => a + b) / d.length)) / 10 : 30;
    try { const buf = await (await fetch(src)).arrayBuffer(); K.ab = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(buf); } catch (e) { K.audioErr = String(e); }
    K.overlay();
    return { dur: +K.v.duration.toFixed(3), w: K.v.videoWidth, h: K.v.videoHeight, fps: K.fps, audio: K.ab ? +K.ab.duration.toFixed(2) : K.audioErr };
  };
  K.overlay = () => {
    let o = document.getElementById('kov');
    if (!o) { o = document.createElement('canvas'); o.id = 'kov'; document.body.appendChild(o); }
    o.width = 800; o.height = Math.round(800 * innerHeight / innerWidth);
    o.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;background:#000;width:${innerWidth}px;height:${innerHeight}px`;
    K.o = o; K.ox = o.getContext('2d'); return o;
  };
  K.hide = () => { K.o.style.display = 'none'; }; K.show = () => { K.o.style.display = 'block'; };
  const seek = async (v, t) => { v.currentTime = Math.max(0, Math.min(t, v.duration - 0.01)); await new Promise(r => v.onseeked = r); };
  K.view = async (t, r = [0, 0, W, H]) => {
    const [sx, sy, sw, sh] = r; await seek(K.v2, t); const x = K.ox, OW = K.o.width, OH = K.o.height;
    x.fillStyle = '#000'; x.fillRect(0, 0, OW, OH); const s = Math.min(OW / sw, (OH - 14) / sh);
    x.drawImage(K.v2, sx, sy, sw, sh, 0, 14, sw * s, sh * s); x.fillStyle = '#f33'; x.font = '12px monospace'; x.fillText(`t=${t} rect=${r}`, 4, 11); K.show(); return 'ok';
  };
  K.sheet = async (times, r = [0, 0, W, H]) => {
    const [sx, sy, sw, sh] = r; const x = K.ox, OW = K.o.width, OH = K.o.height; x.fillStyle = '#000'; x.fillRect(0, 0, OW, OH);
    const n = times.length; let best = null;
    for (let rows = 1; rows <= n; rows++) { const cols = Math.ceil(n / rows); const s = Math.min(OW / cols / sw, (OH / rows - 14) / sh); if (!best || s > best.s) best = { rows, cols, s }; }
    for (let i = 0; i < n; i++) { const c = i % best.cols, rr = Math.floor(i / best.cols); const cw = OW / best.cols, ch = OH / best.rows; await seek(K.v2, times[i]); x.drawImage(K.v2, sx, sy, sw, sh, c * cw, rr * ch + 14, sw * best.s, sh * best.s); x.fillStyle = '#f33'; x.font = '12px monospace'; x.fillText('t=' + times[i], c * cw + 3, rr * ch + 11); }
    K.show(); return 'ok';
  };
  const grab = async (t) => { await seek(K.v2, t); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(K.v2, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
  K.boxes = async (t = 0.05) => {
    const d = await grab(t); const L = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    const sH = [], sV = [];
    for (let y = 3; y < H - 3; y++) { let run = 0, st = 0; for (let x = 0; x <= W; x++) { let ok = false; if (x < W) { const l = L(y * W + x); const ref = (L((y - 3) * W + x) + L((y + 3) * W + x)) / 2; ok = Math.abs(ref - l) > 5; } if (ok) { if (!run) st = x; run++; } else { if (run >= 90) sH.push([y, st, st + run]); run = 0; } } }
    for (let x = 3; x < W - 3; x++) { let run = 0, st = 0; for (let y = 0; y <= H; y++) { let ok = false; if (y < H) { const l = L(y * W + x); const ref = (L(y * W + x - 3) + L(y * W + x + 3)) / 2; ok = Math.abs(ref - l) > 5; } if (ok) { if (!run) st = y; run++; } else { if (run >= 90) sV.push([x, st, st + run]); run = 0; } } }
    const merge = s => { const out = []; s.forEach(a => { const p = out[out.length - 1]; if (p && a[0] - p[0] <= 2 && Math.abs(a[1] - p[1]) < 8) return; out.push(a); }); return out; };
    const bg = (() => { const h = {}; for (let i = 0; i < W * H; i += 7) { const k = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => Math.round(v / 4) * 4).join(','); h[k] = (h[k] || 0) + 1; } return Object.entries(h).sort((a, b) => b[1] - a[1])[0][0]; })();
    // only keep long-ish segments to suppress grid lines inside panels: report all, caller judges
    return { bg, H: merge(sH).filter(s => s[2] - s[1] >= 90), V: merge(sV).filter(s => s[2] - s[1] >= 90) };
  };
  K.colors = async (t, [x0, y0, x1, y1]) => {
    const d = await grab(t); const m = {};
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; const k = [d[i], d[i + 1], d[i + 2]].map(v => Math.min(255, Math.round(v / 12) * 12).toString(16).padStart(2, '0')).join(''); m[k] = (m[k] || 0) + 1; }
    const tot = (x1 - x0) * (y1 - y0); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => ['#' + k, +(n / tot * 100).toFixed(1) + '%']);
  };
  // ---------- metrics ----------
  K.M = { done: false, i: 0 };
  K.startMetrics = () => {
    K.M = { done: false, i: 0 };
    (async () => {
      const v = K.v, fps = K.fps || 30, GW = 90, GH = 160, C = 6, R = 10;
      const c = document.createElement('canvas'); c.width = GW; c.height = GH; const x = c.getContext('2d', { willReadFrequently: true });
      const N = Math.floor(v.duration * fps); let prev = null; const F = [];
      for (let i = 0; i < N; i++) {
        await seek(v, (i + 0.5) / fps); x.drawImage(v, 0, 0, GW, GH); const d = x.getImageData(0, 0, GW, GH).data; const g = new Float32Array(GW * GH); let br = 0;
        for (let p = 0; p < GW * GH; p++) { g[p] = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 3; br += g[p]; }
        const cells = new Array(C * R).fill(0); let tot = 0;
        if (prev) for (let y = 0; y < GH; y++) for (let xx = 0; xx < GW; xx++) { const p = y * GW + xx; const df = Math.abs(g[p] - prev[p]); tot += df; cells[Math.floor(y / (GH / R)) * C + Math.floor(xx / (GW / C))] += df; }
        F.push({ t: +(i / fps).toFixed(3), diff: +(tot / (GW * GH)).toFixed(2), br: +(br / (GW * GH)).toFixed(1), g: prev ? null : null, cells: cells.map(z => +(z / (GW * GH / (C * R))).toFixed(1)) });
        K._lastG = g; prev = g; K.M.i = i; K.M.N = N;
      }
      K.M.F = F;
      if (K.ab) {
        const ab = K.ab, sr = ab.sampleRate;
        const band = async (type, f, q) => { const oc = new OfflineAudioContext(1, ab.length, sr); const s = oc.createBufferSource(); s.buffer = ab; let n = s; if (type) { const b = oc.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; s.connect(b); n = b; } n.connect(oc.destination); s.start(); const r = await oc.startRendering(); const ch = r.getChannelData(0); const hop = Math.round(sr / 100); const out = []; for (let k = 0; k * hop < ch.length; k++) { let s2 = 0; for (let j = k * hop; j < Math.min((k + 1) * hop, ch.length); j++) s2 += ch[j] * ch[j]; out.push(Math.sqrt(s2 / hop)); } return out; };
        K.M.rms = await band(null); K.M.low = await band('lowpass', 150); K.M.mid = await band('bandpass', 1000, 0.7); K.M.high = await band('highpass', 5000);
      }
      K.M.done = true;
    })().catch(e => K.M.err = String(e));
    return 'started';
  };
  const corr = (a, b, lag) => { let n = 0, sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0; for (let i = Math.max(0, -lag); i < a.length && i + lag < b.length; i++) { const x = a[i], y = b[i + lag]; n++; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; } const den = Math.sqrt((saa - sa * sa / n) * (sbb - sb * sb / n)); return den ? (sab - sa * sb / n) / den : 0; };
  const onsets = (a, k = 0.5, gap = 8) => { const s = [...a].sort((x, y) => x - y); const med = s[Math.floor(s.length / 2)] || 1e-6; const out = []; for (let i = 3; i < a.length - 1; i++) { const fl = a[i] - Math.max(a[i - 1], a[i - 2], a[i - 3]); if (fl > med * k && a[i] >= a[i + 1]) { if (!out.length || i - out[out.length - 1] > gap) out.push(i); } } return out; };
  K.summary = () => {
    const M = K.M; if (!M.done) return { notDone: true, i: M.i, N: M.N, err: M.err };
    const F = M.F, diffs = F.map(f => f.diff), s = [...diffs].sort((a, b) => a - b), q = p => s[Math.floor(s.length * p)];
    const brs = F.map(f => f.br), bs = [...brs].sort((a, b) => a - b), bmed = bs[Math.floor(bs.length / 2)];
    const cuts = F.filter((f, i) => i > 0 && f.diff > Math.max(q(0.5) * 6, 12)).map(f => [f.t, f.diff]);
    const flashes = []; let run = null;
    F.forEach(f => { const dev = f.br - bmed; if (Math.abs(dev) > 10) { if (!run) run = { start: f.t, n: 0, kind: dev < 0 ? 'darker' : 'brighter', peak: dev }; run.n++; if (Math.abs(dev) > Math.abs(run.peak)) run.peak = dev; } else if (run) { flashes.push(run); run = null; } }); if (run) flashes.push(run);
    const out = { frames: F.length, fps: K.fps, diff: { p50: q(0.5), p90: q(0.9), p99: q(0.99), max: s[s.length - 1] }, brightnessMedian: bmed, cuts: cuts.slice(0, 40), flashes: flashes.map(f => ({ start: f.start, frames: f.n, ms: Math.round(f.n * 1000 / K.fps), kind: f.kind, peak: +f.peak.toFixed(1) })) };
    if (M.rms) {
      const fr = b => F.map(f => M[b][Math.round(f.t * 100)] || 0);
      out.motionAudioCorr = {}; for (const b of ['rms', 'low', 'mid', 'high']) { const a = fr(b); out.motionAudioCorr[b] = [-3, -2, -1, 0, 1, 2, 3, 4].map(l => [l, +corr(a, diffs, l).toFixed(3)]); }
      for (const b of ['low', 'mid', 'high', 'rms']) { const o = onsets(M[b]); out['onsets_' + b] = { n: o.length, perSec: +(o.length / (M[b].length / 100)).toFixed(2), first: o.slice(0, 12).map(k => k / 100) }; }
      const lo = onsets(M.low); const ioi = lo.slice(1).map((k, i) => k - lo[i]); const h = {}; ioi.forEach(x => { if (x >= 15 && x <= 150) h[x] = (h[x] || 0) + 1; });
      // tempo via autocorr of low+rms flux
      const fl = M.rms.map((v, i) => i ? Math.max(0, v - M.rms[i - 1]) : 0); let best = null; for (let lag = 25; lag <= 100; lag++) { let sum = 0; for (let i = 0; i + lag < fl.length; i++) sum += fl[i] * fl[i + lag]; if (!best || sum > best.sum) best = { lag, sum }; }
      out.tempo = { autocorrLag10ms: best.lag, bpmCandidate: +(6000 / best.lag).toFixed(1), lowIOItop: Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 6) };
      // first audio onset & first visual change
      const firstAud = (onsets(M.rms)[0] || 0) / 100; const firstVis = (F.find(f => f.diff > q(0.5) * 2) || {}).t; out.firstAudioOnset = firstAud; out.firstBigVisual = firstVis;
      // flashes vs nearest preceding audio onset
      const ro = onsets(M.rms, 0.3, 4).map(k => k / 100); out.flashes.forEach(f => { const prevOn = ro.filter(t => t <= f.start + 0.02).pop(); f.audioOnset = prevOn; f.delayMs = prevOn != null ? Math.round((f.start - prevOn) * 1000) : null; });
    }
    // region activity map: mean motion per 6x10 cell (720/6=120px wide, 1280/10=128px tall)
    const cm = new Array(60).fill(0); F.forEach(f => f.cells.forEach((v, i) => cm[i] += v)); out.cellMeanGrid_6x10 = []; for (let r = 0; r < 10; r++) out.cellMeanGrid_6x10.push(cm.slice(r * 6, r * 6 + 6).map(v => +(v / F.length).toFixed(1)).join(' '));
    // activity timeline in 1s buckets
    const sec = {}; F.forEach(f => { const k = Math.floor(f.t); sec[k] = (sec[k] || 0) + f.diff; }); out.motionPerSecond = Object.values(sec).map(v => +(v / K.fps).toFixed(1));
    return out;
  };
  K.regionActivity = async ([x0, y0, x1, y1], step = 1) => {
    // full-res motion inside a region, sampled every `step` frames (uses v2)
    const fps = K.fps || 30, N = Math.floor(K.v2.duration * fps); const c = document.createElement('canvas'); const w = Math.max(8, Math.round((x1 - x0) / 4)), h = Math.max(8, Math.round((y1 - y0) / 4)); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); let prev = null; const out = [];
    for (let i = 0; i < N; i += step) { await seek(K.v2, (i + 0.5) / fps); x.drawImage(K.v2, x0, y0, x1 - x0, y1 - y0, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let tot = 0; const g = new Float32Array(w * h); for (let p = 0; p < w * h; p++) { g[p] = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 3; if (prev) tot += Math.abs(g[p] - prev[p]); } prev = g; out.push([+(i / fps).toFixed(3), +(tot / (w * h)).toFixed(2)]); }
    const vals = out.map(o => o[1]).sort((a, b) => a - b); const med = vals[Math.floor(vals.length / 2)];
    return { median: med, p95: vals[Math.floor(vals.length * 0.95)], spikes: out.filter(o => o[1] > Math.max(med * 3, 3)).slice(0, 60) };
  };
  return K;
})();
'K ready';

}
localStorage.KIT='('+__kit.toString()+')()';__kit();'stored '+localStorage.KIT.length