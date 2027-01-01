import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { getSkyTexture } from './pbr';
import { getSkyPreset, getSunDirection, useEffectiveGraphics, useGfxTier } from './quality';
import { useGameStore } from '../sim/store';
import { weatherDef } from '../sim/weather';
import { StaticBatch } from './StaticBatch';

/**
 * Sky, image-based lighting, drifting dust and the hazy distant scenery (tree
 * line, power lines, far-off industrial sheds) that keeps the yard from
 * floating in an empty void. Everything here is scenery only: no colliders,
 * no interaction data, raycasting disabled on the dust.
 *
 * The analytic sky texture is used both as the scene background and, through
 * PMREM, as the environment map, so metal and wet-surface reflections match
 * the sky the player sees.
 */
export function Atmosphere() {
  const { gl, scene } = useThree();
  const tier = useGfxTier();
  const weather = useGameStore((s) => s.weather);
  const weatherKind = weather?.kind ?? 'clear';
  // Weather picks the sky preset (rain/overcast -> cloud deck). The texture is
  // rebuilt once per weather change, not per frame.
  const preset = useMemo(
    () => (weatherDef(weather).overcast ? 'overcast' : getSkyPreset()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weatherKind]
  );
  const sunDir = useMemo(() => getSunDirection(preset), [preset]);
  const skyTexture = useMemo(() => getSkyTexture(preset, sunDir), [preset, sunDir]);

  const envMap = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromEquirectangular(skyTexture);
    pmrem.dispose();
    return target.texture;
  }, [gl, skyTexture]);

  useEffect(() => {
    const prevBg = scene.background;
    scene.environment = envMap;
    scene.environmentIntensity = preset === 'overcast' ? 1.1 : 0.95;
    scene.background = skyTexture;
    scene.backgroundIntensity = 1;
    return () => {
      scene.environment = null;
      scene.background = prevBg;
      envMap.dispose();
    };
  }, [scene, envMap, skyTexture, preset]);

  // Settings > Graphics > Particles & effects (and Battery saver) turn the motes off.
  const effectsOn = useEffectiveGraphics().effectsEnabled;
  const dustCount = !effectsOn ? 0 : tier === 'high' ? 700 : tier === 'medium' ? 320 : 0;

  return (
    <group name="atmosphere">
      <StaticBatch name="batch_backdrop" rebuildKey={tier} cellSize={90}>
        <TreeLine />
        <PowerLines />
        <DistantSheds />
      </StaticBatch>
      {dustCount > 0 && <DustMotes count={dustCount} sunDir={sunDir} preset={preset} />}
    </group>
  );
}

/**
 * Airborne dust: a box of motes that wraps around the camera so density stays
 * constant wherever the player is. Each mote brightens with forward scattering
 * (looking toward the sun), which reads as dust glinting in light beams.
 * One draw call, additive, no depth write, never raycast.
 */
function DustMotes({
  count,
  sunDir,
  preset,
}: {
  count: number;
  sunDir: [number, number, number];
  preset: 'sunset' | 'overcast';
}) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    let s = 4242;
    const rnd = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = rnd() * 24;
      pos[i * 3 + 1] = rnd() * 6;
      pos[i * 3 + 2] = rnd() * 24;
      seed[i] = rnd();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new THREE.Vector3() },
        uSun: { value: new THREE.Vector3(...sunDir).normalize() },
        uColor: { value: new THREE.Color(preset === 'overcast' ? '#d8dde0' : '#ffd9a8') },
        uStrength: { value: preset === 'overcast' ? 0.25 : 0.55 },
        uPx: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform vec3 uCam;
        uniform vec3 uSun;
        uniform float uPx;
        varying float vGlow;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.11 + aSeed * 40.0) * 0.6 + uTime * 0.12;
          p.y += sin(uTime * 0.07 + aSeed * 17.0) * 0.4;
          p.z += cos(uTime * 0.09 + aSeed * 23.0) * 0.6 + uTime * 0.05;
          // wrap the 24 x 6 x 24 box around the camera
          vec3 base = uCam - vec3(12.0, 0.0, 12.0);
          p.xz = base.xz + mod(p.xz - base.xz, 24.0);
          p.y = 0.15 + mod(p.y, 6.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec3 viewDir = normalize(p - uCam);
          float mu = max(dot(viewDir, uSun), 0.0);
          float dist = length(mv.xyz);
          float near = smoothstep(0.4, 1.6, dist) * (1.0 - smoothstep(9.0, 14.0, dist));
          vGlow = (0.18 + 1.6 * pow(mu, 6.0)) * near * (0.5 + 0.5 * fract(aSeed * 13.7));
          gl_PointSize = uPx * (1.2 + aSeed * 1.6) * (6.0 / max(dist, 0.5));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uStrength;
        varying float vGlow;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.0, length(c));
          gl_FragColor = vec4(uColor * a * vGlow * uStrength, 1.0);
        }
      `,
    });
    return { geometry: g, material: m };
  }, [count, sunDir, preset]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uCam.value.copy(state.camera.position);
    material.uniforms.uPx.value = state.gl.getPixelRatio() * (state.size.height / 412);
  });

  return (
    <points
      ref={ref}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={5}
      raycast={() => null}
    />
  );
}

function TreeLine() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo(() => {
    const out: Array<{
      pos: [number, number, number];
      scale: number;
      tone: number;
      lean: number;
    }> = [];
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let i = 0; i < 40; i += 1) {
      const angle = (i / 40) * Math.PI * 2 + rnd() * 0.18;
      const radius = 52 + rnd() * 22;
      out.push({
        pos: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius],
        scale: 2.6 + rnd() * 2.6,
        tone: rnd(),
        lean: (rnd() - 0.5) * 0.12,
      });
    }
    return out;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    if (trunkRef.current) {
      trees.forEach((tree, i) => {
        dummy.position.set(tree.pos[0], tree.scale * 0.9, tree.pos[2]);
        dummy.rotation.set(0, tree.lean * 10, tree.lean);
        dummy.scale.set(tree.scale * 0.35, tree.scale, tree.scale * 0.35);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }
    if (crownRef.current) {
      trees.forEach((tree, i) => {
        dummy.position.set(tree.pos[0], tree.scale * 2.1, tree.pos[2]);
        dummy.rotation.set(0, tree.lean * 10, tree.lean);
        dummy.scale.set(tree.scale * 0.78, tree.scale * 1.05, tree.scale * 0.78);
        dummy.updateMatrix();
        crownRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(
          tree.tone > 0.6 ? '#454c3c' : tree.tone > 0.3 ? '#3d4536' : '#4a4d3b'
        );
        crownRef.current!.setColorAt(i, color);
      });
      crownRef.current.instanceMatrix.needsUpdate = true;
      if (crownRef.current.instanceColor) {
        crownRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [trees]);

  return (
    <group name="tree_line">
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow={false}>
        <cylinderGeometry args={[0.12, 0.18, 1.8, 6]} />
        <meshStandardMaterial color="#3b342c" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, trees.length]} castShadow={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.98} flatShading />
      </instancedMesh>
    </group>
  );
}

function PowerLines() {
  const { poles, wires } = useMemo(() => {
    const polePositions: Array<[number, number, number]> = [
      [-58, 0, -42],
      [-18, 0, -48],
      [24, 0, -46],
      [64, 0, -41],
    ];
    const wireObjects: THREE.Line[] = [];
    const wireMaterial = new THREE.LineBasicMaterial({
      color: '#2e3134',
      transparent: true,
      opacity: 0.85,
      fog: true,
    });
    for (let p = 0; p < polePositions.length - 1; p += 1) {
      const a = polePositions[p];
      const b = polePositions[p + 1];
      for (let lane = -1; lane <= 1; lane += 1) {
        const points: THREE.Vector3[] = [];
        for (let s = 0; s <= 12; s += 1) {
          const t = s / 12;
          const sag = Math.sin(t * Math.PI) * 0.55;
          points.push(
            new THREE.Vector3(
              a[0] + (b[0] - a[0]) * t,
              9.4 - sag + lane * 0.18,
              a[2] + (b[2] - a[2]) * t + lane * 0.45
            )
          );
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        wireObjects.push(new THREE.Line(geometry, wireMaterial));
      }
    }
    return { poles: polePositions, wires: wireObjects };
  }, []);

  return (
    <group name="power_lines">
      {poles.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 4.2, 0]}>
            <cylinderGeometry args={[0.11, 0.17, 9.4, 8]} />
            <meshStandardMaterial color="#4a4238" roughness={0.92} />
          </mesh>
          <mesh position={[0, 7.6, 0]}>
            <boxGeometry args={[2.6, 0.1, 0.12]} />
            <meshStandardMaterial color="#463f36" roughness={0.9} />
          </mesh>
          {[-1, 0, 1].map((lane) => (
            <mesh key={lane} position={[lane * 1.1, 7.72, 0]}>
              <cylinderGeometry args={[0.05, 0.06, 0.16, 6]} />
              <meshStandardMaterial color="#8b8f92" roughness={0.6} metalness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {wires.map((wire, i) => (
        <primitive key={i} object={wire} />
      ))}
    </group>
  );
}

function DistantSheds() {
  return (
    <group name="distant_sheds">
      <group position={[-48, 0, -54]}>
        <mesh position={[0, 4.4, 0]} castShadow={false}>
          <boxGeometry args={[22, 8.8, 12]} />
          <meshStandardMaterial color="#565a58" roughness={0.9} />
        </mesh>
        <mesh position={[0, 9.2, 0]} rotation={[0, 0, 0.04]}>
          <boxGeometry args={[23, 0.4, 13]} />
          <meshStandardMaterial color="#3f4340" roughness={0.85} metalness={0.3} />
        </mesh>
      </group>
      <group position={[46, 0, -58]}>
        <mesh position={[0, 3.4, 0]}>
          <boxGeometry args={[16, 6.8, 10]} />
          <meshStandardMaterial color="#5d5c56" roughness={0.92} />
        </mesh>
      </group>
      <group position={[70, 0, -40]}>
        <mesh position={[0, 3.2, 0]}>
          <boxGeometry args={[14, 6.4, 9]} />
          <meshStandardMaterial color="#55595a" roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[64, 3.4, -34]} rotation={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.0, 1.3, 7, 12]} />
        <meshStandardMaterial color="#4c4f4e" roughness={0.8} metalness={0.3} />
      </mesh>
    </group>
  );
}
