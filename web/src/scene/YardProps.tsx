import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  getScrapDetailSet,
  getConcreteSet,
  getGroundSet,
  getPaintedMetalSet,
  getPuddleTexture,
  getRustySteelSet,
  getTireSet,
  getWoodSet,
  type PBRSet,
} from './pbr';
import { useGfxTier } from './quality';

/**
 * Static yard clutter: everything a real scrapyard has lying around.
 * Visual only - none of these carry interaction data.
 *
 * Positions are spread deliberately far apart across the expanded yard
 * (X in [-29.5, 29.5], Z in [-21.5, 19.5]) so the lot reads as a big,
 * lived-in industrial space rather than a tight cluster of props.
 */
export function YardProps() {
  const wood = useMemo(() => getWoodSet(1, 1), []);
  const rusty = useMemo(() => getRustySteelSet(1, 1), []);
  const tire = useMemo(() => getTireSet(3, 1), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const concrete = useMemo(() => getConcreteSet(1, 1), []);
  const puddle = useMemo(() => getPuddleTexture(), []);
  const gravel = useMemo(() => getGroundSet(2, 1), []);

  return (
    <group name="yard_props">
      {/* ---------------------------------------------------------------- */}
      {/* Rusty barrels dotted around the lot                              */}
      {/* ---------------------------------------------------------------- */}
      <Barrel position={[-18.6, 0, 12.4]} rotation={0.3} rusty={rusty} />
      <Barrel position={[-19.4, 0, 13.1]} rotation={-0.4} rusty={rusty} />
      <Barrel position={[-1.2, 0, 16.4]} rotation={0.7} rusty={rusty} />
      <Barrel position={[25.6, 0, -3.6]} rotation={-0.2} rusty={rusty} />
      <Barrel position={[26.4, 0, -2.9]} rotation={0.9} rusty={rusty} />
      <Barrel position={[-27.4, 0, 8.2]} rotation={0.15} rusty={rusty} />
      <Barrel position={[9.4, 0, -17.8]} rotation={-0.6} rusty={rusty} />
      <Barrel position={[27.2, 0, 13.0]} rotation={0.5} rusty={rusty} />

      {/* ---------------------------------------------------------------- */}
      {/* Wooden pallets - a leaning stack by the shed, flat ones elsewhere */}
      {/* ---------------------------------------------------------------- */}
      <group position={[-16.2, 0, 12.2]} rotation={[0, Math.PI / 2.4, 0.16]}>
        <Pallet wood={wood} />
      </group>
      <group position={[-15.3, 0, 11.4]} rotation={[0, Math.PI / 2.2, 0.16]}>
        <Pallet wood={wood} />
      </group>
      <group position={[-14.6, 0, 9.4]} rotation={[0, 0.35, 0]}>
        <Pallet wood={wood} />
      </group>
      <group position={[6.4, 0, 13.6]} rotation={[0, -0.5, 0]}>
        <Pallet wood={wood} />
      </group>
      <group position={[7.1, 0, 14.3]} rotation={[0, 0.2, 0]}>
        <Pallet wood={wood} />
      </group>
      <group position={[24.4, 0, 16.6]} rotation={[0, 0.9, 0]}>
        <Pallet wood={wood} />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* Tyre stacks                                                      */}
      {/* ---------------------------------------------------------------- */}
      <TyreStack x={-12.6} z={-10.2} tire={tire} />
      <TyreStack x={19.6} z={-16.8} tire={tire} />
      <TyreStack x={-26.4} z={-16.2} tire={tire} />
      <TyreStack x={5.2} z={-8.2} tire={tire} />

      {/* ---------------------------------------------------------------- */}
      {/* Stacked 55-gallon drums (a cube-ish drum block)                   */}
      {/* ---------------------------------------------------------------- */}
      <DrumBlock x={-24.6} z={11.6} painted={painted} rusty={rusty} />
      <DrumBlock x={27.0} z={-15.2} painted={painted} rusty={rusty} />

      {/* ---------------------------------------------------------------- */}
      {/* Bent pipe piles near the crusher / foundry corridors             */}
      {/* ---------------------------------------------------------------- */}
      <PipePile origin={[18.2, -19.0]} rusty={rusty} />
      <PipePile origin={[-22.6, 6.2]} rusty={rusty} />
      <PipePile origin={[25.4, 9.8]} rusty={rusty} />

      {/* ---------------------------------------------------------------- */}
      {/* Long stock rails leaning / lying in the open west apron          */}
      {/* ---------------------------------------------------------------- */}
      {[
        [-20.4, 0.09, 3.2, 0.35, 4.4],
        [-20.0, 0.26, 3.6, 0.7, 3.8],
        [-20.8, 0.06, 4.1, -0.2, 3.0],
      ].map(([x, y, z, rot, len], i) => (
        <mesh
          key={`rail${i}`}
          position={[x, y, z]}
          rotation={[0, rot, Math.PI / 2]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.075, 0.075, len, 10]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap} metalnessMap={rusty.metalnessMap} aoMap={rusty.aoMap}
            color="#e8e2dc"
            metalness={0.65}
            roughness={0.78}
          />
        </mesh>
      ))}

      {/* ---------------------------------------------------------------- */}
      {/* Loose scrap mounds (crushed bundle heaps) across the open ground */}
      {/* ---------------------------------------------------------------- */}
      <ScrapMound x={-9.6} z={5.6} painted={painted} tire={tire} rusty={rusty} seed={1} />
      <ScrapMound x={12.4} z={-17.4} painted={painted} tire={tire} rusty={rusty} seed={2} />
      <ScrapMound x={-25.2} z={3.0} painted={painted} tire={tire} rusty={rusty} seed={3} />
      <ScrapMound x={21.4} z={14.2} painted={painted} tire={tire} rusty={rusty} seed={4} />
      <ScrapMound x={-6.2} z={-19.2} painted={painted} tire={tire} rusty={rusty} seed={5} />
      <ScrapMound x={8.2} z={-12.6} painted={painted} tire={tire} rusty={rusty} seed={6} />

      {/* ---------------------------------------------------------------- */}
      {/* Gravel / dirt piles                                              */}
      {/* ---------------------------------------------------------------- */}
      {[
        [27.6, 3.0, 1.5],
        [-21.6, 15.4, 1.2],
        [13.2, -20.4, 1.1],
        [-28.0, -12.6, 1.3],
      ].map(([x, z, r], i) => (
        <group key={`gravel${i}`} position={[x, 0, z]}>
          <mesh position={[0, r * 0.2, 0]} castShadow receiveShadow>
            <coneGeometry args={[r, r * 0.42, 18]} />
            <meshStandardMaterial
              map={gravel.map}
              normalMap={gravel.normalMap}
              roughnessMap={gravel.roughnessMap}
              aoMap={gravel.aoMap}
              color="#c9c2b6"
              roughness={1}
            />
          </mesh>
          <mesh position={[r * 0.5, r * 0.09, r * 0.2]} castShadow>
            <coneGeometry args={[r * 0.5, r * 0.24, 14]} />
            <meshStandardMaterial
              map={gravel.map}
              normalMap={gravel.normalMap}
              roughnessMap={gravel.roughnessMap}
              color="#d6cfc2"
              roughness={1}
            />
          </mesh>
        </group>
      ))}

      {/* ---------------------------------------------------------------- */}
      {/* Copper wire coils + loose crushed cans + bolts (ground litter)   */}
      {/* ---------------------------------------------------------------- */}
      <mesh position={[-13.8, 0.07, 6.8]} rotation={[Math.PI / 2, 0, 0.3]} castShadow>
        <torusGeometry args={[0.24, 0.04, 8, 20]} />
        <meshStandardMaterial color="#b05a2a" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh position={[-13.1, 0.08, 7.4]} rotation={[Math.PI / 2, 0, -0.5]} castShadow>
        <torusGeometry args={[0.18, 0.032, 8, 20]} />
        <meshStandardMaterial color="#b8794a" metalness={0.9} roughness={0.4} />
      </mesh>

      {[
        [-7.2, 13.6], [-6.4, 14.4], [-11.2, 4.2], [3.2, 8.4], [10.6, 3.2],
        [-16.4, -1.6], [19.2, 11.4], [-3.4, -9.8], [23.6, -6.8], [5.4, -2.4],
        [-20.2, 1.2], [15.6, 16.2], [-8.6, -6.4], [11.8, 8.6],
      ].map(([x, z], i) => (
        <mesh
          key={`can${i}`}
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

      {/* ---------------------------------------------------------------- */}
      {/* Concrete kerb blocks + oil-slick puddles for ground interest     */}
      {/* ---------------------------------------------------------------- */}
      {[
        [-17.4, 0.12, -7.4, 0.2],
        [16.2, 0.12, 12.4, -0.3],
        [-24.2, 0.12, -18.4, 0.5],
        [24.8, 0.12, -9.8, 0.1],
        [-2.4, 0.12, 6.0, -0.4],
      ].map(([x, y, z, rot], i) => (
        <mesh
          key={`kerb${i}`}
          position={[x, y, z]}
          rotation={[0, rot, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.4, 0.24, 0.34]} />
          <meshStandardMaterial
            map={concrete.map}
            normalMap={concrete.normalMap}
            roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
            color="#8f8d86"
            roughness={0.95}
            metalness={0.03}
          />
        </mesh>
      ))}

      {[
        [-16.2, 5.4, 2.6, 1.9, 0.4],
        [-18.4, -12.8, 2.2, 1.6, -0.5],
        [7.6, 3.4, 2.0, 1.5, 0.2],
        [24.0, -11.6, 2.6, 1.9, 0.7],
        [-9.6, 15.6, 1.8, 1.4, 0.1],
      ].map(([x, z, w, h, rot], i) => (
        <mesh
          key={`puddle${i}`}
          position={[x, 0.012, z]}
          rotation={[-Math.PI / 2, 0, rot]}
        >
          <planeGeometry args={[w, h]} />
          {/* still water: near-mirror, reflects the PMREM sky; alpha from the puddle mask */}
          <meshStandardMaterial
            alphaMap={puddle}
            color="#2a2824"
            transparent
            opacity={0.92}
            roughness={0.05}
            metalness={0}
            envMapIntensity={1.7}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      ))}

      {/* ---------------------------------------------------------------- */}
      {/* Weeds tufts poking through the gravel (sparse, outside walkways) */}
      {/* ---------------------------------------------------------------- */}
      {[
        [-27.6, -5.4], [-26.2, 14.6], [28.2, 8.4], [26.4, 17.2],
        [-15.4, -18.6], [12.2, 17.6], [-10.4, -2.6], [19.4, -19.6],
      ].map(([x, z], i) => (
        <group key={`weed${i}`} position={[x, 0, z]}>
          {[0, 1, 2].map((b) => (
            <mesh
              key={b}
              position={[Math.cos(b * 2.1) * 0.12, 0.14, Math.sin(b * 2.1) * 0.12]}
              rotation={[0.1 * b, b, 0.16 * (b - 1)]}
            >
              <coneGeometry args={[0.05, 0.3, 4]} />
              <meshStandardMaterial color={b % 2 ? '#4a5236' : '#3d4a2e'} roughness={1} />
            </mesh>
          ))}
        </group>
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
  rusty: PBRSet;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.9, 18]} />
        <meshStandardMaterial
          map={rusty.map}
          normalMap={rusty.normalMap}
          roughnessMap={rusty.roughnessMap} metalnessMap={rusty.metalnessMap} aoMap={rusty.aoMap}
          color="#e0d6cc"
          metalness={0.6}
          roughness={0.78}
        />
      </mesh>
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

function Pallet({ wood }: { wood: PBRSet }) {
  return (
    <group>
      {[-0.42, 0, 0.42].map((z) => (
        <mesh key={`s${z}`} position={[0, 0.07, z]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.08, 0.09]} />
          <meshStandardMaterial
            map={wood.map}
            normalMap={wood.normalMap}
            roughnessMap={wood.roughnessMap} metalnessMap={wood.metalnessMap} aoMap={wood.aoMap}
            color="#9a8668"
            roughness={0.95}
          />
        </mesh>
      ))}
      {[-0.42, -0.21, 0, 0.21, 0.42].map((z) => (
        <mesh key={`b${z}`} position={[0, 0.16, z]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.03, 0.15]} />
          <meshStandardMaterial
            map={wood.map}
            normalMap={wood.normalMap}
            roughnessMap={wood.roughnessMap} metalnessMap={wood.metalnessMap} aoMap={wood.aoMap}
            color="#9a8668"
            roughness={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}

function TyreStack({ x, z, tire }: { x: number; z: number; tire: PBRSet }) {
  return (
    <group position={[x, 0, z]}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0.11 + i * 0.21, 0]} rotation={[0, i * 0.55, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.2, 24]} />
            <meshStandardMaterial
              map={tire.map}
              normalMap={tire.normalMap}
              roughnessMap={tire.roughnessMap} metalnessMap={tire.metalnessMap} aoMap={tire.aoMap}
              color="#d8d8d8"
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
    </group>
  );
}

function DrumBlock({
  x,
  z,
  painted,
  rusty,
}: {
  x: number;
  z: number;
  painted: PBRSet;
  rusty: PBRSet;
}) {
  // 2 x 2 base with a couple stacked on top - a scrapyard drum cube
  const slots: Array<[number, number, number, boolean]> = [
    [-0.32, 0.42, -0.32, false],
    [0.32, 0.42, -0.32, true],
    [-0.32, 0.42, 0.32, true],
    [0.32, 0.42, 0.32, false],
    [-0.02, 1.28, 0.0, true],
  ];
  return (
    <group position={[x, 0, z]}>
      {slots.map(([dx, y, dz, isRusty], i) => {
        const set = isRusty ? rusty : painted;
        return (
          <mesh key={i} position={[dx, y, dz]} castShadow receiveShadow rotation={[0, i * 0.6, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.88, 16]} />
            <meshStandardMaterial
              map={set.map}
              normalMap={set.normalMap}
              roughnessMap={set.roughnessMap} metalnessMap={set.metalnessMap} aoMap={set.aoMap}
              color={isRusty ? '#d8cec4' : i % 2 ? '#2f6f4f' : '#2b5d8a'}
              metalness={0.55}
              roughness={0.6}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function PipePile({
  origin,
  rusty,
}: {
  origin: [number, number];
  rusty: PBRSet;
}) {
  const [ox, oz] = origin;
  const pipes: Array<[number, number, number, number]> = [
    [0, 0.1, 0, 0.4],
    [0.25, 0.28, 0.2, 0.9],
    [-0.2, 0.46, 0.1, 0.15],
    [0.1, 0.08, -0.5, -0.5],
    [0.5, 0.1, -0.3, 0.7],
  ];
  return (
    <group position={[ox, 0, oz]}>
      {pipes.map(([dx, y, dz, rot], i) => (
        <mesh
          key={i}
          position={[dx, y, dz]}
          rotation={[0, rot, Math.PI / 2]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.085, 0.085, 1.9, 12]} />
          <meshStandardMaterial
            map={rusty.map}
            normalMap={rusty.normalMap}
            roughnessMap={rusty.roughnessMap} metalnessMap={rusty.metalnessMap} aoMap={rusty.aoMap}
            color="#e8e2dc"
            metalness={0.65}
            roughness={0.75}
          />
        </mesh>
      ))}
    </group>
  );
}

const CAR_PAINTS = ['#9b2c25', '#2f4f7a', '#d9d4c7', '#3f5a3a', '#6b6f73', '#a87b2c'];
const noRaycast = () => null;

function ScrapMound({
  x,
  z,
  rusty,
  painted,
  tire,
  seed,
}: {
  x: number;
  z: number;
  rusty: PBRSet;
  painted: PBRSet;
  tire: PBRSet;
  seed: number;
}) {
  const scrapDetail = useMemo(() => getScrapDetailSet(1, 1), []);
  const showExtras = useGfxTier() !== 'low'; // skip ~8 draw calls per heap on low-end phones
  // Decorative layering on top of the heap (no colliders, never raycast):
  // crushed body panels in faded car paint, tangled wire and a half-buried tyre.
  const extras = useMemo(() => {
    let s = seed * 7919 + 104729;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const panels = Array.from({ length: 4 }, (_, i) => {
      const ang = rnd() * Math.PI * 2;
      const rad = 0.25 + rnd() * 0.5;
      return {
        p: [Math.cos(ang) * rad, 0.35 + rnd() * 0.35 - rad * 0.3, Math.sin(ang) * rad] as [number, number, number],
        r: [(rnd() - 0.5) * 1.4, rnd() * Math.PI, (rnd() - 0.5) * 1.4] as [number, number, number],
        size: [0.5 + rnd() * 0.5, 0.025, 0.35 + rnd() * 0.35] as [number, number, number],
        color: CAR_PAINTS[(seed + i) % CAR_PAINTS.length],
      };
    });
    const wires = Array.from({ length: 3 }, (_, i) => {
      const pts: THREE.Vector3[] = [];
      let a = rnd() * Math.PI * 2;
      for (let k = 0; k < 7; k += 1) {
        a += (rnd() - 0.3) * 1.3;
        const rad = 0.2 + rnd() * 0.65;
        const px = Math.cos(a) * rad;
        const pz = Math.sin(a) * rad;
        // follow the dome surface (radius 0.95, base at y 0.16)
        const py = 0.16 + Math.sqrt(Math.max(0, 0.9 - px * px - pz * pz)) + 0.02 + rnd() * 0.08;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return {
        geo: new THREE.TubeGeometry(curve, 40, 0.008 + (i === 0 ? 0.004 : 0), 5, false),
        color: i === 0 ? '#b5651d' : i === 1 ? '#1d1f22' : '#8a1c1c',
        metal: i === 0 ? 0.9 : 0.0,
      };
    });
    const tyre = seed % 2 === 0;
    return { panels, wires, tyre };
  }, [seed]);

  useEffect(() => () => extras.wires.forEach((w) => w.geo.dispose()), [extras]);

  // Deterministic pseudo-random jitter so repeated renders are stable
  const chips = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const out: Array<{ p: [number, number, number]; r: [number, number, number]; c: number }> = [];
    for (let i = 0; i < 9; i += 1) {
      const ang = rnd() * Math.PI * 2;
      const rad = rnd() * 0.7;
      out.push({
        p: [Math.cos(ang) * rad, 0.1 + rnd() * 0.5, Math.sin(ang) * rad],
        r: [rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI],
        c: 0.16 + rnd() * 0.22,
      });
    }
    return out;
  }, [seed]);

  return (
    <group position={[x, 0, z]}>
      {/* Base heap */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          map={rusty.map}
          normalMap={rusty.normalMap}
          roughnessMap={rusty.roughnessMap} metalnessMap={rusty.metalnessMap} aoMap={rusty.aoMap}
          color="#cfc6bc"
          metalness={0.7}
          roughness={0.85}
        />
      </mesh>
      {/* Layered crushed body panels, wiring and a half-buried tyre (decorative) */}
      {showExtras && extras.panels.map((pn, i) => (
        <mesh key={`pn${i}`} position={pn.p} rotation={pn.r} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={pn.size} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap}
            metalnessMap={painted.metalnessMap}
            aoMap={painted.aoMap}
            color={pn.color}
            metalness={1}
            roughness={1}
          />
        </mesh>
      ))}
      {showExtras && extras.wires.map((w, i) => (
        <mesh key={`w${i}`} geometry={w.geo} raycast={noRaycast}>
          <meshStandardMaterial color={w.color} metalness={w.metal} roughness={w.metal ? 0.35 : 0.6} />
        </mesh>
      ))}
      {showExtras && extras.tyre && (
        <mesh position={[0.55, 0.22, -0.3]} rotation={[1.1, 0.4, 0.2]} castShadow raycast={noRaycast}>
          <torusGeometry args={[0.3, 0.11, 8, 18]} />
          <meshStandardMaterial
            map={tire.map}
            normalMap={tire.normalMap}
            roughnessMap={tire.roughnessMap}
            color="#d8d8d8"
            roughness={1}
            metalness={0}
          />
        </mesh>
      )}
      {/* Irregular twisted metal chunks */}
      {chips.map((ch, i) => {
        const set = i % 3 === 0 ? scrapDetail : rusty;
        return (
        <mesh key={i} position={ch.p} rotation={ch.r} castShadow>
          <boxGeometry args={[ch.c * 2.2, ch.c, ch.c * 1.7]} />
          <meshStandardMaterial
            map={set.map}
            normalMap={set.normalMap}
            roughnessMap={set.roughnessMap} metalnessMap={set.metalnessMap} aoMap={set.aoMap}
            color={i % 2 ? '#ddd2c4' : '#bdb4aa'}
            metalness={0.72}
            roughness={0.8}
          />
        </mesh>
        );
      })}
    </group>
  );
}
