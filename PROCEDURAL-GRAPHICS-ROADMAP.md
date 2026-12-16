# Cross-Game Procedural Graphics Roadmap

**Reviewed:** December 16, 2026  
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
| Bloomline | `BiomeArtCanvas.kt`, `SeedLevelGenerator.kt`, `Mesh3DViewer.kt`, `ValleyMapScreen.kt` | Seeded level generator, procedural 3D token/specimen meshes, canvas effects and newly committed biome banner painter (commit `e4c2ba7`). The Valley Map now calls `BiomeArtworkBanner` directly instead of selecting static biome banner images. Bloom/chain sound now includes the existing short strike transient for a sharper tactile onset (commit `ebb4789`). The combined Android unit/lint/debug/release package workflow passed in run [49678031039](https://github.com/mindoblivion/Bloomline/actions/runs/49678031039). | Extend procedural plant/terrain variants, particles and water in gameplay scenes; keep branded/icon art. Confirm Android build and screenshot visual regression. |
| Hero's Trials | `RECOVERY-AND-MIGRATION.md` | Recovered source contains `isoRenderer.js`, `voxelRenderer.js`, `mapGen.js`, `characterModels.js` and `enemyModels.js`; renderers/models appear code-defined. | Verify actual runtime paths and remove static/remote art dependencies; test deterministic map seeds, enemy variants, VFX and offline rendering after Base44 decoupling. |

## Implementation order

1. **Bloomline:** replace the nine static biome/valley banner dependencies with procedural, biome-specific layered artwork while keeping its existing calm organic art direction. This is a clear static-art dependency in a shipped UI component.
2. **ScrapRush:** add data-driven runtime mesh kits and seeded arena/environment variation; do not bulk-delete its existing OBJ assets before visual/collision parity.
3. **Eldmere:** extend its existing canvas FX architecture into deterministic zone/environment generation and shared biome palettes.
4. **USA Commander:** deepen the theater generator so terrain and battlefield dressing derive from the same seeded scenario data as pathing and line-of-sight.
5. **Scrap Yard Simulator and Sand & Steel:** expand existing procedural systems rather than rewrite them; profile instancing, material complexity and low-end device frame time.
6. **Hero's Trials:** first complete source recovery/Base44 separation, then verify and harden its existing procedural renderer before adding more content.

## Sound and particle audit

| Game | Existing foundation found | Next improvement / verification |
|---|---|---|
| ScrapRush | LibGDX SFX map, music layers, damage numbers, FX model/line arrays and a fixed 260-slot particle pool. `spawnParticle` now rejects null colors, NaN/infinite inputs and non-positive life/size, clamps positions/velocities/lifetime/size/gravity, and shard/dust bursts are capped at 64 each (commits `2ddf3054`, `9d39bd2d`). | Verify hit/crit/pickup/boss event coverage and box-fallback readability; profile the fixed-pool update/render loop on low-end Android. Android CI [49690390894](https://github.com/mindoblivion/ScrapRush/actions/runs/49690390894) passed with the final particle validation fix. |
| Scrap Yard Simulator | Web Audio synthesis with separate SFX/music/ambient buses and settings; 64-slot instanced particle pool for sparks, embers, dust and cash. Confirmed machine clanks, wire-stripper/baler sparks, forklift braking dust and cash-sale confetti are connected to gameplay events. | Particle event producer clamps each burst to the 64-slot renderer capacity, rejects empty/non-finite counts and sanitizes non-finite origins. Invalid events are now rejected before queue-overflow eviction, so malformed requests cannot discard valid pending effects (commits `d32e307`, `7db9326`, `68e68920`, `d66aab00`). Vitest covers caps, invalid inputs, queue overflow and preservation of valid queued bursts. CI [49691396106](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691396106) is running. Next: richer machine-specific clanks/ratchets/air releases and low-end profiling. |
| Sand & Steel | Procedural Web Audio crowd/weapon effects; pooled 128-particle Three.js impact system with spark/sand/crit recipes wired to duel events. | Tune shield clang, glancing hit, heavy wound and boss impact layers; verify volume/crowd ducking and reduced-motion behavior. |
| Eldmere RPG | Procedural Web Audio attack/hit/spell sounds; Canvas FX module has cached lighting, water sparkles and deterministic ambient detail. Combat hit adds a cached filtered-noise transient. Hit markers are already capped at 30 in the engine; special-attack lightning detail now scales from 2 sparks (low) to 6 (high/ultra), while the primary shock ring remains (commit `9c6f5a54`). | Add/verify distinct parry, critical, armor, loot and spell particle bursts; ensure reduced motion and background audio lifecycle remain respected. Web/Android CI [49690717148](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690717148) passed. |
| USA Commander | Procedural Web Audio explosions, jet flyby, loot, radio, ram, hull alarm and victory cues; tactical scene calls explosions at combat events and loot/radio cues at pickup/engagement events. Explosion and vehicle-ram synthesis are gain/duration bounded. 3D VFX now cap active explosions at 8, debris at 160 chunks and incendiary pools at 8; transient geometry/materials are disposed on expiry, eviction and scene teardown (commits `b55561ed`, `fdd37fef`). | Validate cap behavior under sustained combat and profile GPU/CPU on low-end Android. Android CI [49690514084](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084) passed with scene-teardown cleanup. |
| Bloomline | Procedural Android PCM synth for pickup, seat, bloom, spill, clog, level-clear, resonance and bounty; Compose canvas ambient particles/ripples. Bloom/chain adds a short strike transient (commit `ebb4789`); AudioTrack work runs on `Dispatchers.IO`; synthesized effects are capped at four concurrent voices and released in `finally`. Gameplay particle bursts now cap at 48 per bloom and 128 active particles total (commit `beab39f3`). | Verify the new burst caps under long chain reactions; expand token burst/ripple variety while preserving the calm organic tone and reduced-motion behavior. |
| Hero's Trials | Recovered source includes `audioEngine.js`; hit/death/coin/boss/level-up cues and gameplay particle bursts are event-wired. Recovery branch commit `948b7ee` caps particle count at 700 and validates burst inputs. | Profile dense waves, consider reusing the bounded array to reduce per-frame filter allocation, verify mobile audio unlock/volume lifecycle and reconcile recovery branch before merge. |

## Original 16-bit soundtrack implementation

Each game must have a distinct looping title-screen theme and a separate in-game theme. Use original pulse/square-wave leads with supporting bass/percussion, keep music on a separate gain path, and default it well below combat/interaction SFX. Respect the game's existing mute/volume controls and mobile audio lifecycle.

| Game | Title / gameplay music status | Mix and lifecycle notes |
|---|---|---|
| ScrapRush | Added `ChiptuneMusic.java` to generate a distinct 16-bit-style title loop and five stage/boss battle loops as app-private 16-bit PCM WAV; menu/combat/boss routing remains stage-aware. Existing OGG loops are fallback assets. | Existing mix now uses a 0.22 music base versus full SFX gain and ducks music for boss/impact events (ScrapRush commit `576f405`). Verify generated WAV decoding and loop seams on Android hardware; compare the generated score against the retained OGG fallbacks. |
| Scrap Yard Simulator | Added deterministic square-lead/triangle-bass title and yard-play sequences; title screen selects title motif and starting a yard switches to gameplay motif. | Separate music bus remains below SFX; first pointer/key interaction unlocks browser audio. Verify pause/background and settings behavior on device. |
| Sand & Steel | Looping title, city/training, arena and boss tracks now use original square-lead/triangle-bass 16-bit arrangements selected by track ID. | Music bus is capped at 18% of the configured music slider; mute/unmute now preserves that cap. Verify scene transitions and Android resume. |
| Eldmere RPG | Added a distinct title melody and converted looping exploration/combat arrangements to square-lead/triangle-bass 16-bit sequencing; title starts after first gesture and realm entry selects gameplay music. | Separate music bus is capped at 18% of music volume, versus a stronger SFX bus. Verify title-to-realm transition and background resume. |
| USA Commander | Added separate original 16-bit title and tactical gameplay motifs, switched by the title/deploy state. | Dedicated music gain is 0.055 while SFX remain on their own louder bus; title waits for a browser gesture. |
| Bloomline | Added separate original title and gameplay pulse-wave/triangle-bass themes, switched by navigation route. | Synthesized music amplitude is deliberately low relative to bloom/impact SFX; sound settings stop music when sound is disabled. Verify Android route/lifecycle transitions. |
| Hero's Trials | Recovery branch now has distinct 16-bit title and horde-combat patterns, with a separate boss motif retained; MainMenu and Game mount select menu/battle themes. | Music gain is limited to 22% of the music slider; settings/mute updates apply to the music bus. Recovery branch is not yet merged to main. |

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
- [x] Sound/particle standards committed to all seven repositories.
- [x] Eldmere combat hit now layers a cached filtered-noise transient over its existing tonal impact (commit `2367244`).
- [x] Verified Scrap Yard Simulator's machine clanks, stripper/baler sparks, forklift brake dust and sale confetti are gameplay-event driven.
- [x] Bounded Scrap Yard Simulator particle requests to the 64-instance pool and added regression tests.
- [x] Bloomline moved blocking AudioTrack playback work off the CPU-bound default dispatcher, capped sound concurrency at four voices, and added guaranteed AudioTrack cleanup.
- [x] USA Commander bounds synthesized explosion and vehicle-ram gain for loud cinematic requests.
- [x] Bloomline caps concurrent synthesized sound jobs at four voices, balances the voice counter when muted/disabled, and releases native AudioTrack resources on failure/interruption.
- [x] Hero's Trials recovery branch now caps horde particles at 700 and sanitizes burst inputs (`948b7ee`); recovery branch CI [49678872600](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49678872600) passed; this remains unmerged and is not Android validation.
- [ ] Verify/complete event wiring and performance for punchy sound and particle feedback in each game.
- [x] Eldmere special-attack lightning now scales secondary spark count with graphics quality (2/4/6); hit markers were confirmed capped at 30 in the engine. CI [49690717148](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690717148) is queued.
- [x] USA Commander now bounds active explosions/debris/incendiary pools and disposes transient geometry/materials on expiry, eviction and scene teardown; CI [49690514084](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084) passed.
- [x] ScrapRush now validates all particle vector/lifetime/size/gravity inputs, clamps unsafe values and caps shard/dust bursts at 64; the 260-slot pool remains fixed-size. Android CI [49690390894](https://github.com/mindoblivion/ScrapRush/actions/runs/49690390894) passed.
- [x] Bloomline now caps bloom bursts at 48 particles and total active particles at 128; Android CI [49690158451](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451) is still running.
- [x] Bloomline gameplay bloom particles now enforce a 48-particle burst cap and 128-particle active ceiling; Android validation remains in progress in [49690158451](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451).
- [x] Original title/gameplay 16-bit soundtrack implementations are committed across all seven game code lines and their current automated CI runs passed: ScrapRush [49678802864](https://github.com/mindoblivion/ScrapRush/actions/runs/49678802864), Scrap Yard Simulator [49678347237](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49678347237), Sand & Steel [49678632730](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49678632730), Eldmere [49677800188](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49677800188), USA Commander [49678219963](https://github.com/mindoblivion/USA-Commander/actions/runs/49678219963), Bloomline [49678031039](https://github.com/mindoblivion/Bloomline/actions/runs/49678031039), and Hero's Trials recovery branch [49678872600](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49678872600). Real-device listening, mix, lifecycle and loop-seam checks remain open; Hero's Trials is still unmerged.
- [x] Bloomline static biome banner replaced by a procedural Canvas renderer (Android CI [49678031039](https://github.com/mindoblivion/Bloomline/actions/runs/49678031039) passed).
- [x] USA Commander pedestrian dressing now has deterministic per-theater variation; latest Android/web CI [49678219963](https://github.com/mindoblivion/USA-Commander/actions/runs/49678219963) passed.
- [ ] Do not label a game “fully procedural” until its core scenes pass the acceptance gates above.


## Latest validation update (2026-12-15)

- Sand & Steel impact-particle input hardening: commit `3a14fcfd0b1669e90179427bdefc79679ac0aa0d`; CI passed: https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308632 (typecheck, Biome, unit/surface, collision, combat, production build).
- Scrap Yard Simulator particle queue integrity: commits `68e68920` and `d66aab00`; CI passed: https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528 (web build, Android debug build/unit tests, release rehearsal, signature and 16 KB checks; production upload-key build skipped).
- Bloomline bounded particle bursts: commit `beab39f394a3bbdc8ec39b84035222d61ac6f0e2`; CI passed: https://github.com/mindoblivion/Bloomline/actions/runs/49690158451 (unit tests, lint, Android package builds, manifest and 16 KB checks).
- These are CI validations, not physical-device acceptance or production Play signing.


## Latest validation and migration update (2026-12-16)

- **ScrapRush v1.3.10:** current app-source commit `7695a6ccd101` passed all 21 Android CI steps in [49697671861](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861), including gameplay/save/accessibility/layout harnesses, debug APK, minified release rehearsal, ephemeral signature verification and 16 KB native alignment. Debug artifact [16953618774](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953618774) is for device QA; release artifact [16953818064](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953818064) is **NOT FOR PLAY**. The procedural 16-bit WAV cache now uses versioned private filenames so existing installations regenerate updated title/stage/boss arrangements instead of replaying stale cached loops. Production signing and physical listening remain open.
- **Hero's Trials offline migration:** the preserved `recovery/base44-source-export` branch now includes local guest auth, local profile and purchase storage, quest/achievement progression, bounded run history, local personal records, local reset that clears both primary and backup saves, and removal of Base44 SDK/Vite plugin plus unused Stripe packages. The 404 route no longer calls Base44. A previous build failure was traced to that remaining import and corrected. Additional fixes now make lifetime quest totals independent of the 100-entry display history. Current recovery validation [49698008793](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49698008793) is still running; do not call the migration build-green until it completes. The branch is not merged and no Android build/device validation exists yet.
- **Scrap Yard Simulator:** latest combined validation [49697536458](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49697536458) had web checks passed while Android JVM tests were still running at the latest poll.
- **Cross-game status:** the six main game repositories (ScrapRush, Scrap Yard Simulator, Sand & Steel, Eldmere, USA Commander and Bloomline) retain their committed original title/gameplay 16-bit music systems and bounded/procedural effect foundations. Automated CI success does not replace listening, lifecycle, low-end device performance, visual-seed parity or physical-device acceptance. Hero's Trials remains a separate recovery branch until the Base44 migration and release path are complete.


## Hero's Trials procedural-world increment — Dec 16, 2026

On the preserved `recovery/base44-source-export` branch, procedural world generation now carries an explicit normalized seed in the generated map data. Game state accepts an optional map seed (default remains 42), and voxel-renderer tree placement consumes that same seed rather than using one hard-coded value. This aligns generated vegetation with terrain/shop placement and allows reproducible alternate world layouts. Added tests for same-seed repeatability, different-seed variation and invalid-seed fallback. Commits: `3cf89d4c` (map seed), `13ebac9b` (game-state seed input), `22e2796c` (seeded vegetation), `a587d791` (regression tests). Recovery CI [49699126351](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49699126351) is pending; visual/collision parity and device performance remain unverified. This work is not merged to main.


## Hero's Trials latest procedural validation — Dec 16, 2026

- Seeded world generation now normalizes the map seed, varies procedural hill positions/radii deterministically, uses a deterministic Fisher–Yates shop inventory shuffle and feeds the same seed into procedural vegetation placement. Same-seed reproducibility, different-seed terrain/shop variation and invalid-seed fallback tests passed.
- Pass-and-play now persists each participant's progression before advancing, using that participant's own player inventory/character.
- The later recovery workflow [49700040305](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49700040305) passed lint, all local save/progression and procedural map tests, and Vite production build at `ec1605537dcf`. It also validates new one-time quest reward claims and duplicate-claim protection.
- Work remains on the preserved `recovery/base44-source-export` branch, not merged to main. This is web-source CI only; no Android package or physical-device performance evidence exists. Legacy perk/cosmetic quest reward effects still need implementation.


## Hero's Trials procedural quest cosmetics validated — Dec 16, 2026

- Quest unlocks now activate procedural Crimson Trail spark meshes and a rotating Golden Aura ring around the player model. Each cosmetic is allocated once per player model and disposed with the model, avoiding per-frame geometry/material churn.
- Procedural terrain hill placement, seeded shop inventory and vegetation remain deterministic from the map seed; same-seed/different-seed tests pass.
- Recovery CI [49701200637](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49701200637) passed lint, all local progression/map/perk/cosmetic tests and Vite production build at `e63305415f04`.
- These changes remain on the recovery branch and have no Android or physical-device performance evidence yet.

## Hero's Trials seeded terrain correction and profile titles — Dec 16, 2026

- A regression test caught that different map seeds did not change hill placement. Replaced the legacy random function with a deterministic unsigned 32-bit `Math.imul` generator and increased hill position/radius variation. Same-seed reproducibility remains the contract; different seeds now have distinct procedural terrain and seeded shop inventories.
- The profile screen now displays persisted earned quest titles as local profile badges.
- Commits: `b0aa09db2a9e8f9e55ed2eff156efa804fb6bdcc` (seeded PRNG/terrain) and `6bba9f02645b41f07a6c4917a54b9d21e6c14dff` (profile titles). Source workflow [49718130249](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130249) and Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) are pending at documentation time.
- Android rehearsal [49702205891](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49702205891) succeeded on the immediately preceding recovery commit, but does not validate these newest changes. All Hero's Trials work remains unmerged and device performance remains unverified.

### Hero's Trials latest source validation — Dec 16, 2026

- Source CI [49718130249](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130249) passed for seeded map PRNG, terrain/shop variation and profile earned-title UI: lint, tests and Vite build are green.
- Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) passed web build and Capacitor sync and is currently compiling Android artifacts; final result pending.


## Hero's Trials procedural/migration update — December 16, 2026

- Procedural map seeds are now stable unsigned 32-bit values driving deterministic terrain hills and shop inventory; vegetation uses the same map seed. Regression tests cover repeatability, variation and invalid seeds. Source CI passed before the latest auth-file cleanup.
- The disconnected Base44 auth route files and helpers were removed from the isolated recovery branch. The Android rehearsal on the prior commit passed (run 49718130228); artifact is explicitly NOT FOR PLAY. Final post-cleanup source CI is still pending because intermediate runs were cancelled by subsequent commits.


## Hero's Trials local data integrity increment — Dec 16, 2026

- Audited active offline game/profile/shop/quest/leaderboard modules for Base44 entity/API use; none was found in the reviewed files. Legacy run-history records are now normalized at read time to prevent malformed localStorage values reaching UI components.
- Added malformed-history regression coverage. Source CI run 49718920080 is pending; Android rehearsal 49718920100 is in progress. Procedural map seed work remains deterministic and regression-tested on the recovery branch.


## Hero's Trials run-history validation and scoped migration audit — Dec 16, 2026

- Source CI [49718920080](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920080) passed for malformed legacy run-history normalization and tests at `71294605e249579da0b38edc433c5fad630001c7`.
- Android rehearsal [49718920100](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100) passed for the same SHA; artifact [16961764699](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100/artifacts/16961764699) is explicitly NOT FOR PLAY.
- Scoped audit of active gameplay, HUD, overlays, route pages, procedural renderers and audio found no Base44 API/entity calls in the reviewed modules. An unmounted `Mfa.jsx` orphan remains; it is not part of the active App routes. Full-tree migration and E2E checks remain open.
- Hero's Trials procedural terrain/vegetation/shop seed consistency remains covered by deterministic map tests. Visual collision parity and low-end Android performance still require device validation.


## Hero's Trials procedural renderer cleanup — Dec 16, 2026

- Removed an unused legacy canvas ground-texture helper that generated texture speckles with unseeded `Math.random()`. It had no call sites; active procedural ground/terrain and vegetation are built from the seeded map pipeline. Commit `04e4fa9d37048e59ef62b05bb10bac5b75424ff9`.
- Removed the orphaned, unrouted MFA page whose auth helper imports had already been deleted. Commit `93af11ce6228559a78cd250fceece9993ade844a`.
- Latest source CI [49720979718](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979718) and Android rehearsal [49720979714](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979714) are running on latest SHA `04e4fa9d37048e59ef62b05bb10bac5b75424ff9`. Visual and collision parity still require hands-on device testing.


## Hero's Trials latest procedural validation and gameplay integration test — Dec 16, 2026

- Source CI [49720979718](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979718) passed for SHA `04e4fa9d37048e59ef62b05bb10bac5b75424ff9`, including lint, existing local save/progression/map tests and Vite production build. The final unmounted MFA screen and unused unseeded ground texture helper were removed before this pass.
- Added an offline progression integration test at `base44-source/scripts/offlineGameplayIntegration.test.js`: simulated run stats/history, gold rewards, quest perk unlock, character purchase, app reload, and duplicate-claim/purchase idempotency. Commit `8c004a3c10c7a3c08e5b183a47cb88e1a8cf5265`.
- New source CI [49721181843](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721181843) and Android rehearsal [49721181829](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721181829) are queued/pending for that test commit. The preceding Android rehearsal [49720979714](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979714) is still in progress on the cleanup SHA.


## Hero's Trials integration-test CI runner issue — Dec 16, 2026

- Corrected the progression integration test to reflect the actual Game.jsx persistence boundary: profile best time is saved after lifetime counters, not inside `recordRunStats()`. Commits `1647a8c2` and `f3cdf5a9`.
- Latest source CI [49721721853](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721721853) and Android rehearsal [49721721789](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721721789) fail at job startup with zero steps and no logs. Earlier retries show the same behavior. The test correction is logically aligned with the app's completion flow but is not yet CI-verified.


## Hero's Trials main-map geometry correction — Dec 16, 2026

- Reconnected the already-defined seeded wall and river generators to the main map output. The renderer reads solid geometry and river visuals from `map.walls`; generated river segments are included there as non-solid entries and separately exposed as `map.river`.
- Regression test verifies deterministic generation still holds, main-map walls exist, fortress geometry is present, and river segments remain traversable. Commits `9ac4b8d7`, `c7e37355`.
- CI runs [49722235129](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49722235129) and [49722235213](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49722235213) again failed before first step with no logs; verification remains pending infrastructure recovery.
