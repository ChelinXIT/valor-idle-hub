@echo off
chcp 65001 >nul
title Valor Idle Hub
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao foi encontrado. Instale a versao LTS em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)

if not exist package.json (
  echo Nao achei o package.json aqui. Extraia o ZIP inteiro e abra este arquivo de dentro da pasta extraida.
  pause
  exit /b 1
)

rem O Electron so esta pronto se existir o electron.exe.
if not exist "node_modules\electron\dist\electron.exe" (
  echo Instalando. Pode levar alguns minutos, nao feche esta janela...
  call npm install
  rem Versoes novas do npm bloqueiam o download do Electron. Rodamos esse passo na mao.
  if exist "node_modules\electron\install.js" (
    echo Baixando o Electron...
    node "node_modules\electron\install.js"
  )
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo.
  echo O download falhou. Tentando de novo por outro servidor...
  set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
  if exist "node_modules\electron\install.js" node "node_modules\electron\install.js"
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo.
  echo Nao consegui baixar o Electron. Verifique a internet e desative o antivirus por alguns minutos.
  echo Depois tente de novo. Se continuar, tire um print desta janela e me envie.
  pause
  exit /b 1
)

echo Abrindo o Valor Idle Hub...
call npm start
if errorlevel 1 pause
