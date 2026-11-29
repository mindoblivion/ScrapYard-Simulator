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
  getCorrugatedTexture,
  getGravelTexture,
  getHazardStripeTexture,
} from './textures';
import { CustomerNpc } from './CustomerNpc';
import { WireStripperStation } from './WireStripperStation';
import { HydraulicBalerStation } from './HydraulicBalerStation';
import { VehicleDismantlingStation } from './VehicleDismantlingStation';
import { VehicleCrusherStation } from './VehicleCrusherStation';
import { IndustrialForklift } from './IndustrialForklift';
import { FoundryStation } from './FoundryStation';

export function YardWorld() {
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const upgrades = useGameStore((s) => s.progression.upgrades);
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

  return (
    <group name="perimeter_fence">
      {postPositions.map(([x, z], idx) => (
        <mesh key={idx} position={[x, 1.2, z]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 2.4, 8]} />
          <meshStandardMaterial color="#4A525A" metalness={0.75} roughness={0.45} />
        </mesh>
      ))}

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
