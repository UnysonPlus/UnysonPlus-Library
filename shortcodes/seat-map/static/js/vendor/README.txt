seat-three.min.js: three.js r186 (MIT, Copyright 2010-2025 three.js authors), only the classes the Seat Map's 3D room
uses plus RoomEnvironment, bundled by esbuild into one file that sets window.UPW_SEATS_THREE = { THREE, RoomEnvironment }.
seat-map.js loads seat-map-3d.js, and that loads this file, only when a room is wanted and near the screen.

Rebuild (from a folder with three@0.186 installed):
  entry.js: import { WebGLRenderer, Scene, ... } from 'three';
            import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
            window.UPW_SEATS_THREE = { THREE: { WebGLRenderer, Scene, ... }, RoomEnvironment };
  (the full list of names is the one seat-map-3d.js uses: see "T." in it)
  esbuild entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=seat-three.min.js
