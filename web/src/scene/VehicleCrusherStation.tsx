import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../sim/audio';
import {
  CRUSHER_OUTPUT_POS,
  CRUSHER_POS,
} from '../sim/vehicleCrusher';
import { useGameStore, simSpeed } from '../sim/store';
import { drawCrusherDisplay, getHazardStripeTexture } from './textures';
import { getBrushedSteelSet, getConcreteSet, getPaintedMetalSet } from './pbr';
import { noRaycast } from './interactPick';

export function VehicleCrusherStation() {
  const crusher = useGameStore((s) => s.vehicleCrusher);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const steel = useMemo(() => getBrushedSteelSet(2, 2), []);
  const painted = useMemo(() => getPaintedMetalSet(2, 2), []);
  const concrete = useMemo(() => getConcreteSet(3, 2), []);

  const platenGroupRef = useRef<THREE.Group>(null);
  const loadingSledRef = useRef<THREE.Group>(null);
  const guardsGroupRef = useRef<THREE.Group>(null);
  const dischargeGateRef = useRef<THREE.Group>(null);
  const gaugeNeedleRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pumpAudioTimerRef = useRef(0);

  const panelDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 175;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  const activeShell = crusher.loadedShell ?? crusher.transportingShell;
  const programSpec = useGameStore((s) => s.vehicleCrusher.program);

  useEffect(() => {
    drawCrusherDisplay(panelDisplay.canvas, {
      faultState: crusher.faultState,
      cyclePhase: crusher.cyclePhase,
      crushProgress: crusher.crushProgress,
      transportProgress: crusher.transportProgress,
      hydraulicPowerOn: crusher.hydraulicPowerOn,
      platformLocked: crusher.platformLocked,
      guardsClosed: crusher.guardsClosed,
      currentPressurePsi: crusher.currentPressurePsi,
      programLabel: programSpec.toUpperCase(),
      hasOutputReady: Boolean(crusher.uncollectedOutput),
      conditionPct: crusher.conditionPct,
    });
    panelDisplay.texture.needsUpdate = true;
  }, [
    panelDisplay,
    crusher.faultState,
    crusher.cyclePhase,
    Math.round(crusher.crushProgress * 30),
    Math.round(crusher.transportProgress * 30),
    crusher.hydraulicPowerOn,
    crusher.platformLocked,
    crusher.guardsClosed,
    Math.round(crusher.currentPressurePsi / 40),
    programSpec,
    crusher.uncollectedOutput,
    crusher.conditionPct,
  ]);

  useEffect(() => {
    return () => {
      panelDisplay.texture.dispose();
    };
  }, [panelDisplay]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useGameStore.getState();
    state.tickVehicleCrusher(dt * simSpeed());

    const cur = useGameStore.getState().vehicleCrusher;

    // Smooth loading sled position along X/Z between staging and crush center
    if (loadingSledRef.current) {
      const targetZ = cur.cyclePhase === 'loading' || cur.transportProgress > 0 ? 0 : -1.8;
      loadingSledRef.current.position.z +=
        (targetZ - loadingSledRef.current.position.z) * Math.min(1, dt * 8);
    }

    // Smooth safety side guards hinge
    if (guardsGroupRef.current) {
      const targetRot = cur.guardsClosed ? 0 : 1.35;
      guardsGroupRef.current.rotation.y +=
        (targetRot - guardsGroupRef.current.rotation.y) * Math.min(1, dt * 9);
    }

    // Vertical hydraulic platen stroke (y: 2.2 -> 0.85)
    if (platenGroupRef.current) {
      const y = 2.15 - cur.crushProgress * 1.22;
      platenGroupRef.current.position.y = y;
    }

    // Discharge chute gate
    if (dischargeGateRef.current) {
      const targetRot = cur.dischargeOpen ? 1.2 : 0;
      dischargeGateRef.current.rotation.x +=
        (targetRot - dischargeGateRef.current.rotation.x) * Math.min(1, dt * 9);
    }

    // Analog pressure gauge needle
    if (gaugeNeedleRef.current) {
      const ratio = Math.max(0, Math.min(1, cur.currentPressurePsi / 3800));
      const targetAngle = 2.1 - ratio * 4.2;
      gaugeNeedleRef.current.rotation.z +=
        (targetAngle - gaugeNeedleRef.current.rotation.z) * Math.min(1, dt * 10);
    }

    if (cur.cyclePhase === 'compressing' || cur.cyclePhase === 'retracting') {
      pumpAudioTimerRef.current += dt;
      if (pumpAudioTimerRef.current >= 0.42) {
        pumpAudioTimerRef.current = 0;
        audioEngine.playHydraulicPumpPulse(cur.currentPressurePsi);
      }
    } else {
      pumpAudioTimerRef.current = 0.35;
    }

    if (beaconMatRef.current) {
      if (cur.faultState !== 'none') {
        const pulse = (Math.sin(performance.now() * 0.014) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.35 + pulse * 0.95;
      } else if (cur.cyclePhase === 'compressing' || cur.cyclePhase === 'retracting') {
        beaconMatRef.current.emissiveIntensity = 0.88;
      } else if (cur.uncollectedOutput) {
        const pulse = (Math.sin(performance.now() * 0.006) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.4 + pulse * 0.65;
      } else if (cur.hydraulicPowerOn) {
        beaconMatRef.current.emissiveIntensity = 0.45;
      } else {
        beaconMatRef.current.emissiveIntensity = 0.15;
      }
    }
  });

  const platformHovered = hoveredTarget?.kind === 'crusher_platform';
  const guardsHovered = hoveredTarget?.kind === 'crusher_guards';
  const panelHovered = hoveredTarget?.kind === 'crusher_panel';
  const estopHovered = hoveredTarget?.kind === 'crusher_estop';
  const dischargeHovered = hoveredTarget?.kind === 'crusher_discharge';
  const collectHovered = hoveredTarget?.kind === 'crusher_collect_output';
  const separatorHovered = hoveredTarget?.kind === 'crusher_separator_bench';

  const beaconColor =
    crusher.faultState !== 'none'
    ? '#EF4444'
    : crusher.cyclePhase === 'compressing' || crusher.cyclePhase === 'retracting'
      ? '#22C55E'
      : crusher.uncollectedOutput
        ? '#10B981'
        : crusher.hydraulicPowerOn
          ? '#38BDF8'
          : '#64748B';

  const shellScaleY = Math.max(0.24, 1 - crusher.crushProgress * 0.72);

  return (
    <group name="vehicle_shell_crusher_station">
      {/* Heavy Industrial Vehicle Crusher SC-120 at CRUSHER_POS [7.25, 0, 8.0] */}
      <group position={CRUSHER_POS} rotation={[0, -Math.PI / 2, 0]}>
        {/* Reinforced Concrete Pit & Foundation Pad */}
        <mesh position={[0, 0.02, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[4.8, 0.04, 3.2]} />
          <meshStandardMaterial
            map={concrete.map}
            normalMap={concrete.normalMap}
            roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
            roughness={1}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, 0.042, 1.54]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[4.8, 0.012, 0.12]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} />
        </mesh>

        {/* Heavy Steel Base Frame */}
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[4.2, 0.24, 2.6]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#3b444e"
            metalness={0.78}
            roughness={0.5}
          />
        </mesh>

        {/* Four Heavy H-Frame Steel Corner Columns */}
        {[
          [-1.85, -1.1],
          [1.85, -1.1],
          [-1.85, 1.1],
          [1.85, 1.1],
        ].map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 1.45, cz]} castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.26, 2.6, 0.26]} />
            <meshStandardMaterial
              map={painted.map}
              normalMap={painted.normalMap}
              roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
              color="#c9760f"
              metalness={0.65}
              roughness={0.5}
            />
          </mesh>
        ))}

        {/* Top Hydraulic Crown Crossbeam */}
        <mesh position={[0, 2.78, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[4.4, 0.32, 2.8]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#a75a10"
            metalness={0.55}
            roughness={0.5}
          />
        </mesh>

        {/* Four Twin Heavy Hydraulic Compression Cylinders */}
        {[-1.2, -0.4, 0.4, 1.2].map((cx, idx) => (
          <group key={idx} position={[cx, 3.25, 0]}>
            <mesh castShadow raycast={noRaycast}>
              <cylinderGeometry args={[0.13, 0.13, 0.85, 14]} />
              <meshStandardMaterial color="#1D4ED8" metalness={0.7} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.44, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.16, 0.16, 0.08, 12]} />
              <meshStandardMaterial color="#0F172A" metalness={0.82} roughness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Moving Platen Head (Crusher Ram Head) */}
        <group ref={platenGroupRef} position={[0, 2.15, 0]}>
          {[-1.2, -0.4, 0.4, 1.2].map((cx, idx) => (
            <mesh key={idx} position={[cx, 0.65, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.065, 0.065, 1.3, 12]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.96} roughness={0.15} />
            </mesh>
          ))}
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[3.8, 0.22, 2.3]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#4b5563"
              metalness={0.82}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, -0.12, 0]} raycast={noRaycast}>
            <boxGeometry args={[3.6, 0.04, 2.1]} />
            <meshStandardMaterial map={hazardTex} roughness={0.5} />
          </mesh>
        </group>

        {/* Winched Loading Sled / Platform (Interactive) */}
        <group
          ref={loadingSledRef}
          position={[0, 0.32, -1.8]}
          userData={{ interact: { kind: 'crusher_platform' } }}
        >
          <mesh
            castShadow
            receiveShadow
            userData={{ interact: { kind: 'crusher_platform' } }}
          >
            <boxGeometry args={[3.6, 0.08, 2.2]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#66707c"
              metalness={0.7}
              roughness={0.5}
              emissive={platformHovered ? '#38BDF8' : '#000000'}
              emissiveIntensity={platformHovered ? 0.4 : 0}
            />
          </mesh>

          {/* Staged or Transporting Vehicle Shell on Sled */}
          {activeShell && (
            <group
              position={[0, 0.12, 0]}
              scale={[1, shellScaleY, 1]}
            >
              {/* Simplified Low-Poly Sedan Mesh inside Crusher */}
              <mesh position={[0, 0.35, 0]} castShadow>
                <boxGeometry args={[3.2, 0.62, 1.4]} />
                <meshStandardMaterial
                  color={activeShell.paintColor}
                  metalness={0.5}
                  roughness={0.55}
                />
              </mesh>
              <mesh position={[-0.15, 0.88, 0]} castShadow>
                <boxGeometry args={[1.5, 0.38, 1.25]} />
                <meshStandardMaterial color={activeShell.paintColor} roughness={0.58} />
              </mesh>
            </group>
          )}

          {/* Finished Crushed Vehicle Cube Output inside Sled */}
          {crusher.uncollectedOutput && (
            <group
              position={[0, 0.28, 0]}
              userData={{ interact: { kind: 'crusher_collect_output' } }}
            >
              <mesh
                castShadow
                receiveShadow
                userData={{ interact: { kind: 'crusher_collect_output' } }}
              >
                <boxGeometry
                  args={[
                    crusher.uncollectedOutput.dimensionsCm[0] / 100,
                    Math.max(0.35, crusher.uncollectedOutput.dimensionsCm[1] / 100),
                    crusher.uncollectedOutput.dimensionsCm[2] / 100,
                  ]}
                />
                <meshStandardMaterial
                  color="#5A6470"
                  metalness={0.72}
                  roughness={0.48}
                  emissive={collectHovered ? '#22C55E' : '#000000'}
                  emissiveIntensity={collectHovered ? 0.5 : 0}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Hinged Safety Side Guards (Interactive) */}
        <group
          ref={guardsGroupRef}
          position={[-2.05, 1.2, 0]}
          userData={{ interact: { kind: 'crusher_guards' } }}
        >
          <mesh
            position={[0, 0, 0]}
            castShadow
            userData={{ interact: { kind: 'crusher_guards' } }}
          >
            <boxGeometry args={[0.08, 1.6, 2.4]} />
            <meshStandardMaterial
              color="#CA8A04"
              metalness={0.45}
              roughness={0.5}
              emissive={guardsHovered ? '#F59E0B' : '#000000'}
              emissiveIntensity={guardsHovered ? 0.45 : 0}
            />
          </mesh>
        </group>

        {/* Front Discharge Gate (Interactive) */}
        <group
          ref={dischargeGateRef}
          position={[0, 0.32, 1.35]}
          userData={{ interact: { kind: 'crusher_discharge' } }}
        >
          <mesh
            position={[0, 0.5, 0]}
            castShadow
            userData={{ interact: { kind: 'crusher_discharge' } }}
          >
            <boxGeometry args={[3.6, 1.0, 0.12]} />
            <meshStandardMaterial
              color="#374151"
              metalness={0.72}
              roughness={0.4}
              emissive={dischargeHovered ? '#38BDF8' : '#000000'}
              emissiveIntensity={dischargeHovered ? 0.45 : 0}
            />
          </mesh>
        </group>

        {/* Control Cabinet & Live Panel (Right Front) */}
        <group position={[2.25, 1.42, 1.05]} rotation={[0, -0.32, 0]}>
          <mesh position={[0, -0.72, 0]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.16, 1.2, 0.16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.45} />
          </mesh>

          <group userData={{ interact: { kind: 'crusher_panel' } }}>
            <mesh castShadow userData={{ interact: { kind: 'crusher_panel' } }}>
              <boxGeometry args={[0.62, 0.58, 0.22]} />
              <meshStandardMaterial
                color="#1F2937"
                metalness={0.55}
                roughness={0.45}
                emissive={panelHovered ? '#F59E0B' : '#000000'}
                emissiveIntensity={panelHovered ? 0.35 : 0}
              />
            </mesh>
            <mesh
              position={[0, 0.12, 0.115]}
              userData={{ interact: { kind: 'crusher_panel' } }}
            >
              <planeGeometry args={[0.54, 0.2]} />
              <meshBasicMaterial map={panelDisplay.texture} />
            </mesh>

            {/* Pressure Gauge */}
            <group
              position={[-0.15, -0.12, 0.115]}
              userData={{ interact: { kind: 'crusher_panel' } }}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.03, 16]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.018]}>
                <circleGeometry args={[0.075, 16]} />
                <meshBasicMaterial color="#0F172A" />
              </mesh>
              <group ref={gaugeNeedleRef} position={[0, 0, 0.022]}>
                <mesh position={[0, 0.026, 0]}>
                  <boxGeometry args={[0.01, 0.056, 0.004]} />
                  <meshBasicMaterial color="#EF4444" />
                </mesh>
              </group>
            </group>

            {/* Signal Beacon */}
            <mesh position={[0.2, 0.38, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.15, 12]} />
              <meshStandardMaterial
                ref={beaconMatRef}
                color={beaconColor}
                emissive={beaconColor}
                emissiveIntensity={0.3}
                roughness={0.25}
              />
            </mesh>
          </group>

          {/* E-Stop Mushroom Button */}
          <group
            position={[0.15, -0.36, 0.08]}
            userData={{ interact: { kind: 'crusher_estop' } }}
          >
            <mesh castShadow userData={{ interact: { kind: 'crusher_estop' } }}>
              <boxGeometry args={[0.18, 0.12, 0.14]} />
              <meshStandardMaterial color="#EAB308" roughness={0.45} />
            </mesh>
            <mesh
              position={[0, 0, crusher.faultState === 'estop' ? 0.065 : 0.095]}
              rotation={[Math.PI / 2, 0, 0]}
              userData={{ interact: { kind: 'crusher_estop' } }}
            >
              <cylinderGeometry args={[0.055, 0.04, 0.045, 16]} />
              <meshStandardMaterial
                color="#DC2626"
                emissive={
                  estopHovered || crusher.faultState === 'estop' ? '#EF4444' : '#7F1D1D'
                }
                emissiveIntensity={
                  estopHovered || crusher.faultState === 'estop' ? 0.9 : 0.35
                }
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Output Separation & Collection Bench at CRUSHER_OUTPUT_POS (yardLayout) */}
      <group
        position={CRUSHER_OUTPUT_POS}
        userData={{ interact: { kind: 'crusher_separator_bench' } }}
      >
        <mesh
          position={[0, 0.45, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'crusher_separator_bench' } }}
        >
          <boxGeometry args={[1.5, 0.9, 0.85]} />
          <meshStandardMaterial
            color="#27272A"
            metalness={0.65}
            roughness={0.45}
            emissive={separatorHovered ? '#38BDF8' : '#000000'}
            emissiveIntensity={separatorHovered ? 0.4 : 0}
          />
        </mesh>
        <mesh
          position={[0, 0.91, 0]}
          receiveShadow
          userData={{ interact: { kind: 'crusher_separator_bench' } }}
        >
          <boxGeometry args={[1.58, 0.04, 0.92]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
