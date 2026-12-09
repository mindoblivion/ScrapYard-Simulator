import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { GfxTier } from './quality';

/**
 * Only mounted on the medium / high tiers (low renders straight to the canvas
 * with the renderer's own tone mapping - no extra full-screen passes).
 * High tier adds GTAO screen-space ambient occlusion before the grade.
 *
 * Final-frame treatment: a subtle radial depth-of-field, film grain,
 * gentle colour grade (warm highlights / cool shadows) and a light vignette.
 * Runs as a single cheap fullscreen pass, then OutputPass applies tone
 * mapping and sRGB conversion.
 */
const RealismShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uGrain: { value: 0.018 },
    uBlur: { value: 1.4 },
    uVignette: { value: 0.26 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uGrain;
    uniform float uBlur;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(443.897, 441.423));
      p += dot(p, p.yx + 19.19);
      return fract((p.x + p.y) * p.x);
    }

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float r = length(centered);

      vec3 col = texture2D(tDiffuse, uv).rgb;

      // soft radial depth of field (sharp centre, soft edges)
      float coc = smoothstep(0.24, 0.78, r) * uBlur;
      if (coc > 0.02) {
        vec2 px = coc / uResolution;
        vec3 acc = col * 2.0;
        acc += texture2D(tDiffuse, uv + vec2(px.x * 2.0, 0.0)).rgb;
        acc += texture2D(tDiffuse, uv - vec2(px.x * 2.0, 0.0)).rgb;
        acc += texture2D(tDiffuse, uv + vec2(0.0, px.y * 2.0)).rgb;
        acc += texture2D(tDiffuse, uv - vec2(0.0, px.y * 2.0)).rgb;
        acc += texture2D(tDiffuse, uv + px * 2.4).rgb;
        acc += texture2D(tDiffuse, uv - px * 2.4).rgb;
        acc += texture2D(tDiffuse, uv + vec2(px.x, -px.y) * 2.4).rgb;
        acc += texture2D(tDiffuse, uv + vec2(-px.x, px.y) * 2.4).rgb;
        col = acc / 10.0;
      }

      // gentle natural grade: slightly desaturated, warm sun / cool shadow
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 0.9);
      // gentle S-curve for depth (linear HDR, before OutputPass tone mapping)
      col = col * (1.0 + 0.06 * smoothstep(0.02, 0.6, l)) * (0.97 + 0.03 * smoothstep(0.0, 0.08, l));
      vec3 cool = vec3(0.95, 0.985, 1.045);
      vec3 warm = vec3(1.045, 1.005, 0.955);
      col *= mix(cool, warm, smoothstep(0.08, 0.75, l));

      // animated film grain
      float grainTime = floor(uTime * 24.0) / 24.0;
      float n = hash(uv * uResolution + vec2(grainTime * 97.0, grainTime * 61.0));
      col += (n - 0.5) * uGrain * (0.55 + 0.45 * (1.0 - smoothstep(0.0, 0.5, l)));

      // vignette
      float vig = smoothstep(0.95, 0.34, r);
      col *= mix(1.0, vig, uVignette);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function PostFX({ tier }: { tier: GfxTier }) {
  const { gl, scene, camera, size } = useThree();

  const { composer, grade, bloom } = useMemo(() => {
    const requestedSamples = tier === 'high' ? 4 : 2;
    const maxSamples = gl.capabilities.isWebGL2 ? Math.max(0, gl.capabilities.maxSamples ?? 0) : 0;
    const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: Math.min(requestedSamples, maxSamples),
    });
    const comp = new EffectComposer(gl, renderTarget);
    comp.addPass(new RenderPass(scene, camera));
    // Bloom on the HDR frame before tone mapping, so only genuinely bright
    // things (molten metal, sparks, the foundry beacon, sun glint on steel)
    // glow. Rendered at half resolution — the glow is soft, so the lost detail
    // is invisible and it costs a quarter of the fill.
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), tier === 'high' ? 0.45 : 0.32, 0.5, 0.9);
    comp.addPass(bloom);
    if (tier === 'high') {
      const ao = new GTAOPass(scene, camera, 1, 1);
      ao.updateGtaoMaterial({
        radius: 0.6,
        distanceExponent: 1.4,
        thickness: 1.2,
        scale: 1.0,
        samples: 12,
      });
      ao.blendIntensity = 0.85;
      comp.addPass(ao);
    }
    const gradePass = new ShaderPass(RealismShader);
    comp.addPass(gradePass);
    comp.addPass(new OutputPass());
    return { composer: comp, grade: gradePass, bloom };
  }, [gl, scene, camera, tier]);

  const metricsRef = useRef({ dpr: 0, width: 0, height: 0 });

  useEffect(() => {
    metricsRef.current = { dpr: 0, width: 0, height: 0 };
  }, [composer]);

  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  useFrame((state) => {
    const dpr = gl.getPixelRatio();
    const metrics = metricsRef.current;
    if (
      metrics.dpr !== dpr ||
      metrics.width !== size.width ||
      metrics.height !== size.height
    ) {
      metrics.dpr = dpr;
      metrics.width = size.width;
      metrics.height = size.height;
      composer.setPixelRatio(dpr);
      composer.setSize(size.width, size.height);
      // composer.setSize() forwards the full resolution to every pass; keep the
      // bloom buffers at half of it.
      bloom.setSize((size.width * dpr) / 2, (size.height * dpr) / 2);
      const res = grade.uniforms.uResolution.value as THREE.Vector2;
      res.set(size.width * dpr, size.height * dpr);
    }
    grade.uniforms.uTime.value = state.clock.elapsedTime;
    composer.render();
  }, 1);

  return null;
}
