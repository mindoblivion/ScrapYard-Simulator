# Lane D — ultra-detailed scrapyard equipment (staged, not wired)

18 original procedural GLBs (10 base + T1 rusty / T3 industrial variants for
magnet crane, baler, forklift, furnace), CC0 Poly Haven PBR textures,
Meshopt-compressed, embedded textures, named subassemblies for animation.

- `models/*.glb` — staged models. **Not** copied into the game;
  `GLB_MACHINES_ENABLED` untouched (still `false` in laneA).
- `renders/*.png` + `contact_sheet_base.jpg` / `contact_sheet_tiers.jpg`
  — Cycles QA renders (960×720 base, 640×480 variants).
- `RESEARCH.md` — how each machine works → modelled parts, sources.
- `LICENSE-LEDGER.md` — CC0 texture ledger. Geometry is original.
- `src/build_laneD.py` — full procedural build (Blender 5.2.3);
  `src/prep_textures.py` — mobile texture derivation from 1K CC0 sources.
- `textures/<id>/` 1K CC0 sources; `textures/mobile512/` derivatives
  (512 diffuse / 256 normal / 256 packed metal-roughness).
- `qa/stats.json`, `qa/validate.py`, `qa/load_test.mjs`, `qa/build.log`.

## Conventions for integration
- Units metres, origin at ground centre, front = Blender +Y = glTF −Z
  (matches existing forklift fork direction). Y-up in GLB.
- Footprints are real-world-ish and larger than current procedural pads
  (e.g. crane 8.65 m long incl. magnet reach, weighbridge 9.85 m) — a
  placement pass must scale/position per station; do not drop in blind.
- Meshes are joined by subassembly × material: node names like
  `boom_paint_yellow`, `magnet_paint_red`, `ram_steel`, `blade_chrome`,
  `platen_paint_yellow`, `carriage_steel`, `coil_copper`, `belt_rubber`
  preserve the moving parts for a later animation pass. No clips yet.
- Loader: standard `GLTFLoader` + `MeshoptDecoder` (already in the game
  bundle) — verified loading all 18 in Node with laneA's three version
  (texture decode itself needs a browser DOM; geometry/materials parse).

## Rebuild
```
python3 src/prep_textures.py
~/workspace/tools/blender/blender -b --factory-startup -noaudio \
  --python src/build_laneD.py            # all 18 (~13 min, Cycles renders)
# subsets: append `-- forklift` ; LANED_T3_ONLY=1 ; LANED_NO_VARIANTS=1
python3 qa/validate.py
```
