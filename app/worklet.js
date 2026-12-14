// Onset detector on the audio thread: 10 ms hops, 3 bands (LOW/MID/HIGH) + broadband.
// Posts {type:'hit', t, band, db, strength} with t = audio-clock seconds at the hop start, and
// {type:'env', t0, hop, data:[[low,mid,high,all]...]} batches for tempo estimation.
class Biquad {
  constructor(type, f, q, sr) {
    const w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    else { b0 = a; b1 = 0; b2 = -a; } // band-pass, constant 0 dB peak
    a0 = 1 + a; a1 = -2 * c; a2 = 1 - a;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; this.x1 = this.x2 = this.y1 = this.y2 = 0;
  }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const BANDS = ['LOW', 'MID', 'HIGH'];
class OnsetProc extends AudioWorkletProcessor {
  constructor() {
    super();
    const sr = sampleRate; this.hop = Math.round(sr / 100);
    this.f = [[new Biquad('lp', 150, 0.707, sr), new Biquad('lp', 150, 0.707, sr)],
              [new Biquad('bp', 700, 0.6, sr)],
              [new Biquad('hp', 2500, 0.707, sr), new Biquad('hp', 2500, 0.707, sr)]];
    this.acc = [0, 0, 0, 0]; this.n = 0; this.hopStart = currentTime;
    this.hist = [[], [], [], []];   // recent log-energies (for flux reference)
    this.fluxHist = [[], [], [], []]; // recent flux values (for adaptive threshold, ~1.5 s)
    this.last = [-9, -9, -9, -9]; this.ref = [-60, -60, -60, -60];
    this.envBuf = []; this.envT0 = null;
    this.minGap = [0.17, 0.07, 0.06, 0.3];
    this.k = [1.5, 1.6, 1.7, 2.6];
    this.port.onmessage = e => { if (e.data && e.data.sens) { const s = e.data.sens; this.k = [1.5, 1.6, 1.7, 2.6].map(v => v * s); } };
  }
  static median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }
  process(inputs) {
    const inp = inputs[0]; if (!inp || !inp.length) return true;
    const L = inp[0], R = inp[1] || inp[0]; const N = L.length;
    for (let i = 0; i < N; i++) {
      if (this.n === 0) this.hopStart = currentTime + i / sampleRate;
      const x = (L[i] + R[i]) * 0.5;
      let y = x; for (const b of this.f[0]) y = b.run(y); this.acc[0] += y * y;
      y = this.f[1][0].run(x); this.acc[1] += y * y;
      y = x; for (const b of this.f[2]) y = b.run(y); this.acc[2] += y * y;
      this.acc[3] += x * x;
      if (++this.n >= this.hop) { this.endHop(); this.n = 0; this.acc = [0, 0, 0, 0]; }
    }
    return true;
  }
  endHop() {
    const t = this.hopStart; const fl = [];
    for (let b = 0; b < 4; b++) {
      const e = Math.sqrt(this.acc[b] / this.hop); const db = 20 * Math.log10(e + 1e-9);
      const h = this.hist[b]; const prevMax = h.length ? Math.max(...h.slice(-3)) : db; h.push(db); if (h.length > 4) h.shift();
      const flux = Math.max(0, db - prevMax); fl.push(flux);
      const fh = this.fluxHist[b]; fh.push(flux); if (fh.length > 150) fh.shift();
      this.ref[b] = Math.max(db, this.ref[b] - 0.004); // slowly decaying loudest level of this band
      const thr = OnsetProc.median(fh) * this.k[b] + 2.2 + (b === 3 ? 2 : 0);
      if (flux > thr && db > -62 && t - this.last[b] > this.minGap[b]) {
        this.last[b] = t;
        if (b < 3) this.port.postMessage({ type: 'hit', t, band: BANDS[b], db: Math.max(-12, db - this.ref[b]), strength: flux / thr });
        else this.port.postMessage({ type: 'big', t, strength: flux / thr });
      }
    }
    if (this.envT0 === null) this.envT0 = t;
    this.envBuf.push(fl);
    if (this.envBuf.length >= 10) { this.port.postMessage({ type: 'env', t0: this.envT0, hop: this.hop / sampleRate, data: this.envBuf }); this.envBuf = []; this.envT0 = null; }
  }
}
registerProcessor('onset-proc', OnsetProc);
