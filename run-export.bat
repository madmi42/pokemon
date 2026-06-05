@echo off
echo === PokéCardex Collection Exporter ===
set NODE_TLS_REJECT_UNAUTHORIZED=0
node export-collection.js
echo.
echo Done! Press any key to exit.
pause
