# Df9Ttzwxymr — ORBIT 계열 "ORBI 캐릭터 + 리듬게임 하이웨이" 배치(ORBIT-E 제안), 핑크/블루프린트 블루, 140 BPM 하드코어, 21.1–22.9 s 붕괴(팔레트 스왑→패널 소멸→전면 플래시) 이벤트

## 0. 메타
- URL: https://www.instagram.com/reel/Df9Ttzwxymr/
- 캡션: "cutecore" + `#synth #midi #visualeffects #digitalart #audiovisual` (좋아요 1,524, 댓글 9). 오디오: "오리지널 오디오"
- 재생 가능 여부: **video** (embed `<video>` 있음)
- 길이 32.459 s / 30 fps(실측 rVFC가 백그라운드 탭에서 1로 잘못 나와 30으로 고정; 973프레임) / 720×1280 / 오디오 32.34 s
- **실제 화면 갱신 주기**: 큰 변화(이미지 교체·플래시)는 2프레임마다 → 비주얼라이저가 **≈15 fps로 렌더**되고 30fps로 녹화된 것으로 보임(diff가 큰 값/작은 값 교대, altFrac 0.44).
- 브랜드: **"ORBIT"** 좌상단(x≈44–120, y≈100–112, 자간 넓은 대문자, #0c0c0e)
- 헤더 텍스트: 우상단 **"증바람"**(한글 굵게 #2f3032), 아래 **"140.0 BPM / 00:01.2"**(t=1.0) … **"00:30.2"**(t=30.0) → 타임코드 = 재생시간 + 0.2 s. 헤더 밑줄 y=122, x43–676.
- 기타 화면 값: 하이웨이 "SCORE 0006190 / BAR 1.3", 블루패널 티커 **"DON'T LOOK AWAY * ⊙_⊙ * 140 BPM * NOW PLAYING: 250809 HARDCORE 2 * TRACKING: ON *"** (파일명 = "250809 HARDCORE 2"), CCTV 타임스탬프 "2026-10-31 23:00:16", 콘솔 상태줄 "BPM 140".
- 레이아웃 계열: **ORBIT-E (신규 제안: "캐릭터 좌측 + 리듬게임 하이웨이 하단형")**. ORBIT 공통 부품(헤더, FIG. HITS/LEDGER, 피아노롤, DEEP-FIELD ARRAY 콘솔)을 쓰지만 사진 패널 대신 마스코트 캐릭터 "ORBI" 패널, 블루프린트 3D 패널, 32×14 스텝 스트립, 리지 플롯, 리듬게임 하이웨이가 있음.

## 1. 전체 스타일 토큰
| 토큰 | 값 | 측정 방법 |
|---|---|---|
| 배경색 | #ededef (boxes bg 240,240,244) | boxes/px |
| 패널 배경 | #f2f3f4 | px |
| 패널 테두리 | #dcdcdf 1px, 반경 ≈6px, 대부분 패널 네 모서리에 ㄱ자 브래킷(진회색 2px, 길이 ≈8px) | px + 눈 |
| 주 강조색 | 로즈 레드 #c8788a(피아노롤 노트), 히트 레드 #d73d53(하이웨이 판정·레저 최신행 #9e7c85) | 최고 채도 px |
| 보조 강조색 | 블루프린트 블루 #274075(패널 바탕, 격자선 #4a68b0, 흰 선화), 핑크 레인 #fda4c6 / 외곽 #fab0d1, 라벤더 사다리꼴 외곽선 ≈#9a88d8, 콘솔: 코랄 알약 #f38871 + 자두색 막대 #341a37, 스트립 0/X 보라 #95738f | px |
| 잉크(텍스트)색 | #444346(레저 숫자), 라벨 회색 #8a8a90 | ink |
| 폰트 성격 | 로고 넓은 자간 산세리프 / 패널 라벨: 굵은 모노스페이스 대문자 7–9px("FIG. HITS / LEDGER") / 블루패널·캐릭터 패널: 픽셀풍 모노 + 한국어 고딕 / 하이웨이 콤보 숫자 굵은 모노 14px | 눈 |
| 여백 | 좌우 바깥 43–44px, 열 간격 17px(x266→283), 세로 간격 ≈8–17px | boxes |

## 2. 섹션 목록 (720×1280, 위→아래, 좌→우)
| # | 섹션 이름(화면 라벨 그대로) | rect x,y,w,h | 타입 |
|---|---|---|---|
| S0 | 헤더 ORBIT / 증바람 / 140.0 BPM / 타임코드 | 43,95,633,28 | text |
| S1 | 캐릭터 패널 "PLAYER SELECT … < character >" (ORBI) | 43,137,223,570 | image composite + glitch |
| S2 | 블루프린트/CCTV 패널 (VOLTAGE OVERLOAD / CAM 01–04) | 283,138,269,238 | 3D point-cloud + UI popups |
| S3 | FIG. HITS / LEDGER (소형, 3열) | 557,138,119,238 | table |
| S4 | 스텝 스트립 "GRID 32 x 14 / STEP nn / 16 / BASS xx" | 283,377,393,111 | step grid |
| S5 | 피아노롤 (C1–C5, 마디 번호, 스크롤) | 283,505,393,318 | piano roll |
| S6 | DEEP-FIELD ARRAY 콘솔 (소형) | 56,732,207,187 | console |
| S7 | FIG. HISTORY / RIDGES | 284,841,143,79 | ridge plot |
| S8 | 히트 테이블 (NO. TIME BAR BAND dB SHAPE) | 444,838,224,86 | table |
| S9 | 리듬게임 하이웨이 (SCORE / COMBO / BAR) | 56,937,611,208 | 3D lanes |
| FX | 전역 이벤트: 반전 플래시, 인페르노 팔레트, 패널 소멸, 전면 컷인 | 전체 | event |

## 3. 섹션별 상세

### S0 — 헤더
- **보이는 요소**: "ORBIT"(좌), "증바람"(우, ≈18px 굵게), "140.0 BPM / mm:ss.t"(≈8px 회색). 밑줄 y=122.
- **데이터 소스**: 고정 제목, 고정 BPM, 재생시간(+0.2s 오프셋).
- **움직임 규칙**: 타임코드만 매 렌더(15fps) 갱신.
- **재현 의사코드**: `textRight(\`140.0 BPM  /  ${fmt(t+0.2,'mm:ss.t')}\`, 676, 118)`
- **확신도**: 높음.

### S1 — 캐릭터 패널 (ORBI)
- **보이는 요소**: 
  - 중앙에 마스코트 "ORBI"(검은 트윈테일, 흰/빨강/검정 기하학 조각 의상, 머리 위 헤일로, 별 모양 받침대 위에 서 있음) — 3D 모델 또는 조각난 컷아웃. 각도가 시점마다 달라 3D 회전/포즈 변화 있음(t=4 측면, t=17 기타 치는 포즈 — 확신도 중간).
  - 캐릭터 주위를 도는 타원 텍스트 링 2–3개(3D 원근, "?????????"·"ERR_0x…"·"// SIGNAL_LOST" 류 문자열), 링 위 빨간 태그 박스 "ERR_0x1A9…", "ERR_0x5836", "ERR_0x1F71", "LOCK WAITING".
  - UI 오버레이(시점별 등장): 상단 "PLAYER SELECT"(좌) / "PRESS [X] TO START"(우), 캐릭터 카드 썸네일(우상단 ≈50×50), "ORBI  No.27" + 스탯 막대 3개 "flow / power / control", "no signal", 한국어 말풍선 "크리스타?"(판독 확신도 낮음), 터미널 박스("segfault? no. vibes. / sync beat 023 / hit 0.76 lvl 0.98 / render orbi.14 / bpm 140 . bar 006"), 작은 Win9x 대화상자 다수("LOADING heart 25%", "SIGNAL 100%", "BEAT_OVERFLOW", "girl.exe is dancing"), 하단 마퀴 "ORBI.EXE // ORB…", 맨 아래 "< character >".
  - 배경 장면이 바뀜(아래 타임라인): 검정+번개선(0–2.5s, 캐릭터 시안 틴트) / 파랑→라벤더 그라데이션 데스크톱(≈#4050c0→#a0a0f0, 3.3–13s) / 검정 + 흰 도트 VU 막대 + 노란 스마일 이모지 + 빨간 원·삼각(14–17s, "LIVE // …") / 무지개 RGB 글리치(20s) / "YOU." 클로즈업(21s) / 회색 스캔라인(25s) / 검정 + 대화상자(28s) / 검정 + 빨간 타깃 박스(32s).
- **데이터 소스**: 이미지/장면 세트(사전 제작), 비트·온셋(플래시/교체 트리거), BPM·마디(터미널 텍스트), 랜덤 에러 코드.
- **그리는 방식**: 캐릭터 = 날카로운 삼각 조각 + 수평 슬라이스 변위, RGB 분리(t=20, 24) 시 R/G/B 오프셋 ≈4–8px. 반전 플래시 = 패널 전체 색 반전(검정→흰).
- **움직임 규칙(regionActivity, median 3.98, p95 135, 정지프레임 39%)**:
  - **반전 플래시(2프레임=67ms, 패널 밝기 220+)**: 0.167, 0.567, 0.967, 1.233(인트로 ≈0.4 s 간격 = 박), 3.367, 4.233, 6.833, 7.633, 7.967, 8.233, 8.9, 9.367, 10.433, 10.767, 11.3, 12.1, 13.3, 21.133, 21.7, 22.633, 24.433, 24.9, 26.767 s.
  - **장면 교체(밝기 레벨 점프)**: 2.5(→87), 5.967(파랑 97), 7.5·7.833·8.1(검정 10, 수평 2분할 이미지), 9.1(151), 11.7(147, 반투명 크로스페이드), 13.567(검정 38), 20.9, 23.9, 26.1 s. 교체·플래시는 저역/중역 온셋 후 90–330 ms(요약 flashes delayMs).
  - 그 사이 연속 움직임: 텍스트 링 회전, 캐릭터 미세 떨림(매 렌더).
- **재현 의사코드**:
  ```
  scene = scenes[sceneIdx]; drawBg(scene); drawUIPopups(scene.popups, jitter)
  for ring in rings: drawEllipseText(ring.str, cx, cy+ring.dy, rx=110, ry=22, angle=t*ring.speed)  // 원근: 뒤쪽 글자 작게·흐리게
  drawCharacter(orbiSprite, cx, cy, pose=scene.pose); sliceGlitch(rows=rand(2,5), dx=±12) on onset
  if (onsetLowOrMid && rand()<0.5) invertFrames = 2                 // 67 ms
  if (barBoundary || strongOnset) sceneIdx = next
  if (invertFrames-- > 0) invert(panelRect)
  if (rgbMode) rgbSplit(panelRect, dx=6)
  ```
- **확신도**: 요소 높음 / 3D 여부 중간 / 장면 교체 규칙(마디 vs 온셋) 낮음.

### S2 — 블루프린트 / CCTV 패널
- **보이는 요소**:
  - 모드 A(블루프린트, 0–17.0 s, 27.6 s~): 바탕 #274075, 격자선 연청(≈26px 간격) + 굵은 테두리. 흰 점/문자로 렌더된 캐릭터 포인트클라우드(ASCII 아트 느낌), 주위 회전 링. 좌상단 라벨 "▮ VOLTAGE OVERLOAD" + "417 V"(t=1), 터미널 텍스트("…: too cute (143%)", "segfault? no. vibes.", "[..] loading …", "…: too cute (173%)", "…tracker.lock", "incoming c…", "???", "unknown …"), 흰 원 2개, 팝업 라벨 "SWF", "LOADING …", "CHECKSUM", "LOCK WAITING", 흰 테두리 사각 프레임(포커스 박스) 겹침, 우하단 "BEAT 023"/"BEAT 073" 카운터, 맨 아래 스크롤 티커(위 메타 참조, 가끔 기울어짐), 가운데 가로 띠 "ORBI.EXE // ORBI.EXE // …"(t=12).
  - 모드 B(CCTV 4분할, 14–17 s는 파랑, 17.03–27.2 s는 검정 배경): 2×2 화면 "CAM 01 … CAM 04", 각 화면 좌하단 "2026-10-31 23:00:16"(초 = 재생시간), "SUBJECT 01", "● REC", "NO SIGNAL", "LOADING heart 4/6", "LOCK ●●●●", 터미널("segfault? no. vibes. / > tracker.lock(…) / > sync beat 0… / > render orbi.js"), 검정 모드에서는 캐릭터가 RGB 분리 + 스캔라인.
  - 21.6 s: Windows식 대화상자 "… is not responding." + 버튼 2개(인페르노 팔레트 중).
- **데이터 소스**: 캐릭터 포인트클라우드(3D 모델 샘플), 비트 카운터, 재생시간, 랜덤 로그.
- **움직임 규칙(median 2.98, p95 58.7)**: 모드 전환 17.033 s(블루→검정 CCTV), 27.233–27.633 s(→블루). **반전 플래시**(흰 바탕+파란 선): 3.167(6f), 3.5(8f), 3.967(10f), 8.633(4f), 12.1(4f), 13.967/14.233/14.5(4f씩 교대 스트로브), 21.9, 22.3, 26.633, 27.367 s. 포인트클라우드·링은 매 렌더 회전/떨림.
- **재현 의사코드**:
  ```
  fill(#274075); grid(26px, #4a68b0); 
  pts = sampleModel(orbi, n=1500).rotateY(t*0.6); for p: char('.:+#'[depth], proj(p), #ffffff)
  rings: ellipse(rx=90,ry=18) rotating; popups: every beat spawn/destroy 1 label box (SWF, LOADING x/6, CHECKSUM)
  ticker: text(msg, x = 283 - (t*60 % msgW), 370, skewY = glitch? rand(-4,4)°:0)
  text(`BEAT ${pad(beatIdx,3)}`, 520, 360)
  if mode=='cctv': for k in 0..3: cam(k).draw(subjectView, `CAM 0${k+1}`, `2026-10-31 23:00:${pad(floor(t))}`)
  if flash: invert(rect)
  ```
- **확신도**: 요소 높음, 텍스트 일부 중간, 팝업 생성 규칙 낮음.

### S3 — FIG. HITS / LEDGER (소형)
- **보이는 요소**: 제목 "FIG. HITS / LEDGER", 우상 "● REC"(빨간 점). 컬럼 **NO. / TIME / BAND**(ORBIT-A의 BAR·dB 없음). 두 줄 구분선 아래 최신 행(로즈색 #9e7c85 + 밑줄) — 예 t=1: "0006 00:01.13 MID", "0005 00:00.91 MID", "0004 00:00.69 MID", "0003 00:00.47 HIGH", "0002 00:00.26 HIGH", "0001 00:00.05 HIGH". t=12: 0066 00:12.06 LOW … 0055. 12행까지, 아래로 갈수록 투명. 하단 이중선 + 요약 **"4 BARS 6 L0 M3 H3"**(t=1), **"4 BARS 27 L10 M6 H11"**(t=12), **"4 BARS 35 L6 M11 H18"**(t=25).
- **데이터 소스**: 대역별 온셋(LOW/MID/HIGH), 시간 0.01s, 최근 4마디 히트 수(합=L+M+H).
- **움직임 규칙**: 온셋마다 행 추가(위로 삽입, 나머지 아래로 밀림). 평균 ≈5.4 hits/s(0135 @ 25.13 s). t=25 부근 패널 전체 RGB 분리 + 가로 스캔라인 글리치.
- **재현 의사코드**:
  ```
  on onset(band): rows.unshift({no:++n, t, band}); rows.length=min(12)
  for i,r: text(pad(r.no,4), …, alpha=1-i*0.07, color = i==0? #9e7c85 : #444346)
  recent = hits.filter(h=> h.t > t - 4*barLen); footer(`4 BARS ${recent.length}  L${cnt.LOW} M${cnt.MID} H${cnt.HIGH}`)
  ```
- **확신도**: 높음.

### S4 — 스텝 스트립 "GRID 32 x 14"
- **보이는 요소**: 32개 세로 컬럼(각 ≈11px), 컬럼마다 반투명 회색 막대(높이 다양) + 행 점(C2, C3, C4 라벨 좌측, 14행 그리드의 노트 점). 아래 한 줄 32글자 **"0"/"X"**(보라 #95738f; X = 히트 스텝), 현재 스텝 칸은 보라 채움 사각(■). 현재 컬럼에 핑크 원형 글로우(#e9c1cd). 하단 라벨 "GRID / 32 x 14", "STEP / 12 / 16"(t=1) "02 / 16"(t=12), "BASS / E2"(t=1) "F#2"(t=12).
- **데이터 소스**: 16분 스텝 위치, 베이스 노트명(MIDI), 노트/온셋 히트.
- **움직임 규칙**: 커서 컬럼 고정(왼쪽에서 11번째, x≈395), 그리드가 왼쪽으로 스크롤(t=1과 t=12 패턴 다름). STEP 표기 = 16분 스텝 mod 16.
- **재현 의사코드**:
  ```
  step = floor(t / (60/140/4)); for c in 0..31: s = step - 10 + c
     bar(colX(c), heightFrom(noteDensity[s]), rgba(0,0,0,.08)); for n in notes[s]: dot(colX(c), rowY(n.pitch))
     char(hit[s]?'X':'0', colX(c), 470, #95738f); if c==10: rect filled #6a4a70
  radialGlow(colX(10), 430, r=18, #e9c1cd)
  labels: `32 x 14`, `${pad(step%16+1)} / 16`, noteName(bassNote)
  ```
- **확신도**: 중간(스크롤 방향 확인, 막대 높이 의미 낮음).

### S5 — 피아노롤
- **보이는 요소**: 왼쪽 건반(x283–310), 옥타브 라벨 C5, C4, C3, C2, C1. 상단 마디번호(1,2,3,4,5 …), 마디 폭 ≈78px, 재생선(진회색 1px + 상단 ▼). 노트 = 로즈 #c8788a 둥근 사각(높이 ≈5px), 짧은 노트는 작은 막대 반복(C4–C5 16분 패턴), 베이스(C2 부근) 긴 노트.
- **데이터 소스**: MIDI 노트, 마디(140 BPM, 1마디 1.714 s).
- **움직임 규칙**: 처음엔 마디 1부터 정지된 화면에서 재생선이 오른쪽으로 이동, 재생선이 x≈408(패널 폭의 ≈32%)에 도달한 뒤에는 재생선 고정 + 노트가 왼쪽으로 스크롤(t=12: 보이는 마디 7–11, 재생선 = 마디 8.0).
- **재현 의사코드**:
  ```
  pxPerBar=78; head = 310 + pos*pxPerBar  (pos = t/1.714)
  if head > 408: scroll = head-408; head=408
  for n: x = 310 + n.startBar*pxPerBar - scroll; roundRect(x, pitchY(n.p), n.lenBar*pxPerBar, 5, r=2, #c8788a)
  line(head, 515, head, 820, #555); triangle(head, 512)
  ```
- **확신도**: 높음.

### S6 — DEEP-FIELD ARRAY 콘솔 (소형)
- **보이는 요소**: 코랄 알약 **"ORBIT"**(#f38871, 흰 글씨) + **"DEEP-FIELD ARRAY"** + "SIGNAL ALIGNMENT / NODE 01 / BAR 001"(t=12에는 NODE 08 / BAR 008 류로 바뀜), 우상 알약 "● ONLINE". 서브패널 "ALIGN / 6 BANDS": 6행 ALIGN 01–06(작은 부라벨 SUB/BAS/… 3글자) + **수평 레벨 미터**(자두색 #341a37 채움, 길이 = 레벨) + 오른쪽 3자리 값("014", "017", "035" …) + 작은 체크박스(일부 코랄로 켜짐). 미터 아래 "DRIFT" + 눈금 "0 25 50 75 100"(?) + 파형(t=1 노이즈형, t=12 큰 사인형 3주기). 서브패널 "STEP GRID / 1-16": 4×4 노치 타일(보라 채움 = 지나간/활성 스텝, 현재 스텝 진한 테두리). 오른쪽 세로 코드열(매 렌더 랜덤 3글자: ZX1, 5GY, 624, 0, 33Q, HHL, P06, 2, MCA, LKG, BWZ, 5 / FRC, 3L9, 4Y8, N, RR6, J1D, X9P, X, H1S, M4R, T1G, E). 하단 진행바: 사선 해칭 채움 + 문구 **"ALIGNMENT IN PROGRESS"**(t=1) → **"CALIBRATING █"**(t=12, 커서 깜빡임), 우측 "NODE". 상태줄 **"LUFS -- / PEAK -5.8 DB / BPM 140 / KICK ○○○○ / STEP 03/16"**.
- **데이터 소스**: 6대역 레벨, 파형, 16분 스텝, 피크 dB, 마디 번호.
- **움직임 규칙**: 레벨 미터 매 렌더, 타일은 16분 스텝마다 이동, 코드열 매 렌더 랜덤, 진행바는 마디마다 증가(추정).
- **재현 의사코드**: DgBydYST3qk.md S1 참고(같은 컴포넌트, 색만 코랄/자두). `meterW = level[b]*48; text(pad(round(level[b]*100),3))`
- **확신도**: 높음(구성) / 진행바 규칙 낮음.

### S7 — FIG. HISTORY / RIDGES
- **보이는 요소**: 제목 "FIG. HISTORY / RIDGES", 가로 리지 라인 ≈16개(위→아래 시간순, 회색 → 맨 아래 최신 핑크/빨강), 각 라인은 좌우 대칭 스펙트럼(축 라벨 "HIGH  LOW  HIGH" — 저역이 가운데), 가운데가 솟는 산 모양. 주석 "PEAK 0.384"(t=1), "PEAK 0.168"(t=12) + 점 마커.
- **데이터 소스**: FFT 스펙트럼 히스토리(미러), 최대 피크 값.
- **움직임 규칙**: 매 렌더 새 라인 추가·위로 밀림(Joy Division 스타일).
- **재현 의사코드**:
  ```
  hist.push(mirror(fftLog(32))); keep 16
  for i,row in hist: y = 905 - i*4; polyline(x=290..420, y - row*20, color = i==0? #e07a90 : rgba(80,80,90,.6-i*.03)); fill below with panelBg (occlusion)
  text(`PEAK ${peak.toFixed(3)}`, xPeak, yPeak)
  ```
- **확신도**: 중간.

### S8 — 히트 테이블 (상세)
- **보이는 요소**: 컬럼 **NO. / TIME / BAR / BAND / dB / SHAPE**, "● REC". 3행만(최신 로즈색). 예 t=1: "0006 00:01.13 1.3.1 MID -8.2 ~", "0005 00:00.91 1.3.1 MID -5.1", "0004 00:00.69 1.2.2 MID -1.5". SHAPE = 작은 엔벌로프 곡선(≈70px). 하단 **"LAST 4 BARS 5  LOW 0  MID 3  HIGH 3  5.0/s"**, t=12 "LAST 4 BARS 27 LOW 10 MID 6 HIGH 11 5.1/s", t=25 "… 35 LOW 6 MID 11 HIGH 18 5.2/s".
- **데이터 소스**: S3와 동일 온셋 스트림 + 마디.박.16분 + dB + 온셋 전후 엔벌로프.
- **움직임 규칙**: 온셋마다 갱신. hits/s = 최근 4마디 평균.
- **재현 의사코드**: `rows=hits.slice(-3).reverse(); shape=polyline(env[t-0.05..t+0.2]); rate=(recent.length/(4*1.714)).toFixed(1)+'/s'`
- **확신도**: 높음.

### S9 — 리듬게임 하이웨이
- **보이는 요소**: 패널 x56–667, y937–1145, 바탕 #e8e6e9 + 가장자리 핑크 글로우. 원근 사다리꼴(바닥 x≈143–598 @y≈1129 판정선, 꼭대기 x≈344–399 @y≈960), 외곽선 라벤더. 레인 7개(번갈아 #fda4c6 / 더 연한 핑크), 가운데 가로 보조선 y≈979. 노트 = 회분홍 납작 막대(멀수록 작음), 롱노트 = 레인 따라 이어진 진한 띠(회색 반투명 컬럼 + 빨간 중심선). 판정선에서 맞은 노트는 빨강 #d73d53 굵은 바 + 아래 노트명("E2", "E4", "F#2", "D#3"), 판정 문구 **"GREAT"**/**"PERFECT"**(회보라, 레인 옆). 상단 중앙 콤보 숫자 **"10" / "89" / "157" / "217"** + 작은 "COMBO", 좌상 **"SCORE 0006190"**(t=1) "0044078"(t=12) "0135049"(t=30) + 그 밑 얇은 진행바(곡 진행률), 우상 **"BAR 1.3" / "BAR 8.1" / "BAR 18.3"**(마디.박).
- **데이터 소스**: MIDI 노트(레인 = 피치 → 7레인 매핑, 미확인), 노트 시작 시각에 판정, 콤보 = 누적 노트 수, 점수 누적.
- **움직임 규칙**: 노트가 꼭대기에서 판정선으로 원근 스크롤(연속). 노트 도착 시 판정 플래시 + 콤보 증가.
- **재현 의사코드**:
  ```
  lookahead=2 bars; for n in notes where 0 <= n.t - t <= lookahead:
     z = (n.t - t)/lookahead; y = lerp(1129, 960, z^0.6); lane=mapPitchToLane(n.p,7)
     x = lerp(laneX_bottom(lane), laneX_top(lane), (1129-y)/169); w = lerp(60, 8, ...)
     roundRect(x, y, w, h(z), fill #d8b0b8, stroke #b07888)
  for n just hit (|n.t-t|<0.08): rect(laneX, 1124, 60, 8, #d73d53); text(noteName(n.p), laneX, 1140); judge = 'GREAT'|'PERFECT'
  combo += hits; score += 1000*... ; text(combo, 360, 952, bold 14px); text(`SCORE ${pad(score,7)}`, 62, 946); text(`BAR ${bar}.${beat}`, 640, 946)
  ```
- **확신도**: 요소 높음 / 레인 매핑·점수 공식 낮음.

### FX — 전역 이벤트 "붕괴 시퀀스" (21.1–22.95 s)
- 21.133 (frame 634): 저역/중역 온셋(21.10) 직후 33ms, **모든 패널에 인페르노(열화상) 팔레트 적용**(검정→보라→주황→노랑, 화면 밝기 200→143). 캐릭터 패널은 "YOU." 클로즈업.
- 21.70 (f651): 캐릭터 패널·콘솔·소형 레저·스트립·리지 패널 사라짐(배경색으로). 블루 패널(주황 장면), 피아노롤(자홍), 히트 테이블, 하이웨이만 남음.
- 22.00 (f660): 블루 패널 + 피아노롤만 남음(밝기 214).
- 22.30–22.567 (f669–677, 9프레임): **빈 화면(헤더만)**, 완전 정지(diff 0).
- 22.60–22.93 (f678–688): **전면 컷인 스트로브** — 흰 바탕 + 빨강/검정 3D 텍스트 링("…SOUL_NOT_FOUND || SEGFAULT // ERR_0x6DD8", "PARA RA…", "RAM MAYHEM *")(22.633) ↔ 검정 바탕 + 폭발한 흰 캐릭터 블룸·파티클·링(22.70, 22.767) ↔ 흰 블룸 반전(22.833) 교대, 프레임마다 밝기 94/252/93/55/144/89.
- 22.933 (f688): 정상 레이아웃 복귀(캐릭터 패널 검정 배경, 블루패널 CCTV 검정 모드).
- **재현 의사코드**:
  ```
  at 21.13: palette = INFERNO (map luminance → inferno LUT on every panel)
  at 21.70: hide([S1,S3,S4,S6,S7]); at 22.00: hide([S8,S9]); at 22.30: hide(all panels) & freeze
  22.60..22.93: every frame toggle fullScreen(frameA: white+textRings, frameB: black+bloomCharacter, frameC: invert(B))
  at 22.93: restore all, palette=NORMAL, S2.mode='cctv-dark'
  ```

## 4. 타임라인 (프레임 단위 주요 이벤트)
| t(s) | frame | 이벤트 | 근거 |
|---|---|---|---|
| 0.167 / 0.567 / 0.967 / 1.233 | 5 / 17 / 29 / 37 | S1(+S2 일부) 반전 플래시 2프레임, ≈0.4s 간격 | S1 RA 밝기 222, summary flashes |
| 2.5 | 75 | S1 배경 교체(검정→중간톤) | RA |
| 3.167–3.967 | 95–119 | S2 반전 3회(6/8/10f), S1 반전 3.367, 장면 파랑 데스크톱 | RA |
| 5.967 | 179 | S1 파랑 데스크톱 장면 | RA br 97 |
| 6.833–13.3 | 205–399 | S1 반전 플래시 다수(박/온셋 동기, delay 90–330ms) | flashes |
| 11.7 | 351 | S1 반투명 크로스페이드 장면 | RA, sheet |
| 13.967–14.5 | 419–435 | S2 4프레임 단위 반전 스트로브 ×3 | RA |
| 17.033 | 511 | S2 블루→검정 CCTV 모드 | RA segs |
| 21.133 | 634 | 인페르노 팔레트 | summary darker 19f |
| 21.70 / 22.00 | 651 / 660 | 패널 소멸 단계 1/2 | F br |
| 22.30–22.567 | 669–677 | 빈 화면 정지 | diff 0 |
| 22.60–22.933 | 678–688 | 전면 텍스트링/블룸 스트로브 | diff 150–160 |
| 22.933 | 688 | 복귀 | F |
| 23.9, 24.433, 24.9, 26.767 | 717, 733, 747, 803 | S1 반전 | RA |
| 25 | 750 | S3·S7·S8 RGB 분리 + 스캔라인 | sheet |
| 27.233–27.633 | 817–829 | S2 검정→블루 복귀(반전 27.367) | RA |
| 28.5~32.4 | — | 움직임 감소(motionPerSecond 1.8→0.3), 마무리 | summary |

## 5. 측정치 (K.summary)
- diff p50 1.80 / p90 11.88 / p99 39.29 / max 160.69. 밝기 중앙값 194.2.
- "cuts"(diff>12) 다수(40+) — 실제 컷이 아니라 S1/S2 장면 교체·반전 플래시. 진짜 전면 컷은 22.60–22.93 하나.
- 플래시: 밝아짐 2프레임(67ms) 반복 다수, 어두워짐 21.133(19f, 633ms, peak −55.8, 온셋 21.10 후 33ms), 22.0 이후 −139 피크(빈 화면/스트로브).
- motion↔audio 상관: rms 최고 lag+2 0.172, low lag+2 0.131, **mid lag+2 0.264(최고)**, high ≈0. → 중역 온셋 후 ≈67ms 반응.
- 온셋/초: low 1.76, mid 3.34, high 3.80, rms 1.08. 첫 rms 온셋 2.60 s(그 전은 약한 인트로).
- 템포: 자기상관 lag 43 → **139.5 BPM**(표기 140 일치), low IOI 최빈 0.43 s(=1박), 0.30–0.32 s.
- 6×10 활동 그리드(행=128px):
  ```
  1   1    1.1  1.1  1.1  1.1
  11.5 15.7 11.7 12.8 9.5 5.1     ← y128–256: S1 상단 + S2
  11.5 18.8 12.3 13.1 8.3 3.7
  12.9 23.1 5.6  1.8  1.7 1.5     ← S1 중앙(최대 23.1)
  12.6 20.2 6.7  3.1  2.9 2.5
  6.6  9.5  3.4  1.8  1.7 1.8
  4.1  3.1  2.2  3.1  4.2 2.2     ← 콘솔/리지/테이블
  1.5  1.6  2.2  3.1  1.3 1.4
  1.4  1.9  3.3  7.5  3.3 1.4     ← 하이웨이 중앙(노트 흐름)
  1    1.1  1    1.1  1.1 1
  ```
- 초당 움직임: 7.4 5.3 2.7 5.3 3.8 1.8 6.3 6.2 9.8 4.2 6.7 5.6 4.6 6.1 2.4 2.4 2.2 3.8 3.1 3.5 4.3 9.9 **30.7**(22s) 3.8 6.4 4.6 8 3.7 1.7 1.8 1.3 0.4 0.3

## 6. 다른 릴스와의 차이점
- **이 릴스에만 있는 것**: 마스코트 "ORBI" 캐릭터 패널(PLAYER SELECT/ORBI No.27/flow·power·control/"< character >"), 블루프린트 포인트클라우드 + CCTV 4분할 모드, 하단 스크롤 티커("DON'T LOOK AWAY … NOW PLAYING: 250809 HARDCORE 2 …"), GRID 32×14 스텝 스트립(0/X 줄), FIG. HISTORY / RIDGES, 리듬게임 하이웨이(SCORE/COMBO/GREAT·PERFECT/BAR), 인페르노 팔레트 스왑 + 패널 단계적 소멸 + 전면 텍스트링 스트로브 시퀀스, 15fps 렌더 캐던스.
- **공통**: 헤더(ORBIT/증바람/BPM/타임코드 — 제목 "증바람"은 DgBydYST3qk와 동일, 툴 기본 제목일 가능성), FIG. HITS / LEDGER(축소판), 피아노롤, DEEP-FIELD ARRAY 콘솔(DgBydYST3qk의 상단 콘솔과 같은 컴포넌트를 소형·코랄 색으로).
- **빠진 것**: 사진 패널, SPECTROGRAPH, HALFTONE 스펙트럼, 아크 패널.
