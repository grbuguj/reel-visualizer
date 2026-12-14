# Reel Visualizer

9:16 캔버스에 칸을 그리고 섹션(시각화 패널)을 배치한 다음, 브라우저에서 틀어주는 음악에 맞춰 반응하는 화면을 만드는 도구.
`analysis/`에는 레퍼런스 릴스 20개를 프레임 단위로 분석한 스펙이 들어 있음.

## 실행
```
cd app
python -m http.server 5178 --bind 127.0.0.1
```
브라우저에서 http://localhost:5178 열기 (Windows는 `app/start.bat` 더블클릭).

## 폴더
- `app/` — 앱 (engine.js 오디오 분석 · worklet.js 온셋 감지 · sections*.js / photo.js 섹션 · presets*.js 프리셋 · editor.js 편집기)
- `analysis/reels/<ID>.md` — 릴스별 섹션·요소 스펙
- `analysis/kit.js` — 분석에 쓴 브라우저 도구
