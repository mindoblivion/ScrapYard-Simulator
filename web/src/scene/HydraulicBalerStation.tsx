import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../sim/audio';
import {
  BALER_CONFIG,
  BALE_STORAGE_POS,
  getBalerLoadSummary,
} from '../sim/hydraulicBaler';
import { useGameStore, simSpeed } from '../sim/store';
import { drawBalerDisplay, getHazardStripeTexture } from './textures';
import { getBrushedSteelSet, getConcreteSet, getPaintedMetalSet } from './pbr';
import { noRaycast } from './interactPick';

export function HydraulicBalerStation() {
  const hb = useGameStore((s) => s.hydraulicBaler);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 2), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const concrete = useMemo(() => getConcreteSet(2, 2), []);

  const upperDoorPivotRef = useRef<THREE.Group>(null);
  const dischargePivotRef = useRef<THREE.Group>(null);
  const lockBarRef = useRef<THREE.Mesh>(null);
  const ramGroupRef = useRef<THREE.Group>(null);
  const gaugeNeedleRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pumpAudioTimerRef = useRef(0);

  const loadSummary = useMemo(
    () => getBalerLoadSummary(hb.loadedItems),
    [hb.loadedItems]
  );

  const panelDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 175;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  useEffect(() => {
    drawBalerDisplay(panelDisplay.canvas, {
      faultState: hb.faultState,
      doorState: hb.doorState,
      doorLocked: hb.doorLocked,
      hydraulicPowerOn: hb.hydraulicPowerOn,
      ramPhase: hb.ramPhase,
      ramPosition: hb.ramPosition,
      currentPressurePsi: hb.currentPressurePsi,
      targetPressurePsi: hb.targetPressurePsi,
      fillKg: loadSummary.totalWeightKg,
      maxCapacityKg: BALER_CONFIG.maxCapacityKg,
      hasBaleReady: Boolean(hb.uncollectedBale),
      conditionPct: hb.conditionPct,
    });
    panelDisplay.texture.needsUpdate = true;
  }, [
    panelDisplay,
    hb.faultState,
    hb.doorState,
    hb.doorLocked,
    hb.hydraulicPowerOn,
    hb.ramPhase,
    Math.round(hb.ramPosition * 30),
    Math.round(hb.currentPressurePsi / 40),
    hb.targetPressurePsi,
    loadSummary.totalWeightKg,
    hb.uncollectedBale,
    hb.conditionPct,
  ]);

  useEffect(() => {
    return () => {
      panelDisplay.texture.dispose();
    };
  }, [panelDisplay]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useGameStore.getState();
    state.tickHydraulicBaler(dt * simSpeed());

    const cur = useGameStore.getState().hydraulicBaler;

    // Smooth upper loading door hinge
    if (upperDoorPivotRef.current) {
      const targetRot = cur.doorState === 'open' ? -1.45 : 0;
      upperDoorPivotRef.current.rotation.y +=
        (targetRot - upperDoorPivotRef.current.rotation.y) * Math.min(1, dt * 10);
    }

    // Smooth lower bale discharge gate hinge
    if (dischargePivotRef.current) {
      const targetRot = cur.dischargeOpen ? 1.25 : 0;
      dischargePivotRef.current.rotation.x +=
        (targetRot - dischargePivotRef.current.rotation.x) * Math.min(1, dt * 9);
    }

    // Sliding lock cam position
    if (lockBarRef.current) {
      const targetX = cur.doorLocked ? 0.44 : 0.62;
      lockBarRef.current.position.x +=
        (targetX - lockBarRef.current.position.x) * Math.min(1, dt * 12);
    }

    // Ram platen & twin piston rod stroke (0 = top at y=1.82, 1 = bottom at y=0.72)
    if (ramGroupRef.current) {
      const y = 1.82 - cur.ramPosition * 1.08;
      ramGroupRef.current.position.y = y;
    }

    // Analog pressure gauge needle
    if (gaugeNeedleRef.current) {
      const ratio = Math.max(0, Math.min(1, cur.currentPressurePsi / 3200));
      const targetAngle = 2.1 - ratio * 4.2;
      gaugeNeedleRef.current.rotation.z +=
        (targetAngle - gaugeNeedleRef.current.rotation.z) * Math.min(1, dt * 10);
    }

    // Beacon light & hydraulic pump sound pulses
    if (cur.ramPhase === 'extending' || cur.ramPhase === 'retracting') {
      pumpAudioTimerRef.current += dt;
      if (pumpAudioTimerRef.current >= 0.45) {
        pumpAudioTimerRef.current = 0;
        audioEngine.playHydraulicPumpPulse(cur.currentPressurePsi);
      }
    } else {
      pumpAudioTimerRef.current = 0.35;
    }

    if (beaconMatRef.current) {
      if (cur.faultState !== 'none') {
        const pulse = (Math.sin(performance.now() * 0.012) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.35 + pulse * 0.9;
      } else if (cur.ramPhase === 'extending' || cur.ramPhase === 'retracting') {
        beaconMatRef.current.emissiveIntensity = 0.85;
      } else if (cur.uncollectedBale) {
        const pulse = (Math.sin(performance.now() * 0.006) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.4 + pulse * 0.65;
      } else if (cur.hydraulicPowerOn) {
        beaconMatRef.current.emissiveIntensity = 0.45;
      } else {
        beaconMatRef.current.emissiveIntensity = 0.15;
      }
    }
  });

  const doorHovered = hoveredTarget?.kind === 'baler_door';
  const lockHovered = hoveredTarget?.kind === 'baler_lock';
  const chamberHovered = hoveredTarget?.kind === 'baler_chamber';
  const panelHovered = hoveredTarget?.kind === 'baler_panel';
  const estopHovered = hoveredTarget?.kind === 'baler_estop';
  const dischargeHovered = hoveredTarget?.kind === 'baler_discharge';
  const collectHovered = hoveredTarget?.kind === 'baler_collect_bale';

  const beaconColor =
    hb.faultState !== 'none'
      ? '#EF4444'
      : hb.ramPhase === 'extending' || hb.ramPhase === 'retracting'
        ? '#22C55E'
        : hb.uncollectedBale
          ? '#10B981'
          : hb.hydraulicPowerOn
            ? '#38BDF8'
            : '#64748B';

  const fillHeight = Math.max(
    0.04,
    loadSummary.fillRatio * 0.92 * (1 - hb.ramPosition * 0.65)
  );

  return (
    <group name="hydraulic_baler_station">
      {/* Main Hydraulic Baler Assembly at [-6.4, 0, 5.0] facing +X */}
      <group position={hb.position} rotation={[0, Math.PI / 2, 0]}>
        {/* Poured Concrete Apron & Hazard Trim */}
        <mesh position={[0, 0.02, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.9, 0.04, 2.2]} />
          <meshStandardMaterial
            map={concrete.map}
            normalMap={concrete.normalMap}
            roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
            roughness={1}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, 0.042, 1.05]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[2.9, 0.012, 0.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.6} />
        </mesh>

        {/* Heavy Welded Steel Platen Base */}
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.55, 0.24, 1.15]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#3a424b"
            metalness={0.78}
            roughness={0.48}
          />
        </mesh>

        {/* Left & Right Heavy Structural Steel Side Columns */}
        <mesh position={[-0.64, 1.25, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[0.16, 2.2, 0.96]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#4a5563"
            metalness={0.72}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0.64, 1.25, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[0.16, 2.2, 0.96]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#4a5563"
            metalness={0.72}
            roughness={0.5}
          />
        </mesh>

        {/* Reinforced Rear Chamber Wall & Exterior Vertical Rib Stiffeners */}
        <mesh position={[0, 1.2, -0.44]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.28, 2.1, 0.12]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#39424d"
            metalness={0.75}
            roughness={0.5}
          />
        </mesh>
        {[-0.36, 0, 0.36].map((rx, idx) => (
          <mesh key={idx} position={[rx, 1.15, -0.52]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.08, 1.9, 0.08]} />
            <meshStandardMaterial color="#D97706" metalness={0.5} roughness={0.45} />
          </mesh>
        ))}

        {/* Top Hydraulic Crown Crossbeam */}
        <mesh position={[0, 2.34, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.64, 0.24, 1.06]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#c9760f"
            metalness={0.48}
            roughness={0.52}
          />
        </mesh>

        {/* Twin Top-Mounted Hydraulic Cylinder Barrels */}
        {[-0.3, 0.3].map((cx, idx) => (
          <group key={idx} position={[cx, 2.75, 0]}>
            <mesh castShadow raycast={noRaycast}>
              <cylinderGeometry args={[0.11, 0.11, 0.72, 14]} />
              <meshStandardMaterial color="#1E40AF" metalness={0.68} roughness={0.35} />
            </mesh>
            {/* Top Cylinder End Cap & Hydraulic Port Fitting */}
            <mesh position={[0, 0.38, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.135, 0.135, 0.06, 12]} />
              <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0.11, 0.3, -0.04]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
              <cylinderGeometry args={[0.025, 0.025, 0.08, 8]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ))}

        {/* Moving Chrome Piston Rods + Ribbed Steel Compression Platen */}
        <group ref={ramGroupRef} position={[0, 1.82, 0]}>
          {[-0.3, 0.3].map((cx, idx) => (
            <mesh key={idx} position={[cx, 0.56, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.055, 0.055, 1.12, 12]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.96} roughness={0.14} />
            </mesh>
          ))}
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[1.04, 0.14, 0.78]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.075, 0]} raycast={noRaycast}>
            <boxGeometry args={[1.0, 0.03, 0.74]} />
            <meshStandardMaterial map={hazardTex} roughness={0.5} />
          </mesh>
        </group>

        {/* Loading Chamber Floor & Interactive Feed Zone */}
        <mesh
          position={[0, 0.28, 0]}
          userData={{ interact: { kind: 'baler_chamber' } }}
        >
          <boxGeometry args={[1.08, 0.06, 0.78]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.75}
            roughness={0.45}
            emissive={chamberHovered ? '#38BDF8' : '#000000'}
            emissiveIntensity={chamberHovered ? 0.38 : 0}
          />
        </mesh>

        {/* Invisible generous raycast volume inside upper loading bay for easy mobile targeting */}
        <mesh
          position={[0, 1.38, 0.1]}
          userData={{ interact: { kind: 'baler_chamber' } }}
        >
          <boxGeometry args={[0.98, 0.86, 0.68]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Visible Aluminum Scrap Fill Inside Chamber */}
        {loadSummary.itemCount > 0 && !hb.uncollectedBale && (
          <group
            position={[0, 0.31 + fillHeight * 0.5, 0]}
            userData={{ interact: { kind: 'baler_chamber' } }}
          >
            <mesh castShadow userData={{ interact: { kind: 'baler_chamber' } }}>
              <boxGeometry args={[0.94, fillHeight, 0.64]} />
              <meshStandardMaterial
                color="#CBD5E1"
                metalness={0.82}
                roughness={0.42}
                emissive={chamberHovered ? '#38BDF8' : '#000000'}
                emissiveIntensity={chamberHovered ? 0.25 : 0}
              />
            </mesh>
          </group>
        )}

        {/* Compressed Finished Bale Inside Lower Chamber */}
        {hb.uncollectedBale && (
          <group
            position={[0, 0.48, hb.dischargeOpen ? 0.42 : 0.04]}
            userData={{ interact: { kind: 'baler_collect_bale' } }}
          >
            <mesh castShadow userData={{ interact: { kind: 'baler_collect_bale' } }}>
              <boxGeometry
                args={[
                  hb.uncollectedBale.dimensionsCm[0] / 100,
                  hb.uncollectedBale.dimensionsCm[1] / 100,
                  hb.uncollectedBale.dimensionsCm[2] / 100,
                ]}
              />
              <meshStandardMaterial
                color="#B8C4D0"
                metalness={0.86}
                roughness={0.34}
                emissive={collectHovered ? '#22C55E' : '#000000'}
                emissiveIntensity={collectHovered ? 0.45 : 0}
              />
            </mesh>
            {[-0.16, 0, 0.16].map((bx, i) => (
              <mesh
                key={i}
                position={[bx, 0, 0]}
                userData={{ interact: { kind: 'baler_collect_bale' } }}
              >
                <boxGeometry
                  args={[
                    0.022,
                    hb.uncollectedBale!.dimensionsCm[1] / 100 + 0.015,
                    hb.uncollectedBale!.dimensionsCm[2] / 100 + 0.015,
                  ]}
                />
                <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {/* Hinged Upper Front Loading Chamber Door (Interactive) */}
        <group
          ref={upperDoorPivotRef}
          position={[-0.55, 1.48, 0.44]}
          userData={{ interact: { kind: 'baler_door' } }}
        >
          <mesh
            position={[0.55, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'baler_door' } }}
          >
            <boxGeometry args={[1.08, 0.92, 0.07]} />
            <meshStandardMaterial
              map={painted.map}
              normalMap={painted.normalMap}
              roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
              color="#a75a10"
              metalness={0.55}
              roughness={0.5}
              emissive={doorHovered ? '#F59E0B' : '#000000'}
              emissiveIntensity={doorHovered ? 0.45 : 0}
            />
          </mesh>
          {/* Steel viewing mesh window frame */}
          <mesh
            position={[0.55, 0.06, 0.04]}
            userData={{ interact: { kind: 'baler_door' } }}
          >
            <boxGeometry args={[0.72, 0.42, 0.02]} />
            <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.4} />
          </mesh>
          {/* Door Handle */}
          <mesh
            position={[0.96, -0.08, 0.07]}
            userData={{ interact: { kind: 'baler_door' } }}
          >
            <boxGeometry args={[0.05, 0.24, 0.06]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Mechanical Door Lock Latch Bar on Right Column (Interactive) */}
        <group position={[0, 1.38, 0.48]}>
          <mesh
            ref={lockBarRef}
            position={[0.62, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'baler_lock' } }}
          >
            <boxGeometry args={[0.32, 0.09, 0.09]} />
            <meshStandardMaterial
              color={hb.doorLocked ? '#22C55E' : '#F59E0B'}
              emissive={lockHovered ? '#FBBF24' : hb.doorLocked ? '#14532D' : '#000000'}
              emissiveIntensity={lockHovered ? 0.65 : hb.doorLocked ? 0.35 : 0}
              metalness={0.7}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Lower Front Bale Discharge Gate (Interactive) */}
        <group
          ref={dischargePivotRef}
          position={[0, 0.28, 0.44]}
          userData={{ interact: { kind: 'baler_discharge' } }}
        >
          <mesh
            position={[0, 0.36, 0]}
            castShadow
            userData={{ interact: { kind: 'baler_discharge' } }}
          >
            <boxGeometry args={[1.08, 0.72, 0.08]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#525d69"
              metalness={0.72}
              roughness={0.5}
              emissive={dischargeHovered ? '#38BDF8' : '#000000'}
              emissiveIntensity={dischargeHovered ? 0.45 : 0}
            />
          </mesh>
          <mesh
            position={[0, 0.66, 0.05]}
            userData={{ interact: { kind: 'baler_discharge' } }}
          >
            <boxGeometry args={[1.04, 0.09, 0.02]} />
            <meshStandardMaterial map={hazardTex} roughness={0.5} />
          </mesh>
        </group>

        {/* Side-Mounted Hydraulic Power Unit (Reservoir + Electric Motor + Hoses) */}
        <group position={[-0.95, 0.74, -0.06]}>
          {/* Hydraulic Oil Reservoir Tank */}
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.42, 0.85, 0.56]} />
            <meshStandardMaterial color="#1E293B" metalness={0.68} roughness={0.45} />
          </mesh>
          {/* Electric Pump Motor */}
          <mesh position={[0, 0.56, -0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.14, 0.14, 0.38, 14]} />
            <meshStandardMaterial color="#1D4ED8" metalness={0.65} roughness={0.38} />
          </mesh>
          {/* Flexible Black Hydraulic Pressure Hose to Crown */}
          <mesh position={[0.28, 1.25, 0.04]} rotation={[0, 0, -0.25]} raycast={noRaycast}>
            <cylinderGeometry args={[0.024, 0.024, 1.55, 8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.85} />
          </mesh>
          <mesh position={[0.36, 1.25, -0.08]} rotation={[0, 0, -0.22]} raycast={noRaycast}>
            <cylinderGeometry args={[0.02, 0.02, 1.55, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.85} />
          </mesh>
        </group>

        {/* Control Cabinet, Telemetry Display, Analog Pressure Gauge & E-Stop (Right Side) */}
        <group position={[0.98, 1.24, 0.38]} rotation={[0, -0.25, 0]}>
          <mesh position={[0, -0.58, 0]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.12, 1.0, 0.12]} />
            <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.45} />
          </mesh>

          <group userData={{ interact: { kind: 'baler_panel' } }}>
            <mesh castShadow userData={{ interact: { kind: 'baler_panel' } }}>
              <boxGeometry args={[0.56, 0.54, 0.18]} />
              <meshStandardMaterial
                color="#252C35"
                metalness={0.55}
                roughness={0.45}
                emissive={panelHovered ? '#F59E0B' : '#000000'}
                emissiveIntensity={panelHovered ? 0.32 : 0}
              />
            </mesh>
            {/* Live 3D Telemetry Screen */}
            <mesh
              position={[0, 0.11, 0.095]}
              userData={{ interact: { kind: 'baler_panel' } }}
            >
              <planeGeometry args={[0.48, 0.18]} />
              <meshBasicMaterial map={panelDisplay.texture} />
            </mesh>

            {/* Physical Analog Hydraulic Pressure Gauge */}
            <group
              position={[-0.14, -0.11, 0.095]}
              userData={{ interact: { kind: 'baler_panel' } }}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 0.03, 18]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.016]}>
                <circleGeometry args={[0.072, 18]} />
                <meshBasicMaterial color="#0F172A" />
              </mesh>
              <group ref={gaugeNeedleRef} position={[0, 0, 0.02]}>
                <mesh position={[0, 0.024, 0]}>
                  <boxGeometry args={[0.01, 0.052, 0.004]} />
                  <meshBasicMaterial color="#EF4444" />
                </mesh>
              </group>
            </group>

            {/* Cycle Start Green Button */}
            <mesh
              position={[0.1, -0.1, 0.1]}
              rotation={[Math.PI / 2, 0, 0]}
              userData={{ interact: { kind: 'baler_panel' } }}
            >
              <cylinderGeometry args={[0.035, 0.038, 0.03, 12]} />
              <meshStandardMaterial
                color="#22C55E"
                emissive="#16A34A"
                emissiveIntensity={hb.hydraulicPowerOn ? 0.8 : 0.2}
              />
            </mesh>

            {/* Top Signal Light Beacon */}
            <mesh position={[0.18, 0.35, 0]}>
              <cylinderGeometry args={[0.04, 0.044, 0.14, 12]} />
              <meshStandardMaterial
                ref={beaconMatRef}
                color={beaconColor}
                emissive={beaconColor}
                emissiveIntensity={0.25}
                roughness={0.25}
              />
            </mesh>
          </group>

          {/* Dedicated Emergency Stop Collar & Mushroom Button */}
          <group
            position={[0.14, -0.34, 0.06]}
            userData={{ interact: { kind: 'baler_estop' } }}
          >
            <mesh castShadow userData={{ interact: { kind: 'baler_estop' } }}>
              <boxGeometry args={[0.18, 0.12, 0.14]} />
              <meshStandardMaterial color="#EAB308" roughness={0.45} />
            </mesh>
            <mesh
              position={[0, 0, hb.faultState === 'estop' ? 0.065 : 0.095]}
              rotation={[Math.PI / 2, 0, 0]}
              userData={{ interact: { kind: 'baler_estop' } }}
            >
              <cylinderGeometry args={[0.055, 0.04, 0.045, 16]} />
              <meshStandardMaterial
                color="#DC2626"
                emissive={
                  estopHovered || hb.faultState === 'estop' ? '#EF4444' : '#7F1D1D'
                }
                emissiveIntensity={
                  estopHovered || hb.faultState === 'estop' ? 0.9 : 0.35
                }
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Finished Bale Storage Pallet Pad at [-6.4, 0, 7.8] */}
      <group position={BALE_STORAGE_POS}>
        <mesh position={[0, 0.04, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.1, 0.08, 1.8]} />
          <meshStandardMaterial color="#57534E" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.085, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[1.8, 0.04, 1.5]} />
          <meshStandardMaterial color="#785A3C" roughness={0.85} />
        </mesh>
        {/* Corner Safety Bollards */}
        {[
          [-0.95, -0.8],
          [0.95, -0.8],
          [-0.95, 0.8],
          [0.95, 0.8],
        ].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.24, bz]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.045, 0.045, 0.4, 8]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.45} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
