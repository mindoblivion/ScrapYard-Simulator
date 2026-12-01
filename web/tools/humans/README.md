# Human kit pipeline

Offline build of `public/models/humans/human_{male,female}.glb` and the
generated `src/scene/humans/kitMeta.ts`.

1. Put the Quaternius *Ultimate Modular Men* / *Women* glTF folders (CC0) in
   `assets_src/men` and `assets_src/women` (paths at the top of
   `build_humans.py`).
2. `sh pipeline.sh` (Blender 4.3.2 with numpy, glTF-Transform CLI).
3. Copy `out/human_*.glb` to `public/models/humans/` and regenerate
   `kitMeta.ts` from `out/human_*_meta.json`.
4. `blender -b out/human_<g>.blend --python render_check.py -- <g> /tmp/rc`
   renders close-ups of every hair / facial hair / gear combo for a visual check.

Palette slot numbers are shared with `src/scene/humans/palette.ts`.
