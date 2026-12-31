# Asset licenses

All textures, the sky, decals, posters and screen images used by the 3D scene
are generated procedurally at runtime in code (`src/scene/surfaces.ts`,
`src/scene/pbr.ts`, `src/scene/textures.ts`, `src/scene/OfficeInterior.tsx`).
No external image, HDRI or font files are downloaded or bundled. The
bundled models are the two human kits in `public/models/humans/`, the
six yard machines in `public/models/`, the Kenney CC0 neighbourhood
props in `public/models/kenney/` and the KayKit + Quaternius CC0
neighbourhood props in `public/models/cc0/` (below).

| Asset | Source | License |
| --- | --- | --- |
| PBR surfaces (worn paint, scratched steel, rust, scrap detail, tyre rubber, corrugated sheet, concrete, asphalt, yard ground, dirty glass) | Procedural, this repository | Same as the project |
| Yard overlay (tyre tracks, oil, damp) and analytic sky | Procedural, this repository | Same as the project |
| Office posters / ledger screen / pegboard | Canvas-drawn text and shapes, this repository | Same as the project |
| GTAO ambient occlusion pass | `three/examples/jsm/postprocessing/GTAOPass.js` (three.js, already a dependency) | MIT |
| Human characters: bodies, outfits, faces, hairstyles, hard hat, cowboy hat, moustache, 62-bone rig and base clips (`public/models/humans/human_male.glb`, `human_female.glb`) | Quaternius, *Ultimate Modular Men* and *Ultimate Modular Women* packs (quaternius.com) | CC0 1.0 (public domain) |
| Yard machines: forklift, vehicle crusher, hydraulic baler, material-handler crane, wire stripper, foundry furnace (`public/models/industrial_forklift.glb`, `vehicle_crusher_sc120.glb`, `hydraulic_baler.glb`, `material_handler_crane.glb`, `wire_stripper.glb`, `foundry_furnace.glb`) | Original low-poly rigged models built in Blender 5.2.3 by Pip (scripted geometry, flat PBR palette + procedural grime texture, one looping machine/drive clip each), 2026-12-11; meshopt-compressed (glTF-Transform, tool only). No external assets. | **Original work** — owned outright |
| Generated parts in the same GLBs: scalp/buzz layer, stubble, goatee, short and full beards, trucker cap, beanie, bandana, welding cap, safety glasses, welding goggles, ear muffs, tool belt, separate hi-vis vest, low-tier LODs, palette UVs, Sit / Talk / CarryIdle / CarryWalk clips | Made in Blender from the Quaternius meshes and primitives by `tools/humans/build_humans.py` (this repository's asset pipeline) | CC0 1.0 (derived from CC0, released the same way) |
| Neighbourhood dressing: industrial buildings/chimney/water tower/tank/container, factory conveyor/machine/hopper/robot arm/magnet crane, dumpster/barriers/cones, garbage truck/sedan, oak/pine trees and rocks (`public/models/kenney/<pack>/*.glb`, 19 models) | Kenney (www.kenney.nl) Factory Kit 3.0, City Kit Industrial 2.0, City Kit Roads 2.2, Car Kit 3.1, Nature Kit 2.1 — official zips from kenney.nl/assets, `License.txt` in each zip verified CC0 Dec 13, 2026; meshopt-compressed (glTF-Transform, tool only), colormap embedded | CC0 1.0 (public domain; crediting Kenney optional, done here) |
| Neighbourhood dressing: city buildings, street/traffic lights, hatchback/station wagon, iron/copper stacks, fuel barrels, plank stack (`public/models/cc0/kaykit/*.glb`, 10 models) | KayKit City Builder Bits 1.0 + Resource Bits 1.0 FREE by Kay Lousberg (kaylousberg.itch.io/city-builder-bits, /resource-bits) — official free-tier downloads Dec 13, 2026, pack pages state CC0 Licensed and `License.txt` in each download verified CC0; paid EXTRA/SOURCE tiers not taken. Converted to GLB in Blender, gradient atlas downsampled to 256, meshopt-compressed (glTF-Transform, tool only) | CC0 1.0 (public domain; crediting Kay Lousberg optional, done here) |
| Neighbourhood dressing: car, taxi, SUV, train, traffic light (`public/models/cc0/quaternius/*.glb`, 5 models) | Quaternius Cars Pack + Public Transport Pack (quaternius.com/packs/cars.html, /publictransport.html) — official Drive downloads Dec 13, 2026, pack-page License field CC0 and Cars `License.txt` verified CC0 1.0 (Public Transport folder ships no license file; page CC0 relied on). Quaternius QAL-licensed packs are NOT used. Converted to GLB in Blender (Public Transport OBJ MTLs ship flat grey, so train/traffic-light materials were recoloured by material name), meshopt-compressed (glTF-Transform, tool only) | CC0 1.0 (public domain; crediting Quaternius optional, done here) |
| Neighbourhood dressing: floodlight tower, scrap-bale stack, oil tank, tire rack (`public/models/blender/*.glb`, 4 models) | Original geometry built in Blender 5.2.3 by Pip (scripted primitives, flat PBR palette), Dec 13, 2026; meshopt-compressed (glTF-Transform, tool only). No external assets | **Original work** — owned outright |
| Neighbourhood dressing (wave-2): water tower, container stack, weighbridge, pipe bundle (`public/models/blender/*_w2.glb`, 4 models) | Original geometry built in Blender 5.2.3 by Pip (scripted primitives, flat PBR palette), Dec 18, 2026; meshopt-compressed (glTF-Transform, tool only). No external assets | **Original work** — owned outright |
| Neighbourhood dressing (wave-3): yard worker figure, office trailer, car stack, billboard sign (`public/models/blender/*_w3.glb`, 4 models) | Original geometry + original procedural textures (hi-vis, denim, siding, scratched paint, rust, hazard, sign lettering) built in Blender 5.2.3 by Pip (scripted primitives), Dec 19, 2026; meshopt-compressed (glTF-Transform, tool only). No external assets | **Original work** — owned outright |
| Name patch texture | Canvas-drawn at runtime, this repository | Same as the project |
| Zone signs, sorting-bin cue plates (shape + symbol + name), floor stencils | Canvas-drawn at runtime, this repository | Same as the project |
| Sound effects and haptic patterns (scale, cash, level-up, achievement, machines, UI) | Synthesised at runtime with the Web Audio API (`src/sim/audio.ts`), no audio files | Same as the project |
| UI icons | lucide-react 0.469.0 | ISC (approved by Walter 2026-12-09) |
| Store art (`play/assets/`: screenshots, feature graphic, icon, key art) | Rendered from the game itself, this repository | Same as the project |
| PHAT STUDIOS boot intro video and poster frame (`web/public/intro/phat-studios-intro.mp4`, `web/public/intro/phat-studios-intro-poster.webp`) | Walter Scott's own studio intro (PHAT STUDIOS), supplied by the owner Dec 31, 2026; re-encoded for the APK with ffmpeg (720p H.264 High CRF 27 + AAC 96k, faststart; poster is the 9.5 s wordmark frame). Tool only, nothing of ffmpeg ships | **Owner's studio asset** — owned outright |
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
| React 19.3.1, React DOM 19.3.1 | MIT |
| @react-three/fiber 9.8.2 | MIT |
| framer-motion 15.0.3 | MIT |
| zustand 5.1.0 | MIT |
| lucide-react 0.469.0 | ISC (approved by Walter 2026-12-09) |
| AndroidX (core, activity, webkit, splashscreen, fragment, Compose) | Apache 2.0 |
| Google Play Billing Library 9.2.1 | Android Software Development Kit License (Google's required Play component; not a third-party asset choice) |
| ieee754 1.2.1 (transitive, via three.js buffer code) | BSD-3-Clause |

No fonts are bundled; the UI uses the device's system fonts.

## Dependency-license sweep (2026-12-27)

Re-checked the current `web/package-lock.json` (113 locked packages): 22 are
non-dev/runtime dependency entries — 20× MIT, 1× ISC (`lucide-react` 0.469.0,
approved 2026-12-09) and 1× BSD-3-Clause (`ieee754` 1.2.1). The direct runtime
versions are listed above. The remaining 91 entries are dev-only; their
lockfile licenses are 53× MIT, 24× Apache-2.0, 12× MPL-2.0, 1× BSD-3-Clause
and 1× ISC. No GPL, CC-BY-NC, CC-BY-ND, or MPL package is in the non-dev
closure. Blender (GPL) remains a build tool only. No fonts are bundled (system
fonts), so no OFL entry is needed. Re-run this sweep whenever dependencies
change; the in-app Settings → About license list mirrors the shipped license
families above. Re-check the exact AAB dependency inventory before the first
Play upload.
