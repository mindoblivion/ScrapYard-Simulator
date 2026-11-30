# Asset licenses

All textures, the sky, decals, posters and screen images used by the 3D scene
are generated procedurally at runtime in code (`src/scene/surfaces.ts`,
`src/scene/pbr.ts`, `src/scene/textures.ts`, `src/scene/OfficeInterior.tsx`).
No external image, HDRI, model or font files are downloaded or bundled.

| Asset | Source | License |
| --- | --- | --- |
| PBR surfaces (worn paint, scratched steel, rust, scrap detail, tyre rubber, corrugated sheet, concrete, asphalt, yard ground, dirty glass) | Procedural, this repository | Same as the project |
| Yard overlay (tyre tracks, oil, damp) and analytic sky | Procedural, this repository | Same as the project |
| Office posters / ledger screen / pegboard | Canvas-drawn text and shapes, this repository | Same as the project |
| GTAO ambient occlusion pass | `three/examples/jsm/postprocessing/GTAOPass.js` (three.js, already a dependency) | MIT |
