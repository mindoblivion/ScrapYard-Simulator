import type { ContaminationType, MetalGradeId, WireCondition } from './materials';
import type { GraphicsQuality } from './quality';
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
  createInitialProgression,
  getYardLevel,
  type ProgressionState,
} from './progression';
import { createInitialCrewState, type CrewState } from './crew';

export const SAVE_SCHEMA_VERSION = 10;
const DB_NAME = 'scrapyard_sim_db';
const STORE_NAME = 'saves';
const SLOT_KEYS = ['autosave_a', 'autosave_b'] as const;
const ACTIVE_SLOT_META_KEY = 'scrapyard_active_slot';
const FALLBACK_LS_KEY = 'scrapyard_sim_fallback_v1';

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
}

export interface GameSettings {
  fpsCap: 30 | 60;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  lookSensitivity: number;
  /** Graphics preset; `auto` follows the detected device tier. Optional in
   * older saves and filled from the defaults when a save is loaded. */
  graphicsQuality?: GraphicsQuality;
}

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
  progression: ProgressionState;
}

export interface SaveDataV10 extends SaveDataV9 {
  crew: CrewState;
}

export interface SavePayload {
  schemaVersion: number;
  savedAtIso: string;
  checksum: string;
  data: SaveDataV10;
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

export function createSavePayload(
  data: SaveDataV8 & { progression?: ProgressionState; crew?: CrewState }
): SavePayload {
  const progression = normalizeProgression(
    data.progression ??
      createInitialProgression(data.dayNumber, getYardLevel(data.xp).level, data.reputation)
  );
  const complete: SaveDataV10 = {
    ...data,
    progression,
    crew: data.crew ?? createInitialCrewState(),
  };
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
    checksum: computeSaveChecksum(complete),
    data: complete,
  };
}

/** Fills in fields added by later phases so older payloads stay usable. */
export function normalizeProgression(progression: ProgressionState): ProgressionState {
  const base = createInitialProgression();
  return {
    ...base,
    ...progression,
    claimedGoals: progression.claimedGoals ?? [],
    upgrades: { ...base.upgrades, ...(progression.upgrades ?? {}) },
    stats: {
      ...base.stats,
      ...(progression.stats ?? {}),
      goalsCompleted: progression.stats?.goalsCompleted ?? 0,
    },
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
  const level = getYardLevel(v8Data.xp).level;
  const progression = createInitialProgression(v8Data.dayNumber, level, v8Data.reputation);
  return {
    ...v8Data,
    marketMultipliers: normalizeMultipliers(v8Data.marketMultipliers),
    progression: {
      ...progression,
      stats: {
        ...progression.stats,
        kgSold: v8Data.totalKgSold,
        piecesSold: v8Data.totalSalesCount,
      },
      lastKnownLevel: level,
    },
  };
}

export function migrateV9ToV10(v9Data: SaveDataV9): SaveDataV10 {
  return {
    ...v9Data,
    marketMultipliers: normalizeMultipliers(v9Data.marketMultipliers),
    crew: createInitialCrewState(),
    progression: normalizeProgression(v9Data.progression),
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

  const dataObj = candidate.data as Partial<SaveDataV9>;
  if (typeof dataObj.cash !== 'number' || !Array.isArray(dataObj.items)) {
    return null;
  }

  const expected = computeSaveChecksum(candidate.data);
  if (expected !== candidate.checksum) {
    return null;
  }

  if (
    candidate.schemaVersion < 1 ||
    candidate.schemaVersion > SAVE_SCHEMA_VERSION
  ) {
    return null;
  }

  let data: unknown = candidate.data;
  let version = candidate.schemaVersion;
  while (version < SAVE_SCHEMA_VERSION) {
    switch (version) {
      case 1:
        data = migrateV1ToV2(data as SaveDataV1);
        break;
      case 2:
        data = migrateV2ToV3(data as SaveDataV2);
        break;
      case 3:
        data = migrateV3ToV4(data as SaveDataV3);
        break;
      case 4:
        data = migrateV4ToV5(data as SaveDataV4);
        break;
      case 5:
        data = migrateV5ToV6(data as SaveDataV5);
        break;
      case 6:
        data = migrateV6ToV7(data as SaveDataV6);
        break;
      case 7:
        data = migrateV7ToV8(data as SaveDataV7);
        break;
      case 8:
        data = migrateV8ToV9(data as SaveDataV8);
        break;
      case 9:
        data = migrateV9ToV10(data as SaveDataV9);
        break;
      default:
        return null;
    }
    version += 1;
  }

  const migrated = data as SaveDataV10;
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: candidate.savedAtIso ?? new Date().toISOString(),
    checksum: computeSaveChecksum(migrated),
    data: migrated,
  };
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

export async function saveToStorage(payload: SavePayload): Promise<void> {
  const serialized = JSON.stringify(payload);
  try {
    localStorage.setItem(FALLBACK_LS_KEY, serialized);
  } catch {
    // Ignore localStorage quota failures
  }

  try {
    const db = await openSaveDb();
    const lastIndexRaw = localStorage.getItem(ACTIVE_SLOT_META_KEY);
    const nextIndex = lastIndexRaw === '0' ? 1 : 0;
    const slotKey = SLOT_KEYS[nextIndex];
    await idbPut(db, slotKey, payload);
    localStorage.setItem(ACTIVE_SLOT_META_KEY, String(nextIndex));
    db.close();
  } catch {
    // localStorage fallback already persisted
  }
}

export async function loadLatestSave(): Promise<SavePayload | null> {
  try {
    const db = await openSaveDb();
    const lastIndexRaw = localStorage.getItem(ACTIVE_SLOT_META_KEY);
    const primaryIndex = lastIndexRaw === '1' ? 1 : 0;
    const secondaryIndex = primaryIndex === 1 ? 0 : 1;

    const primaryRaw = await idbGet(db, SLOT_KEYS[primaryIndex]);
    const primaryValid = validateSavePayload(primaryRaw);
    if (primaryValid) {
      db.close();
      return primaryValid;
    }

    const secondaryRaw = await idbGet(db, SLOT_KEYS[secondaryIndex]);
    const secondaryValid = validateSavePayload(secondaryRaw);
    db.close();
    if (secondaryValid) {
      return secondaryValid;
    }
  } catch {
    // Fall back to localStorage below
  }

  try {
    const lsRaw = localStorage.getItem(FALLBACK_LS_KEY);
    if (!lsRaw) return null;
    return validateSavePayload(JSON.parse(lsRaw));
  } catch {
    return null;
  }
}

export async function clearAllSaves(): Promise<void> {
  try {
    localStorage.removeItem(FALLBACK_LS_KEY);
    localStorage.removeItem(ACTIVE_SLOT_META_KEY);
  } catch {
    // Ignore
  }
  try {
    const db = await openSaveDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore
  }
}
