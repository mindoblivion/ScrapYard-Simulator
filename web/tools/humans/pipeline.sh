#!/bin/sh
# Full human-kit build: Blender (parts, generated facial hair + gear, LODs, palette UVs, clips)
# -> gltf-transform (resample, prune, meshopt). Blender: Debian 'blender' 4.3.2 + python3-numpy.
set -e
cd /workspace/scrapyard/blender
GT=/workspace/scrapyard/tools/gltf/node_modules/.bin/gltf-transform
for g in male female; do
  blender -b --python build_humans.py -- $g out > $g.log 2>&1
  grep -q BUILD_OK $g.log
  $GT resample out/human_${g}_raw.glb out/t1_$g.glb
  $GT prune out/t1_$g.glb out/t2_$g.glb --keep-attributes true --keep-leaves true
  $GT meshopt out/t2_$g.glb out/human_$g.glb --level high --quantization-volume scene --quantize-position 12 --quantize-normal 8 --quantize-texcoord 8
done
ls -la out/human_male.glb out/human_female.glb
