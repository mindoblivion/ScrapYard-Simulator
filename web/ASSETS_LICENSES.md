# Asset licenses

All textures, the sky, decals, posters and screen images used by the 3D scene
are generated procedurally at runtime in code (`src/scene/surfaces.ts`,
`src/scene/pbr.ts`, `src/scene/textures.ts`, `src/scene/OfficeInterior.tsx`).
No external image, HDRI or font files are downloaded or bundled. The
bundled models are the two human kits in `public/models/humans/` and the
six yard machines in `public/models/` (below).

| Asset | Source | License |
| --- | --- | --- |
| PBR surfaces (worn paint, scratched steel, rust, scrap detail, tyre rubber, corrugated sheet, concrete, asphalt, yard ground, dirty glass) | Procedural, this repository | Same as the project |
| Yard overlay (tyre tracks, oil, damp) and analytic sky | Procedural, this repository | Same as the project |
| Office posters / ledger screen / pegboard | Canvas-drawn text and shapes, this repository | Same as the project |
| GTAO ambient occlusion pass | `three/examples/jsm/postprocessing/GTAOPass.js` (three.js, already a dependency) | MIT |
| Human characters: bodies, outfits, faces, hairstyles, hard hat, cowboy hat, moustache, 62-bone rig and base clips (`public/models/humans/human_male.glb`, `human_female.glb`) | Quaternius, *Ultimate Modular Men* and *Ultimate Modular Women* packs (quaternius.com) | CC0 1.0 (public domain) |
| Yard machines: forklift, vehicle crusher, hydraulic baler, material-handler crane, wire stripper, foundry furnace (`public/models/industrial_forklift.glb`, `vehicle_crusher_sc120.glb`, `hydraulic_baler.glb`, `material_handler_crane.glb`, `wire_stripper.glb`, `foundry_furnace.glb`) | Original low-poly rigged models built in Blender 5.2.3 by Pip (scripted geometry, flat PBR palette + procedural grime texture, one looping machine/drive clip each), 2026-12-11; meshopt-compressed (glTF-Transform, tool only). No external assets. | **Original work** — owned outright |
| Generated parts in the same GLBs: scalp/buzz layer, stubble, goatee, short and full beards, trucker cap, beanie, bandana, welding cap, safety glasses, welding goggles, ear muffs, tool belt, separate hi-vis vest, low-tier LODs, palette UVs, Sit / Talk / CarryIdle / CarryWalk clips | Made in Blender from the Quaternius meshes and primitives by `tools/humans/build_humans.py` (this repository's asset pipeline) | CC0 1.0 (derived from CC0, released the same way) |
| Name patch texture | Canvas-drawn at runtime, this repository | Same as the project |
| Zone signs, sorting-bin cue plates (shape + symbol + name), floor stencils | Canvas-drawn at runtime, this repository | Same as the project |
| Sound effects and haptic patterns (scale, cash, level-up, achievement, machines, UI) | Synthesised at runtime with the Web Audio API (`src/sim/audio.ts`), no audio files | Same as the project |
| UI icons | lucide-react 0.468.0 | ISC (approved by Walter 2026-12-09) |
| Store art (`play/assets/`: screenshots, feature graphic, icon, key art) | Rendered from the game itself, this repository | Same as the project |
| Title background (`web/src/assets/title_bg.jpg`), title badge (`web/public/title_badge.png`), web/store icon (`web/public/icon-512.png`), launcher icon (`app/src/main/res/drawable/scrap_yard_icon_*.jpg` + mipmaps) | Project art for this game, this repository (title background is the HUD-free key-art render; badge/icons derived from it) | Same as the project |

## Human kit processing tools

The GLBs are built offline, never at runtime:

- Blender 4.3.2 (GPL; tool only, nothing of it ships) runs `build_humans.py`
  headless: merges every outfit onto one rig, splits hair/hat/moustache into
  parts, generates facial hair from each body's own face, models the gear,
  makes decimated LODs, bakes palette UVs and authors the extra clips.
- glTF-Transform CLI (MIT; tool only) resamples, prunes and meshopt-compresses
  the export (`resample`, `prune`, `meshopt --level high`).
- At runtime the GLBs are decoded with three.js `GLTFLoader` and
  `meshopt_decoder.module.js` (MIT, part of the existing three dependency).

## Runtime libraries

| Library | License |
| --- | --- |
| three.js 0.187.0 (incl. GLTFLoader, meshopt decoder, GTAOPass) | MIT |
| React 18, React DOM | MIT |
| @react-three/fiber 8 | MIT |
| framer-motion 15.0.2 | MIT |
| zustand 5 | MIT |
| lucide-react 0.468 | ISC (approved by Walter 2026-12-09) |
| AndroidX (core, activity, webkit, splashscreen, fragment, Compose) | Apache 2.0 |
| Google Play Billing Library 9.2.1 | Android Software Development Kit License (Google's required Play component; not a third-party asset choice) |
| ieee754 1.2.1 (transitive, via three.js buffer code) | BSD-3-Clause |

No fonts are bundled; the UI uses the device's system fonts.

## Dependency-license sweep (2026-12-11)

Re-checked `web/package-lock.json` 2026-12-12 (174 packages): shipped (non-dev)
packages are 27× MIT, 1× ISC (lucide-react, approved 2026-12-09) and
1× BSD-3-Clause (ieee754); tslib is no longer in the tree. No CC BY-NC /
NoDerivatives / GPL / MPL package ships.
Dev-only packages (vite, vitest, typescript, …) are build/test tools and do not
ship in the APK/AAB; their licenses include MIT/ISC/Apache-2.0/BSD-3-Clause and
one CC BY 4.0 data package (caniuse-lite, via browserslist — build-time only,
nothing of it is bundled). Blender (GPL) is likewise tool-only, above.
No fonts are bundled (system fonts), so no OFL entry is needed. Re-run this
sweep whenever dependencies change; the in-app Settings → About license list
mirrors the shipped rows above.
