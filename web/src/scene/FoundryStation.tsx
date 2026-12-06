import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../sim/audio';
import {
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_COOLING_RACK_POS,
  FOUNDRY_POS,
  FOUNDRY_RESIDUE_POS,
} from '../sim/foundry';
import { useGameStore, simSpeed } from '../sim/store';
import { drawFoundryDisplay, getHazardStripeTexture } from './textures';
import {
  getBrushedSteelSet,
  getConcreteSet,
  getHeatSteelSet,
  getPaintedMetalSet,
} from './pbr';
import { noRaycast } from './interactPick';

export function FoundryStation() {
  const foundry = useGameStore((s) => s.foundry);
  const items = useGameStore((s) => s.items);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const heat = useMemo(() => getHeatSteelSet(2, 1), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 1), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const concrete = useMemo(() => getConcreteSet(3, 4), []);

  const hatchRef = useRef<THREE.Group>(null);
  const latchRef = useRef<THREE.Mesh>(null);
  const spoutRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const furnaceGlowRef = useRef<THREE.PointLight>(null);
  const humTimerRef = useRef(0);

  const panelDisplay = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 175;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);

  const loadedKg = foundry.loadedItems.reduce((acc, i) => acc + i.weightKg, 0);
  const stagedChargeCount = items.filter((i) => i.zone === 'foundry_charge').length;

  useEffect(() => {
    drawFoundryDisplay(panelDisplay.canvas, {
      faultState: foundry.faultState,
      stream: foundry.stream,
      cyclePhase: foundry.cyclePhase,
      temperatureC: foundry.temperatureC,
      targetTempC: foundry.targetTempC,
      phaseProgress: foundry.phaseProgress,
      powerOn: foundry.powerOn,
      hatchOpen: foundry.hatchOpen,
      doorLocked: foundry.doorLocked,
      loadedKg,
      conditionPct: foundry.conditionPct,
    });
    panelDisplay.texture.needsUpdate = true;
  }, [
    panelDisplay,
    foundry.faultState,
    foundry.stream,
    foundry.cyclePhase,
    Math.round(foundry.temperatureC / 15),
    foundry.targetTempC,
    Math.round(foundry.phaseProgress * 25),
    foundry.powerOn,
    foundry.hatchOpen,
    foundry.doorLocked,
    Math.round(loadedKg * 10),
    Math.round(foundry.conditionPct),
  ]);

  useEffect(() => {
    return () => {
      panelDisplay.texture.dispose();
    };
  }, [panelDisplay]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    useGameStore.getState().tickFoundry(dt * simSpeed());
    const cur = useGameStore.getState().foundry;

    if (hatchRef.current) {
      const targetRot = cur.hatchOpen ? -1.15 : 0;
      hatchRef.current.rotation.z +=
        (targetRot - hatchRef.current.rotation.z) * Math.min(1, dt * 8);
    }

    if (latchRef.current) {
      const targetX = cur.doorLocked ? -0.42 : -0.58;
      latchRef.current.position.x +=
        (targetX - latchRef.current.position.x) * Math.min(1, dt * 10);
    }

    if (spoutRef.current) {
      const targetTilt = cur.cyclePhase === 'pouring' ? 0.34 : 0;
      spoutRef.current.rotation.x +=
        (targetTilt - spoutRef.current.rotation.x) * Math.min(1, dt * 6);
    }

    if (cur.cyclePhase === 'heating' && cur.powerOn && cur.faultState === 'none') {
      humTimerRef.current += dt;
      if (humTimerRef.current >= 0.55) {
        humTimerRef.current = 0;
        audioEngine.playFurnaceHumPulse(cur.temperatureC / 1200);
      }
    }

    if (furnaceGlowRef.current) {
      const heatRatio = Math.max(0, Math.min(1, (cur.temperatureC - 100) / 1000));
      const flicker =
        cur.cyclePhase === 'heating' || cur.cyclePhase === 'pouring'
          ? 0.85 + Math.sin(performance.now() * 0.018) * 0.2
          : 1;
      furnaceGlowRef.current.intensity = heatRatio * 4.5 * flicker;
    }

    if (beaconMatRef.current) {
      if (cur.faultState !== 'none') {
        const pulse = (Math.sin(performance.now() * 0.015) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.35 + pulse * 0.95;
      } else if (cur.cyclePhase === 'heating' || cur.cyclePhase === 'pouring') {
        beaconMatRef.current.emissiveIntensity = 0.9;
      } else if (cur.cyclePhase === 'ingots_ready') {
        const pulse = (Math.sin(performance.now() * 0.006) + 1) * 0.5;
        beaconMatRef.current.emissiveIntensity = 0.4 + pulse * 0.65;
      } else if (cur.powerOn) {
        beaconMatRef.current.emissiveIntensity = 0.45;
      } else {
        beaconMatRef.current.emissiveIntensity = 0.12;
      }
    }
  });

  const hatchHovered = hoveredTarget?.kind === 'foundry_hatch';
  const lockHovered = hoveredTarget?.kind === 'foundry_lock';
  const chargeHovered = hoveredTarget?.kind === 'foundry_charge';
  const panelHovered = hoveredTarget?.kind === 'foundry_panel';
  const estopHovered = hoveredTarget?.kind === 'foundry_estop';
  const pourHovered = hoveredTarget?.kind === 'foundry_pour';
  const mouldsHovered = hoveredTarget?.kind === 'foundry_moulds';
  const collectIngotsHovered = hoveredTarget?.kind === 'foundry_collect_ingots';
  const residueHovered = hoveredTarget?.kind === 'foundry_collect_residue';

  const beaconColor =
    foundry.faultState !== 'none'
      ? '#EF4444'
      : foundry.cyclePhase === 'ingots_ready'
        ? '#22C55E'
        : foundry.cyclePhase === 'heating' || foundry.cyclePhase === 'pouring'
          ? '#F97316'
          : foundry.powerOn
            ? '#38BDF8'
            : '#64748B';

  const heatRatio = Math.max(0, Math.min(1, (foundry.temperatureC - 120) / 1000));
  const streamGlowColor = foundry.stream === 'aluminum' ? '#FCD34D' : '#FF5A1F';
  const activeBatch = foundry.activeBatchOutput;

  // Determine mould color: glowing orange-yellow -> cooling dull orange -> finished copper/aluminum
  const mouldMetalColor =
    foundry.cyclePhase === 'pouring'
      ? '#FF6B2B'
      : foundry.cyclePhase === 'cooling'
        ? foundry.phaseProgress < 0.65
          ? '#EA580C'
          : '#9A3412'
        : activeBatch?.stream === 'aluminum'
          ? '#D8E2EC'
          : '#D97236';

  const mouldEmissive =
    foundry.cyclePhase === 'pouring'
      ? '#FF5500'
      : foundry.cyclePhase === 'cooling'
        ? '#C2410C'
        : '#000000';
  const mouldEmissiveIntensity =
    foundry.cyclePhase === 'pouring'
      ? 1.4
      : foundry.cyclePhase === 'cooling'
        ? Math.max(0, 1.1 * (1 - foundry.phaseProgress))
        : 0;

  return (
    <group name="foundry_station_root">
      {/* Concrete Slab Apron under Foundry Corridor */}
      <mesh
        position={[FOUNDRY_POS[0] - 1.8, 0.02, FOUNDRY_POS[2] + 0.6]}
        receiveShadow
        userData={{ dropSurface: true }}
      >
        <boxGeometry args={[7.6, 0.04, 10.4]} />
        <meshStandardMaterial
          map={concrete.map}
          normalMap={concrete.normalMap}
          roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
          roughness={1}
          metalness={0.04}
        />
      </mesh>

      {/* ================================================================ */}
      {/* 1. METAL CHARGING PAD & FORKLIFT CONTAINER STAGING               */}
      {/* ================================================================ */}
      <group
        position={FOUNDRY_CHARGE_PAD_POS}
        userData={{ interact: { kind: 'foundry_charge' } }}
      >
        <mesh
          position={[0, 0.04, 0]}
          receiveShadow
          userData={{ interact: { kind: 'foundry_charge' }, dropSurface: true }}
        >
          <boxGeometry args={[2.1, 0.08, 2.1]} />
          <meshStandardMaterial map={hazardTex} roughness={0.6} />
        </mesh>
        <mesh
          position={[0, 0.085, 0]}
          receiveShadow
          userData={{ interact: { kind: 'foundry_charge' }, dropSurface: true }}
        >
          <boxGeometry args={[1.75, 0.02, 1.75]} />
          <meshStandardMaterial
            color={chargeHovered ? '#F59E0B' : '#2C313A'}
            metalness={0.65}
            roughness={0.5}
          />
        </mesh>
        {/* Feedstock Wire-Basket Frame when staged items exist */}
        {stagedChargeCount > 0 && (
          <mesh
            position={[0, 0.34, 0]}
            castShadow
            userData={{ interact: { kind: 'foundry_charge' } }}
          >
            <boxGeometry args={[1.25, 0.48, 1.05]} />
            <meshStandardMaterial
              color="#1D4ED8"
              metalness={0.5}
              roughness={0.45}
              wireframe
            />
          </mesh>
        )}
      </group>

      {/* ================================================================ */}
      {/* 2. INDUSTRIAL MELTING FURNACE & EXHAUST HOOD                     */}
      {/* ================================================================ */}
      <group position={FOUNDRY_POS}>
        {/* Refractory Steel Base Plinth */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.4, 2.3]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#2b3037"
            metalness={0.7}
            roughness={0.6}
          />
        </mesh>

        {/* Cylindrical Induction Furnace Shell - heat-stained heavy steel */}
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.98, 1.55, 32]} />
          <meshStandardMaterial
            map={heat.map}
            normalMap={heat.normalMap}
            roughnessMap={heat.roughnessMap} metalnessMap={heat.metalnessMap} aoMap={heat.aoMap}
            metalness={0.72}
            roughness={0.55}
          />
        </mesh>
        {/* Riveted banding around the shell */}
        {[0.5, 1.78].map((bandY) => (
          <group key={bandY}>
            <mesh position={[0, bandY, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <torusGeometry args={[0.955, 0.028, 8, 40]} />
              <meshStandardMaterial
                map={steel.map}
                normalMap={steel.normalMap}
                color="#7a7470"
                metalness={0.8}
                roughness={0.55}
              />
            </mesh>
            {Array.from({ length: 20 }).map((_, i) => {
              const a = (i / 20) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.97, bandY, Math.sin(a) * 0.97]}
                  raycast={noRaycast}
                >
                  <sphereGeometry args={[0.022, 6, 5]} />
                  <meshStandardMaterial color="#8d8781" metalness={0.85} roughness={0.5} />
                </mesh>
              );
            })}
          </group>
        ))}
        {/* Hazard-striped base band */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[1.0, 1.02, 0.18, 32, 1, true]} />
          <meshStandardMaterial
            map={hazardTex}
            side={THREE.DoubleSide}
            metalness={0.35}
            roughness={0.62}
          />
        </mesh>
        {/* Service pipes running up the shell */}
        {[
          [0.66, 0.9, 0.62, 0.052],
          [0.82, 0.72, 0.4, 0.038],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[r, r, 1.5, 10]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#6d6a66"
              metalness={0.75}
              roughness={0.55}
            />
          </mesh>
        ))}
        {/* Pressure gauge on the shell */}
        <group position={[0.6, 1.45, 0.78]} rotation={[0, -0.5, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
            <meshStandardMaterial color="#2a2d30" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.03]} raycast={noRaycast}>
            <circleGeometry args={[0.072, 20]} />
            <meshStandardMaterial color="#d9d5c8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.012, 0.034]} rotation={[0, 0, 0.7]} raycast={noRaycast}>
            <boxGeometry args={[0.008, 0.06, 0.004]} />
            <meshStandardMaterial color="#8b1d1d" roughness={0.5} />
          </mesh>
        </group>

        {/* Structural Copper Induction Coil Bands */}
        {[0.72, 1.08, 1.44].map((yPos, idx) => (
          <mesh key={idx} position={[0, yPos, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <torusGeometry args={[0.95, 0.045, 10, 28]} />
            <meshStandardMaterial color="#B45309" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}

        {/* Interior Crucible Cavity + Molten Glow */}
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[0.68, 0.62, 1.35, 20]} />
          <meshStandardMaterial
            color="#431407"
            emissive={streamGlowColor}
            emissiveIntensity={heatRatio * 1.65}
            roughness={0.7}
          />
        </mesh>
        <pointLight
          ref={furnaceGlowRef}
          position={[0, 1.9, 0]}
          color={streamGlowColor}
          distance={8}
        />

        {/* Sight Glass Viewport facing West (toward player) */}
        <mesh position={[-0.93, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.06, 16]} />
          <meshStandardMaterial
            color="#111827"
            emissive={streamGlowColor}
            emissiveIntensity={0.15 + heatRatio * 1.9}
            roughness={0.2}
          />
        </mesh>

        {/* Animated Top Charging Hatch (Interactive) */}
        <group position={[0.72, 1.94, 0]} ref={hatchRef}>
          <mesh
            position={[-0.72, 0.06, 0]}
            castShadow
            userData={{ interact: { kind: 'foundry_hatch' } }}
          >
            <cylinderGeometry args={[0.82, 0.86, 0.14, 20]} />
            <meshStandardMaterial
              color={hatchHovered ? '#F59E0B' : '#475569'}
              metalness={0.75}
              roughness={0.38}
              emissive={hatchHovered ? '#78350F' : '#000000'}
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>

        {/* Mechanical Safety Interlock Latch */}
        <mesh
          ref={latchRef}
          position={[-0.58, 1.96, 0.84]}
          castShadow
          userData={{ interact: { kind: 'foundry_lock' } }}
        >
          <boxGeometry args={[0.38, 0.14, 0.14]} />
          <meshStandardMaterial
            color={foundry.doorLocked ? '#22C55E' : lockHovered ? '#FBBF24' : '#EF4444'}
            emissive={lockHovered ? '#F59E0B' : foundry.doorLocked ? '#14532D' : '#7F1D1D'}
            emissiveIntensity={lockHovered ? 0.85 : 0.35}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>

        {/* Overhead Exhaust Hood & Vent Stack */}
        <mesh position={[0, 3.05, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.42, 1.05, 0.65, 20]} />
          <meshStandardMaterial
            map={heat.map}
            normalMap={heat.normalMap}
            roughnessMap={heat.roughnessMap} metalnessMap={heat.metalnessMap} aoMap={heat.aoMap}
            color="#8b8b8d"
            metalness={0.65}
            roughness={0.6}
          />
        </mesh>
        <mesh position={[0, 4.1, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.36, 0.38, 1.6, 20]} />
          <meshStandardMaterial
            map={heat.map}
            normalMap={heat.normalMap}
            roughnessMap={heat.roughnessMap} metalnessMap={heat.metalnessMap} aoMap={heat.aoMap}
            color="#7e7f81"
            metalness={0.7}
            roughness={0.55}
          />
        </mesh>

        {/* Status Warning Beacon */}
        <mesh position={[0.68, 2.35, 0.68]} raycast={noRaycast}>
          <cylinderGeometry args={[0.09, 0.1, 0.18, 12]} />
          <meshStandardMaterial
            ref={beaconMatRef}
            color={beaconColor}
            emissive={beaconColor}
            emissiveIntensity={0.4}
          />
        </mesh>

        {/* ============================================================== */}
        {/* 3. OPERATOR CONTROL CABINET + DIGITAL TELEMETRY + E-STOP       */}
        {/* ============================================================== */}
        <group position={[-1.35, 0, 1.15]} rotation={[0, -0.55, 0]}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[0.96, 1.44, 0.36]} />
            <meshStandardMaterial color="#1E293B" metalness={0.55} roughness={0.48} />
          </mesh>
          <mesh
            position={[0, 1.14, 0.19]}
            userData={{ interact: { kind: 'foundry_panel' } }}
          >
            <planeGeometry args={[0.84, 0.32]} />
            <meshBasicMaterial map={panelDisplay.texture} />
          </mesh>
          <mesh
            position={[-0.2, 0.78, 0.19]}
            userData={{ interact: { kind: 'foundry_panel' } }}
          >
            <boxGeometry args={[0.38, 0.18, 0.06]} />
            <meshStandardMaterial
              color={panelHovered ? '#38BDF8' : '#0284C7'}
              emissive={panelHovered ? '#38BDF8' : '#0369A1'}
              emissiveIntensity={panelHovered ? 0.8 : 0.3}
            />
          </mesh>
          {/* Red Emergency Stop Button */}
          <mesh
            position={[0.24, 0.78, 0.21]}
            rotation={[Math.PI / 2, 0, 0]}
            userData={{ interact: { kind: 'foundry_estop' } }}
          >
            <cylinderGeometry args={[0.08, 0.085, 0.07, 16]} />
            <meshStandardMaterial
              color="#DC2626"
              emissive={estopHovered ? '#EF4444' : '#7F1D1D'}
              emissiveIntensity={estopHovered || foundry.faultState === 'estop' ? 1.0 : 0.35}
            />
          </mesh>
        </group>

        {/* ============================================================== */}
        {/* 4. MOLTEN POUR TROUGH & CASTING MOULD TABLE (-Z side)          */}
        {/* ============================================================== */}
        <group position={[0, 1.02, -1.02]} ref={spoutRef}>
          <mesh
            position={[0, 0, -0.35]}
            castShadow
            userData={{ interact: { kind: 'foundry_pour' } }}
          >
            <boxGeometry args={[0.34, 0.16, 0.78]} />
            <meshStandardMaterial
              color={pourHovered ? '#F97316' : '#374151'}
              metalness={0.75}
              roughness={0.42}
            />
          </mesh>
          {/* Active Pouring Molten Stream */}
          {foundry.cyclePhase === 'pouring' && (
            <mesh position={[0, -0.28, -0.74]}>
              <cylinderGeometry args={[0.045, 0.065, 0.56, 12]} />
              <meshStandardMaterial
                color={streamGlowColor}
                emissive={streamGlowColor}
                emissiveIntensity={2.2}
              />
            </mesh>
          )}
        </group>

        {/* Cast-Iron Ingot Mould Casting Table */}
        <group
          position={[0, 0, -1.78]}
          userData={{ interact: { kind: 'foundry_moulds' } }}
        >
          <mesh
            position={[0, 0.36, 0]}
            castShadow
            receiveShadow
            userData={{ interact: { kind: 'foundry_moulds' } }}
          >
            <boxGeometry args={[1.65, 0.72, 0.92]} />
            <meshStandardMaterial
              color={mouldsHovered ? '#475569' : '#262B33'}
              metalness={0.72}
              roughness={0.5}
            />
          </mesh>
          {/* 4 Visible Ingot Mould Cavities */}
          {[-0.52, -0.18, 0.18, 0.52].map((mx, idx) => {
            const filled =
              foundry.cyclePhase === 'pouring' ||
              foundry.cyclePhase === 'cooling' ||
              foundry.cyclePhase === 'ingots_ready';
            return (
              <group key={idx} position={[mx, 0.73, 0]}>
                <mesh userData={{ interact: { kind: 'foundry_moulds' } }}>
                  <boxGeometry args={[0.26, 0.08, 0.62]} />
                  <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.4} />
                </mesh>
                {filled && (
                  <mesh position={[0, 0.02, 0]}>
                    <boxGeometry args={[0.21, 0.07, 0.54]} />
                    <meshStandardMaterial
                      color={mouldMetalColor}
                      emissive={mouldEmissive}
                      emissiveIntensity={mouldEmissiveIntensity}
                      metalness={foundry.cyclePhase === 'ingots_ready' ? 0.92 : 0.3}
                      roughness={foundry.cyclePhase === 'ingots_ready' ? 0.22 : 0.45}
                    />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      </group>

      {/* ================================================================ */}
      {/* 5. COOLING & INGOT COLLECTION PALLET RACK (FORKLIFT COMPATIBLE)  */}
      {/* ================================================================ */}
      <group
        position={FOUNDRY_COOLING_RACK_POS}
        userData={{ interact: { kind: 'foundry_collect_ingots' } }}
      >
        <mesh
          position={[0, 0.07, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'foundry_collect_ingots' }, dropSurface: true }}
        >
          <boxGeometry args={[1.45, 0.14, 1.15]} />
          <meshStandardMaterial
            color={collectIngotsHovered ? '#D97706' : '#8B5A2B'}
            roughness={0.88}
          />
        </mesh>
        {/* Pallet Fork Slot Runners */}
        {[-0.45, 0, 0.45].map((px, idx) => (
          <mesh key={idx} position={[px, 0.02, 0]} castShadow>
            <boxGeometry args={[0.14, 0.04, 1.15]} />
            <meshStandardMaterial color="#6B4423" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* ================================================================ */}
      {/* 6. SLAG & DROSS RESIDUE COLLECTION DRUM                          */}
      {/* ================================================================ */}
      <group
        position={FOUNDRY_RESIDUE_POS}
        userData={{ interact: { kind: 'foundry_collect_residue' } }}
      >
        <mesh
          position={[0, 0.36, 0]}
          castShadow
          receiveShadow
          userData={{ interact: { kind: 'foundry_collect_residue' } }}
        >
          <cylinderGeometry args={[0.36, 0.34, 0.72, 16]} />
          <meshStandardMaterial
            color={residueHovered ? '#F59E0B' : '#3F3F46'}
            metalness={0.65}
            roughness={0.55}
          />
        </mesh>
        {foundry.uncollectedResidueKg >= 0.05 && (
          <mesh
            position={[0, 0.7, 0]}
            userData={{ interact: { kind: 'foundry_collect_residue' } }}
          >
            <cylinderGeometry args={[0.31, 0.31, 0.08, 12]} />
            <meshStandardMaterial color="#57534E" roughness={0.95} />
          </mesh>
        )}
      </group>
    </group>
  );
}
