@echo off
rem Crea el icono de Orbita en el escritorio. Si mueves la carpeta del proyecto, vuelve a ejecutarlo.
set "ORBITA=%~dp0"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Orbita.lnk')); $s.TargetPath=$env:ORBITA+'Abrir editor.cmd'; $s.WorkingDirectory=$env:ORBITA; $s.IconLocation=$env:ORBITA+'estudio\nix\orbita.ico'; $s.WindowStyle=7; $s.Save()"
if errorlevel 1 (echo No pude crear el icono.) else (echo Listo: busca Orbita en el escritorio.)
pause
