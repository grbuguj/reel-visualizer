// One preset per analysed reel — rects measured from the reference (720x1280), see analysis/reels/<ID>.md
// Types that are not loaded are skipped by loadPreset.
const H = (x, y, w, h, title) => ['header', x, y, w, h, { brand: 'ORBIT', title }];
const LED = (x, y, w, h, n) => ['ledger', x, y, w, h, { columns: n === 2 ? '2열 (NO·BAND)' : n === 3 ? '3열 (NO·TIME·BAND)' : '5열 (NO·TIME·BAR·BAND·dB)' }];
Object.assign(PRESETS, {
  '릴스 · DgFWALUTqRa (ORBIT-A 3D 텍스트)': { bg: '#e8e6eb', sections: [
    H(44, 80, 632, 42, '곡 제목'), ['textStorm', 43, 137, 256, 864, {}], ['spectrograph', 313, 137, 115, 289, {}], LED(443, 137, 234, 289, 5),
    ['pianoRoll', 313, 441, 364, 352, {}], ['spectrumHalftone', 313, 809, 364, 192, {}], ['arcs', 107, 1017, 511, 128, {}]] },
  '릴스 · DgLBjOxzKAs (A2 세로 사진 전체)': { bg: '#e8e6eb', sections: [
    H(44, 80, 632, 42, '곡 제목'), ['photo', 43, 136, 256, 1017, {}], ['spectrumHalftone', 313, 137, 363, 224, { title: '03 FIG. SPECTRUM / HALFTONE' }],
    ['pianoRoll', 313, 377, 363, 448, {}], ['spectrograph', 313, 841, 145, 312, {}], LED(476, 838, 200, 316, 3)] },
  '릴스 · DgtHgczzxmo (A2 사진 + 파형 + 블롭)': { bg: '#e8e6eb', sections: [
    H(44, 85, 632, 37, '곡 제목'), ['photo', 40, 136, 292, 770, { modes: '흑백 1-bit' }], ['waveContour', 344, 136, 335, 242, {}],
    ['pianoRoll', 344, 392, 335, 416, {}], ['liquid', 56, 918, 276, 228, {}], ['history', 344, 822, 117, 323, { direction: '세로', title: 'FIG. HISTORY / BANDS' }], ['pianoRoll', 472, 822, 186, 325, {}]] },
  '릴스 · DgVAXtyT88P (A2 흑백 + 네트워크)': { bg: '#fcfcf0', sections: [
    H(43, 60, 634, 62, '곡 제목'), ['photo', 42, 134, 305, 868, { modes: '흑백 1-bit' }], ['network', 361, 134, 316, 274, {}],
    ['pianoRoll', 361, 422, 316, 386, {}], ['specLine', 361, 822, 316, 179, { ghost: '피크 유지', title: '' }], ['ridges', 75, 1015, 575, 130, {}]] },
  '릴스 · DgAPDotzqnp (ORBIT-B 와이드 + 콘솔)': { bg: '#e8e6eb', sections: [
    H(43, 95, 633, 28, '곡 제목'), ['photo', 42, 134, 434, 470, {}], ['waveContour', 493, 137, 183, 163, { title: '03 VISUAL', subtitle: 'FIG. WAVEFORM / CONTOUR', readout: 'AMP' }],
    ['spectrograph', 488, 310, 192, 292, {}], ['pianoRoll', 43, 614, 636, 258, {}], ['deepField', 44, 886, 364, 257, {}], ['polarDial', 445, 905, 225, 240, {}]] },
  '릴스 · Df_AO4nzUB2 (ORBIT-B 사진 2장)': { bg: '#e8e6eb', sections: [
    H(40, 85, 637, 38, '곡 제목'), ['photo', 41, 136, 452, 740, {}], ['spectrograph', 506, 136, 173, 258, {}], ['photo', 506, 409, 173, 467, { modes: '반전' }],
    ['pianoRoll', 43, 887, 636, 259, {}]] },
  '릴스 · Dgcn_R7zZAZ (B2 콜라주 + 블롭)': { bg: '#e8e6eb', sections: [
    H(43, 60, 634, 62, '곡 제목'), ['photo', 42, 134, 515, 676, {}], ['blob', 572, 134, 105, 371, { blobMode: 'cyanLiquid' }], LED(572, 519, 105, 291, 2),
    ['pianoRoll', 42, 822, 400, 330, {}], ['stereoScope', 459, 822, 218, 194, {}], ['specLine', 459, 1033, 218, 119, { title: '' }]] },
  '릴스 · DgkR374TLsX (ORBIT-C 스테레오)': { bg: '#e8e6eb', sections: [
    H(44, 85, 633, 37, '곡 제목'), ['photo', 40, 136, 405, 450, {}], ['stereoScope', 459, 136, 220, 319, {}], ['specLine', 459, 470, 220, 117, { title: '' }],
    LED(40, 598, 160, 305, 2), ['pianoRoll', 200, 598, 479, 305, {}], ['liquid', 42, 918, 306, 230, {}], ['bandEnv', 363, 918, 314, 229, { title: '' }]] },
  '릴스 · DgZwW7GTNtB (ORBIT-C 트래커)': { bg: '#e8e6eb', sections: [
    H(43, 60, 634, 62, '곡 제목'), ['photo', 42, 134, 434, 547, {}], LED(491, 134, 186, 322, 3), ['tracker', 491, 470, 186, 322, {}],
    ['ridges', 43, 694, 433, 98, { title: 'FIG. HISTORY / RIDGE' }], ['liquid', 42, 808, 144, 338, {}], ['pianoRoll', 203, 806, 474, 341, { title: '03 KEYS' }]] },
  '릴스 · Df8UwjnzxRq (ORBIT-C 크롬 블롭)': { bg: '#e8e6eb', sections: [
    H(43, 95, 633, 28, '곡 제목'), ['photo', 43, 134, 304, 644, {}], ['stereoScope', 363, 134, 143, 276, {}], LED(524, 134, 152, 276, 3),
    ['pianoRoll', 363, 422, 314, 356, { title: '02 PIANO' }], ['blob', 56, 790, 258, 195, { blobMode: 'chrome' }], ['specLine', 56, 998, 261, 152, { title: '07 PIANO' }],
    ['waveContour', 331, 790, 337, 95, {}], ['spectrograph', 331, 905, 76, 241, {}], ['polarDial', 427, 905, 237, 240, {}]] },
  '릴스 · DgMYqLlTohN (사진 + 블롭)': { bg: '#e8e6eb', sections: [
    H(44, 80, 632, 45, '곡 제목'), ['photo', 42, 137, 418, 640, {}], ['liquid', 475, 137, 204, 321, {}], LED(475, 474, 204, 303, 3),
    ['pianoRoll', 42, 793, 513, 359, {}], ['spectrograph', 570, 793, 109, 357, {}]] },
  '릴스 · DgQOutIzdIL (검은 타이틀 컬럼)': { bg: '#e8e6eb', sections: [
    H(44, 80, 632, 45, '곡 제목'), ['titleColumn', 42, 137, 226, 1016, { text: '消えないで', meta: "don't disappear." }], ['blob', 283, 137, 209, 257, { blobMode: 'halftoneDiamond' }], LED(508, 137, 169, 256, 3),
    ['pianoRoll', 283, 410, 394, 495, {}], ['stereoScope', 283, 921, 143, 232, {}], ['specLine', 444, 921, 233, 231, { title: '' }]] },
  '릴스 · DgR1Q8Tz9Oi (스펙트럼 상단 + 사진)': { bg: '#e8e6eb', sections: [
    H(44, 80, 632, 42, '곡 제목'), ['specLine', 44, 137, 478, 95, { title: '' }], ['waveContour', 539, 137, 138, 176, {}], ['photo', 42, 249, 482, 545, {}],
    ['spectrograph', 539, 332, 138, 462, {}], LED(44, 812, 116, 338, 3), ['pianoRoll', 184, 812, 495, 340, {}]] },
  '릴스 · DgO0vSUT8N_ (DAW + VORTEX)': { bg: '#e8e6eb', sections: [
    ['spectrumHalftone', 132, 88, 468, 237, {}], ['photo', 0, 355, 720, 450, { fxScan: false }], ['waveContour', 42, 880, 431, 260, {}], ['vortex', 490, 884, 185, 255, { title: 'FIG. STEREO / VORTEX' }]] },
  '릴스 · DgG1B1jRKve (와이드 사진 + 나선)': { bg: '#e8e6eb', sections: [
    H(44, 80, 633, 42, 'Untitled project'), ['photo', 42, 136, 635, 370, {}], LED(43, 521, 207, 400, 3), ['pianoRoll', 265, 521, 412, 336, {}],
    ['helix', 43, 938, 207, 214, {}], ['spectrumHalftone', 267, 873, 410, 127, {}], ['arcs', 267, 1018, 410, 134, {}]] },
  '릴스 · Dgunw32z6-T (영상 + 스텝)': { bg: '#e8e6eb', sections: [
    H(44, 88, 632, 35, '곡 제목'), ['photo', 42, 136, 432, 392, {}], LED(490, 138, 186, 388, 3), ['pianoRoll', 40, 537, 637, 255, {}],
    ['history', 42, 806, 635, 86, {}], ['stepSeq', 40, 903, 370, 244, {}], ['blob', 427, 903, 250, 244, { blobMode: 'diamondTerrain' }]] },
  '릴스 · DgBydYST3qk (콘솔 헤더)': { bg: '#e8e6eb', sections: [
    H(44, 95, 632, 28, '곡 제목'), ['deepField', 44, 138, 633, 160, {}], ['photo', 44, 314, 366, 604, { lyrics: 'still awake' }], ['thumbStrip', 44, 918, 278, 235, {}],
    ['thumbStrip', 326, 918, 84, 235, { log: '' }], ['spectrograph', 427, 314, 250, 191, {}], ['pianoRoll', 427, 520, 250, 337, {}], ['lineGraphs', 427, 873, 250, 281, { lgMode: '5선 HIGH–LOW' }]] },
  '릴스 · Df9Ttzwxymr (캐릭터 + 리듬게임)': { bg: '#e8e6eb', sections: [
    H(43, 95, 633, 28, '곡 제목'), ['mascot', 43, 137, 223, 570, {}], ['pointCloud', 283, 138, 269, 238, {}], LED(557, 138, 119, 238, 3),
    ['stepSeq', 283, 377, 393, 111, { title: 'GRID 32 x 14', rows: 14 }], ['pianoRoll', 283, 505, 393, 318, {}], ['deepField', 56, 732, 207, 187, { accent: '#e8735a' }],
    ['ridges', 284, 841, 143, 79, {}], LED(444, 838, 224, 86, 5), ['highway', 56, 937, 611, 208, {}], ['ticker', 43, 1160, 633, 22, {}], ['fx', 0, 0, 720, 1280, {}]] },
  '릴스 · DgZ8-t8zTv5 (OTO 나선·다이얼)': { bg: '#efeee9', sections: [
    ['spiral', 44, 40, 320, 265, {}], ['lineDrawing', 365, 40, 325, 265, {}], ['pianoRoll', 48, 326, 625, 356, {}], ['meters', 44, 700, 140, 505, {}],
    ['waveBurst', 190, 700, 175, 505, {}], ['polarDial', 370, 700, 320, 330, {}], ['hexHeat', 395, 1045, 295, 130, {}], ['playerBar', 30, 1215, 650, 30, {}]] },
});
