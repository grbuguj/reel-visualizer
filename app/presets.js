// Layout presets measured from the reference reels (base 720x1280)
const PRESETS = {
  'ORBIT-A (사진 세로형)': {
    bg: '#e8e6eb', sections: [
      ['header', 44, 70, 632, 52, { brand: 'ORBIT', title: "곡 제목" }],
      ['textStorm', 44, 138, 254, 862, {}],
      ['spectrograph', 315, 137, 112, 288, {}],
      ['ledger', 444, 138, 232, 286, {}],
      ['pianoRoll', 315, 441, 361, 351, {}],
      ['spectrumHalftone', 315, 809, 361, 191, {}],
      ['arcs', 107, 1017, 511, 127, {}],
    ]
  },
  'ORBIT-C (사진 좌상 + 블롭)': {
    bg: '#e8e6eb', sections: [
      ['header', 30, 36, 660, 44, { brand: 'ORBIT', title: '곡 제목' }],
      ['photo', 30, 92, 390, 420, { lyrics: 'say / something\nmaybe tomorrow\nwhere did you go' }],
      ['scatter', 432, 92, 258, 290, {}],
      ['lineGraphs', 432, 392, 258, 120, {}],
      ['ledger', 30, 526, 170, 300, { rows: 10 }],
      ['pianoRoll', 210, 526, 480, 300, {}],
      ['blob', 30, 842, 290, 220, {}],
      ['lineGraphs', 332, 842, 358, 220, {}],
    ]
  },
  'ORBIT-B (사진 와이드형)': {
    bg: '#e8e6eb', sections: [
      ['header', 40, 60, 640, 52, { brand: 'ORBIT', title: '곡 제목' }],
      ['photo', 40, 128, 430, 470, {}],
      ['text', 484, 128, 196, 24, { text: '01 VISUAL', frame: 'none', size: 8 }],
      ['scatter', 484, 156, 196, 200, { title: '' }],
      ['spectrograph', 484, 366, 196, 232, {}],
      ['pianoRoll', 40, 612, 640, 300, { title: '04 KEYS', subtitle: 'KEYS · track.mp3' }],
      ['ledger', 40, 926, 300, 240, { rows: 8 }],
      ['spectrumHalftone', 352, 926, 328, 240, {}],
    ]
  },
  'OTO (나선·다이얼)': {
    bg: '#e9ebec', sections: [
      ['spiral', 48, 60, 310, 320, { name: '261113 Piano House' }],
      ['lineDrawing', 372, 60, 300, 320, {}],
      ['pianoRoll', 60, 410, 600, 270, { keys: false }],
      ['meters', 70, 700, 100, 370, {}],
      ['waveBurst', 186, 690, 176, 390, {}],
      ['polarDial', 376, 690, 290, 270, {}],
      ['hexHeat', 380, 960, 280, 100, {}],
      ['playerBar', 66, 1110, 590, 34, { logo: 'oto' }],
    ]
  },
  '빈 화면': { bg: '#e8e6eb', sections: [] },
};
