@echo off
cd /d "%~dp0"
echo Reel Visualizer: http://localhost:5178  (close this window to stop)
start "" http://localhost:5178
python -m http.server 5178 --bind 127.0.0.1
