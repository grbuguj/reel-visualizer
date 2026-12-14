# DgO0vSUT8N_ — riffle 협찬: 브라우저 DAW "RIFFLE/MILKOI" 화면 녹화(가로 팬) + ORBIT 계열 계측 패널 3개(SPECTRUM/HALFTONE, WAVEFORM/CONTOUR, STEREO/VORTEX) 오버레이

## 0. 메타
- URL: https://www.instagram.com/reel/DgO0vSUT8N_/
- 캡션: embed에 캡션 본문 없음. 작성자 "milkoi124 및 riffledotstudio"(공동 게시, 협찬), "오리지널 오디오", 좋아요 1,140개.
- 재생 가능 여부: video
- 길이 41.166 s / 30 fps / 720×1280 / 오디오 41.05 s (1234 프레임)
- 브랜드: "ORBIT" 로고·헤더 **없음**. 화면 안의 툴 이름: **"RIFFLE/MILKOI"**(DAW 프로젝트 제목, riffle 웹 스튜디오 UI).
- 화면 값: DAW "100 bpm", "–"(키 미지정), "4/4"; 트랙 "Phazy Reso"(클립 "Piano"), "Electric Finger Bass"(클립 "Bass"), "Audio 1"(클립 "funk_01_drum_loop_funk_132" 반복); 하단 버튼 "+ Audio", "+ Instrument", "+ Sampler".
- 레이아웃 계열: **RIFFLE-AD (신규)** = "상단 중앙 FIG. SPECTRUM/HALFTONE + 중단 전폭 DAW 화면(가로 패닝) + 하단 좌 WAVEFORM/CONTOUR · 우 STEREO/VORTEX". 계측 패널은 ORBIT-A/D와 같은 디자인 언어(모노 라벨, ㄱ자 브래킷, LOUDEST HIT, CORRELATION/WIDTH/BALANCE).

## 1. 전체 스타일 토큰
| 토큰 | 값 | 측정 방법 |
|---|---|---|
| 배경색 | #f0f0f0 (98.6%) + 연회색 점 격자(점 ≈1.5px #d8dce0, 간격 ≈20px) | K.colors / 눈 |
| 패널 배경 | 스펙트럼 #f0f0ec(크림), 하단 두 패널 #d8d8d8~#d8d8e4(회청, 더 어두움) | K.colors |
| 패널 테두리 | 스펙트럼: 테두리 거의 없음, 코너 ㄱ자 브래킷(회색 10px). 하단: 1px #c8c8c8, 반경 ≈3px + ㄱ자 브래킷. STEREO 코너에는 파란 수채 원형 얼룩 장식 | 눈 |
| 주 강조색 | 하프톤 점 회청 #84909c / #909ca8, 스테레오 루프 #4050c0~#6070d0 | K.colors |
| DAW 색(riffle UI) | 신스 트랙 시안 #c0f0fc(노트 #54c0cc), 베이스 라임 #e4fc90(노트 #b4cc24), 오디오 트랙 연청 #e4ecfc / 오디오 클립 #90a8fc + 파형 #3060fc, 창 테두리 파랑 #5070e0 2px 반경 ≈16px, 플레이헤드 핑크레드 #e0507a + 상단 ▼ | K.colors |
| 잉크색 | #333 (라벨), DAW 글씨 #222 산세리프 | |
| 폰트 | 계측 패널: 모노 대문자 5–7px; DAW: 둥근 산세리프(riffle UI), bpm 모노 | 눈 |
| 여백 | 하단 패널 x42–473 / 490–675, 간격 17px | boxes |

## 2. 섹션 목록
| # | 섹션 이름 | rect x,y,w,h | 타입 |
|---|---|---|---|
| S1 | FIG. SPECTRUM / HALFTONE | 132,88,468,237 | halftone spectrum |
| S2 | DAW 화면 "RIFFLE/MILKOI" (트랜스포트 + 3트랙) | 0,355,720,450 (창 자체는 프레임보다 넓고 가로로 이동; t=0.3 창 왼쪽 x≈72) | screen recording |
| S3 | FIG. WAVEFORM / CONTOUR | 42,880,431,260 | scrolling waveform |
| S4 | FIG. STEREO / VORTEX | 490,884,185,255 | stereo rose/vortex |

## 3. 섹션별 상세

### S1 — FIG. SPECTRUM / HALFTONE
- **보이는 요소**: 좌상 "FIG. SPECTRUM / HALFTONE"(모노 6px). 하단 축선 + 촘촘한 작은 눈금 + 대역 라벨 "SUB  LOW  LOW MID  MID  HIGH  AIR"(6구간 균등, 구간 경계에 긴 눈금). 하프톤: 열 간격 ≈7px, 행 간격 ≈7px의 원형 점, 아래(기준선 쪽)일수록 점이 크고 진함(#84909c), 위로 갈수록 작고 연함(#c8d8e4 시안기). 외곽선 = 회색 1px 스펙트럼 엔벌로프. 그 위 회색 **점선** = 피크 홀드 곡선(천천히 하강). 피크 주석: 작은 보라 사각 마커(□, #8080d0) + 사선 리더라인 + "PEAK / HIGH" / "0.597"(t=12), "PEAK / MID" / "0.692"(t=30), "PEAK / HIGH 0.385"(t=20 근처, 확신도 중간). 축 중앙(MID 시작) 부근 짧은 진한 세로 눈금 = 현재 피크 위치 마커.
- **데이터 소스**: FFT 스펙트럼(로그 주파수 → 6대역 라벨), 정규화 0–1, 최대 피크 대역명.
- **그리는 방식**: 점 반경 = f(열 높이에서의 깊이) — 각 열은 엔벌로프 아래만 채움; 점 크기는 기준선에서 1.0 → 엔벌로프 근처 0.3.
- **움직임 규칙**: 연속(median 2.37) + 비트 스파이크 13개(1.4, 11.0, 15.8, 20.6, 21.2, 22.4, 23.6, 26.0, 30.2, 30.8, 32.0, 33.2, 35.6 — 0.6 s = 100 BPM 1박의 배수 간격) = 킥/스네어 순간 스펙트럼 급변. t=0.3에는 거의 평평한 저레벨. 40.8 s(프레임 1224)에서 패널 통째로 사라짐.
- **재현 의사코드**:
  ```
  env[x] = smooth(specNorm(logf(x)), 0.4); hold[x] = max(hold[x]*0.985, env[x])
  for col x step 7: for row y from base up to base-env[x]*H step 7:
      depth = (base - y)/(env[x]*H); r = lerp(3.2, 0.8, depth)
      circle(x, y, r, mix('#84909c','#cfe0ea', depth))
  stroke(env, 1px #999); dotted(hold, 1px #aaa, dash 2/3)
  pk = argmax(env); marker square at pk; leader to label `PEAK / ${bandName(pk)}` + env[pk].toFixed(3)
  axis ticks + labels SUB LOW LOW MID MID HIGH AIR
  ```
- **확신도**: 높음(라벨), 중간(점 크기 함수).

### S2 — DAW 화면 (RIFFLE/MILKOI)
- **보이는 요소** (t=0.3 기준, 좌→우):
  - 상단 플로팅 트랜스포트 필(흰 둥근 캡슐, y≈360–392, x≈60–330): ⏮(처음으로), ■(정지), ●(빨강 녹음), ⟲(루프), 메트로놈 아이콘, ⤢(확장). 오른쪽 별도 원형 버튼(셔츠/스킨 아이콘).
  - 창(흰 배경, 파란 2px 테두리, 큰 반경): 제목 "RIFFLE/MILKOI"(굵은 산세리프 ≈16px), 그 아래 칩 3개 "100 bpm" | "–" | "4/4".
  - 트랙 헤더(좌측 ≈215px 폭): ① 시안 카드 — 피아노 아이콘, "Phazy Reso", S / M / FX(진청 원) / "…", 볼륨 슬라이더(흰 바 + 세로 눈금), 팬 노브. ② 라임 카드 — "Electric Finger Bass", 동일 버튼, FX(올리브 원). ③ 파랑 카드 — 파형 아이콘, "Audio 1", S M FX …(트랙 선택 상태로 진한 파랑). 하단 "+ Audio", "+ Instrument", "+ Sampler" 버튼.
  - 타임라인: 상단 마디 번호 룰러(1, 2, 3, …, 18까지 확인), 회색 루프 영역 바, 시안 레인 = "Piano" 클립(MIDI 노트: 짧은 대시 + 긴 바, 진청 #54c0cc), 라임 레인 = "Bass" 클립(긴 베이스 노트 라인 #b4cc24, 마디 2부터), 오디오 레인 = "funk_01_drum_loop_funk_132" 반복 클립(둥근 파랑 블록, 진청 파형, 마디 ≈9부터 연속 배치), 세로 플레이헤드(핑크레드 1px + ▼).
- **데이터 소스**: 실제 riffle 앱 재생 화면(녹화). 비주얼라이저가 생성한 것이 아님.
- **움직임 규칙**: 플레이헤드가 오른쪽으로 진행하고, **창 전체가 왼쪽으로 패닝**(카메라 이동/스크롤). 0–≈6 s 창 고정(왼쪽 x≈72), 이후 계속 왼쪽 이동해 t≈30 s에 창 오른쪽 끝 x≈598, t=40.9에 ≈385(≈20 px/s, 확신도 낮음). 패닝 중 트랜스포트·트랙 헤더는 화면 밖으로 나감. regionActivity daw median 1.14, p99 2.77, 스파이크 0 = 부드러운 연속 이동. motionPerSecond가 0.2→2.0(26 s)→0으로 종 모양 = 패닝 속도 ease-in/out.
- **재현 의사코드**(우리 엔진에서 대체 구현 시):
  ```
  camX = easeInOut(t / dur) * (dawWidth - 720)      // pan
  drawDawWindow(x = 72 - camX, y = 395, tracks=[{name:'Phazy Reso',color:'#c0f0fc'}, {name:'Electric Finger Bass',color:'#e4fc90'}, {name:'Audio 1',color:'#e4ecfc'}])
  barPx = …; playheadX = 72 - camX + headerW + (t * bpm/60/4) * barPx
  line(playheadX, 395, playheadX, 800, '#e0507a'); triangle at top
  ```
- **확신도**: 높음(텍스트), 낮음(패닝 속도 곡선).

### S3 — FIG. WAVEFORM / CONTOUR
- **보이는 요소**: "FIG. WAVEFORM / CONTOUR"(좌상), ㄱ자 브래킷, 수평 중앙선, 연청 세로 막대 진폭 + 회색 상하 contour 꺾은선, 오른쪽 끝 진파랑 세로 플레이헤드, 하단 축선 + 마디 번호(t=1: "1"; t=12: "4","5"; t=30: "11","12","13"), "LOUDEST HIT" 주석 + 리더라인 + 점 마커: "1.00  T+1.85"(t=1), "1.00  T+11.65"(t=12), "1.00  T+25.55"(t=30) — 최대값이 정규화 1.00으로 고정, 시각만 갱신(최근 창 내 최대를 표시하는 것으로 보임). 좌하 "RMS" / "-24.5 dB"(t=1), "-20.1 dB"(t=12), "-25.3 dB"(t=30).
- **데이터 소스**: 오디오 진폭, 창 내 최대 피크 시각, RMS.
- **움직임 규칙**: 연속 스크롤(median 1.98, 스파이크 없음). 창 폭 ≈2.5–3마디. t=1에 이미 "T+1.85"가 찍혀 있어 **비주얼라이저 시계가 영상 시간보다 ≈+0.9 s 앞섬**(오버레이 싱크 오프셋; 확신도 중간). 40.867 s(프레임 1226)에 패널 소멸.
- **재현 의사코드**: DgR1Q8Tz9Oi S2와 동일, 단 LOUDEST HIT = 현재 창 안의 최대(정규화해서 1.00).
- **확신도**: 중간.

### S4 — FIG. STEREO / VORTEX
- **보이는 요소**: "FIG. STEREO / VORTEX"(좌상), 패널 4코너에 파란 수채 원 얼룩(반투명 #a0b8f0), 배경 점 격자(#c0cce0). 축 라벨 "M"(위, 그 아래 작은 보라 점+링 = M 레벨 마커), "L"(좌), "R"(우). 중앙에 진한 파랑 원(반경 ≈8px, #4050c0) + 그 둘레로 **장미곡선(로즈) 꽃잎 루프** 다중 겹선(1px #5060c0, alpha 0.6): t=12 6엽, t=20 3엽(꽃잎 수가 변함), 주변 연청 점·작은 원들 흩뿌림. 하단 3개 수치 "CORRELATION +0.88 / WIDTH +0.41 / BALANCE -0.08"(t=12), "+0.92 / +0.32 / +0.03"(t=20), "+0.97 / +0.20 / -0.03"(t=30), "+0.87 / +0.41 / -0.02"(t=1).
- **데이터 소스**: L/R 샘플 → mid/side; 상관계수, 폭, 밸런스. 꽃잎 수/크기는 side 에너지·대역에 따라 변하는 것으로 추정(확신도 낮음).
- **움직임 규칙**: 연속(median 1.88), 스파이크 없음 → 프레임마다 루프 재계산, 회전.
- **재현 의사코드**:
  ```
  k = 3 + round(width*8) ; R = 30 + 60*sideRms
  for layer in 0..4: path θ∈[0,2π]: r = R*|cos(k*θ/2 + phase+layer*0.1)| ; rotate by t*0.3
     stroke 1px '#5060c0' alpha .5
  fillCircle(center, 8 + 10*midRms, '#4050c0'); scatter 30 dots around (alpha .3)
  M marker at top: y = cy - 60*midLevel
  texts CORRELATION corr / WIDTH width / BALANCE bal  (sign-prefixed, 2 decimals)
  ```
- **확신도**: 중간(텍스트), 낮음(꽃잎 수 결정 규칙).

## 4. 타임라인
| t(s) | frame | 이벤트 | 근거 |
|---|---|---|---|
| 0.0–0.43 | 0–13 | 정지(스펙트럼 평평), DAW 창 전체 보임 | spec activity ≈0 |
| 1.33 | 40 | 첫 저/중역 온셋, 스펙트럼 스파이크 1.4 | onsets / spec spike |
| 3.74 | 112 | rms 첫 온셋 | summary |
| ≈6 | ≈180 | DAW 창 패닝 시작 (확신도 낮음) | sheet |
| ≈9 마디 | — | Audio 1에 funk_01_drum_loop 클립 구간 진입(화면에 보이기 시작 ≈t 16) | sheet |
| 20–24 | 600–720 | 드럼 루프로 rms 온셋 밀집(20.07, 20.52, 20.83, 22.02 …) | onsets_rms |
| 26 | 780 | 화면 움직임 최대(패닝 속도 피크) | motionPerSecond / firstBigVisual |
| 40.8 | 1224 | SPECTRUM 패널 소멸 | spec region 0 |
| 40.867 | 1226 | WAVEFORM / STEREO 패널 소멸, DAW만 남음 | wave/stereo spike 21.6 |

## 5. 측정치
- diff p50 1.24 / p90 1.89 / p99 2.25 / max 3.62. 컷 0, 플래시 0(글리치·반전 없음).
- motion↔audio 상관: rms 최고 lag +2 (0.482), low +2 (0.341), mid +2 (0.489), high +1 (0.508) — 패널들이 오디오에 고르게 반응.
- 온셋/초: low 1.14, mid 1.14, high 0.22, rms 1.02. 템포 후보 autocorr 66.7 BPM(=100 BPM의 2/3? 확신도 낮음), 화면 표기 100 bpm, 스펙트럼 스파이크 간격 0.6 s 배수 → 100 BPM 지지.
- 6×10 활동 그리드: 행1(스펙트럼, y128–256) 2.2–7.0 최대, 행3·5(DAW 레인) 1–2.9, 행7–8(하단 패널) 1–3.1.
  ```
  0.2 0.1 0.4 0.4 0.1 0.2
  0.2 2.2 4.5 7 3.5 0.2
  0.4 0.4 0.5 0.5 0.3 0.2
  2.3 2 2.1 2.2 1.9 1.7
  1.1 0.9 1 1.1 0.9 0.8
  1.9 2.1 2.5 2.9 2.8 2.7
  0.3 0.2 0.1 0.2 0.2 0.2
  1 2.5 2.3 1.6 3.1 1.3
  1.1 2.2 2.2 1.7 1.1 0.4
  0.2 0.2 0.2 0.2 0.2 0.2
  ```

## 6. 다른 릴스와의 차이점
- ORBIT 헤더(로고·곡 제목·BPM/시간) 없음, 사진·가사·글리치·LEDGER·피아노롤 없음.
- 중심 콘텐츠가 **실제 DAW(riffle) 화면 녹화** + 가로 패닝 — 광고용 구성.
- 이 릴스에만 있는 것: **FIG. STEREO / VORTEX**(장미곡선 꽃잎 루프, M/L/R 축, 코너 수채 얼룩), 스펙트럼 HALFTONE의 **점선 피크홀드 곡선**과 "PEAK / <대역> 값" 주석(ORBIT-A의 "PEAK / LOW MID 0.931"과 같은 문법), 배경 점 격자.
- WAVEFORM/CONTOUR는 DgR1Q8Tz9Oi와 동일 컴포넌트(가로로 넓은 버전).
- 마지막 2프레임에서 오버레이 패널이 끊기듯 사라짐(오버레이 녹화가 DAW 녹화보다 짧음).
