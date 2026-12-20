import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RECEIVING_PAD_CENTER } from '../sim/customers';
import { useGameStore, simSpeed } from '../sim/store';
import { HumanModel } from './humans/HumanModel';
import { appearanceForNpc, selectCustomerClip } from '../sim/characterAppearance';
import { noRaycast } from './interactPick';

const HITBOX_MAT = new THREE.MeshBasicMaterial({ visible: false });

export function CustomerNpc() {
  const activeCustomer = useGameStore((s) => s.activeCustomer);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const tickCustomerWalk = useGameStore((s) => s.tickCustomerWalk);

  const npcGroupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const walkPhaseRef = useRef(0);
  const negotiationOpen = useGameStore((s) => s.negotiationModalOpen);
  const status = activeCustomer?.status;
  const customerId = activeCustomer?.id;
  const jacket = activeCustomer?.jacketColor;
  const appearance = useMemo(
    () => (customerId ? appearanceForNpc(customerId, jacket) : null),
    [customerId, jacket]
  );
  // Wave once when the customer reaches the pad
  const [wave, setWave] = useState<{ clip: 'Wave'; key: number } | null>(null);
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevStatus.current === 'arriving' && status === 'waiting') {
      setWave({ clip: 'Wave', key: Date.now() });
    }
    prevStatus.current = status;
  }, [status]);

  useFrame((_, delta) => {
    // Walking is a straight line clamped to its target, so a large step is
    // safe. A 0.05 s cap made customers crawl (and smoke tests time out) at
    // low frame rates; 0.25 s keeps them on time down to 4 fps.
    const dt = Math.min(delta, 0.25);
    const current = useGameStore.getState().activeCustomer;
    if (!current) return;

    tickCustomerWalk(dt * simSpeed());

    const updated = useGameStore.getState().activeCustomer;
    if (!updated || !npcGroupRef.current) return;

    npcGroupRef.current.position.set(
      updated.position[0],
      updated.position[1],
      updated.position[2]
    );
    npcGroupRef.current.rotation.y = updated.rotationY;

    const isWalking = updated.status !== 'waiting';
    if (isWalking) {
      walkPhaseRef.current += dt * 8.5;
      const swing = Math.sin(walkPhaseRef.current) * 0.42;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
    }
  });

  const isHovered =
    Boolean(activeCustomer) &&
    hoveredTarget?.kind === 'customer' &&
    hoveredTarget.customerId === activeCustomer?.id;

  return (
    <group name="customer_receiving_system">
      {/* Receiving Drop Pad & Wooden Pallet */}
      <group position={RECEIVING_PAD_CENTER}>
        <mesh position={[0, 0.02, 0]} receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.6, 0.04, 2.4]} />
          <meshStandardMaterial color="#67655E" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.075, 0]} castShadow receiveShadow userData={{ dropSurface: true }}>
          <boxGeometry args={[2.1, 0.07, 1.9]} />
          <meshStandardMaterial color="#7C5E3C" roughness={0.88} />
        </mesh>
      </group>

      {activeCustomer && (
        <group
          ref={npcGroupRef}
          position={activeCustomer.position}
          rotation={[0, activeCustomer.rotationY, 0]}
          userData={{
            interact: { kind: 'customer', customerId: activeCustomer.id },
            keepShadows: true,
          }}
        >
          {/* Invisible hitboxes: same tags and shapes as the old box figure */}
          <mesh position={[-0.14, 0.42, 0]} material={HITBOX_MAT} userData={{ interact: { kind: 'customer', customerId: activeCustomer.id } }}>
            <boxGeometry args={[0.17, 0.78, 0.2]} />
          </mesh>
          <mesh position={[0.14, 0.42, 0]} material={HITBOX_MAT} userData={{ interact: { kind: 'customer', customerId: activeCustomer.id } }}>
            <boxGeometry args={[0.17, 0.78, 0.2]} />
          </mesh>
          <mesh position={[0, 1.12, 0]} material={HITBOX_MAT} userData={{ interact: { kind: 'customer', customerId: activeCustomer.id } }}>
            <boxGeometry args={[0.5, 0.64, 0.28]} />
          </mesh>
          <mesh position={[0, 1.6, 0]} material={HITBOX_MAT} userData={{ interact: { kind: 'customer', customerId: activeCustomer.id } }}>
            <sphereGeometry args={[0.16, 12, 12]} />
          </mesh>

          {appearance && (
            <HumanModel
              appearance={appearance}
              clip={selectCustomerClip(activeCustomer.status, negotiationOpen && activeCustomer.status === 'waiting')}
              oneShot={wave}
              highlight={isHovered}
              handProp={
                <mesh position={[0.02, 0.12, 0.06]} rotation={[0.2, 0, 0.1]} castShadow>
                  <boxGeometry args={[0.03, 0.26, 0.2]} />
                  <meshStandardMaterial color="#92400E" roughness={0.8} />
                </mesh>
              }
              fallback={<CustomerBoxFigure jacketColor={activeCustomer.jacketColor} isHovered={isHovered} legRefs={[leftLegRef, rightLegRef]} />}
            />
          )}

          {/* Floating Status Beacon when waiting */}
          {activeCustomer.status === 'waiting' && (
            <mesh position={[0, 2.08, 0]} raycast={noRaycast}>
              <octahedronGeometry args={[0.1, 0]} />
              <meshBasicMaterial color={isHovered ? '#4ADE80' : '#F59E0B'} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}

/** The original box figure, kept as the loading / no-WebGL-asset fallback. */
function CustomerBoxFigure({
  jacketColor,
  isHovered,
  legRefs,
}: {
  jacketColor: string;
  isHovered: boolean;
  legRefs: [React.RefObject<THREE.Mesh | null>, React.RefObject<THREE.Mesh | null>];
}) {
  return (
    <group>
          {/* Legs */}
          <mesh
            ref={legRefs[0]}
            position={[-0.14, 0.42, 0]}
            castShadow
          >
            <boxGeometry args={[0.17, 0.78, 0.2]} />
            <meshStandardMaterial color="#1E293B" roughness={0.9} />
          </mesh>
          <mesh
            ref={legRefs[1]}
            position={[0.14, 0.42, 0]}
            castShadow
          >
            <boxGeometry args={[0.17, 0.78, 0.2]} />
            <meshStandardMaterial color="#1E293B" roughness={0.9} />
          </mesh>

          {/* Jacket Torso (color-coded by personality) */}
          <mesh
            position={[0, 1.12, 0]}
            castShadow
          >
            <boxGeometry args={[0.5, 0.64, 0.28]} />
            <meshStandardMaterial
              color={jacketColor}
              roughness={0.7}
              emissive={isHovered ? '#F59E0B' : '#000000'}
              emissiveIntensity={isHovered ? 0.35 : 0}
            />
          </mesh>

          {/* Clipboard */}
          <mesh position={[0.26, 1.05, 0.2]} rotation={[0.45, -0.2, 0]} castShadow>
            <boxGeometry args={[0.22, 0.28, 0.03]} />
            <meshStandardMaterial color="#92400E" roughness={0.8} />
          </mesh>

          {/* Head + Cap */}
          <mesh
            position={[0, 1.6, 0]}
            castShadow
          >
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color="#D6A984" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.72, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.18, 0.1, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.7} />
          </mesh>

    </group>
  );
}
