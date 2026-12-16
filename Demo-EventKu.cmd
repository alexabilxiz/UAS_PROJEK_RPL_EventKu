@echo off
setlocal
cd /d "%~dp0frontend" || exit /b 1
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22 || (m===22 && n>=12) ? 0 : 1)" 2>nul
if errorlevel 1 (
  echo Pasang Node.js 22.12 atau lebih baru beserta npm terlebih dahulu.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  echo Instalasi pertama memerlukan internet.
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto gagal
)
set "VITE_SHOW_DEMO_ACCOUNTS=true"
echo Demo lokal memakai data simulasi. Tekan Ctrl+C untuk berhenti.
call npm.cmd run dev:demo -- --open /events
if errorlevel 1 goto gagal
exit /b 0
:gagal
echo Periksa pesan di atas. Pastikan port 5174 bebas dan dependensi lengkap.
pause
exit /b 1
