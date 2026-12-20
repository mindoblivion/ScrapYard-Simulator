import { useMemo, type ReactElement } from 'react';
import { useGameStore } from '../sim/store';
import { expansionTotals } from '../sim/yardExpansion';
import { getZoneMarkingsTexture } from './textures';
import { noRaycast } from './interactPick';

/**
 * Yard expansions (sim/yardExpansion.ts): one physical improvement per Yard
 * Rank above Backlot, unlocked by lifetime shift stars. Visual only — the
 * mechanical effect lives in the store (scale/contract bonus, conveyor speed).
 *
 * Every prop is plain procedural geometry with `raycast={() => null}`, so it
 * adds draw calls only when it is actually earned and never blocks the player's
 * picking.
 */

const CONCRETE = '#9E9B92';
const STEEL = '#6E7681';
const DARK_STEEL = '#3F4650';
const ROOF = '#8C8579';
const HAZARD = '#F59E0B';

function PavedApron() {
  return (
    <mesh
      position={[-7.6, 0.012, 14.2]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      raycast={noRaycast}
    >
      <planeGeometry args={[11.5, 6.2]} />
      <meshStandardMaterial color={CONCRETE} roughness={0.92} metalness={0.02} />
    </mesh>
  );
}

function BinRack() {
  const boxes = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: 8.3 + (i % 3) * 0.75,
        y: 0.55 + Math.floor(i / 3) * 0.9,
        z: 5.4 + (i % 2) * 0.35,
      })),
    []
  );
  return (
    <group position={[0, 0, 0]}>
      {[-1.1, 0, 1.1].map((dz) => (
        <mesh key={`post-${dz}`} position={[8.9, 1.1, 5.4 + dz]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.09, 2.2, 0.09]} />
          <meshStandardMaterial color={DARK_STEEL} roughness={0.7} metalness={0.6} />
        </mesh>
      ))}
      {[0.85, 1.75].map((y) => (
        <mesh key={`shelf-${y}`} position={[8.9, y, 5.4]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.9, 0.06, 2.3]} />
          <meshStandardMaterial color={STEEL} roughness={0.75} metalness={0.5} />
        </mesh>
      ))}
      {boxes.map((b, i) => (
        <mesh key={`box-${i}`} position={[b.x, b.y, b.z]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.55, 0.4, 0.5]} />
          <meshStandardMaterial color={i % 2 ? '#8A6A4F' : '#5C6670'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function GateCanopy() {
  return (
    <group position={[-5, 0, 17.2]}>
      {[-1.4, 1.4].map((dx) =>
        [-0.9, 0.9].map((dz) => (
          <mesh key={`${dx}-${dz}`} position={[dx, 1.3, dz]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.1, 2.6, 0.1]} />
            <meshStandardMaterial color={DARK_STEEL} roughness={0.7} metalness={0.6} />
          </mesh>
        ))
      )}
      <mesh position={[0, 2.66, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[3.4, 0.1, 2.3]} />
        <meshStandardMaterial color={ROOF} roughness={0.85} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.58, 0]} raycast={noRaycast}>
        <boxGeometry args={[3.2, 0.06, 2.1]} />
        <meshStandardMaterial color={HAZARD} roughness={0.6} metalness={0.3} />
      </mesh>
    </group>
  );
}

function RailSpur() {
  const sleepers = useMemo(
    () => Array.from({ length: 12 }, (_, i) => 7.5 + i * 1.2),
    []
  );
  return (
    <group position={[0, 0, -20.1]}>
      {[-0.36, 0.36].map((dz) => (
        <mesh key={`rail-${dz}`} position={[14, 0.12, dz]} castShadow raycast={noRaycast}>
          <boxGeometry args={[14.4, 0.08, 0.09]} />
          <meshStandardMaterial color="#8B8F94" roughness={0.45} metalness={0.85} />
        </mesh>
      ))}
      {sleepers.map((x) => (
        <mesh key={`sleeper-${x}`} position={[x, 0.05, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.24, 0.1, 1.5]} />
          <meshStandardMaterial color="#5B4632" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function ScaleBooth() {
  return (
    <group position={[-4.3, 0, 13.3]}>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.7, 2.3, 1.7]} />
        <meshStandardMaterial color="#B9B4AC" roughness={0.8} metalness={0.15} />
      </mesh>
      <mesh position={[0, 1.45, 0.87]} raycast={noRaycast}>
        <boxGeometry args={[1.1, 0.7, 0.04]} />
        <meshStandardMaterial color="#2C3742" roughness={0.2} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.42, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[1.95, 0.14, 1.95]} />
        <meshStandardMaterial color={ROOF} roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.32, 0.95]} raycast={noRaycast}>
        <boxGeometry args={[1.5, 0.22, 0.05]} />
        <meshStandardMaterial color={HAZARD} roughness={0.6} metalness={0.3} />
      </mesh>
    </group>
  );
}

function EmpireSign() {
  const texture = useMemo(() => getZoneMarkingsTexture('SCRAP EMPIRE', HAZARD), []);
  return (
    <group position={[18.5, 0, 18.4]} rotation={[0, Math.PI, 0]}>
      {[-1.8, 1.8].map((dx) => (
        <mesh key={`post-${dx}`} position={[dx, 1.5, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.14, 3.0, 0.14]} />
          <meshStandardMaterial color={DARK_STEEL} roughness={0.7} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 2.6, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[4.4, 1.9, 0.12]} />
        <meshStandardMaterial color="#1E2933" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.6, 0.07]} raycast={noRaycast}>
        <planeGeometry args={[4.2, 1.7]} />
        <meshBasicMaterial map={texture} transparent opacity={0.95} />
      </mesh>
    </group>
  );
}

const PROPS: Record<string, () => ReactElement> = {
  paved_apron: PavedApron,
  bin_rack: BinRack,
  gate_canopy: GateCanopy,
  rail_spur: RailSpur,
  weighbridge: ScaleBooth,
  empire_sign: EmpireSign,
};

export function YardExpansionProps() {
  const totalStars = useGameStore((s) => s.yardRank.totalStars);
  const unlocked = useMemo(() => expansionTotals(totalStars).props, [totalStars]);
  if (unlocked.length === 0) return null;
  return (
    <group name="yard_expansions">
      {unlocked.map((id) => {
        const Prop = PROPS[id];
        return Prop ? <Prop key={id} /> : null;
      })}
    </group>
  );
}
