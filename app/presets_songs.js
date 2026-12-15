// Song presets. Images are original mood art drawn in code (moodimg.js, "gen:" sources) —
// drop the real album cover / your photos onto the photo panel to add them (they go after the mood images).
// Lyrics are left for the user to paste (가사 칸) — song lyrics are not bundled.
Object.assign(PRESETS, {
  // wave to earth — 사랑으로 (love.) · album "0.1 flaws and all." (2023)
  // mood: soft, dreamy, warm and a little melancholic; feelings that drift instead of crash → slow 2-bar image changes,
  // low glitch, soft blue / peach dusk palette, cream background, gentle ridges instead of hard flashes.
  '노래 · wave to earth — 사랑으로 (love.)': { bg: '#efeae0', sections: [
    ['header', 44, 70, 632, 52, { brand: 'wave to earth', title: '사랑으로 (love.)', showBpm: true }],
    ['photo', 44, 138, 400, 560, {
      srcs: ['gen:wte-dusk-sea', 'gen:wte-clouds', 'gen:wte-window', 'gen:wte-tide', 'gen:wte-bokeh'],
      advance: '2마디', hold: 1.5, modes: '원본', duoColor: '#9db8d6', glitch: 0.2,
      fxStair: true, fxSlice: true, fxStrips: false, fxSmear: true, fxBlocks: false, fxRgb: false, fxScan: true, fxInk: false,
      cards: 'love. | 사랑으로\n0.1 flaws and all. | wave to earth\nwith love, slowly | wall', cardEvery: 3,
      flash: true, flashColor: '#5d7aa3', bigWord: '사랑으로', order: '랜덤', bigWordMode: '시작할 때 (제목)', bigWordDir: '세로', bigX: 0.78, bigY: 0.08, lyrics: '', lyricSize: 24, lyricColor: '#fffaf0', typing: true, strike: false, zoomPulse: 0.01 }],
    ['textStorm', 456, 138, 220, 560, { lyrics: '', lyricOrder: '순서대로', lyricUnit: '줄', lyricEvery: '마디', lyricSize: 20, textScale: 1.6, noise: 0.25,
      words: 'love.\n0.1\nflaws and all\nT+{tc}\n{hz} Hz\nslow tide\nwarm noise\n사랑으로', src: 'gen:wte-clouds', imgFrom: 4, color: '#5d7aa3', flash: false, bigWord: '', boil: false }],
    ['pianoRoll', 44, 712, 632, 230, {}],
    ['specLine', 44, 956, 310, 190, { title: 'FIG. SPECTRUM / love.', color: '#2c3f63', ghost: '잔상 겹침' }],
    ['ridges', 366, 956, 310, 190, { title: 'FIG. HISTORY / TIDE', newest: '#f3a78a' }],
    ['playerBar', 44, 1160, 632, 30, {}],
  ] },
  // 검정치마 — Antifreeze · 1st album "201" (2008)
  // mood: a winter-night love song — snow, ice, a warm light against the cold; lo-fi, fuzzy indie guitar →
  // night/snow/ice/neon mood images in 1-bit / blue duotone, black title column, stereo scope, cold blue accents,
  // occasional strobe and inversion on strong hits.
  '노래 · 검정치마 — Antifreeze': { bg: '#d9dee6', sections: [
    ['header', 44, 70, 632, 52, { brand: '검정치마', title: 'Antifreeze', showBpm: true }],
    ['titleColumn', 44, 138, 120, 1010, { text: 'ANTIFREEZE', meta: '201 / 2008', bg: '#0b1020', color: '#e9edf5' }],
    ['photo', 176, 138, 500, 520, {
      srcs: ['gen:af-snow-night', 'gen:af-frost-window', 'gen:af-city-lights', 'gen:af-ice', 'gen:af-tv-room'],
      advance: 'LOW 타격', hold: 0.9, modes: '원본 위주', duoColor: '#8fb3ff', glitch: 0.55,
      fxStair: true, fxSlice: true, fxStrips: true, fxSmear: true, fxBlocks: false, fxRgb: true, fxScan: true, fxInk: true,
      cards: 'Antifreeze | 검정치마 / 201\n201 | 2008\nfrozen | wall\n얼지 않게 | antifreeze', cardEvery: 4,
      flash: true, flashColor: '#0b1020', bigWord: 'ANTIFREEZE', order: '랜덤', bigWordMode: '시작할 때 (제목)', bigWordDir: '가로', bigX: 0.5, bigY: 0.42, lyrics: '', lyricSize: 24, lyricColor: '#ffffff', typing: true, strike: true }],
    ['stereoScope', 176, 672, 240, 240, { dot: '#8fb3ff' }],
    ['ledger', 428, 672, 248, 240, { columns: '3열 (NO·TIME·BAND)', hl: '#3f6fd8' }],
    ['pianoRoll', 176, 926, 500, 222, {}],
    ['fx', 0, 0, 720, 1280, { invert: true, invertChance: 0.1, whiteout: false, strobe: true, collapse: false }],
  ] },
});
