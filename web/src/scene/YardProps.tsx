import { useMemo } from 'react';
import * as THREE from 'three';
import {
  getBrushedSteelSet,
  getPaintedMetalSet,
  getPuddleTexture,
  getRustySteelSet,
  getTireSet,
  getWoodSet,
} from './pbr';

/**
 * Static yard clutter: everything a real scrapyard has lying around.
 * Visual only - none of these carry interaction data.
 */
export function YardProps() {
  const wood = useMemo(() => getWoodSet(1, 1), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 1), []);
  const rusty = useMemo(() => getRustySteelSet(1, 1), []);
  const tire = useMemo(() => getTireSet(3, 1), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const puddle = useMemo(() => getPuddleTexture(), []);

  return (
    <group name="yard_props">
      {/* Rusty barrel beside the shed */}
      <Barrel position={[-8.7, 0, -3.1]} rotation={0.3} rusty={rusty} />
      <Barrel position={[8.6, 0, 6.3]} rotation={-0.5} rusty={rusty} />

      {/* Pallet leaning at the shed, plus one flat by the baler */}
      <group position={[-4.35, 0, -5.2]} rotation={[0, Math.PI / 2, 0.14]}>
        <Pallet wood={wood} />
      </group>
      <group position={[-3.9, 0, 3.4]} rotation={[0, 0.42, 0]}>
        <Pallet wood={wood} />
      </group>

      {/* Tyre stack by the dismantling bay */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[4.35, 0.11 + i * 0.21, -4.7]} rotation={[0, i * 0.6, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.2, 24]} />
            <meshStandardMaterial
              map={tire.map}
              normalMap={tire.normalMap}
              roughnessMap={tire.roughnessMap}
              color="#4a4a4c"
              roughness={0.92}
              metalness={0.02}
            />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.21, 16]} />
            <meshStandardMaterial color="#26282a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Bent pipe pile near the crusher */}
      {[
        [9.9, 0.1, 4.2, 0.4, 2.2],
        [10.1, 0.28, 4.5, 0.9, 1.8],
        [9.6, 0.46, 4.4, 0.15, 1.6],
        [10.0, 0.08, 5.1, -0.5, 1.4],
      ].map(([x, y, z, rot, len], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          rotation={[0, rot, Math.PI / 2]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.085, 0.085, len, 12]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color="#9b8f84"
            metalness={0.65}
            roughness={0.75}
          />
        </mesh>
      ))}

      {/* Dented bucket + copper wire coil by the bench */}
      <group position={[-7.6, 0, 1.7]} rotation={[0, 0.4, 0.06]}>
        <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.17, 0.13, 0.3, 14, 1, true]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap}
            color="#8f9296"
            metalness={0.7}
            roughness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.02, 14]} />
          <meshStandardMaterial color="#6b6f72" metalness={0.7} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.17, 0.012, 6, 16]} />
          <meshStandardMaterial color="#7a7d80" metalness={0.8} roughness={0.4} />
        </mesh>
      </group>
      <mesh
        position={[2.95, 0.06, 3.15]}
        rotation={[Math.PI / 2, 0, 0.3]}
        castShadow
      >
        <torusGeometry args={[0.2, 0.035, 8, 20]} />
        <meshStandardMaterial color="#b05a2a" metalness={0.9} roughness={0.35} />
      </mesh>

      {/* Workbench clutter: vice, tools, cable, oil, can */}
      <BenchClutter steel={steel} puddle={puddle} />

      {/* Gravel piles */}
      {[
        [14.1, 9.5, 1.3],
        [-8.9, 7.4, 1.0],
        [9.4, -8.2, 1.0],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, r * 0.2, 0]} castShadow receiveShadow>
            <coneGeometry args={[r, r * 0.42, 18]} />
            <meshStandardMaterial color="#5f5a50" roughness={1} />
          </mesh>
          <mesh position={[r * 0.5, r * 0.09, r * 0.2]} castShadow>
            <coneGeometry args={[r * 0.5, r * 0.24, 14]} />
            <meshStandardMaterial color="#6a6458" roughness={1} />
          </mesh>
        </group>
      ))}

      {/* Scattered crushed cans and bolts */}
      {[
        [5.0, -5.8], [5.4, -3.6], [5.2, -0.6], [5.6, 2.2], [5.1, 5.1],
        [0.9, 1.3], [-1.1, 0.4], [-2.4, -1.9], [1.6, -5.1], [2.6, 4.4],
        [-4.6, -2.2], [-7.1, 2.4], [3.9, -2.7], [7.0, 6.0],
      ].map(([x, z], i) => (
        <mesh
          key={i}
          position={[x, 0.035, z]}
          rotation={[Math.PI / 2, 0, i * 0.7]}
          castShadow
        >
          <cylinderGeometry args={[0.07, 0.07, 0.12, 8]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            color="#c8ced2"
            metalness={0.8}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function Barrel({
  position,
  rotation,
  rusty,
}: {
  position: [number, number, number];
  rotation: number;
  rusty: ReturnType<typeof getRustySteelSet>;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.9, 18]} />
        <meshStandardMaterial
          map={rusty.map}
          normalMap={rusty.normalMap}
          roughnessMap={rusty.roughnessMap}
          color="#7f6b5c"
          metalness={0.6}
          roughness={0.78}
        />
      </mesh>
      {/* faded hazard label band */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.303, 0.303, 0.22, 18, 1, true]} />
        <meshStandardMaterial
          color="#8a7a4a"
          roughness={0.85}
          metalness={0.3}
          transparent
          opacity={0.75}
        />
      </mesh>
      {[0.12, 0.78].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.018, 6, 20]} />
          <meshStandardMaterial color="#5d5046" metalness={0.7} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Pallet({ wood }: { wood: ReturnType<typeof getWoodSet> }) {
  const material = (
    <meshStandardMaterial
      map={wood.map}
      normalMap={wood.normalMap}
      roughnessMap={wood.roughnessMap}
      color="#9a8668"
      roughness={0.95}
    />
  );
  return (
    <group>
      {[-0.42, 0, 0.42].map((z) => (
        <mesh key={`s${z}`} position={[0, 0.07, z]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.08, 0.09]} />
          {material}
        </mesh>
      ))}
      {[-0.42, -0.21, 0, 0.21, 0.42].map((z) => (
        <mesh key={`b${z}`} position={[0, 0.16, z]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.03, 0.15]} />
          {material}
        </mesh>
      ))}
    </group>
  );
}

function BenchClutter({
  steel,
  puddle,
}: {
  steel: ReturnType<typeof getBrushedSteelSet>;
  puddle: THREE.Texture;
}) {
  return (
    <group name="bench_clutter">
      {/* Steel vice clamped to the bench end */}
      <group position={[-6.72, 0.95, -0.62]} rotation={[0, 0.35, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.09, 0.18]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#4d5a63"
            metalness={0.8}
            roughness={0.42}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.14]} />
          <meshStandardMaterial color="#3f4a52" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.16, 0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 0.3, 8]} />
          <meshStandardMaterial color="#9aa1a6" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>

      {/* Wrench and screwdriver */}
      <mesh position={[-6.32, 0.925, 0.86]} rotation={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.24, 0.018, 0.045]} />
        <meshStandardMaterial color="#a8afb4" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[-6.5, 0.925, 0.97]} rotation={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.2, 8]} />
        <meshStandardMaterial color="#c0392b" roughness={0.55} />
      </mesh>

      {/* Coiled cable */}
      <mesh position={[-6.18, 0.925, 0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.12, 0.018, 6, 18]} />
        <meshStandardMaterial color="#1b1d1f" roughness={0.85} />
      </mesh>
      <mesh position={[-6.1, 0.925, 0.44]} rotation={[0, 0.7, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
        <meshStandardMaterial color="#1b1d1f" roughness={0.85} />
      </mesh>

      {/* Old coffee can + loose bolts */}
      <mesh position={[-6.7, 0.985, 0.78]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.12, 12]} />
        <meshStandardMaterial
          map={steel.map}
          color="#9b8e70"
          metalness={0.65}
          roughness={0.55}
        />
      </mesh>
      {[[-6.42, 0.65], [-6.38, 0.7], [-6.46, 0.72]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.925, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.03, 6]} />
          <meshStandardMaterial color="#8d9398" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}

      {/* Oil stain on the bench top */}
      <mesh position={[-6.55, 0.924, 0.24]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <planeGeometry args={[0.62, 0.42]} />
        <meshStandardMaterial
          map={puddle}
          color="#151412"
          transparent
          opacity={0.75}
          roughness={0.35}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
