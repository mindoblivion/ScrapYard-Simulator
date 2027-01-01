import { useRef, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { upgradeVisualTier } from '../sim/upgradeVisuals';
import {
  AUTO_SORT_CONVEYOR_POS,
  BALER_POS,
  DISMANTLING_BAY_POS,
  FOUNDRY_POS,
  MATERIAL_HANDLER_POS,
  SCALE_CENTER,
  WIRE_STRIPPER_POS,
} from '../sim/yardLayout';
import { isAmazonStore } from '../sim/platformBridge';
import { noRaycast } from './interactPick';

/**
 * Visible equipment upgrades (Walter, Dec 26): original procedural
 * attachments bolted onto the shipped procedural stations, one group per
 * paid upgrade level, rusty → painted → industrial. Blender GLBs now carry the stations (MachineModels); these kits
 * remain the bolt-on dressing around them.
 * Decorative only (raycast off, no fake verbs); mounted outside the
 * static batch so buying a level shows it immediately. Shear/shredder/
 * magnet/conveyor dressing belongs to its station (see
 * sim/upgradeVisuals.ts + EQUIPMENT-RESEARCH.md). Facing/scale on a
 * real phone is Walter's device verdict.
 */

const RUST = '#8A5A3B';
const RUST_DARK = '#6B4630';
const PAINT = '#2563EB';
const PAINT2 = '#0F766E';
const INDUSTRIAL = '#F59E0B';
const STEEL = '#6E7681';
const DARK = '#2F3742';
const HOSE = '#1F2937';
const GUARD = '#EAB308';
const LOTO_RED = '#DC2626';

function Box({
  p,
  s,
  c,
  r,
  e,
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: [number, number, number];
  e?: string;
}) {
  return (
    <mesh position={p} rotation={r} castShadow raycast={noRaycast}>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={0.72}
        metalness={0.45}
        emissive={e ?? '#000000'}
        emissiveIntensity={e ? 0.85 : 0}
      />
    </mesh>
  );
}

function Cyl({
  p,
  r: radius,
  h,
  c,
  rot,
}: {
  p: [number, number, number];
  r: number;
  h: number;
  c: string;
  rot?: [number, number, number];
}) {
  return (
    <mesh position={p} rotation={rot} castShadow raycast={noRaycast}>
      <cylinderGeometry args={[radius, radius, h, 14]} />
      <meshStandardMaterial color={c} roughness={0.6} metalness={0.6} />
    </mesh>
  );
}

/** Amber beacon; pulses only at industrial tier (one shared clock). */
function Beacon({ p }: { p: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const m = ref.current?.material as THREE.MeshStandardMaterial | undefined;
    if (m) m.emissiveIntensity = 0.55 + 0.45 * Math.sin(state.clock.elapsedTime * 4);
  });
  return (
    <mesh ref={ref} position={p} raycast={noRaycast}>
      <cylinderGeometry args={[0.09, 0.11, 0.16, 12]} />
      <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.8} />
    </mesh>
  );
}

/** Red lockout/tagout tag box: guards + LOTO are the real safety story. */
function LotoTag({ p }: { p: [number, number, number] }) {
  return (
    <group position={p}>
      <Box p={[0, 0, 0]} s={[0.22, 0.3, 0.06]} c={LOTO_RED} />
      <Box p={[0, 0.05, 0.04]} s={[0.14, 0.08, 0.02]} c="#F8FAFC" />
    </group>
  );
}

function StripperKit({ tier }: { tier: number }) {
  const [x, , z] = WIRE_STRIPPER_POS;
  return (
    <group position={[x + 1.7, 0, z]}>
      {tier >= 1 && (
        <>
          {/* Spare motor + belt guard */}
          <Cyl p={[0, 0.42, 0]} r={0.3} h={0.72} c={RUST} rot={[Math.PI / 2, 0, 0]} />
          <Box p={[0, 0.78, 0]} s={[0.72, 0.08, 0.9]} c={RUST_DARK} />
          <Box p={[0, 0.16, 0]} s={[0.8, 0.32, 0.9]} c={DARK} />
        </>
      )}
      {tier >= 2 && (
        <>
          {/* Dual-roller drive + feed chute */}
          <Cyl p={[-0.28, 1.02, 0.28]} r={0.14} h={0.62} c={STEEL} rot={[0, 0, Math.PI / 2]} />
          <Cyl p={[-0.28, 1.02, -0.28]} r={0.14} h={0.62} c={STEEL} rot={[0, 0, Math.PI / 2]} />
          <Box p={[0.45, 1.0, 0]} s={[0.7, 0.08, 0.8]} c={PAINT} r={[0, 0, -0.42]} />
          <Box p={[0, 0.9, 0.48]} s={[0.84, 0.5, 0.06]} c={PAINT} />
        </>
      )}
      {tier >= 3 && (
        <>
          {/* Hopper, cable spool, beacon */}
          <Box p={[0.1, 1.62, 0]} s={[0.95, 0.55, 0.95]} c={INDUSTRIAL} />
          <Box p={[0.1, 1.36, 0]} s={[0.55, 0.14, 0.55]} c={DARK} />
          <Cyl p={[0.95, 0.5, 0.7]} r={0.5} h={0.42} c={RUST_DARK} rot={[Math.PI / 2, 0, 0]} />
          <Cyl p={[0.95, 0.5, 0.7]} r={0.3} h={0.46} c="#B45309" rot={[Math.PI / 2, 0, 0]} />
          <Beacon p={[-0.42, 1.35, -0.42]} />
        </>
      )}
    </group>
  );
}

function BalerKit({ tier }: { tier: number }) {
  const [x, , z] = BALER_POS;
  return (
    <group position={[x + 1.8, 0, z + 0.4]}>
      {tier >= 1 && (
        <>
          {/* Hydraulic power pack: tank, motor, hoses to the baler */}
          <Box p={[0, 0.45, 0]} s={[0.95, 0.9, 0.8]} c={RUST} />
          <Cyl p={[0, 1.12, 0]} r={0.24} h={0.62} c={RUST_DARK} rot={[0, 0, Math.PI / 2]} />
          <Cyl p={[-0.75, 0.72, 0.18]} r={0.055} h={1.15} c={HOSE} rot={[0, 0, Math.PI / 2]} />
          <Cyl p={[-0.75, 0.55, -0.18]} r={0.055} h={1.15} c={HOSE} rot={[0, 0, Math.PI / 2]} />
        </>
      )}
      {tier >= 2 && (
        <>
          {/* High-flow manifold block + pressure gauge */}
          <Box p={[0, 1.02, 0.48]} s={[0.8, 0.34, 0.22]} c={PAINT2} />
          <Cyl p={[0.28, 1.32, 0.52]} r={0.13} h={0.06} c="#F8FAFC" rot={[Math.PI / 2, 0, 0]} />
          <Cyl p={[0.28, 1.32, 0.56]} r={0.045} h={0.03} c={DARK} rot={[Math.PI / 2, 0, 0]} />
          {[-0.3, -0.1, 0.1, 0.3].map((dx) => (
            <Cyl key={dx} p={[dx, 0.78, 0.5]} r={0.045} h={0.3} c={STEEL} />
          ))}
        </>
      )}
      {tier >= 3 && (
        <>
          {/* Cooler fan, ram plate accent, beacon, LOTO tag */}
          <Box p={[0.72, 0.95, 0]} s={[0.16, 1.1, 1.0]} c={INDUSTRIAL} />
          <Cyl p={[0.82, 1.05, 0]} r={0.36} h={0.08} c={DARK} rot={[0, 0, Math.PI / 2]} />
          <Box p={[-1.25, 1.25, 0]} s={[0.14, 1.15, 1.25]} c={INDUSTRIAL} />
          <Beacon p={[0, 1.62, -0.35]} />
          <LotoTag p={[0.5, 0.72, 0.46]} />
        </>
      )}
    </group>
  );
}

function DismantleKit({ tier }: { tier: number }) {
  const [x, , z] = DISMANTLING_BAY_POS;
  return (
    <group position={[x - 2.6, 0, z + 2.2]}>
      {tier >= 1 && (
        <>
          {/* Tool chest + impact rack */}
          <Box p={[0, 0.55, 0]} s={[1.05, 1.1, 0.55]} c={RUST} />
          {[0.28, 0.55, 0.82].map((y) => (
            <Box key={y} p={[0, y, 0.29]} s={[0.9, 0.05, 0.03]} c={STEEL} />
          ))}
          <Box p={[0.85, 0.75, 0]} s={[0.12, 1.5, 0.5]} c={DARK} />
          {[0.45, 0.85, 1.25].map((y) => (
            <Box key={y} p={[0.85, y, 0.3]} s={[0.2, 0.14, 0.22]} c={GUARD} />
          ))}
        </>
      )}
      {tier >= 2 && (
        <>
          {/* Mobile scrap shear: pedestal, swing arm, guarded jaw.
              Real shears cut oversize steel to mill size limits. */}
          <group position={[2.1, 0, 0.4]} rotation={[0, -0.5, 0]}>
            <Cyl p={[0, 0.55, 0]} r={0.34} h={1.1} c={PAINT} />
            <Box p={[0.75, 1.28, 0]} s={[1.7, 0.3, 0.42]} c={PAINT} r={[0, 0, 0.16]} />
            <Box p={[1.62, 1.02, 0]} s={[0.72, 0.62, 0.5]} c={DARK} />
            <Box p={[1.95, 0.82, 0]} s={[0.5, 0.14, 0.4]} c={STEEL} r={[0, 0, -0.35]} />
            <Box p={[1.62, 1.42, 0]} s={[0.78, 0.1, 0.56]} c={GUARD} />
            <LotoTag p={[0, 0.95, 0.36]} />
          </group>
        </>
      )}
      {tier >= 3 && (
        <>
          {/* Shredder hopper with guarded feed chute (fist-size output
              + magnet separation is the real process; dressing only). */}
          <group position={[4.4, 0, 0.2]}>
            <Box p={[0, 0.95, 0]} s={[1.7, 1.9, 1.5]} c={INDUSTRIAL} />
            <Box p={[0, 2.12, 0]} s={[2.0, 0.5, 1.8]} c={DARK} />
            <Box p={[0, 2.42, 0]} s={[1.5, 0.12, 1.3]} c={GUARD} />
            <Cyl p={[0, 0.55, 0.85]} r={0.42} h={0.18} c={STEEL} rot={[Math.PI / 2, 0, 0]} />
            <Box p={[0, 0.28, 1.15]} s={[1.3, 0.1, 0.7]} c={DARK} r={[0.35, 0, 0]} />
            <Beacon p={[-0.95, 2.2, -0.7]} />
            <LotoTag p={[0.88, 1.15, 0.4]} />
          </group>
        </>
      )}
    </group>
  );
}

function FoundryKit({ tier }: { tier: number }) {
  const [x, , z] = FOUNDRY_POS;
  return (
    <group position={[x + 1.9, 0, z]}>
      {tier >= 1 && (
        <>
          {/* Spare coil ring + cable drum */}
          <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow raycast={noRaycast}>
            <torusGeometry args={[0.52, 0.11, 10, 24]} />
            <meshStandardMaterial color={RUST} roughness={0.65} metalness={0.6} />
          </mesh>
          <Cyl p={[0.95, 0.45, 0.55]} r={0.45} h={0.5} c={RUST_DARK} rot={[Math.PI / 2, 0, 0]} />
        </>
      )}
      {tier >= 2 && (
        <>
          {/* Induction coil stack (coil around crucible is the real
              process) + control cabinet */}
          {[0.35, 0.72, 1.09].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow raycast={noRaycast}>
              <torusGeometry args={[0.55, 0.09, 10, 24]} />
              <meshStandardMaterial color="#B45309" roughness={0.45} metalness={0.8} />
            </mesh>
          ))}
          <Box p={[1.05, 0.85, -0.5]} s={[0.65, 1.7, 0.45]} c={PAINT} />
          <Box p={[1.05, 1.25, -0.26]} s={[0.45, 0.5, 0.04]} c="#0B1220" e="#164E63" />
        </>
      )}
      {tier >= 3 && (
        <>
          {/* Chimney, bus bars, beacon */}
          <Cyl p={[-0.85, 1.9, -0.6]} r={0.24} h={3.8} c={STEEL} />
          <Cyl p={[-0.85, 3.86, -0.6]} r={0.32} h={0.16} c={DARK} />
          <Box p={[0.55, 1.45, 0]} s={[1.15, 0.09, 0.16]} c="#D97706" />
          <Box p={[0.55, 1.45, 0.3]} s={[1.15, 0.09, 0.16]} c="#D97706" />
          <Beacon p={[1.05, 1.85, -0.5]} />
        </>
      )}
    </group>
  );
}

function ScaleKit({ tier }: { tier: number }) {
  const [x, , z] = SCALE_CENTER;
  const [hx, , hz] = MATERIAL_HANDLER_POS;
  const [cx, , cz] = AUTO_SORT_CONVEYOR_POS;
  const amazonStore = isAmazonStore();
  return (
    <>
      <group position={[x + 2.6, 0, z + 1.4]}>
        {tier >= 1 && (
          <>
            {/* Scale-house sign board + price post */}
            <Cyl p={[0, 1.0, 0]} r={0.06} h={2.0} c={STEEL} />
            <Box p={[0, 2.05, 0]} s={[1.5, 0.62, 0.08]} c={RUST} />
            <Box p={[0, 2.05, 0.06]} s={[1.34, 0.46, 0.03]} c="#F8FAFC" />
          </>
        )}
        {!amazonStore && tier >= 2 && (
          <>
            {/* Lit canopy over the scale stand */}
            <Box p={[-0.9, 2.55, -0.7]} s={[2.6, 0.1, 1.9]} c={PAINT2} />
            {[-2.05, 0.25].map((dx) => (
              <Cyl key={dx} p={[dx, 1.25, -1.45]} r={0.06} h={2.5} c={DARK} />
            ))}
            <Box p={[-0.9, 2.46, -0.7]} s={[2.2, 0.05, 0.3]} c="#FEF3C7" e="#F59E0B" />
          </>
        )}
        {tier >= 3 && (
          <>
            {/* Digital net-weight display post (gross - tare = net) */}
            <Cyl p={[0.85, 1.15, 0.3]} r={0.07} h={2.3} c={DARK} />
            <Box p={[0.85, 2.45, 0.3]} s={[1.05, 0.58, 0.1]} c={DARK} />
            <Box p={[0.85, 2.45, 0.37]} s={[0.9, 0.42, 0.03]} c="#052E16" e="#22C55E" />
          </>
        )}
      </group>
      {tier >= 2 && (
        /* Magnet-crane paint band + magnet disc dressing on the handler.
           Real magnet cranes lift ferrous scrap only. */
        <group position={[hx, 0, hz]}>
          <Cyl p={[0, 3.1, 0]} r={0.85} h={0.28} c={INDUSTRIAL} />
          <Cyl p={[0, 2.72, 0]} r={0.05} h={0.55} c={DARK} />
          <Cyl p={[0, 2.38, 0]} r={0.62} h={0.2} c={DARK} />
          <Cyl p={[0, 2.26, 0]} r={0.5} h={0.06} c={STEEL} />
        </group>
      )}
      {tier >= 3 && (
        /* Conveyor guard side rails (guarding is the real safety story). */
        <group position={[cx, 0, cz]}>
          {[-0.55, 0.55].map((dx) => (
            <Box key={dx} p={[dx, 1.02, 0]} s={[0.07, 0.5, 2.7]} c={GUARD} />
          ))}
          {[-1.2, 0, 1.2].map((dz) => (
            <Box key={dz} p={[0, 1.3, dz]} s={[1.2, 0.07, 0.07]} c={GUARD} />
          ))}
        </group>
      )}
    </>
  );
}

function ForkliftKit({ tier }: { tier: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const f = useGameStore.getState().forklift;
    if (ref.current) {
      ref.current.position.set(f.position[0], f.position[1], f.position[2]);
      ref.current.rotation.y = f.rotationY;
    }
  });
  if (tier === 0) return null;
  return (
    <group ref={ref} name="forklift_upgrade_kit">
      {tier >= 1 && (
        <>
          {/* Counterweight stripe + taller exhaust stack */}
          <Box p={[0, 0.62, 1.31]} s={[1.05, 0.2, 0.05]} c={INDUSTRIAL} />
          <Cyl p={[0.48, 1.55, 0.85]} r={0.05} h={1.5} c={DARK} />
          <Cyl p={[0.48, 2.34, 0.85]} r={0.075} h={0.09} c={STEEL} />
        </>
      )}
      {tier >= 2 && (
        <>
          {/* Work lights on the overhead guard + air filter canister */}
          {[-0.42, 0.42].map((dx) => (
            <Box key={dx} p={[dx, 1.98, -0.55]} s={[0.22, 0.16, 0.1]} c="#FEF3C7" e="#F59E0B" />
          ))}
          <Cyl p={[0.66, 0.95, 0.35]} r={0.17} h={0.55} c={PAINT} />
        </>
      )}
      {tier >= 3 && (
        <>
          {/* Beacon, side-shift plate at the mast, fresh paint band */}
          <Beacon p={[0, 2.22, 0.55]} />
          <Box p={[0, 0.62, -1.18]} s={[1.15, 0.55, 0.09]} c={STEEL} />
          <Box p={[0, 0.95, 0.42]} s={[1.08, 0.14, 0.98]} c={INDUSTRIAL} />
        </>
      )}
    </group>
  );
}

export function UpgradeVisuals() {
  const upgrades = useGameStore((s) => s.upgrades);
  const kits: ReactElement[] = [
    <StripperKit key="stripper" tier={upgradeVisualTier(upgrades.stripper_motor)} />,
    <BalerKit key="baler" tier={upgradeVisualTier(upgrades.baler_hydraulics)} />,
    <DismantleKit key="dismantle" tier={upgradeVisualTier(upgrades.dismantle_impact)} />,
    <ForkliftKit key="forklift" tier={upgradeVisualTier(upgrades.forklift_turbo)} />,
    <FoundryKit key="foundry" tier={upgradeVisualTier(upgrades.foundry_coils)} />,
    <ScaleKit key="scale" tier={upgradeVisualTier(upgrades.yard_marketing)} />,
  ];
  return <group name="upgrade_visuals">{kits}</group>;
}
