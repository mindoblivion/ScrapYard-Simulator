import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { getSkyTexture } from './pbr';

/**
 * Sky dome, image-based lighting and the hazy distant scenery (tree line,
 * power lines, far-off industrial sheds) that keeps the yard from floating
 * in an empty void. Everything here is scenery only.
 */
export function Atmosphere() {
  const { gl, scene } = useThree();
  const skyTexture = useMemo(() => getSkyTexture(), []);

  const envMap = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromEquirectangular(skyTexture);
    pmrem.dispose();
    return target.texture;
  }, [gl, skyTexture]);

  useEffect(() => {
    scene.environment = envMap;
    scene.environmentIntensity = 0.72;
    return () => {
      scene.environment = null;
      envMap.dispose();
    };
  }, [scene, envMap]);

  return (
    <group name="atmosphere">
      {/* Cloudy late-afternoon sky dome */}
      <mesh name="sky_dome" renderOrder={-10}>
        <sphereGeometry args={[175, 40, 24]} />
        <meshBasicMaterial
          map={skyTexture}
          side={THREE.BackSide}
          fog={false}
          depthWrite={false}
        />
      </mesh>

      <TreeLine />
      <PowerLines />
      <DistantSheds />
    </group>
  );
}

function TreeLine() {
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

  return (
    <group name="tree_line">
      {trees.map((tree, i) => (
        <group key={i} position={tree.pos} rotation={[0, tree.lean * 10, tree.lean]}>
          <mesh position={[0, tree.scale * 0.9, 0]} castShadow={false}>
            <cylinderGeometry args={[0.12 * tree.scale * 0.35, 0.18 * tree.scale * 0.35, tree.scale * 1.8, 6]} />
            <meshStandardMaterial color="#3b342c" roughness={0.95} />
          </mesh>
          <mesh position={[0, tree.scale * 2.1, 0]} scale={[tree.scale * 0.75, tree.scale, tree.scale * 0.75]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={tree.tone > 0.6 ? '#454c3c' : tree.tone > 0.3 ? '#3d4536' : '#4a4d3b'}
              roughness={0.98}
              flatShading
            />
          </mesh>
          <mesh position={[tree.scale * 0.32, tree.scale * 2.5, tree.scale * 0.12]} scale={[tree.scale * 0.45, tree.scale * 0.6, tree.scale * 0.45]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#414a38" roughness={0.98} flatShading />
          </mesh>
        </group>
      ))}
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
