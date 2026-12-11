import type { ContaminationType, MetalGradeId, WireCondition } from './materials';
import {
  createInitialDailyStreak,
  createInitialYardRank,
  normalizeYardRank,
  type DailyStreakState,
  type YardRankState,
} from './yardRank';
import type { CharacterAppearance } from './characterAppearance';
import type { CustomerDeliveryState, PurchaseRecord } from './customers';
import {
  createInitialWireStripperState,
  type WireStripperState,
} from './wireStripper';
import {
  createInitialHydraulicBalerState,
  type FinishedBaleMeta,
  type HydraulicBalerState,
} from './hydraulicBaler';
import type {
  ActiveDismantleJob,
  VehicleState,
  VehicleTransactionRecord,
} from './vehicles';
import {
  createInitialVehicleCrusherState,
  type CrushedVehicleShellMeta,
  type VehicleCrusherState,
} from './vehicleCrusher';
import {
  createInitialForkliftState,
  type ForkliftState,
} from './forklift';
import {
  createInitialFoundryState,
  type FoundryIngotMeta,
  type FoundryState,
} from './foundry';

import {
  createEmptyDailyStats,
  createInitialUpgrades,
  generateContractsForDay,
  generateMarketForecast,
  SHIFT_DURATION_SECONDS,
  type MarketForecastItem,
  type MillContract,
  type ShiftDailyStats,
  type UpgradeLevels,
} from './simulatorSystems';
import {
  computeMetrics,
  createInitialLifetimeStats,
  createProgressionForExistingSave,
  type LifetimeStats,
  type ProgressionState,
} from './progression';

export const SAVE_SCHEMA_VERSION = 11;
const DB_NAME = 'scrapyard_sim_db';
const STORE_NAME = 'saves';

/**
 * Save slots. Slot 1 keeps the original storage keys so existing saves load
 * unchanged; slot 2 (Yard Owner Pass) gets its own suffixed keys. Each slot
 * keeps its own A/B rotation plus a localStorage fallback copy.
 */
export type SaveSlot = 1 | 2;
export const SAVE_SLOTS: SaveSlot[] = [1, 2];
const LAST_SLOT_KEY = 'scrapyard_last_slot';
let activeSlot: SaveSlot = 1;

function slotKeys(slot: SaveSlot) {
  const sfx = slot === 1 ? '' : `_slot${slot}`;
  return {
    rotation: [`autosave_a${sfx}`, `autosave_b${sfx}`] as const,
    activeMeta: `scrapyard_active_slot${sfx}`,
    fallback: `scrapyard_sim_fallback_v1${sfx}`,
    fallbackPrev: `scrapyard_sim_fallback_v1${sfx}_prev`,
  };
}

export function getActiveSaveSlot(): SaveSlot {
  return activeSlot;
}

export function setActiveSaveSlot(slot: SaveSlot): void {
  activeSlot = slot;
  try {
    localStorage.setItem(LAST_SLOT_KEY, String(slot));
  } catch {
    // ignore
  }
}

/** Slot the player used last (for the title screen's Continue). */
export function getLastUsedSaveSlot(): SaveSlot {
  try {
    return localStorage.getItem(LAST_SLOT_KEY) === '2' ? 2 : 1;
  } catch {
    return 1;
  }
}

export type CameraMode = 'fps' | 'tps' | 'overview' | 'forks';
export type EquippedTool = 'hands' | 'magnet';

export interface ScrapPartMeta {
  vehicleId: string;
  componentId: string;
  conditionPct: number;
  label: string;
}

export interface ScrapItemState {
  id: string;
  grade: MetalGradeId;
  weightKg: number;
  position: [number, number, number];
  rotationY: number;
  zone:
    | 'yard'
    | 'scale'
    | 'bin'
    | 'receiving'
    | 'bale_storage'
    | 'parts_rack'
    | 'crusher_output'
    | 'forklift_forks'
    | 'foundry_charge'
    | 'foundry_ingot_pallet';
  sortedBonus: boolean;
  owner?: 'player' | 'customer_offer';
  deliveryLotId?: string;
  contaminationRate?: number;
  contaminationType?: ContaminationType;
  claimedGrade?: MetalGradeId;
  wireCondition?: WireCondition;
  baleMeta?: FinishedBaleMeta;
  partMeta?: ScrapPartMeta;
  crushedShellMeta?: CrushedVehicleShellMeta;
  ingotMeta?: FoundryIngotMeta;
  /** Car this material came from (separated crusher output), for the car-deal ledger. */
  sourceVehicleId?: string;
}

export type GfxSetting = 'auto' | 'low' | 'medium' | 'high';

export interface GameSettings {
  fpsCap: 30 | 60;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  lookSensitivity: number;
  invertY?: boolean;
  leftHandedHud?: boolean;
  /** 0..1, procedural yard ambience bed (added v10; optional, defaulted on load). */
  musicVolume?: number;
  /** 0..1, machine / UI sound effects (added v10). */
  sfxVolume?: number;
  /** Graphics tier override; 'auto' = device heuristic (added v10). */
  gfxTier?: GfxSetting;
  /** Yard Owner Pass: run machines and the shift clock at 2x (ignored without the pass). */
  doubleSpeed?: boolean;
  /** Yard Owner Pass: auto-sort conveyor feeds loose scrap into the matching bins. */
  autoSort?: boolean;
  /* ---- v1.0 settings menu (all optional; defaulted + clamped by normalizeSettings) ---- */
  /** 0..1 master gain over every bus. */
  masterVolume?: number;
  /** 0..1 yard ambience bed (drone + machine hum), separate from the music plucks. */
  ambientVolume?: number;
  /** Silence all audio while the app is in the background. */
  muteInBackground?: boolean;
  /** 0.5..1 multiplier on the tier's device pixel ratio. */
  renderScale?: number;
  shadowsEnabled?: boolean;
  viewDistance?: ViewDistance;
  showFps?: boolean;
  /** 0.7..1.4 multiplier on tone-mapping exposure. */
  brightness?: number;
  /** Vertical look multiplier (lookSensitivity is horizontal). */
  lookSensitivityY?: number;
  /** 0.8..1.3 scale of the touch move stick. */
  joystickSize?: number;
  /** 0.3..1 opacity of the touch move stick. */
  joystickOpacity?: number;
  /** 0.25..1.5 multiplier on vibration length. */
  hapticStrength?: number;
  /** Shift guide card and on-screen control hints. */
  showHints?: boolean;
  headBob?: boolean;
  /** Vertical field of view in degrees (55..85). */
  fov?: number;
  units?: WeightUnit;
  /** Seconds between periodic autosaves (0 = only after actions). */
  autosaveIntervalSec?: number;
  /** 0.85..1.4 UI text scale. */
  textScale?: number;
  /** Text labels / icons next to colour-coded cues. */
  colorblindCues?: boolean;
  reduceMotion?: boolean;
  highContrastHud?: boolean;
  language?: LanguageCode;
}

export type ViewDistance = 'near' | 'medium' | 'far';
export type WeightUnit = 'kg' | 'lb';
export type LanguageCode = 'en' | 'es';

export interface SaveDataV1 {
  cash: number;
  reputation: number;
  xp: number;
  dayNumber: number;
  totalKgSold: number;
  totalSalesCount: number;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  cameraMode: CameraMode;
  heldItemId: string | null;
  marketMultipliers: Record<string, number>;
  items: Array<{
    id: string;
    grade: MetalGradeId;
    weightKg: number;
    position: [number, number, number];
    rotationY: number;
    zone: 'yard' | 'scale' | 'bin';
    sortedBonus: boolean;
  }>;
  settings: GameSettings;
}

export interface SaveDataV2 {
  cash: number;
  reputation: number;
  xp: number;
  dayNumber: number;
  totalKgSold: number;
  totalSalesCount: number;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  cameraMode: CameraMode;
  equippedTool: EquippedTool;
  heldItemId: string | null;
  marketMultipliers: Record<string, number>;
  items: ScrapItemState[];
  activeCustomer: CustomerDeliveryState | null;
  purchaseHistory: PurchaseRecord[];
  settings: GameSettings;
}

export interface SaveDataV3 {
  cash: number;
  reputation: number;
  xp: number;
  dayNumber: number;
  totalKgSold: number;
  totalSalesCount: number;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  cameraMode: CameraMode;
  equippedTool: EquippedTool;
  heldItemId: string | null;
  marketMultipliers: Record<string, number>;
  items: ScrapItemState[];
  activeCustomer: CustomerDeliveryState | null;
  purchaseHistory: PurchaseRecord[];
  wireStripper: WireStripperState;
  settings: GameSettings;
}

export interface SaveDataV4 {
  cash: number;
  reputation: number;
  xp: number;
  dayNumber: number;
  totalKgSold: number;
  totalSalesCount: number;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  cameraMode: CameraMode;
  equippedTool: EquippedTool;
  heldItemId: string | null;
  marketMultipliers: Record<string, number>;
  items: ScrapItemState[];
  activeCustomer: CustomerDeliveryState | null;
  purchaseHistory: PurchaseRecord[];
  wireStripper: WireStripperState;
  hydraulicBaler: HydraulicBalerState;
  settings: GameSettings;
}

export interface SaveDataV5 {
  cash: number;
  reputation: number;
  xp: number;
  dayNumber: number;
  totalKgSold: number;
  totalSalesCount: number;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerPitch: number;
  cameraMode: CameraMode;
  equippedTool: EquippedTool;
  heldItemId: string | null;
  marketMultipliers: Record<MetalGradeId, number>;
  items: ScrapItemState[];
  activeCustomer: CustomerDeliveryState | null;
  purchaseHistory: PurchaseRecord[];
  wireStripper: WireStripperState;
  hydraulicBaler: HydraulicBalerState;
  activeVehicle: VehicleState | null;
  dismantlingJob: ActiveDismantleJob | null;
  stagedShells: VehicleState[];
  vehicleHistory: VehicleTransactionRecord[];
  settings: GameSettings;
}

export interface SaveDataV6 extends SaveDataV5 {
  vehicleCrusher: VehicleCrusherState;
}

export interface SaveDataV7 extends SaveDataV6 {
  forklift: ForkliftState;
}

export interface SaveDataV8 extends SaveDataV7 {
  foundry: FoundryState;
}

export interface SaveDataV9 extends SaveDataV8 {
  upgrades: UpgradeLevels;
  contracts: MillContract[];
  shiftTimeRemainingSec: number;
  dailyStats: ShiftDailyStats;
  marketForecast: MarketForecastItem[];
  shiftGuideDismissed: boolean;
  /** Guide steps whose one-time reward was paid. Optional: absent in saves
   *  written before guide rewards existed (backfilled on load, no lump sum). */
  guideRewardsClaimed?: string[];
  /** Onboarding events the guide watches (added Dec 2026; optional, backfilled on load). */
  guideFlags?: string[];
  /** Cosmetic player look. Optional: absent in saves written before the
   *  customizer existed, and older looks (v1 fields) are migrated on load
   *  by normalizeAppearance(). */
  playerAppearance?: CharacterAppearance;
}

export interface SaveDataV10 extends SaveDataV9 {
  /** Lifetime counters the live state does not keep (capped histories etc.).
   *  Optional only so hand-built / partial saves still load; always written. */
  lifetimeStats?: LifetimeStats;
  /** Daily jobs + unlocked achievements (normalized on load). */
  progression?: ProgressionState;
  /** Objective spine: ids whose reward has already been paid. */
  claimedObjectives?: { id: string; day: number }[];
}

export interface SaveDataV11 extends SaveDataV10 {
  // Optional only so hand-built / partial saves still load; always written.
  /** XP at the start of the current shift (End-of-Day "XP this shift"). */
  shiftStartXp?: number;
  /** Shift quota stars + Yard Rank ladder (normalized on load). */
  yardRank?: YardRankState;
  /** Daily bonus streak (normalized on load). */
  dailyStreak?: DailyStreakState;
}

export interface SavePayload {
  schemaVersion: number;
  savedAtIso: string;
  checksum: string;
  data: SaveDataV11;
}

function normalizeMultipliers(raw: Record<string, number>): Record<MetalGradeId, number> {
  return {
    aluminum_can: raw.aluminum_can ?? 1.0,
    aluminum_sheet: raw.aluminum_sheet ?? 1.0,
    aluminum_bale: raw.aluminum_bale ?? 1.0,
    copper_pipe: raw.copper_pipe ?? 1.0,
    ferrous_steel: raw.ferrous_steel ?? 1.0,
    brass_valve: raw.brass_valve ?? 1.0,
    insulated_copper_wire: raw.insulated_copper_wire ?? 1.0,
    bare_bright_copper: raw.bare_bright_copper ?? 1.0,
    insulation_waste: raw.insulation_waste ?? 1.0,
    auto_battery: raw.auto_battery ?? 1.0,
    catalytic_converter: raw.catalytic_converter ?? 1.0,
    engine_block: raw.engine_block ?? 1.0,
    transmission_unit: raw.transmission_unit ?? 1.0,
    alternator_starter: raw.alternator_starter ?? 1.0,
    wheel_tire: raw.wheel_tire ?? 1.0,
    crushed_vehicle_shell: raw.crushed_vehicle_shell ?? 1.0,
    shred_residue: raw.shred_residue ?? 1.0,
    copper_ingot: raw.copper_ingot ?? 1.0,
    aluminum_ingot: raw.aluminum_ingot ?? 1.0,
    foundry_slag: raw.foundry_slag ?? 1.0,
    stainless_steel: raw.stainless_steel ?? 1.0,
    copper_radiator: raw.copper_radiator ?? 1.0,
  };
}

export function computeSaveChecksum(data: unknown): string {
  const raw = JSON.stringify(data);
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function createSavePayload(data: SaveDataV11): SavePayload {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
    checksum: computeSaveChecksum(data),
    data,
  };
}

export function migrateV1ToV2(v1Data: SaveDataV1): SaveDataV2 {
  return {
    cash: v1Data.cash,
    reputation: v1Data.reputation,
    xp: v1Data.xp,
    dayNumber: v1Data.dayNumber,
    totalKgSold: v1Data.totalKgSold,
    totalSalesCount: v1Data.totalSalesCount,
    playerPosition: v1Data.playerPosition,
    playerYaw: v1Data.playerYaw,
    playerPitch: v1Data.playerPitch,
    cameraMode: v1Data.cameraMode,
    equippedTool: 'hands',
    heldItemId: v1Data.heldItemId,
    marketMultipliers: v1Data.marketMultipliers,
    items: v1Data.items.map((item) => ({
      ...item,
      owner: 'player',
      contaminationRate: 0,
      contaminationType: 'none',
    })),
    activeCustomer: null,
    purchaseHistory: [],
    settings: v1Data.settings,
  };
}

export function migrateV2ToV3(v2Data: SaveDataV2): SaveDataV3 {
  return {
    ...v2Data,
    marketMultipliers: normalizeMultipliers(v2Data.marketMultipliers),
    wireStripper: createInitialWireStripperState(),
  };
}

export function migrateV3ToV4(v3Data: SaveDataV3): SaveDataV4 {
  return {
    ...v3Data,
    marketMultipliers: normalizeMultipliers(v3Data.marketMultipliers),
    hydraulicBaler: createInitialHydraulicBalerState(),
  };
}

export function migrateV4ToV5(v4Data: SaveDataV4): SaveDataV5 {
  return {
    ...v4Data,
    marketMultipliers: normalizeMultipliers(v4Data.marketMultipliers),
    activeVehicle: null,
    dismantlingJob: null,
    stagedShells: [],
    vehicleHistory: [],
  };
}

export function migrateV5ToV6(v5Data: SaveDataV5): SaveDataV6 {
  return {
    ...v5Data,
    marketMultipliers: normalizeMultipliers(v5Data.marketMultipliers),
    vehicleHistory: (v5Data.vehicleHistory ?? []).map((rec) => ({
      ...rec,
      crushingExpenses: rec.crushingExpenses ?? 0,
      crushedCompleted: rec.crushedCompleted ?? false,
      shellRecoveredKg: rec.shellRecoveredKg ?? 0,
    })),
    vehicleCrusher: createInitialVehicleCrusherState(),
  };
}

export function migrateV6ToV7(v6Data: SaveDataV6): SaveDataV7 {
  return {
    ...v6Data,
    marketMultipliers: normalizeMultipliers(v6Data.marketMultipliers),
    forklift: createInitialForkliftState(),
  };
}

export function migrateV7ToV8(v7Data: SaveDataV7): SaveDataV8 {
  return {
    ...v7Data,
    marketMultipliers: normalizeMultipliers(v7Data.marketMultipliers),
    foundry: createInitialFoundryState(),
  };
}

export function migrateV8ToV9(v8Data: SaveDataV8): SaveDataV9 {
  const marketMultipliers = normalizeMultipliers(v8Data.marketMultipliers);
  return {
    ...v8Data,
    marketMultipliers,
    settings: {
      ...v8Data.settings,
      invertY: v8Data.settings.invertY ?? false,
      leftHandedHud: v8Data.settings.leftHandedHud ?? false,
    },
    upgrades: createInitialUpgrades(),
    contracts: generateContractsForDay(v8Data.dayNumber, v8Data.reputation),
    shiftTimeRemainingSec: SHIFT_DURATION_SECONDS,
    dailyStats: createEmptyDailyStats(),
    marketForecast: generateMarketForecast(marketMultipliers),
    shiftGuideDismissed: false,
  };
}

/**
 * v9 -> v10: lifetime stats are seeded from what the save can prove (the capped
 * purchase / vehicle ledgers), and every achievement already met is marked as
 * earned without a payout. Today's daily jobs start from the current totals.
 */
export function migrateV9ToV10(v9: SaveDataV9): SaveDataV10 {
  const lifetimeStats = createInitialLifetimeStats();
  const purchases = (v9.purchaseHistory ?? []) as Array<{ outcome?: string }>;
  const cars = (v9.vehicleHistory ?? []) as Array<{ outcome?: string; recoveredPartsCount?: number }>;
  lifetimeStats.lotsBought = purchases.filter((p) => p.outcome === 'purchased').length;
  lifetimeStats.carsBought = cars.filter((c) => c.outcome === 'purchased').length;
  lifetimeStats.partsPulled = cars.reduce((acc, c) => acc + (c.recoveredPartsCount ?? 0), 0);
  const metrics = computeMetrics({
    totalKgSold: v9.totalKgSold,
    totalSalesCount: v9.totalSalesCount,
    dayNumber: v9.dayNumber,
    cash: v9.cash,
    xp: v9.xp,
    wireStripper: v9.wireStripper ?? { totalProcessedKg: 0 },
    hydraulicBaler: v9.hydraulicBaler ?? { totalBalesProduced: 0 },
    vehicleCrusher: v9.vehicleCrusher ?? { totalShellsCrushed: 0 },
    foundry: v9.foundry ?? { totalBatchesCompleted: 0 },
    upgrades: (v9.upgrades ?? {}) as unknown as Record<string, number>,
    lifetimeStats,
  });
  return {
    ...v9,
    lifetimeStats,
    progression: createProgressionForExistingSave(metrics),
  };
}

/**
 * v10 -> v11 (v1 content): the shift's XP baseline starts at the current XP,
 * the Yard Rank ladder and daily streak start empty (no back-pay), and the
 * market gains the two mid-game grades (stainless, radiators) at par.
 */
export function migrateV10ToV11(v10: SaveDataV10): SaveDataV11 {
  return {
    ...v10,
    marketMultipliers: normalizeMultipliers(v10.marketMultipliers ?? {}),
    shiftStartXp: typeof v10.xp === 'number' ? v10.xp : 0,
    yardRank: createInitialYardRank(),
    dailyStreak: createInitialDailyStreak(),
  };
}

function finalizeMigratedV9(
  v9: SaveDataV9,
  savedAtIso?: string
): SavePayload {
  return finalizeMigratedV10(migrateV9ToV10(v9), savedAtIso);
}

function finalizeMigratedV10(
  v10: SaveDataV10,
  savedAtIso?: string
): SavePayload {
  const v11 = migrateV10ToV11(v10);
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: savedAtIso ?? new Date().toISOString(),
    checksum: computeSaveChecksum(v11),
    data: v11,
  };
}

export function validateSavePayload(raw: unknown): SavePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as {
    schemaVersion?: number;
    savedAtIso?: string;
    checksum?: string;
    data?: unknown;
  };

  if (
    typeof candidate.schemaVersion !== 'number' ||
    !candidate.data ||
    typeof candidate.checksum !== 'string'
  ) {
    return null;
  }

  const dataObj = candidate.data as Partial<SaveDataV11>;
  if (typeof dataObj.cash !== 'number' || !Array.isArray(dataObj.items)) {
    return null;
  }

  const expected = computeSaveChecksum(candidate.data);
  if (expected !== candidate.checksum) {
    return null;
  }

  if (candidate.schemaVersion === 1) {
    const v2 = migrateV1ToV2(candidate.data as SaveDataV1);
    const v3 = migrateV2ToV3(v2);
    const v4 = migrateV3ToV4(v3);
    const v5 = migrateV4ToV5(v4);
    const v6 = migrateV5ToV6(v5);
    const v7 = migrateV6ToV7(v6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 2) {
    const v3 = migrateV2ToV3(candidate.data as SaveDataV2);
    const v4 = migrateV3ToV4(v3);
    const v5 = migrateV4ToV5(v4);
    const v6 = migrateV5ToV6(v5);
    const v7 = migrateV6ToV7(v6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 3) {
    const v4 = migrateV3ToV4(candidate.data as SaveDataV3);
    const v5 = migrateV4ToV5(v4);
    const v6 = migrateV5ToV6(v5);
    const v7 = migrateV6ToV7(v6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 4) {
    const v5 = migrateV4ToV5(candidate.data as SaveDataV4);
    const v6 = migrateV5ToV6(v5);
    const v7 = migrateV6ToV7(v6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 5) {
    const v6 = migrateV5ToV6(candidate.data as SaveDataV5);
    const v7 = migrateV6ToV7(v6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 6) {
    const v7 = migrateV6ToV7(candidate.data as SaveDataV6);
    const v8 = migrateV7ToV8(v7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 7) {
    const v8 = migrateV7ToV8(candidate.data as SaveDataV7);
    return finalizeMigratedV9(migrateV8ToV9(v8), candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 8) {
    return finalizeMigratedV9(
      migrateV8ToV9(candidate.data as SaveDataV8),
      candidate.savedAtIso
    );
  }

  if (candidate.schemaVersion === 9) {
    return finalizeMigratedV9(candidate.data as SaveDataV9, candidate.savedAtIso);
  }

  if (candidate.schemaVersion === 10) {
    return finalizeMigratedV10(candidate.data as SaveDataV10, candidate.savedAtIso);
  }

  if (candidate.schemaVersion !== SAVE_SCHEMA_VERSION) {
    return null;
  }

  return candidate as SavePayload;
}

function openSaveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function idbPut(db: IDBDatabase, key: string, value: SavePayload): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IDB write error'));
  });
}

function idbGet(db: IDBDatabase, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB read error'));
  });
}

/** Parse + validate one stored copy; never throws (a corrupt copy is just `null`). */
export function parseStoredSave(raw: unknown): SavePayload | null {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return validateSavePayload(obj);
  } catch {
    return null;
  }
}

export interface SaveCandidatePick {
  payload: SavePayload | null;
  /** Index of the copy used, in the order given. */
  index: number;
  /** True when a newer-looking copy (earlier in the list) was unreadable and an older backup was used. */
  usedBackup: boolean;
}

/**
 * Pick the newest valid copy among the stored ones (IndexedDB A/B rotation and
 * the two localStorage copies). Order the list from "expected newest" to
 * "oldest backup"; corrupt / truncated / wrong-checksum copies are skipped.
 * Pure, so the recovery rules are unit-tested.
 */
export function pickNewestValidSave(candidates: unknown[]): SaveCandidatePick {
  let best: SavePayload | null = null;
  let bestIdx = -1;
  let firstPresentIdx = -1;
  candidates.forEach((raw, i) => {
    if (raw === null || raw === undefined) return;
    if (firstPresentIdx < 0) firstPresentIdx = i;
    const p = parseStoredSave(raw);
    if (!p) return;
    const t = Date.parse(p.savedAtIso ?? '') || 0;
    const bt = best ? Date.parse(best.savedAtIso ?? '') || 0 : -1;
    if (!best || t > bt) {
      best = p;
      bestIdx = i;
    }
  });
  // Any selected copy after the first present slot is a recovery path. This
  // includes a newer valid inactive IndexedDB copy written just before a crash
  // prevented the active-slot marker from flipping.
  return { payload: best, index: bestIdx, usedBackup: best !== null && firstPresentIdx >= 0 && bestIdx > firstPresentIdx };
}

function isValidAt(c: unknown[], i: number): boolean {
  return parseStoredSave(c[i]) !== null;
}

/** Set by loadLatestSave when the newest copy was damaged and a backup was used. */
let lastLoadUsedBackup = false;
export function lastLoadRecoveredFromBackup(): boolean {
  return lastLoadUsedBackup;
}

/**
 * Crash-safe save. Every save goes to two independent stores:
 *  - IndexedDB A/B rotation: the new copy is written to the slot NOT marked
 *    active, and the active marker flips only after the write transaction
 *    completes (write-then-rename semantics: a crash mid-write leaves the
 *    previous copy intact and still marked active).
 *  - localStorage: the previous copy is kept as `_prev` before the new one is
 *    written, so even a damaged latest copy has a backup next to it.
 */
export async function saveToStorage(
  payload: SavePayload,
  slot: SaveSlot = activeSlot
): Promise<void> {
  const keys = slotKeys(slot);
  const serialized = JSON.stringify(payload);
  try {
    const prev = localStorage.getItem(keys.fallback);
    if (prev) localStorage.setItem(keys.fallbackPrev, prev);
  } catch {
    // Quota: the IndexedDB copies still exist
  }
  try {
    localStorage.setItem(keys.fallback, serialized);
  } catch {
    // Ignore localStorage quota failures
  }

  try {
    const db = await openSaveDb();
    const lastIndexRaw = localStorage.getItem(keys.activeMeta);
    const nextIndex = lastIndexRaw === '0' ? 1 : 0;
    await idbPut(db, keys.rotation[nextIndex], payload);
    localStorage.setItem(keys.activeMeta, String(nextIndex));
    db.close();
  } catch {
    // localStorage fallback already persisted
  }
}

export async function loadLatestSave(slot: SaveSlot = activeSlot): Promise<SavePayload | null> {
  const keys = slotKeys(slot);
  const candidates: unknown[] = [null, null, null, null];
  try {
    const db = await openSaveDb();
    const lastIndexRaw = localStorage.getItem(keys.activeMeta);
    const primaryIndex = lastIndexRaw === '1' ? 1 : 0;
    const secondaryIndex = primaryIndex === 1 ? 0 : 1;
    candidates[0] = await idbGet(db, keys.rotation[primaryIndex]);
    candidates[2] = await idbGet(db, keys.rotation[secondaryIndex]);
    db.close();
  } catch {
    // IndexedDB unavailable: localStorage copies below
  }
  try {
    candidates[1] = localStorage.getItem(keys.fallback);
    candidates[3] = localStorage.getItem(keys.fallbackPrev);
  } catch {
    // ignore
  }
  const pick = pickNewestValidSave(candidates);
  lastLoadUsedBackup = pick.usedBackup;
  return pick.payload;
}

export interface SaveSlotSummary {
  slot: SaveSlot;
  exists: boolean;
  dayNumber?: number;
  cash?: number;
  xp?: number;
  profitableStreak?: number;
  bestShiftProfit?: number;
  savedAtIso?: string;
}

/** Lightweight summary for the title screen's slot picker. */
export async function readSaveSlotSummary(slot: SaveSlot): Promise<SaveSlotSummary> {
  const save = await loadLatestSave(slot);
  if (!save) return { slot, exists: false };
  const yr = normalizeYardRank(save.data.yardRank);
  return {
    slot,
    exists: true,
    dayNumber: save.data.dayNumber,
    cash: save.data.cash,
    xp: save.data.xp,
    profitableStreak: yr.profitableStreak,
    bestShiftProfit: yr.bestShiftProfit,
    savedAtIso: save.savedAtIso,
  };
}

/** Erase one slot (both rotation copies and the fallback). */
export async function clearSaveSlot(slot: SaveSlot = activeSlot): Promise<void> {
  const keys = slotKeys(slot);
  try {
    localStorage.removeItem(keys.fallback);
    localStorage.removeItem(keys.fallbackPrev);
    localStorage.removeItem(keys.activeMeta);
  } catch {
    // Ignore
  }
  try {
    const db = await openSaveDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    keys.rotation.forEach((k) => tx.objectStore(STORE_NAME).delete(k));
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function clearAllSaves(): Promise<void> {
  for (const slot of SAVE_SLOTS) await clearSaveSlot(slot);
}
