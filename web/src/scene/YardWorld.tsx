import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  useGameStore,
} from '../sim/store';
import { computeShiftChecklist } from '../sim/simulatorSystems';
import { MATERIAL_REGISTRY } from '../sim/materials';
import {
  drawScaleDisplay,
  getCorrugatedTexture,
  getGravelTexture,
  getHazardStripeTexture,
  getZoneMarkingsTexture,
} from './textures';
import { CustomerNpc } from './CustomerNpc';
import { WireStripperStation } from './WireStripperStation';
import { HydraulicBalerStation } from './HydraulicBalerStation';
import { VehicleDismantlingStation } from './VehicleDismantlingStation';
import { VehicleCrusherStation } from './VehicleCrusherStation';
import { IndustrialForklift } from './IndustrialForklift';
import { FoundryStation } from './FoundryStation';

function YardFloorSigns() {
  const signs = useMemo(
    () => [
      { label: 'SCALE #01', color: '#22C55E', pos: [0, 0.032, -0.75] as [number, number, number], rotY: 0, w: 2.3, d: 0.72 },
      { label: 'RECEIVING', color: '#F59E0B', pos: [-2.9, 0.025, 5.85] as [number, number, number], rotY: 0, w: 2.2, d: 0.7 },
      { label: 'DISMANTLE BAY', color: '#38BDF8', pos: [1.6, 0.025, -4.7] as [number, number, number], rotY: 0, w: 2.6, d: 0.75 },
      { label: 'CRUSHER SC-120', color: '#EF4444', pos: [7.25, 0.025, 6.0] as [number, number, number], rotY: 0, w: 2.5, d: 0.72 },
      { label: 'FOUNDRY F-900', color: '#F97316', pos: [9.2, 0.025, -3.55] as [number, number, number], rotY: 0, w: 2.4, d: 0.72 },
      { label: 'SORTING BINS', color: '#FACC15', pos: [4.25, 0.025, 0] as [number, number, number], rotY: -Math.PI / 2, w: 2.5, d: 0.7 },
    ],
    []
  );

  const textures = useMemo(
    () => signs.map((s) => getZoneMarkingsTexture(s.label, s.color)),
    [signs]
  );

  return (
    <group name="yard_floor_signs">
      {signs.map((s, idx) => (
        <mesh
          key={s.label}
          position={s.pos}
          rotation={[-Math.PI / 2, 0, s.rotY]}
          receiveShadow
        >
          <planeGeometry args={[s.w, s.d]} />
          <meshBasicMaterial map={textures[idx]} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
}

function InstancedYardAtmosphereProps() {
  const tireRef = useRef<THREE.InstancedMesh>(null);
  const drumRef = useRef<THREE.InstancedMesh>(null);

  const tirePositions = useMemo<Array<[number, number, number, number]>>(
    () => [
      [-9.1, 0.16, -2.5, 0.2],
      [-9.05, 0.42, -2.48, 0.7],
      [-9.15, 0.16, -1.7, 0.4],
      [-9.1, 0.16, 2.4, 0.1],
      [-9.05, 0.42, 2.42, 0.9],
      [-3.5, 0.16, -9.1, 0.3],
      [-2.8, 0.16, -9.15, 0.6],
      [-2.82, 0.42, -9.12, 1.1],
      [13.9, 0.16, 5.2, 0.2],
      [13.95, 0.42, 5.22, 0.8],
    ],
    []
  );

  const drumPositions = useMemo<Array<[number, number, number]>>(
    () => [
      [-9.0, 0.42, 8.8],
      [-8.3, 0.42, 9.0],
      [14.1, 0.42, -8.8],
      [13.3, 0.42, -9.0],
      [14.0, 0.42, 8.6],
      [13.2, 0.42, 9.0],
    ],
    []
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (tireRef.current) {
      tirePositions.forEach(([x, y, z, rot], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(Math.PI / 2, 0, rot);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tireRef.current!.setMatrixAt(i, dummy.matrix);
      });
      tireRef.current.instanceMatrix.needsUpdate = true;
    }
    if (drumRef.current) {
      drumPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        drumRef.current!.setMatrixAt(i, dummy.matrix);
      });
      drumRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [tirePositions, drumPositions]);

  return (
    <group name="yard_instanced_props">
      <instancedMesh ref={tireRef} args={[undefined, undefined, tirePositions.length]} receiveShadow>
        <torusGeometry args={[0.32, 0.13, 8, 14]} />
        <meshStandardMaterial color="#1F2429" roughness={0.92} metalness={0.08} />
      </instancedMesh>
      <instancedMesh ref={drumRef} args={[undefined, undefined, drumPositions.length]} receiveShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.84, 12]} />
        <meshStandardMaterial color="#2563EB" roughness={0.58} metalness={0.45} />
      </instancedMesh>
    </group>
  );
}

function ObjectiveBeacon() {
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const items = useGameStore((s) => s.items);
  const purchaseHistoryCount = useGameStore((s) => s.purchaseHistory.length);
  const wireStripperStrippedKg = useGameStore((s) => s.wireStripper.totalProcessedKg);
  const hydraulicBalerTotalBales = useGameStore((s) => s.hydraulicBaler.totalBalesProduced);
  const vehicleHistoryCount = useGameStore((s) => s.vehicleHistory.length);
  const foundryIngotsProduced = useGameStore((s) => s.foundry.totalBatchesCompleted);

  const ringRef = useRef<THREE.Mesh>(null);

  const nextStep = useMemo(() => {
    if (shiftGuideDismissed) return null;
    const steps = computeShiftChecklist({
      totalSalesCount,
      items,
      purchaseHistoryCount,
      wireStripperStrippedKg,
      hydraulicBalerTotalBales,
      vehicleHistoryCount,
      foundryIngotsProduced,
    });
    return steps.find((st) => !st.done) ?? null;
  }, [
    shiftGuideDismissed,
    totalSalesCount,
    items,
    purchaseHistoryCount,
    wireStripperStrippedKg,
    hydraulicBalerTotalBales,
    vehicleHistoryCount,
    foundryIngotsProduced,
  ]);

  useFrame(({ clock }) => {
    if (!ringRef.current || !nextStep) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 4) * 0.16;
    ringRef.current.scale.set(s, s, 1);
    ringRef.current.position.y = 0.06 + Math.sin(t * 3) * 0.03;
  });

  if (!nextStep) return null;

  return (
    <mesh
      ref={ringRef}
      position={[nextStep.waypoint[0], 0.06, nextStep.waypoint[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[0.72, 0.92, 28]} />
      <meshBasicMaterial color="#F59E0B" transparent opacity={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function YardWorld() {
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);

  const gravelTex = useMemo(() => getGravelTexture(), []);
  const corrugatedTex = useMemo(() => getCorrugatedTexture(), []);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);

  const scaleDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 200;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  const scaleSummary = useMemo(
    () => calculateScaleSummary(items, marketMultipliers),
    [items, marketMultipliers]
  );

  useEffect(() => {
    drawScaleDisplay(
      scaleDisplay.canvas,
      scaleSummary.totalWeightKg,
      scaleSummary.estimatedValue,
      scaleSummary.count,
      scaleSummary.customerCheckCount
    );
    scaleDisplay.texture.needsUpdate = true;
  }, [scaleDisplay, scaleSummary]);

  useEffect(() => {
    return () => {
      scaleDisplay.texture.dispose();
    };
  }, [scaleDisplay]);

  const sellHovered = hoveredTarget?.kind === 'scale_sell';
  const clearHovered = hoveredTarget?.kind === 'scale_clear';
  const bellHovered = hoveredTarget?.kind === 'gate_bell';

  return (
    <group name="yard_world">
      {/* Gravel Yard Ground (widened east for Foundry corridor) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2.5, 0, 0]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <planeGeometry args={[36, 28]} />
        <meshStandardMaterial map={gravelTex} roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Outer Grass / Dirt Verge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial color="#3c4234" roughness={0.98} />
      </mesh>

      {/* Concrete Apron under Scale */}
      <mesh
        position={[0, 0.015, -2.5]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <boxGeometry args={[5.5, 0.03, 4.4]} />
        <meshStandardMaterial color="#7C7A74" roughness={0.88} />
      </mesh>

      {/* Digital Platform Scale Deck */}
      <group position={[SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2]]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.5, 0.24, 2.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.245, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.25, 0.03, 1.85]} />
          <meshStandardMaterial color="#363B40" metalness={0.7} roughness={0.45} />
        </mesh>
      </group>

      {/* Scale Control Stand & Physical Buttons */}
      <group position={[1.65, 0, -2.2]} rotation={[0, -0.35, 0]}>
        {/* Pedestal Post */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.16, 1.3, 0.16]} />
          <meshStandardMaterial color="#2C3238" metalness={0.6} roughness={0.5} />
        </mesh>
        {/* Angled Control Housing */}
        <group position={[0, 1.28, 0.06]} rotation={[-0.35, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 0.52, 0.22]} />
            <meshStandardMaterial color="#23282E" metalness={0.5} roughness={0.45} />
          </mesh>
          {/* Live 3D LCD Screen */}
          <mesh position={[0, 0.07, 0.115]}>
            <planeGeometry args={[0.78, 0.28]} />
            <meshBasicMaterial map={scaleDisplay.texture} />
          </mesh>
          {/* Physical Green WEIGH & SELL Button */}
          <mesh
            position={[-0.2, -0.15, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'scale_sell' } }}
          >
            <cylinderGeometry args={[0.075, 0.08, 0.06, 16]} />
            <meshStandardMaterial
              color="#22C55E"
              emissive={sellHovered ? '#4ADE80' : '#14532D'}
              emissiveIntensity={sellHovered ? 0.9 : 0.35}
              roughness={0.3}
            />
          </mesh>
          {/* Physical Red CLEAR Button */}
          <mesh
            position={[0.2, -0.15, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'scale_clear' } }}
          >
            <cylinderGeometry args={[0.06, 0.065, 0.06, 16]} />
            <meshStandardMaterial
              color="#EF4444"
              emissive={clearHovered ? '#F87171' : '#7F1D1D'}
              emissiveIntensity={clearHovered ? 0.9 : 0.3}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* Sorting Bins Along East Concrete Apron */}
      <mesh position={[6.2, 0.015, 0]} receiveShadow userData={{ dropSurface: true }}>
        <boxGeometry args={[3.2, 0.03, 12.5]} />
        <meshStandardMaterial color="#75736D" roughness={0.9} />
      </mesh>
      {SORTING_BINS.map((bin) => {
        const def = MATERIAL_REGISTRY[bin.grade];
        return (
          <group key={bin.grade} position={[bin.center[0], 0, bin.center[2]]}>
            {/* Bin Base Pad */}
            <mesh position={[0, 0.08, 0]} receiveShadow castShadow userData={{ dropSurface: true }}>
              <boxGeometry args={[1.9, 0.16, 1.9]} />
              <meshStandardMaterial color="#2C3035" metalness={0.5} roughness={0.65} />
            </mesh>
            {/* Color-coded Rim Walls */}
            <mesh position={[0, 0.36, -0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial color={def.colorHex} metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.36, 0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial color={def.colorHex} metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0.9, 0.36, 0]} castShadow>
              <boxGeometry args={[0.12, 0.45, 1.9]} />
              <meshStandardMaterial color={def.colorHex} metalness={0.65} roughness={0.4} />
            </mesh>
          </group>
        );
      })}

      {/* Starter Corrugated Shed Office (-6.5, 0, -6.5) */}
      <group position={[-6.5, 0, -6.5]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.08, 4.2]} />
          <meshStandardMaterial color="#6A6862" roughness={0.92} />
        </mesh>
        {/* Back Wall */}
        <mesh position={[0, 1.5, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 0.16]} />
          <meshStandardMaterial map={corrugatedTex} metalness={0.5} roughness={0.7} />
        </mesh>
        {/* Left Wall */}
        <mesh position={[-2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial map={corrugatedTex} metalness={0.5} roughness={0.7} />
        </mesh>
        {/* Right Wall */}
        <mesh position={[2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial map={corrugatedTex} metalness={0.5} roughness={0.7} />
        </mesh>
        {/* Front Wall flanking doorway */}
        <mesh position={[-1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial map={corrugatedTex} metalness={0.5} roughness={0.7} />
        </mesh>
        <mesh position={[1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial map={corrugatedTex} metalness={0.5} roughness={0.7} />
        </mesh>
        {/* Sloped Roof */}
        <mesh position={[0, 3.12, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[5.0, 0.14, 4.7]} />
          <meshStandardMaterial color="#583E30" metalness={0.55} roughness={0.75} />
        </mesh>
        {/* Interior Office Desk */}
        <mesh position={[0, 0.42, -1.1]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.8, 0.85]} />
          <meshStandardMaterial color="#4A3F35" roughness={0.8} />
        </mesh>
        <pointLight position={[0, 2.5, 0]} intensity={3.5} distance={7} color="#FFD28A" />
      </group>

      {/* Perimeter Fence & Delivery Gate */}
      <PerimeterFence bellHovered={bellHovered} hazardTex={hazardTex} />

      {/* Customer Receiving Pad & Walking NPC */}
      <CustomerNpc />

      {/* Benchtop Wire-Stripping Workstation */}
      <WireStripperStation />

      {/* Industrial Hydraulic Scrap Baler & Storage Pallet */}
      <HydraulicBalerStation />

      {/* Automotive Intake, Dismantling Bay, Fluid Recovery & Parts Rack (Phase 3A) */}
      <VehicleDismantlingStation />

      {/* Industrial Vehicle Shell Crusher SC-120 & Output Separation Bench (Phase 3B) */}
      <VehicleCrusherStation />

      {/* Copper & Aluminum Foundry Facility (Phase 4B) */}
      <FoundryStation />

      {/* Stencil Floor Zone Decals, Instanced Yard Props & Shift Objective Beacon */}
      <YardFloorSigns />
      <InstancedYardAtmosphereProps />
      <ObjectiveBeacon />
    </group>
  );
}

function PerimeterFence({
  bellHovered,
  hazardTex,
}: {
  bellHovered: boolean;
  hazardTex: THREE.Texture;
}) {
  const postsRef = useRef<THREE.InstancedMesh>(null);
  const postPositions = useMemo<Array<[number, number]>>(
    () => [
      [-10, -10], [-5, -10], [0, -10], [5, -10], [10, -10], [15, -10],
      [-10, -5], [-10, 0], [-10, 5], [-10, 10],
      [15, -5], [15, 0], [15, 5], [15, 10],
      [-6, 10], [-2.8, 10], [2.8, 10], [6, 10], [10.5, 10],
    ],
    []
  );

  useEffect(() => {
    if (!postsRef.current) return;
    const dummy = new THREE.Object3D();
    postPositions.forEach(([x, z], idx) => {
      dummy.position.set(x, 1.2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postsRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    postsRef.current.instanceMatrix.needsUpdate = true;
  }, [postPositions]);

  return (
    <group name="perimeter_fence">
      <instancedMesh ref={postsRef} args={[undefined, undefined, postPositions.length]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 2.4, 8]} />
        <meshStandardMaterial color="#4A525A" metalness={0.75} roughness={0.45} />
      </instancedMesh>

      {/* North Wall Panels */}
      <mesh position={[2.5, 1.1, -10]} receiveShadow>
        <boxGeometry args={[25, 2.1, 0.08]} />
        <meshStandardMaterial color="#3A4046" metalness={0.5} roughness={0.75} />
      </mesh>
      {/* West Wall Panels */}
      <mesh position={[-10, 1.1, 0]} receiveShadow>
        <boxGeometry args={[0.08, 2.1, 20]} />
        <meshStandardMaterial color="#3A4046" metalness={0.5} roughness={0.75} />
      </mesh>
      {/* East Wall Panels */}
      <mesh position={[15, 1.1, 0]} receiveShadow>
        <boxGeometry args={[0.08, 2.1, 20]} />
        <meshStandardMaterial color="#3A4046" metalness={0.5} roughness={0.75} />
      </mesh>
      {/* South Fence flanking Gate */}
      <mesh position={[-6.4, 1.1, 10]} receiveShadow>
        <boxGeometry args={[7.2, 2.1, 0.08]} />
        <meshStandardMaterial color="#3A4046" metalness={0.5} roughness={0.75} />
      </mesh>
      <mesh position={[8.9, 1.1, 10]} receiveShadow>
        <boxGeometry args={[12.2, 2.1, 0.08]} />
        <meshStandardMaterial color="#3A4046" metalness={0.5} roughness={0.75} />
      </mesh>

      {/* Hazard Gate Pillars */}
      <mesh position={[-2.8, 1.35, 10]} castShadow>
        <boxGeometry args={[0.32, 2.7, 0.32]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>
      <mesh position={[2.8, 1.35, 10]} castShadow>
        <boxGeometry args={[0.32, 2.7, 0.32]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>

      {/* Gate Delivery Bell Pedestal */}
      <group position={[2.4, 0, 9.1]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.14, 1.3, 0.14]} />
          <meshStandardMaterial color="#2C3238" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh
          position={[0, 1.28, -0.09]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          userData={{ interact: { kind: 'gate_bell' } }}
        >
          <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive={bellHovered ? '#FBBF24' : '#78350F'}
            emissiveIntensity={bellHovered ? 0.95 : 0.35}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      </group>
      {/* Industrial Diesel Forklift */}
      <IndustrialForklift />
    </group>
  );
}
