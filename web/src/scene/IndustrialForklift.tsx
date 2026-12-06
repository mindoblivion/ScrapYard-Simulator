import { useEffect, useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { getCorrugatedTexture, getHazardStripeTexture } from './textures';
import { getBrushedSteelSet, getPaintedMetalSet, getTireSet } from './pbr';
import { noRaycast } from './interactPick';
import { useGfxTier } from './quality';

export function IndustrialForklift() {
  const gfxTier = useGfxTier();
  // Render-time reads are the few fields the JSX needs; per-frame motion is read
  // from the store inside useFrame, so driving does not re-render this tree.
  const engineRunning = useGameStore((s) => s.forklift.engineRunning);
  const strobeOn = useGameStore((s) => s.forklift.strobeOn);
  const headlightsOn = useGameStore((s) => s.forklift.headlightsOn);
  const carriedLoad = useGameStore((s) => s.forklift.carriedLoad);
  const brakeLightsOn = useGameStore((s) => s.forklift.speed < 0 || s.forklift.parkingBrake);
  const forklift = { engineRunning, strobeOn, headlightsOn, carriedLoad };
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);

  const forkliftGroupRef = useRef<THREE.Group>(null);
  const mastPivotRef = useRef<THREE.Group>(null);
  const forkCarriageRef = useRef<THREE.Group>(null);
  const leftSteerWheelRef = useRef<THREE.Group>(null);
  const rightSteerWheelRef = useRef<THREE.Group>(null);
  const strobeMeshRef = useRef<THREE.Mesh>(null);
  const strobeLightRef = useRef<THREE.PointLight>(null);
  const headlightRef = useRef<THREE.SpotLight>(null);
  const headlightTargetRef = useRef<THREE.Object3D>(null);

  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const corrugatedTex = useMemo(() => getCorrugatedTexture(), []);
  const painted = useMemo(() => getPaintedMetalSet(2, 2), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 1), []);
  const hoseGeos = useMemo(
    () =>
      [-0.2, 0.2].map((x) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 1.2, 0.02, 0.16),
          new THREE.Vector3(x, 0.35, 0.07),
          new THREE.Vector3(x * 0.98, 1.3, 0.085),
          new THREE.Vector3(x, 2.25, 0.07),
          new THREE.Vector3(x, 2.5, 0.05),
        ]);
        return new THREE.TubeGeometry(curve, 48, 0.016, 6, false);
      }),
    []
  );
  useEffect(() => () => hoseGeos.forEach((g) => g.dispose()), [hoseGeos]);
  useEffect(() => {
    if (headlightRef.current && headlightTargetRef.current) {
      headlightRef.current.target = headlightTargetRef.current;
    }
  }, [gfxTier]);
  const tire = useMemo(() => getTireSet(3, 1), []);

  const seatHovered = hoveredTarget?.kind === 'forklift_seat';
  const fuelHovered = hoveredTarget?.kind === 'forklift_fuel';

  useFrame((state, delta) => {
    const forklift = useGameStore.getState().forklift;
    // 1. Position and rotate main forklift body
    if (forkliftGroupRef.current) {
      forkliftGroupRef.current.position.set(
        forklift.position[0],
        forklift.position[1],
        forklift.position[2]
      );
      forkliftGroupRef.current.rotation.y = forklift.rotationY;
    }

    // 2. Mast Tilt (tilts around base hinge)
    if (mastPivotRef.current) {
      // Mast tilts forward (negative X rotation) or back (positive X rotation)
      mastPivotRef.current.rotation.x = forklift.mastTilt;
    }

    // 3. Fork Carriage Height (slides up/down the mast rails)
    if (forkCarriageRef.current) {
      forkCarriageRef.current.position.y = forklift.forkHeight;
    }

    // 4. Steer wheels rotation around vertical Y axis
    if (leftSteerWheelRef.current && rightSteerWheelRef.current) {
      leftSteerWheelRef.current.rotation.y = forklift.steerAngle;
      rightSteerWheelRef.current.rotation.y = forklift.steerAngle;
    }

    // 5. Amber strobe beacon rotation & pulse
    if (strobeMeshRef.current && forklift.strobeOn && forklift.engineRunning) {
      strobeMeshRef.current.rotation.y += delta * 12;
      const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 14);
      if (strobeLightRef.current) {
        strobeLightRef.current.intensity = 1.2 + pulse * 2.4;
      }
    } else if (strobeLightRef.current) {
      strobeLightRef.current.intensity = 0;
    }
  });

  return (
    <group ref={forkliftGroupRef} name="industrial_forklift" userData={{ keepShadows: true }}>
      {/* ============================================================ */}
      {/* 1. MAIN CHASSIS & COUNTERWEIGHT                             */}
      {/* ============================================================ */}
      {/* Heavy lower chassis frame */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.18, 0.38, 2.1]} />
        <meshStandardMaterial
          map={painted.map}
          normalMap={painted.normalMap}
          roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
          color="#c9760f"
          roughness={0.48}
          metalness={0.65}
        />
      </mesh>

      {/* Hazard side skirts */}
      <mesh position={[0.6, 0.32, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.04, 0.22, 1.95]} />
        <meshStandardMaterial map={hazardTex} roughness={0.6} />
      </mesh>
      <mesh position={[-0.6, 0.32, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.04, 0.22, 1.95]} />
        <meshStandardMaterial map={hazardTex} roughness={0.6} />
      </mesh>

      {/* Massive Curved Rear Cast-Iron Counterweight */}
      <group position={[0, 0.52, 1.05]}>
        <mesh castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.2, 0.58, 0.45]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#333c46"
            roughness={0.8}
            metalness={0.7}
          />
        </mesh>
        {/* Rounded rear bumper contour */}
        <mesh position={[0, 0, 0.23]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.6, 0.6, 0.56, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#252c34"
            roughness={0.85}
            metalness={0.75}
          />
        </mesh>
        {/* Recessed towing pin / coupler */}
        <mesh position={[0, -0.08, 0.38]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.04, 0.04, 0.22, 12]} />
          <meshStandardMaterial color="#4B5563" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* Tail / Brake lights */}
        <mesh position={[-0.45, 0.16, 0.24]} raycast={noRaycast}>
          <boxGeometry args={[0.16, 0.08, 0.04]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive="#DC2626"
            emissiveIntensity={brakeLightsOn ? 0.9 : 0.25}
          />
        </mesh>
        <mesh position={[0.45, 0.16, 0.24]} raycast={noRaycast}>
          <boxGeometry args={[0.16, 0.08, 0.04]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive="#DC2626"
            emissiveIntensity={brakeLightsOn ? 0.9 : 0.25}
          />
        </mesh>
      </group>

      {/* Engine Compartment Hood Cover (under/behind seat) */}
      <mesh position={[0, 0.72, 0.42]} castShadow raycast={noRaycast}>
        <boxGeometry args={[1.05, 0.32, 0.95]} />
        <meshStandardMaterial
          map={painted.map}
          normalMap={painted.normalMap}
          roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
          color="#a75a10"
          roughness={0.55}
          metalness={0.6}
        />
      </mesh>

      {/* Exhaust Stack with rain cap */}
      <group position={[-0.48, 1.35, 0.85]}>
        <mesh castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.045, 0.045, 1.25, 12]} />
          <meshStandardMaterial color="#374151" metalness={0.85} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow raycast={noRaycast}>
          <coneGeometry args={[0.065, 0.08, 12]} />
          <meshStandardMaterial color="#1F2937" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>

      {/* Diesel Fuel Port (Interactive Click Target) */}
      <group
        position={[-0.62, 0.65, 0.55]}
        userData={{ interact: { kind: 'forklift_fuel' } }}
      >
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 16]} />
          <meshStandardMaterial
            color={fuelHovered ? '#10B981' : '#059669'}
            emissive={fuelHovered ? '#059669' : '#047857'}
            emissiveIntensity={fuelHovered ? 0.8 : 0.25}
            metalness={0.5}
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* ============================================================ */}
      {/* 2. WHEELS & TIRES                                           */}
      {/* ============================================================ */}
      {/* Front Solid Drive Wheels (Fixed to chassis at +0.78m forward) */}
      {/* Left Front Wheel */}
      <group position={[-0.56, 0.38, -0.78]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow receiveShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.38, 0.38, 0.22, 24]} />
          <meshStandardMaterial
            map={tire.map}
            normalMap={tire.normalMap}
            roughnessMap={tire.roughnessMap} metalnessMap={tire.metalnessMap} aoMap={tire.aoMap}
            color="#c2c2c4"
            roughness={0.95}
            metalness={0.05}
          />
        </mesh>
        {/* Steel Rim */}
        <mesh castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.22, 0.22, 0.225, 16]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#9CA3AF"
            metalness={0.7}
            roughness={0.45}
          />
        </mesh>
        {/* Wheel Hub & Lugs */}
        <mesh position={[0, 0.12, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
          <meshStandardMaterial color="#374151" metalness={0.8} />
        </mesh>
      </group>

      {/* Right Front Wheel */}
      <group position={[0.56, 0.38, -0.78]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh castShadow receiveShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.38, 0.38, 0.22, 24]} />
          <meshStandardMaterial
            map={tire.map}
            normalMap={tire.normalMap}
            roughnessMap={tire.roughnessMap} metalnessMap={tire.metalnessMap} aoMap={tire.aoMap}
            color="#c2c2c4"
            roughness={0.95}
            metalness={0.05}
          />
        </mesh>
        {/* Steel Rim */}
        <mesh castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.22, 0.22, 0.225, 16]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#9CA3AF"
            metalness={0.7}
            roughness={0.45}
          />
        </mesh>
        {/* Wheel Hub */}
        <mesh position={[0, 0.12, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
          <meshStandardMaterial color="#374151" metalness={0.8} />
        </mesh>
      </group>

      {/* Rear Steer Wheels (Mounted on steering knuckles at -0.77m rear) */}
      {/* Left Rear Steer Assembly */}
      <group ref={leftSteerWheelRef} position={[-0.52, 0.32, 0.77]}>
        <group rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.32, 0.32, 0.18, 20]} />
            <meshStandardMaterial
              map={tire.map}
              normalMap={tire.normalMap}
              roughnessMap={tire.roughnessMap} metalnessMap={tire.metalnessMap} aoMap={tire.aoMap}
              color="#c2c2c4"
              roughness={0.95}
              metalness={0.05}
            />
          </mesh>
          <mesh castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.18, 0.18, 0.185, 16]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#9CA3AF"
              metalness={0.7}
              roughness={0.45}
            />
          </mesh>
        </group>
      </group>

      {/* Right Rear Steer Assembly */}
      <group ref={rightSteerWheelRef} position={[0.52, 0.32, 0.77]}>
        <group rotation={[0, 0, -Math.PI / 2]}>
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.32, 0.32, 0.18, 20]} />
            <meshStandardMaterial
              map={tire.map}
              normalMap={tire.normalMap}
              roughnessMap={tire.roughnessMap} metalnessMap={tire.metalnessMap} aoMap={tire.aoMap}
              color="#c2c2c4"
              roughness={0.95}
              metalness={0.05}
            />
          </mesh>
          <mesh castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.18, 0.18, 0.185, 16]} />
            <meshStandardMaterial
              map={steel.map}
              normalMap={steel.normalMap}
              roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
              color="#9CA3AF"
              metalness={0.7}
              roughness={0.45}
            />
          </mesh>
        </group>
      </group>

      {/* ============================================================ */}
      {/* 3. OPERATOR CAB, SEAT & ROPS OVERHEAD CAGE                  */}
      {/* ============================================================ */}
      {/* Operator floorboard and anti-slip tread */}
      <mesh position={[0, 0.63, -0.15]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.92, 0.05, 0.75]} />
        <meshStandardMaterial color="#1F2937" roughness={0.95} />
      </mesh>

      {/* Foot Pedals (Throttle, Inching/Brake) */}
      <mesh position={[0.22, 0.7, -0.42]} rotation={[0.4, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.08, 0.14, 0.02]} />
        <meshStandardMaterial color="#374151" metalness={0.8} />
      </mesh>
      <mesh position={[-0.15, 0.7, -0.42]} rotation={[0.4, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.12, 0.14, 0.02]} />
        <meshStandardMaterial color="#374151" metalness={0.8} />
      </mesh>

      {/* Operator Suspension Seat (Interactive Click Target to Mount) */}
      <group
        position={[0, 0.88, 0.08]}
        userData={{ interact: { kind: 'forklift_seat' } }}
      >
        {/* Seat cushion */}
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.12, 0.44]} />
          <meshStandardMaterial
            color={seatHovered ? '#3B82F6' : '#111827'}
            emissive={seatHovered ? '#1D4ED8' : '#000000'}
            emissiveIntensity={seatHovered ? 0.6 : 0}
            roughness={0.7}
          />
        </mesh>
        {/* High backrest */}
        <mesh position={[0, 0.32, 0.2]} castShadow>
          <boxGeometry args={[0.44, 0.54, 0.1]} />
          <meshStandardMaterial
            color={seatHovered ? '#3B82F6' : '#111827'}
            emissive={seatHovered ? '#1D4ED8' : '#000000'}
            emissiveIntensity={seatHovered ? 0.6 : 0}
            roughness={0.7}
          />
        </mesh>
      </group>

      {/* Steering Column & Wheel with Spinner Knob */}
      <group position={[0, 0.88, -0.42]}>
        {/* Column */}
        <mesh position={[0, 0.15, 0]} rotation={[-0.35, 0, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.038, 0.038, 0.42, 12]} />
          <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Steering Wheel */}
        <group position={[0, 0.32, 0.07]} rotation={[-0.35, 0, 0]}>
          <mesh castShadow raycast={noRaycast}>
            <torusGeometry args={[0.18, 0.022, 12, 24]} />
            <meshStandardMaterial color="#111827" roughness={0.9} />
          </mesh>
          {/* Wheel Spokes */}
          <mesh position={[0, 0, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.34, 0.018, 0.03]} />
            <meshStandardMaterial color="#4B5563" metalness={0.8} />
          </mesh>
          {/* Suicide / Spinner Knob */}
          <mesh position={[-0.14, 0.03, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.024, 0.024, 0.05, 12]} />
            <meshStandardMaterial color="#2563EB" roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* Hydraulic Control Levers (Lift, Tilt, Auxiliary) */}
      <group position={[0.32, 0.98, -0.32]}>
        <mesh position={[0, 0.08, 0]} rotation={[-0.15, 0, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.009, 0.009, 0.22, 8]} />
          <meshStandardMaterial color="#9CA3AF" metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.19, -0.02]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial color="#EF4444" roughness={0.3} />
        </mesh>
        <mesh position={[0.05, 0.08, 0]} rotation={[0.05, 0, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.009, 0.009, 0.22, 8]} />
          <meshStandardMaterial color="#9CA3AF" metalness={0.9} />
        </mesh>
        <mesh position={[0.05, 0.19, 0.01]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial color="#3B82F6" roughness={0.3} />
        </mesh>
      </group>

      {/* Dashboard display panel */}
      <mesh position={[0, 0.92, -0.46]} rotation={[-0.45, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.42, 0.18, 0.03]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive="#1E293B"
          emissiveIntensity={forklift.engineRunning ? 0.6 : 0.1}
        />
      </mesh>

      {/* ROPS Overhead Safety Cage */}
      <group position={[0, 0, 0]}>
        {/* Front-left upright */}
        <mesh position={[-0.52, 1.45, -0.45]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.065, 1.62, 0.065]} />
          <meshStandardMaterial color="#1F2937" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Front-right upright */}
        <mesh position={[0.52, 1.45, -0.45]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.065, 1.62, 0.065]} />
          <meshStandardMaterial color="#1F2937" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Rear-left upright */}
        <mesh position={[-0.52, 1.45, 0.65]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.065, 1.62, 0.065]} />
          <meshStandardMaterial color="#1F2937" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Rear-right upright */}
        <mesh position={[0.52, 1.45, 0.65]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.065, 1.62, 0.065]} />
          <meshStandardMaterial color="#1F2937" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Overhead safety roof guard grid */}
        <mesh position={[0, 2.26, 0.1]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.12, 0.05, 1.2]} />
          <meshStandardMaterial
            color="#111827"
            metalness={0.8}
            roughness={0.4}
            wireframe={false}
          />
        </mesh>
        {/* Roof protective cross bars */}
        {[-0.35, -0.15, 0.05, 0.25, 0.45].map((zOffset) => (
          <mesh key={zOffset} position={[0, 2.28, zOffset]} castShadow raycast={noRaycast}>
            <boxGeometry args={[1.08, 0.03, 0.04]} />
            <meshStandardMaterial color="#374151" metalness={0.85} />
          </mesh>
        ))}

        {/* Amber Flashing Strobe Beacon on rear roof */}
        <group position={[0, 2.38, 0.62]}>
          <mesh castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
            <meshStandardMaterial color="#1F2937" metalness={0.9} />
          </mesh>
          <mesh ref={strobeMeshRef} position={[0, 0.06, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.055, 0.065, 0.1, 16]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#F59E0B"
              emissiveIntensity={forklift.strobeOn && forklift.engineRunning ? 1.4 : 0.2}
              transparent
              opacity={0.88}
              roughness={0.2}
            />
          </mesh>
          {gfxTier !== 'low' && (
            <pointLight
              ref={strobeLightRef}
              color="#F59E0B"
              distance={10}
              decay={2}
              position={[0, 0.08, 0]}
            />
          )}
        </group>
      </group>

      {/* ============================================================ */}
      {/* 4. DUAL-STAGE VERTICAL HYDRAULIC MAST & CYLINDERS            */}
      {/* ============================================================ */}
      {/* Mast pivots at front axle base (Z = -0.98m) */}
      <group ref={mastPivotRef} position={[0, 0.45, -0.98]}>
        {/* Dual outer vertical I-beam steel rails */}
        <mesh position={[-0.42, 1.35, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[0.09, 2.7, 0.12]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap}
            metalnessMap={painted.metalnessMap}
            aoMap={painted.aoMap}
            color="#3a4048"
            metalness={1}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[0.42, 1.35, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[0.09, 2.7, 0.12]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap}
            metalnessMap={painted.metalnessMap}
            aoMap={painted.aoMap}
            color="#3a4048"
            metalness={1}
            roughness={0.9}
          />
        </mesh>
        {/* Mast top cross member */}
        <mesh position={[0, 2.68, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.93, 0.08, 0.12]} />
          <meshStandardMaterial color="#374151" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Central hydraulic lift cylinder */}
        <mesh position={[0, 1.25, -0.02]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.045, 0.045, 2.3, 16]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.95} roughness={0.15} />
        </mesh>

        {/* Hydraulic hoses running up the mast (decorative, never raycast) */}
        {hoseGeos.map((g, i) => (
          <mesh key={`hose${i}`} geometry={g} castShadow raycast={noRaycast}>
            <meshStandardMaterial color="#121314" roughness={0.55} metalness={0} />
          </mesh>
        ))}
        {[-0.2, 0.2].map((x) => (
          <mesh key={`fit${x}`} position={[x, 2.52, 0.05]} raycast={noRaycast}>
            <cylinderGeometry args={[0.022, 0.022, 0.05, 8]} />
            <meshStandardMaterial color="#b8a25a" metalness={0.9} roughness={0.35} />
          </mesh>
        ))}

        {/* Parented headlight target so beam tracks mast yaw/tilt smoothly */}
        <object3D ref={headlightTargetRef} position={[0, -0.45, -7]} />

        {/* Dual LED Work Headlights on mast uprights */}
        <group position={[-0.45, 1.85, -0.09]}>
          <mesh castShadow raycast={noRaycast}>
            <boxGeometry args={[0.09, 0.09, 0.06]} />
            <meshStandardMaterial color="#1F2937" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, -0.035]} raycast={noRaycast}>
            <planeGeometry args={[0.08, 0.08]} />
            <meshStandardMaterial
              color="#F8FAFC"
              emissive="#F8FAFC"
              emissiveIntensity={forklift.headlightsOn && forklift.engineRunning ? 1.8 : 0.1}
            />
          </mesh>
          {gfxTier !== 'low' && (
            <spotLight
              ref={headlightRef}
              color="#F8FAFC"
              intensity={forklift.headlightsOn && forklift.engineRunning ? 2.8 : 0}
              distance={16}
              angle={Math.PI / 4}
              penumbra={0.4}
              position={[0.45, 0, -0.05]}
            />
          )}
        </group>
        <group position={[0.45, 1.85, -0.09]}>
          <mesh castShadow raycast={noRaycast}>
            <boxGeometry args={[0.09, 0.09, 0.06]} />
            <meshStandardMaterial color="#1F2937" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, -0.035]} raycast={noRaycast}>
            <planeGeometry args={[0.08, 0.08]} />
            <meshStandardMaterial
              color="#F8FAFC"
              emissive="#F8FAFC"
              emissiveIntensity={forklift.headlightsOn && forklift.engineRunning ? 1.8 : 0.1}
            />
          </mesh>
        </group>

        {/* ============================================================ */}
        {/* 5. MOVING FORK CARRIAGE & FORGED STEEL FORKS                 */}
        {/* ============================================================ */}
        <group ref={forkCarriageRef} position={[0, 0.08, -0.08]}>
          {/* Sliding horizontal carriage plate */}
          <mesh position={[0, 0.32, -0.04]} castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.92, 0.65, 0.05]} />
            <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Heavy load backrest safety grid */}
          <group position={[0, 0.95, -0.04]}>
            <mesh castShadow raycast={noRaycast}>
              <boxGeometry args={[0.88, 0.65, 0.03]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} wireframe />
            </mesh>
          </group>

          {/* Left Forged Steel Fork */}
          <group position={[-0.32, 0, -0.05]}>
            {/* Vertical shank */}
            <mesh position={[0, 0.32, 0]} castShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.64, 0.05]} />
              <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.3} />
            </mesh>
            {/* Horizontal blade extending forward (1.15m long) */}
            <mesh position={[0, 0.025, -0.58]} castShadow receiveShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.05, 1.15]} />
              <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.3} />
            </mesh>
            {/* Tapered fork tip */}
            <mesh position={[0, 0.015, -1.18]} castShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.03, 0.08]} />
              <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>

          {/* Right Forged Steel Fork */}
          <group position={[0.32, 0, -0.05]}>
            {/* Vertical shank */}
            <mesh position={[0, 0.32, 0]} castShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.64, 0.05]} />
              <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.3} />
            </mesh>
            {/* Horizontal blade */}
            <mesh position={[0, 0.025, -0.58]} castShadow receiveShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.05, 1.15]} />
              <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.3} />
            </mesh>
            {/* Tapered fork tip */}
            <mesh position={[0, 0.015, -1.18]} castShadow raycast={noRaycast}>
              <boxGeometry args={[0.12, 0.03, 0.08]} />
              <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>

          {/* ============================================================ */}
          {/* 6. CARRIED LOAD ON FORKS (PALLET / CUBE / CONTAINER)         */}
          {/* ============================================================ */}
          {forklift.carriedLoad && (
            <group position={[0, 0.06, -0.62]}>
              {forklift.carriedLoad.loadType === 'pallet_bales' && (
                <group>
                  {/* Heavy Timber Pallet */}
                  <mesh position={[0, 0.06, 0]} castShadow receiveShadow raycast={noRaycast}>
                    <boxGeometry args={[1.2, 0.12, 1.0]} />
                    <meshStandardMaterial color="#8B5A2B" roughness={0.9} />
                  </mesh>
                  {/* Stacked Aluminum Bales on Pallet */}
                  <group position={[0, 0.45, 0]}>
                    <mesh castShadow receiveShadow raycast={noRaycast}>
                      <boxGeometry args={[0.95, 0.65, 0.85]} />
                      <meshStandardMaterial
                        color="#94A3B8"
                        metalness={0.7}
                        roughness={0.35}
                      />
                    </mesh>
                    {/* Metal Strapping Bands */}
                    <mesh position={[0, 0, 0]} raycast={noRaycast}>
                      <boxGeometry args={[0.97, 0.67, 0.04]} />
                      <meshStandardMaterial color="#1E293B" metalness={0.9} roughness={0.2} />
                    </mesh>
                  </group>
                </group>
              )}

              {forklift.carriedLoad.loadType === 'crushed_cube' && (
                <group position={[0, 0.28, 0]}>
                  {/* Compacted Crushed Vehicle Shell Cube */}
                  <mesh castShadow receiveShadow raycast={noRaycast}>
                    <boxGeometry args={[1.4, 0.52, 0.95]} />
                    <meshStandardMaterial
                      map={corrugatedTex}
                      color="#64748B"
                      metalness={0.8}
                      roughness={0.55}
                    />
                  </mesh>
                  {/* Heavy Steel Retention Straps */}
                  <mesh position={[-0.45, 0, 0]} raycast={noRaycast}>
                    <boxGeometry args={[0.06, 0.54, 0.97]} />
                    <meshStandardMaterial color="#1E293B" metalness={0.9} roughness={0.2} />
                  </mesh>
                  <mesh position={[0.45, 0, 0]} raycast={noRaycast}>
                    <boxGeometry args={[0.06, 0.54, 0.97]} />
                    <meshStandardMaterial color="#1E293B" metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
              )}

              {forklift.carriedLoad.loadType === 'scrap_container' && (
                <group position={[0, 0.35, 0]}>
                  <mesh castShadow receiveShadow raycast={noRaycast}>
                    <boxGeometry args={[1.15, 0.65, 0.92]} />
                    <meshStandardMaterial color="#2563EB" metalness={0.65} roughness={0.4} />
                  </mesh>
                </group>
              )}

              {forklift.carriedLoad.loadType === 'ingot_pallet' && (
                <group>
                  <mesh position={[0, 0.06, 0]} castShadow receiveShadow raycast={noRaycast}>
                    <boxGeometry args={[1.2, 0.12, 1.0]} />
                    <meshStandardMaterial color="#8B5A2B" roughness={0.9} />
                  </mesh>
                  {[-0.28, 0.28].map((ix, idx) => (
                    <mesh key={idx} position={[ix, 0.2, 0]} castShadow receiveShadow raycast={noRaycast}>
                      <boxGeometry args={[0.38, 0.16, 0.72]} />
                      <meshStandardMaterial
                        color={
                          forklift.carriedLoad?.ingotStream === 'copper'
                            ? '#D97236'
                            : '#D8E2EC'
                        }
                        metalness={0.94}
                        roughness={0.2}
                      />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
