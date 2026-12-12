import { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { getGroundSet, getYardOverlayTextures } from './pbr';

/**
 * Ground is viewed at a grazing angle almost all the time, which is exactly
 * where anisotropic filtering pays off. The shared PBR sets bake at 4x;
 * raise just the ground maps to the device max (capped at 8x — beyond that
 * the cost/benefit on mobile GPUs turns negative). One-time sampler change,
 * no extra draw calls or texture memory.
 */
function useGroundAnisotropy(textures: (THREE.Texture | undefined)[]) {
  const gl = useThree((s) => s.gl);
  useMemo(() => {
    const max = Math.min(8, gl.capabilities.getMaxAnisotropy());
    for (const t of textures) {
      if (t && t.anisotropy < max) {
        t.anisotropy = max;
        t.needsUpdate = true;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);
}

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
  useGroundAnisotropy([set.map, set.normalMap, set.roughnessMap, set.aoMap, overlay.decal, overlay.wet]);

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
  useGroundAnisotropy([set.map, set.normalMap, set.roughnessMap]);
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
