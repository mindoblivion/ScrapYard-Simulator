import { BALE_STORAGE_POS } from './hydraulicBaler';
import { FOUNDRY_CHARGE_PAD_POS, FOUNDRY_COOLING_RACK_POS } from './foundry';
import { computeEffectiveItemResaleValue, type MetalGradeId } from './materials';
import type { ScrapItemState } from './saveSystem';
import { getMarketTrendBadge, type MillContract } from './simulatorSystems';
import { FORKLIFT_PARK_POS } from './yardLayout';

export type ForkliftCameraView = 'fps' | 'tps' | 'forks' | 'overview';

export type CarriedLoadType =
  | 'pallet_bales'
  | 'crushed_cube'
  | 'scrap_container'
  | 'ingot_pallet';

export interface ForkliftCarriedLoad {
  loadType: CarriedLoadType;
  itemIds: string[];
  label: string;
  totalWeightKg: number;
  dimensionsCm: [number, number, number];
  baleCount?: number;
  ingotStream?: 'copper' | 'aluminum';
  ingotCount?: number;
}

export interface ForkliftState {
  isMounted: boolean;
  position: [number, number, number];
  rotationY: number;
  speed: number; // m/s (forward > 0, reverse < 0)
  steerAngle: number; // radians (-0.65 to +0.65)
  engineRunning: boolean;
  parkingBrake: boolean;
  fuelLiters: number; // max 45.0 L
  forkHeight: number; // meters: 0.04 to 2.45
  mastTilt: number; // radians: -0.12 (forward) to +0.18 (backward)
  conditionPct: number; // 0 to 100%
  operatingHours: number;
  ratedCapacityKg: number; // 1,600 kg
  carriedLoad: ForkliftCarriedLoad | null;
  stabilityScorePct: number; // 0 to 100%
  isTippedWarning: boolean;
  headlightsOn: boolean;
  strobeOn: boolean;
  reverseBeepActive: boolean;
}

export const FORKLIFT_CONFIG = {
  ratedCapacityKg: 1600,
  maxForwardSpeed: 4.8, // m/s (~17.2 km/h)
  maxReverseSpeed: 3.2, // m/s (~11.5 km/h)
  accelerationRate: 3.5, // m/s^2
  decelerationRate: 4.2, // m/s^2 natural coast
  brakingDeceleration: 9.5, // m/s^2
  maxSteerAngle: 0.65, // ~37 degrees
  steerSpeed: 3.2, // rad/s
  wheelbase: 1.55, // meters between front drive axle and rear steering axle
  trackWidth: 1.05, // meters
  forkMinHeight: 0.04,
  forkMaxHeight: 2.45,
  forkLiftSpeed: 0.42, // m/s
  forkLowerSpeed: 0.48, // m/s
  mastMinTilt: -0.12, // forward dump
  mastMaxTilt: 0.18, // backward cradle
  mastTiltSpeed: 0.16, // rad/s
  fuelCapacityLiters: 45.0,
  fuelBurnPerSecondIdle: 0.002,
  fuelBurnPerSecondDriving: 0.012,
  fuelBurnPerSecondLifting: 0.016,
  refuelCostPerLiter: 1.85,
  serviceCostBase: 65.0,
  forkLengthM: 1.15,
};

export { FORKLIFT_PARK_POS } from './yardLayout';

export function createInitialForkliftState(): ForkliftState {
  return {
    isMounted: false,
    position: [...FORKLIFT_PARK_POS],
    rotationY: 0,
    speed: 0,
    steerAngle: 0,
    engineRunning: false,
    parkingBrake: true,
    fuelLiters: 38.5,
    forkHeight: 0.08,
    mastTilt: 0.04,
    conditionPct: 100,
    operatingHours: 0,
    ratedCapacityKg: FORKLIFT_CONFIG.ratedCapacityKg,
    carriedLoad: null,
    stabilityScorePct: 100,
    isTippedWarning: false,
    headlightsOn: true,
    strobeOn: true,
    reverseBeepActive: false,
  };
}

/**
 * Gameplay reference point for fork-tip reach and pickup alignment.
 * forkHeight is the hydraulic carriage height measured from the yard floor.
 */
export function computeForkTipsPosition(
  forkliftPos: [number, number, number],
  forkliftYaw: number,
  forkHeight: number,
  mastTilt: number
): [number, number, number] {
  const fwdDist = 1.25 + FORKLIFT_CONFIG.forkLengthM * Math.cos(mastTilt);
  const sinY = Math.sin(forkliftYaw);
  const cosY = Math.cos(forkliftYaw);
  const fx = forkliftPos[0] - sinY * fwdDist;
  const fz = forkliftPos[2] - cosY * fwdDist;
  const fy = forkliftPos[1] + forkHeight;
  return [Math.round(fx * 100) / 100, Math.round(fy * 100) / 100, Math.round(fz * 100) / 100];
}

/**
 * World position of the rendered carried-load group, used for persisted item
 * records. This mirrors the load group's local [0, 0.06, -0.62] offset inside
 * the fork carriage [0, forkHeight + 0.08, -0.08].
 */
export function computeForkliftCarriedLoadPosition(
  forkliftPos: [number, number, number],
  forkliftYaw: number,
  forkHeight: number,
  mastTilt: number
): [number, number, number] {
  const mastPivotY = 0.45;
  const mastPivotForward = 0.98;
  const localY = forkHeight + 0.08 + 0.06;
  const localZ = -0.08 - 0.62;
  const tiltedY = localY * Math.cos(mastTilt) - localZ * Math.sin(mastTilt);
  const tiltedZ = localY * Math.sin(mastTilt) + localZ * Math.cos(mastTilt);
  const fwdDist = mastPivotForward - tiltedZ;
  const sinY = Math.sin(forkliftYaw);
  const cosY = Math.cos(forkliftYaw);
  return [
    Math.round((forkliftPos[0] - sinY * fwdDist) * 100) / 100,
    Math.round((forkliftPos[1] + mastPivotY + tiltedY) * 100) / 100,
    Math.round((forkliftPos[2] - cosY * fwdDist) * 100) / 100,
  ];
}

export function computeForkliftStability(
  state: ForkliftState
): { stabilityScorePct: number; isTippedWarning: boolean } {
  let score = 100;
  const loadKg = state.carriedLoad?.totalWeightKg ?? 0;
  const loadRatio = loadKg / FORKLIFT_CONFIG.ratedCapacityKg;

  // Mast height penalty: raising mast elevates center of gravity
  const heightRatio = Math.max(0, (state.forkHeight - 0.3) / 2.15);
  score -= heightRatio * 28 * (1 + loadRatio * 1.5);

  // Speed and turning penalty
  const speedRatio = Math.abs(state.speed) / FORKLIFT_CONFIG.maxForwardSpeed;
  const steerRatio = Math.abs(state.steerAngle) / FORKLIFT_CONFIG.maxSteerAngle;
  const dynamicTurnStrain = speedRatio * steerRatio;
  score -= dynamicTurnStrain * 38 * (1 + heightRatio * 2.0);

  // Forward mast tilt with heavy load reduces longitudinal stability
  if (state.mastTilt < 0 && loadKg > 300) {
    score -= Math.abs(state.mastTilt / 0.12) * 22 * loadRatio;
  }

  // Overweight penalty
  if (loadKg > FORKLIFT_CONFIG.ratedCapacityKg) {
    const overKg = loadKg - FORKLIFT_CONFIG.ratedCapacityKg;
    score -= (overKg / 200) * 35;
  }

  score = Math.max(10, Math.min(100, Math.round(score)));
  const isTippedWarning = score < 40;

  return { stabilityScorePct: score, isTippedWarning };
}

export interface ForkliftPickupCandidate {
  loadType: CarriedLoadType;
  items: ScrapItemState[];
  label: string;
  totalWeightKg: number;
  dimensionsCm: [number, number, number];
  position: [number, number, number];
  distanceToForks: number;
  angleToForks: number;
  heightDelta: number;
  canPickUp: boolean;
  rejectionReason?: string;
}

export function scanForkliftPickupCandidates(
  forkliftState: ForkliftState,
  allItems: ScrapItemState[]
): ForkliftPickupCandidate[] {
  const candidates: ForkliftPickupCandidate[] = [];
  const [fx, fy, fz] = computeForkTipsPosition(
    forkliftState.position,
    forkliftState.rotationY,
    forkliftState.forkHeight,
    forkliftState.mastTilt
  );

  // 1. Check for Aluminum Bale Pallets at Bale Storage or grouped on yard
  const balesAtStorage = allItems.filter(
    (i) => i.grade === 'aluminum_bale' && i.zone === 'bale_storage' && i.owner !== 'customer_offer'
  );

  if (balesAtStorage.length > 0) {
    const totalWeightKg = Math.round(
      balesAtStorage.reduce((acc, b) => acc + b.weightKg, 0) * 10
    ) / 10;
    const dx = BALE_STORAGE_POS[0] - fx;
    const dz = BALE_STORAGE_POS[2] - fz;
    const dist = Math.hypot(dx, dz);
    const heightDelta = Math.abs(fy - 0.12);

    let canPickUp = true;
    let rejectionReason: string | undefined;

    if (dist > 1.85) {
      canPickUp = false;
      rejectionReason = `Forks out of range (${dist.toFixed(1)}m > 1.8m) — pull closer to pallet`;
    } else if (heightDelta > 0.28) {
      canPickUp = false;
      rejectionReason = `Fork height misaligned (${fy.toFixed(2)}m) — lower forks to pallet slots (~0.12m)`;
    } else if (totalWeightKg > FORKLIFT_CONFIG.ratedCapacityKg) {
      canPickUp = false;
      rejectionReason = `Pallet load (${totalWeightKg.toFixed(0)} kg) exceeds forklift rated capacity (${FORKLIFT_CONFIG.ratedCapacityKg} kg)`;
    }

    candidates.push({
      loadType: 'pallet_bales',
      items: balesAtStorage,
      label: `Storage Pallet (${balesAtStorage.length} Aluminum Bales)`,
      totalWeightKg,
      dimensionsCm: [180, 75, 150],
      position: [...BALE_STORAGE_POS],
      distanceToForks: Math.round(dist * 100) / 100,
      angleToForks: 0,
      heightDelta: Math.round(heightDelta * 100) / 100,
      canPickUp,
      rejectionReason,
    });
  }

  // 2. Check for Crushed Vehicle Cubes on ground or output pad
  const crushedCubes = allItems.filter(
    (i) =>
      i.grade === 'crushed_vehicle_shell' &&
      (i.zone === 'yard' || i.zone === 'crusher_output') &&
      i.owner !== 'customer_offer'
  );

  for (const cube of crushedCubes) {
    const dx = cube.position[0] - fx;
    const dz = cube.position[2] - fz;
    const dist = Math.hypot(dx, dz);
    const heightDelta = Math.abs(fy - 0.12);

    let canPickUp = true;
    let rejectionReason: string | undefined;

    if (dist > 1.75) {
      canPickUp = false;
      rejectionReason = `Forks out of range (${dist.toFixed(1)}m) — align directly in front of cube`;
    } else if (heightDelta > 0.25) {
      canPickUp = false;
      rejectionReason = `Fork height too high (${fy.toFixed(2)}m) — lower forks to ground level`;
    } else if (cube.weightKg > FORKLIFT_CONFIG.ratedCapacityKg) {
      canPickUp = false;
      rejectionReason = `Cube weight (${cube.weightKg.toFixed(0)} kg) exceeds capacity (${FORKLIFT_CONFIG.ratedCapacityKg} kg)`;
    }

    const dims = cube.crushedShellMeta?.dimensionsCm ?? [210, 50, 140];
    candidates.push({
      loadType: 'crushed_cube',
      items: [cube],
      label: cube.crushedShellMeta?.compressionLabel ?? `Crushed Vehicle Cube (${cube.weightKg.toFixed(0)} kg)`,
      totalWeightKg: cube.weightKg,
      dimensionsCm: dims,
      position: [...cube.position],
      distanceToForks: Math.round(dist * 100) / 100,
      angleToForks: 0,
      heightDelta: Math.round(heightDelta * 100) / 100,
      canPickUp,
      rejectionReason,
    });
  }

  // 3. Check for loose pallets or individual heavy bales lying on yard ground
  const looseBales = allItems.filter(
    (i) =>
      i.grade === 'aluminum_bale' &&
      i.zone === 'yard' &&
      i.owner !== 'customer_offer'
  );

  for (const bale of looseBales) {
    const dx = bale.position[0] - fx;
    const dz = bale.position[2] - fz;
    const dist = Math.hypot(dx, dz);
    const heightDelta = Math.abs(fy - 0.12);

    let canPickUp = true;
    let rejectionReason: string | undefined;

    if (dist > 1.6) {
      canPickUp = false;
      rejectionReason = `Forks out of range (${dist.toFixed(1)}m)`;
    } else if (heightDelta > 0.22) {
      canPickUp = false;
      rejectionReason = 'Lower forks to ground level';
    }

    candidates.push({
      loadType: 'pallet_bales',
      items: [bale],
      label: `Aluminum Bale (${bale.weightKg.toFixed(0)} kg)`,
      totalWeightKg: bale.weightKg,
      dimensionsCm: [90, 45, 65],
      position: [...bale.position],
      distanceToForks: Math.round(dist * 100) / 100,
      angleToForks: 0,
      heightDelta: Math.round(heightDelta * 100) / 100,
      canPickUp,
      rejectionReason,
    });
  }

  // 4. Check for Cast Ingot Pallets on Foundry Cooling Rack (copper_ingot or aluminum_ingot)
  const palletIngots = allItems.filter(
    (i) =>
      (i.grade === 'copper_ingot' || i.grade === 'aluminum_ingot') &&
      i.zone === 'foundry_ingot_pallet' &&
      i.owner !== 'customer_offer'
  );
  if (palletIngots.length > 0) {
    const totalWeightKg =
      Math.round(palletIngots.reduce((acc, item) => acc + item.weightKg, 0) * 10) / 10;
    const dx = FOUNDRY_COOLING_RACK_POS[0] - fx;
    const dz = FOUNDRY_COOLING_RACK_POS[2] - fz;
    const dist = Math.hypot(dx, dz);
    const heightDelta = Math.abs(fy - 0.14);

    let canPickUp = true;
    let rejectionReason: string | undefined;
    if (dist > 1.85) {
      canPickUp = false;
      rejectionReason = `Forks out of range (${dist.toFixed(1)}m > 1.8m) — align with Foundry Cooling Pallet`;
    } else if (heightDelta > 0.28) {
      canPickUp = false;
      rejectionReason = `Fork height misaligned (${fy.toFixed(2)}m) — lower forks to pallet (~0.14m)`;
    } else if (totalWeightKg > FORKLIFT_CONFIG.ratedCapacityKg) {
      canPickUp = false;
      rejectionReason = `Ingot pallet (${totalWeightKg.toFixed(0)} kg) exceeds forklift capacity (${FORKLIFT_CONFIG.ratedCapacityKg} kg)`;
    }

    const cuCount = palletIngots.filter((i) => i.grade === 'copper_ingot').length;
    const alCount = palletIngots.filter((i) => i.grade === 'aluminum_ingot').length;
    const streamLabel =
      cuCount > 0 && alCount === 0
        ? 'Copper'
        : alCount > 0 && cuCount === 0
          ? 'Aluminum'
          : 'Mixed Metal';

    candidates.push({
      loadType: 'ingot_pallet',
      items: palletIngots,
      label: `Foundry ${streamLabel} Ingot Pallet (${palletIngots.length} ingots)`,
      totalWeightKg,
      dimensionsCm: [120, 48, 100],
      position: [...FOUNDRY_COOLING_RACK_POS],
      distanceToForks: Math.round(dist * 100) / 100,
      angleToForks: 0,
      heightDelta: Math.round(heightDelta * 100) / 100,
      canPickUp,
      rejectionReason,
    });
  }

  // 5. Check for Foundry Charging Container / Staged Feedstock on Foundry Charge Pad
  const chargePadItems = allItems.filter(
    (i) => i.zone === 'foundry_charge' && i.owner !== 'customer_offer'
  );
  if (chargePadItems.length > 0) {
    const totalWeightKg =
      Math.round(chargePadItems.reduce((acc, item) => acc + item.weightKg, 0) * 10) / 10;
    const dx = FOUNDRY_CHARGE_PAD_POS[0] - fx;
    const dz = FOUNDRY_CHARGE_PAD_POS[2] - fz;
    const dist = Math.hypot(dx, dz);
    const heightDelta = Math.abs(fy - 0.14);

    let canPickUp = true;
    let rejectionReason: string | undefined;
    if (dist > 1.85) {
      canPickUp = false;
      rejectionReason = `Forks out of range (${dist.toFixed(1)}m) — pull up to Foundry Charge Pad`;
    } else if (heightDelta > 0.28) {
      canPickUp = false;
      rejectionReason = `Lower forks to Charge Container slots (~0.14m)`;
    } else if (totalWeightKg > FORKLIFT_CONFIG.ratedCapacityKg) {
      canPickUp = false;
      rejectionReason = `Container weight (${totalWeightKg.toFixed(0)} kg) exceeds capacity`;
    }

    candidates.push({
      loadType: 'scrap_container',
      items: chargePadItems,
      label: `Foundry Feed Container (${chargePadItems.length} pcs · ${totalWeightKg.toFixed(0)} kg)`,
      totalWeightKg,
      dimensionsCm: [115, 65, 92],
      position: [...FOUNDRY_CHARGE_PAD_POS],
      distanceToForks: Math.round(dist * 100) / 100,
      angleToForks: 0,
      heightDelta: Math.round(heightDelta * 100) / 100,
      canPickUp,
      rejectionReason,
    });
  }

  return candidates.sort((a, b) => a.distanceToForks - b.distanceToForks);
}

export function updateForkliftKinematics(
  state: ForkliftState,
  inputs: {
    throttle: number; // -1 (reverse) .. +1 (forward)
    steer: number; // -1 (left) .. +1 (right)
    brake: boolean;
    forkRaise: boolean;
    forkLower: boolean;
    tiltFwd: boolean;
    tiltBack: boolean;
  },
  dt: number,
  yardBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): ForkliftState {
  if (!state.isMounted) {
    return state;
  }

  let fuelLiters = state.fuelLiters;
  let operatingHours = state.operatingHours;
  let conditionPct = state.conditionPct;

  // Engine & Fuel burn
  if (state.engineRunning) {
    const baseBurn = FORKLIFT_CONFIG.fuelBurnPerSecondIdle;
    const driveBurn = Math.abs(state.speed) > 0.1 ? FORKLIFT_CONFIG.fuelBurnPerSecondDriving : 0;
    const hydrBurn = inputs.forkRaise || inputs.forkLower || inputs.tiltFwd || inputs.tiltBack
      ? FORKLIFT_CONFIG.fuelBurnPerSecondLifting
      : 0;

    const burn = (baseBurn + driveBurn + hydrBurn) * dt;
    fuelLiters = Math.max(0, fuelLiters - burn);
    operatingHours += dt / 3600;
    conditionPct = Math.max(10, conditionPct - (dt / 3600) * 0.45);

    if (fuelLiters <= 0) {
      return {
        ...state,
        engineRunning: false,
        speed: 0,
        fuelLiters: 0,
        operatingHours,
        conditionPct,
        reverseBeepActive: false,
      };
    }
  }

  // Wear gradually reduces engine response and hydraulic pump speed.
  // Keep a 65% floor so a worn forklift remains usable until it is serviced.
  const conditionFactor = 0.65 + 0.35 * Math.max(0, Math.min(100, state.conditionPct)) / 100;

  // Fork & Mast hydraulics
  let forkHeight = state.forkHeight;
  let mastTilt = state.mastTilt;

  if (state.engineRunning) {
    if (inputs.forkRaise) {
      forkHeight = Math.min(
        FORKLIFT_CONFIG.forkMaxHeight,
        forkHeight + FORKLIFT_CONFIG.forkLiftSpeed * conditionFactor * dt
      );
    } else if (inputs.forkLower) {
      forkHeight = Math.max(
        FORKLIFT_CONFIG.forkMinHeight,
        forkHeight - FORKLIFT_CONFIG.forkLowerSpeed * conditionFactor * dt
      );
    }

    if (inputs.tiltFwd) {
      mastTilt = Math.max(
        FORKLIFT_CONFIG.mastMinTilt,
        mastTilt - FORKLIFT_CONFIG.mastTiltSpeed * conditionFactor * dt
      );
    } else if (inputs.tiltBack) {
      mastTilt = Math.min(
        FORKLIFT_CONFIG.mastMaxTilt,
        mastTilt + FORKLIFT_CONFIG.mastTiltSpeed * conditionFactor * dt
      );
    }
  }

  // Steering kinematics (rear steering axle)
  const targetSteer = inputs.steer * FORKLIFT_CONFIG.maxSteerAngle;
  let steerAngle = state.steerAngle;
  const steerDelta = targetSteer - steerAngle;
  const steerStep = FORKLIFT_CONFIG.steerSpeed * dt;
  if (Math.abs(steerDelta) <= steerStep) {
    steerAngle = targetSteer;
  } else {
    steerAngle += Math.sign(steerDelta) * steerStep;
  }

  // Speed & acceleration
  let speed = state.speed;
  const loadKg = state.carriedLoad?.totalWeightKg ?? 0;
  const loadPenaltyFactor = Math.max(0.5, 1 - (loadKg / FORKLIFT_CONFIG.ratedCapacityKg) * 0.35);
  const driveFactor = conditionFactor * loadPenaltyFactor;
  const maxFwd = FORKLIFT_CONFIG.maxForwardSpeed * driveFactor;
  const maxRev = -FORKLIFT_CONFIG.maxReverseSpeed * driveFactor;

  if (state.engineRunning && !state.parkingBrake) {
    if (inputs.brake) {
      // Physical service brake
      if (speed > 0) {
        speed = Math.max(0, speed - FORKLIFT_CONFIG.brakingDeceleration * dt);
      } else if (speed < 0) {
        speed = Math.min(0, speed + FORKLIFT_CONFIG.brakingDeceleration * dt);
      }
    } else if (inputs.throttle > 0.05) {
      // Forward throttle
      const accel = FORKLIFT_CONFIG.accelerationRate * inputs.throttle * driveFactor;
      speed = Math.min(maxFwd, speed + accel * dt);
    } else if (inputs.throttle < -0.05) {
      // Reverse throttle
      const accel = FORKLIFT_CONFIG.accelerationRate * Math.abs(inputs.throttle) * driveFactor;
      speed = Math.max(maxRev, speed - accel * dt);
    } else {
      // Natural rolling friction coast
      if (speed > 0) {
        speed = Math.max(0, speed - FORKLIFT_CONFIG.decelerationRate * dt);
      } else if (speed < 0) {
        speed = Math.min(0, speed + FORKLIFT_CONFIG.decelerationRate * dt);
      }
    }
  } else {
    // Engine off or parking brake engaged -> stop immediately
    speed = 0;
  }

  // Bicycle vehicle model with rear-wheel steering:
  // Forward heading vector = (-sin(yaw), -cos(yaw))
  let rotationY = state.rotationY;

  if (Math.abs(speed) > 0.01) {
    // Angular velocity omega = (speed / wheelbase) * tan(steerAngle)
    // Note: for rear steering, turning steer right causes vehicle to turn right
    const omega = (speed / FORKLIFT_CONFIG.wheelbase) * Math.tan(-steerAngle);
    rotationY += omega * dt;
  }

  const sinY = Math.sin(rotationY);
  const cosY = Math.cos(rotationY);
  const moveDist = speed * dt;

  let nextX = state.position[0] - sinY * moveDist;
  let nextZ = state.position[2] - cosY * moveDist;

  // Collision clamp within yard boundaries (with 1.1m safety margin for forklift chassis size)
  const margin = 1.1;
  nextX = Math.max(yardBounds.minX + margin, Math.min(yardBounds.maxX - margin, nextX));
  nextZ = Math.max(yardBounds.minZ + margin, Math.min(yardBounds.maxZ - margin, nextZ));

  const reverseBeepActive = state.engineRunning && speed < -0.15;

  const intermediateState: ForkliftState = {
    ...state,
    position: [Math.round(nextX * 1000) / 1000, 0, Math.round(nextZ * 1000) / 1000],
    rotationY: Math.round(rotationY * 1000) / 1000,
    speed: Math.round(speed * 1000) / 1000,
    steerAngle: Math.round(steerAngle * 1000) / 1000,
    forkHeight: Math.round(forkHeight * 1000) / 1000,
    mastTilt: Math.round(mastTilt * 1000) / 1000,
    fuelLiters,
    operatingHours,
    conditionPct,
    reverseBeepActive,
  };

  const { stabilityScorePct, isTippedWarning } = computeForkliftStability(intermediateState);

  return {
    ...intermediateState,
    stabilityScorePct,
    isTippedWarning,
  };
}

/** The one thing to do next in the cab, so a new driver is never stuck. */
export function forkliftNextActionHint(f: {
  engineRunning: boolean;
  parkingBrake: boolean;
  fuelLiters: number;
}): string {
  if (f.fuelLiters <= 0.05) return 'Out of diesel: tap REFUEL (costs cash), or EXIT CAB [Q] and walk.';
  if (!f.engineRunning) return 'Step 1: tap START ENGINE [I].';
  if (f.parkingBrake) return 'Step 2: tap RELEASE BRAKE [P].';
  return 'Hold FWD/REV [W/S] to drive and LEFT/RIGHT [A/D] to steer. Drive up to a bale pallet, car cube or ingot pallet to lift it. EXIT CAB [Q] when done.';
}

export function estimateForkliftLoadScaleValue(
  carriedLoad: ForkliftCarriedLoad | null,
  allItems: ScrapItemState[],
  marketMultipliers: Record<MetalGradeId, number>
): number {
  if (!carriedLoad || carriedLoad.itemIds.length === 0) return 0;
  const idSet = new Set(carriedLoad.itemIds);
  let total = 0;
  for (const it of allItems) {
    if (!idSet.has(it.id)) continue;
    total += computeEffectiveItemResaleValue(it.grade, it.weightKg, marketMultipliers, {
      sortedBonus: it.sortedBonus,
      ownerSorted: it.ownerSorted,
      contaminationRate: it.contaminationRate ?? 0,
      contaminationType: it.contaminationType ?? 'none',
      compressionQualityPct: it.baleMeta?.compressionQualityPct ?? it.crushedShellMeta?.compressionQualityPct,
      partConditionPct: it.partMeta?.conditionPct,
      ingotPurityPct: it.ingotMeta?.purityPct,
      wireCondition: it.wireCondition,
    });
  }
  return Math.round(total * 100) / 100;
}

export interface ForkliftLoadProfitSignals {
  scaleValue: number;
  hotLabel: string | null;
  matchingContract: { title: string; bonusPct: number } | null;
}

export function getForkliftLoadProfitSignals(
  carriedLoad: ForkliftCarriedLoad | null,
  allItems: ScrapItemState[],
  marketMultipliers: Record<MetalGradeId, number>,
  contracts: readonly MillContract[]
): ForkliftLoadProfitSignals {
  const scaleValue = estimateForkliftLoadScaleValue(carriedLoad, allItems, marketMultipliers);
  if (!carriedLoad || carriedLoad.itemIds.length === 0) {
    return { scaleValue: 0, hotLabel: null, matchingContract: null };
  }
  const idSet = new Set(carriedLoad.itemIds);
  const grades = new Set<MetalGradeId>();
  for (const it of allItems) {
    if (idSet.has(it.id)) grades.add(it.grade);
  }
  let bestHot: { label: string; deltaPct: number } | null = null;
  for (const g of grades) {
    const badge = getMarketTrendBadge(g, marketMultipliers);
    if (badge.status === 'hot' && badge.label) {
      if (!bestHot || badge.deltaPct > bestHot.deltaPct) {
        bestHot = { label: badge.label, deltaPct: badge.deltaPct };
      }
    }
  }
  const activeContracts = contracts.filter((c) => !c.completed && grades.has(c.targetGrade));
  const bestContract =
    activeContracts.length > 0
      ? [...activeContracts].sort((a, b) => b.bonusPct - a.bonusPct)[0]
      : null;
  return {
    scaleValue,
    hotLabel: bestHot?.label ?? null,
    matchingContract: bestContract
      ? { title: bestContract.title, bonusPct: bestContract.bonusPct }
      : null,
  };
}

export interface ForkliftDispatchNotice {
  key: string;
  label: string;
  zoneHint: string;
  urgentTag?: string;
}

/**
 * Summarizes ready pallets, cubes, ingots, and machine outputs awaiting pickup
 * so forklift operators can prioritize yard logistics at a glance.
 */
export function getForkliftYardDispatchSummary(params: {
  items: ScrapItemState[];
  foundry?: {
    cyclePhase?: string;
    activeBatchOutput?: { ingotCount: number; stream: string } | null;
  };
  hydraulicBaler?: { uncollectedBale?: unknown | null };
  vehicleCrusher?: { uncollectedOutput?: unknown | null };
  marketMultipliers?: Record<MetalGradeId, number>;
  contracts?: readonly MillContract[];
}): ForkliftDispatchNotice[] {
  const notices: ForkliftDispatchNotice[] = [];
  const { items, foundry, hydraulicBaler, vehicleCrusher, marketMultipliers, contracts } = params;

  const tagForGrade = (grade: MetalGradeId): string | undefined => {
    const order = contracts?.find((c) => !c.completed && c.targetGrade === grade);
    if (order) return `Order +${order.bonusPct}%`;
    if (marketMultipliers) {
      const trend = getMarketTrendBadge(grade, marketMultipliers);
      if (trend.status === 'hot' && trend.label) return trend.label;
    }
    return undefined;
  };

  const coolingIngots = items.filter(
    (i) => i.zone === 'foundry_ingot_pallet' && i.owner !== 'customer_offer'
  );
  if (coolingIngots.length > 0) {
    const kg = Math.round(coolingIngots.reduce((a, b) => a + b.weightKg, 0));
    const grade = coolingIngots[0].grade;
    notices.push({
      key: 'ingot_pallet',
      label: `${coolingIngots.length} Ingot(s) (${kg} kg)`,
      zoneHint: 'Foundry Pallet',
      urgentTag: tagForGrade(grade),
    });
  } else if (foundry?.cyclePhase === 'ingots_ready' && foundry.activeBatchOutput) {
    const grade: MetalGradeId =
      foundry.activeBatchOutput.stream === 'aluminum' ? 'aluminum_ingot' : 'copper_ingot';
    notices.push({
      key: 'foundry_ingots',
      label: `${foundry.activeBatchOutput.ingotCount} ${foundry.activeBatchOutput.stream} ingots ready`,
      zoneHint: 'West Foundry (Collect)',
      urgentTag: tagForGrade(grade),
    });
  }

  const storedBales = items.filter(
    (i) => i.grade === 'aluminum_bale' && i.zone === 'bale_storage' && i.owner !== 'customer_offer'
  );
  if (storedBales.length > 0) {
    const kg = Math.round(storedBales.reduce((a, b) => a + b.weightKg, 0));
    notices.push({
      key: 'bale_pallet',
      label: `${storedBales.length} Bale(s) on Pallet (${kg} kg)`,
      zoneHint: 'South Storage',
      urgentTag: tagForGrade('aluminum_bale'),
    });
  } else if (hydraulicBaler?.uncollectedBale) {
    notices.push({
      key: 'baler_bale',
      label: 'Compressed Bale Ready',
      zoneHint: 'West Baler (Collect)',
      urgentTag: tagForGrade('aluminum_bale'),
    });
  }

  const cubesReady = items.filter(
    (i) =>
      i.grade === 'crushed_vehicle_shell' &&
      i.zone !== 'scale' &&
      i.zone !== 'forklift_forks' &&
      i.owner !== 'customer_offer'
  );
  if (cubesReady.length > 0) {
    const kg = Math.round(cubesReady.reduce((a, b) => a + b.weightKg, 0));
    notices.push({
      key: 'cubes',
      label: `${cubesReady.length} Car Cube(s) (${kg} kg)`,
      zoneHint: 'Crusher / Yard',
      urgentTag: tagForGrade('crushed_vehicle_shell'),
    });
  } else if (vehicleCrusher?.uncollectedOutput) {
    notices.push({
      key: 'crusher_output',
      label: 'Crushed Shell Ready',
      zoneHint: 'East Crusher (Collect)',
      urgentTag: tagForGrade('crushed_vehicle_shell'),
    });
  }

  return notices.slice(0, 3);
}
