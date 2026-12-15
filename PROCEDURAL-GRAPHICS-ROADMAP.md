# Cross-Game Procedural Graphics Roadmap

**Reviewed:** December 15, 2026  
**Scope:** The seven active game repositories owned by mindoblivion.

This is a graphics-engineering roadmap, not a claim that all assets have already been converted. Each game now has a repository-local `PROCEDURAL-GRAPHICS-STANDARD.md` defining its acceptance criteria.

## Cross-game rule

Procedural generation is the default for repeatable runtime visuals: terrain, map dressing, vegetation, ordinary props, material variation, ambient motion, particles, weather, combat feedback and cosmetic variants. Use deterministic seeds for world generation and ensure render geometry matches collision, navigation, interaction and gameplay logic. Pool meshes/effects and provide mobile quality tiers.

Keep authored assets when they provide meaningful identity or fidelity: signature characters, bosses, vehicles, landmark structures, logos, store art and audio. Procedural graphics must not force a downgrade to primitive-looking visuals.

## Repository findings and work order

| Game | Evidence inspected | Current procedural foundation | Main remaining work |
|---|---|---|---|
| ScrapRush | `ASSETS-README.md` | Models/materials and some art were authored with Blender and procedural PIL; LibGDX uses a large static OBJ/MTL model library. | Build reusable runtime shape/mesh kits for common enemies, pickups and arena props; seeded arena dressing and combat VFX. Gradually retire routine static OBJ variants after parity tests. |
| Scrap Yard Simulator | `web/src/scene/YardWorld.tsx` | Three.js/R3F scene, seeded tire placement, generated floor markings/textures, procedural PBR/material sets, instancing and quality tiers. | Expand seeded scatter and material wear/dirt; make sure ordinary yard clutter and weather/industrial VFX are generated, while preserving high-value machinery and vehicle models. |
| Sand & Steel | `src/components/3d/city/MediterraneanFoliage.tsx` | Deterministic lathe geometry, per-vertex displacement/color, reusable foliage profiles; extensive code-built city/arena scenes. | Continue procedural terrain/ground wear, architectural variants, crowd/atmosphere and damage/effects; retain signature gladiator/beast and landmark meshes. |
| Eldmere RPG | `web/src/canvasFx.ts` | Canvas-generated gradients and visual effects, cached for steady-state performance. | Extend deterministic zone dressing, terrain/foliage variants and common spell/ambient effects; preserve signature character/boss art. |
| USA Commander | `src/utils/theaterGenerator.ts`, `src/components/Tactical3DScene.tsx` | Code-driven theater target/scenario generation, procedural ground canvas textures, procedural vehicle fallbacks and fixed procedural placements. Pedestrian direction/speed now use a theater-seeded PRNG (commit `f0b6134`) instead of `Math.random()`. | Extend terrain/coast/river/road generation, procedural battlefield props and pooled combat/weather effects; retain recognizable unit silhouettes. Add deterministic generation regression coverage. |
| Bloomline | `BiomeArtCanvas.kt`, `SeedLevelGenerator.kt`, `Mesh3DViewer.kt`, `ValleyMapScreen.kt` | Seeded level generator, procedural 3D token/specimen meshes, canvas effects and newly committed biome banner painter (commit `e4c2ba7`). The Valley Map now calls `BiomeArtworkBanner` directly instead of selecting static biome banner images. Android CI is validating the change. | Extend procedural plant/terrain variants, particles and water in gameplay scenes; keep branded/icon art. Confirm Android build and screenshot visual regression. |
| Hero's Trials | `RECOVERY-AND-MIGRATION.md` | Recovered source contains `isoRenderer.js`, `voxelRenderer.js`, `mapGen.js`, `characterModels.js` and `enemyModels.js`; renderers/models appear code-defined. | Verify actual runtime paths and remove static/remote art dependencies; test deterministic map seeds, enemy variants, VFX and offline rendering after Base44 decoupling. |

## Implementation order

1. **Bloomline:** replace the nine static biome/valley banner dependencies with procedural, biome-specific layered artwork while keeping its existing calm organic art direction. This is a clear static-art dependency in a shipped UI component.
2. **ScrapRush:** add data-driven runtime mesh kits and seeded arena/environment variation; do not bulk-delete its existing OBJ assets before visual/collision parity.
3. **Eldmere:** extend its existing canvas FX architecture into deterministic zone/environment generation and shared biome palettes.
4. **USA Commander:** deepen the theater generator so terrain and battlefield dressing derive from the same seeded scenario data as pathing and line-of-sight.
5. **Scrap Yard Simulator and Sand & Steel:** expand existing procedural systems rather than rewrite them; profile instancing, material complexity and low-end device frame time.
6. **Hero's Trials:** first complete source recovery/Base44 separation, then verify and harden its existing procedural renderer before adding more content.

## Cross-game acceptance gates

- Deterministic seed produces the same map, placement and visual variation.
- Collision, hitboxes, navigation, line-of-sight and interaction anchors match rendered geometry.
- Core game loop and common VFX render offline without downloading artwork.
- Low/medium/high mobile quality tiers; pooled effects and bounded allocations.
- No severe visual repetition, z-fighting, texture seams, or unreadable combat feedback.
- Visual regression screenshots for representative scenes, plus performance checks on a low-end Android device.
- Authored asset exceptions are documented with purpose and provenance; no unlicensed third-party assets.

## Current status

- [x] Standard committed to all seven game repositories.
- [x] Initial source evidence gathered for each repository.
- [ ] Procedural implementation and visual acceptance still need to be completed game by game.
- [x] Bloomline static biome banner replaced by a procedural Canvas renderer (Android CI pending).
- [x] USA Commander pedestrian dressing now has deterministic per-theater variation (Android CI pending).
- [ ] Do not label a game “fully procedural” until its core scenes pass the acceptance gates above.
