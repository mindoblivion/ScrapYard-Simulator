import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  useGameStore,
} from '../sim/store';
import { MATERIAL_REGISTRY } from '../sim/materials';
import {
  drawScaleDisplay,
  getHazardStripeTexture,
} from './textures';
import {
  getBrushedSteelSet,
  getChainLinkTexture,
  getBarbedWireTexture,
  getConcreteSet,
  getContactShadowTexture,
  getCorrugatedSet,
  getGroundSet,
  getPaintedMetalSet,
  getPuddleTexture,
  getWoodSet,
  getYardDecalTexture,
} from './pbr';
import { CustomerNpc } from './CustomerNpc';
import { WireStripperStation } from './WireStripperStation';
import { HydraulicBalerStation } from './HydraulicBalerStation';
import { VehicleDismantlingStation } from './VehicleDismantlingStation';
import { VehicleCrusherStation } from './VehicleCrusherStation';
import { IndustrialForklift } from './IndustrialForklift';
import { FoundryStation } from './FoundryStation';
import { YardProps } from './YardProps';

const PUDDLES: Array<{ x: number; z: number; rx: number; rz: number }> = [
  { x: -3.6, z: 2.6, rx: 1.7, rz: 1.0 },
  { x: 4.9, z: -5.9, rx: 1.3, rz: 0.8 },
  { x: -8.3, z: 4.1, rx: 1.1, rz: 0.7 },
  { x: 9.4, z: 5.4, rx: 1.6, rz: 0.9 },
  { x: 2.1, z: 6.4, rx: 1.2, rz: 0.7 },
  { x: 12.6, z: 2.9, rx: 1.4, rz: 0.8 },
];

export function YardWorld() {
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const upgrades = useGameStore((s) => s.progression.upgrades);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);

  const ground = useMemo(() => getGroundSet(4, 3), []);
  const yardDecal = useMemo(() => getYardDecalTexture(), []);
  const puddleTex = useMemo(() => getPuddleTexture(), []);
  const concrete = useMemo(() => getConcreteSet(2, 2), []);
  const concreteWide = useMemo(() => getConcreteSet(4, 4), []);
  const corrugated = useMemo(() => getCorrugatedSet(4, 2), []);
  const corrugatedRoof = useMemo(() => getCorrugatedSet(3, 3), []);
  const painted = useMemo(() => getPaintedMetalSet(2, 2), []);
  const wood = useMemo(() => getWoodSet(1, 1), []);
  const steel = useMemo(() => getBrushedSteelSet(2, 2), []);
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
    () => calculateScaleSummary(items, marketMultipliers, upgrades),
    [items, marketMultipliers, upgrades]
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
      {/* Gravel / cracked concrete yard ground (widened east for Foundry corridor) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2.5, 0, 0]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <planeGeometry args={[36, 28]} />
        <meshStandardMaterial
          map={ground.map}
          normalMap={ground.normalMap}
          normalScale={new THREE.Vector2(0.9, 0.9)}
          roughnessMap={ground.roughnessMap}
          roughness={1}
          metalness={0.04}
        />
      </mesh>

      {/* Non-repeating yard detail: tyre tracks, oil, paint, debris */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2.5, 0.006, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[36, 28]} />
        <meshStandardMaterial
          map={yardDecal}
          transparent
          depthWrite={false}
          roughness={0.92}
          metalness={0.05}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Glossy standing water */}
      {PUDDLES.map((p, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[p.x, 0.012, p.z]}
          scale={[p.rx, p.rz, 1]}
          renderOrder={3}
        >
          <planeGeometry args={[2, 2]} />
          <meshStandardMaterial
            map={puddleTex}
            color="#79858c"
            transparent
            opacity={0.9}
            depthWrite={false}
            roughness={0.06}
            metalness={0.85}
            envMapIntensity={1.3}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      ))}

      {/* Outer Grass / Dirt Verge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial
          map={ground.map}
          color="#6f6d5b"
          roughness={1}
          metalness={0}
        />
      </mesh>

      {/* Concrete Apron under Scale */}
      <mesh
        position={[0, 0.015, -2.5]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <boxGeometry args={[5.5, 0.03, 4.4]} />
        <meshStandardMaterial
          map={concrete.map}
          normalMap={concrete.normalMap}
          roughnessMap={concrete.roughnessMap}
          roughness={1}
          metalness={0.05}
        />
      </mesh>

      {/* Digital Platform Scale Deck */}
      <group position={[SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2]]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.5, 0.24, 2.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.62} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.245, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.25, 0.03, 1.85]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#6c7378"
            metalness={0.78}
            roughness={0.42}
          />
        </mesh>
      </group>

      {/* Scale Control Stand & Physical Buttons */}
      <group position={[1.65, 0, -2.2]} rotation={[0, -0.35, 0]}>
        {/* Pedestal Post */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.16, 1.3, 0.16]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap}
            color="#2C3238"
            metalness={0.6}
            roughness={0.5}
          />
        </mesh>
        {/* Angled Control Housing */}
        <group position={[0, 1.28, 0.06]} rotation={[-0.35, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 0.52, 0.22]} />
            <meshStandardMaterial
              map={painted.map}
              normalMap={painted.normalMap}
              roughnessMap={painted.roughnessMap}
              color="#23282E"
              metalness={0.5}
              roughness={0.45}
            />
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
        <meshStandardMaterial
          map={concreteWide.map}
          normalMap={concreteWide.normalMap}
          roughnessMap={concreteWide.roughnessMap}
          roughness={1}
          metalness={0.05}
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
                map={steel.map}
                normalMap={steel.normalMap}
                roughnessMap={steel.roughnessMap}
                color="#2C3035"
                metalness={0.5}
                roughness={0.65}
              />
            </mesh>
            {/* Color-coded Rim Walls */}
            <mesh position={[0, 0.36, -0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={painted.map}
                normalMap={painted.normalMap}
                roughnessMap={painted.roughnessMap}
                color={def.colorHex}
                metalness={0.6}
                roughness={0.45}
              />
            </mesh>
            <mesh position={[0, 0.36, 0.9]} castShadow>
              <boxGeometry args={[1.9, 0.45, 0.12]} />
              <meshStandardMaterial
                map={painted.map}
                normalMap={painted.normalMap}
                roughnessMap={painted.roughnessMap}
                color={def.colorHex}
                metalness={0.6}
                roughness={0.45}
              />
            </mesh>
            <mesh position={[0.9, 0.36, 0]} castShadow>
              <boxGeometry args={[0.12, 0.45, 1.9]} />
              <meshStandardMaterial
                map={painted.map}
                normalMap={painted.normalMap}
                roughnessMap={painted.roughnessMap}
                color={def.colorHex}
                metalness={0.6}
                roughness={0.45}
              />
            </mesh>
          </group>
        );
      })}

      {/* Starter Corrugated Shed Office (-6.5, 0, -6.5) */}
      <group position={[-6.5, 0, -6.5]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.08, 4.2]} />
          <meshStandardMaterial
            map={concrete.map}
            normalMap={concrete.normalMap}
            roughnessMap={concrete.roughnessMap}
            color="#8a8780"
            roughness={0.95}
          />
        </mesh>
        {/* Back Wall */}
        <mesh position={[0, 1.5, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={corrugated.map}
            normalMap={corrugated.normalMap}
            roughnessMap={corrugated.roughnessMap}
            metalness={0.55}
            roughness={0.7}
          />
        </mesh>
        {/* Left Wall */}
        <mesh position={[-2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={corrugated.map}
            normalMap={corrugated.normalMap}
            roughnessMap={corrugated.roughnessMap}
            metalness={0.55}
            roughness={0.7}
          />
        </mesh>
        {/* Right Wall */}
        <mesh position={[2.22, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.0, 4.2]} />
          <meshStandardMaterial
            map={corrugated.map}
            normalMap={corrugated.normalMap}
            roughnessMap={corrugated.roughnessMap}
            metalness={0.55}
            roughness={0.7}
          />
        </mesh>
        {/* Front Wall flanking doorway */}
        <mesh position={[-1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={corrugated.map}
            normalMap={corrugated.normalMap}
            roughnessMap={corrugated.roughnessMap}
            metalness={0.55}
            roughness={0.7}
          />
        </mesh>
        <mesh position={[1.5, 1.5, 2.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 3.0, 0.16]} />
          <meshStandardMaterial
            map={corrugated.map}
            normalMap={corrugated.normalMap}
            roughnessMap={corrugated.roughnessMap}
            metalness={0.55}
            roughness={0.7}
          />
        </mesh>
        {/* Weathered corner trim boards */}
        {[[-2.24, 2.04], [2.24, 2.04], [-2.24, -2.04], [2.24, -2.04]].map(
          ([cx, cz], idx) => (
            <mesh key={idx} position={[cx, 1.5, cz]} castShadow>
              <boxGeometry args={[0.1, 3.02, 0.1]} />
              <meshStandardMaterial
                map={wood.map}
                normalMap={wood.normalMap}
                roughnessMap={wood.roughnessMap}
                color="#8b7a62"
                roughness={0.9}
              />
            </mesh>
          )
        )}
        {/* Sloped Roof */}
        <mesh position={[0, 3.12, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[5.0, 0.14, 4.7]} />
          <meshStandardMaterial
            map={corrugatedRoof.map}
            normalMap={corrugatedRoof.normalMap}
            roughnessMap={corrugatedRoof.roughnessMap}
            color="#8e8b84"
            metalness={0.6}
            roughness={0.62}
          />
        </mesh>
        {/* Interior Office Desk */}
        <mesh position={[0, 0.42, -1.1]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.8, 0.85]} />
          <meshStandardMaterial
            map={wood.map}
            normalMap={wood.normalMap}
            roughnessMap={wood.roughnessMap}
            color="#7d6a54"
            roughness={0.85}
          />
        </mesh>
        <pointLight position={[0, 2.5, 0]} intensity={3.5} distance={7} color="#FFD28A" />
      </group>

      {/* Perimeter Fence & Delivery Gate */}
      <PerimeterFence bellHovered={bellHovered} hazardTex={hazardTex} />

      {/* Soft contact shadows grounding the larger props */}
      <ContactShadow x={-6.5} z={-6.5} size={3.6} opacity={0.5} />
      <ContactShadow x={0} z={-2.5} size={2.6} opacity={0.4} />
      <ContactShadow x={6.2} z={0} size={2.6} opacity={0.4} />
      <ContactShadow x={-6.4} z={0.2} size={2.2} opacity={0.4} />
      <ContactShadow x={-6.4} z={5} size={2.2} opacity={0.4} />
      <ContactShadow x={1.6} z={-7.2} size={2.6} opacity={0.4} />
      <ContactShadow x={7.25} z={8} size={2.4} opacity={0.4} />
      <ContactShadow x={11.2} z={-1.6} size={3.4} opacity={0.45} />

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

      {/* Static yard clutter: pallets, barrel, tyres, pipes, gravel piles */}
      <YardProps />
    </group>
  );
}

function ContactShadow({
  x,
  z,
  size,
  opacity,
}: {
  x: number;
  z: number;
  size: number;
  opacity: number;
}) {
  const tex = useMemo(() => getContactShadowTexture(), []);
  return (
    <mesh
      position={[x, 0.009, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[size, size * 0.85, 1]}
      renderOrder={2}
    >
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial
        map={tex}
        color="#000000"
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}

function ChainLinkRun({
  center,
  length,
  rotationY,
}: {
  center: [number, number];
  length: number;
  rotationY: number;
}) {
  const height = 2.6;
  const linkTex = useMemo(() => {
    const t = getChainLinkTexture().clone();
    t.needsUpdate = true;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(length / 0.45, height / 0.45);
    return t;
  }, [length]);
  const barbTex = useMemo(() => {
    const t = getBarbedWireTexture().clone();
    t.needsUpdate = true;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(length / 0.7, 1);
    return t;
  }, [length]);
  const steel = useMemo(() => getBrushedSteelSet(2, 1), []);

  return (
    <group position={[center[0], 0, center[1]]} rotation={[0, rotationY, 0]}>
      {/* chain-link mesh */}
      <mesh position={[0, height / 2 + 0.05, 0]} castShadow={false} receiveShadow>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial
          map={linkTex}
          alphaTest={0.32}
          side={THREE.DoubleSide}
          color="#b8bec2"
          metalness={0.72}
          roughness={0.55}
        />
      </mesh>
      {/* top rail */}
      <mesh position={[0, height + 0.06, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, length, 8]} />
        <meshStandardMaterial
          map={steel.map}
          normalMap={steel.normalMap}
          roughnessMap={steel.roughnessMap}
          color="#9aa0a4"
          metalness={0.8}
          roughness={0.45}
        />
      </mesh>
      {/* barbed wire strands */}
      {[0.18, 0.33, 0.48].map((offset, idx) => (
        <mesh key={idx} position={[0, height + offset, 0]}>
          <planeGeometry args={[length, 0.24]} />
          <meshStandardMaterial
            map={barbTex}
            alphaTest={0.25}
            side={THREE.DoubleSide}
            color="#8d9296"
            metalness={0.6}
            roughness={0.6}
          />
        </mesh>
      ))}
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
  const postPositions: Array<[number, number]> = [
    [-10, -10], [-5, -10], [0, -10], [5, -10], [10, -10], [15, -10],
    [-10, -5], [-10, 0], [-10, 5], [-10, 10],
    [15, -5], [15, 0], [15, 5], [15, 10],
    [-6, 10], [-2.8, 10], [2.8, 10], [6, 10], [10.5, 10],
  ];
  const steel = useMemo(() => getBrushedSteelSet(1, 2), []);

  return (
    <group name="perimeter_fence">
      {postPositions.map(([x, z], idx) => (
        <mesh key={idx} position={[x, 1.42, z]} castShadow>
          <cylinderGeometry args={[0.07, 0.075, 2.84, 8]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#5c6268"
            metalness={0.72}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Chain-link runs with barbed wire (north, west, east, south) */}
      <ChainLinkRun center={[2.5, -10]} length={25} rotationY={0} />
      <ChainLinkRun center={[-10, 0]} length={20} rotationY={Math.PI / 2} />
      <ChainLinkRun center={[15, 0]} length={20} rotationY={Math.PI / 2} />
      <ChainLinkRun center={[-6.4, 10]} length={7.2} rotationY={0} />
      <ChainLinkRun center={[8.9, 10]} length={12.2} rotationY={0} />

      {/* Hazard Gate Pillars */}
      <mesh position={[-2.8, 1.35, 10]} castShadow>
        <boxGeometry args={[0.32, 2.7, 0.32]} />
        <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[2.8, 1.35, 10]} castShadow>
        <boxGeometry args={[0.32, 2.7, 0.32]} />
        <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.3} />
      </mesh>

      {/* Gate Delivery Bell Pedestal */}
      <group position={[2.4, 0, 9.1]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.14, 1.3, 0.14]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap}
            color="#2C3238"
            metalness={0.6}
            roughness={0.5}
          />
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
