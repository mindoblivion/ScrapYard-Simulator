import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../sim/audio';
import { useGameStore, simSpeed } from '../sim/store';
import { drawStripperDisplay, getHazardStripeTexture } from './textures';
import { getBrushedSteelSet, getConcreteSet, getDirtyGlassSet, getPaintedMetalSet } from './pbr';
import { noRaycast } from './interactPick';

export function WireStripperStation() {
  const ws = useGameStore((s) => s.wireStripper);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const steel = useMemo(() => getBrushedSteelSet(2, 1), []);
  const concrete = useMemo(() => getConcreteSet(2, 2), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const glass = useMemo(() => getDirtyGlassSet(1, 1), []);

  const rollerTopRef = useRef<THREE.Mesh>(null);
  const rollerBotRef = useRef<THREE.Mesh>(null);
  const bladeDiscRef = useRef<THREE.Mesh>(null);
  const handwheelRef = useRef<THREE.Group>(null);
  const feedingWireRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const audioPulseTimerRef = useRef(0);

  const panelDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 190;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  useEffect(() => {
    drawStripperDisplay(
      panelDisplay.canvas,
      ws.status,
      ws.conditionPct,
      ws.bladeSetting,
      ws.feedSpeed,
      ws.progress,
      ws.loadedWire?.weightKg ?? null,
      ws.uncollectedCopperKg,
      ws.uncollectedInsulationKg
    );
    panelDisplay.texture.needsUpdate = true;
  }, [
    panelDisplay,
    ws.status,
    ws.conditionPct,
    ws.bladeSetting,
    ws.feedSpeed,
    Math.round(ws.progress * 40),
    ws.loadedWire?.weightKg,
    ws.uncollectedCopperKg,
    ws.uncollectedInsulationKg,
  ]);

  useEffect(() => {
    return () => {
      panelDisplay.texture.dispose();
    };
  }, [panelDisplay]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useGameStore.getState();
    state.tickWireStripper(dt * simSpeed());

    const cur = useGameStore.getState().wireStripper;
    if (cur.status === 'running') {
      const spinSpeed = cur.feedSpeed === 1 ? 4.5 : cur.feedSpeed === 2 ? 7.5 : 11.5;
      if (rollerTopRef.current) rollerTopRef.current.rotation.z -= spinSpeed * dt;
      if (rollerBotRef.current) rollerBotRef.current.rotation.z += spinSpeed * dt;
      if (bladeDiscRef.current) bladeDiscRef.current.rotation.z += spinSpeed * 1.4 * dt;

      audioPulseTimerRef.current += dt;
      if (audioPulseTimerRef.current >= 0.42) {
        audioPulseTimerRef.current = 0;
        audioEngine.playStripperRunPulse();
      }
    } else {
      audioPulseTimerRef.current = 0.35;
    }

    if (beaconMatRef.current) {
      if (cur.status === 'jammed' || cur.status === 'estop') {
        const pulse = (Math.sin(performance.now() * 0.012) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.35 + pulse * 0.9;
      } else if (cur.status === 'running') {
        beaconMatRef.current.emissiveIntensity = 0.85;
      } else if (cur.uncollectedCopperKg > 0.05) {
        const pulse = (Math.sin(performance.now() * 0.006) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.4 + pulse * 0.65;
      } else {
        beaconMatRef.current.emissiveIntensity = 0.22;
      }
    }
  });

  const feedHovered = hoveredTarget?.kind === 'stripper_feed';
  const bladeHovered = hoveredTarget?.kind === 'stripper_blade';
  const panelHovered = hoveredTarget?.kind === 'stripper_panel';
  const estopHovered = hoveredTarget?.kind === 'stripper_estop';
  const copperHovered = hoveredTarget?.kind === 'stripper_collect_copper';
  const insulHovered = hoveredTarget?.kind === 'stripper_collect_insulation';

  const wireColor =
    ws.loadedWire?.wireCondition === 'clean_wire'
      ? '#2563EB'
      : ws.loadedWire?.wireCondition === 'heavy_insulated'
        ? '#1E293B'
        : ws.loadedWire?.wireCondition === 'damaged_contaminated'
          ? '#475569'
          : '#CA8A04';

  const bladeWheelY = 1.44 + (ws.bladeSetting - 1) * 0.018;
  const bladeWheelRot = (ws.bladeSetting - 1) * 0.65;
  const estopDepressed = ws.status === 'estop';
  const beaconColor =
    ws.status === 'running'
      ? '#22C55E'
      : ws.status === 'jammed'
        ? '#F59E0B'
        : ws.status === 'estop'
          ? '#EF4444'
          : ws.uncollectedCopperKg > 0.05
            ? '#10B981'
            : '#64748B';

  const legOffsets: Array<[number, number]> = [
    [-0.88, -0.4],
    [0.88, -0.4],
    [-0.88, 0.4],
    [0.88, 0.4],
  ];

  return (
    <group
      name="wire_stripper_workstation"
      position={ws.position}
      rotation={[0, Math.PI / 2, 0]}
    >
      {/* Concrete Slab & Hazard Apron Trim */}
      <mesh position={[0, 0.02, 0]} receiveShadow userData={{ dropSurface: true }}>
        <boxGeometry args={[2.8, 0.04, 2.0]} />
        <meshStandardMaterial
          map={concrete.map}
          normalMap={concrete.normalMap}
          roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
          roughness={1}
          metalness={0.04}
        />
      </mesh>
      <mesh position={[0, 0.042, 0.96]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[2.8, 0.012, 0.09]} />
        <meshStandardMaterial map={hazardTex} roughness={0.6} />
      </mesh>

      {/* Heavy Welded Steel Workbench Frame & Bolted Footplates */}
      {legOffsets.map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <mesh position={[0, 0.46, 0]} castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.085, 0.84, 0.085]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#3a434c"
              metalness={0.72}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, 0.055, 0]} receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.18, 0.03, 0.18]} />
            <meshStandardMaterial color="#1E242B" metalness={0.75} roughness={0.5} />
          </mesh>
          {/* Visible Hex Anchor Bolts */}
          {[-0.055, 0.055].map((bx) =>
            [-0.055, 0.055].map((bz) => (
              <mesh
                key={`${bx}_${bz}`}
                position={[bx, 0.078, bz]}
                raycast={noRaycast}
              >
                <cylinderGeometry args={[0.012, 0.012, 0.018, 6]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.25} />
              </mesh>
            ))
          )}
        </group>
      ))}

      {/* Lower Steel Cross Bracing & Utility Tray */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.82, 0.04, 0.84]} />
        <meshStandardMaterial color="#2A323B" metalness={0.65} roughness={0.55} />
      </mesh>

      {/* Industrial Brushed Steel Benchtop */}
      <mesh position={[0, 0.89, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[2.04, 0.065, 1.02]} />
        <meshStandardMaterial
          map={steel.map}
          normalMap={steel.normalMap}
          roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
          color="#8b9299"
          metalness={0.78}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 0.89, 0.515]} raycast={noRaycast}>
        <boxGeometry args={[2.04, 0.05, 0.02]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>

      {/* Electric Drive Motor & Finned Cast Gearbox (Rear-Left) */}
      <group position={[-0.36, 1.07, -0.26]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.145, 0.145, 0.42, 16]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#2c56c9"
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
        {/* Cooling Fin Rings */}
        {[-0.14, -0.07, 0, 0.07, 0.14].map((fx, idx) => (
          <mesh key={idx} position={[fx, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
            <cylinderGeometry args={[0.158, 0.158, 0.018, 16]} />
            <meshStandardMaterial color="#1E40AF" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {/* Motor Conduit Box & Steel Gearbox */}
        <mesh position={[0.26, -0.02, 0.06]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.18, 0.24, 0.24]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.14, 0.09, 0.12]} />
          <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.45} />
        </mesh>
        {/* Armored Power Conduit */}
        <mesh position={[0.48, -0.1, 0.34]} rotation={[0, -0.45, Math.PI / 2]} raycast={noRaycast}>
          <cylinderGeometry args={[0.018, 0.018, 0.86, 8]} />
          <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>

      {/* Main Stripping Head C-Frame, Rollers & Slitting Blade */}
      <group position={[0.02, 1.13, 0.02]}>
        {/* Mounting Base Plate + Fasteners */}
        <mesh position={[0, -0.18, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.62, 0.04, 0.5]} />
          <meshStandardMaterial color="#1F2937" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Front & Rear Heavy Bearing Side Plates */}
        <mesh position={[0, 0.04, 0.19]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.42, 0.045]} />
          <meshStandardMaterial color="#374151" metalness={0.78} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.04, -0.19]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.42, 0.045]} />
          <meshStandardMaterial color="#374151" metalness={0.78} roughness={0.38} />
        </mesh>
        {/* Top Tie Bridge */}
        <mesh position={[0, 0.23, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.5, 0.05, 0.44]} />
          <meshStandardMaterial color="#D97706" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* Twin Serrated Counter-Rotating Rollers + Hardened Blade Disc */}
        <mesh
          ref={rollerTopRef}
          position={[-0.04, 0.08, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.068, 0.068, 0.32, 14]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.28} />
        </mesh>
        <mesh
          ref={rollerBotRef}
          position={[-0.04, -0.065, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.068, 0.068, 0.32, 14]} />
          <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.32} />
        </mesh>
        <mesh
          ref={bladeDiscRef}
          position={[0.08, 0.03, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.085, 0.085, 0.025, 16]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.96} roughness={0.14} />
        </mesh>

        {/* Transparent Polycarbonate Safety Shield over Blade Nip */}
        <mesh position={[-0.02, 0.04, 0.225]} raycast={noRaycast}>
          <boxGeometry args={[0.38, 0.26, 0.015]} />
          {/* scuffed, grimy polycarbonate */}
          <meshStandardMaterial
            map={glass.map}
            roughnessMap={glass.roughnessMap}
            color="#FBBF24"
            transparent
            opacity={0.62}
            roughness={1}
            metalness={0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Top Adjustable Blade Gap Handwheel (Interactive) */}
      <group
        ref={handwheelRef}
        position={[0.02, bladeWheelY, 0.02]}
        rotation={[0, bladeWheelRot, 0]}
        userData={{ interact: { kind: 'stripper_blade' } }}
      >
        {/* Lead Screw Shaft */}
        <mesh position={[0, -0.06, 0]} userData={{ interact: { kind: 'stripper_blade' } }}>
          <cylinderGeometry args={[0.024, 0.024, 0.14, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* Red Spoked Handwheel Rim */}
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          userData={{ interact: { kind: 'stripper_blade' } }}
        >
          <torusGeometry args={[0.13, 0.022, 8, 18]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive={bladeHovered ? '#F59E0B' : '#000000'}
            emissiveIntensity={bladeHovered ? 0.6 : 0}
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          userData={{ interact: { kind: 'stripper_blade' } }}
        >
          <cylinderGeometry args={[0.016, 0.016, 0.24, 8]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh userData={{ interact: { kind: 'stripper_blade' } }}>
          <cylinderGeometry args={[0.016, 0.016, 0.04, 8]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>

      {/* Intake Wire Feed Funnel & Guide Chute (Interactive) */}
      <group
        position={[-0.46, 1.12, 0.02]}
        userData={{ interact: { kind: 'stripper_feed' } }}
      >
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          userData={{ interact: { kind: 'stripper_feed' } }}
        >
          <cylinderGeometry args={[0.09, 0.17, 0.36, 12, 1, true]} />
          <meshStandardMaterial
            color="#D97706"
            side={THREE.DoubleSide}
            metalness={0.55}
            roughness={0.45}
            emissive={feedHovered ? '#FBBF24' : '#000000'}
            emissiveIntensity={feedHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh
          position={[-0.14, -0.11, 0]}
          castShadow
          userData={{ interact: { kind: 'stripper_feed' } }}
        >
          <boxGeometry args={[0.24, 0.06, 0.24]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.45} />
        </mesh>

        {/* Visible Loaded Wire Feeding into Chute */}
        {ws.loadedWire && (
          <group
            ref={feedingWireRef}
            position={[-0.2 + ws.progress * 0.34, 0.01, 0]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.13 * (1 - ws.progress * 0.55), 0.04, 8, 16]} />
              <meshStandardMaterial color={wireColor} roughness={0.62} />
            </mesh>
            <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.38, 10]} />
              <meshStandardMaterial color={wireColor} roughness={0.6} />
            </mesh>
          </group>
        )}
      </group>

      {/* Emerging Stripped Strands Animation during Processing */}
      {ws.loadedWire && ws.progress > 0.08 && (
        <group position={[0.38, 1.07, 0.02]}>
          <mesh position={[0, -0.04, 0.05]} rotation={[0, -0.18, Math.PI / 2 - 0.16]} raycast={noRaycast}>
            <cylinderGeometry args={[0.022, 0.022, 0.32, 8]} />
            <meshStandardMaterial color="#E8743B" metalness={0.95} roughness={0.18} />
          </mesh>
          <mesh position={[0.12, -0.09, -0.14]} rotation={[0.25, 0.4, Math.PI / 2 - 0.25]} raycast={noRaycast}>
            <cylinderGeometry args={[0.024, 0.024, 0.32, 8]} />
            <meshStandardMaterial color={wireColor} roughness={0.75} />
          </mesh>
        </group>
      )}

      {/* Operator Control Pedestal & 3D Telemetry Screen (Interactive) */}
      <group
        position={[0.62, 1.24, 0.44]}
        rotation={[-0.35, -0.2, 0]}
        userData={{ interact: { kind: 'stripper_panel' } }}
      >
        <mesh position={[0, -0.22, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.1, 0.36, 0.1]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh
          castShadow
          userData={{ interact: { kind: 'stripper_panel' } }}
        >
          <boxGeometry args={[0.56, 0.32, 0.14]} />
          <meshStandardMaterial
            color="#262D35"
            metalness={0.55}
            roughness={0.45}
            emissive={panelHovered ? '#F59E0B' : '#000000'}
            emissiveIntensity={panelHovered ? 0.35 : 0}
          />
        </mesh>
        {/* 3D Live Status Display */}
        <mesh position={[0, 0.04, 0.075]} userData={{ interact: { kind: 'stripper_panel' } }}>
          <planeGeometry args={[0.48, 0.19]} />
          <meshBasicMaterial map={panelDisplay.texture} />
        </mesh>
        {/* Green Start & Amber Stop Tactile Buttons */}
        <mesh
          position={[-0.14, -0.1, 0.08]}
          rotation={[Math.PI / 2, 0, 0]}
          userData={{ interact: { kind: 'stripper_panel' } }}
        >
          <cylinderGeometry args={[0.032, 0.036, 0.03, 12]} />
          <meshStandardMaterial
            color="#22C55E"
            emissive="#16A34A"
            emissiveIntensity={ws.status === 'running' ? 0.9 : 0.25}
          />
        </mesh>
        <mesh
          position={[0.02, -0.1, 0.08]}
          rotation={[Math.PI / 2, 0, 0]}
          userData={{ interact: { kind: 'stripper_panel' } }}
        >
          <cylinderGeometry args={[0.032, 0.036, 0.03, 12]} />
          <meshStandardMaterial color="#F59E0B" />
        </mesh>

        {/* Status Signal Beacon Tower */}
        <mesh position={[0.2, 0.24, 0]}>
          <cylinderGeometry args={[0.038, 0.042, 0.14, 12]} />
          <meshStandardMaterial
            ref={beaconMatRef}
            color={beaconColor}
            emissive={beaconColor}
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Dedicated Emergency Stop Mushroom Button (Interactive) */}
      <group
        position={[-0.78, 0.97, 0.42]}
        userData={{ interact: { kind: 'stripper_estop' } }}
      >
        <mesh castShadow userData={{ interact: { kind: 'stripper_estop' } }}>
          <boxGeometry args={[0.18, 0.11, 0.16]} />
          <meshStandardMaterial color="#EAB308" roughness={0.45} metalness={0.2} />
        </mesh>
        <mesh
          position={[0, estopDepressed ? 0.068 : 0.09, 0]}
          castShadow
          userData={{ interact: { kind: 'stripper_estop' } }}
        >
          <cylinderGeometry args={[0.055, 0.04, 0.045, 16]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive={estopHovered || estopDepressed ? '#EF4444' : '#7F1D1D'}
            emissiveIntensity={estopHovered || estopDepressed ? 0.9 : 0.35}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Output 1: Bare Copper Catch Tray on Right Workbench Edge (Interactive) */}
      <group
        position={[0.54, 0.95, 0.04]}
        userData={{ interact: { kind: 'stripper_collect_copper' } }}
      >
        {/* Tray Base & Copper-accented Walls */}
        <mesh receiveShadow castShadow userData={{ interact: { kind: 'stripper_collect_copper' } }}>
          <boxGeometry args={[0.46, 0.05, 0.42]} />
          <meshStandardMaterial
            color="#9A3412"
            metalness={0.75}
            roughness={0.38}
            emissive={copperHovered ? '#F59E0B' : '#000000'}
            emissiveIntensity={copperHovered ? 0.45 : 0}
          />
        </mesh>
        <mesh position={[0, 0.06, -0.19]} userData={{ interact: { kind: 'stripper_collect_copper' } }}>
          <boxGeometry args={[0.46, 0.11, 0.03]} />
          <meshStandardMaterial color="#C2410C" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.06, 0.19]} userData={{ interact: { kind: 'stripper_collect_copper' } }}>
          <boxGeometry args={[0.46, 0.11, 0.03]} />
          <meshStandardMaterial color="#C2410C" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* Visible Recovered Bare Copper Strands */}
        {ws.uncollectedCopperKg > 0.05 && (
          <group
            position={[0, 0.06, 0]}
            scale={[1, Math.min(2.2, 0.65 + ws.uncollectedCopperKg * 0.25), 1]}
            userData={{ interact: { kind: 'stripper_collect_copper' } }}
          >
            {[-0.08, 0, 0.08].map((zOff, idx) => (
              <mesh
                key={idx}
                position={[0, 0.03 + (idx === 1 ? 0.03 : 0), zOff]}
                rotation={[0, idx * 0.12, Math.PI / 2]}
                castShadow
                userData={{ interact: { kind: 'stripper_collect_copper' } }}
              >
                <cylinderGeometry args={[0.034, 0.034, 0.34, 10]} />
                <meshStandardMaterial color="#EA580C" metalness={0.96} roughness={0.18} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* Output 2: Stripped PVC Insulation Hopper Bin Beside Bench (Interactive) */}
      <group
        position={[0.82, 0.26, -0.3]}
        userData={{ interact: { kind: 'stripper_collect_insulation' } }}
      >
        {/* Discharge Slide from Head to Hopper */}
        <mesh position={[-0.36, 0.68, 0.2]} rotation={[0.35, -0.3, -0.45]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.03, 0.18]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.45} />
        </mesh>
        {/* Heavy Slate Hopper Bin */}
        <mesh castShadow receiveShadow userData={{ interact: { kind: 'stripper_collect_insulation' } }}>
          <boxGeometry args={[0.48, 0.44, 0.46]} />
          <meshStandardMaterial
            color="#1E293B"
            metalness={0.35}
            roughness={0.72}
            emissive={insulHovered ? '#38BDF8' : '#000000'}
            emissiveIntensity={insulHovered ? 0.45 : 0}
          />
        </mesh>
        {/* Shredded PVC Pile inside Bin */}
        {ws.uncollectedInsulationKg > 0.05 && (
          <group
            position={[0, 0.18, 0]}
            scale={[1, Math.min(2.0, 0.6 + ws.uncollectedInsulationKg * 0.3), 1]}
            userData={{ interact: { kind: 'stripper_collect_insulation' } }}
          >
            <mesh userData={{ interact: { kind: 'stripper_collect_insulation' } }}>
              <cylinderGeometry args={[0.16, 0.2, 0.16, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.9} />
            </mesh>
            <mesh position={[-0.04, 0.08, 0.02]} rotation={[0.3, 0.2, 0.4]}>
              <boxGeometry args={[0.04, 0.1, 0.04]} />
              <meshStandardMaterial color="#2563EB" roughness={0.75} />
            </mesh>
            <mesh position={[0.05, 0.07, -0.03]} rotation={[-0.2, 0.3, -0.35]}>
              <boxGeometry args={[0.04, 0.09, 0.04]} />
              <meshStandardMaterial color="#EAB308" roughness={0.75} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
