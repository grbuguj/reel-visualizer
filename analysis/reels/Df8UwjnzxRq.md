# Df8UwjnzxRq — ORBIT 계열 "사진 좌측 대형 + 하단 크롬 블롭/폴라 다이얼" 배치(ORBIT-C 확정 후보), 청록 시안 글리치 사진 + 가사 타이틀카드, "Forgetting Pills" 공식 릴스

## 0. 메타
- URL: https://www.instagram.com/reel/Df8UwjnzxRq/
- 캡션: "'Forgetting Pills' by Milkoi out Now" + `#piano #midi #digital_art #visualeffects #audiovisual` (좋아요 11,211, 댓글 50). 오디오 "오리지널 오디오".
- 재생 가능 여부: **video**
- 길이 39.192 s / 30 fps(rVFC 실측 30) / 720×1280 / 오디오 39.08 s / 1175프레임
- 화면 갱신: 큰 변화의 2프레임 교대 비율 altFrac 0.23 → 대부분 30fps로 갱신(Df9Ttzwxymr의 15fps와 다름).
- 브랜드: **"ORBIT"** 좌상단(x≈44–120, y≈100–112, #04070d)
- 헤더: 우상단 **"FORGETTING PILLS"**(영문 굵은 산세리프, #22262c), 아래 **"109.0 BPM / 00:01.0"**(t=1.0), **"00:12.0"**(t=12) → 타임코드 = 재생시간 그대로. 헤더 밑줄 y=122, x≈198–633(희미).
- 화면 파일명: 피아노롤·스펙트럼 패널 **"SOURCE · 261011 Breakcore 2.mp3"**.
- **중요**: DgBydYST3qk(포스터만, 오디오 "Milkoi · Forgetting Pills", 109.0 BPM)와 **같은 곡·같은 MIDI**(피아노롤 노트 패턴이 동일), 같은 애니풍 소녀 에셋, 같은 "route.log"풍 청록 로그 텍스트를 씀. DgBydYST3qk의 제목 "증바람"은 툴 기본 제목으로 보임.
- 템포 불일치: 표시 109.0 BPM(피아노롤/다이얼 마디 = 2.202 s, 화면과 일치) vs 오디오 자기상관 146.3 BPM(= 109×4/3 → 셋잇단/하프타임 리듬 성분). 
- 레이아웃 계열: **ORBIT-C**(KNOWN.md의 DgkR374TLsX "사진 좌상 + 우상 파티클 산점도 + 하단 좌 3D 블롭 + 하단 우 그래프" 후보와 같은 구조로 판단 — 이 릴스가 그 구조의 영상 실측판). ORBIT-A와는 사진 패널 폭(304px vs 254px), 하단 구성이 다름.

## 1. 전체 스타일 토큰
| 토큰 | 값 | 측정 방법 |
|---|---|---|
| 배경색 | #d4d8dd (회청색, 미세한 종이 얼룩/점 텍스처 있음) | boxes bg 212,216,224 + px |
| 패널 배경 | #e7eeee | px |
| 패널 테두리 | #dbdfde 1px(배경보다 밝은 선), 반경 ≈6px, 대부분 패널 모서리에 ㄱ자 브래킷 | px |
| 주 강조색 | 스카이 블루 #39b6ed(다이얼 호), 시안 글리치 #1d93b4 / #30c0d8(사진 블록) | sat px |
| 보조 강조색 | 노트 #9fcee4, 스코프 점 #8db7d1, 레저 최신행 라벤더 #9291c9, 스펙트럼 라인 남보라 #585a8f→청록, 코발트 카드 #030fd9 | sat px |
| 잉크(텍스트)색 | #22262c / 라벨 #6a6e78 | ink |
| 폰트 성격 | 로고 넓은 자간 / 제목 굵은 산세리프 대문자 / 패널 라벨 굵은 모노 대문자(7–9px) / 가사 굵은 그로테스크 소문자 흰·검정 / 일본어 고딕(終電, 夜が明ける) | 눈 |
| 여백 | 좌 43px, 우 ≈44px, 사진↔우측 열 16px(x347→363), 세로 간격 ≈12px | boxes |

## 2. 섹션 목록
| # | 섹션 이름(화면 라벨 그대로) | rect x,y,w,h | 타입 |
|---|---|---|---|
| S0 | 헤더 ORBIT / FORGETTING PILLS / 109.0 BPM / 타임코드 | 43,95,633,28 | text |
| S1 | 사진/가사 패널 | 43,134,304,644 | image + lyric + glitch |
| S2 | FIG. STEREO / DOT SCOPE | 363,134,143,276 | goniometer |
| S3 | FIG. HITS / LEDGER | 524,134,152,276 | table |
| S4 | 02 PIANO (SOURCE · 261011 Breakcore 2.mp3) | 363,422,314,356 | piano roll |
| S5 | 3D 크롬 블롭 + "FORGETTING PILLS" 코발트 카드 | 56,790,258,195 | 3D render + callouts |
| S6 | 07 PIANO 스펙트럼 | 56,998,261,152 | spectrum line |
| S7 | FIG. WAVEFORM / CONTOUR | 331,790,337,95 | waveform |
| S8 | SPECTROGRAPH (세로 스트립) | 331,905,76,241 | spectrum exposure |
| S9 | 폴라 다이얼 (BAR n) | 427,905,237,240 | polar note clock |

## 3. 섹션별 상세

### S0 — 헤더
- **보이는 요소**: "ORBIT" / "FORGETTING PILLS" / "109.0 BPM / mm:ss.t".
- **재현 의사코드**: `textRight(\`109.0 BPM  /  ${fmt(t,'mm:ss.t')}\`, 676, 118)`
- **확신도**: 높음.

### S1 — 사진/가사 패널
- **보이는 요소**: 상단 y≈140에 진회색 막대 2개(x≈45–200, x≈215–240; DgBydYST3qk와 동일 장식). 장면 = 사진(바다·다리·도시·전선·건물) + 애니풍 단발 소녀(배낭/후드) 합성 + 가사 문구(굵은 소문자 흰색 또는 검정 ≈26–30px): "my …"(0.2s), **"終電 / the last train"**(0.5s, 큰 검정 한자 세로 + 작은 사진 카드 + 주석 "impact 0xbb73 / t=00:00.32 / -1.0 db"), "all the way out (not yet)"(4s), "far from here"(6s), "after the rain (dg rain)"(8s), **"no signal 02:30"**(9.95s), **"a town i don't know" + "002" + "section 02 / 03 / t=00:13.27 / N37°23.2' E120°11'"**(13.3s 검정 카드), "keep walking"(16s), **"夜が明ける"**(17.0s 검정 카드, 세로 일본어 + 웅크린 소녀와 고양이 선화), "you were here (…)"(18s), "somewhere else"(22s), "tell me where you are"(24s), **"all the way out."** 반복 벽지(26.5s 검정), "we're …"(30s), 과노출 시안(33.7–35s), 마지막 거리 사진 + 소녀(39s). 사진 위에 청록 로그 텍스트 블록(route.log 류: "write 0010 1101 0x…", "segment 07/12", "trace lost" 등), 작은 HUD 브래킷/세로선.
- **글리치 종류**: 시안(#1d93b4~#30c0d8) 사각 블록 데이터모시(크기 20–120px, 반투명/불투명 혼합), 수평 슬라이스 변위, 계단식 픽셀 모자이크(도시 스카이라인처럼 보이는 블록 가장자리), 수평 스미어 막대, 가사 글자 일부를 블록이 가림("a town i do█"), 장면 간 빠른 깜빡 교대(22.267–25.567 s 구간 밝은/어두운 이미지 2장이 0.07–0.4 s 간격으로 교대: 밝기 193↔136).
- **데이터 소스**: 이미지 세트 + 가사 타임라인(문구별 고정 시각), 온셋(교체·블록 갱신), 재생시간(카드 주석 t=…).
- **움직임 규칙(regionActivity median 1.75, p95 59.7, 정지 24%)**: 정지 구간 + 온셋 순간 교체. 큰 교체(diff>50) 시각: 0.333, 1.1, 2.967–3.667(5회), 6.733–8.2(10회, 0.07–0.17 s 간격 연타), 9.933(어두운 카드), 12.133, 12.267, 13.3(카드 1.0 s), 14.333, 16.667–17.767(카드 0.77 s), 18.2–25.6(교대 깜빡), 26.5(카드 1.03 s), 27.533, 29.667–31.4, 32.833–34.333(밝은 플래시 12f, 20f), 37.0–37.767. 교체는 rms 온셋 후 10–130 ms(flashes delayMs).
- **재현 의사코드**:
  ```
  cue = lyricCues.findLast(c => c.t <= t)     // {t, img, text, style:'photo'|'card-dark'|'card-wall'}
  drawCover(cue.img, rect); if cue.style=='card-dark': fill(#14181c); drawCardLayout(cue)
  on onset(rms): if rand()<p: swapAlt = !swapAlt   // 짧은 교대 깜빡
  for k in 1..rand(3,9): block = randRect(20..120); fill(block, rgba(48,192,216, rand(.5,1)))   // 매 온셋 재추첨
  sliceShift(bands=rand(1,4), dx=±30); mosaicEdge(block=8)
  text(cue.text, 50, yText, 'bold 28px Helvetica', cue.dark? '#fff':'#111')
  logText(route.log lines, 9px, #2a7f9a)
  ```
- **확신도**: 장면·문구 높음, 문구별 정확한 등장 시각 중간(샘플링 간격 ≈2 s).

### S2 — FIG. STEREO / DOT SCOPE
- **보이는 요소**: 제목 "FIG. STEREO / DOT SCOPE"(좌상 ≈6px 모노). 가운데 원형 눈금 링(짧은 방사 눈금, 위·아래 호만 촘촘, 좌우 "L" "R" 마커), 안쪽 연청 점 구름(Lissajous, 세로로 길쭉 = 모노성 강함). 하단 수치 3개: **"CORRELATION -0.09 / WIDTH +0.73 / BALANCE +0.02"**(t=1), "+0.58 / +0.46 / -0.04"(t=12), "+0.55 / +0.49 / -0.29"(t=30).
- **데이터 소스**: 스테레오 L/R 샘플(M/S 회전 산점도), 상관계수, 폭, 밸런스.
- **그리는 방식**: 점 1–2px, #8db7d1 알파 0.4, 잔상(이전 프레임 페이드).
- **움직임 규칙**: 매 프레임 연속(셀 그리드 2행 5열 4.9–5.0).
- **재현 의사코드**:
  ```
  for i in samples(last 1024): m=(L+R)/√2, s=(L-R)/√2; dot(cx + s*R0, cy - m*R0, 1.5px, #8db7d1 a.4)
  ticksRing(cx,cy,r=52, 60 ticks); text('L',cx-50,cy-38); text('R',cx+50,cy-38)
  labels: CORRELATION ${sgn(corr)}, WIDTH ${rmsS/rmsM}, BALANCE ${(rmsR-rmsL)/(rmsR+rmsL)}
  ```
- **확신도**: 높음.

### S3 — FIG. HITS / LEDGER
- **보이는 요소**: "FIG. HITS / LEDGER" + "● REC"(라벤더 점). 컬럼 **NO. / TIME / BAND**. 최신 행 라벤더(#9291c9) + 밑줄. 예 t=1: "0005 00:00.88 MID / 0004 00:00.75 LOW / 0003 00:00.33 MID / 0002 00:00.15 LOW / 0001 00:00.06 MID"; t=12: "0096 00:11.90 HIGH" …; t=30: "0222 00:29.94 LOW" … 12행, 아래로 흐려짐. 하단 "4 BARS 6 L3 M3 H0"(t=1), "4 BARS 43 L16 M9 H18"(t=12), "4 BARS 32 L15 M7 H10"(t=30).
- **데이터 소스/움직임/의사코드**: Df9Ttzwxymr S3와 동일(색만 라벤더). 평균 ≈7.4 hits/s(0222 @ 29.94).
- **확신도**: 높음.

### S4 — 02 PIANO
- **보이는 요소**: 제목 **"02 PIANO"**, 부제 **"SOURCE · 261011 Breakcore 2.mp3"**. 건반(x≈365–378) + 라벨 C7, C6, C5, C4, C3, C2. 마디번호(1,2,3,4 / 6,7,8), 마디 폭 ≈80px, 재생선 진회색 + ▼. 노트: 짧은 노트 = 연청 작은 사각(#9fcee4), 긴 노트 = 연청 납작 바(진한 테두리). 재생선에 닿은 노트는 건반 하이라이트 + 글로우.
- **데이터 소스**: MIDI(109 BPM, 1마디 2.202 s).
- **움직임 규칙**: 시작 시 재생선 이동(x≈426 @1s) → x≈468(패널 폭 ≈33%)에서 고정 후 노트 스크롤(t=12: 마디 5.5–9 표시, 재생선 = 6.45).
- **재현 의사코드**: Df9Ttzwxymr S5와 동일(pxPerBar=80, headFixed=468, 색 #9fcee4).
- **확신도**: 높음.

### S5 — 3D 크롬 블롭
- **보이는 요소**: 흰/회색 스튜디오 바닥 위 크롬(거울 반사, 검정·흰 반사) 메타볼 덩어리 — 구 여러 개가 합쳐진 형태, 오디오가 커지면 표면에서 원뿔형 가시(스파이크)가 돋음(t=12 가시 적음, t=30 길고 많음). 바닥에 그림자, 작은 크롬 구슬이 떨어져 있음. 좌상 라벨 "TRACKING 16 / FRAME …"(판독 확신도 낮음). 블롭 각 부위에서 지시선이 나가 작은 원형 썸네일 + 라벨(".TOOP NODE  …", ".2PK HI  1.94%" 류, 남색 6px 모노)로 연결(콜아웃 5–7개). 우측에 세로 코발트 카드(#030fd9, x≈279–314, y≈850–985): 상단 작은 원소기호 박스("Fe" 류), 세로 흰 글씨 **"FORGETTING PILLS"**, 하단 작은 글씨.
- **데이터 소스**: 대역 에너지 → 스파이크 길이/개수, 블롭 회전 = 시간, 콜아웃 수치 = 대역 레벨(추정).
- **움직임 규칙**: 연속 회전 + 온셋에 스파이크 팽창(활동 그리드 7행 2열 13.3 — 사진 다음으로 큼).
- **재현 의사코드**:
  ```
  sdf = smoothUnion(spheres[i] at orbit(t*0.3+i)); for dir in fibonacciSphere(24): spike(dir, len = 0.2 + bandEnergy[dir%6]*1.2)
  renderMatcap(sdf, chromeMatcap); shadow(ground)
  for k in 0..5: p=project(anchor[k]); line(p, labelPos[k], #2a3a8a 0.5px); circleThumb(labelPos[k], 8); text(label[k], 6px mono)
  rect(279,850,35,135,#030fd9); verticalText('FORGETTING PILLS', #fff)
  ```
- **확신도**: 요소 높음, 스파이크↔오디오 매핑 중간.

### S6 — 07 PIANO 스펙트럼
- **보이는 요소**: 제목 **"07 PIANO"**, 부제 **"SOURCE · 261011 Breakcore 2.mp3"**, y축 **"0, -24, -48, -72"**(dB), x축 **"50 100 200 500 1k 2k 5k 10k"**, 부드러운 스펙트럼 곡선(왼쪽 청록 #7ec8d0 → 오른쪽 남보라 #585a8f 그라데이션, 2px) + 아래 연한 그라데이션 채움, 옅은 격자.
- **데이터 소스**: FFT(로그 주파수, 스무딩).
- **움직임 규칙**: 매 프레임(작은 변화).
- **재현 의사코드**: `path = fftLogSmoothed(64).map((db,i)=>[xOf(f_i), yOf(db,0..-72)]); strokeGradient(#7ec8d0→#585a8f,2px); fillBelow(alpha .15)`
- **확신도**: 높음.

### S7 — FIG. WAVEFORM / CONTOUR
- **보이는 요소**: 제목 "FIG. WAVEFORM / CONTOUR", 위·아래 대칭 진폭 외곽선(회색 1px 날카로운 피크), 최근 구간(오른쪽 끝)은 세로 청색 해칭 채움, 지시선 + **"LOUDEST HIT 1.00 T=6.45"**(t=12), "1.00 T=24.35"(t=30), 하단 마디 눈금(5 6 7 8 / 16 17 18 19), 좌하 "AMP -12.8 DB"(판독 확신도 중간).
- **데이터 소스**: 오디오 엔벌로프, 최대 피크 시각.
- **움직임 규칙**: 스크롤(시간창 ≈4마디), 최대값 갱신 시 주석 이동.
- **재현 의사코드**: `env = peakEnvelope(window 4 bars); polyline(±env); hatch(lastBeat, #4aa0d8); if peak>best: best={v,t}; annotate(best)`
- **확신도**: 중간(마디 눈금 오프셋 불명확).

### S8 — SPECTROGRAPH (세로 스트립)
- **보이는 요소**: ORBIT-A와 같은 부품 — 상단 노트 라벨 2개("F#2 9x", "F4 34x" 류), 네 모서리 ⊕ 정합 마크, 필름 노출 세로 줄무늬(저역 왼쪽이 진함), 하단 "SPECTROGRAPH EXP 1/30 S 00:12.0x", 축 "50 100 200 500 1k 2k 5k".
- **데이터 소스/규칙**: FFT 워터폴(세로=시간). 
- **확신도**: 중간(작은 글자).

### S9 — 폴라 다이얼 (BAR n)
- **보이는 요소**: 큰 원(반지름 ≈105px) + 동심원 5개, 12·3·6·9시 방향 눈금 라벨 **"1 2 3 4"**(박), 좌상 범례 5개(진→연 회색 사각): **"F#5–D#6, A4–F5, B3–G#4, D3–A#3, F2–C#3"**(각 동심 고리 = 음역). 중앙 **"BAR"** + 큰 숫자(**1, 2, 6, 10, 14**) + 작은 "n / 4". 시계 바늘(진회색 1px, 끝에 작은 점)이 한 마디(2.2 s)에 한 바퀴 회전. 바늘이 지나간 부채꼴은 회색 반투명 음영. 연주된 노트 = 해당 음역 고리 위 두꺼운 스카이블루(#39b6ed) 호(시작각~끝각), 아직 안 온 이번 마디 노트 = 바깥 고리의 점선/연한 짧은 세그먼트(미리보기). 바늘 끝 현재 노트에 작은 진한 블록.
- **데이터 소스**: MIDI 노트(피치→고리, 시간→각도), 마디·박.
- **움직임 규칙**: 매 프레임 바늘 회전, 마디 경계에서 호·음영 초기화 + BAR 숫자 증가.
- **재현 의사코드**:
  ```
  barLen=4*60/109; bar=floor(t/barLen)+1; ph=(t%barLen)/barLen; ang = -90° + ph*360°
  sector(cx,cy,R, -90°, ang, rgba(0,0,0,.06)); line(cx,cy, cx+R*cos(ang), cy+R*sin(ang), #555)
  for n in notesOfBar(bar): ring = pitchRing(n.p) (5 rings, inner=low); a0=-90+n.startPh*360; a1=-90+n.endPh*360
     if n.start <= t: arc(cx,cy, rRing, a0, min(a1,ang), width 6, #39b6ed) else dashedArc(..., #b8d8ea)
  text('BAR',cx,cy-12,6px); text(bar,cx,cy+6,'bold 18px'); text(`${beat} / 4`,cx,cy+18)
  legend 5 rows at (437,915)
  ```
- **확신도**: 높음.

## 4. 타임라인
| t(s) | frame | 이벤트 | 근거 |
|---|---|---|---|
| 0.167–0.333 | 5–10 | 첫 장면 교체("my …" → "終電 / the last train" 카드) | photo RA 0.333 diff 78 |
| 1.1 | 33 | 장면 교체 | RA |
| 2.967–3.667 | 89–110 | 교체 5회 + 밝은 플래시 3.4(3f)/3.667(2f) | RA, flashes(온셋 후 77–90ms) |
| 4.5–5.4 | 136–162 | 밝은 플래시 4회(2–5f) 온셋 동기 | flashes |
| 6.733–8.2 | 202–246 | 교체 연타 10회 | RA |
| 9.933 | 298 | "no signal 02:30" 어두운 카드(2f 어두움) | flashes darker |
| 13.333 | 400 | "a town i don't know / 002" 검정 카드 30f(1.0 s) | darker 30f |
| 17.0 | 510 | "夜が明ける" 검정 카드 23f(0.77 s) | darker 23f |
| 18.2–25.6 | 546–768 | 밝은/어두운 이미지 교대 깜빡(≈0.07–0.4 s) | RA br 135↔205 |
| 22.867 | 686 | 어두움 9f | flashes |
| 26.5 | 795 | "all the way out." 반복 텍스트 검정 카드 31f(1.03 s) | darker 31f |
| 27.8 | 834 | 밝은 플래시 10f | flashes |
| 33.667 / 34.367 | 1010 / 1031 | 과노출 시안 플래시 12f / 20f | flashes |
| 37.0–37.767 | 1110–1133 | 마지막 교체(거리 사진) | RA |
| 38.9– | 1167– | 정지(motionPerSecond 0.2→0) | summary |

## 5. 측정치 (K.summary)
- diff p50 1.50 / p90 5.83 / p99 17.94 / max 25.82(전면 컷 없음 — 모든 큰 변화는 S1 내부). 밝기 중앙값 206.8.
- 플래시: 밝아짐 2–20f 다수(대부분 rms 온셋 후 0–100 ms), 어두워짐 9.933(2f), 13.333(30f), 17.0(23f), 22.867(9f), 26.5(31f).
- motion↔audio 상관: 전 대역 lag +2에서 최고(rms 0.174, low 0.106, mid 0.134, high 0.112) → 온셋 후 ≈67 ms 반응, 상관은 약함(대부분 정지 + 이벤트형).
- 온셋/초: low 2.51, mid 1.92, high 3.63, rms 2.64. 첫 온셋 0.28 s.
- 템포: 자기상관 146.3 BPM, low IOI 최빈 0.41 s / 0.19–0.20 s / 0.27–0.28 s. 화면 표기 109.0 BPM.
- 6×10 활동 그리드:
  ```
  0   0   0   0   0   0.1
  4.2 6.2 5.7 0.2 4.9 3.4   ← 사진 + 스코프/레저
  5.6 8.2 7.2 0.6 5.0 3.5
  5.3 8.7 7.6 0.6 0.4 0.2   ← 사진(최대 8.8) / 피아노롤 거의 정적
  5.1 8.5 7.7 1.6 1.6 0.8
  5.7 8.8 7.7 0.3 0.3 0.1
  2.3 13.3 1.3 3.1 2.7 1.0  ← 크롬 블롭(13.3), 파형
  1.4 7.2 1.3 0.5 0.6 0.1
  0   0.9 1.4 0.4 0.7 0.2   ← 07 PIANO / 다이얼(작음)
  0   0   0   0   0   0
  ```

## 6. 다른 릴스와의 차이점
- **이 릴스에만 있는 것**: FIG. STEREO / DOT SCOPE(CORRELATION/WIDTH/BALANCE), 3D 크롬 메타볼 + 가시 + 콜아웃 + 코발트 "FORGETTING PILLS" 카드, "07 PIANO" 라인 스펙트럼(dB 축), FIG. WAVEFORM / CONTOUR(LOUDEST HIT), 폴라 다이얼(BAR n, 5음역 고리, 범례 F#5–D#6 …), 가사 타이틀카드(終電 / a town i don't know 002 / 夜が明ける / all the way out. 벽지 / no signal 02:30).
- **공통(ORBIT-A)**: 헤더, FIG. HITS / LEDGER(3열판), 피아노롤(C 라벨·▼ 재생선), 세로 SPECTROGRAPH 스트립(EXP 1/30 S), 사진 패널 위 가사·로그 텍스트·시안 블록 글리치.
- **DgBydYST3qk와 공통**: 같은 곡(109 BPM, 동일 MIDI), 같은 소녀 에셋, 사진 패널 상단 진회색 막대 2개, route.log 텍스트.
- **빠진 것**: HALFTONE 스펙트럼, 아크 패널, 전면 반전/컷 이벤트(Df9Ttzwxymr식 붕괴 시퀀스 없음).
