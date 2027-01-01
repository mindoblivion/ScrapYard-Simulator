import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { useEntitlements } from '../sim/entitlements';
import {
  AUTO_SORT_CONVEYOR_POS,
  BALER_POS,
  MATERIAL_HANDLER_CONSOLE_POS,
  MATERIAL_HANDLER_POS,
  SCALE_CENTER,
} from '../sim/yardLayout';
import { isAmazonStore } from '../sim/platformBridge';
import { getBrushedSteelSet, getPaintedMetalSet, getRustySteelSet, getTireSet } from './pbr';
import { getHazardStripeTexture } from './textures';

/**
 * Yard Owner Pass equipment (visual layer + interaction tags):
 *  - Tracked material-handler crane on the baler pad: worn yellow paint with
 *    chipped edges, greasy steel boom, hydraulic hoses, dirty cab glass, a
 *    combined orange-peel grapple / lifting magnet head. Each cycle it slews to
 *    the target (baler or scale), dips, and swings back.
 *  - Remote control pedestal the worker taps.
 *  - Auto-sort conveyor at the north end of the sorting bins.
 * Without the pass the machines are parked and tarped-off with an "Owner's
 * equipment" placard; tapping opens the pass card (player initiated only).
 */

const CYCLE_MS = 2600;

function yawTo(from: [number, number, number], to: [number, number, number]) {
  // Upper works' local +Z points along the boom.
  return Math.atan2(to[0] - from[0], to[2] - from[2]);
}

export function MaterialHandlerStation({
  craneHidden = false,
  conveyorHidden = false,
}: {
  craneHidden?: boolean;
  conveyorHidden?: boolean;
}) {
  const amazonStore = isAmazonStore();
  const owns = useEntitlements((s) => s.ownsPass);
  const hovered = useGameStore((s) => s.hoveredTarget);

  const paint = useMemo(() => getPaintedMetalSet(2, 2), []);
  const steel = useMemo(() => getBrushedSteelSet(1, 3), []);
  const rust = useMemo(() => getRustySteelSet(1, 1), []);
  const tire = useMemo(() => getTireSet(6, 1), []);
  const hazard = useMemo(() => getHazardStripeTexture(), []);

  const upperRef = useRef<THREE.Group>(null);
  const boomRef = useRef<THREE.Group>(null);
  const stickRef = useRef<THREE.Group>(null);
  const cleatsRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.MeshStandardMaterial>(null);

  const restYaw = useMemo(() => yawTo(MATERIAL_HANDLER_POS, [BALER_POS[0] + 4, 0, BALER_POS[2] - 6]), []);
  const balerYaw = useMemo(() => yawTo(MATERIAL_HANDLER_POS, BALER_POS), []);
  const scaleYaw = useMemo(() => yawTo(MATERIAL_HANDLER_POS, SCALE_CENTER), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = useGameStore.getState();
    s.tickAutoSort(dt * (s.settings.doubleSpeed && useEntitlements.getState().ownsPass ? 2 : 1));

    const t = (Date.now() - s.handlerCycleAt) / CYCLE_MS;
    const active = t >= 0 && t < 1;
    const target = s.handlerMode === 'magnet' ? scaleYaw : balerYaw;
    // 0..0.35 slew out, 0.35..0.65 dip, 0.65..1 slew home
    let yaw = restYaw;
    let dip = 0;
    if (active) {
      const out = Math.min(1, t / 0.35);
      const back = t > 0.65 ? Math.min(1, (t - 0.65) / 0.35) : 0;
      yaw = restYaw + (target - restYaw) * (out - back);
      dip = t > 0.3 && t < 0.7 ? Math.sin(((t - 0.3) / 0.4) * Math.PI) : 0;
    }
    if (upperRef.current) {
      upperRef.current.rotation.y += (yaw - upperRef.current.rotation.y) * Math.min(1, dt * 6);
    }
    if (boomRef.current) boomRef.current.rotation.x = -0.62 + dip * 0.18;
    if (stickRef.current) stickRef.current.rotation.x = 1.55 - dip * 0.35;
    if (beaconRef.current) {
      beaconRef.current.emissiveIntensity = active ? 0.6 + Math.abs(Math.sin(Date.now() * 0.012)) * 1.2 : 0.12;
    }
    if (cleatsRef.current && useEntitlements.getState().ownsPass && s.settings.autoSort) {
      cleatsRef.current.children.forEach((c) => {
        c.position.z = ((c.position.z + 1.3 + dt * 0.5) % 2.6) - 1.3;
      });
    }
  });

  const yellow = '#d9a514';
  const consoleHot = hovered?.kind === 'material_handler';
  const conveyorHot = hovered?.kind === 'auto_sort';
  const tag = { interact: { kind: 'material_handler' } };

  const paintMat = (color: string) => (
    <meshStandardMaterial
      map={paint.map}
      normalMap={paint.normalMap}
      roughnessMap={paint.roughnessMap}
      metalnessMap={paint.metalnessMap}
      aoMap={paint.aoMap}
      color={color}
      roughness={0.7}
      metalness={0.25}
    />
  );
  const steelMat = (color = '#6b7480') => (
    <meshStandardMaterial
      map={steel.map}
      normalMap={steel.normalMap}
      roughnessMap={steel.roughnessMap}
      metalnessMap={steel.metalnessMap}
      aoMap={steel.aoMap}
      color={color}
      metalness={0.75}
      roughness={0.45}
    />
  );

  return (
    <group name="material_handler_station">
      {/* ---------------- Crane ---------------- */}
      <group
        position={MATERIAL_HANDLER_POS}
        userData={tag}
        visible={!amazonStore && !craneHidden}
      >
        {/* Track frames + rubber-padded crawler tracks */}
        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.55, 0.62, 3.1]} />
              <meshStandardMaterial map={tire.map} normalMap={tire.normalMap} color="#2a2a2a" roughness={0.92} />
            </mesh>
            <mesh position={[x > 0 ? -0.3 : 0.3, 0.38, 0]} castShadow>
              <boxGeometry args={[0.12, 0.34, 2.5]} />
              {paintMat(yellow)}
            </mesh>
          </group>
        ))}
        {/* Car body + slew ring */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.32, 1.6]} />
          {steelMat('#4b525b')}
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow>
          <cylinderGeometry args={[0.7, 0.75, 0.14, 24]} />
          {steelMat('#3a3f46')}
        </mesh>

        {/* Upper works (slews) */}
        <group ref={upperRef} position={[0, 0.99, 0]} rotation={[0, restYaw, 0]}>
          {/* Deck + engine house */}
          <mesh position={[0, 0.42, -0.35]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.84, 2.2]} />
            {paintMat(yellow)}
          </mesh>
          {/* Counterweight with hazard chevrons */}
          <mesh position={[0, 0.38, -1.55]} castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.76, 0.5]} />
            {paintMat('#c49412')}
          </mesh>
          <mesh position={[0, 0.38, -1.81]}>
            <planeGeometry args={[1.8, 0.3]} />
            <meshStandardMaterial map={hazard} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
          {/* Elevating cab with dirty glass */}
          <group position={[-0.55, 0.84, 0.35]}>
            <mesh position={[0, 0.62, 0]} castShadow>
              <boxGeometry args={[0.82, 1.24, 1.0]} />
              {paintMat(yellow)}
            </mesh>
            <mesh position={[0, 0.72, 0.505]}>
              <planeGeometry args={[0.7, 0.86]} />
              <meshStandardMaterial color="#5d6b73" roughness={0.18} metalness={0.4} transparent opacity={0.72} />
            </mesh>
            <mesh position={[-0.415, 0.72, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.8, 0.8]} />
              <meshStandardMaterial color="#5d6b73" roughness={0.2} metalness={0.4} transparent opacity={0.72} side={THREE.DoubleSide} />
            </mesh>
            {/* Amber beacon */}
            <mesh position={[0.2, 1.32, -0.2]}>
              <cylinderGeometry args={[0.07, 0.08, 0.14, 12]} />
              <meshStandardMaterial ref={beaconRef} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.12} />
            </mesh>
          </group>
          {/* Exhaust stack */}
          <mesh position={[0.62, 1.05, -0.95]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.5, 8]} />
            <meshStandardMaterial map={rust.map} color="#3b2a20" roughness={0.9} />
          </mesh>

          {/* Boom (pivots at the front of the deck) */}
          <group ref={boomRef} position={[0.35, 0.72, 0.75]} rotation={[-0.62, 0, 0]}>
            <mesh position={[0, 0, 2.6]} castShadow>
              <boxGeometry args={[0.36, 0.48, 5.4]} />
              {paintMat(yellow)}
            </mesh>
            {/* Hydraulic boom rams + hoses */}
            {[-0.24, 0.24].map((x) => (
              <mesh key={x} position={[x, -0.32, 1.1]} rotation={[0.25, 0, 0]} castShadow>
                <boxGeometry args={[0.1, 0.1, 2.1]} />
                {steelMat('#c8ccd1')}
              </mesh>
            ))}
            <mesh position={[0.2, 0.27, 2.4]}>
              <boxGeometry args={[0.05, 0.05, 4.6]} />
              <meshStandardMaterial color="#111111" roughness={0.6} />
            </mesh>
            {/* Stick */}
            <group ref={stickRef} position={[0, 0, 5.25]} rotation={[1.55, 0, 0]}>
              <mesh position={[0, 0, 1.6]} castShadow>
                <boxGeometry args={[0.28, 0.36, 3.3]} />
                {paintMat(yellow)}
              </mesh>
              <mesh position={[0.17, 0.2, 1.4]}>
                <boxGeometry args={[0.04, 0.04, 2.9]} />
                <meshStandardMaterial color="#111111" roughness={0.6} />
              </mesh>
              {/* Head: magnet disc + orange-peel tines */}
              <group position={[0, 0, 3.35]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.22]} castShadow>
                  <cylinderGeometry args={[0.46, 0.5, 0.26, 20]} />
                  {steelMat('#2f343a')}
                </mesh>
                {[0, 1, 2, 3, 4].map((i) => {
                  const a = (i / 5) * Math.PI * 2;
                  return (
                    <mesh
                      key={i}
                      position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.55]}
                      rotation={[Math.sin(a) * 0.5, -Math.cos(a) * 0.5, 0]}
                      castShadow
                    >
                      <boxGeometry args={[0.1, 0.1, 0.6]} />
                      <meshStandardMaterial map={rust.map} color="#5a4636" roughness={0.85} metalness={0.4} />
                    </mesh>
                  );
                })}
              </group>
            </group>
          </group>
        </group>

        {!owns && (
          /* Parked under a tarp until the pass is active */
          <mesh position={[-0.55, 2.55, 0.1]} castShadow>
            <boxGeometry args={[1.05, 0.08, 1.25]} />
            <meshStandardMaterial color="#2f4a3a" roughness={0.95} />
          </mesh>
        )}
      </group>

      {/* ---------------- Remote control pedestal ---------------- */}
      <group
        position={MATERIAL_HANDLER_CONSOLE_POS}
        userData={tag}
        visible={!amazonStore && !craneHidden}
      >
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 1.0, 0.22]} />
          {steelMat('#4b525b')}
        </mesh>
        <mesh position={[0, 1.05, 0]} rotation={[-0.5, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[0.5, 0.08, 0.36]} />
          {paintMat(consoleHot ? '#f2c230' : yellow)}
        </mesh>
        <mesh position={[0.02, 1.12, 0.06]}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 12]} />
          <meshStandardMaterial color={owns ? '#22c55e' : '#64748b'} emissive={owns ? '#22c55e' : '#000000'} emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 1.42, 0]}>
          <boxGeometry args={[0.6, 0.22, 0.02]} />
          <meshStandardMaterial color={owns ? '#1f2329' : '#3b3f45'} roughness={0.6} />
        </mesh>
      </group>

      {!conveyorHidden && (
        <group
          position={AUTO_SORT_CONVEYOR_POS}
          userData={amazonStore ? undefined : { interact: { kind: 'auto_sort' } }}
        >
          {[-0.38, 0.38].map((x) => (
            <mesh key={x} position={[x, 0.45, 0]} castShadow>
              <boxGeometry args={[0.08, 0.12, 2.6]} />
              {paintMat(conveyorHot ? '#f2c230' : yellow)}
            </mesh>
          ))}
          <mesh position={[0, 0.49, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[0.68, 2.6]} />
            <meshStandardMaterial color="#262626" roughness={0.95} />
          </mesh>
          <group ref={cleatsRef}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <mesh key={i} position={[0, 0.505, -1.3 + i * 0.43]}>
                <boxGeometry args={[0.66, 0.025, 0.05]} />
                <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
              </mesh>
            ))}
          </group>
          {[-1.1, 0, 1.1].map((z) => (
            <mesh key={z} position={[0, 0.22, z]} castShadow>
              <boxGeometry args={[0.7, 0.44, 0.08]} />
              {steelMat('#3a3f46')}
            </mesh>
          ))}
          {!owns && !amazonStore && (
            <mesh position={[0, 0.53, 0]} castShadow>
              <boxGeometry args={[0.9, 0.06, 2.7]} />
              <meshStandardMaterial color="#2f4a3a" roughness={0.95} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}
