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
  getHazardStripeTexture,
  getZoneMarkingsTexture,
} from './textures';
import {
  getAsphaltSet,
  getBrushedSteelSet,
  getConcreteSet,
  getCorrugatedSet,
  getPaintedMetalSet,
  getRustySteelSet,
  getTireSet,
} from './pbr';
import { YardGroundMaterial, VergeGroundMaterial } from './GroundSurface';
import { OfficeInterior } from './OfficeInterior';
import { CustomerNpc } from './CustomerNpc';
import { WireStripperStation } from './WireStripperStation';
import { HydraulicBalerStation } from './HydraulicBalerStation';
import { VehicleDismantlingStation } from './VehicleDismantlingStation';
import { VehicleCrusherStation } from './VehicleCrusherStation';
import { IndustrialForklift } from './IndustrialForklift';
import { FoundryStation } from './FoundryStation';
import { YardProps } from './YardProps';

function YardFloorSigns() {
  const signs = useMemo(
    () => [
      { label: 'SCALE #01', color: '#22C55E', pos: [0, 0.032, -1.75] as [number, number, number], rotY: 0, w: 2.3, d: 0.72 },
      { label: 'RECEIVING', color: '#F59E0B', pos: [2.0, 0.025, 11.6] as [number, number, number], rotY: 0, w: 2.2, d: 0.7 },
      { label: 'DISMANTLE BAY', color: '#38BDF8', pos: [-3, 0.025, -11.6] as [number, number, number], rotY: 0, w: 2.7, d: 0.75 },
      { label: 'CRUSHER SC-120', color: '#EF4444', pos: [22, 0.025, 8.4] as [number, number, number], rotY: 0, w: 2.6, d: 0.72 },
      { label: 'FOUNDRY F-900', color: '#F97316', pos: [18.4, 0.025, -9.9] as [number, number, number], rotY: 0, w: 2.4, d: 0.72 },
      { label: 'SORTING BINS', color: '#FACC15', pos: [13.9, 0.025, 0] as [number, number, number], rotY: -Math.PI / 2, w: 2.5, d: 0.7 },
      { label: 'WIRE STRIPPER', color: '#38BDF8', pos: [-21.2, 0.025, -4] as [number, number, number], rotY: 0, w: 2.4, d: 0.7 },
      { label: 'BALER HB-40', color: '#A78BFA', pos: [-21, 0.025, -7.6] as [number, number, number], rotY: 0, w: 2.2, d: 0.7 },
      { label: 'VEHICLE INTAKE', color: '#F59E0B', pos: [14, 0.025, 14.1] as [number, number, number], rotY: 0, w: 2.6, d: 0.72 },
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
  const tire = useMemo(() => getTireSet(3, 1), []);
  const drumPaint = useMemo(() => getPaintedMetalSet(1, 1), []);

  const tirePositions = useMemo<Array<[number, number, number, number]>>(
    () => {
      // Several tyre stacks spread around the expanded yard
      const stacks: Array<[number, number]> = [
        [25.0, 1.5],    // by the crusher
        [-10.8, -11.4], // by the dismantle bay
        [-17.2, 11.4],  // by the office shed
        [8.6, 16.4],    // near the receiving pad
      ];
      const out: Array<[number, number, number, number]> = [];
      stacks.forEach(([x, z]) => {
        out.push([x, 0.16, z, Math.random() * 0.7]);
        out.push([x + 0.03, 0.42, z + 0.02, Math.random()]);
        out.push([x - 0.02, 0.68, z - 0.02, Math.random() * 1.2]);
      });
      return out;
    },
    []
  );

  const drumPositions = useMemo<Array<[number, number, number]>>(
    () => [
      [25.4, 0.42, -16.0],
      [24.6, 0.42, -16.5],
      [25.2, 0.42, 8.8],
      [-25.6, 0.42, -13.6],
      [-24.9, 0.42, -14.3],
      [10.2, 0.42, -18.6],
      [-27.0, 0.42, 4.0],
      [12.6, 0.42, 16.8],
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
        <meshStandardMaterial
          map={tire.map}
          normalMap={tire.normalMap}
          roughnessMap={tire.roughnessMap}
          aoMap={tire.aoMap}
          color="#d6d6d6"
          roughness={1}
          metalness={0}
        />
      </instancedMesh>
      <instancedMesh ref={drumRef} args={[undefined, undefined, drumPositions.length]} receiveShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.84, 12]} />
        <meshStandardMaterial
          map={drumPaint.map}
          normalMap={drumPaint.normalMap}
          roughnessMap={drumPaint.roughnessMap}
          metalnessMap={drumPaint.metalnessMap}
          aoMap={drumPaint.aoMap}
          color="#3567b5"
          roughness={1}
          metalness={1}
        />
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

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  // Shed: corrugated rusty sheet at ~0.6 m per texture tile
  const shedWallWide = useMemo(() => getCorrugatedSet(7.7, 2), []);
  const shedWallSide = useMemo(() => getCorrugatedSet(7, 2), []);
  const shedWallFront = useMemo(() => getCorrugatedSet(2.7, 2), []);
  const shedRoof = useMemo(() => getRustySteelSet(3, 3), []);
  const shedFloor = useMemo(() => getConcreteSet(1.5, 1.4), []);
  const apron = useMemo(() => getAsphaltSet(1.8, 1.4), []);
  const sortStrip = useMemo(() => getConcreteSet(1, 4.5), []);
  const plate = useMemo(() => getBrushedSteelSet(1, 1), []);
  const binPaint = useMemo(() => getPaintedMetalSet(1, 0.5), []);
  const darkPaint = useMemo(() => getPaintedMetalSet(1, 1), []);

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
      {/* Gravel Yard Ground (large open yard) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -1]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <planeGeometry args={[62, 46]} />
        <YardGroundMaterial />
      </mesh>

      {/* Outer Grass / Dirt Verge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -1]}>
        <planeGeometry args={[150, 150]} />
        <VergeGroundMaterial />
      </mesh>

      {/* Concrete Apron under Scale */}
      <mesh
        position={[0, 0.015, -3.5]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <boxGeometry args={[5.5, 0.03, 4.4]} />
        <meshStandardMaterial
          map={apron.map}
          normalMap={apron.normalMap}
          roughnessMap={apron.roughnessMap}
          aoMap={apron.aoMap}
          color="#c9c6c0"
          roughness={1}
          metalness={0}
        />
      </mesh>

      {/* Digital Platform Scale Deck */}
      <group position={[SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2]]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.5, 0.24, 2.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.245, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.25, 0.03, 1.85]} />
          <meshStandardMaterial
            map={plate.map}
            normalMap={plate.normalMap}
            roughnessMap={plate.roughnessMap}
            metalnessMap={plate.metalnessMap}
            aoMap={plate.aoMap}
            color="#5b6168"
            metalness={0.8}
            roughness={1}
          />
        </mesh>
      </group>

      {/* Scale Control Stand & Physical Buttons */}
      <group position={[1.75, 0, -3.2]} rotation={[0, -0.35, 0]}>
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
      <mesh position={[16, 0.015, 0]} receiveShadow userData={{ dropSurface: true }}>
        <boxGeometry args={[3.4, 0.03, 15.4]} />
        <meshStandardMaterial
          map={sortStrip.map}
          normalMap={sortStrip.normalMap}
          roughnessMap={sortStrip.roughnessMap}
          aoMap={sortStrip.aoMap}
          color="#c4c0b8"
          roughness={1}
          metalness={0}
        />
      </mesh>
      {SORTING_BINS.map((bin) => {
        const def = MATERIAL_REGISTRY[bin.grade];
        return (
          <group key={bin.grade} position={[bin.center[0], 0, bin.center[2]]}>
            {/* Bin Base Pad */}
            <mesh position={[0, 0.08, 0]} receiveShadow castShadow userData={{ dropSurface: true }}>
              <boxGeometry args={[1.9, 0.16, 1.9]} />
              <meshStandardMaterial
                map={darkPaint.map}
                normalMap={darkPaint.normalMap}
                roughnessMap={darkPaint.roughnessMap}
                metalnessMap={darkPaint.metalnessMap}
                aoMap={darkPaint.aoMap}
                color="#3a3f45"
                metalness={1}
                roughness={1}
              />
            </mesh>
            {/* Color-coded Rim Walls */}
            <mesh position={[0, 0.36, -0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0, 0.36, 0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
            <mesh position={[0.9, 0.36, 0]} castShadow>
              <boxGeometry args={[0.12, 0.45, 1.9]} />
              <meshStandardMaterial
                map={binPaint.map}
                normalMap={binPaint.normalMap}
                roughnessMap={binPaint.roughnessMap}
                metalnessMap={binPaint.metalnessMap}
                aoMap={binPaint.aoMap}
                color={def.colorHex}
                metalness={1}
                roughness={0.85}
              />
            </mesh>
          </group>
        );
      })}

      {/* Yard Office Shed (-12, 0, 15) - South-West by the worker spawn */}
      <group position={[-12, 0, 15]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.08, 4.2]} />
          <meshStandardMaterial
            map={shedFloor.map}
            normalMap={shedFloor.normalMap}
            roughnessMap={shedFloor.roughnessMap}
            aoMap={shedFloor.aoMap}
            color="#a29d94"
            roughness={1}
            metalness={0}
          />
        </mesh>
        {/* Back Wall */}
        <mesh position={[0, 1.5, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallWide.map}
            normalMap={shedWallWide.normalMap}
            roughnessMap={shedWallWide.roughnessMap}
            metalnessMap={shedWallWide.metalnessMap}
            aoMap={shedWallWide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Left Wall */}
        <mesh position={[-2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={shedWallSide.map}
            normalMap={shedWallSide.normalMap}
            roughnessMap={shedWallSide.roughnessMap}
            metalnessMap={shedWallSide.metalnessMap}
            aoMap={shedWallSide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Right Wall */}
        <mesh position={[2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={shedWallSide.map}
            normalMap={shedWallSide.normalMap}
            roughnessMap={shedWallSide.roughnessMap}
            metalnessMap={shedWallSide.metalnessMap}
            aoMap={shedWallSide.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Front Wall flanking doorway */}
        <mesh position={[-1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallFront.map}
            normalMap={shedWallFront.normalMap}
            roughnessMap={shedWallFront.roughnessMap}
            metalnessMap={shedWallFront.metalnessMap}
            aoMap={shedWallFront.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        <mesh position={[1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={shedWallFront.map}
            normalMap={shedWallFront.normalMap}
            roughnessMap={shedWallFront.roughnessMap}
            metalnessMap={shedWallFront.metalnessMap}
            aoMap={shedWallFront.aoMap}
            color="#b9b4ac"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Sloped Roof */}
        <mesh position={[0, 3.12, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[5.0, 0.14, 4.7]} />
          <meshStandardMaterial
            map={shedRoof.map}
            normalMap={shedRoof.normalMap}
            roughnessMap={shedRoof.roughnessMap}
            metalnessMap={shedRoof.metalnessMap}
            aoMap={shedRoof.aoMap}
            color="#a08a7a"
            metalness={1}
            roughness={1}
          />
        </mesh>
        {/* Interior Office Desk (worn wood) + restyled office interior details */}
        <OfficeInterior />
        {/* Fluorescent tube light (was warm incandescent) */}
        <pointLight position={[0, 2.5, 0]} intensity={3.5} distance={7} color="#E8F1FF" />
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

      {/* Scattered static scrap clutter, stencil decals, instanced props & beacon */}
      <YardProps />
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
  // Expanded yard extents: X in [-29.5, 29.5], Z in [-21.5, 19.5]
  const W = -29.5;
  const E = 29.5;
  const N = -21.5;
  const S = 19.5;
  // Delivery gate opening on the South edge, centred on the Receiving Pad (x = 2)
  const GATE_HALF = 5.8;

  const postsRef = useRef<THREE.InstancedMesh>(null);
  // rusty corrugated perimeter sheets, ~0.8 m per tile horizontally
  const fenceNS = useMemo(() => getCorrugatedSet(Math.round((E - W) / 0.8), 1), []);
  const fenceEW = useMemo(() => getCorrugatedSet(Math.round((S - N) / 0.8), 1), []);
  const fenceS1 = useMemo(() => getCorrugatedSet(Math.round((2 - GATE_HALF - W) / 0.8), 1), []);
  const fenceS2 = useMemo(() => getCorrugatedSet(Math.round((E - (2 + GATE_HALF)) / 0.8), 1), []);
  const postSteel = useMemo(() => getRustySteelSet(1, 2), []);
  const postPositions = useMemo<Array<[number, number]>>(() => {
    const pts: Array<[number, number]> = [];
    const step = 5;
    for (let x = W; x <= E + 0.01; x += step) pts.push([x, N]); // North
    for (let z = N + step; z < S - 0.01; z += step) {
      pts.push([W, z]); // West
      pts.push([E, z]); // East
    }
    for (let x = W; x <= E + 0.01; x += step) {
      if (Math.abs(x - 2) > GATE_HALF + 0.2) pts.push([x, S]); // South (skip gate)
    }
    return pts;
  }, []);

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
        <cylinderGeometry args={[0.08, 0.08, 2.6, 8]} />
        <meshStandardMaterial
          map={postSteel.map}
          normalMap={postSteel.normalMap}
          roughnessMap={postSteel.roughnessMap}
          metalnessMap={postSteel.metalnessMap}
          aoMap={postSteel.aoMap}
          color="#9aa0a4"
          metalness={1}
          roughness={1}
        />
      </instancedMesh>

      {/* North Wall Panels */}
      <mesh position={[0, 1.2, N]} receiveShadow>
        <boxGeometry args={[E - W, 2.3, 0.1]} />
        <meshStandardMaterial
          map={fenceNS.map}
          normalMap={fenceNS.normalMap}
          roughnessMap={fenceNS.roughnessMap}
          metalnessMap={fenceNS.metalnessMap}
          aoMap={fenceNS.aoMap}
          color="#a7a49d"
          metalness={1}
          roughness={1}
        />
      </mesh>
      {/* West Wall Panels */}
      <mesh position={[W, 1.2, (N + S) / 2]} receiveShadow>
        <boxGeometry args={[0.1, 2.3, S - N]} />
        <meshStandardMaterial
          map={fenceEW.map}
          normalMap={fenceEW.normalMap}
          roughnessMap={fenceEW.roughnessMap}
          metalnessMap={fenceEW.metalnessMap}
          aoMap={fenceEW.aoMap}
          color="#a7a49d"
          metalness={1}
          roughness={1}
        />
      </mesh>
      {/* East Wall Panels */}
      <mesh position={[E, 1.2, (N + S) / 2]} receiveShadow>
        <boxGeometry args={[0.1, 2.3, S - N]} />
        <meshStandardMaterial
          map={fenceEW.map}
          normalMap={fenceEW.normalMap}
          roughnessMap={fenceEW.roughnessMap}
          metalnessMap={fenceEW.metalnessMap}
          aoMap={fenceEW.aoMap}
          color="#a7a49d"
          metalness={1}
          roughness={1}
        />
      </mesh>
      {/* South Fence flanking Gate */}
      <mesh position={[(W + (2 - GATE_HALF)) / 2, 1.2, S]} receiveShadow>
        <boxGeometry args={[2 - GATE_HALF - W, 2.3, 0.1]} />
        <meshStandardMaterial
          map={fenceS1.map}
          normalMap={fenceS1.normalMap}
          roughnessMap={fenceS1.roughnessMap}
          metalnessMap={fenceS1.metalnessMap}
          aoMap={fenceS1.aoMap}
          color="#a7a49d"
          metalness={1}
          roughness={1}
        />
      </mesh>
      <mesh position={[((2 + GATE_HALF) + E) / 2, 1.2, S]} receiveShadow>
        <boxGeometry args={[E - (2 + GATE_HALF), 2.3, 0.1]} />
        <meshStandardMaterial
          map={fenceS2.map}
          normalMap={fenceS2.normalMap}
          roughnessMap={fenceS2.roughnessMap}
          metalnessMap={fenceS2.metalnessMap}
          aoMap={fenceS2.aoMap}
          color="#a7a49d"
          metalness={1}
          roughness={1}
        />
      </mesh>

      {/* Hazard Gate Pillars */}
      <mesh position={[2 - GATE_HALF, 1.45, S]} castShadow>
        <boxGeometry args={[0.4, 2.9, 0.4]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>
      <mesh position={[2 + GATE_HALF, 1.45, S]} castShadow>
        <boxGeometry args={[0.4, 2.9, 0.4]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>

      {/* Gate Delivery Bell Pedestal (beside the new Receiving Pad) */}
      <group position={[2.9, 0, 17.0]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.16, 1.3, 0.16]} />
          <meshStandardMaterial color="#2C3238" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh
          position={[0, 1.28, -0.1]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          userData={{ interact: { kind: 'gate_bell' } }}
        >
          <cylinderGeometry args={[0.14, 0.14, 0.09, 16]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive={bellHovered ? '#FBBF24' : '#78350F'}
            emissiveIntensity={bellHovered ? 0.95 : 0.35}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
        {/* Bell mounting plate */}
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.26, 0.32, 0.06]} />
          <meshStandardMaterial color="#1F2328" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
      {/* Industrial Diesel Forklift */}
      <IndustrialForklift />
    </group>
  );
}
