load-up-3d.min.js: ../src/scene.js (the Load-up Scene's own code) with three.js r187 (MIT, Copyright 2010-2026
three.js authors), its GLTFLoader, DRACOLoader, HDRLoader and meshoptimizer's decoder (MIT), bundled by esbuild as one
ES module. A bundle of its own, not the Explorable Scene's: it changes three.js's tone mapping.

load-up-physics.min.js + load-up-physics.wasm: the Rapier physics engine, @dimforge/rapier3d-compat 0.21 (Apache-2.0).
The package carries its .wasm as text inside the script; here it is a file of its own, which is a third smaller.

../../models/: models, ground pictures and sky from Poly Haven (CC0); the fridge, washing machine, mattress, trailer
and truck were made for Unyson+. The wall boards, the stains (grime) and the wear painted on the trailer,
truck and wheels (trailer, truck, wheel) are made from Poly Haven surfaces (CC0), the leaves and bark of the street
trees (leaf, bark) from Poly Haven's leaf scans (CC0).

Rebuild the script (from a folder with three@0.187, @dimforge/rapier3d-compat@0.21 and esbuild installed):
  esbuild ../src/scene.js --bundle --minify --format=esm --legal-comments=eof --outfile=load-up-3d.min.js
