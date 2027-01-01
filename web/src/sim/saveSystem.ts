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
  customerKey,
  sanitizeCustomerMemory,
  type CustomerMemoryMap,
} from './customerMemory';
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
  VehicleComponentId,
  VehicleDismantleStage,
  VehicleInspectionZoneId,
  VehicleLocation,
  VehicleSellerPersonality,
  VehicleVariantId,
} from './vehicles';
import {
  createInitialVehicleCrusherState,
  type CrushedVehicleShellMeta,
  type VehicleCrusherState,
} from './vehicleCrusher';
import {
  createInitialForkliftState,
  FORKLIFT_CONFIG,
  type ForkliftState,
} from './forklift';
import {
  createInitialFoundryState,
  type FoundryIngotMeta,
  type FoundryState,
  type FoundryBatchOutput,
  type IngotQualityGrade,
} from './foundry';

import {
  createEmptyDailyStats,
  createInitialUpgrades,
  generateContractsForDay,
  generateMarketForecast,
  SHIFT_DURATION_SECONDS,
  type EndOfDaySummary,
  type MarketForecastItem,
  type MillContract,
  type ShiftDailyStats,
  type UpgradeLevels,
} from './simulatorSystems';
import { normalizeYardName } from './yardIdentity';
import { sanitizeShiftBottleneck } from './shiftBottleneck';
import { sanitizeDayCard } from './dayCard';
import {
  computeMetrics,
  createInitialLifetimeStats,
  createProgressionForExistingSave,
  type LifetimeStats,
  type ProgressionState,
} from './progression';
import { normalizeDifficulty, type DifficultyId } from './difficulty';
import { normalizeYardLedger, type YardLedgerState } from './yardLedger';
import { normalizeYardJobs, type YardJobsState } from './yardJobs';
import {
  normalizeOfflineEarnings,
  type OfflineEarningsState,
} from './offlineEarnings';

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
  /** Owner's Touch: player personally sorted it (+25% vs +15%). */
  ownerSorted?: boolean;
  owner?: 'player' | 'customer_offer';
  deliveryLotId?: string;
  contaminationRate?: number;
  contaminationType?: ContaminationType;
  claimedGrade?: MetalGradeId;
  wireCondition?: WireCondition;
  /** Quality carried by recovered crusher-separated material lots. */
  partConditionPct?: number;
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
  /* ---- settings v2 (Dec 31 2026 complete settings menu) ---- */
  /** Shape version of the settings object (absent = v1). */
  settingsVersion?: number;
  /** 3D particle bursts (sparks, dust, cash) and floating dust motes. */
  effectsEnabled?: boolean;
  /** Battery saver: 30 fps, low tier, no effects, lower pixel ratio. */
  batterySaver?: boolean;
  /** 1..1.25 scale of the on-screen HUD buttons (never below the 44 px touch floor). */
  uiScale?: number;
  /** Forklift fork / mast buttons: hold to move, or tap to start and tap to stop. */
  hydraulicsInput?: HydraulicsInput;
  /** Ask before big purchases (>= BIG_SPEND_THRESHOLD, or any vehicle / machine purchase). */
  confirmBigSpends?: boolean;
}

export type HydraulicsInput = 'hold' | 'tap';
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
  /** Day whose shift bell already paid out (stars/bonus/upkeep). Optional:
   *  absent in older saves. Prevents re-ending the same shift for a second
   *  payout after closing the report or reloading. */
  shiftEndedDay?: number | null;
  /** The paid shift's report, so a reload reopens it instead of re-grading. */
  endOfDaySummary?: EndOfDaySummary | null;
  /** Repeat-seller loyalty + deal history, keyed by customer name. Optional:
   *  absent in saves written before the customer memory existed. */
  customerMemory?: CustomerMemoryMap;
  /** Hired yard hand (wage + conveyor). Optional: absent before the crew existed. */
  crew?: { hired: boolean; hiredDay: number | null; hands?: Array<{ id: string; name: string; assignment: string; hiredDay: number | null }> };
  /** Outstanding yard loan. Optional: absent before the yard office existed. */
  loan?: { principal: number; owed: number; paymentPerShift: number } | null;
  /** Today's bulk auction lot. Optional: regenerated for the day when absent. */
  bulkLot?: unknown;
  /** Today's weather. Optional: re-rolled for the day when absent. */
  weather?: { day: number; kind: string };
  /** Chosen machine specialisation (locks the other two). */
  specialization?: string | null;
  /** Per-yard difficulty tier, locked at fresh-yard start. Optional: absent
   *  in saves written before difficulty existed -> Standard on load. No
   *  schema bump; older builds ignore the field. */
  difficulty?: string;
  /** Legacy levels earned by retiring yards (normalized on load). */
  prestige?: { level: number; legacyStars: number; runs: number; lastPrestigeDay: number | null };
  /** Today's daily challenge (re-rolled when it is for another date). */
  dailyChallenge?: unknown;
  /** Daily challenge payouts + streak. */
  dailyChallengeMeta?: { completedDate: string | null; streak: number; best: number; totalCompleted: number };
  /** Player-chosen yard name (Wave A identity). Optional: absent = unnamed;
   *  normalized on load, no schema bump, older builds ignore it. */
  yardName?: string;
  /** "While You Were Out" offline earnings: last-seen stamp + pending claim.
   *  Optional: absent in saves written before offline earnings existed ->
   *  no stamp and no back-pay on first load. No schema bump; older builds
   *  ignore the field (and drop any pending claim if they re-save). */
  offline?: OfflineEarningsState;
  /** Yard Ledger keepsake collection + estate crate offer. Optional:
   *  absent before the Ledger existed -> empty collection, no back-pay, no
   *  retroactive finds. No schema bump; older builds ignore it (and drop
   *  it if they re-save, same as offline earnings). */
  yardLedger?: YardLedgerState;
  /** Gate & Scale daily jobs. Optional: absent before the expansion ->
   *  fresh markers/totals, no back-pay. No schema bump. */
  yardJobs?: YardJobsState;
}

export interface SavePayload {
  schemaVersion: number;
  savedAtIso: string;
  checksum: string;
  data: SaveDataV11;
}

function validMultiplier(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0
    ? Math.max(0.1, Math.min(10, v))
    : 1.0;
}

function normalizeMultipliers(
  raw: Record<string, number> | null | undefined
): Record<MetalGradeId, number> {
  const r = (raw ?? {}) as Record<string, unknown>;
  const m = (k: string) => validMultiplier(r[k]);
  return {
    aluminum_can: m('aluminum_can'),
    aluminum_sheet: m('aluminum_sheet'),
    aluminum_bale: m('aluminum_bale'),
    copper_pipe: m('copper_pipe'),
    ferrous_steel: m('ferrous_steel'),
    brass_valve: m('brass_valve'),
    insulated_copper_wire: m('insulated_copper_wire'),
    bare_bright_copper: m('bare_bright_copper'),
    insulation_waste: m('insulation_waste'),
    auto_battery: m('auto_battery'),
    catalytic_converter: m('catalytic_converter'),
    engine_block: m('engine_block'),
    transmission_unit: m('transmission_unit'),
    alternator_starter: m('alternator_starter'),
    wheel_tire: m('wheel_tire'),
    crushed_vehicle_shell: m('crushed_vehicle_shell'),
    shred_residue: m('shred_residue'),
    copper_ingot: m('copper_ingot'),
    aluminum_ingot: m('aluminum_ingot'),
    foundry_slag: m('foundry_slag'),
    stainless_steel: m('stainless_steel'),
    copper_radiator: m('copper_radiator'),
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
      ...(v8Data.settings ?? ({} as GameSettings)),
      invertY: v8Data.settings?.invertY ?? false,
      leftHandedHud: v8Data.settings?.leftHandedHud ?? false,
    },
    upgrades: createInitialUpgrades(),
    contracts: generateContractsForDay(v8Data.dayNumber, v8Data.reputation, [], 0),
    shiftTimeRemainingSec: SHIFT_DURATION_SECONDS,
    dailyStats: createEmptyDailyStats(),
    marketForecast: generateMarketForecast(marketMultipliers, v8Data.dayNumber),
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

/* ------------------------------------------------------------------ */
/* Load-time sanitizing                                                */
/*                                                                     */
/* The checksum catches accidental corruption, but a checksum-valid    */
/* save can still be malformed: an imported file, a hand-built save,   */
/* or an IndexedDB copy (structured clone preserves NaN/Infinity,      */
/* which JSON.stringify in the checksum renders as null, so a NaN      */
/* field passes the checksum and then poisons every later save).       */
/* sanitizeSaveData repairs only invalid values; a well-formed save    */
/* is returned unchanged (same reference), so the format never moves.  */
/* ------------------------------------------------------------------ */

const GRADE_IDS = new Set(Object.keys(normalizeMultipliers(null)));
const ITEM_ZONES = new Set([
  'yard', 'scale', 'bin', 'receiving', 'bale_storage', 'parts_rack',
  'crusher_output', 'forklift_forks', 'foundry_charge', 'foundry_ingot_pallet',
]);
const CAMERA_MODES = new Set(['fps', 'tps', 'overview', 'forks']);
/** Generous caps: far above anything reachable in play, below overflow. */
const MAX_CASH = 1e12;
const MAX_ITEM_WEIGHT_KG = 100_000;

function isObj(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}
function fin(v: unknown, fallback: number): number {
  // `+ 0` normalizes -0 (JSON round-trips it to 0, breaking deep equality).
  return typeof v === 'number' && Number.isFinite(v) ? v + 0 : fallback;
}
function nonNeg(v: unknown, fallback = 0, cap = Number.MAX_SAFE_INTEGER): number {
  const n = fin(v, fallback);
  return Math.max(0, Math.min(cap, n));
}
function vec3(v: unknown): [number, number, number] | null {
  if (!Array.isArray(v) || v.length < 3) return null;
  const [x, y, z] = v;
  if (![x, y, z].every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1000)) {
    return null;
  }
  return [x as number, y as number, z as number];
}

/** Replace NaN/Infinity anywhere in the tree with 0 (copy-on-write). */
function scrubNonFinite(value: unknown): unknown {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((v) => {
      const c = scrubNonFinite(v);
      if (c !== v) changed = true;
      return c;
    });
    return changed ? out : value;
  }
  if (isObj(value)) {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const c = scrubNonFinite(v);
      if (c !== v) changed = true;
      out[k] = c;
    }
    return changed ? out : value;
  }
  return value;
}

/**
 * Machine state from a save, with any missing/wrong-typed field taken from
 * the machine's initial state. Extra fields from a newer build are kept.
 */
function mergeMachineState<T extends object>(initial: T, raw: unknown): T {
  if (!isObj(raw)) return initial;
  const out: Record<string, unknown> = { ...raw };
  for (const [k, iv] of Object.entries(initial as Record<string, unknown>)) {
    const rv = raw[k];
    if (typeof iv === 'number' && !(typeof rv === 'number' && Number.isFinite(rv))) out[k] = iv;
    else if (typeof iv === 'boolean' && typeof rv !== 'boolean') out[k] = iv;
    else if (typeof iv === 'string' && typeof rv !== 'string') out[k] = iv;
    else if (Array.isArray(iv) && !Array.isArray(rv)) out[k] = [...iv];
    else if (
      iv === null &&
      rv !== null &&
      rv !== undefined &&
      typeof rv !== 'string' &&
      !isObj(rv) &&
      !Array.isArray(rv)
    )
      out[k] = null;
    else if (k === 'position' && !vec3(rv)) out[k] = iv;
  }
  return out as T;
}

const CONTAMINATION_TYPES = new Set(['none', 'oil_grease', 'insulation_coat', 'iron_core']);
const WIRE_CONDITIONS = new Set(['clean_wire', 'mixed_wire', 'heavy_insulated', 'damaged_contaminated']);

function sanitizeMachineLoadItems(
  raw: unknown,
  allowedGrades?: Set<string>
): Array<Record<string, unknown>> {
  const seenItemIds = new Set<string>();
  return objArray<Record<string, unknown>>(raw)
    .filter((entry) => {
      if (typeof entry.itemId !== 'string' || !entry.itemId ||
          typeof entry.grade !== 'string' || !GRADE_IDS.has(entry.grade) ||
          (allowedGrades !== undefined && !allowedGrades.has(entry.grade)) ||
          fin(entry.weightKg, 0) <= 0 || seenItemIds.has(entry.itemId)) return false;
      seenItemIds.add(entry.itemId);
      return true;
    })
    .slice(0, 12)
    .map((entry) => ({
      itemId: entry.itemId as string,
      grade: entry.grade as MetalGradeId,
      weightKg: Math.min(MAX_ITEM_WEIGHT_KG, fin(entry.weightKg, 0)),
      contaminationRate: Math.max(0, Math.min(0.65, fin(entry.contaminationRate, 0))),
      contaminationType: CONTAMINATION_TYPES.has(String(entry.contaminationType))
        ? entry.contaminationType as ContaminationType
        : 'none',
      inputValueAtLoad: nonNeg(entry.inputValueAtLoad, 0, MAX_CASH),
      label: boundedText(entry.label, 'Material', 100),
    }));
}


const VEHICLE_PERSONALITIES = new Set(['regular_owner', 'urgent_seller', 'bargain_hunter', 'commercial_fleet']);
const VEHICLE_ZONES = ['exterior', 'damage', 'wheels', 'engine', 'interior', 'completeness'] as const;
const VEHICLE_COMPONENTS = new Set([
  'wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr', 'battery', 'radiator', 'exterior_trim',
  'catalytic_converter', 'alternator', 'starter', 'engine', 'transmission', 'copper_wiring',
  'aluminum_parts', 'steel_body',
]);
const VEHICLE_STAGES = new Set(['A', 'B', 'C']);
const VEHICLE_LOCATIONS = new Set(['intake_pad', 'dismantling_bay', 'shell_staging']);
const VEHICLE_VARIANTS = new Set(['sedan', 'pickup', 'van']);
const FOUNDRY_STREAMS = new Set(['copper', 'aluminum']);
const FOUNDRY_QUALITY_GRADES = new Set([
  'High-Purity Mill Grade', 'Industrial Grade A', 'Standard Alloy Ingot', 'Impure / High-Dross',
]);
const BALE_QUALITIES = new Set(['Mill Grade A', 'Standard Grade B', 'Contaminated / Loose']);
const CRUSHER_PROGRAMS = new Set(['standard_cube', 'high_density_slab', 'gentle_recovery']);
const CRUSHER_COMPRESSION_LABELS = new Set(['High-Density Slab', 'Standard Car Cube', 'Low-Compaction Bale']);
const FORKLIFT_LOAD_TYPES = new Set(['pallet_bales', 'crushed_cube', 'scrap_container', 'ingot_pallet']);
const CUSTOMER_PERSONALITIES = new Set(['regular', 'bargain_hunter', 'urgent_seller', 'commercial_supplier', 'unreliable_seller']);
const CUSTOMER_STATUSES = new Set(['arriving', 'waiting', 'leaving_sold', 'leaving_rejected']);
const PURCHASE_OUTCOMES = new Set(['purchased', 'rejected']);

function boundedText(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback;
}
function boundedNumber(value: unknown, min: number, max: number, fallback: number): number {
  return Math.max(min, Math.min(max, fin(value, fallback)));
}
function positiveVec3(value: unknown): [number, number, number] | null {
  const v = vec3(value);
  return v && v.every((n) => n > 0) ? v : null;
}

function sanitizeVehicleState(raw: unknown): VehicleState | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const position = vec3(raw.position) ?? ([0, 0, 0] as [number, number, number]);
  const seller = isObj(raw.seller) ? raw.seller : {};
  const inspectionRaw = isObj(raw.inspection) ? raw.inspection : {};
  const componentsRaw = Array.isArray(raw.components) ? raw.components : [];
  const fluids = isObj(raw.fluids) ? raw.fluids : {};
  const shell = isObj(raw.shellComposition) ? raw.shellComposition : {};
  const personality = VEHICLE_PERSONALITIES.has(String(seller.personality))
    ? seller.personality as VehicleSellerPersonality
    : 'regular_owner';
  const maxRounds = Math.floor(boundedNumber(seller.maxRounds, 1, 10, 3));
  const inspection = Object.fromEntries(VEHICLE_ZONES.map((zone) => {
    const record = isObj(inspectionRaw[zone]) ? inspectionRaw[zone] as Record<string, unknown> : {};
    return [zone, {
      zone,
      label: boundedText(record.label, zone, 60),
      inspected: record.inspected === true,
      conditionPct: boundedNumber(record.conditionPct, 0, 100, 100),
      summary: boundedText(record.summary, '', 240),
      hiddenDefectFound: typeof record.hiddenDefectFound === 'string'
        ? record.hiddenDefectFound.slice(0, 160)
        : null,
    }];
  })) as VehicleState['inspection'];

  const seenComponentIds = new Set<string>();
  const components = objArray<Record<string, unknown>>(componentsRaw)
    .filter((component) => {
      const id = String(component.id);
      if (!VEHICLE_COMPONENTS.has(id) ||
          !VEHICLE_STAGES.has(String(component.stage)) ||
          !VEHICLE_ZONES.includes(component.inspectZone as typeof VEHICLE_ZONES[number]) ||
          typeof component.outputGrade !== 'string' || !GRADE_IDS.has(component.outputGrade) ||
          fin(component.weightKg, 0) <= 0 || seenComponentIds.has(id)) return false;
      seenComponentIds.add(id);
      return true;
    })
    .slice(0, 32)
    .map((component) => ({
      id: component.id as VehicleComponentId,
      label: boundedText(component.label, String(component.id), 80),
      stage: component.stage as VehicleDismantleStage,
      inspectZone: component.inspectZone as VehicleInspectionZoneId,
      outputGrade: component.outputGrade as MetalGradeId,
      weightKg: nonNeg(component.weightKg, 0, MAX_ITEM_WEIGHT_KG),
      conditionPct: boundedNumber(component.conditionPct, 0, 100, 0),
      present: component.present === true,
      removed: component.removed === true,
      dismantleDurationSec: nonNeg(component.dismantleDurationSec, 0, 1e6),
      dismantleExpense: nonNeg(component.dismantleExpense, 0, MAX_CASH),
      ...(WIRE_CONDITIONS.has(String(component.wireCondition))
        ? { wireCondition: component.wireCondition as WireCondition }
        : {}),
    }));

  const location = VEHICLE_LOCATIONS.has(String(raw.location))
    ? raw.location as VehicleLocation
    : 'shell_staging';
  const variant = VEHICLE_VARIANTS.has(String(raw.variant))
    ? raw.variant as VehicleVariantId
    : 'sedan';
  return {
    id: raw.id,
    variant,
    modelName: boundedText(raw.modelName, 'Unknown vehicle', 100),
    year: Math.floor(boundedNumber(raw.year, 1950, 2100, 2000)),
    vinShort: boundedText(raw.vinShort, '', 20),
    paintColor: boundedText(raw.paintColor, '#777777', 48),
    rustFactor: boundedNumber(raw.rustFactor, 0, 1, 0),
    owner: raw.owner === 'seller_offer' ? 'seller_offer' : 'player',
    location,
    position,
    rotationY: fin(raw.rotationY, 0),
    hoodOpen: raw.hoodOpen === true,
    overallConditionPct: boundedNumber(raw.overallConditionPct, 0, 100, 100),
    seller: {
      name: boundedText(seller.name, 'Unknown seller', 80),
      personality,
      personalityLabel: boundedText(seller.personalityLabel, 'Regular Owner', 80),
      jacketColor: boundedText(seller.jacketColor, '#777777', 48),
      dialogue: boundedText(seller.dialogue, '', 320),
      urgency: boundedNumber(seller.urgency, 0, 100, 0),
      patience: boundedNumber(seller.patience, 0, 100, 50),
      maxRounds,
      round: Math.floor(boundedNumber(seller.round, 1, maxRounds, 1)),
      askingPrice: nonNeg(seller.askingPrice, 0, MAX_CASH),
      currentCounterPrice: typeof seller.currentCounterPrice === 'number' && Number.isFinite(seller.currentCounterPrice)
        ? nonNeg(seller.currentCounterPrice, 0, MAX_CASH) : null,
      lastPlayerOffer: typeof seller.lastPlayerOffer === 'number' && Number.isFinite(seller.lastPlayerOffer)
        ? nonNeg(seller.lastPlayerOffer, 0, MAX_CASH) : null,
      minAcceptablePrice: nonNeg(seller.minAcceptablePrice, 0, MAX_CASH),
      claimedConditionLabel: boundedText(seller.claimedConditionLabel, 'Used condition', 80),
      knownDefects: (stringArray(seller.knownDefects) ?? []).slice(0, 20).map((v) => v.slice(0, 160)),
      hiddenDefects: (stringArray(seller.hiddenDefects) ?? []).slice(0, 20).map((v) => v.slice(0, 160)),
    },
    purchasePrice: nonNeg(raw.purchasePrice, 0, MAX_CASH),
    dismantlingExpensesPaid: nonNeg(raw.dismantlingExpensesPaid, 0, MAX_CASH),
    revenueEarnedFromParts: nonNeg(raw.revenueEarnedFromParts, 0, MAX_CASH),
    estimatedTrueRecoveryValue: nonNeg(raw.estimatedTrueRecoveryValue, 0, MAX_CASH),
    inspection,
    components,
    fluids: {
      engineOilLiters: nonNeg(fluids.engineOilLiters, 0, 100),
      coolantLiters: nonNeg(fluids.coolantLiters, 0, 100),
      oilDrained: fluids.oilDrained === true,
      coolantDrained: fluids.coolantDrained === true,
      spilledPenaltyApplied: fluids.spilledPenaltyApplied === true,
      disposalCostPaid: nonNeg(fluids.disposalCostPaid, 0, MAX_CASH),
      recycledFluidCredit: nonNeg(fluids.recycledFluidCredit, 0, MAX_CASH),
      spillCleanupFine: nonNeg(fluids.spillCleanupFine, 0, MAX_CASH),
    },
    shellCompleted: raw.shellCompleted === true,
    shellRemainingWeightKg: nonNeg(raw.shellRemainingWeightKg, 0, MAX_ITEM_WEIGHT_KG),
    shellComposition: {
      steelKg: nonNeg(shell.steelKg, 0, MAX_ITEM_WEIGHT_KG),
      aluminumKg: nonNeg(shell.aluminumKg, 0, MAX_ITEM_WEIGHT_KG),
      copperKg: nonNeg(shell.copperKg, 0, MAX_ITEM_WEIGHT_KG),
      nonMetallicKg: nonNeg(shell.nonMetallicKg, 0, MAX_ITEM_WEIGHT_KG),
    },
    recoveredItemIds: (stringArray(raw.recoveredItemIds) ?? []).slice(0, 100),
    crushed: raw.crushed === true,
  };
}

function sanitizeFinishedBaleMeta(raw: unknown): FinishedBaleMeta | null {
  if (!isObj(raw) || typeof raw.baleId !== 'string' || raw.materialType !== 'aluminum') return null;
  const composition = objArray<Record<string, unknown>>(raw.composition)
    .filter((entry) =>
      (entry.grade === 'aluminum_can' || entry.grade === 'aluminum_sheet') &&
      fin(entry.weightKg, 0) > 0
    )
    .slice(0, 6)
    .map((entry) => ({
      grade: entry.grade as MetalGradeId,
      weightKg: nonNeg(entry.weightKg, 0, 18),
      ratio: boundedNumber(entry.ratio, 0, 1, 0),
    }));
  const totalWeightKg = composition.reduce((sum, entry) => sum + entry.weightKg, 0);
  const dimensionsCm = positiveVec3(raw.dimensionsCm);
  if (!composition.length || totalWeightKg < 1.5 || totalWeightKg > 18 || !dimensionsCm) return null;
  return {
    baleId: raw.baleId.slice(0, 100),
    materialType: 'aluminum',
    composition,
    totalWeightKg,
    dimensionsCm,
    compressionQuality: BALE_QUALITIES.has(String(raw.compressionQuality))
      ? raw.compressionQuality as FinishedBaleMeta['compressionQuality']
      : 'Standard Grade B',
    compressionQualityPct: boundedNumber(raw.compressionQualityPct, 0, 100, 0),
    producedDay: Math.max(1, Math.floor(nonNeg(raw.producedDay, 1, 1e9))),
    estimatedResaleValue: nonNeg(raw.estimatedResaleValue, 0, MAX_CASH),
    powerCostPaid: nonNeg(raw.powerCostPaid, 0, MAX_CASH),
  };
}

function sanitizeFoundryBatchOutput(raw: unknown): FoundryBatchOutput | null {
  if (
    !isObj(raw) ||
    typeof raw.batchId !== 'string' ||
    !FOUNDRY_STREAMS.has(String(raw.stream))
  ) return null;
  const ingotWeightEachKg = Array.isArray(raw.ingotWeightEachKg)
    ? raw.ingotWeightEachKg
        .filter((weight): weight is number => typeof weight === 'number' && Number.isFinite(weight) && weight > 0)
        .slice(0, 12)
        .map((weight) => Math.min(MAX_ITEM_WEIGHT_KG, weight))
    : [];
  if (!ingotWeightEachKg.length) return null;
  const totalIngotsKg = ingotWeightEachKg.reduce((sum, weight) => sum + weight, 0);
  return {
    batchId: raw.batchId.slice(0, 100),
    stream: raw.stream as FoundryBatchOutput['stream'],
    ingotCount: ingotWeightEachKg.length,
    ingotWeightEachKg,
    totalIngotsKg,
    recoverableResidueKg: nonNeg(raw.recoverableResidueKg, 0, MAX_ITEM_WEIGHT_KG),
    accountedProcessLossKg: nonNeg(raw.accountedProcessLossKg, 0, MAX_ITEM_WEIGHT_KG),
    originalFeedstockKg: nonNeg(raw.originalFeedstockKg, totalIngotsKg, MAX_ITEM_WEIGHT_KG),
    purityPct: boundedNumber(raw.purityPct, 0, 100, 0),
    qualityGrade: FOUNDRY_QUALITY_GRADES.has(String(raw.qualityGrade))
      ? raw.qualityGrade as IngotQualityGrade
      : 'Standard Alloy Ingot',
    recoveryYieldPct: boundedNumber(raw.recoveryYieldPct, 0, 100, 0),
    sourceMaterialLabel: boundedText(raw.sourceMaterialLabel, 'Recovered feedstock', 120),
    productionCostPaid: nonNeg(raw.productionCostPaid, 0, MAX_CASH),
  };
}

function sanitizeCrushedShellMeta(raw: unknown): CrushedVehicleShellMeta | null {
  if (!isObj(raw)) return null;
  const vehicleId = typeof raw.vehicleId === 'string' && raw.vehicleId
    ? raw.vehicleId
    : typeof raw.crushedId === 'string' && raw.crushedId ? raw.crushedId : null;
  if (!vehicleId) return null;
  const crushedWeightKg = nonNeg(raw.crushedWeightKg, 0, MAX_ITEM_WEIGHT_KG);
  if (crushedWeightKg <= 0) return null;
  const dimensionsCm = positiveVec3(raw.dimensionsCm) ?? ([120, 80, 60] as [number, number, number]);
  const recoveredRaw = isObj(raw.recoveredBreakdown) ? raw.recoveredBreakdown : {};
  const outputItems = objArray<Record<string, unknown>>(raw.outputItems)
    .filter((item) =>
      typeof item.grade === 'string' &&
      GRADE_IDS.has(item.grade) &&
      typeof item.label === 'string' &&
      fin(item.weightKg, 0) > 0
    )
    .slice(0, 12)
    .map((item) => ({
      grade: item.grade as MetalGradeId,
      label: boundedText(item.label, 'Recovered material', 100),
      weightKg: nonNeg(item.weightKg, 0, MAX_ITEM_WEIGHT_KG),
      contaminationRate: boundedNumber(item.contaminationRate, 0, 1, 0),
      contaminationType: CONTAMINATION_TYPES.has(String(item.contaminationType))
        ? item.contaminationType as ContaminationType
        : 'none',
      partConditionPct: boundedNumber(item.partConditionPct, 0, 100, 100),
    }));
  const originalShellWeightKg = nonNeg(raw.originalShellWeightKg, crushedWeightKg, MAX_ITEM_WEIGHT_KG);
  if (originalShellWeightKg <= 0) return null;
  return {
    crushedId: boundedText(raw.crushedId, `${vehicleId}-crushed`, 100),
    vehicleId: vehicleId.slice(0, 100),
    modelName: boundedText(raw.modelName, 'Unknown vehicle', 100),
    vinShort: boundedText(raw.vinShort, '', 20),
    paintColor: boundedText(raw.paintColor, '#777777', 48),
    program: CRUSHER_PROGRAMS.has(String(raw.program))
      ? raw.program as CrushedVehicleShellMeta['program']
      : 'standard_cube',
    originalShellWeightKg,
    crushedWeightKg: Math.min(originalShellWeightKg, crushedWeightKg),
    dimensionsCm,
    compressionQualityPct: boundedNumber(raw.compressionQualityPct, 0, 100, 0),
    compressionLabel: CRUSHER_COMPRESSION_LABELS.has(String(raw.compressionLabel))
      ? raw.compressionLabel as CrushedVehicleShellMeta['compressionLabel']
      : 'Standard Car Cube',
    energyCostPaid: nonNeg(raw.energyCostPaid, 0, MAX_CASH),
    residueDisposalFeePaid: nonNeg(raw.residueDisposalFeePaid, 0, MAX_CASH),
    contaminationRate: boundedNumber(raw.contaminationRate, 0, 1, 0),
    contaminationType: CONTAMINATION_TYPES.has(String(raw.contaminationType))
      ? raw.contaminationType as ContaminationType
      : 'none',
    recoveredBreakdown: {
      steelKg: nonNeg(recoveredRaw.steelKg, 0, MAX_ITEM_WEIGHT_KG),
      aluminumKg: nonNeg(recoveredRaw.aluminumKg, 0, MAX_ITEM_WEIGHT_KG),
      copperKg: nonNeg(recoveredRaw.copperKg, 0, MAX_ITEM_WEIGHT_KG),
      residueKg: nonNeg(recoveredRaw.residueKg, 0, MAX_ITEM_WEIGHT_KG),
      processLossKg: nonNeg(recoveredRaw.processLossKg, 0, MAX_ITEM_WEIGHT_KG),
    },
    outputItems,
    producedDay: Math.max(1, Math.floor(nonNeg(raw.producedDay, 1, 1e9))),
    estimatedCubeValue: nonNeg(raw.estimatedCubeValue, 0, MAX_CASH),
    estimatedSeparatedValue: nonNeg(raw.estimatedSeparatedValue, 0, MAX_CASH),
  };
}

function sanitizeForkliftState(raw: unknown, items: ScrapItemState[]): ForkliftState {
  const initial = createInitialForkliftState();
  const state = mergeMachineState(initial, raw);
  const rawLoad = isObj(state.carriedLoad) ? state.carriedLoad as unknown as Record<string, unknown> : null;
  let carriedLoad: ForkliftState['carriedLoad'] = null;
  if (rawLoad && FORKLIFT_LOAD_TYPES.has(String(rawLoad.loadType)) && Array.isArray(rawLoad.itemIds)) {
    const loadType = rawLoad.loadType as NonNullable<ForkliftState['carriedLoad']>['loadType'];
    const byId = new Map(items.map((item) => [item.id, item]));
    const ids = [...new Set(rawLoad.itemIds.filter((id): id is string => typeof id === 'string'))].slice(0, 12);
    const loaded = ids
      .map((id) => byId.get(id))
      .filter((item): item is ScrapItemState => {
        if (!item || item.zone !== 'forklift_forks') return false;
        if (loadType === 'pallet_bales') return item.grade === 'aluminum_bale' && isObj(item.baleMeta);
        if (loadType === 'crushed_cube') return isObj(item.crushedShellMeta);
        if (loadType === 'ingot_pallet') return isObj(item.ingotMeta) && (item.grade === 'copper_ingot' || item.grade === 'aluminum_ingot');
        return true;
      });
    const totalWeightKg = loaded.reduce((sum, item) => sum + item.weightKg, 0);
    const ingotStreams = new Set(loaded.map((item) => isObj(item.ingotMeta) ? String(item.ingotMeta.stream) : ''));
    if (
      loaded.length > 0 &&
      totalWeightKg > 0 &&
      totalWeightKg <= FORKLIFT_CONFIG.ratedCapacityKg &&
      (loadType !== 'ingot_pallet' || (ingotStreams.size === 1 && FOUNDRY_STREAMS.has([...ingotStreams][0])))
    ) {
      const dimensionsCm = positiveVec3(rawLoad.dimensionsCm) ?? ([100, 100, 100] as [number, number, number]);
      carriedLoad = {
        loadType,
        itemIds: loaded.map((item) => item.id),
        label: boundedText(rawLoad.label, 'Forklift load', 100),
        totalWeightKg,
        dimensionsCm,
        ...(loadType === 'pallet_bales' ? { baleCount: loaded.length } : {}),
        ...(loadType === 'ingot_pallet'
          ? { ingotCount: loaded.length, ingotStream: [...ingotStreams][0] as 'copper' | 'aluminum' }
          : {}),
      };
    }
  }
  return {
    ...state,
    isMounted: state.isMounted === true,
    position: vec3(state.position) ?? initial.position,
    rotationY: fin(state.rotationY, 0),
    speed: boundedNumber(state.speed, -FORKLIFT_CONFIG.maxReverseSpeed, FORKLIFT_CONFIG.maxForwardSpeed, 0),
    steerAngle: boundedNumber(state.steerAngle, -FORKLIFT_CONFIG.maxSteerAngle, FORKLIFT_CONFIG.maxSteerAngle, 0),
    engineRunning: state.engineRunning === true,
    parkingBrake: state.parkingBrake === true,
    fuelLiters: boundedNumber(state.fuelLiters, 0, FORKLIFT_CONFIG.fuelCapacityLiters, initial.fuelLiters),
    forkHeight: boundedNumber(state.forkHeight, FORKLIFT_CONFIG.forkMinHeight, FORKLIFT_CONFIG.forkMaxHeight, initial.forkHeight),
    mastTilt: boundedNumber(state.mastTilt, FORKLIFT_CONFIG.mastMinTilt, FORKLIFT_CONFIG.mastMaxTilt, initial.mastTilt),
    conditionPct: boundedNumber(state.conditionPct, 0, 100, 100),
    operatingHours: nonNeg(state.operatingHours, 0, 1e7),
    ratedCapacityKg: FORKLIFT_CONFIG.ratedCapacityKg,
    carriedLoad,
    stabilityScorePct: boundedNumber(state.stabilityScorePct, 0, 100, 100),
    isTippedWarning: state.isTippedWarning === true,
    headlightsOn: state.headlightsOn !== false,
    strobeOn: state.strobeOn !== false,
    reverseBeepActive: state.reverseBeepActive === true,
  };
}

function sanitizeVehicleHistory(raw: unknown): VehicleTransactionRecord[] {
  const personalities = new Set(['regular_owner', 'urgent_seller', 'bargain_hunter', 'commercial_fleet']);
  const seenIds = new Set<string>();
  return objArray<Record<string, unknown>>(raw)
    .filter((r) => {
      if (typeof r.id !== 'string' || !r.id || typeof r.vehicleId !== 'string' || seenIds.has(r.id)) {
        return false;
      }
      seenIds.add(r.id);
      return true;
    })
    .slice(0, 30)
    .map((r) => {
      const outcome = r.outcome === 'rejected' ? 'rejected' : 'purchased';
      const purchasePrice = nonNeg(r.purchasePrice, 0, MAX_CASH);
      const estimatedRecoveryValue = nonNeg(r.estimatedRecoveryValue, 0, MAX_CASH);
      const dismantlingExpenses = nonNeg(r.dismantlingExpenses, 0, MAX_CASH);
      const disposalExpenses = nonNeg(r.disposalExpenses, 0, MAX_CASH);
      const crushingExpenses = nonNeg(r.crushingExpenses, 0, MAX_CASH);
      const revenueFromSoldParts = nonNeg(r.revenueFromSoldParts, 0, MAX_CASH);
      const realizedProfit = fin(
        r.realizedProfit,
        outcome === 'purchased'
          ? revenueFromSoldParts - purchasePrice - dismantlingExpenses - disposalExpenses - crushingExpenses
          : 0,
      );
      return {
        ...r,
        id: r.id as string,
        vehicleId: r.vehicleId as string,
        dayNumber: Math.max(1, Math.floor(nonNeg(r.dayNumber, 1, 1e9))),
        modelName: typeof r.modelName === 'string' ? r.modelName : 'Unknown vehicle',
        sellerName: typeof r.sellerName === 'string' ? r.sellerName : 'Unknown seller',
        personality: (personalities.has(String(r.personality)) ? r.personality : 'regular_owner') as VehicleTransactionRecord['personality'],
        overallConditionPct: Math.max(0, Math.min(100, fin(r.overallConditionPct, 0))),
        purchasePrice,
        estimatedRecoveryValue,
        dismantlingExpenses,
        disposalExpenses,
        recoveredPartsCount: Math.floor(nonNeg(r.recoveredPartsCount, 0, 1e6)),
        revenueFromSoldParts,
        projectedProfit: fin(r.projectedProfit, 0),
        realizedProfit,
        outcome,
        shellCompleted: r.shellCompleted === true,
        crushingExpenses,
        crushedCompleted: r.crushedCompleted === true,
        shellRecoveredKg: nonNeg(r.shellRecoveredKg, 0, MAX_ITEM_WEIGHT_KG),
      } as VehicleTransactionRecord;
    });
}

function sanitizeFoundryIngotMeta(raw: unknown, grade: MetalGradeId, itemWeightKg: number): FoundryIngotMeta | undefined {
  if (!isObj(raw)) return undefined;
  const expectedStream = grade === 'copper_ingot' ? 'copper' : grade === 'aluminum_ingot' ? 'aluminum' : null;
  if (
    !expectedStream ||
    raw.stream !== expectedStream ||
    typeof raw.batchId !== 'string' ||
    !raw.batchId
  ) return undefined;
  const ingotCount = Math.floor(boundedNumber(raw.ingotCount, 1, 12, 1));
  const ingotIndex = Math.floor(boundedNumber(raw.ingotIndex, 1, ingotCount, 1));
  return {
    batchId: raw.batchId.slice(0, 100),
    stream: expectedStream,
    totalBatchFeedstockKg: Math.max(itemWeightKg, nonNeg(raw.totalBatchFeedstockKg, itemWeightKg, MAX_ITEM_WEIGHT_KG)),
    ingotWeightKg: itemWeightKg,
    ingotIndex,
    ingotCount,
    purityPct: boundedNumber(raw.purityPct, 0, 100, 0),
    qualityGrade: FOUNDRY_QUALITY_GRADES.has(String(raw.qualityGrade))
      ? raw.qualityGrade as IngotQualityGrade
      : 'Standard Alloy Ingot',
    recoveryYieldPct: boundedNumber(raw.recoveryYieldPct, 0, 100, 0),
    sourceMaterialLabel: boundedText(raw.sourceMaterialLabel, 'Recovered feedstock', 120),
    productionCostPaid: nonNeg(raw.productionCostPaid, 0, MAX_CASH),
    producedDay: Math.max(1, Math.floor(nonNeg(raw.producedDay, 1, 1e9))),
    contaminationRate: boundedNumber(raw.contaminationRate, 0, 0.65, 0),
  };
}

function sanitizePartMeta(raw: unknown): ScrapPartMeta | undefined {
  if (
    !isObj(raw) ||
    typeof raw.vehicleId !== 'string' || !raw.vehicleId ||
    typeof raw.componentId !== 'string' || !VEHICLE_COMPONENTS.has(raw.componentId)
  ) return undefined;
  return {
    vehicleId: raw.vehicleId.slice(0, 100),
    componentId: raw.componentId,
    conditionPct: boundedNumber(raw.conditionPct, 0, 100, 100),
    label: boundedText(raw.label, 'Recovered vehicle part', 100),
  };
}

function sanitizeCustomerDeliveryState(raw: unknown): CustomerDeliveryState | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id ||
      !CUSTOMER_PERSONALITIES.has(String(raw.personality)) ||
      !CUSTOMER_STATUSES.has(String(raw.status))) return null;
  const seen = new Set<string>();
  const items = objArray<Record<string, unknown>>(raw.items)
    .filter((entry) => {
      if (typeof entry.itemId !== 'string' || !entry.itemId || seen.has(entry.itemId) ||
          typeof entry.claimedGrade !== 'string' || !GRADE_IDS.has(entry.claimedGrade) ||
          typeof entry.trueGrade !== 'string' || !GRADE_IDS.has(entry.trueGrade) ||
          fin(entry.weightKg, 0) <= 0) return false;
      seen.add(entry.itemId);
      return true;
    })
    .slice(0, 20)
    .map((entry) => ({
      itemId: entry.itemId as string,
      claimedGrade: entry.claimedGrade as MetalGradeId,
      trueGrade: entry.trueGrade as MetalGradeId,
      weightKg: nonNeg(entry.weightKg, 0, MAX_ITEM_WEIGHT_KG),
      contaminationRate: boundedNumber(entry.contaminationRate, 0, 1, 0),
      contaminationType: CONTAMINATION_TYPES.has(String(entry.contaminationType))
        ? entry.contaminationType as ContaminationType
        : 'none',
      ...(WIRE_CONDITIONS.has(String(entry.wireCondition))
        ? { wireCondition: entry.wireCondition as WireCondition }
        : {}),
      magnetChecked: entry.magnetChecked === true,
      visualChecked: entry.visualChecked === true,
      magnetResult: entry.magnetResult === 'magnetic' || entry.magnetResult === 'non_magnetic'
        ? entry.magnetResult as 'magnetic' | 'non_magnetic'
        : null,
      visualFinding: typeof entry.visualFinding === 'string' ? entry.visualFinding.slice(0, 160) : null,
    }));
  if (!items.length) return null;
  const maxRounds = Math.floor(boundedNumber(raw.maxRounds, 1, 10, 3));
  const jacketColor = typeof raw.jacketColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.jacketColor)
    ? raw.jacketColor
    : '#777777';
  const nullableCash = (value: unknown) =>
    value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)
      ? null
      : nonNeg(value, 0, MAX_CASH);
  const name = boundedText(raw.name, 'Customer', 80);
  return {
    id: raw.id,
    name,
    customerKey:
      typeof raw.customerKey === 'string' && raw.customerKey
        ? raw.customerKey.slice(0, 80)
        : customerKey(name),
    loyalty: boundedNumber(raw.loyalty, 0, 100, 50),
    visitCount: Math.floor(nonNeg(raw.visitCount, 0, 100_000)),
    isReturning: raw.isReturning === true,
    personality: raw.personality as CustomerDeliveryState['personality'],
    personalityLabel: boundedText(raw.personalityLabel, 'Customer', 80),
    jacketColor,
    deliveryLabel: boundedText(raw.deliveryLabel, 'Scrap delivery', 100),
    urgency: boundedNumber(raw.urgency, 0, 1, 0.5),
    patience: boundedNumber(raw.patience, 0, 1, 0.5),
    maxRounds,
    round: Math.floor(boundedNumber(raw.round, 0, maxRounds, 0)),
    status: raw.status as CustomerDeliveryState['status'],
    position: vec3(raw.position) ?? [0, 0, 0],
    rotationY: fin(raw.rotationY, 0),
    claimedSummary: boundedText(raw.claimedSummary, 'Mixed scrap delivery', 160),
    claimedWeightKg: nonNeg(raw.claimedWeightKg, items.reduce((sum, item) => sum + item.weightKg, 0), MAX_ITEM_WEIGHT_KG),
    askingPrice: nonNeg(raw.askingPrice, 0, MAX_CASH),
    currentCounterPrice: nullableCash(raw.currentCounterPrice),
    lastPlayerOffer: nullableCash(raw.lastPlayerOffer),
    minAcceptablePrice: nonNeg(raw.minAcceptablePrice, 0, MAX_CASH),
    estimatedTrueResale: nonNeg(raw.estimatedTrueResale, 0, MAX_CASH),
    dialogue: boundedText(raw.dialogue, 'Ready to negotiate.', 500),
    items,
  };
}

function sanitizePurchaseHistory(raw: unknown): PurchaseRecord[] {
  const seenIds = new Set<string>();
  return objArray<Record<string, unknown>>(raw)
    .filter((entry) => {
      if (typeof entry.id !== 'string' || !entry.id ||
          typeof entry.primaryGrade !== 'string' || !GRADE_IDS.has(entry.primaryGrade) ||
          !CUSTOMER_PERSONALITIES.has(String(entry.personality)) ||
          !PURCHASE_OUTCOMES.has(String(entry.outcome)) ||
          seenIds.has(entry.id)) return false;
      seenIds.add(entry.id);
      return true;
    })
    .slice(0, 100)
    .map((entry) => ({
      id: entry.id as string,
      dayNumber: Math.max(1, Math.floor(nonNeg(entry.dayNumber, 1, 1e9))),
      customerName: boundedText(entry.customerName, 'Customer', 80),
      personality: entry.personality as PurchaseRecord['personality'],
      deliveryLabel: boundedText(entry.deliveryLabel, 'Scrap delivery', 100),
      totalWeightKg: nonNeg(entry.totalWeightKg, 0, MAX_ITEM_WEIGHT_KG),
      primaryGrade: entry.primaryGrade as MetalGradeId,
      avgContaminationPct: boundedNumber(entry.avgContaminationPct, 0, 100, 0),
      askingPrice: nonNeg(entry.askingPrice, 0, MAX_CASH),
      finalPrice: nonNeg(entry.finalPrice, 0, MAX_CASH),
      estimatedResaleValue: nonNeg(entry.estimatedResaleValue, 0, MAX_CASH),
      projectedProfit: boundedNumber(entry.projectedProfit, -MAX_CASH, MAX_CASH, 0),
      outcome: entry.outcome as PurchaseRecord['outcome'],
    }));
}

function sanitizeDismantlingJob(raw: unknown, activeVehicle: VehicleState | null): ActiveDismantleJob | null {
  if (!isObj(raw) || !activeVehicle ||
      raw.vehicleId !== activeVehicle.id ||
      typeof raw.componentId !== 'string' || !VEHICLE_COMPONENTS.has(raw.componentId)) return null;
  const component = activeVehicle.components.find((entry) =>
    entry.id === raw.componentId && entry.present && !entry.removed
  );
  if (!component) return null;
  return {
    vehicleId: activeVehicle.id,
    componentId: component.id,
    label: boundedText(raw.label, component.label, 100),
    progress: boundedNumber(raw.progress, 0, 1, 0),
    durationSec: boundedNumber(raw.durationSec, 0.1, 120, component.dismantleDurationSec),
  };
}

function sanitizeContracts(raw: unknown): MillContract[] {
  const seenIds = new Set<string>();
  return objArray<Record<string, unknown>>(raw)
    .filter((entry) => {
      if (typeof entry.id !== 'string' || !entry.id ||
          typeof entry.targetGrade !== 'string' || !GRADE_IDS.has(entry.targetGrade) ||
          seenIds.has(entry.id)) return false;
      seenIds.add(entry.id);
      return true;
    })
    .slice(0, 20)
    .map((entry) => ({
      id: entry.id as string,
      buyerName: boundedText(entry.buyerName, 'Mill buyer', 80),
      title: boundedText(entry.title, 'Material supply contract', 120),
      targetGrade: entry.targetGrade as MetalGradeId,
      targetKg: boundedNumber(entry.targetKg, 1, MAX_ITEM_WEIGHT_KG, 1),
      deliveredKg: nonNeg(entry.deliveredKg, 0, MAX_ITEM_WEIGHT_KG),
      bonusPct: boundedNumber(entry.bonusPct, 0, 100, 0),
      repReward: nonNeg(entry.repReward, 0, 1000),
      daysLeft: Math.floor(boundedNumber(entry.daysLeft, 0, 365, 1)),
      completed: entry.completed === true,
    }));
}

function sanitizeMarketForecast(raw: unknown): MarketForecastItem[] {
  const seenGrades = new Set<string>();
  return objArray<Record<string, unknown>>(raw)
    .filter((entry) => {
      if (typeof entry.grade !== 'string' || !GRADE_IDS.has(entry.grade) ||
          seenGrades.has(entry.grade)) return false;
      seenGrades.add(entry.grade);
      return true;
    })
    .slice(0, GRADE_IDS.size)
    .map((entry) => ({
      grade: entry.grade as MetalGradeId,
      deltaPct: boundedNumber(entry.deltaPct, -100, 100, 0),
      headline: boundedText(entry.headline, '', 160),
    }));
}

function sanitizeItems(raw: unknown): ScrapItemState[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ScrapItemState[] = [];
  for (const entry of raw) {
    if (!isObj(entry)) continue;
    const id = entry.id;
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    if (typeof entry.grade !== 'string' || !GRADE_IDS.has(entry.grade)) continue;
    const grade = entry.grade as MetalGradeId;
    const weightKg = Math.min(MAX_ITEM_WEIGHT_KG, fin(entry.weightKg, 0));
    if (weightKg <= 0) continue;
    const position = vec3(entry.position);
    if (!position) continue;
    seen.add(id);
    const baleMeta = grade === 'aluminum_bale' ? sanitizeFinishedBaleMeta(entry.baleMeta) : null;
    const crushedShellMeta = grade === 'crushed_vehicle_shell' ? sanitizeCrushedShellMeta(entry.crushedShellMeta) : null;
    const ingotMeta = (grade === 'copper_ingot' || grade === 'aluminum_ingot')
      ? sanitizeFoundryIngotMeta(entry.ingotMeta, grade, weightKg)
      : undefined;
    const partMeta = sanitizePartMeta(entry.partMeta);
    const contaminationType = CONTAMINATION_TYPES.has(String(entry.contaminationType))
      ? entry.contaminationType as ContaminationType
      : undefined;
    const wireCondition = WIRE_CONDITIONS.has(String(entry.wireCondition))
      ? entry.wireCondition as WireCondition
      : undefined;
    out.push({
      ...(entry as unknown as ScrapItemState),
      grade,
      weightKg,
      position,
      rotationY: fin(entry.rotationY, 0),
      zone: (typeof entry.zone === 'string' && ITEM_ZONES.has(entry.zone)
        ? entry.zone
        : 'yard') as ScrapItemState['zone'],
      sortedBonus: entry.sortedBonus === true,
      ...(entry.sortedBonus === true && (entry as { ownerSorted?: unknown }).ownerSorted === true ? { ownerSorted: true } : { ownerSorted: undefined }),
      ...(entry.owner === 'player' || entry.owner === 'customer_offer' ? { owner: entry.owner } : { owner: undefined }),
      ...(typeof entry.deliveryLotId === 'string' ? { deliveryLotId: entry.deliveryLotId.slice(0, 100) } : { deliveryLotId: undefined }),
      ...(entry.contaminationRate !== undefined
        ? {
            contaminationRate: typeof entry.contaminationRate === 'number'
              ? boundedNumber(entry.contaminationRate, 0, 1, 0)
              : undefined,
          }
        : {}),
      ...(contaminationType ? { contaminationType } : { contaminationType: undefined }),
      ...(typeof entry.claimedGrade === 'string' && GRADE_IDS.has(entry.claimedGrade)
        ? { claimedGrade: entry.claimedGrade as MetalGradeId }
        : { claimedGrade: undefined }),
      ...(wireCondition ? { wireCondition } : { wireCondition: undefined }),
      ...(typeof entry.partConditionPct === 'number'
        ? { partConditionPct: boundedNumber(entry.partConditionPct, 0, 100, 0) }
        : { partConditionPct: undefined }),
      baleMeta: baleMeta ?? undefined,
      partMeta,
      crushedShellMeta: crushedShellMeta ?? undefined,
      ingotMeta,
      ...(typeof entry.sourceVehicleId === 'string' ? { sourceVehicleId: entry.sourceVehicleId.slice(0, 100) } : { sourceVehicleId: undefined }),
    });
  }
  return out;
}

function objArray<T>(raw: unknown): T[] {
  return Array.isArray(raw) ? (raw.filter(isObj) as T[]) : [];
}
function stringArray(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return Array.from(new Set(raw.filter((v): v is string => typeof v === 'string' && v.length > 0))).slice(0, 200);
}

/**
 * Repair a checksum-valid save whose fields are malformed. Returns null only
 * when the yard itself is unrecoverable (non-finite cash); everything else
 * falls back to a safe default so one bad field cannot brick the save.
 */
function sanitizeEndOfDaySummary(raw: unknown): EndOfDaySummary | null {
  if (!isObj(raw)) return null;
  const optionalN = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  const seenForecastGrades = new Set<string>();
  const forecast = objArray<Record<string, unknown>>(raw.forecast)
    .filter((f) => {
      if (typeof f.grade !== 'string' || !GRADE_IDS.has(f.grade) || seenForecastGrades.has(f.grade)) return false;
      seenForecastGrades.add(f.grade);
      return true;
    })
    .slice(0, GRADE_IDS.size)
    .map((f) => ({
      grade: f.grade as MetalGradeId,
      deltaPct: boundedNumber(f.deltaPct, -100, 100, 0),
      headline: typeof f.headline === 'string' ? f.headline.slice(0, 160) : '',
    }));
  const quota = Array.isArray(raw.quotaTargets) && raw.quotaTargets.length === 3
    ? raw.quotaTargets.map((v) => nonNeg(v, 0, MAX_CASH)) as [number, number, number]
    : undefined;
  const newYardRanks = objArray<Record<string, unknown>>(raw.newYardRanks)
    .filter((r) => typeof r.title === 'string')
    .map((r) => ({
      title: (r.title as string).slice(0, 80),
      rewardCash: nonNeg(r.rewardCash, 0, MAX_CASH),
    }));
  const stars = optionalN(raw.stars);
  const money = (v: unknown) => boundedNumber(v, -MAX_CASH, MAX_CASH, 0);
  const optMoney = (v: unknown) =>
    optionalN(v) === undefined ? undefined : boundedNumber(v, -MAX_CASH, MAX_CASH, 0);
  const optCount = (v: unknown) =>
    optionalN(v) === undefined ? undefined : Math.floor(nonNeg(v, 0, 1e9));
  return {
    dayCompleted: Math.min(1_000_000, Math.max(1, Math.floor(fin(raw.dayCompleted, 1)))),
    grossSales: money(raw.grossSales),
    scrapPurchases: money(raw.scrapPurchases),
    vehiclePurchases: money(raw.vehiclePurchases),
    operatingExpenses: money(raw.operatingExpenses),
    capitalInvestments: optMoney(raw.capitalInvestments),
    upkeepCharged: money(raw.upkeepCharged),
    crewWage: optionalN(raw.crewWage) === undefined ? undefined : nonNeg(raw.crewWage, 0, MAX_CASH),
    loanPayment: optionalN(raw.loanPayment) === undefined ? undefined : nonNeg(raw.loanPayment, 0, MAX_CASH),
    netProfit: money(raw.netProfit),
    kgSold: nonNeg(raw.kgSold, 0, MAX_CASH),
    contractsCompleted: Math.floor(nonNeg(raw.contractsCompleted, 0, 1e9)),
    salesCount: optCount(raw.salesCount),
    xpEarnedShift: optCount(raw.xpEarnedShift),
    dailyJobsCompleted: optCount(raw.dailyJobsCompleted),
    dailyJobsTotal: optCount(raw.dailyJobsTotal),
    stars: stars === undefined ? undefined : Math.max(0, Math.min(3, Math.floor(stars))),
    quotaTargets: quota,
    shiftBonusCash: optMoney(raw.shiftBonusCash),
    yardRankTitle: typeof raw.yardRankTitle === 'string' ? raw.yardRankTitle.slice(0, 80) : undefined,
    totalStars: optCount(raw.totalStars),
    nextRankTitle: typeof raw.nextRankTitle === 'string' ? raw.nextRankTitle.slice(0, 80) : null,
    nextRankStars: optCount(raw.nextRankStars) ?? null,
    newYardRanks,
    challengeTitle:
      typeof raw.challengeTitle === 'string' ? raw.challengeTitle.slice(0, 80) : null,
    challengeCash: optionalN(raw.challengeCash) === undefined ? undefined : nonNeg(raw.challengeCash, 0, MAX_CASH),
    challengeStreak:
      optionalN(raw.challengeStreak) === undefined
        ? undefined
        : Math.floor(nonNeg(raw.challengeStreak, 0, 1_000_000)),
    profitableStreak: optCount(raw.profitableStreak),
    bestShiftProfit: optMoney(raw.bestShiftProfit),
    isNewBestProfit: raw.isNewBestProfit === true,
    yardName: normalizeYardName(raw.yardName) || undefined,
    ledgerKeeper: raw.ledgerKeeper === true ? true : undefined,
    bottleneck: sanitizeShiftBottleneck(raw.bottleneck),
    dayCard: sanitizeDayCard(raw.dayCard),
    forecast,
  };
}

export function sanitizeSaveData(data: SaveDataV11): SaveDataV11 | null {
  if (!isObj(data) || typeof data.cash !== 'number' || !Number.isFinite(data.cash)) return null;
  const d = scrubNonFinite(data) as SaveDataV11;
  let items = sanitizeItems(d.items);
  const itemIds = new Set(items.map((i) => i.id));
  const upgradesRaw = isObj(d.upgrades) ? (d.upgrades as unknown as Record<string, unknown>) : {};
  const upgrades = { ...createInitialUpgrades() } as unknown as Record<string, number>;
  for (const k of Object.keys(upgrades)) {
    upgrades[k] = Math.floor(nonNeg(upgradesRaw[k], 0, 99));
  }
  const crusher = mergeMachineState(createInitialVehicleCrusherState(), d.vehicleCrusher);
  const crusherPrograms = ['standard_cube', 'high_density_slab', 'gentle_recovery'];
  const crusherPhases = ['idle', 'loading', 'compressing', 'compressed', 'retracting'];
  const crusherFaults = [
    'none', 'estop', 'platform_interlock', 'guard_interlock',
    'discharge_interlock', 'overpressure', 'overload', 'hydraulic_low',
  ];
  if (!crusherPrograms.includes(crusher.program)) crusher.program = 'standard_cube';
  if (!crusherPhases.includes(crusher.cyclePhase)) crusher.cyclePhase = 'idle';
  if (!crusherFaults.includes(crusher.faultState)) crusher.faultState = 'none';
  if (typeof crusher.faultReason !== 'string' && crusher.faultReason !== null) {
    crusher.faultReason = null;
  }
  crusher.conditionPct = Math.max(0, Math.min(100, fin(crusher.conditionPct, 100)));
  crusher.crushProgress = Math.max(0, Math.min(1, fin(crusher.crushProgress, 0)));
  crusher.transportProgress = Math.max(0, Math.min(1, fin(crusher.transportProgress, 0)));
  crusher.currentPressurePsi = nonNeg(crusher.currentPressurePsi, 0, 10000);
  crusher.totalShellsCrushed = Math.floor(nonNeg(crusher.totalShellsCrushed, 0, 1e9));
  crusher.totalCrushedKg = nonNeg(crusher.totalCrushedKg, 0, 1e9);
  crusher.totalEnergyCostPaid = nonNeg(crusher.totalEnergyCostPaid, 0, MAX_CASH);
  crusher.totalDisposalCostPaid = nonNeg(crusher.totalDisposalCostPaid, 0, MAX_CASH);
  crusher.position = vec3(crusher.position) ?? createInitialVehicleCrusherState().position;
  crusher.platformLocked = crusher.platformLocked === true;
  crusher.guardsClosed = crusher.guardsClosed === true;
  crusher.dischargeOpen = crusher.dischargeOpen === true;
  crusher.hydraulicPowerOn = crusher.hydraulicPowerOn === true;
  crusher.faultReason = typeof crusher.faultReason === 'string' ? crusher.faultReason.slice(0, 200) : null;
  crusher.loadedShell = sanitizeVehicleState(d.vehicleCrusher?.loadedShell);
  crusher.transportingShell = sanitizeVehicleState(d.vehicleCrusher?.transportingShell);
  crusher.uncollectedOutput = sanitizeCrushedShellMeta(d.vehicleCrusher?.uncollectedOutput);
  if (crusher.loadedShell && crusher.transportingShell) crusher.transportingShell = null;
  if (!crusher.loadedShell && ['compressing', 'compressed', 'retracting'].includes(crusher.cyclePhase)) {
    crusher.cyclePhase = 'idle';
    crusher.crushProgress = 0;
    crusher.currentPressurePsi = 0;
    crusher.hydraulicPowerOn = false;
  }
  if (!crusher.transportingShell && crusher.cyclePhase === 'loading') {
    crusher.cyclePhase = 'idle';
    crusher.transportProgress = 0;
    crusher.platformLocked = false;
  }
  const dailyRaw = isObj(d.dailyStats) ? (d.dailyStats as unknown as Record<string, unknown>) : {};
  const dailyStats = { ...createEmptyDailyStats() } as unknown as Record<string, number>;
  for (const k of Object.keys(dailyStats)) dailyStats[k] = nonNeg(dailyRaw[k], 0, MAX_CASH);
  // Day Card counters are add-only: a save from before them that already
  // had sales this shift gets flagged, so the card labels its best
  // sale/machine lines as tracked-from-now instead of understating quietly.
  if (
    dailyRaw.bestSalePayout === undefined &&
    (dailyStats.grossSales > 0 || dailyStats.itemsSoldCount > 0)
  ) {
    dailyStats.dayCardPartial = 1;
  }
  dailyStats.dayCardPartial = dailyStats.dayCardPartial > 0 ? 1 : 0;

  const wireStripper = mergeMachineState(createInitialWireStripperState(), d.wireStripper);
  const wireRaw = isObj(d.wireStripper) && isObj(d.wireStripper.loadedWire)
    ? d.wireStripper.loadedWire
    : null;
  const validWire = wireRaw &&
    typeof wireRaw.itemId === 'string' && wireRaw.itemId.length > 0 &&
    WIRE_CONDITIONS.has(String(wireRaw.wireCondition)) &&
    fin(wireRaw.weightKg, 0) > 0;
  wireStripper.loadedWire = validWire ? {
    itemId: wireRaw.itemId as string,
    wireCondition: wireRaw.wireCondition as WireCondition,
    weightKg: Math.min(MAX_ITEM_WEIGHT_KG, fin(wireRaw.weightKg, 0)),
    contaminationRate: Math.max(0, Math.min(0.65, fin(wireRaw.contaminationRate, 0))),
    contaminationType: CONTAMINATION_TYPES.has(String(wireRaw.contaminationType))
      ? wireRaw.contaminationType as ContaminationType
      : 'none',
    ...(typeof wireRaw.sourceVehicleId === 'string' && wireRaw.sourceVehicleId.length > 0
      ? { sourceVehicleId: wireRaw.sourceVehicleId.slice(0, 100) }
      : {}),
  } : null;
  if (!wireStripper.loadedWire && wireStripper.status !== 'idle') {
    wireStripper.status = 'idle';
    wireStripper.progress = 0;
    wireStripper.jamReason = null;
  }
  if (![1, 2, 3, 4, 5].includes(wireStripper.bladeSetting)) wireStripper.bladeSetting = 2;
  if (![1, 2, 3].includes(wireStripper.feedSpeed)) wireStripper.feedSpeed = 2;
  // The catch-tray ledgers feed collectStrippedCopper/Insulation directly:
  // an uncapped tray would mint an arbitrarily heavy (sellable) item.
  wireStripper.position = vec3(wireStripper.position) ?? createInitialWireStripperState().position;
  wireStripper.conditionPct = boundedNumber(wireStripper.conditionPct, 0, 100, 100);
  wireStripper.progress = boundedNumber(wireStripper.progress, 0, 1, 0);
  wireStripper.jamClearedCount = Math.floor(nonNeg(wireStripper.jamClearedCount, 0, 1e9));
  wireStripper.jamReason = typeof wireStripper.jamReason === 'string'
    ? wireStripper.jamReason.slice(0, 200)
    : null;
  wireStripper.uncollectedCopperKg = nonNeg(wireStripper.uncollectedCopperKg, 0, MAX_ITEM_WEIGHT_KG);
  wireStripper.uncollectedInsulationKg = nonNeg(wireStripper.uncollectedInsulationKg, 0, MAX_ITEM_WEIGHT_KG);
  wireStripper.uncollectedCopperSourceVehicleId =
    wireStripper.uncollectedCopperKg > 0 &&
    typeof wireStripper.uncollectedCopperSourceVehicleId === 'string' &&
    wireStripper.uncollectedCopperSourceVehicleId.length > 0
      ? wireStripper.uncollectedCopperSourceVehicleId.slice(0, 100)
      : null;
  wireStripper.uncollectedInsulationSourceVehicleId =
    wireStripper.uncollectedInsulationKg > 0 &&
    typeof wireStripper.uncollectedInsulationSourceVehicleId === 'string' &&
    wireStripper.uncollectedInsulationSourceVehicleId.length > 0
      ? wireStripper.uncollectedInsulationSourceVehicleId.slice(0, 100)
      : null;
  wireStripper.totalProcessedKg = nonNeg(wireStripper.totalProcessedKg, 0, 1e9);
  wireStripper.totalPowerCostPaid = nonNeg(wireStripper.totalPowerCostPaid, 0, MAX_CASH);
  if (!['idle', 'running', 'jammed', 'estop'].includes(wireStripper.status)) {
    wireStripper.status = 'idle';
    wireStripper.progress = 0;
  }

  const baler = mergeMachineState(createInitialHydraulicBalerState(), d.hydraulicBaler);
  baler.loadedItems = sanitizeMachineLoadItems(d.hydraulicBaler?.loadedItems, new Set(['aluminum_can', 'aluminum_sheet'])) as unknown as HydraulicBalerState['loadedItems'];
  baler.uncollectedBale = sanitizeFinishedBaleMeta(d.hydraulicBaler?.uncollectedBale);
  baler.position = vec3(baler.position) ?? createInitialHydraulicBalerState().position;
  baler.conditionPct = boundedNumber(baler.conditionPct, 0, 100, 100);
  if (!['open', 'closed'].includes(baler.doorState)) baler.doorState = 'open';
  if (!['retracted', 'extending', 'compressed', 'retracting'].includes(baler.ramPhase)) baler.ramPhase = 'retracted';
  if (![1800, 2400, 3000].includes(baler.targetPressurePsi)) baler.targetPressurePsi = 2400;
  if (!['none', 'estop', 'door_interlock', 'overpressure', 'overload', 'jam', 'hydraulic_low'].includes(baler.faultState)) baler.faultState = 'none';
  baler.faultReason = typeof baler.faultReason === 'string' ? baler.faultReason.slice(0, 200) : null;
  baler.doorLocked = baler.doorLocked === true;
  baler.hydraulicPowerOn = baler.hydraulicPowerOn === true;
  baler.dischargeOpen = baler.dischargeOpen === true;
  baler.currentPressurePsi = nonNeg(baler.currentPressurePsi, 0, 5000);
  baler.ramPosition = boundedNumber(baler.ramPosition, 0, 1, 0);
  baler.jamClearedCount = Math.floor(nonNeg(baler.jamClearedCount, 0, 1e9));
  baler.totalBalesProduced = Math.floor(nonNeg(baler.totalBalesProduced, 0, 1e9));
  baler.totalBaledKg = nonNeg(baler.totalBaledKg, 0, MAX_ITEM_WEIGHT_KG);
  baler.totalPowerCostPaid = nonNeg(baler.totalPowerCostPaid, 0, MAX_CASH);
  if (!baler.uncollectedBale && baler.ramPhase === 'compressed') {
    baler.ramPhase = 'retracted';
    baler.ramPosition = 0;
    baler.dischargeOpen = false;
  }

  const foundry = mergeMachineState(createInitialFoundryState(), d.foundry);
  foundry.loadedItems = sanitizeMachineLoadItems(
    d.foundry?.loadedItems,
    new Set(['bare_bright_copper', 'copper_pipe', 'aluminum_bale', 'aluminum_sheet', 'aluminum_can'])
  ) as unknown as FoundryState['loadedItems'];
  foundry.activeBatchOutput = sanitizeFoundryBatchOutput(d.foundry?.activeBatchOutput);
  foundry.stream = FOUNDRY_STREAMS.has(String(foundry.stream)) ? foundry.stream : null;
  if (!['idle', 'charging', 'heating', 'molten_ready', 'pouring', 'cooling', 'ingots_ready'].includes(foundry.cyclePhase)) foundry.cyclePhase = 'idle';
  if (!['none', 'estop', 'hatch_interlock', 'overtemp', 'heating_interrupted', 'casting_unavailable', 'cooling_incomplete', 'low_utility', 'wear_lockout'].includes(foundry.faultState)) foundry.faultState = 'none';
  foundry.faultReason = typeof foundry.faultReason === 'string' ? foundry.faultReason.slice(0, 200) : null;
  foundry.hatchOpen = foundry.hatchOpen === true;
  foundry.doorLocked = foundry.doorLocked === true;
  foundry.powerOn = foundry.powerOn === true;
  foundry.temperatureC = boundedNumber(foundry.temperatureC, 0, 2500, 0);
  foundry.targetTempC = boundedNumber(foundry.targetTempC, 0, 2500, 0);
  foundry.phaseProgress = boundedNumber(foundry.phaseProgress, 0, 1, 0);
  foundry.currentBatchCostPaid = nonNeg(foundry.currentBatchCostPaid, 0, MAX_CASH);
  foundry.uncollectedResidueKg = nonNeg(foundry.uncollectedResidueKg, 0, MAX_ITEM_WEIGHT_KG);
  foundry.conditionPct = boundedNumber(foundry.conditionPct, 0, 100, 100);
  foundry.totalBatchesCompleted = Math.floor(nonNeg(foundry.totalBatchesCompleted, 0, 1e9));
  foundry.totalCopperIngotsKg = nonNeg(foundry.totalCopperIngotsKg, 0, MAX_ITEM_WEIGHT_KG);
  foundry.totalAluminumIngotsKg = nonNeg(foundry.totalAluminumIngotsKg, 0, MAX_ITEM_WEIGHT_KG);
  foundry.totalResidueKg = nonNeg(foundry.totalResidueKg, 0, MAX_ITEM_WEIGHT_KG);
  foundry.totalOperatingCostPaid = nonNeg(foundry.totalOperatingCostPaid, 0, MAX_CASH);

  // A single scrap item can only be inside one processing machine at a time.
  // Resolve malformed cross-machine references deterministically: wire stripper
  // first, then baler, then foundry. Never count the same item twice.
  const claimedMachineItemIds = new Set<string>();
  if (wireStripper.loadedWire) claimedMachineItemIds.add(wireStripper.loadedWire.itemId);
  baler.loadedItems = baler.loadedItems.filter((entry) => {
    if (claimedMachineItemIds.has(entry.itemId)) return false;
    claimedMachineItemIds.add(entry.itemId);
    return true;
  }) as typeof baler.loadedItems;
  foundry.loadedItems = foundry.loadedItems.filter((entry) => {
    if (claimedMachineItemIds.has(entry.itemId)) return false;
    claimedMachineItemIds.add(entry.itemId);
    return true;
  }) as typeof foundry.loadedItems;

  if (!foundry.activeBatchOutput && foundry.cyclePhase === 'ingots_ready') {
    foundry.cyclePhase = 'idle';
    foundry.phaseProgress = 0;
    foundry.powerOn = false;
  }

  const forklift = sanitizeForkliftState(d.forklift, items);
  const carriedItemIds = new Set(forklift.carriedLoad?.itemIds ?? []);
  items = items.map((item) =>
    item.zone === 'forklift_forks' && !carriedItemIds.has(item.id)
      ? { ...item, zone: 'yard', position: [forklift.position[0] + 0.8, 0.16, forklift.position[2] + 0.8] as [number, number, number] }
      : item
  );

  const activeVehicle = sanitizeVehicleState(d.activeVehicle);
  const clean: SaveDataV11 = {
    ...d,
    cash: Math.max(-MAX_CASH, Math.min(MAX_CASH, d.cash)),
    reputation: boundedNumber(d.reputation, 0, 1e6, 10),
    xp: nonNeg(d.xp, 0, 1e9),
    dayNumber: Math.min(1_000_000, Math.max(1, Math.floor(fin(d.dayNumber, 1)))),
    totalKgSold: nonNeg(d.totalKgSold, 0, MAX_CASH),
    totalSalesCount: Math.floor(nonNeg(d.totalSalesCount, 0, 1e9)),
    playerPosition: vec3(d.playerPosition) ?? [-7.5, 0, 11.8],
    // Keep a normal yaw byte-identical; wrap only absurd magnitudes.
    playerYaw: Math.abs(fin(d.playerYaw, 0)) <= Math.PI * 2
      ? fin(d.playerYaw, 0)
      : Math.atan2(Math.sin(fin(d.playerYaw, 0)), Math.cos(fin(d.playerYaw, 0))),
    playerPitch: Math.max(-1.5, Math.min(1.5, fin(d.playerPitch, -0.08))),
    cameraMode: (CAMERA_MODES.has(d.cameraMode) ? d.cameraMode : 'fps') as CameraMode,
    equippedTool: d.equippedTool === 'magnet' ? 'magnet' : 'hands',
    heldItemId:
      typeof d.heldItemId === 'string' && itemIds.has(d.heldItemId) ? d.heldItemId : null,
    marketMultipliers: normalizeMultipliers(d.marketMultipliers),
    items,
    activeCustomer: sanitizeCustomerDeliveryState(d.activeCustomer),
    purchaseHistory: sanitizePurchaseHistory(d.purchaseHistory),
    customerMemory: sanitizeCustomerMemory(d.customerMemory),
    wireStripper,
    hydraulicBaler: baler,
    activeVehicle,
    dismantlingJob: sanitizeDismantlingJob(d.dismantlingJob, activeVehicle),
    stagedShells: (() => {
      const seenShellIds = new Set<string>();
      return objArray<Record<string, unknown>>(d.stagedShells)
        .map((shell) => sanitizeVehicleState(shell))
        .filter((shell): shell is VehicleState => {
          if (!shell || seenShellIds.has(shell.id)) return false;
          seenShellIds.add(shell.id);
          return true;
        });
    })(),
    vehicleHistory: sanitizeVehicleHistory(d.vehicleHistory),
    vehicleCrusher: crusher,
    forklift,
    foundry,
    upgrades: upgrades as unknown as UpgradeLevels,
    contracts: sanitizeContracts(d.contracts),
    shiftTimeRemainingSec: Math.max(
      0,
      Math.min(SHIFT_DURATION_SECONDS, fin(d.shiftTimeRemainingSec, SHIFT_DURATION_SECONDS))
    ),
    dailyStats: dailyStats as unknown as ShiftDailyStats,
    marketForecast: sanitizeMarketForecast(d.marketForecast),
    endOfDaySummary: sanitizeEndOfDaySummary(d.endOfDaySummary),
    shiftGuideDismissed: d.shiftGuideDismissed === true,
    guideRewardsClaimed: stringArray(d.guideRewardsClaimed),
    guideFlags: stringArray(d.guideFlags),
    settings: isObj(d.settings) ? d.settings : ({} as GameSettings),
    shiftStartXp:
      typeof d.shiftStartXp === 'number' && Number.isFinite(d.shiftStartXp)
        ? Math.min(1e9, Math.max(0, d.shiftStartXp))
        : undefined,
    difficulty: normalizeDifficulty(d.difficulty),    yardName: normalizeYardName(d.yardName),
    // Absent stays absent (old save, no back-pay); present is clamped and
    // its pending-claim money recomputed from rate/minutes/difficulty.
    offline: d.offline === undefined ? undefined : normalizeOfflineEarnings(d.offline),
    // Absent stays absent (pre-Ledger save); present is fully normalized
    // (unknown keepsakes dropped, claimed sets intersected, corrupt crate
    // offers discarded) so a hand-edited save cannot mint anything.
    yardLedger: d.yardLedger === undefined ? undefined : normalizeYardLedger(d.yardLedger),
    yardJobs: d.yardJobs === undefined ? undefined : normalizeYardJobs(d.yardJobs),
  };
  // A well-formed save must come back untouched: if every repaired field is
  // already identical to the input, keep the original object (and checksum).
  const unchanged =
    d === data &&
    (Object.keys(clean) as Array<keyof SaveDataV11>).every((k) => {
      const a = clean[k];
      const b = (data as SaveDataV11)[k];
      return a === b || JSON.stringify(a) === JSON.stringify(b);
    });
  return unchanged ? data : clean;
}

function validateSavePayloadInner(raw: unknown): SavePayload | null {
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
  if (
    !Number.isInteger(candidate.schemaVersion) ||
    typeof dataObj.cash !== 'number' ||
    !Number.isFinite(dataObj.cash) ||
    !Array.isArray(dataObj.items)
  ) {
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

export function validateSavePayload(raw: unknown): SavePayload | null {
  const payload = validateSavePayloadInner(raw);
  if (!payload) return null;
  const clean = sanitizeSaveData(payload.data);
  if (!clean) return null;
  if (clean === payload.data) return payload;
  return { ...payload, data: clean, checksum: computeSaveChecksum(clean) };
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
    tx.onabort = () => reject(tx.error ?? new Error('IDB write transaction aborted'));
  });
}

function idbGet(db: IDBDatabase, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB read error'));
    tx.onabort = () => reject(tx.error ?? new Error('IDB read transaction aborted'));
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
/**
 * A save stamped far in the future means the device clock was moved forward
 * when it was written (then corrected). Trusting that stamp would make the
 * future copy win over every later real save until real time catches up --
 * progress would roll back on every launch. Such a copy is treated as
 * undated: it still loads when it is the only readable copy, but any
 * normally-dated copy beats it. (Offline earnings separately cap credited
 * time at 8h and never move their stamp backwards; the daily streak also
 * refuses backwards clock moves.)
 */
export const SAVE_FUTURE_SKEW_MS = 60_000;

function saveTimestampMs(p: SavePayload, nowMs: number): number {
  const t = Date.parse(p.savedAtIso ?? '');
  if (!Number.isFinite(t) || t > nowMs + SAVE_FUTURE_SKEW_MS) return 0;
  return t;
}

/** Choose the IDB slot opposite the newest valid copy, even when localStorage's marker is blocked or stale. */
export function nextSaveRotationIndex(
  rotationCopies: [unknown, unknown],
  activeMeta: string | null
): number {
  const parsedCopies = rotationCopies.map(parseStoredSave);
  if (parsedCopies[0] && parsedCopies[1]) {
    const firstTimestamp = saveTimestampMs(parsedCopies[0], Date.now());
    const secondTimestamp = saveTimestampMs(parsedCopies[1], Date.now());
    // Equal/undated timestamps cannot establish which durable copy is newest.
    // In that ambiguous case preserve the slot identified by the active marker.
    if (firstTimestamp === secondTimestamp && (activeMeta === '0' || activeMeta === '1')) {
      return activeMeta === '0' ? 1 : 0;
    }
  }
  const newest = pickNewestValidSave(rotationCopies);
  if (newest.index === 0 || newest.index === 1) return newest.index === 0 ? 1 : 0;
  return activeMeta === '0' ? 1 : 0;
}

export function pickNewestValidSave(
  candidates: unknown[],
  nowMs: number = Date.now()
): SaveCandidatePick {
  let best: SavePayload | null = null;
  let bestIdx = -1;
  let bestT = -1;
  candidates.forEach((raw, i) => {
    if (raw === null || raw === undefined) return;
    const p = parseStoredSave(raw);
    if (!p) return;
    const t = saveTimestampMs(p, nowMs);
    if (!best || t > bestT) {
      best = p;
      bestIdx = i;
      bestT = t;
    }
  });
  // Candidates 0/1 are the "latest" copies (IndexedDB primary, localStorage
  // fallback); 2/3 are the backups (other rotation slot, _prev). Picking a
  // backup means the latest copies were missing or unreadable.
  return { payload: best, index: bestIdx, usedBackup: best !== null && bestIdx >= 2 };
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
/**
 * Saves and clears run one at a time, in call order. Autosave triggers
 * overlap (action debounce, periodic timer, host pause, erase), and two
 * interleaved writes could otherwise rotate the A/B copies out of order --
 * an older payload landing after a newer one, or after an erase.
 */
let storageQueue: Promise<void> = Promise.resolve();
function enqueueStorageOp<T>(op: () => Promise<T>): Promise<T> {
  const run = storageQueue.then(op, op);
  storageQueue = run.then(() => undefined, () => undefined);
  return run;
}

export function saveToStorage(
  payload: SavePayload,
  slot: SaveSlot = activeSlot
): Promise<boolean> {
  return enqueueStorageOp(() => saveToStorageNow(payload, slot));
}

/**
 * Returns true only when at least one durable copy was written successfully.
 * localStorage and IndexedDB are independent fallbacks; failure of both is
 * surfaced to the caller instead of being silently treated as a saved game.
 */
async function saveToStorageNow(
  payload: SavePayload,
  slot: SaveSlot
): Promise<boolean> {
  const keys = slotKeys(slot);
  const serialized = JSON.stringify(payload);
  let localOk = false;
  let dbOk = false;
  try {
    const prev = localStorage.getItem(keys.fallback);
    if (prev) {
      try { localStorage.setItem(keys.fallbackPrev, prev); } catch { /* previous copy is best-effort */ }
    }
    localStorage.setItem(keys.fallback, serialized);
    localOk = localStorage.getItem(keys.fallback) === serialized;
  } catch {
    localOk = false;
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openSaveDb();
    let lastIndexRaw: string | null = null;
    try { lastIndexRaw = localStorage.getItem(keys.activeMeta); } catch { /* derive rotation from the durable copies below */ }

    // The marker is only a hint. If it is unavailable, read both durable
    // copies and write opposite the newest valid one; defaulting to A on every
    // blocked-marker save would otherwise destroy the A/B recovery guarantee.
    const rotationCopies = await Promise.all([
      idbGet(db, keys.rotation[0]),
      idbGet(db, keys.rotation[1]),
    ]);
    const nextIndex = nextSaveRotationIndex(
      rotationCopies as [unknown, unknown],
      lastIndexRaw
    );
    await idbPut(db, keys.rotation[nextIndex], payload);
    dbOk = true;
    try { localStorage.setItem(keys.activeMeta, String(nextIndex)); } catch { /* newest-copy scan checks both rotations */ }
  } catch {
    dbOk = false;
  } finally {
    db?.close();
  }
  return localOk || dbOk;
}

export async function loadLatestSave(slot: SaveSlot = activeSlot): Promise<SavePayload | null> {
  const keys = slotKeys(slot);
  const candidates: unknown[] = [null, null, null, null];
  let db: IDBDatabase | null = null;
  try {
    db = await openSaveDb();
    // The active marker is only a hint. If localStorage is blocked or its
    // getter throws, still scan IndexedDB in the default A/B order.
    let lastIndexRaw: string | null = null;
    try {
      lastIndexRaw = localStorage.getItem(keys.activeMeta);
    } catch {
      // Both rotation slots are scanned, so a missing marker is recoverable.
    }
    const primaryIndex = lastIndexRaw === '1' ? 1 : 0;
    const secondaryIndex = primaryIndex === 1 ? 0 : 1;
    candidates[0] = await idbGet(db, keys.rotation[primaryIndex]);
    candidates[2] = await idbGet(db, keys.rotation[secondaryIndex]);
  } catch {
    // IndexedDB unavailable: localStorage copies below
  } finally {
    db?.close();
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
  difficulty?: DifficultyId;  yardName?: string;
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
    difficulty: normalizeDifficulty(save.data.difficulty),    yardName: normalizeYardName(save.data.yardName) || undefined,
    savedAtIso: save.savedAtIso,
  };
}

/** Erase one slot. True means every localStorage and IndexedDB copy is gone. */
export function clearSaveSlot(slot: SaveSlot = activeSlot): Promise<boolean> {
  return enqueueStorageOp(() => clearSaveSlotNow(slot));
}

async function clearSaveSlotNow(slot: SaveSlot): Promise<boolean> {
  const keys = slotKeys(slot);
  // A runtime with no localStorage API cannot contain localStorage saves.
  // In that case the IndexedDB result alone determines whether deletion is
  // verified (this also keeps non-browser simulation tests deterministic).
  let localOk = false;
  try {
    if (typeof localStorage === 'undefined') {
      localOk = true;
    } else {
      localOk = true;
      for (const key of [keys.fallback, keys.fallbackPrev, keys.activeMeta]) {
        try {
          localStorage.removeItem(key);
          if (localStorage.getItem(key) !== null) localOk = false;
        } catch {
          localOk = false;
        }
      }
    }
  } catch {
    localOk = false;
  }

  let dbOk = false;
  let db: IDBDatabase | null = null;
  try {
    db = await openSaveDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    keys.rotation.forEach((k) => tx.objectStore(STORE_NAME).delete(k));
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IDB delete error'));
      tx.onabort = () => reject(tx.error ?? new Error('IDB delete aborted'));
    });
    dbOk = true;
  } catch {
    // If the browser has no IndexedDB API, this runtime cannot contain an
    // IndexedDB save. If the API exists but opening it fails, deletion is
    // unverified because an older database copy may still be present.
    dbOk = typeof indexedDB === 'undefined';
  } finally {
    db?.close();
  }
  return localOk && dbOk;
}

export async function clearAllSaves(): Promise<boolean> {
  let allCleared = true;
  for (const slot of SAVE_SLOTS) {
    if (!(await clearSaveSlot(slot))) allCleared = false;
  }
  return allCleared;
}
