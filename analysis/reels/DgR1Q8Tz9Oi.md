# DgR1Q8Tz9Oi — ORBIT, "맛있다고 해봐야 겨우 11배~12배", 대형 글리치 사진 패널(도쿄 골목 + 애니 소녀) + 상단 스펙트럼 라인, 몽환적 시티팝/로파이 무드

## 0. 메타
- URL: https://www.instagram.com/reel/DgR1Q8Tz9Oi/
- 캡션: embed 페이지에 캡션 미표시(“milkoi124 / 오리지널 오디오 / 좋아요 3,103개”만 보임). 확신도 낮음: 원문 캡션 확인 못 함.
- 재생 가능 여부: video
- 길이 29.788 s / 30 fps / 720×1280 / 오디오 29.67 s (893 프레임)
- 브랜드 로고: "ORBIT" — 좌상단 (x≈44, 베이스라인 y≈107), 자간 매우 넓은 얇은 대문자 산세리프, 잉크 #333 근처
- 헤더 값(화면 그대로): 오른쪽 정렬 곡 제목 **"맛있다고 해봐야 겨우 11배~12배"**(한글 굵은 고딕, x≈500–676, y≈90), 그 아래 작은 회색 "105.0 BPM / 00:02.0" (재생시간 mm:ss.d, 0.1 s 단위, 매 프레임 갱신, t=29.6에 "00:29.6")
- 패널 내부 텍스트: "FIG. WAVEFORM / CONTOUR", "LOUDEST HIT", "RMS", "SPECTROGRAPH · EXP 1/30 S", "FIG. HITS / LEDGER", "● REC", 타이틀카드 "do you remember?", "おぼえてる / do you remember?", "impact 0xec14", "帰り道", "the way home."
- 레이아웃 계열: **ORBIT-D (신규)** = "상단 전폭 스펙트럼 라인 + 좌 대형 사진 / 우 좁은 컬럼(파형+세로 스펙트로그래프) + 하단 좌 LEDGER / 우 전폭 피아노롤". ORBIT-A의 요소(SPECTROGRAPH 세로 스트립, FIG. HITS/LEDGER, 피아노롤)를 재배치한 변형.

## 1. 전체 스타일 토큰
| 토큰 | 값 | 측정 방법 |
|---|---|---|
| 배경색 | #f8f4f4 (K.boxes bg 248,244,244), 아래로 갈수록 아주 약간 회색 그라데이션 | K.boxes / colors |
| 패널 배경 | #f0f0f0 ~ #fcf0f0 (거의 흰색, 배경보다 살짝 밝음) | K.colors |
| 패널 테두리 | #d8d8dc 근처 연회색 1px, 모서리 반경 ≈8 px(스펙트럼·파형·스펙트로그래프·피아노롤). 파형 패널·LEDGER는 4코너 ㄱ자 브래킷(길이≈10px, 회색 #888). 스펙트로그래프는 4코너에 원+십자(⊕) 정합 마크 | 눈으로 / boxes |
| 주 강조색 | 연파랑 노트/파형 #a8c4e0 ~ #7fa6cc (노트 채움), 활성 노트·플레이헤드 진남색 #4a5a80 | K.colors |
| 보조 강조색 | 스펙트럼 라인 그라데이션: 저역 남보라 #3c3f88 → 고역 적주황 #d0604a, 채움 라벤더 #c0b4cc → 핑크 #d8c0cc (반투명). LEDGER 최신행 적색 #b03030, REC 점 #d03030 | K.colors |
| 잉크(텍스트)색 | #333 (라벨), 흐린 행 #bbb | 눈으로 |
| 폰트 성격 | 라벨: 모노스페이스 대문자 7–9px(타자기풍, "FIG. WAVEFORM / CONTOUR"); LEDGER 숫자 모노 굵게 11px; 축 숫자 산세리프 9px; 가사: 굵은 소문자 산세리프(Helvetica Bold 계열) 24–28px 흰색; 타이틀카드 대형 굵은 산세리프 + 외곽선 숫자; 일본어 고딕 | 눈으로 |
| 여백 | 바깥 여백 좌우 44 px, 패널 간격 ≈15–17 px (가로), 16–18 px (세로) | boxes |
| 공통 효과 | 화면 전체에 가는 가로 스캔라인(사진/타이틀카드 위 2px 주기), 사진 영역에 RGB 분리 | 눈으로 |

## 2. 섹션 목록 (720×1280 좌표)
| # | 섹션 이름 | rect x,y,w,h | 타입 |
|---|---|---|---|
| S0 | 헤더 ORBIT / 곡 제목 / BPM·시간 | 44,80,632,42 (밑줄 y=122, x44–676) | text |
| S1 | 스펙트럼 라인 (라벨 없음, dB축 0/-24/-48/-72) | 44,137,478,95 | line-graph |
| S2 | FIG. WAVEFORM / CONTOUR | 539,137,138,176 | scrolling waveform |
| S3 | 사진/가사 글리치 패널 | 42,249,482,545 | image+text+glitch |
| S4 | SPECTROGRAPH (세로 스트립) | 539,332,138,462 | spectrograph |
| S5 | FIG. HITS / LEDGER | 44,812,116,338 | table |
| S6 | 피아노롤 | 184,812,495,340 | piano roll |

## 3. 섹션별 상세

### S0 — 헤더
- **보이는 요소**: "ORBIT"(좌), 곡 제목 "맛있다고 해봐야 겨우 11배~12배"(우, 굵게), 그 아래 "105.0 BPM / 00:SS.d", 전폭 가는 밑줄 y=122 (#dcdcdc 1px).
- **데이터 소스**: 재생시간.
- **움직임 규칙**: 시간 숫자만 갱신(regionActivity header median 0.01, activeFrac 0.02 → 사실상 정지).
- **재현 의사코드**:
  ```
  text("ORBIT", 44, 107, letterSpacing=0.35em, 22px light)
  textRight(title, 676, 95, 15px bold KR)
  textRight(`${bpm.toFixed(1)} BPM  /  ${mmss(t,1)}`, 676, 113, 8px #999)
  line(44,122,676,122,#ddd)
  ```
- **확신도**: 높음.

### S1 — 스펙트럼 라인 (상단 전폭)
- **보이는 요소**: 둥근 사각 패널. 왼쪽 y축 라벨 "0, -24, -48, -72"(x≈58, 4줄, 각 ≈17px 간격), 가로 그리드선 4개 + 세로 그리드선(각 주파수 위치) 아주 연한 #e8e8e8. 하단 x축 라벨 "50 100 200 500 1k 2k 5k 10k"(로그 스케일). 플롯 영역 ≈ x80–508, y149–211.
- **데이터 소스**: FFT 스펙트럼(dB, 로그 주파수, 20Hz~20kHz 추정), 시간 평활(약간 스무딩된 곡선).
- **그리는 방식**: 2px 곡선, 스트로크 색 = x 위치에 따른 가로 그라데이션(남보라 #3c3f88 → 적주황 #d0604a, 5k 이후 붉어짐). 곡선 아래를 -72 기준선까지 반투명 채움(라벤더 #c0b4cc → 핑크 #e0c0c8, alpha≈0.5). 0–0.5 s 무음 구간엔 곡선 없이 빈 그리드.
- **움직임 규칙**: 연속(매 프레임). regionActivity median 2.43, p99 4.74, 스파이크는 24.1 s(타이틀카드 순간 7.3) 하나뿐 → 이벤트 반응 없이 FFT 갱신만.
- **재현 의사코드**:
  ```
  spec = fft(audio, 4096) -> dB; smooth = lerp(prev, spec, 0.35)
  for i,f in logspace(30, 16000, 200): x = map(log f); y = map(clamp(db,-72,0), 0->149, -72->211)
  path through points (catmull-rom)
  fill path to y=211 with linearGradient(x: #c0b4cc@0.5 -> #e8c4c8@0.5)
  stroke 2px linearGradient(x: #3c3f88 -> #d0604a)
  ```
- **확신도**: 높음(축 라벨), 중간(스무딩 계수, FFT 크기).

### S2 — FIG. WAVEFORM / CONTOUR
- **보이는 요소**: 좌상 라벨 "FIG. WAVEFORM / CONTOUR"(모노 6–7px), 4코너 ㄱ자 브래킷, 오른쪽 끝 세로 진파랑 플레이헤드선(≈x670), 하단 시간축(가로선) + 마디 번호 눈금(t=1: "1"; t=8: "2","3"; t=22: "7","8"), "LOUDEST HIT" 주석 = 두 줄 "0.46  T+0.65"(t=1), "0.69  T=4.95"(t=8), "1.00  T=17.65"(t=22) + 그 값의 점까지 가는 직선 리더라인과 작은 원 마커. 좌하단 "RMS" / "-35.0 dB"(t=1), "-13.2 dB"(t=8), "-9.5 dB"(t=22), "-16.8 dB"(t=2), "-7.1 dB"(t=15).
- **데이터 소스**: 오디오 진폭(블록별 peak), 누적 최대 피크(값 0–1 정규화, 시각), RMS dB.
- **그리는 방식**: 오른쪽 끝이 현재. 수평 중앙선(연파랑) 위아래로 연파랑 #c4d4ec 세로 막대(블록당 1–2px, 간격 ≈2px) = 진폭; 위/아래 외곽에 회청 #7080a0 1px 꺾은선(envelope contour, 노이즈 많은 지그재그). 소리 없기 전(t<0.6)은 중앙선만. 
- **움직임 규칙**: 연속 스크롤(오른→왼). 창 폭 ≈ 3.3 마디 ≈ 7.5 s (105 BPM 기준 1마디 ≈ 2.286 s ≈ 폭의 30%). regionActivity median 4.44, 스파이크 없음 = 매 프레임 일정한 스크롤. LOUDEST HIT 은 지금까지의 최대치 갱신 시에만 바뀜(0.46→0.63→0.69→1.00).
- **재현 의사코드**:
  ```
  win=7.5s; for each col c in 0..W: tc = t - win*(1-c/W); a = peak(tc)
  rect(x, cy-a*h/2, 1, a*h, '#c4d4ec')
  polyline(top envelope = cy - a*h/2 + jitter) stroke #7080a0 1px; same mirrored
  if peak(t) > maxPeak: maxPeak=peak; maxT=t
  annotate(maxPeak.toFixed(2), 'T='+maxT.toFixed(2)) with leader line to its x (clamped)
  text('RMS', ...); text(rmsDb.toFixed(1)+' dB')
  bar ticks: for bar b visible: tick + label b at x(barTime(b))
  ```
- **확신도**: 중간 (창 길이, 마디 오프셋 -0.99 s는 S6에서 역산).

### S3 — 사진/가사 글리치 패널 (메인)
- **보이는 요소**:
  - 배경 사진(실사 거리 사진 + 애니풍 소녀 일러스트 합성; 소녀는 매 장면 다른 포즈, 검은 후드/세일러 칼라). 장면 목록: P1 도쿄 대로(가로수, 빌딩, 배너) 0–7.23 s / P2 주택가 전봇대·전선 7.23–10.37 s / 타이틀카드 A 10.37–11.10 / P2 복귀 11.10–11.8 / P3 하늘·구름+소녀(뒷모습) 11.8–17.63 / P4 갈라진 아스팔트 위 내려다본 소녀 17.63–21.2 / P5 해질녘 주택가 골목(소녀 파란 사각 받침 위 서 있음) 21.2–24.07 / 타이틀카드 B 24.07–24.80 / P5 24.8–28.93 / 엔딩: 검정 배경 + 회색 블록 픽셀 나무 실루엣 + 소녀만 남음 28.93–끝.
  - 가사(흰 굵은 소문자 산세리프 ≈26px, 2줄, 패널 좌측 x≈60–200, y≈370–420 근처; 한 단어에 가로 취소선이 그어지거나 타자 중간 상태로 잘림, 오른쪽 위첨자 괄호 작은 글씨): "see you / tomorrow"(‘you’ 취소선, 1.5–3 s), "save / this place (maybe)"(‘place’ 취소선, 4.4–6 s), "stop / talking (ok)"(8.6–11.75 s 부근), "call me / when you land"(‘me’ 취소선, 13.1–13.5), "good n…"→"good night, / city"(15–16.5, 타자 진행), "i was / here (ok)"(19.5), "you, / again? (again)"(22.5), "wish you / were here"(24–25.5), "you were / here"(27.5–28.9). 확신도 중간: 정확한 등장 프레임은 미측정, 가사 줄바꿈·괄호 문구는 판독.
  - 작은 모노 텍스트 블록(로그풍, 5–7px, 흰 반투명 박스 위 검정 or 사진 위 흰색): 좌상단 "> locate next / N35°27'36.5" E"(15 s), 우측 세로 다단 로그 블록, 하단 좌측 로그 블록 등. 판독 불가 수준(확신도 낮음).
  - 상단 가장자리(y≈252)에 검정 굵은 바 + RGB 색칩(빨/청/노) 줄 — 타이틀카드와 일부 사진 프레임 상단에 공통.
- **데이터 소스**: 이미지 시퀀스(장면 전환), 가사 타임라인, 오디오 온셋(글리치 트리거), 'impact'(큰 타격) → 타이틀카드.
- **그리는 방식 (글리치 종류)**:
  1. 블록 변위/데이터모시: 사진의 직사각 타일(20–120px)을 다른 위치/다른 장면 이미지 조각으로 교체(콜라주), 가장자리 RGB 분리(빨·청 2–4px 오프셋).
  2. **검정 잉크 번짐 마스크**: 사진 밝기(또는 노이즈 필드) 임계값 마스크를 8px 계단식 블록으로 양자화해 검정 #181818로 덮음. 4.93 s부터 2.3 s간(69프레임) 화면 대부분이 검정으로 잠식(K.summary flash darker 4.933, peak -23), 7.23 장면 전환 시 하늘 부분만 검정 덩어리로 남았다가 후퇴. 27.4 s부터 다시 잠식(71프레임 darker) → 28.93 엔딩에서 회색(#555)/검정 2톤 픽셀 실루엣.
  3. 가로 슬라이스 시프트 + 모션 블러 스미어(15 s "good n" 주변 가로 줄무늬 늘어짐), 스캔라인.
  4. 가사 취소선: 흰 2px 선이 단어 위를 가로지름.
- **타이틀카드(이벤트)**: 큰 타격(impact) 시 패널 전체가 밝은 종이색(#e8e8ec, 스캔라인)으로 교체, 22프레임(0.733 s) 유지.
  - A (10.367–11.10 s, 오디오 온셋 10.29 → 지연 77 ms): 상단 검정 바+RGB칩, 좌상 "do you remember?" / "01   t+00:10.34"(모노 8px), 좌측 사진 썸네일(현재 장면 P2, RGB 분리, ≈x60–330), 그 위에 거대한 외곽선만 있는 "01"(검정 2px 스트로크, 높이 ≈300px, '0' 안쪽은 사진이 비침), 굵은 검정 "do you remem…"(타자 애니메이션: 10.4 "do yo" → 11.0 "do you remember?", 끝 글자 뒤 회색 모션 스미어 바), 그 아래 가로 룰(검정→적색 1px), "▮▮ おぼえてる / do you remember?"(RGB 3색 칩 + 작은 글씨).
  - B (24.067–24.80 s, 온셋 24.01 → 57 ms): 좌상 "impact 0xec14 / t+00:24.04 / +0.0 db" + RGB칩, 좌측 세로 사진(현재 장면 P5, RGB 분리), 우측 세로쓰기 거대 "帰り道"(검정 고딕 ≈90px), 세로 구분선 2줄(흑·적), 하단 굵은 "the way home."(타자: 24.1 "the" → 24.75 완성).
- **움직임 규칙**: 이벤트 기반. regionActivity photo median 2.22, p90 13.2, p99 40.5, 스파이크 168프레임. 큰 변화(>12) 72회 = 대부분 LEDGER 행 추가 시각(1.4, 3.53, 3.7, 4.1, 4.37, 4.93, 5.67, 5.8, 6.37, 6.8, 7.23, 7.5, 8.67, 9.1 …)과 일치 → 온셋마다 블록 글리치 재배치. 장면 전환(cut) 7.233, 10.367, 11.1, 11.8, 13.133, 17.633, 21.2, 23.233, 24.067, 24.8, 28.933.
- **재현 의사코드**:
  ```
  scene = scenes[floor index by schedule]; draw cover(scene.img)
  if impact(onset with strength>T_big) -> card = {kind: next, t0}; show 22 frames
  if card: drawPaperCard(card, typed = chars(min(len, (t-t0)*30)))
  on onset: for k in 3..8: tiles.push({src:randomRect(anyScene), dst:randomRect, ttl:rand(4,20)f})
  draw tiles with rgbSplit(dx=±3)
  inkMask = quantize8(noise(x,y,t*0.2) + (1-lum(scene))) < inkLevel(t)   // inkLevel ramps up 4.9–7.2s and 27.4–end
  fill(inkMask, '#181818')
  lyric = lyricAt(t); drawText(lyric.lines, 60, 380, 26px bold white); strike(lyric.strikeWord)
  scanlines(alpha .08, period 2px)
  ```
- **확신도**: 중간 (장면 시각·카드 프레임 높음; 마스크 생성 방식·가사 시작 프레임 낮음).

### S4 — SPECTROGRAPH (우측 세로 스트립)
- **보이는 요소**: 4코너 ⊕ 마크, 상단 중앙 피크 라벨(모노 7px): t=1 "A#5 916", t=12 "F#1 47   E3 162   A#5 914", t=27 "A3 214   F#5 744"(최대 3개, 음이름+Hz). 피크 주파수 위치에 세로 점선. 하단 "SPECTROGRAPH · EXP 1/30 S  00:12.00"(시간은 정수초+".00"처럼 보임, t=27 "00:27.00"; 확신도 중간), x축 "50 100 200 500 1k 2k 5k". 전체에 먼지 같은 검은 점(필름 그레인) 산재.
- **데이터 소스**: FFT 대역 에너지(가로=로그 주파수), 시간(세로), 상위 3개 피크.
- **그리는 방식**: 연청 #ccd8e4~#a8b4cc 반투명 세로 줄무늬(필름 노광처럼 번진 수채화 느낌), 저역(좌측 x540–600)이 가장 진함. 새 행이 위에서 추가되고 아래로 흐름(t=1에 상단에만 A#5 줄 존재). 확신도 중간.
- **움직임 규칙**: 연속(median 2.92) + 이벤트 스파이크 21개(12.97, 13.9, 16.17, 16.77, 18.67–18.73, 19.33, 19.5, 23.87–24.07, 24.8, 28.5–29.13) — 큰 타격/장면 전환 때 줄무늬 밝기 점프.
- **재현 의사코드**:
  ```
  row = for x: e = bandEnergy(logFreq(x)); alpha = pow(e, .7)
  scroll canvas down by 1px/frame; draw row at top with blur(2px) color #9fb3d0*alpha
  peaks = top3(spec) -> label `${noteName}${oct} ${hz|0}` at x(f), dotted vertical line
  sprinkle 30 static dust dots (1–2px #555, alpha .5)
  footer text 'SPECTROGRAPH · EXP 1/30 S  ' + mmss(floor(t))+'.00'
  ```
- **확신도**: 중간.

### S5 — FIG. HITS / LEDGER
- **보이는 요소**: 4코너 ㄱ자 브래킷(패널 테두리 없음), 제목 "FIG. HITS / LEDGER"(모노 8px) — 우측에 빨간 "● REC"가 제목 끝 글자와 겹쳐 찍힘. 컬럼 헤더 "NO.   BAND"(ORBIT-A의 TIME/BAR/dB 컬럼 없음, 2컬럼), 헤더 아래 이중 가로선. 행: 4자리 0패딩 번호 + LOW/MID/HIGH. 최신 행이 맨 위에 적색 #b03030 굵게 + 적색 밑줄. 아래로 갈수록 흐려짐(12행, 마지막 행 alpha≈0.25). 하단 이중선 + "4 BARS 9  L2 M5 H2"(t=3), "4 BARS 47  L20 M21 H…"(t=12), "4 BARS 88  L24 M36 H…"(t=20), "4 BARS 71  L18 M24 H…"(t=29; H 값은 패널 밖으로 잘림).
- **데이터 소스**: 온셋 검출(대역 분류 LOW/MID/HIGH), 최근 4마디 카운트.
- **그리는 방식**: 모노 굵은 11px, 행 간격 ≈23px(720 기준 ≈11.5px… 실측 행 높이 ≈12px). 
- **움직임 규칙**: 이벤트(온셋마다 1행 push). 누계: t=3 → 0009, t=12 → 0055, t=20 → 0125, t=29 → 0202 (≈7 hits/s). regionActivity ledger 변화 이벤트 115회(>4 임계, 연속 프레임 병합). 강조 행 적색은 새 행이 들어올 때만 이동, 페이드 없음.
- **재현 의사코드**:
  ```
  on onset(band): hits.unshift({no: ++n, band})
  for i,h in hits[0..11]: alpha = i==0 ? 1 : 1 - i*0.065; color = i==0 ? '#b03030' : '#333'
     text(pad4(h.no), 50, y0+i*12); text(h.band, 92, ...)
  if i==0: underline red
  recent = hits.filter(h => h.t > t - 4*barLen)
  footer(`4 BARS ${recent.length}  L${cnt.LOW} M${cnt.MID} H${cnt.HIGH}`)
  ```
- **확신도**: 높음(텍스트), 중간(온셋 감도: 실제 detect 수가 내 측정 온셋보다 훨씬 많음).

### S6 — 피아노롤
- **보이는 요소**: 둥근 패널, 왼쪽 세로 건반(x≈187–210, 흰/검정 키, 옥타브 라벨 "C2 C3 C4 C5 C6 C7"), 가로 레인 교차 음영(흰 #f4f4f4 / 회 #e0e0e0, 검은 건반 레인이 더 어두움), 상단 마디 번호(t=5 "3 4 5 6", t=25 "12 13 14"), 마디 세로 구분선(아주 연함), 고정 플레이헤드 x≈337(진회청 #4a5060 1px + 위쪽 작은 ▼). 노트 = 연파랑 #9cc0dc 둥근 사각(높이 ≈5px, 반경 2px), 짧은 노트는 작은 알약, 반복 16분음은 점선처럼 "▪▪▪▪". 
- **데이터 소스**: MIDI 노트(곡 미디), 마디/박.
- **그리는 방식**: 플레이헤드에 걸린 노트는 진하게(#5a7aa0) + 작은 반짝이 입자(흰/하늘색 점 3–8개, 노트 주변으로 퍼짐), 해당 건반 하늘색 #8ec4e0 점등.
- **움직임 규칙**: 연속 스크롤 오른→왼. 1마디 ≈131px, 105 BPM → 57 px/s(1.9 px/frame). 마디 b의 선 시각 = (b-1)*2.286 - 0.99 s. 플레이헤드 왼쪽 ≈1마디(과거), 오른쪽 ≈2.6마디(미래). regionActivity roll median 0.58, 스파이크 없음 = 완전 등속.
- **재현 의사코드**:
  ```
  pxPerSec = 57; ph = 337
  for note: x0 = ph + (note.t - t)*pxPerSec; w = note.dur*pxPerSec
     y = laneY(note.pitch, C2..C7+), active = note.t<=t<note.t+note.dur
     roundRect(x0,y,w,5,2, active?'#5a7aa0':'#9cc0dc'); if active: sparkles(x=ph,y)
  key highlight for active pitches
  for bar b: x = ph + (barTime(b)-t)*pxPerSec; label b at top
  ```
- **확신도**: 높음(구조), 중간(px/s, 오프셋).

## 4. 타임라인
| t(s) | frame | 이벤트 | 근거 |
|---|---|---|---|
| 0.0 | 0 | 빈 스펙트럼, 정지 사진 P1, 파형 중앙선만 | sheet |
| 1.2–1.43 | 36–43 | 첫 글리치 블록 + 가사 "see you tomorrow" | firstBigVisual 1.2, photo 스파이크 |
| 3.53–4.37 | 106–131 | 연속 블록 글리치, 검정 마스크 시작 | photo spikes |
| 4.933 | 148 | 검정 잠식 69프레임(2.3 s), 가사 "save this place (maybe)" | flash darker |
| 7.233 | 217 | 장면 P2 (컷) | cuts |
| 10.367 | 311 | 타이틀카드 A "01 do you remember?" 22프레임 | flash brighter, 온셋 10.29 |
| 11.1 | 333 | 카드 종료 → P2 | cut |
| 11.8 | 354 | 장면 P3(하늘) | cut |
| 13.133 | 394 | "call me when you land" 갱신 | cut |
| 15–16.5 | 450–495 | 가로 스미어, "good night, city" 타자 | sheet |
| 17.633 | 529 | 장면 P4(아스팔트) | cut |
| 19.5 | 585 | "i was here (ok)" | sheet |
| 21.2 | 636 | 장면 P5(주택가) | cut |
| 23.233 | 697 | P5 소녀 등장 | cut |
| 24.067 | 722 | 타이틀카드 B "帰り道 / the way home." 22프레임 | flash brighter 온셋 24.01 |
| 24.8 | 744 | 카드 종료 | cut |
| 27.4 | 822 | 검정 잠식 71프레임, "you were here" | flash darker |
| 28.933 | 868 | 엔딩 실루엣(검정+회색 픽셀 나무+소녀) | cut |

## 5. 측정치
- diff p50 1.39 / p90 4.67 / p99 12.42 / max 30.28. 컷 11개(위 표). 플래시: darker 4.933(69f), brighter 10.367(22f, +77ms), brighter 12.633(2f), darker 23.6(1f), brighter 24.067(22f, +57ms), darker 26.8(1f), 27.2(3f), darker 27.4(71f).
- motion↔audio 상관: rms 최고 lag +2 (0.275), low +1 (0.241), mid +2 (0.214), high +2 (0.178) → 영상이 오디오보다 1–2프레임 늦음.
- 온셋/초: low 2.22, mid 1.85, high 3.03, rms 1.89. 첫 오디오 온셋(rms) 9.02 s(앞부분은 조용한 인트로). 템포 후보: autocorr 139.5 BPM(헤더 표기 105.0 BPM; 피아노롤 마디 간격 역산 2.286 s = 105 BPM과 일치 → 105 사용).
- 6×10 활동 그리드: 행2–5(사진 패널 y256–768) 4–6.6으로 압도적, 행7 첫 칸(LEDGER) 5.2, 우측 컬럼 1.6–2.4, 하단 피아노롤 0.2–1.1, 헤더 0.
  ```
  0 0 0 0 0 0.1
  1.2 2.9 2.1 1.9 2.2 2.4
  2.8 4.2 5.1 6.6 3.9 1.9
  2.9 5.7 5.8 6 4 1.6
  3.2 5 5.3 5.3 4 1.8
  3.7 4.7 4.6 4.4 3.8 1.8
  2.1 1.4 1.1 0.8 0.6 0.3
  5.2 2.2 1.1 0.8 0.7 0.4
  1.7 0.7 0.3 0.2 0.2 0.1
  0 0 0 0 0 0
  ```

## 6. 다른 릴스와의 차이점
- ORBIT-A 대비: 사진 패널이 좌측 세로형(254px 폭)→ **482×545 대형**. SPECTROGRAPH가 우측 세로 긴 컬럼(138×462)으로 이동하고 코너 마크가 ⊕로 바뀜. LEDGER는 2컬럼(NO./BAND)로 축소, 하단 좌측 좁은 칸. FIG. SPECTRUM/HALFTONE, 하단 아크 패널 없음.
- 이 릴스에만 있는 것: 상단 전폭 **그라데이션 스펙트럼 라인 그래프**(dB 축), **FIG. WAVEFORM / CONTOUR**(LOUDEST HIT 리더라인 주석 + RMS dB), **타이틀카드 이벤트 2종**("01 do you remember?/おぼえてる", "impact 0xec14 / 帰り道 / the way home."), 가사 취소선 + 괄호 위첨자, 검정 픽셀 잉크 잠식 마스크와 실루엣 엔딩.
- 빠진 것: 선화 캐릭터 boil, 텍스트 조각 원근 누적, 전체 반전 플래시.
