seat-three.min.js: three.js r186 (MIT, Copyright 2010-2025 three.js authors), only the classes the Seat Map's 3D room
uses plus RoomEnvironment, bundled by esbuild into one file that sets window.UPW_SEATS_THREE = { THREE, RoomEnvironment }.
seat-map.js loads seat-map-3d.js, and that loads this file, only when a room is wanted and near the screen.

Rebuild (from a folder with three@0.186 installed):
  entry.js (beside this file) imports every class seat-map-3d.js uses (each "T.X" in it) and RoomEnvironment.
  Add a name there whenever seat-map-3d.js starts using a new class, then rebuild.
  esbuild entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=seat-three.min.js
