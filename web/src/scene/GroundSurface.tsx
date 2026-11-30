import { useMemo } from 'react';
import * as THREE from 'three';
import { getGroundSet, getYardOverlayTextures } from './pbr';

/**
 * Yard ground material: tiled dirt / gravel PBR set (5 m tile) plus a unique,
 * non-repeating overlay painted 1:1 over the 62 x 46 m yard plane - tyre
 * tracks along the forklift / vehicle routes, oil pools, damp patches and
 * broad tonal variation that hides tiling. The wet mask drops roughness so
 * oil and damp ground pick up sky reflections from the environment map.
 *
 * Purely a material: the ground mesh, its size, position and dropSurface data
 * are untouched.
 */
export function YardGroundMaterial() {
  const set = useMemo(() => getGroundSet(62 / 5, 46 / 5), []);
  const overlay = useMemo(() => getYardOverlayTextures(), []);

  const onBeforeCompile = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.yardDecal = { value: overlay.decal };
      shader.uniforms.yardWet = { value: overlay.wet };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vYardUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvYardUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vYardUv;\nuniform sampler2D yardDecal;\nuniform sampler2D yardWet;'
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec4 yDec = texture2D(yardDecal, vYardUv);
          diffuseColor.rgb = mix(diffuseColor.rgb, yDec.rgb, yDec.a);
          vec4 yWet = texture2D(yardWet, vYardUv);
          float yWetness = clamp(yWet.r, 0.0, 1.0);
          diffuseColor.rgb *= 1.0 - yWetness * 0.3;`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.16, yWetness * 0.85);
          roughnessFactor *= 1.0 - yWet.g * 0.12;`
        );
    },
    [overlay]
  );

  return (
    <meshStandardMaterial
      map={set.map}
      normalMap={set.normalMap}
      normalScale={new THREE.Vector2(1.1, 1.1)}
      roughnessMap={set.roughnessMap}
      aoMap={set.aoMap}
      color="#ffffff"
      roughness={1}
      metalness={0}
      onBeforeCompile={onBeforeCompile}
      customProgramCacheKey={() => 'yard-ground-overlay'}
    />
  );
}

/** Outer verge beyond the fence: the same dirt set, greener and darker. */
export function VergeGroundMaterial() {
  const set = useMemo(() => getGroundSet(30, 30), []);
  return (
    <meshStandardMaterial
      map={set.map}
      normalMap={set.normalMap}
      roughnessMap={set.roughnessMap}
      color="#7c8466"
      roughness={1}
      metalness={0}
    />
  );
}
