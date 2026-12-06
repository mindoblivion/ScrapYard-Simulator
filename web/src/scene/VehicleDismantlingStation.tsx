import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, type InteractTarget, simSpeed } from '../sim/store';
import { VEHICLE_CALL_POST_POS } from '../sim/yardLayout';
import {
  DISMANTLING_BAY_POS,
  FLUID_STATION_POS,
  PARTS_RACK_POS,
  SHELL_STAGING_POS,
  VEHICLE_INTAKE_POS,
  VEHICLE_SELLER_POS,
  type VehicleComponentId,
  type VehicleInspectionZoneId,
  type VehicleState,
  vehicleVariantOf,
} from '../sim/vehicles';
import { getHazardStripeTexture } from './textures';
import { getBrushedSteelSet, getConcreteSet, getPaintedMetalSet } from './pbr';
import { HumanModel } from './humans/HumanModel';
import { appearanceForNpc } from '../sim/characterAppearance';
import { noRaycast } from './interactPick';
import { useGfxTier } from './quality';

function CrestlineSedanMesh({
  vehicle,
  interactive,
  hoveredTarget,
  activeComponentId,
}: {
  vehicle: VehicleState;
  interactive: boolean;
  hoveredTarget: InteractTarget | null;
  activeComponentId: VehicleComponentId | null;
}) {
  const hoodPivotRef = useRef<THREE.Group>(null);
  const pulseRef = useRef(0);

  useFrame((_, delta) => {
    pulseRef.current += delta * 9;
    if (hoodPivotRef.current) {
      const targetRot = vehicle.hoodOpen ? 0.72 : 0;
      hoodPivotRef.current.rotation.z +=
        (targetRot - hoodPivotRef.current.rotation.z) * Math.min(1, delta * 9);
    }
  });

  const isPresent = (id: VehicleComponentId) => {
    const c = vehicle.components.find((comp) => comp.id === id);
    return Boolean(c && c.present && !c.removed);
  };

  const makeInteract = (
    zone: VehicleInspectionZoneId,
    componentId?: VehicleComponentId
  ): Record<string, unknown> => {
    if (!interactive) return {};
    if (vehicle.owner === 'seller_offer') {
      return { interact: { kind: 'vehicle_inspect', vehicleId: vehicle.id, zone } };
    }
    if (vehicle.location === 'dismantling_bay' && componentId && isPresent(componentId)) {
      return {
        interact: { kind: 'vehicle_part', vehicleId: vehicle.id, componentId },
      };
    }
    return { interact: { kind: 'vehicle_body', vehicleId: vehicle.id } };
  };

  const isPartEmissive = (
    zone: VehicleInspectionZoneId,
    componentId?: VehicleComponentId
  ): { color: string; intensity: number } => {
    if (componentId && activeComponentId === componentId) {
      return { color: '#F59E0B', intensity: 0.75 };
    }
    if (
      hoveredTarget?.kind === 'vehicle_part' &&
      componentId &&
      hoveredTarget.componentId === componentId
    ) {
      return { color: '#FBBF24', intensity: 0.55 };
    }
    if (
      hoveredTarget?.kind === 'vehicle_inspect' &&
      hoveredTarget.zone === zone
    ) {
      return { color: '#38BDF8', intensity: 0.45 };
    }
    if (hoveredTarget?.kind === 'vehicle_body') {
      return { color: '#F59E0B', intensity: 0.22 };
    }
    return { color: '#000000', intensity: 0 };
  };

  const hasWheelFL = isPresent('wheel_fl');
  const hasWheelFR = isPresent('wheel_fr');
  const hasWheelRL = isPresent('wheel_rl');
  const hasWheelRR = isPresent('wheel_rr');
  const allWheelsOff = !hasWheelFL && !hasWheelFR && !hasWheelRL && !hasWheelRR;

  const hasTrim = isPresent('exterior_trim');
  const hasSteelDoors = isPresent('steel_body');
  const hasCrashBar = isPresent('aluminum_parts');
  const hasBattery = isPresent('battery');
  const hasRadiator = isPresent('radiator');
  const hasEngine = isPresent('engine');
  const hasAlternator = isPresent('alternator');
  const hasStarter = isPresent('starter');
  const hasTrans = isPresent('transmission');
  const hasCat = isPresent('catalytic_converter');
  const hasWiring = isPresent('copper_wiring');

  const bodyLiftY = allWheelsOff ? 0.14 : 0.34;
  const passiveRaycast = interactive ? undefined : noRaycast;
  const chassisEm = isPartEmissive('damage');
  const doorEm = isPartEmissive('damage', 'steel_body');
  const trimEm = isPartEmissive('exterior', 'exterior_trim');
  const crashEm = isPartEmissive('damage', 'aluminum_parts');

  return (
    <group position={vehicle.position} rotation={[0, vehicle.rotationY, 0]} scale={vehicleVariantOf(vehicle).meshScale}>
      {/* Jack Stands visible in dismantling bay when wheels are removed */}
      {vehicle.location === 'dismantling_bay' && allWheelsOff && (
        <group>
          {[
            [1.0, -0.62],
            [1.0, 0.62],
            [-1.0, -0.62],
            [-1.0, 0.62],
          ].map(([jx, jz], idx) => (
            <mesh key={idx} position={[jx, 0.14, jz]} castShadow raycast={noRaycast}>
              <cylinderGeometry args={[0.06, 0.1, 0.26, 8]} />
              <meshStandardMaterial color="#EA580C" metalness={0.5} roughness={0.45} />
            </mesh>
          ))}
        </group>
      )}

      {/* Unibody Frame & Undercarriage Rail */}
      <group position={[0, bodyLiftY, 0]}>
        <mesh
          position={[0, 0.06, 0]}
          castShadow
          receiveShadow
          raycast={passiveRaycast}
          userData={makeInteract('damage')}
        >
          <boxGeometry args={[3.36, 0.14, 1.46]} />
          <meshStandardMaterial
            color="#262C33"
            metalness={0.68}
            roughness={0.58}
            emissive={chassisEm.color}
            emissiveIntensity={chassisEm.intensity}
          />
        </mesh>

        {/* Stripped Unibody Pillars & Roof Structure (always remains with shell) */}
        <mesh
          position={[-0.18, 0.88, 0]}
          castShadow
          raycast={passiveRaycast}
          userData={makeInteract('exterior')}
        >
          <boxGeometry args={[1.55, 0.09, 1.38]} />
          <meshStandardMaterial
            color={vehicle.paintColor}
            metalness={0.45}
            roughness={0.58 + vehicle.rustFactor * 0.25}
            emissive={chassisEm.color}
            emissiveIntensity={chassisEm.intensity}
          />
        </mesh>
        {/* A / B / C Cabin Pillars */}
        {[
          [0.52, -0.64, -0.35],
          [0.52, 0.64, -0.35],
          [-0.18, -0.65, 0],
          [-0.18, 0.65, 0],
          [-0.92, -0.64, 0.3],
          [-0.92, 0.64, 0.3],
        ].map(([px, pz, tilt], idx) => (
          <mesh
            key={idx}
            position={[px, 0.62, pz]}
            rotation={[0, 0, tilt]}
            castShadow
            raycast={passiveRaycast}
            userData={makeInteract('exterior')}
          >
            <boxGeometry args={[0.09, 0.56, 0.08]} />
            <meshStandardMaterial color={vehicle.paintColor} roughness={0.65} />
          </mesh>
        ))}

        {/* Interior Seats + Copper Wiring Loom Indicator */}
        <mesh
          position={[-0.22, 0.34, 0]}
          castShadow
          raycast={passiveRaycast}
          userData={makeInteract('interior', 'copper_wiring')}
        >
          <boxGeometry args={[1.25, 0.28, 1.15]} />
          <meshStandardMaterial
            color="#374151"
            roughness={0.88}
            emissive={isPartEmissive('interior', 'copper_wiring').color}
            emissiveIntensity={isPartEmissive('interior', 'copper_wiring').intensity}
          />
        </mesh>
        {hasWiring && (
          <mesh
            position={[0.42, 0.42, 0]}
            castShadow
            userData={makeInteract('interior', 'copper_wiring')}
          >
            <boxGeometry args={[0.24, 0.14, 1.12]} />
            <meshStandardMaterial
              color="#B45309"
              metalness={0.4}
              roughness={0.55}
              emissive={isPartEmissive('interior', 'copper_wiring').color}
              emissiveIntensity={isPartEmissive('interior', 'copper_wiring').intensity}
            />
          </mesh>
        )}

        {/* Rear Trunk & Quarter Fenders (Stage C steel_body) */}
        {hasSteelDoors && (
          <group userData={makeInteract('damage', 'steel_body')}>
            {/* Side Doors & Fenders */}
            {[-0.72, 0.72].map((sz, i) => (
              <mesh
                key={i}
                position={[-0.22, 0.32, sz]}
                castShadow
                receiveShadow
                userData={makeInteract('damage', 'steel_body')}
              >
                <boxGeometry args={[2.0, 0.44, 0.08]} />
                <meshStandardMaterial
                  color={vehicle.paintColor}
                  metalness={0.48}
                  roughness={0.5 + vehicle.rustFactor * 0.25}
                  emissive={doorEm.color}
                  emissiveIntensity={doorEm.intensity}
                />
              </mesh>
            ))}
            {/* Rear Trunk Deck */}
            <mesh
              position={[-1.25, 0.34, 0]}
              castShadow
              userData={makeInteract('damage', 'steel_body')}
            >
              <boxGeometry args={[0.85, 0.42, 1.44]} />
              <meshStandardMaterial
                color={vehicle.paintColor}
                metalness={0.48}
                roughness={0.55 + vehicle.rustFactor * 0.25}
                emissive={doorEm.color}
                emissiveIntensity={doorEm.intensity}
              />
            </mesh>
            {/* Front Fenders Flanking Engine Bay */}
            {[-0.71, 0.71].map((sz, i) => (
              <mesh
                key={i}
                position={[1.15, 0.32, sz]}
                castShadow
                userData={makeInteract('exterior', 'exterior_trim')}
              >
                <boxGeometry args={[0.98, 0.4, 0.08]} />
                <meshStandardMaterial
                  color={vehicle.paintColor}
                  metalness={0.45}
                  roughness={0.55 + vehicle.rustFactor * 0.25}
                  emissive={trimEm.color}
                  emissiveIntensity={trimEm.intensity}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Aluminum Crash Bar & Brackets (Front + Rear Bumpers, Stage C aluminum_parts) */}
        {hasCrashBar && (
          <group userData={makeInteract('damage', 'aluminum_parts')}>
            <mesh
              position={[1.72, 0.16, 0]}
              castShadow
              userData={makeInteract('damage', 'aluminum_parts')}
            >
              <boxGeometry args={[0.16, 0.22, 1.48]} />
              <meshStandardMaterial
                color="#1F2937"
                roughness={0.65}
                emissive={crashEm.color}
                emissiveIntensity={crashEm.intensity}
              />
            </mesh>
            <mesh
              position={[-1.72, 0.16, 0]}
              castShadow
              userData={makeInteract('damage', 'aluminum_parts')}
            >
              <boxGeometry args={[0.16, 0.22, 1.48]} />
              <meshStandardMaterial
                color="#1F2937"
                roughness={0.65}
                emissive={crashEm.color}
                emissiveIntensity={crashEm.intensity}
              />
            </mesh>
          </group>
        )}

        {/* Hinged Aluminum Hood & Exterior Trim (Stage A exterior_trim) */}
        {hasTrim && (
          <group
            ref={hoodPivotRef}
            position={[0.68, 0.52, 0]}
            userData={makeInteract('exterior', 'exterior_trim')}
          >
            <mesh
              position={[0.48, 0, 0]}
              castShadow
              userData={makeInteract('exterior', 'exterior_trim')}
            >
              <boxGeometry args={[0.98, 0.06, 1.38]} />
              <meshStandardMaterial
                color={vehicle.paintColor}
                metalness={0.52}
                roughness={0.48 + vehicle.rustFactor * 0.25}
                emissive={trimEm.color}
                emissiveIntensity={trimEm.intensity}
              />
            </mesh>
          </group>
        )}

        {/* Engine Bay Cavity & Removable Drivetrain Components */}
        <mesh position={[1.15, 0.14, 0]} raycast={passiveRaycast} userData={makeInteract('engine')}>
          <boxGeometry args={[0.92, 0.04, 1.24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>

        {hasBattery && (
          <mesh
            position={[1.32, 0.28, 0.44]}
            castShadow
            userData={makeInteract('engine', 'battery')}
          >
            <boxGeometry args={[0.26, 0.2, 0.18]} />
            <meshStandardMaterial
              color="#1E293B"
              roughness={0.5}
              emissive={isPartEmissive('engine', 'battery').color}
              emissiveIntensity={isPartEmissive('engine', 'battery').intensity}
            />
          </mesh>
        )}

        {hasRadiator && (
          <mesh
            position={[1.54, 0.28, 0]}
            castShadow
            userData={makeInteract('engine', 'radiator')}
          >
            <boxGeometry args={[0.08, 0.28, 0.94]} />
            <meshStandardMaterial
              color="#94A3B8"
              metalness={0.85}
              roughness={0.35}
              emissive={isPartEmissive('engine', 'radiator').color}
              emissiveIntensity={isPartEmissive('engine', 'radiator').intensity}
            />
          </mesh>
        )}

        {hasEngine && (
          <group
            position={[1.12, 0.28, -0.02]}
            userData={makeInteract('engine', 'engine')}
          >
            <mesh castShadow userData={makeInteract('engine', 'engine')}>
              <boxGeometry args={[0.42, 0.26, 0.36]} />
              <meshStandardMaterial
                color="#4B5563"
                metalness={0.72}
                roughness={0.52}
                emissive={isPartEmissive('engine', 'engine').color}
                emissiveIntensity={isPartEmissive('engine', 'engine').intensity}
              />
            </mesh>
            <mesh
              position={[0, 0.16, 0]}
              userData={makeInteract('engine', 'engine')}
            >
              <boxGeometry args={[0.38, 0.06, 0.22]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        )}

        {hasAlternator && (
          <mesh
            position={[1.22, 0.34, -0.34]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            userData={makeInteract('engine', 'alternator')}
          >
            <cylinderGeometry args={[0.085, 0.085, 0.16, 10]} />
            <meshStandardMaterial
              color="#D97736"
              metalness={0.85}
              roughness={0.3}
              emissive={isPartEmissive('engine', 'alternator').color}
              emissiveIntensity={isPartEmissive('engine', 'alternator').intensity}
            />
          </mesh>
        )}

        {hasStarter && (
          <mesh
            position={[0.92, 0.24, -0.28]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            userData={makeInteract('engine', 'starter')}
          >
            <cylinderGeometry args={[0.065, 0.065, 0.22, 10]} />
            <meshStandardMaterial
              color="#64748B"
              metalness={0.75}
              roughness={0.4}
              emissive={isPartEmissive('engine', 'starter').color}
              emissiveIntensity={isPartEmissive('engine', 'starter').intensity}
            />
          </mesh>
        )}

        {/* Undercarriage Transmission & Catalytic Converter */}
        {hasTrans && (
          <mesh
            position={[0.58, 0.02, 0]}
            rotation={[0, 0, Math.PI / 2]}
            userData={makeInteract('completeness', 'transmission')}
          >
            <cylinderGeometry args={[0.14, 0.17, 0.44, 10]} />
            <meshStandardMaterial
              color="#94A3B8"
              metalness={0.78}
              roughness={0.4}
              emissive={isPartEmissive('completeness', 'transmission').color}
              emissiveIntensity={isPartEmissive('completeness', 'transmission').intensity}
            />
          </mesh>
        )}

        {/* Undercarriage inspect/remove hitbox + visible OEM Catalytic Converter */}
        <mesh
          position={[0, -0.02, 0.42]}
          raycast={passiveRaycast}
          userData={makeInteract('completeness', hasCat ? 'catalytic_converter' : undefined)}
        >
          <boxGeometry args={[0.9, 0.14, 0.42]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {hasCat && (
          <mesh
            position={[-0.08, -0.02, 0.26]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            userData={makeInteract('completeness', 'catalytic_converter')}
          >
            <cylinderGeometry args={[0.08, 0.08, 0.34, 10]} />
            <meshStandardMaterial
              color="#EAB308"
              metalness={0.82}
              roughness={0.32}
              emissive={isPartEmissive('completeness', 'catalytic_converter').color}
              emissiveIntensity={
                isPartEmissive('completeness', 'catalytic_converter').intensity
              }
            />
          </mesh>
        )}
      </group>

      {/* 4 Individually Removable Wheels & Alloy Tires */}
      {(
        [
          ['wheel_fl', 1.08, 0.76, hasWheelFL],
          ['wheel_fr', 1.08, -0.76, hasWheelFR],
          ['wheel_rl', -1.06, 0.76, hasWheelRL],
          ['wheel_rr', -1.06, -0.76, hasWheelRR],
        ] as Array<[VehicleComponentId, number, number, boolean]>
      ).map(([wid, wx, wz, present]) =>
        present ? (
          <group
            key={wid}
            position={[wx, 0.31, wz]}
            rotation={[Math.PI / 2, 0, 0]}
            userData={makeInteract('wheels', wid)}
          >
            <mesh castShadow userData={makeInteract('wheels', wid)}>
              <cylinderGeometry args={[0.31, 0.31, 0.2, 16]} />
              <meshStandardMaterial
                color="#18181B"
                roughness={0.88}
                emissive={isPartEmissive('wheels', wid).color}
                emissiveIntensity={isPartEmissive('wheels', wid).intensity}
              />
            </mesh>
            <mesh userData={makeInteract('wheels', wid)}>
              <cylinderGeometry args={[0.18, 0.18, 0.215, 12]} />
              <meshStandardMaterial
                color="#CBD5E1"
                metalness={0.88}
                roughness={0.26}
                emissive={isPartEmissive('wheels', wid).color}
                emissiveIntensity={isPartEmissive('wheels', wid).intensity}
              />
            </mesh>
          </group>
        ) : null
      )}
    </group>
  );
}

export function VehicleDismantlingStation() {
  const activeVehicle = useGameStore((s) => s.activeVehicle);
  const stagedShells = useGameStore((s) => s.stagedShells);
  const dismantlingJob = useGameStore((s) => s.dismantlingJob);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const vehicleModalOpen = useGameStore((s) => s.vehicleModalOpen);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const concrete = useMemo(() => getConcreteSet(3, 3), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 1), []);
  const painted = useMemo(() => getPaintedMetalSet(1, 1), []);
  const gfxTier = useGfxTier();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = useGameStore.getState();
    if (s.dismantlingJob) {
      s.tickDismantlingJob(dt * simSpeed());
    }
  });

  const callHovered = hoveredTarget?.kind === 'vehicle_intake_call';
  const sellerHovered = hoveredTarget?.kind === 'vehicle_seller';
  const fluidHovered = hoveredTarget?.kind === 'fluid_station';

  return (
    <group name="vehicle_dismantling_phase3a">
      {/* 1. VEHICLE INTAKE PAD (front-East, beside the ELV storage row) */}
      <group position={VEHICLE_INTAKE_POS}>
        <mesh position={[0, 0.018, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.5, 0.036, 4.1]} />
          <meshStandardMaterial
            map={concrete.map}
            normalMap={concrete.normalMap}
            roughnessMap={concrete.roughnessMap} metalnessMap={concrete.metalnessMap} aoMap={concrete.aoMap}
            roughness={1}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, 0.038, 2.0]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[2.5, 0.01, 0.14]} />
          <meshStandardMaterial map={hazardTex} roughness={0.6} />
        </mesh>
      </group>

      {/* Vehicle Intake Call Bell Post */}
      <group position={VEHICLE_CALL_POST_POS}>
        <mesh position={[0, 0.65, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.14, 1.3, 0.14]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh
          position={[0, 1.32, 0]}
          castShadow
          userData={{ interact: { kind: 'vehicle_intake_call' } }}
        >
          <boxGeometry args={[0.38, 0.34, 0.22]} />
          <meshStandardMaterial
            color="#2563EB"
            metalness={0.45}
            roughness={0.38}
            emissive={callHovered ? '#60A5FA' : '#1E3A8A'}
            emissiveIntensity={callHovered ? 0.9 : 0.35}
          />
        </mesh>
        <mesh
          position={[0, 1.56, 0]}
          userData={{ interact: { kind: 'vehicle_intake_call' } }}
        >
          <cylinderGeometry args={[0.055, 0.055, 0.12, 12]} />
          <meshStandardMaterial
            color={activeVehicle ? '#22C55E' : '#F59E0B'}
            emissive={activeVehicle ? '#22C55E' : '#F59E0B'}
            emissiveIntensity={callHovered ? 1.0 : 0.5}
          />
        </mesh>
      </group>

      {/* 2. VEHICLE SELLER NPC (skinned human, invisible box hitboxes keep the tags) */}
      {activeVehicle?.owner === 'seller_offer' && (
        <VehicleSellerNpc
          vehicleId={activeVehicle.id}
          sellerName={activeVehicle.seller.name}
          jacketColor={activeVehicle.seller.jacketColor}
          hovered={sellerHovered}
          talking={vehicleModalOpen}
        />
      )}

      {/* 3. VEHICLE DEPOLLUTION / DISMANTLING BAY (East ELV zone) */}
      <group position={DISMANTLING_BAY_POS}>
        {/* Concrete Work Slab */}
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
          <boxGeometry args={[4.8, 0.01, 0.12]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} />
        </mesh>

        {/* Overhead Gantry Work Light Arch */}
        <mesh position={[-2.1, 1.5, -1.25]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.14, 3.0, 0.14]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#c9760f"
            metalness={0.5}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[2.1, 1.5, -1.25]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.14, 3.0, 0.14]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#c9760f"
            metalness={0.5}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0, 2.95, -1.25]} castShadow raycast={noRaycast}>
          <boxGeometry args={[4.35, 0.14, 0.16]} />
          <meshStandardMaterial
            map={steel.map}
            normalMap={steel.normalMap}
            roughnessMap={steel.roughnessMap} metalnessMap={steel.metalnessMap} aoMap={steel.aoMap}
            color="#4b5563"
            metalness={0.75}
            roughness={0.45}
          />
        </mesh>
        {/* Halogen Bay Floodlight */}
        <mesh position={[0, 2.86, -1.16]} raycast={noRaycast}>
          <boxGeometry args={[0.8, 0.08, 0.1]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FDE047"
            emissiveIntensity={0.85}
          />
        </mesh>
        {gfxTier !== 'low' && (
          <pointLight position={[0, 2.55, 0]} intensity={3.2} distance={8} color="#FFF4CC" />
        )}

        {/* Rolling Mechanic Tool Chest */}
        <group position={[1.85, 0.45, -1.1]}>
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.78, 0.86, 0.44]} />
            <meshStandardMaterial
              map={painted.map}
              normalMap={painted.normalMap}
              roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
              color="#a81f1f"
              metalness={0.48}
              roughness={0.45}
            />
          </mesh>
          <mesh position={[0, 0.44, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.8, 0.04, 0.46]} />
            <meshStandardMaterial color="#1E293B" roughness={0.7} />
          </mesh>
        </group>

        {/* Safety Fire Extinguisher */}
        <mesh position={[-2.0, 0.34, -1.05]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.09, 0.09, 0.56, 10]} />
          <meshStandardMaterial color="#DC2626" metalness={0.35} roughness={0.35} />
        </mesh>
      </group>

      {/* 4. FLUID RECOVERY STATION (Oil & Coolant Drums + Drain Caddy) */}
      <group
        position={FLUID_STATION_POS}
        userData={{ interact: { kind: 'fluid_station' } }}
      >
        {/* Yellow Containment Spill Pallet */}
        <mesh
          position={[0, 0.06, 0]}
          receiveShadow
          userData={{ interact: { kind: 'fluid_station' } }}
        >
          <boxGeometry args={[1.45, 0.12, 0.85]} />
          <meshStandardMaterial
            color="#CA8A04"
            roughness={0.55}
            emissive={fluidHovered ? '#F59E0B' : '#000000'}
            emissiveIntensity={fluidHovered ? 0.35 : 0}
          />
        </mesh>
        {/* Used Motor Oil Recovery Drum */}
        <mesh
          position={[-0.36, 0.56, 0]}
          castShadow
          userData={{ interact: { kind: 'fluid_station' } }}
        >
          <cylinderGeometry args={[0.26, 0.26, 0.88, 14]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#2b3440"
            metalness={0.62}
            roughness={0.5}
            emissive={fluidHovered ? '#F59E0B' : '#000000'}
            emissiveIntensity={fluidHovered ? 0.45 : 0}
          />
        </mesh>
        {/* Antifreeze Coolant Hazmat Drum */}
        <mesh
          position={[0.34, 0.56, 0]}
          castShadow
          userData={{ interact: { kind: 'fluid_station' } }}
        >
          <cylinderGeometry args={[0.26, 0.26, 0.88, 14]} />
          <meshStandardMaterial
            map={painted.map}
            normalMap={painted.normalMap}
            roughnessMap={painted.roughnessMap} metalnessMap={painted.metalnessMap} aoMap={painted.aoMap}
            color="#0d6a62"
            metalness={0.55}
            roughness={0.5}
            emissive={fluidHovered ? '#2DD4BF' : '#000000'}
            emissiveIntensity={fluidHovered ? 0.45 : 0}
          />
        </mesh>
        {/* Oil Drain Pan Caddy */}
        <mesh
          position={[0, 0.18, 0.62]}
          castShadow
          userData={{ interact: { kind: 'fluid_station' } }}
        >
          <cylinderGeometry args={[0.22, 0.18, 0.14, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
      </group>

      {/* 5. TWO-TIER PARTS STORAGE RACK */}
      <group position={PARTS_RACK_POS}>
        {/* Four Upright Steel Posts */}
        {[
          [-0.78, -1.05],
          [0.78, -1.05],
          [-0.78, 1.05],
          [0.78, 1.05],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.85, pz]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.08, 1.7, 0.08]} />
            <meshStandardMaterial color="#EA580C" metalness={0.55} roughness={0.45} />
          </mesh>
        ))}
        {/* Lower Shelf Surface (dropSurface) */}
        <mesh
          position={[0, 0.36, 0]}
          receiveShadow
          castShadow
          userData={{ dropSurface: true }}
        >
          <boxGeometry args={[1.6, 0.06, 2.15]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.48} />
        </mesh>
        {/* Upper Shelf Surface (dropSurface) */}
        <mesh
          position={[0, 1.0, 0]}
          receiveShadow
          castShadow
          userData={{ dropSurface: true }}
        >
          <boxGeometry args={[1.6, 0.06, 2.15]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.48} />
        </mesh>
      </group>

      {/* 6. SHELL CRUSHER STAGING PAD */}
      <group position={SHELL_STAGING_POS}>
        <mesh position={[0, 0.02, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.2, 0.04, 3.8]} />
          <meshStandardMaterial color="#57534E" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.042, 1.84]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[2.2, 0.01, 0.12]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} />
        </mesh>
      </group>

      {/* ACTIVE VEHICLE (Intake Pad OR Dismantling Bay) */}
      {activeVehicle && (
        <CrestlineSedanMesh
          vehicle={activeVehicle}
          interactive={true}
          hoveredTarget={hoveredTarget}
          activeComponentId={dismantlingJob?.componentId ?? null}
        />
      )}

      {/* STAGED STRIPPED SHELLS ON CRUSHER STAGING PAD */}
      {stagedShells.slice(0, 2).map((shell) => (
        <CrestlineSedanMesh
          key={shell.id}
          vehicle={shell}
          interactive={false}
          hoveredTarget={null}
          activeComponentId={null}
        />
      ))}
    </group>
  );
}

const SELLER_HITBOX_MAT = new THREE.MeshBasicMaterial({ visible: false });

function VehicleSellerNpc({
  vehicleId,
  sellerName,
  jacketColor,
  hovered,
  talking,
}: {
  vehicleId: string;
  sellerName: string;
  jacketColor: string;
  hovered: boolean;
  talking: boolean;
}) {
  const appearance = useMemo(() => appearanceForNpc(`seller:${vehicleId}:${sellerName}`, jacketColor), [vehicleId, sellerName, jacketColor]);
  const tag = { interact: { kind: 'vehicle_seller', vehicleId } };
  const sellerHovered = hovered;
  const activeVehicle = { id: vehicleId, seller: { jacketColor } };
  const boxFigure = (
    <group>
          <mesh
            position={[-0.12, 0.44, 0]}
            castShadow
          >
            <boxGeometry args={[0.17, 0.86, 0.2]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>
          <mesh
            position={[0.12, 0.44, 0]}
            castShadow
          >
            <boxGeometry args={[0.17, 0.86, 0.2]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>
          <mesh
            position={[0, 1.15, 0]}
            castShadow
          >
            <boxGeometry args={[0.5, 0.62, 0.28]} />
            <meshStandardMaterial
              color={activeVehicle.seller.jacketColor}
              roughness={0.62}
              emissive={sellerHovered ? '#F59E0B' : '#000000'}
              emissiveIntensity={sellerHovered ? 0.55 : 0}
            />
          </mesh>
          {/* Clipboard Title Release in Seller Hand */}
          <mesh
            position={[0.3, 1.08, 0.18]}
            rotation={[0.4, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.2, 0.02, 0.28]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
          <mesh
            position={[0, 1.62, 0]}
            castShadow
          >
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial
              color="#D9A97E"
              roughness={0.75}
              emissive={sellerHovered ? '#F59E0B' : '#000000'}
              emissiveIntensity={sellerHovered ? 0.4 : 0}
            />
          </mesh>
    </group>
  );
  return (
    <group position={VEHICLE_SELLER_POS} rotation={[0, -Math.PI / 2, 0]} userData={tag}>
      <mesh position={[-0.12, 0.44, 0]} material={SELLER_HITBOX_MAT} userData={tag}>
        <boxGeometry args={[0.17, 0.86, 0.2]} />
      </mesh>
      <mesh position={[0.12, 0.44, 0]} material={SELLER_HITBOX_MAT} userData={tag}>
        <boxGeometry args={[0.17, 0.86, 0.2]} />
      </mesh>
      <mesh position={[0, 1.15, 0]} material={SELLER_HITBOX_MAT} userData={tag}>
        <boxGeometry args={[0.5, 0.62, 0.28]} />
      </mesh>
      <mesh position={[0.3, 1.08, 0.18]} rotation={[0.4, 0, 0]} material={SELLER_HITBOX_MAT} userData={tag}>
        <boxGeometry args={[0.2, 0.02, 0.28]} />
      </mesh>
      <mesh position={[0, 1.62, 0]} material={SELLER_HITBOX_MAT} userData={tag}>
        <sphereGeometry args={[0.16, 12, 12]} />
      </mesh>
      <HumanModel
        appearance={appearance}
        clip={talking ? 'Talk' : 'Idle'}
        highlight={hovered}
        handProp={
          <mesh position={[0.02, 0.1, 0.05]} rotation={[0.2, 0, 0.1]} castShadow>
            <boxGeometry args={[0.02, 0.26, 0.19]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
        }
        fallback={boxFigure}
      />
    </group>
  );
}
