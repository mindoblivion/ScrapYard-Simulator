import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { inputState } from '../input/inputState';
import { audioEngine } from '../sim/audio';
import { MATERIAL_REGISTRY } from '../sim/materials';
import { YARD_BOUNDS, isGameplayBlocked, useGameStore, type InteractTarget, simSpeed } from '../sim/store';
import { computeForkTipsPosition } from '../sim/forklift';
import { resolveYardCircleCollision } from '../sim/yardCollision';
import { findInteractTag } from './interactPick';
import { HumanModel, type HumanAnimState } from './humans/HumanModel';
import { preloadHumanKits } from './humans/humanKit';
import { locomotionTimeScale, selectPlayerClip } from '../sim/characterAppearance';

/** Seat offset of the skinned driver inside the worker group (forklift frame). */
const SEAT_OFFSET = {
  male: [0, -0.244, 0.16] as [number, number, number],
  female: [0, -0.352, 0.178] as [number, number, number],
};

function clampYardPosition(x: number, z: number): [number, number] {
  return resolveYardCircleCollision(x, z, 0.42, YARD_BOUNDS);
}

export function PlayerRig({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const { camera, scene } = useThree();
  const cameraMode = useGameStore((s) => s.cameraMode);
  const appearance = useGameStore((s) => s.playerAppearance);
  const mounted = useGameStore((s) => s.forklift.isMounted);
  const animRef = useRef<HumanAnimState>({ clip: 'Idle', timeScale: 1 });
  const lastPosRef = useRef<[number, number] | null>(null);
  const speedRef = useRef(0);
  const workerRef = useRef<THREE.Group>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const screenCenter = useRef(new THREE.Vector2(0, 0));
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  const posRef = useRef<[number, number, number]>(
    useGameStore.getState().playerPosition
  );
  const yawRef = useRef<number>(useGameStore.getState().playerYaw);
  const pitchRef = useRef<number>(useGameStore.getState().playerPitch);
  const syncTimerRef = useRef(0);
  const shiftTickRef = useRef(0);
  const strideDistRef = useRef(0);
  const walkedRef = useRef(0);

  useEffect(() => preloadHumanKits(), []);

  // Sync local refs when store resets or loads a save
  useEffect(() => {
    return useGameStore.subscribe((state, prev) => {
      if (
        state.initialized !== prev.initialized ||
        state.playerTeleportSeq !== prev.playerTeleportSeq ||
        (state.totalSalesCount === 0 && prev.totalSalesCount > 0)
      ) {
        posRef.current = [...state.playerPosition];
        yawRef.current = state.playerYaw;
        pitchRef.current = state.playerPitch;
      }
    });
  }, []);

  const bobPhaseRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useGameStore.getState();

    // Pause movement while modal is open
    if (isGameplayBlocked(state)) {
      return;
    }

    shiftTickRef.current += dt;
    if (shiftTickRef.current >= 1.0) {
      state.tickShiftClock(shiftTickRef.current * simSpeed());
      shiftTickRef.current = 0;
    }

    // 1. Apply look deltas
    const sens = 0.0042 * state.settings.lookSensitivity;
    const sensY = sens * (state.settings.lookSensitivityY ?? 1);
    const ySign = state.settings.invertY ? -1 : 1;
    yawRef.current -= inputState.lookDeltaX * sens;
    pitchRef.current = Math.max(
      -1.2,
      Math.min(1.1, pitchRef.current - inputState.lookDeltaY * sensY * ySign)
    );
    inputState.lookDeltaX = 0;
    inputState.lookDeltaY = 0;

    if (state.forklift.isMounted) {
      // 2. Forklift driving controls
      let throttle = inputState.moveY;
      if (inputState.keyForward) throttle += 1;
      if (inputState.keyBackward) throttle -= 1;
      throttle = Math.max(-1, Math.min(1, throttle));

      let steer = inputState.moveX;
      if (inputState.keyRight) steer += 1;
      if (inputState.keyLeft) steer -= 1;
      steer = Math.max(-1, Math.min(1, steer));

      const brake = inputState.brake || inputState.sprint;

      state.tickForkliftDrive(dt, {
        throttle,
        steer,
        brake,
        forkRaise: inputState.forkRaise,
        forkLower: inputState.forkLower,
        tiltFwd: inputState.mastTiltFwd,
        tiltBack: inputState.mastTiltBack,
      });

      const fl = useGameStore.getState().forklift;
      posRef.current = [fl.position[0], 0, fl.position[2]];

      // 3. Camera modes when driving forklift
      if (cameraMode === 'fps') {
        const eyeY = fl.position[1] + 1.55;
        camera.position.set(fl.position[0], eyeY, fl.position[2]);
        euler.current.set(pitchRef.current, fl.rotationY + yawRef.current, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler.current);
      } else if (cameraMode === 'tps') {
        const dist = 4.8;
        const sinY = Math.sin(fl.rotationY);
        const cosY = Math.cos(fl.rotationY);
        const camX = fl.position[0] + sinY * dist;
        const camZ = fl.position[2] + cosY * dist;
        const camY = fl.position[1] + 2.5 - pitchRef.current * 1.2;
        camera.position.set(camX, Math.max(1.1, camY), camZ);
        camera.lookAt(fl.position[0] - sinY * 0.8, fl.position[1] + 1.1, fl.position[2] - cosY * 0.8);
      } else if (cameraMode === 'forks') {
        const [fx, fy, fz] = computeForkTipsPosition(fl.position, fl.rotationY, fl.forkHeight, fl.mastTilt);
        const sinY = Math.sin(fl.rotationY);
        const cosY = Math.cos(fl.rotationY);
        camera.position.set(fx + sinY * 0.9, fy + 1.15, fz + cosY * 0.9);
        camera.lookAt(fx, fy + 0.1, fz);
      } else {
        camera.position.set(fl.position[0] + 5.5, 13.5, fl.position[2] + 8.5);
        camera.lookAt(fl.position[0], 0.8, fl.position[2]);
      }

      if (workerRef.current) {
        workerRef.current.position.set(fl.position[0], fl.position[1] + 0.35, fl.position[2]);
        workerRef.current.rotation.y = fl.rotationY;
      }
    } else {
      // 2. On-foot movement: combine stick + keyboard movement
      let mx = inputState.moveX;
      let my = inputState.moveY;
      if (inputState.keyLeft) mx -= 1;
      if (inputState.keyRight) mx += 1;
      if (inputState.keyForward) my += 1;
      if (inputState.keyBackward) my -= 1;

      const mag = Math.hypot(mx, my);
      if (mag > 1) {
        mx /= mag;
        my /= mag;
      }

      if (mag > 0.05) {
        const held = state.heldItemId
          ? state.items.find((i) => i.id === state.heldItemId)
          : null;
        const weightPenalty = held
          ? MATERIAL_REGISTRY[held.grade].carrySlowdown
          : 0;
        const baseSpeed = inputState.sprint ? 5.8 : 4.1;
        const speed = baseSpeed * (1 - weightPenalty);

        const sinY = Math.sin(yawRef.current);
        const cosY = Math.cos(yawRef.current);
        const worldMoveX = (-sinY * my + cosY * mx) * speed * dt;
        const worldMoveZ = (-cosY * my - sinY * mx) * speed * dt;

        const [nx, nz] = clampYardPosition(
          posRef.current[0] + worldMoveX,
          posRef.current[2] + worldMoveZ
        );
        const stepMoved = Math.hypot(nx - posRef.current[0], nz - posRef.current[2]);
        strideDistRef.current += stepMoved;
        walkedRef.current += stepMoved;
        if (walkedRef.current > 3 && !state.guideFlags.includes('moved')) {
          state.markGuideFlag('moved');
        }
        if (strideDistRef.current >= (inputState.sprint ? 1.55 : 1.25)) {
          strideDistRef.current = 0;
          audioEngine.playFootstep(inputState.sprint);
        }
        posRef.current = [nx, 0, nz];
      }

      // 3. Position camera according to active mode
      const [px, py, pz] = posRef.current;

      if (cameraMode === 'fps') {
        // Optional head-bob (Settings > Gameplay); off with Reduce motion.
        let bob = 0;
        if (state.settings.headBob && !state.settings.reduceMotion) {
          const amt = Math.min(1, speedRef.current / 4);
          bobPhaseRef.current += dt * (inputState.sprint ? 11.5 : 9) * (amt > 0.05 ? 1 : 0);
          bob = Math.sin(bobPhaseRef.current) * 0.035 * amt;
        }
        camera.position.set(px, py + 1.65 + bob, pz);
        euler.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler.current);
      } else if (cameraMode === 'tps') {
        const dist = 3.8;
        const camX = px + Math.sin(yawRef.current) * dist;
        const camZ = pz + Math.cos(yawRef.current) * dist;
        const camY = py + 2.35 - pitchRef.current * 1.4;
        camera.position.set(camX, Math.max(1.1, camY), camZ);
        camera.lookAt(px, py + 1.35, pz);
      } else {
        // Management overview camera orbiting gently around yard centre
        const orbitDist = 26;
        const camX = px * 0.5 + Math.sin(yawRef.current) * orbitDist;
        const camZ = pz * 0.5 + Math.cos(yawRef.current) * orbitDist;
        camera.position.set(camX, 21, camZ);
        camera.lookAt(px * 0.5, 0.5, pz * 0.5);
      }

      if (workerRef.current) {
        workerRef.current.position.set(px, py, pz);
        workerRef.current.rotation.y = yawRef.current;
      }
    }

    // Avatar animation (visual only): clip from mount / speed / carrying
    {
      const fl = useGameStore.getState().forklift;
      const px = posRef.current[0];
      const pz = posRef.current[2];
      const last = lastPosRef.current;
      const inst = last && dt > 0 ? Math.hypot(px - last[0], pz - last[1]) / dt : 0;
      lastPosRef.current = [px, pz];
      speedRef.current += (Math.min(inst, 8) - speedRef.current) * Math.min(1, dt * 10);
      const clip = selectPlayerClip({
        mounted: fl.isMounted,
        speed: speedRef.current,
        sprinting: inputState.sprint,
        carrying: Boolean(state.heldItemId),
      });
      animRef.current.clip = clip;
      animRef.current.timeScale = locomotionTimeScale(clip, speedRef.current);
    }

    // 4. Center-screen raycast for interaction & placement
    raycaster.current.setFromCamera(screenCenter.current, camera);
    raycaster.current.far = cameraMode === 'overview' ? 46 : 4.2;

    const hits = raycaster.current.intersectObjects(scene.children, true);
    let foundInteract: InteractTarget | null = null;
    let foundDrop: [number, number, number] | null = null;

    for (const hit of hits) {
      const ud = hit.object.userData;
      if (!foundInteract) {
        // Tags may sit on a parent group (e.g. the forklift seat), not the hit mesh
        foundInteract = findInteractTag<InteractTarget>(hit.object);
      }
      if (!foundDrop && ud?.dropSurface) {
        foundDrop = [hit.point.x, hit.point.y, hit.point.z];
      }
      if (foundInteract && foundDrop) break;
    }

    dropPointRef.current = foundDrop;

    const prevHover = state.hoveredTarget;
    const hoverChanged =
      JSON.stringify(prevHover) !== JSON.stringify(foundInteract);
    if (hoverChanged) {
      state.setHoveredTarget(foundInteract);
    }

    // Throttled transform sync back to store for autosave
    syncTimerRef.current += dt;
    if (syncTimerRef.current >= 0.4) {
      syncTimerRef.current = 0;
      state.setPlayerTransform(
        [
          Math.round(posRef.current[0] * 100) / 100,
          0,
          Math.round(posRef.current[2] * 100) / 100,
        ],
        Math.round(yawRef.current * 1000) / 1000,
        Math.round(pitchRef.current * 1000) / 1000
      );
    }
  });

  const boxFigure = (
    <>
      {/* Boots */}
        <mesh position={[-0.14, 0.1, 0]} castShadow>
          <boxGeometry args={[0.16, 0.2, 0.24]} />
          <meshStandardMaterial color="#27221E" roughness={0.9} />
        </mesh>
        <mesh position={[0.14, 0.1, 0]} castShadow>
          <boxGeometry args={[0.16, 0.2, 0.24]} />
          <meshStandardMaterial color="#27221E" roughness={0.9} />
        </mesh>
        {/* Work Jeans */}
        <mesh position={[-0.14, 0.5, 0]} castShadow>
          <boxGeometry args={[0.18, 0.65, 0.2]} />
          <meshStandardMaterial color="#2E4761" roughness={0.85} />
        </mesh>
        <mesh position={[0.14, 0.5, 0]} castShadow>
          <boxGeometry args={[0.18, 0.65, 0.2]} />
          <meshStandardMaterial color="#2E4761" roughness={0.85} />
        </mesh>
        {/* Hi-Vis Safety Vest Torso */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[0.5, 0.62, 0.28]} />
          <meshStandardMaterial color="#E5A91A" roughness={0.6} />
        </mesh>
        {/* Reflective Stripe */}
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[0.52, 0.1, 0.3]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.3} roughness={0.3} />
        </mesh>
        {/* Head + Hard Hat */}
        <mesh position={[0, 1.58, 0]} castShadow>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#D4A373" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.72, 0]} castShadow>
          <sphereGeometry args={[0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#FACC15" roughness={0.35} />
        </mesh>
    </>
  );

  return (
    <group
      ref={workerRef}
      visible={cameraMode !== 'fps'}
      name="player_worker_avatar"
      userData={{ keepShadows: true }}
    >
      {/* the kit faces +Z, the player looks down -Z: turn it round */}
      <group
        rotation={[0, Math.PI, 0]}
        position={mounted ? SEAT_OFFSET[appearance.body] : [0, 0, 0]}
      >
        <HumanModel
          appearance={appearance}
          animRef={animRef}
          fallback={<group rotation={[0, Math.PI, 0]}>{boxFigure}</group>}
        />
      </group>
    </group>
  );
}
