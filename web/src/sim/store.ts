import { create } from 'zustand';
import {
  MATERIAL_LIST,
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  isItemMagnetic,
  type MetalGradeId,
  type WireCondition,
} from './materials';
import {
  CUSTOMER_SPAWN_POS,
  CUSTOMER_WAIT_POS,
  buildVisualFinding,
  evaluateCustomerOffer,
  generateCustomerDelivery,
  getMagnetInspectionFeedback,
  type CustomerDeliveryState,
  type CustomerPersonality,
  type PurchaseRecord,
} from './customers';
import {
  applyCustomerOutcome,
  type CustomerDealInput,
  type CustomerMemoryMap,
} from './customerMemory';
import {
  WIRE_CONDITION_SPECS,
  WIRE_STRIPPER_POS,
  calculateStrippingOutcome,
  createInitialWireStripperState,
  isValidWireInput,
  type WireStripperState,
} from './wireStripper';
import {
  BALER_CONFIG,
  BALER_POS,
  calculateBalerCompressionOutcome,
  createInitialHydraulicBalerState,
  getBalerLoadSummary,
  isPointInsideBaleStorage,
  isValidBalerInput,
  type BalerLoadedItem,
  type FinishedBaleMeta,
  type HydraulicBalerState,
  BALE_STORAGE_POS,
} from './hydraulicBaler';
import {
  clearSaveSlot,
  createSavePayload,
  getActiveSaveSlot,
  loadLatestSave,
  lastLoadRecoveredFromBackup,
  saveToStorage,
  setActiveSaveSlot,
  validateSavePayload,
  type CameraMode,
  type EquippedTool,
  type GameSettings,
  type SaveDataV11,
  type SavePayload,
  type SaveSlot,
  type ScrapItemState,
} from './saveSystem';
import {
  addSoldKg,
  bumpLifetime,
  computeMetrics,
  createInitialLifetimeStats,
  generateDailyJobs,
  normalizeLifetimeStats,
  normalizeProgression,
  syncProgression as computeProgressionSync,
  type LifetimeStats,
  type ProgressMetrics,
  type ProgressionState,
} from './progression';
import {
  LIFETIME_OBJECTIVE_METRICS,
  OBJECTIVES,
  normalizeClaimedObjectives,
  syncObjectives,
  type ClaimedObjective,
} from './objectives';
import {
  autoSortActive,
  canUseSaveSlot,
  effectiveSimSpeed,
  hasYardOwnerPass,
} from './entitlements';
import { MATERIAL_HANDLER_POS, MATERIAL_HANDLER_REACH } from './yardLayout';
import { audioEngine } from './audio';
import { getHostStore, getPlatformBridge, isSaveImportTooLarge } from './platformBridge';
import {
  hapticDuration,
  normalizeSettings,
  saveDevicePrefs,
  settingsForLoad,
} from './settingsModel';
import {
  DISMANTLING_BAY_POS,
  PARTS_RACK_POS,
  SHELL_STAGING_POS,
  VEHICLE_ECONOMY,
  computeRemainingShellState,
  computeVehicleValuationSummary,
  evaluateVehicleOffer,
  generateIncomingVehicle,
  getContaminationRateForFluidState,
  isPointInsidePartsRack,
  type ActiveDismantleJob,
  type VehicleComponentId,
  type VehicleInspectionRecord,
  type VehicleInspectionZoneId,
  type VehicleState,
  type VehicleTransactionRecord,
} from './vehicles';
import {
  CRUSHER_CONFIG,
  CRUSHER_OUTPUT_POS,
  CRUSHER_POS,
  calculateCrusherOutcome,
  createInitialVehicleCrusherState,
  estimateCrushedShellValues,
  validateShellForCrusher,
  type CrushedVehicleShellMeta,
  type CrusherProgram,
  type VehicleCrusherState,
} from './vehicleCrusher';
import {
  FORKLIFT_CONFIG,
  computeForkTipsPosition,
  createInitialForkliftState,
  scanForkliftPickupCandidates,
  updateForkliftKinematics,
  type ForkliftCarriedLoad,
  type ForkliftState,
} from './forklift';
import {
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_CONFIG,
  FOUNDRY_COOLING_RACK_POS,
  FOUNDRY_POS,
  FOUNDRY_RESIDUE_POS,
  calculateSmeltPreview,
  getFoundryTemperatureProfile,
  createInitialFoundryState,
  getStreamForGrade,
  isPointInsideFoundryChargePad,
  isPointInsideFoundryCoolingRack,
  splitIngotMasses,
  validateFoundryFeedstock,
  type FoundryBatchOutput,
  type FoundryLoadedItem,
  type FoundryState,
} from './foundry';
import { emitParticles } from './particleEvents';
import { resetForkliftInputs } from '../input/inputState';
import { resolveYardCircleCollision } from './yardCollision';
import {
  FORKLIFT_PARK_POS,
  PLAYER_SPAWN,
  SCALE_CENTER,
  SCALE_FORK_DROP_POS,
  SORTING_BINS_X,
  SORTING_BIN_ZS,
  YARD_EXTENTS,
} from './yardLayout';
import { relayoutSavedState } from './layoutMigration';
import {
  DEFAULT_PLAYER_APPEARANCE,
  normalizeAppearance,
  stripPremiumCosmetics,
  type CharacterAppearance,
} from './characterAppearance';
import {
  SHIFT_DURATION_SECONDS,
  UPGRADE_SPECS,
  applyForecastToMultipliers,
  applySaleToContracts,
  effectiveContractBonusPct,
  settleExpiredContracts,
  createEmptyDailyStats,
  createInitialUpgrades,
  generateContractsForDay,
  generateMarketForecast,
  getUpgradeCost,
  type EndOfDaySummary,
  type MarketForecastItem,
  type MillContract,
  type ShiftDailyStats,
  type UpgradeId,
  type UpgradeLevels,
  backfillGuideFlags,
  backfillGuideRewardsClaimed,
  computeGuideRewardPayout,
  type GuideFlag,
  computeShiftChecklist,
  enqueueToastState,
  advanceToastQueue,
  type ToastEntry,
  type ToastKind,
} from './simulatorSystems';
import { detectPromotion, getCareerProgress } from './career';
import { expansionTotals } from './yardExpansion';
import {
  CREW_SORT_INTERVAL_MULT,
  KEEPER_CONDITION_PER_SHIFT,
  SCALE_RUNNER_INTERVAL_SEC,
  SCALE_RUNNER_MAX_ON_SCALE,
  createInitialCrew,
  crewShiftWage,
  dismissHand,
  handsOnAssignment,
  hireHand,
  nextHireFee,
  normalizeCrew,
  reassignHand,
  type CrewAssignment,
  type YardCrewState,
} from './yardCrew';
import {
  bulkLotForDay,
  createLoan,
  loanPaymentDue,
  maintenanceContractCost,
  normalizeBulkLot,
  normalizeLoan,
  type BulkLotOffer,
  type LoanState,
} from './yardOffice';
import { normalizeYardName } from './yardIdentity';
import { computeShiftBottleneck } from './shiftBottleneck';
import { computeDayCard } from './dayCard';
import {
  specializationDef,
  specializationEffects,
  type SpecializationId,
} from './specializations';
import {
  applyWeatherToMarket,
  normalizeWeather,
  weatherDef,
  weatherForDay,
  type WeatherState,
} from './weather';
import {
  applyShiftStars,
  bigSaleTier,
  claimDailyBonus as claimDailyBonusPure,
  createInitialDailyStreak,
  createInitialYardRank,
  localDateKey,
  normalizeDailyStreak,
  normalizeYardRank,
  shiftQuotaTargets,
  shiftStarBonus,
  shiftStars,
  yardRankFor,
  type DailyStreakState,
  type YardRankState,
} from './yardRank';
import {
  applyPrestige,
  canPrestige,
  createInitialPrestige,
  legacySalePct,
  legacyStartCash,
  MAX_PRESTIGE_LEVEL,
  normalizePrestige,
  prestigeStarsRequired,
  type PrestigeState,
} from './prestige';
import {
  challengeBoostPctFor,
  challengeIsOpen,
  challengeDateKey,
  claimDailyChallenge,
  createInitialChallengeMeta,
  ensureDailyChallenge,
  normalizeChallengeMeta,
  normalizeDailyChallenge,
  type ChallengeStats,
  type DailyChallengeDef,
  type DailyChallengeMeta,
} from './dailyChallenge';
import {
  applyCost,
  applyPayout,
  awardXp,
  difficultyDef,
  difficultyPayoutBonus,
  normalizeDifficulty,
  type DifficultyId,
} from './difficulty';
import {
  applyCrateRollCounters,
  buyKeepsakeWithStamps as buyKeepsakeWithStampsPure,
  claimLedgerRewards,
  claimableLedgerRewards,
  consumeMachineRoll,
  createInitialYardLedger,
  ensureCrateOffer,
  grantKeepsake,
  isLedgerComplete,
  machineRollAvailable,
  normalizeCrateOffer,
  normalizeYardLedger,
  rollKeepsake,
  setDef,
  setOwnedCount,
  CRATE_TIERS,
  KEEPSAKE_BY_ID,
  STAMP_PRICE,
  type CrateTierId,
  type KeepsakeRarity,
  type LedgerSourceId,
  type MachineRollType,
  type YardLedgerState,
} from './yardLedger';
import {
  HOT_TESTS,
  createInitialYardJobs,
  haulerRoutesForDay,
  hotLoadForDay,
  normalizeYardJobs,
  scaleTicketForDay,
  type AuditCall,
  type HotDecision,
  type HotTestId,
  type YardJobsState,
} from './yardJobs';
import {
  applyOfflineClaim,
  computeOfflineEarnings,
  createInitialOfflineEarnings,
  normalizeOfflineEarnings,
  stampOfflineSeen,
  type OfflineEarningsState,
} from './offlineEarnings';


/** Overtime after the closing bell before the shift ends itself. */
export const SHIFT_GRACE_SECONDS = 60;

export type InteractTarget =
  | { kind: 'scrap'; itemId: string }
  | { kind: 'scale_sell' }
  | { kind: 'scale_clear' }
  | { kind: 'gate_bell' }
  | { kind: 'customer'; customerId: string }
  | { kind: 'stripper_feed' }
  | { kind: 'stripper_blade' }
  | { kind: 'stripper_panel' }
  | { kind: 'stripper_estop' }
  | { kind: 'stripper_collect_copper' }
  | { kind: 'stripper_collect_insulation' }
  | { kind: 'baler_door' }
  | { kind: 'baler_lock' }
  | { kind: 'baler_chamber' }
  | { kind: 'baler_panel' }
  | { kind: 'baler_estop' }
  | { kind: 'baler_discharge' }
  | { kind: 'baler_collect_bale' }
  | { kind: 'vehicle_intake_call' }
  | { kind: 'vehicle_seller'; vehicleId: string }
  | { kind: 'vehicle_inspect'; vehicleId: string; zone: VehicleInspectionZoneId }
  | { kind: 'vehicle_part'; vehicleId: string; componentId: VehicleComponentId }
  | { kind: 'vehicle_body'; vehicleId: string }
  | { kind: 'fluid_station' }
  | { kind: 'crusher_platform' }
  | { kind: 'crusher_guards' }
  | { kind: 'crusher_panel' }
  | { kind: 'crusher_estop' }
  | { kind: 'crusher_discharge' }
  | { kind: 'crusher_collect_output' }
  | { kind: 'crusher_separator_bench' }
  | { kind: 'forklift_seat' }
  | { kind: 'forklift_fuel' }
  | { kind: 'foundry_hatch' }
  | { kind: 'foundry_lock' }
  | { kind: 'foundry_charge' }
  | { kind: 'foundry_panel' }
  | { kind: 'foundry_estop' }
  | { kind: 'foundry_pour' }
  | { kind: 'foundry_moulds' }
  | { kind: 'foundry_collect_ingots' }
  | { kind: 'foundry_collect_residue' }
  | { kind: 'bin'; binGrade: MetalGradeId }
  | { kind: 'material_handler' }
  | { kind: 'auto_sort' };

export interface SaleReceipt {
  id: number;
  count: number;
  weightKg: number;
  payout: number;
  sortedBonusApplied: boolean;
}

export interface InspectionFeedbackToast {
  itemId: string;
  kind: 'magnet' | 'visual';
  magnetic?: boolean;
  message: string;
}

export const YARD_BOUNDS = { ...YARD_EXTENTS };

export const SCALE_ZONE = {
  center: [...SCALE_CENTER] as [number, number, number],
  halfW: 1.15,
  halfD: 0.95,
};

/** Distinct deck slots on the platform scale (3 x 3 grid, then stacked layers)
 *  so dropped pieces never sit on the same spot. `taken` are the xz positions
 *  already on the deck; returns the first free slot. */
const SCALE_SLOT_DX = 0.62;
const SCALE_SLOT_DZ = 0.55;
/**
 * Loose pieces the yard holds before new deliveries are turned away. Walk-in
 * drop-offs always honoured it; bought deliveries (auction lot, hot load,
 * hauler route, estate crate) now do too, so an unsold yard cannot pile up
 * hundreds of overlapping pieces (WebView perf, save size).
 */
export const YARD_ITEM_CAP = 34;
const YARD_FULL_TOAST = 'Yard apron is full — weigh & sell existing scrap first!';

export function nextScaleSlot(taken: Array<[number, number]>): [number, number, number] {
  for (let n = 0; n < 36; n += 1) {
    const layer = Math.floor(n / 9);
    const k = n % 9;
    const x = Math.round((SCALE_ZONE.center[0] + ((k % 3) - 1) * SCALE_SLOT_DX) * 100) / 100;
    const z = Math.round((SCALE_ZONE.center[2] + (Math.floor(k / 3) - 1) * SCALE_SLOT_DZ) * 100) / 100;
    const used = taken.filter((t) => Math.abs(t[0] - x) < 0.05 && Math.abs(t[1] - z) < 0.05).length;
    if (used <= layer) return [x, 0.36 + layer * 0.24, z];
  }
  return [SCALE_ZONE.center[0], 0.36, SCALE_ZONE.center[2]];
}

export const SORTING_BINS: Array<{
  grade: MetalGradeId;
  center: [number, number, number];
  label: string;
}> = [
  { grade: 'aluminum_can', center: [SORTING_BINS_X, 0.16, SORTING_BIN_ZS[0]], label: 'ALUMINUM BIN' },
  { grade: 'copper_pipe', center: [SORTING_BINS_X, 0.16, SORTING_BIN_ZS[1]], label: 'COPPER BIN' },
  { grade: 'brass_valve', center: [SORTING_BINS_X, 0.16, SORTING_BIN_ZS[2]], label: 'BRASS BIN' },
  { grade: 'ferrous_steel', center: [SORTING_BINS_X, 0.16, SORTING_BIN_ZS[3]], label: 'STEEL BIN' },
];

function randomWeight(grade: MetalGradeId): number {
  const def = MATERIAL_REGISTRY[grade];
  const raw = def.minWeightKg + Math.random() * (def.maxWeightKg - def.minWeightKg);
  return Math.round(raw * 10) / 10;
}

let idSeq = 1;
function nextItemId(prefix = 'scrap'): string {
  idSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${idSeq}`;
}

function createStarterItems(): ScrapItemState[] {
  const starterSpecs: Array<{
    grade: MetalGradeId;
    pos: [number, number, number];
    wireCondition?: WireCondition;
  }> = [
    // Walk-in drop-off litter on the scale-house apron (by the worker start)
    { grade: 'aluminum_can', pos: [-9.3, 0.15, 11.1] },
    { grade: 'aluminum_can', pos: [-8.7, 0.15, 12.7] },
    { grade: 'aluminum_can', pos: [-6.2, 0.15, 11.0] },
    { grade: 'copper_pipe', pos: [-9.8, 0.15, 12.3] },
    { grade: 'copper_pipe', pos: [-6.4, 0.15, 12.9] },
    // Brass by the office / scale house
    { grade: 'brass_valve', pos: [-11.6, 0.15, 12.2] },
    { grade: 'brass_valve', pos: [-12.5, 0.15, 11.7] },
    // Heavy steel chunks in front of the ferrous stockpiles / on the sorting floor
    { grade: 'ferrous_steel', pos: [-8.5, 0.18, -14.0] },
    { grade: 'ferrous_steel', pos: [2.0, 0.18, -14.0] },
    { grade: 'copper_pipe', pos: [-19.4, 0.15, 6.6] },
    { grade: 'aluminum_can', pos: [3.6, 0.15, -3.0] },
    { grade: 'ferrous_steel', pos: [-1.8, 0.18, -3.2] },
    // Aluminum sheet stacks in the baler zone
    { grade: 'aluminum_sheet', pos: [-17.6, 0.16, -9.2] },
    { grade: 'aluminum_sheet', pos: [-17.0, 0.16, -8.1] },
    { grade: 'aluminum_sheet', pos: [-18.0, 0.16, -11.2] },
    // Insulated wire spools staged by the stripper bench in the non-ferrous shed
    {
      grade: 'insulated_copper_wire',
      pos: [WIRE_STRIPPER_POS[0] + 3.2, 0.16, WIRE_STRIPPER_POS[2] + 1.8],
      wireCondition: 'clean_wire',
    },
    {
      grade: 'insulated_copper_wire',
      pos: [WIRE_STRIPPER_POS[0] + 2.4, 0.16, WIRE_STRIPPER_POS[2] + 0.6],
      wireCondition: 'heavy_insulated',
    },
  ];

  return starterSpecs.map((spec, idx) => ({
    id: `starter_${idx + 1}`,
    grade: spec.grade,
    weightKg: randomWeight(spec.grade),
    position: spec.pos,
    rotationY: (idx * 1.17) % (Math.PI * 2),
    zone: 'yard',
    sortedBonus: false,
    owner: 'player',
    contaminationRate: 0,
    contaminationType: 'none',
    wireCondition: spec.wireCondition,
  }));
}

const DEFAULT_MULTIPLIERS: Record<MetalGradeId, number> = {
  aluminum_can: 1.0,
  aluminum_sheet: 1.0,
  aluminum_bale: 1.0,
  copper_pipe: 1.0,
  ferrous_steel: 1.0,
  brass_valve: 1.0,
  insulated_copper_wire: 1.0,
  bare_bright_copper: 1.0,
  insulation_waste: 1.0,
  auto_battery: 1.0,
  catalytic_converter: 1.0,
  engine_block: 1.0,
  transmission_unit: 1.0,
  alternator_starter: 1.0,
  wheel_tire: 1.0,
  crushed_vehicle_shell: 1.0,
  shred_residue: 1.0,
  copper_ingot: 1.0,
  aluminum_ingot: 1.0,
  foundry_slag: 1.0,
  stainless_steel: 1.0,
  copper_radiator: 1.0,
};

export { DEFAULT_SETTINGS, normalizeSettings } from './settingsModel';

/** One vibration, scaled by the haptics switch and strength slider in settings. */
export function haptic(ms: number) {
  const d = hapticDuration(ms, useGameStore.getState().settings);
  if (d > 0) getPlatformBridge().vibrate(d);
}

/** Which full-screen menu is on top of the game (title, settings, achievements, pass). */
export type MenuSource = 'pause' | 'career' | 'title' | 'handler' | 'customizer' | 'slot';

export interface GameState {
  initialized: boolean;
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
  hoveredTarget: InteractTarget | null;
  marketMultipliers: Record<MetalGradeId, number>;
  items: ScrapItemState[];
  activeCustomer: CustomerDeliveryState | null;
  purchaseHistory: PurchaseRecord[];
  /** Repeat-seller loyalty + deal history, keyed by customer name. */
  customerMemory: CustomerMemoryMap;
  wireStripper: WireStripperState;
  hydraulicBaler: HydraulicBalerState;
  activeVehicle: VehicleState | null;
  dismantlingJob: ActiveDismantleJob | null;
  stagedShells: VehicleState[];
  vehicleHistory: VehicleTransactionRecord[];
  settings: GameSettings;
  lastSaleReceipt: SaleReceipt | null;
  lastInspection: InspectionFeedbackToast | null;
  magnetPulseAt: number;
  toastMessage: string | null;
  /** 'reward' banners queue behind each other; 'info' feedback shows at once. */
  toastKind: ToastKind;
  toastQueue: ToastEntry[];
  /** XP at the start of the current shift (End-of-Day report shows the delta). */
  shiftStartXp: number;
  /** Shift quota stars + Yard Rank ladder (v1 content). */
  yardRank: YardRankState;
  /** Daily bonus streak (calendar days). */
  dailyStreak: DailyStreakState;
  /** Last daily bonus paid this session (JuiceLayer card); seq bumps per claim. */
  dailyBonusClaim: { seq: number; streak: number; cash: number; xp: number } | null;
  /** Pays today's daily bonus once per calendar day (called when a yard opens). */
  claimDailyBonus: (now?: Date) => boolean;
  pauseMenuOpen: boolean;
  /** Character customizer screen (opened from the pause menu). Pauses input. */
  customizerOpen: boolean;
  /** Cosmetic only. */
  playerAppearance: CharacterAppearance;
  ledgerModalOpen: boolean;
  negotiationModalOpen: boolean;
  stripperModalOpen: boolean;
  balerModalOpen: boolean;
  vehicleModalOpen: boolean;
  careerModalOpen: boolean;

  // Release Polish: Upgrades, Contracts, Shift Loop & Daily Ledger
  upgrades: UpgradeLevels;
  contracts: MillContract[];
  shiftTimeRemainingSec: number;
  dailyStats: ShiftDailyStats;
  marketForecast: MarketForecastItem[];
  shiftGuideDismissed: boolean;
  guideRewardsClaimed: string[];
  /** One-off onboarding events (first walk, grab, forklift drive...). */
  guideFlags: GuideFlag[];
  markGuideFlag: (flag: GuideFlag) => void;
  /** Controls & help sheet (from the pause menu or the guide card). */
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;
  /** Bumped whenever the player is moved by code (load, import, reset, unstuck). */
  playerTeleportSeq: number;
  teleportPlayer: (pos: [number, number, number], yaw?: number, pitch?: number) => void;
  /** Walk the player back to the office door if they get stuck. */
  returnToOffice: () => void;
  endOfDayModalOpen: boolean;
  endOfDaySummary: EndOfDaySummary | null;
  /** Day whose shift bell already paid stars/bonus/upkeep (null = not ended). */
  shiftEndedDay: number | null;

  /* ---- Release: title/settings/achievements/pass, progression, premium ---- */
  /** Title / continue screen (shown at launch and from "Main Menu"). */
  titleScreenOpen: boolean;
  settingsOpen: boolean;
  achievementsOpen: boolean;
  passStoreOpen: boolean;
  /** Where the pass card was opened from (analytics-free, used for copy). */
  passStoreSource: MenuSource | null;
  /** The career sheet shows its one-time pass card at most once per install. */
  careerPassCardSeen: boolean;
  /** "Exit the game?" confirm after back is pressed on the pause menu. */
  exitConfirmOpen: boolean;
  saveSlot: SaveSlot;
  lifetimeStats: LifetimeStats;
  progression: ProgressionState;
  /** Objective spine: ids whose reward has been paid (never re-paid). */
  claimedObjectives: ClaimedObjective[];
  /** The full campaign sheet. */
  objectivesOpen: boolean;
  /** Material Handler crane (Yard Owner Pass): wall-clock ms of the last cycle, for animation. */
  handlerCycleAt: number;
  handlerMode: 'grapple' | 'magnet';
  handlerBusy: boolean;
  /** Auto-sort conveyor: wall-clock ms of the last sorted item, for animation. */
  autoSortAt: number;

  /* ---- Yard office: expansions, crew, finance, weather, specialisation ---- */
  /** Hired yard hand: runs the sorting conveyor for a shift wage. */
  crew: YardCrewState;
  /** Outstanding yard loan (null = debt free). */
  loan: LoanState | null;
  /** Today's bulk auction lot (regenerated each shift). */
  bulkLot: BulkLotOffer | null;
  /** Yard Ledger keepsake collection + today's estate crate offer. */
  yardLedger: YardLedgerState;
  /** Gate & Scale daily jobs: hot load, hauler route, scale audit. */
  yardJobs: YardJobsState;
  /** Last opened estate crate, shown inline in the office (session only). */
  crateReveal: CrateReveal | null;
  /** Today's weather: market nudge, foundry heat rate and the scene's sky. */
  weather: WeatherState;
  /** Chosen machine specialisation; locks the other two for this save. */
  specialization: SpecializationId | null;
  /** Per-yard difficulty tier: chosen at fresh-yard start, locked for this
   *  yard, kept across prestige. Old saves load as Standard. NOT a device
   *  setting (settings win over saves and would re-price both slots). */
  difficulty: DifficultyId;  /** Player-chosen yard name ('' = unnamed). Identity only, no economy effect. */
  yardName: string;
  /** Rename the yard (normalized; '' clears back to unnamed). */
  setYardName: (name: string) => string;
  /** Yard Office sheet (expansions, crew, finance, auction). */
  yardOfficeOpen: boolean;
  setYardOfficeOpen: (open: boolean) => void;
  hireCrew: () => boolean;
  dismissCrew: () => void;
  /** Yard Hands: assign one hand a job (free, any time). */
  setHandAssignment: (handId: string, assignment: CrewAssignment) => void;
  /** Yard Hands: let one named hand go. */
  dismissYardHand: (handId: string) => void;
  takeLoan: (amount: number) => boolean;
  repayLoan: () => boolean;
  buyBulkLot: () => boolean;
  /** Buy & open today's estate crate (in-game cash, cost-excluded). */
  buyEstateCrate: () => boolean;
  /** Buy a missing keepsake outright with Ledger Stamps. */
  buyKeepsakeWithStamps: (keepsakeId: string) => boolean;
  /** Generate today's crate offer if it does not exist yet. */
  ensureEstateCrateOffer: () => void;
  /** Run one hot-load test today (printed cost, clue is a true fact). */
  runHotTest: (test: HotTestId) => boolean;
  /** Settle today's hot load: accept / quarantine / reject. */
  settleHotLoad: (decision: HotDecision) => boolean;
  /** Run one printed hauler route today; the load lands in the yard. */
  runHaulerRoute: (routeId: string) => boolean;
  /** Call today's scale ticket correct / shorted / overpaid. */
  callScaleAudit: (call: AuditCall) => boolean;
  clearCrateReveal: () => void;
  buyMaintenanceContract: () => boolean;
  chooseSpecialization: (id: SpecializationId) => boolean;

  /* ---- Legacy (prestige) and the daily challenge ---- */
  /** Permanent legacy levels earned by retiring built-up yards. */
  prestige: PrestigeState;
  /** "While You Were Out": last-seen stamp + pending capped offline claim. */
  offline: OfflineEarningsState;
  /** Turn the absence since the last stamp into the pending claim (sheet
   *  shows while pending). Returns true when state changed and the caller
   *  should persist at once, so a kill cannot re-earn the same window. */
  refreshOfflineEarnings: (nowMs?: number) => boolean;
  /** Collect the pending offline claim exactly once. */
  claimOfflineEarnings: (nowMs?: number) => boolean;
  /** Today's challenge, rolled per local calendar date. */
  dailyChallenge: DailyChallengeDef | null;
  /** Challenge payouts + streak (one payout per calendar day). */
  dailyChallengeMeta: DailyChallengeMeta;
  /** Retire this yard for a legacy level (needs the rank's stars). */
  prestigeReset: () => Promise<boolean>;
  /** Roll today's challenge if the stored one is for another day. */
  refreshDailyChallenge: (now?: Date) => void;

  setTitleScreenOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setAchievementsOpen: (open: boolean) => void;
  setObjectivesOpen: (open: boolean) => void;
  setPassStoreOpen: (open: boolean, source?: MenuSource) => void;
  markCareerPassCardSeen: () => void;
  setExitConfirmOpen: (open: boolean) => void;
  /** Persist, then go back to the title screen. */
  returnToTitle: () => Promise<void>;
  /** Title screen: continue (or start) the yard in a slot. */
  startFromTitle: (slot: SaveSlot, fresh: boolean, difficulty?: DifficultyId) => Promise<boolean>;
  /** Daily jobs + achievements: diff metrics, pay rewards, toast. Called ~1/s. */
  syncProgression: () => void;
  setHandlerMode: (mode: 'grapple' | 'magnet') => void;
  /** Run one Material Handler cycle (premium). Returns pieces moved. */
  operateMaterialHandler: () => number;
  /** Auto-sort conveyor tick (premium + setting). */
  tickAutoSort: (dt: number) => void;

  setEndOfDayModalOpen: (open: boolean) => void;
  tickShiftClock: (dt: number) => void;
  endCurrentShift: () => void;
  startNextShift: () => void;
  purchaseUpgrade: (upgradeId: UpgradeId) => boolean;
  refreshContracts: () => void;
  dismissShiftGuide: () => void;
  claimGuideRewards: () => void;
  resetForkliftPosition: () => void;

  hydrateFromSave: (slot?: SaveSlot) => Promise<void>;
  persistNow: () => Promise<boolean>;
  exportSave: () => Promise<boolean>;
  importSave: () => Promise<boolean>;
  resetNewGame: (opts?: { eraseStored?: boolean; difficulty?: DifficultyId; persist?: boolean }) => Promise<boolean>;

  setPlayerTransform: (pos: [number, number, number], yaw: number, pitch: number) => void;
  setCameraMode: (mode: CameraMode) => void;
  cycleCameraMode: () => void;
  setEquippedTool: (tool: EquippedTool) => void;
  setHoveredTarget: (target: InteractTarget | null) => void;
  setPauseMenuOpen: (open: boolean) => void;
  setCustomizerOpen: (open: boolean) => void;
  setPlayerAppearance: (appearance: CharacterAppearance) => void;
  setLedgerModalOpen: (open: boolean) => void;
  setNegotiationModalOpen: (open: boolean) => void;
  setStripperModalOpen: (open: boolean) => void;
  setBalerModalOpen: (open: boolean) => void;
  setVehicleModalOpen: (open: boolean) => void;
  setCareerModalOpen: (open: boolean) => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  showToast: (msg: string, kind?: ToastKind) => void;

  pickupScrap: (itemId: string) => void;
  placeHeldScrap: (worldDropPoint?: [number, number, number]) => void;
  sellScaleLoad: () => void;
  clearScaleToYard: () => void;
  spawnGateDropoff: (forcedPersonality?: CustomerPersonality) => void;
  tickCustomerWalk: (dt: number) => void;
  inspectWithMagnet: (itemId: string) => { magnetic: boolean; message: string } | null;
  inspectVisual: (itemId: string) => string | null;
  submitCustomerOffer: (offer: number) => void;
  acceptCustomerAsking: () => void;
  declineCustomer: () => void;
  tickMarketPrices: () => void;

  // Phase 2B: Wire-Stripping Workstation Actions
  loadWireIntoStripper: (itemId?: string) => boolean;
  unloadWireFromStripper: () => void;
  setStripperBlade: (setting: 1 | 2 | 3 | 4 | 5) => void;
  cycleStripperBlade: () => void;
  setStripperSpeed: (speed: 1 | 2 | 3) => void;
  startWireStripper: () => boolean;
  stopWireStripper: () => void;
  triggerWireStripperEStop: () => void;
  resetWireStripperEStop: () => void;
  clearWireStripperJam: () => void;
  tickWireStripper: (dt: number) => void;
  collectStrippedCopper: () => boolean;
  collectStrippedInsulation: () => boolean;
  serviceWireStripper: () => boolean;

  // Phase 2C: Hydraulic Scrap Baler Actions
  toggleBalerDoor: () => boolean;
  toggleBalerDoorLock: () => boolean;
  loadScrapIntoBaler: (itemId?: string) => boolean;
  unloadLastBalerItem: () => void;
  toggleBalerPower: () => boolean;
  setBalerTargetPressure: (psi: 1800 | 2400 | 3000) => void;
  startBalerCompression: () => boolean;
  retractBalerRam: () => boolean;
  toggleBalerDischarge: () => boolean;
  collectBalerBale: () => boolean;
  triggerBalerEStop: () => void;
  resetBalerEStop: () => void;
  clearBalerInterlock: () => void;
  bleedBalerPressure: () => void;
  clearBalerJam: () => void;
  serviceHydraulicBaler: () => boolean;
  tickHydraulicBaler: (dt: number) => void;

  // Phase 3A: Vehicle Intake, Inspection & Dismantling Actions
  callVehicleSeller: (options?: Parameters<typeof generateIncomingVehicle>[3]) => boolean;
  inspectVehicleZone: (zone: VehicleInspectionZoneId) => VehicleInspectionRecord | null;
  toggleVehicleHood: () => void;
  submitVehicleOffer: (offer: number) => void;
  acceptVehicleAsking: () => void;
  declineVehicleSeller: () => void;
  moveVehicleToDismantlingBay: () => boolean;
  drainVehicleFluid: (fluid: 'oil' | 'coolant') => boolean;
  startDismantleComponent: (
    componentId: VehicleComponentId,
    forceWithFluidSpill?: boolean
  ) => boolean;
  tickDismantlingJob: (dt: number) => void;
  completeVehicleShell: (forceWithFluidSpill?: boolean) => boolean;
  moveShellToStaging: () => boolean;

  // Phase 3B: Vehicle Shell Crusher & Metal Recovery Actions
  vehicleCrusher: VehicleCrusherState;
  vehicleCrusherModalOpen: boolean;
  setVehicleCrusherModalOpen: (open: boolean) => void;
  startShellTransportToCrusher: (vehicleId: string) => boolean;
  toggleCrusherPlatformLock: () => boolean;
  toggleCrusherGuards: () => boolean;
  toggleCrusherDischarge: () => boolean;
  toggleCrusherPower: () => boolean;
  setCrusherProgram: (program: CrusherProgram) => void;
  startCrusherCycle: () => boolean;
  retractCrusherPlaten: () => boolean;
  collectCrushedShellOutput: () => boolean;
  separateCrushedShellOutput: () => boolean;
  triggerCrusherEStop: () => void;
  resetCrusherEStop: () => void;
  clearCrusherFault: () => void;
  serviceVehicleCrusher: () => boolean;
  tickVehicleCrusher: (dt: number) => void;

  // Phase 4A: Drivable Industrial Forklift Actions
  forklift: ForkliftState;
  mountForklift: () => boolean;
  dismountForklift: () => boolean;
  toggleForkliftEngine: () => boolean;
  toggleForkliftParkingBrake: () => boolean;
  honkForkliftHorn: () => void;
  pickUpNearbyLoadWithForklift: () => boolean;
  depositCarriedLoadFromForklift: () => boolean;
  refuelForklift: () => boolean;
  serviceForklift: () => boolean;
  cycleForkliftCamera: () => void;
  tickForkliftDrive: (
    dt: number,
    inputs: {
      throttle: number;
      steer: number;
      brake: boolean;
      forkRaise: boolean;
      forkLower: boolean;
      tiltFwd: boolean;
      tiltBack: boolean;
    }
  ) => void;

  // Phase 4B: Copper & Aluminum Foundry Actions
  foundry: FoundryState;
  foundryModalOpen: boolean;
  setFoundryModalOpen: (open: boolean) => void;
  toggleFoundryHatch: () => boolean;
  toggleFoundryLock: () => boolean;
  loadFeedstockIntoFoundry: (itemId?: string) => boolean;
  loadChargePadContainerIntoFoundry: () => boolean;
  unloadLastFoundryItem: () => void;
  toggleFoundryPower: () => boolean;
  setFoundryTargetTemp: (tempC: number) => void;
  startFoundryHeating: () => boolean;
  interruptFoundryHeating: () => boolean;
  startMoltenPour: () => boolean;
  collectFoundryIngots: () => boolean;
  collectFoundryResidue: () => boolean;
  triggerFoundryEStop: () => void;
  resetFoundryEStop: () => void;
  clearFoundryFault: () => void;
  serviceFoundry: () => boolean;
  tickFoundry: (dt: number) => void;
}

/** Everything that goes into a save, from live state (one place for persist + export). */
export function buildSaveData(s: GameState): SaveDataV11 {
  return {
    cash: s.cash,
    reputation: s.reputation,
    xp: s.xp,
    dayNumber: s.dayNumber,
    totalKgSold: s.totalKgSold,
    totalSalesCount: s.totalSalesCount,
    playerPosition: s.playerPosition,
    playerYaw: s.playerYaw,
    playerPitch: s.playerPitch,
    cameraMode: s.cameraMode,
    equippedTool: s.equippedTool,
    heldItemId: s.heldItemId,
    marketMultipliers: s.marketMultipliers,
    items: s.items,
    activeCustomer: s.activeCustomer,
    purchaseHistory: s.purchaseHistory,
    customerMemory: s.customerMemory,
    wireStripper: s.wireStripper,
    hydraulicBaler: s.hydraulicBaler,
    activeVehicle: s.activeVehicle,
    dismantlingJob: s.dismantlingJob,
    stagedShells: s.stagedShells,
    vehicleHistory: s.vehicleHistory,
    vehicleCrusher: s.vehicleCrusher,
    forklift: s.forklift,
    foundry: s.foundry,
    upgrades: s.upgrades,
    contracts: s.contracts,
    shiftTimeRemainingSec: s.shiftTimeRemainingSec,
    dailyStats: s.dailyStats,
    marketForecast: s.marketForecast,
    shiftGuideDismissed: s.shiftGuideDismissed,
    guideRewardsClaimed: s.guideRewardsClaimed,
    guideFlags: s.guideFlags,
    playerAppearance: s.playerAppearance,
    settings: s.settings,
    lifetimeStats: s.lifetimeStats,
    progression: s.progression,
    claimedObjectives: s.claimedObjectives,
    shiftStartXp: s.shiftStartXp,
    yardRank: s.yardRank,
    dailyStreak: s.dailyStreak,
    shiftEndedDay: s.shiftEndedDay,
    endOfDaySummary: s.endOfDaySummary,
    crew: s.crew,
    loan: s.loan,
    bulkLot: s.bulkLot,
    yardLedger: s.yardLedger,
    yardJobs: s.yardJobs,
    weather: s.weather,
    specialization: s.specialization,
    difficulty: s.difficulty,    yardName: s.yardName,
    prestige: s.prestige,
    offline: s.offline,
    dailyChallenge: s.dailyChallenge,
    dailyChallengeMeta: s.dailyChallengeMeta,
  };
}

/** Live-state fields for a loaded save (hydrate + import share this). */
export function stateFromSaveData(raw: SaveDataV11): Partial<GameState> {
  // Re-anchor positions from saves made before the zoned yard layout
  const d = relayoutSavedState(raw);
  const lifetimeStats = normalizeLifetimeStats(d.lifetimeStats);
  // Economy scalars from a save are clamped to the ranges live play can
  // produce, so a corrupt/imported save cannot poison cash with NaN/Infinity
  // or grant out-of-range upgrade levels / market multipliers.
  const nonNeg = (v: unknown, fallback = 0, cap = 1e12) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(cap, v) : fallback;
  const cash = Math.round(nonNeg(d.cash) * 100) / 100;
  const xp = Math.floor(nonNeg(d.xp, 0, 1e9));
  const dayNumber = Math.min(1_000_000, Math.max(1, Math.floor(nonNeg(d.dayNumber, 1, 1_000_000))));
  const rawUpgrades = (d.upgrades ?? {}) as Record<string, unknown>;
  const upgrades = createInitialUpgrades();
  for (const spec of UPGRADE_SPECS) {
    upgrades[spec.id] = Math.min(spec.maxLevel, Math.floor(nonNeg(rawUpgrades[spec.id])));
  }
  const marketMultipliers = { ...DEFAULT_MULTIPLIERS };
  for (const def of MATERIAL_LIST) {
    const m = d.marketMultipliers?.[def.id];
    if (typeof m === 'number' && Number.isFinite(m)) {
      marketMultipliers[def.id] = Math.max(0.75, Math.min(1.48, m));
    }
  }
  const items = (d.items ?? []).map((it) => ({
    ...it,
    weightKg: nonNeg(it.weightKg, 0, 100_000),
    contaminationRate: Math.min(0.75, nonNeg(it.contaminationRate)),
  }));
  const shiftEndedDay =
    typeof raw.shiftEndedDay === 'number' && raw.shiftEndedDay === dayNumber ? dayNumber : null;
  const endOfDaySummary =
    shiftEndedDay !== null && raw.endOfDaySummary && raw.endOfDaySummary.dayCompleted === dayNumber
      ? raw.endOfDaySummary
      : null;
  const metrics = computeMetrics({
    totalKgSold: nonNeg(d.totalKgSold),
    totalSalesCount: Math.floor(nonNeg(d.totalSalesCount, 0, 1e9)),
    dayNumber,
    cash,
    xp,
    wireStripper: d.wireStripper ?? createInitialWireStripperState(),
    hydraulicBaler: d.hydraulicBaler ?? createInitialHydraulicBalerState(),
    vehicleCrusher: d.vehicleCrusher ?? createInitialVehicleCrusherState(),
    foundry: d.foundry ?? createInitialFoundryState(),
    upgrades: upgrades as unknown as Record<string, number>,
    lifetimeStats,
  });
  const appearance = normalizeAppearance(d.playerAppearance);
  return {
    cash,
    reputation: nonNeg(d.reputation, 0, 1e6),
    xp,
    dayNumber,
    totalKgSold: nonNeg(d.totalKgSold),
    totalSalesCount: Math.floor(nonNeg(d.totalSalesCount, 0, 1e9)),
    playerPosition: d.playerPosition,
    playerYaw: d.playerYaw,
    playerPitch: d.playerPitch,
    cameraMode: d.cameraMode,
    equippedTool: d.equippedTool ?? 'hands',
    heldItemId: d.heldItemId,
    marketMultipliers,
    items,
    activeCustomer: d.activeCustomer ?? null,
    purchaseHistory: d.purchaseHistory ?? [],
    customerMemory: d.customerMemory ?? {},
    wireStripper: d.wireStripper ?? createInitialWireStripperState(),
    hydraulicBaler: d.hydraulicBaler ?? createInitialHydraulicBalerState(),
    activeVehicle: d.activeVehicle ?? null,
    dismantlingJob: d.dismantlingJob ?? null,
    stagedShells: d.stagedShells ?? [],
    vehicleHistory: d.vehicleHistory ?? [],
    vehicleCrusher: d.vehicleCrusher ?? createInitialVehicleCrusherState(),
    forklift: d.forklift ?? createInitialForkliftState(),
    foundry: d.foundry ?? createInitialFoundryState(),
    upgrades,
    contracts: d.contracts ?? generateContractsForDay(dayNumber, nonNeg(d.reputation, 0, 1e6), [], 0),
    shiftTimeRemainingSec:
      typeof d.shiftTimeRemainingSec === 'number' && Number.isFinite(d.shiftTimeRemainingSec)
        ? Math.max(0, Math.min(SHIFT_DURATION_SECONDS, d.shiftTimeRemainingSec))
        : SHIFT_DURATION_SECONDS,
    dailyStats: d.dailyStats ?? createEmptyDailyStats(),
    marketForecast: d.marketForecast ?? generateMarketForecast(d.marketMultipliers, dayNumber),
    shiftGuideDismissed: d.shiftGuideDismissed ?? false,
    ...guideProgressFromSave(d),
    playerAppearance: hasYardOwnerPass() ? appearance : stripPremiumCosmetics(appearance),
    settings: settingsForLoad(d.settings),
    lifetimeStats,
    progression: normalizeProgression(d.progression, metrics),
    claimedObjectives: normalizeClaimedObjectives(d.claimedObjectives),
    shiftStartXp:
      typeof raw.shiftStartXp === 'number' && Number.isFinite(raw.shiftStartXp) &&
      raw.shiftStartXp >= 0 && raw.shiftStartXp <= xp
        ? raw.shiftStartXp
        : xp,
    shiftEndedDay,
    endOfDaySummary,
    endOfDayModalOpen: endOfDaySummary !== null,
    yardRank: normalizeYardRank(raw.yardRank),
    dailyStreak: normalizeDailyStreak(raw.dailyStreak),
    crew: normalizeCrew(raw.crew),
    loan: normalizeLoan(raw.loan),
    bulkLot: normalizeBulkLot(raw.bulkLot) ?? bulkLotForDay(dayNumber, nonNeg(d.reputation, 0, 1e6)),
    // Absent in pre-Ledger saves -> empty collection, no back-pay; today's
    // crate offer is generated (a bought/expired marker stands as-is).
    yardLedger: ensureCrateOffer(normalizeYardLedger(raw.yardLedger), dayNumber, nonNeg(d.reputation, 0, 1e6)),
    crateReveal: null,
    yardJobs: normalizeYardJobs(raw.yardJobs),
    weather: normalizeWeather(raw.weather, dayNumber),
    specialization:
      typeof raw.specialization === 'string' && specializationDef(raw.specialization)
        ? (raw.specialization as SpecializationId)
        : null,
    difficulty: normalizeDifficulty(raw.difficulty),    yardName: normalizeYardName(raw.yardName),
    prestige: normalizePrestige(raw.prestige),
    offline: normalizeOfflineEarnings(raw.offline),
    dailyChallenge: normalizeDailyChallenge(
      raw.dailyChallenge,
      challengeDateKey(
        raw.dailyChallenge as { date?: unknown } | null | undefined,
        localDateKey(new Date()),
        shiftEndedDay === null
      ),
      dayNumber
    ),
    dailyChallengeMeta: normalizeChallengeMeta(raw.dailyChallengeMeta),
  };
}

/** Yard Owner Pass 2x toggle: multiplier for machine ticks, customer walk and the shift clock. */
export function simSpeed(): 1 | 2 {
  return effectiveSimSpeed(useGameStore.getState().settings, hasYardOwnerPass());
}


/** Ledger patch for a cash expense (service, fuel, hazmat fees) so the shift
 *  report matches the cash drawer. */
function withOpex(stats: ShiftDailyStats, cost: number, credit = 0): ShiftDailyStats {
  return {
    ...stats,
    operatingExpenses: Math.round((stats.operatingExpenses + cost) * 100) / 100,
    grossSales: Math.round((stats.grossSales + credit) * 100) / 100,
  };
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaveFailureNoticeAt = 0;
let autoSortAccum = 0;
let scaleRunnerAccum = 0;
let prestigeInFlight = false;
let lastWireLoadAt = 0;
/** Seconds between items the auto-sort conveyor drops into a bin. */
export const AUTO_SORT_INTERVAL_SEC = 4;
let saveDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleAutosave(getState: () => GameState) {
  if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    void getState().persistNow();
  }, 450);
}

/** What an opened estate crate contained (office reveal card). */
export interface CrateReveal {
  tier: CrateTierId;
  tierName: string;
  price: number;
  estimatedResale: number;
  pieces: Array<{ grade: MetalGradeId; weightKg: number; contaminationRate: number }>;
  keepsakes: Array<{
    id: string;
    name: string;
    rarity: KeepsakeRarity;
    isNew: boolean;
    stampsGained: number;
  }>;
}

type StoreGet = () => GameState;
type StoreSet = (partial: Partial<GameState>) => void;

const rarityLabel = (rarity: KeepsakeRarity): string =>
  rarity === 'common' ? 'Common' : rarity === 'uncommon' ? 'Uncommon' : rarity === 'rare' ? 'Rare' : 'Legend';

/**
 * Commit a ledger change: pay any set/full-ledger completion rewards it
 * unlocked (cash via applyPayout, XP via awardXp, rep flat — difficulty
 * never touches odds or crate prices), announce the find first, then the
 * reward toasts, then autosave. Claims are recorded in the same write as
 * the payout, so a reload can never double-pay a set.
 */
function commitLedger(
  get: StoreGet,
  set: StoreSet,
  ledger: YardLedgerState,
  announce?: () => void
): void {
  const { state, rewards } = claimLedgerRewards(ledger);
  const s = get();
  const cash = rewards.reduce((a, r) => a + applyPayout(r.cash, s.difficulty), 0);
  const xp = rewards.reduce((a, r) => a + awardXp(r.xp, s.difficulty), 0);
  const rep = rewards.reduce((a, r) => a + r.rep, 0);
  set({
    yardLedger: state,
    cash: Math.round((s.cash + cash) * 100) / 100,
    xp: s.xp + xp,
    reputation: s.reputation + rep,
  });
  announce?.();
  for (const r of rewards) {
    if (r.id === 'full_ledger') {
      get().showToast(
        `YARD LEDGER COMPLETE · Ledger Keeper · +$${applyPayout(r.cash, s.difficulty)} +${awardXp(r.xp, s.difficulty)} XP +${r.rep} rep`,
        'reward'
      );
    } else {
      get().showToast(
        `Set complete: ${r.label} · +$${applyPayout(r.cash, s.difficulty)} +${awardXp(r.xp, s.difficulty)} XP +${r.rep} rep`,
        'reward'
      );
    }
  }
  scheduleAutosave(get);
}

/** One keepsake roll from a source verb; toast only, never a modal. */
function rollLedgerFind(get: StoreGet, set: StoreSet, source: LedgerSourceId): void {
  const s = get();
  const result = rollKeepsake(source, normalizeYardLedger(s.yardLedger), Math.random, s.dayNumber);
  if (!result.found || !result.keepsake) {
    set({ yardLedger: result.state });
    scheduleAutosave(get);
    return;
  }
  const def = result.keepsake;
  const inSet = setOwnedCount(result.state, def.set);
  commitLedger(get, set, result.state, () => {
    if (result.isNew) {
      get().showToast(
        `Keepsake found: ${def.name} (${rarityLabel(def.rarity)}) — ${setDef(def.set).name} ${inSet}/6`,
        'reward'
      );
    } else {
      get().showToast(`Duplicate keepsake: ${def.name} → +${result.stampsGained} stamp(s)`, 'reward');
    }
  });
}

/** Machine-output find, capped at 3 rolls/shift, one per machine type. */
function rollMachineFind(get: StoreGet, set: StoreSet, type: MachineRollType): void {
  const s = get();
  const ledger = normalizeYardLedger(s.yardLedger);
  if (!machineRollAvailable(ledger, s.dayNumber, type)) return;
  set({ yardLedger: consumeMachineRoll(ledger, s.dayNumber, type) });
  rollLedgerFind(get, set, 'machine');
}

export function isPointInsideScale(x: number, z: number): boolean {
  return (
    Math.abs(x - SCALE_ZONE.center[0]) <= SCALE_ZONE.halfW &&
    Math.abs(z - SCALE_ZONE.center[2]) <= SCALE_ZONE.halfD
  );
}

export function findMatchingBin(x: number, z: number): MetalGradeId | null {
  for (const bin of SORTING_BINS) {
    if (
      Math.abs(x - bin.center[0]) <= 1.05 &&
      Math.abs(z - bin.center[2]) <= 1.05
    ) {
      return bin.grade;
    }
  }
  return null;
}

export function doesItemMatchBin(itemGrade: MetalGradeId, binGrade: MetalGradeId): boolean {
  if (itemGrade === binGrade) return true;
  if (binGrade === 'copper_pipe' && itemGrade === 'bare_bright_copper') return true;
  if (binGrade === 'aluminum_can' && itemGrade === 'aluminum_sheet') return true;
  return false;
}

export function calculateScaleSummary(
  items: ScrapItemState[],
  marketMultipliers: Record<MetalGradeId, number>
): {
  count: number;
  playerCount: number;
  customerCheckCount: number;
  /** All weight on the deck, including a customer's not-yet-bought lot. */
  totalWeightKg: number;
  /** Player-owned weight only: what a sale actually pays XP/kg credit for. */
  playerWeightKg: number;
  estimatedValue: number;
} {
  let count = 0;
  let playerCount = 0;
  let customerCheckCount = 0;
  let totalWeightKg = 0;
  let playerWeightKg = 0;
  let estimatedValue = 0;

  for (const item of items) {
    if (item.zone === 'scale') {
      count += 1;
      const weightKg = Number.isFinite(item.weightKg)
        ? Math.max(0, Math.min(1_000_000, item.weightKg))
        : 0;
      totalWeightKg += weightKg;
      if (item.owner === 'customer_offer') {
        customerCheckCount += 1;
      } else {
        playerCount += 1;
        playerWeightKg += weightKg;
        estimatedValue += computeEffectiveItemResaleValue(
          item.grade,
          weightKg,
          marketMultipliers,
          {
            sortedBonus: item.sortedBonus,
            ownerSorted: item.ownerSorted,
            contaminationRate: item.contaminationRate ?? 0,
            contaminationType: item.contaminationType ?? 'none',
            compressionQualityPct:
              item.baleMeta?.compressionQualityPct ?? item.crushedShellMeta?.compressionQualityPct,
            partConditionPct: item.partMeta?.conditionPct,
            ingotPurityPct: item.ingotMeta?.purityPct,
            wireCondition: item.wireCondition,
          }
        );
      }
    }
  }

  const bounded = (v: number, cap: number) =>
    Number.isFinite(v) ? Math.max(0, Math.min(cap, v)) : 0;
  return {
    count,
    playerCount,
    customerCheckCount,
    totalWeightKg: Math.round(bounded(totalWeightKg, 1e9) * 10) / 10,
    playerWeightKg: Math.round(bounded(playerWeightKg, 1e9) * 10) / 10,
    estimatedValue: Math.round(bounded(estimatedValue, 1e12) * 100) / 100,
  };
}

export interface ScalePayoutEstimateInput {
  items: ScrapItemState[];
  marketMultipliers: Record<MetalGradeId, number>;
  contracts: MillContract[];
  marketingLevel: number;
  totalStars: number;
  prestigeLevel: number;
  xp: number;
  dailyChallenge: DailyChallengeDef | null;
  dailyChallengeMeta: DailyChallengeMeta;
  /** Difficulty tier; omitted = Standard (no payout adjustment). */
  difficulty?: DifficultyId;
  /** False once the bell rang (no midnight grace for the challenge). Omitted = open. */
  shiftOpen?: boolean;
}

/**
 * True printed scale estimate: the same payout stack sellScaleLoad pays
 * (base + contract bonus, career, expansion, legacy, challenge boost,
 * difficulty line on base payout),
 * so the HUD number does not understate the sale. Pure preview.
 */
export function estimateScalePayout(input: ScalePayoutEstimateInput): number {
  const summary = calculateScaleSummary(input.items, input.marketMultipliers);
  if (summary.playerCount === 0) return 0;
  const playerItems = input.items.filter((i) => i.zone === 'scale' && i.owner !== 'customer_offer');
  const yardExpansion = expansionTotals(input.totalStars);
  const contractEval = applySaleToContracts(
    input.contracts, playerItems, input.marketMultipliers, input.marketingLevel, yardExpansion.contractPct
  );
  const basePayout = summary.estimatedValue + contractEval.bonusCash;
  const careerBonus = basePayout * getCareerProgress(input.xp).payoutBonusPct;
  const expansionBonus = basePayout * (yardExpansion.scalePct / 100);
  const legacyBonus = basePayout * legacySalePct(input.prestigeLevel);
  const challengeActive = challengeIsOpen(
    input.dailyChallenge,
    input.dailyChallengeMeta,
    challengeDateKey(input.dailyChallenge, localDateKey(new Date()), input.shiftOpen ?? true)
  );
  const challengeBonus = challengeActive && input.dailyChallenge
    ? playerItems.reduce((acc, it) => {
        const pct = challengeBoostPctFor(input.dailyChallenge, it.grade);
        if (pct <= 0) return acc;
        return acc + computeEffectiveItemResaleValue(it.grade, it.weightKg, input.marketMultipliers, {
          sortedBonus: it.sortedBonus,
          ownerSorted: it.ownerSorted,
          contaminationRate: it.contaminationRate ?? 0,
          contaminationType: it.contaminationType ?? 'none',
          partConditionPct: it.partMeta?.conditionPct,
          compressionQualityPct: it.baleMeta?.compressionQualityPct ?? it.crushedShellMeta?.compressionQualityPct,
          wireCondition: it.wireCondition,
        }) * pct;
      }, 0)
    : 0;
  const difficultyBonus = difficultyPayoutBonus(basePayout, input.difficulty ?? 'standard');
  const total = Math.round(
    (basePayout + careerBonus + expansionBonus + legacyBonus + challengeBonus + difficultyBonus) * 100
  ) / 100;
  return Number.isFinite(total) ? Math.max(0, Math.min(1e12, total)) : 0;
}

export { effectiveContractBonusPct };

function buildPurchaseRecord(
  dayNumber: number,
  customer: CustomerDeliveryState,
  finalPrice: number,
  outcome: 'purchased' | 'rejected'
): PurchaseRecord {
  const totalWeightKg =
    Math.round(customer.items.reduce((acc, i) => acc + i.weightKg, 0) * 10) / 10;
  const avgContam =
    customer.items.length > 0
      ? Math.round(
          (customer.items.reduce((acc, i) => acc + i.contaminationRate, 0) /
            customer.items.length) *
            100
        )
      : 0;
  const primaryGrade = customer.items[0]?.trueGrade ?? 'copper_pipe';
  const projectedProfit =
    outcome === 'purchased'
      ? Math.round((customer.estimatedTrueResale - finalPrice) * 100) / 100
      : 0;

  return {
    id: `pur_${customer.id}`,
    dayNumber,
    customerName: customer.name,
    personality: customer.personality,
    deliveryLabel: customer.deliveryLabel,
    totalWeightKg,
    primaryGrade,
    avgContaminationPct: avgContam,
    askingPrice: customer.askingPrice,
    finalPrice: outcome === 'purchased' ? finalPrice : 0,
    estimatedResaleValue: customer.estimatedTrueResale,
    projectedProfit,
    outcome,
  };
}

/** The seller's side of a finished deal, for the customer memory. */
function customerDealInput(customer: CustomerDeliveryState): CustomerDealInput {
  return {
    name: customer.name,
    personality: customer.personality,
    weightKg: customer.items.reduce((acc, item) => acc + item.weightKg, 0),
    fairValue: customer.estimatedTrueResale,
  };
}

/** Shift-guide checklist from live state or a save's data (same fields). */
export function guideStepsFromState(s: {
  totalSalesCount: number;
  items: ScrapItemState[];
  purchaseHistory: unknown[];
  wireStripper: { totalProcessedKg: number };
  hydraulicBaler: { totalBalesProduced: number };
  vehicleHistory: unknown[];
  foundry: { totalBatchesCompleted: number };
  guideFlags?: readonly string[];
  forklift?: { position: [number, number, number] };
}) {
  return computeShiftChecklist({
    guideFlags: s.guideFlags ?? [],
    forkliftPosition: s.forklift?.position,
    totalSalesCount: s.totalSalesCount,
    items: s.items,
    purchaseHistoryCount: s.purchaseHistory?.length ?? 0,
    wireStripperStrippedKg: s.wireStripper?.totalProcessedKg ?? 0,
    hydraulicBalerTotalBales: s.hydraulicBaler?.totalBalesProduced ?? 0,
    vehicleHistoryCount: s.vehicleHistory?.length ?? 0,
    foundryIngotsProduced: s.foundry?.totalBatchesCompleted ?? 0,
  });
}

/**
 * Guide flags + claimed rewards for a loaded save. A save written before guide
 * flags existed gets the flags its progress proves, and every step that is
 * already done is marked claimed, so loading never pays a retroactive lump sum.
 */
export function guideProgressFromSave(d: Parameters<typeof guideStepsFromState>[0] & {
  guideFlags?: unknown;
  guideRewardsClaimed?: string[];
  dayNumber?: number;
  upgrades?: Record<string, number>;
  forklift?: { position: [number, number, number]; operatingHours?: number };
}): { guideFlags: GuideFlag[]; guideRewardsClaimed: string[] } {
  const hadFlags = Array.isArray(d.guideFlags);
  const guideFlags = backfillGuideFlags(d.guideFlags, {
    totalSalesCount: d.totalSalesCount ?? 0,
    purchaseHistoryCount: d.purchaseHistory?.length ?? 0,
    dayNumber: d.dayNumber ?? 1,
    upgradeLevels: Object.values(d.upgrades ?? {}).reduce((a, b) => a + (Number(b) || 0), 0),
    forkliftHours: d.forklift?.operatingHours ?? 0,
  });
  const steps = guideStepsFromState({ ...d, guideFlags });
  let claimed = backfillGuideRewardsClaimed(d.guideRewardsClaimed, steps);
  if (!hadFlags) {
    claimed = Array.from(new Set([...claimed, ...steps.filter((st) => st.done).map((st) => st.id)]));
  }
  return { guideFlags, guideRewardsClaimed: claimed };
}

/** True while a sheet, menu or modal owns the screen (no walking, no clock, no hotkeys). */
export function isGameplayBlocked(s: {
  pauseMenuOpen: boolean;
  customizerOpen: boolean;
  helpOpen: boolean;
  ledgerModalOpen: boolean;
  endOfDayModalOpen: boolean;
  negotiationModalOpen: boolean;
  stripperModalOpen: boolean;
  balerModalOpen: boolean;
  vehicleModalOpen: boolean;
  vehicleCrusherModalOpen: boolean;
  foundryModalOpen: boolean;
  careerModalOpen: boolean;
  yardOfficeOpen?: boolean;
  objectivesOpen?: boolean;
  titleScreenOpen?: boolean;
  settingsOpen?: boolean;
  achievementsOpen?: boolean;
  passStoreOpen?: boolean;
  exitConfirmOpen?: boolean;
  offlinePending?: boolean;
  offline?: { pending: unknown } | null;
}): boolean {
  return (
    Boolean(s.offlinePending) ||
    Boolean(s.offline?.pending) ||
    Boolean(s.titleScreenOpen) ||
    Boolean(s.settingsOpen) ||
    Boolean(s.achievementsOpen) ||
    Boolean(s.passStoreOpen) ||
    Boolean(s.exitConfirmOpen) ||
    s.pauseMenuOpen ||
    s.customizerOpen ||
    s.helpOpen ||
    s.ledgerModalOpen ||
    s.endOfDayModalOpen ||
    s.negotiationModalOpen ||
    s.stripperModalOpen ||
    s.balerModalOpen ||
    s.vehicleModalOpen ||
    s.vehicleCrusherModalOpen ||
    s.foundryModalOpen ||
    s.careerModalOpen ||
    Boolean(s.yardOfficeOpen) ||
    Boolean(s.objectivesOpen)
  );
}

export const useGameStore = create<GameState>((set, get) => ({
  initialized: false,
  cash: 1200,
  reputation: 10,
  xp: 0,
  dayNumber: 1,
  totalKgSold: 0,
  totalSalesCount: 0,
  playerPosition: [...PLAYER_SPAWN],
  playerYaw: 0,
  playerPitch: -0.08,
  cameraMode: 'fps',
  equippedTool: 'hands',
  heldItemId: null,
  hoveredTarget: null,
  marketMultipliers: { ...DEFAULT_MULTIPLIERS },
  items: createStarterItems(),
  activeCustomer: null,
  purchaseHistory: [],
  customerMemory: {},
  wireStripper: createInitialWireStripperState(),
  hydraulicBaler: createInitialHydraulicBalerState(),
  activeVehicle: null,
  dismantlingJob: null,
  stagedShells: [],
  vehicleHistory: [],
  settings: settingsForLoad(undefined),
  lastSaleReceipt: null,
  lastInspection: null,
  magnetPulseAt: 0,
  toastMessage: null,
  toastKind: 'info',
  toastQueue: [],
  shiftStartXp: 0,
  yardRank: createInitialYardRank(),
  dailyStreak: createInitialDailyStreak(),
  dailyBonusClaim: null,
  pauseMenuOpen: false,
  customizerOpen: false,
  playerAppearance: { ...DEFAULT_PLAYER_APPEARANCE },
  ledgerModalOpen: false,
  negotiationModalOpen: false,
  stripperModalOpen: false,
  balerModalOpen: false,
  vehicleModalOpen: false,
  careerModalOpen: false,
  vehicleCrusher: createInitialVehicleCrusherState(),
  vehicleCrusherModalOpen: false,
  forklift: createInitialForkliftState(),
  foundry: createInitialFoundryState(),
  foundryModalOpen: false,
  upgrades: createInitialUpgrades(),
  contracts: generateContractsForDay(1, 10, [], 0),
  shiftTimeRemainingSec: SHIFT_DURATION_SECONDS,
  dailyStats: createEmptyDailyStats(),
  marketForecast: generateMarketForecast(DEFAULT_MULTIPLIERS, 1),
  shiftGuideDismissed: false,
  guideRewardsClaimed: [],
  guideFlags: [],
  helpOpen: false,
  playerTeleportSeq: 0,
  endOfDayModalOpen: false,
  endOfDaySummary: null,
  shiftEndedDay: null,
  titleScreenOpen: true,
  settingsOpen: false,
  achievementsOpen: false,
  passStoreOpen: false,
  passStoreSource: null,
  careerPassCardSeen: (() => {
    try {
      return localStorage.getItem('scrapyard_career_pass_seen') === '1';
    } catch {
      return false;
    }
  })(),
  exitConfirmOpen: false,
  saveSlot: 1,
  lifetimeStats: createInitialLifetimeStats(),
  progression: { dailyJobs: { day: 0, jobs: [] }, achievements: [] },
  claimedObjectives: [],
  objectivesOpen: false,
  handlerCycleAt: 0,
  handlerMode: 'grapple',
  handlerBusy: false,
  autoSortAt: 0,
  crew: createInitialCrew(),
  loan: null,
  bulkLot: bulkLotForDay(1, 10),
  yardLedger: createInitialYardLedger(),
  yardJobs: createInitialYardJobs(),
  crateReveal: null,
  weather: weatherForDay(1),
  specialization: null,
  difficulty: 'standard',  yardName: '',
  yardOfficeOpen: false,
  prestige: createInitialPrestige(),
  offline: createInitialOfflineEarnings(),
  dailyChallenge: ensureDailyChallenge(null, localDateKey(new Date()), 1),
  dailyChallengeMeta: createInitialChallengeMeta(),

  setTitleScreenOpen: (open) => set({ titleScreenOpen: open }),
  setSettingsOpen: (open) => set(open ? { settingsOpen: true } : { settingsOpen: false }),
  setAchievementsOpen: (open) => set({ achievementsOpen: open }),
  setObjectivesOpen: (open) => set({ objectivesOpen: open }),
  setPassStoreOpen: (open, source) =>
    set(
      open && getHostStore() !== 'amazon'
        ? { passStoreOpen: true, passStoreSource: source ?? null }
        : { passStoreOpen: false }
    ),
  markCareerPassCardSeen: () => {
    try {
      localStorage.setItem('scrapyard_career_pass_seen', '1');
    } catch {
      // ignore
    }
    set({ careerPassCardSeen: true });
  },
  setExitConfirmOpen: (open) => set({ exitConfirmOpen: open }),

  returnToTitle: async () => {
    const s = get();
    if (s.forklift.isMounted) s.dismountForklift();
    if (s.initialized) await get().persistNow();
    set({
      initialized: false,
      titleScreenOpen: true,
      pauseMenuOpen: false,
      exitConfirmOpen: false,
      settingsOpen: false,
      achievementsOpen: false,
      objectivesOpen: false,
      passStoreOpen: false,
      customizerOpen: false,
      helpOpen: false,
    });
  },

  startFromTitle: async (slot, fresh, difficulty) => {
    if (!canUseSaveSlot(slot, hasYardOwnerPass())) {
      if (getHostStore() !== 'amazon') get().setPassStoreOpen(true, 'slot');
      return false;
    }
    setActiveSaveSlot(slot);
    set({ saveSlot: slot });
    if (fresh) {
      const resetOk = await get().resetNewGame({ difficulty: normalizeDifficulty(difficulty) });
      if (!resetOk) return false;
      set({ initialized: true, titleScreenOpen: false });
    } else {
      await get().hydrateFromSave(slot);
      set({ titleScreenOpen: false });
    }
    // Daily bonus: once per calendar day per yard, a beat after the yard opens.
    setTimeout(() => {
      const st = get();
      if (st.initialized && !st.titleScreenOpen) st.claimDailyBonus();
    }, 2500);
    return true;
  },

  syncProgression: () => {
    let s = get();
    if (!s.initialized || s.titleScreenOpen) return;
    // A set completed in a save that never claimed it pays here, once.
    if (claimableLedgerRewards(normalizeYardLedger(s.yardLedger)).length > 0) {
      commitLedger(get, set, normalizeYardLedger(s.yardLedger));
      s = get();
    }
    // A session that runs past midnight rolls the new day's challenge (an
    // open shift keeps the one it opened with until its bell).
    if (
      s.dailyChallenge?.date !==
      challengeDateKey(s.dailyChallenge, localDateKey(new Date()), s.shiftEndedDay === null)
    ) get().refreshDailyChallenge();
    const metrics: ProgressMetrics = computeMetrics(
      s as unknown as Parameters<typeof computeMetrics>[0]
    );

    // Objective spine: pay any met objective exactly once. Runs first so an
    // objective that pushes cash/xp over an achievement line is counted in the
    // same pass (we recompute metrics after the payout below).
    const obj = syncObjectives(metrics, s.claimedObjectives);
    const objCash = applyPayout(obj.cashReward, s.difficulty);
    const objXp = awardXp(obj.xpReward, s.difficulty);
    const cashAfterObj = Math.round((s.cash + objCash) * 100) / 100;
    const xpAfterObj = s.xp + objXp;
    const metricsAfterObj: ProgressMetrics = obj.changed
      ? computeMetrics({
          ...(s as unknown as Parameters<typeof computeMetrics>[0]),
          cash: cashAfterObj,
          xp: xpAfterObj,
        })
      : metrics;

    const r = computeProgressionSync(s.progression, metricsAfterObj);
    if (!r.changed && !obj.changed) return;
    const nextXp = xpAfterObj + awardXp(r.xpReward, s.difficulty);
    set({
      progression: r.progression,
      claimedObjectives: obj.claimed,
      cash: Math.round((cashAfterObj + applyPayout(r.cashReward, s.difficulty)) * 100) / 100,
      xp: nextXp,
      lifetimeStats: r.jobsCompleted
        ? bumpLifetime(s.lifetimeStats, { dailyJobsDone: r.jobsCompleted })
        : s.lifetimeStats,
    });
    // Jobs, achievements and promotions are announced (card + sound + haptic)
    // by the juice layer (ui/JuiceLayer.tsx), which diffs the store. Campaign
    // objectives get a toast here, after any action toast has had time to read.
    if (obj.newlyClaimed.length)
      setTimeout(
        () =>
          obj.newlyClaimed.forEach((o) =>
            get().showToast(`OBJECTIVE COMPLETE: ${o.title} · +$${applyPayout(o.rewardCash, s.difficulty)} +${awardXp(o.rewardXp, s.difficulty)} XP`, 'reward')
          ),
        1200
      );
    scheduleAutosave(get);
  },

  setHandlerMode: (mode) => set({ handlerMode: mode }),

  operateMaterialHandler: () => {
    const s = get();
    if (!hasYardOwnerPass()) {
      if (getHostStore() !== 'amazon') s.setPassStoreOpen(true, 'handler');
      return 0;
    }
    if (s.handlerBusy) return 0;
    const inReach = (it: ScrapItemState) =>
      Math.hypot(it.position[0] - MATERIAL_HANDLER_POS[0], it.position[2] - MATERIAL_HANDLER_POS[2]) <=
      MATERIAL_HANDLER_REACH;
    const loose = (it: ScrapItemState) =>
      (it.zone === 'yard' || it.zone === 'bin') &&
      it.owner !== 'customer_offer' &&
      it.id !== s.heldItemId;

    if (s.handlerMode === 'grapple') {
      const hb = s.hydraulicBaler;
      if (hb.faultState === 'estop' || hb.uncollectedBale || hb.doorState !== 'open' || hb.doorLocked || hb.ramPosition > 0.05) {
        s.showToast('Crane: open & unlock the baler door (ram retracted, bale collected) first');
        return 0;
      }
      // Aluminum anywhere in the yard or in the sorting bins: the grapple reaches the whole apron.
      const candidates = s.items
        .filter((it) => loose(it) && isValidBalerInput(it.grade, it.contaminationType).valid)
        .sort((a, b) => b.weightKg - a.weightKg);
      let loaded = 0;
      set({ handlerBusy: true, handlerCycleAt: Date.now() });
      audioEngine.playCraneCycle();
      haptic(30);
      for (const it of candidates) {
        const cur = getBalerLoadSummary(get().hydraulicBaler.loadedItems);
        if (cur.itemCount >= BALER_CONFIG.maxItemCount) break;
        if (cur.totalWeightKg + it.weightKg > BALER_CONFIG.maxCapacityKg) continue;
        const before = get().hydraulicBaler.loadedItems.length;
        get().loadScrapIntoBaler(it.id);
        if (get().hydraulicBaler.loadedItems.length > before) loaded += 1;
      }
      setTimeout(() => set({ handlerBusy: false }), 2600);
      if (loaded === 0) {
        get().showToast('Crane: no loose aluminum cans or sheet to grapple');
        return 0;
      }
      set({ lifetimeStats: bumpLifetime(get().lifetimeStats, { handlerCycles: 1 }) });
      get().showToast(`Crane grappled ${loaded} piece(s) of aluminum into the baler`);
      scheduleAutosave(get);
      return loaded;
    }

    // Magnet: lift loose steel within reach onto the scale deck, ready to sell.
    const steel = s.items.filter((it) => loose(it) && isItemMagnetic(it.grade) && inReach(it));
    if (steel.length === 0) {
      s.showToast('Crane magnet: no loose steel within reach of the crane');
      return 0;
    }
    audioEngine.playMagnetSnap();
    audioEngine.playCraneCycle();
    haptic(30);
    const picked = steel.slice(0, 6);
    const ids = new Set(picked.map((p) => p.id));
    let k = 0;
    set({
      handlerBusy: true,
      handlerCycleAt: Date.now(),
      items: s.items.map((it) => {
        if (!ids.has(it.id)) return it;
        const ox = ((k % 3) - 1) * 0.55;
        const oz = (Math.floor(k / 3) - 0.5) * 0.6;
        k += 1;
        return {
          ...it,
          zone: 'scale' as const,
          position: [SCALE_ZONE.center[0] + ox, 0.3, SCALE_ZONE.center[2] + oz] as [number, number, number],
        };
      }),
      lifetimeStats: bumpLifetime(s.lifetimeStats, { handlerCycles: 1 }),
    });
    setTimeout(() => set({ handlerBusy: false }), 2600);
    s.showToast(`Crane magnet set ${picked.length} piece(s) of steel on the scale deck`);
    scheduleAutosave(get);
    return picked.length;
  },

  tickAutoSort: (dt) => {
    const s = get();
    if (!s.initialized || isGameplayBlocked(s)) return;
    const passActive = autoSortActive(s.settings, hasYardOwnerPass());
    const crew = normalizeCrew(s.crew);
    const conveyorHands = handsOnAssignment(crew, 'conveyor');
    const scaleHands = handsOnAssignment(crew, 'scale');
    if (!passActive && conveyorHands === 0 && scaleHands === 0) return;
    const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(5, dt)) : 0;
    let items = s.items;
    let changed = false;

    // Conveyor: the Owner Pass belt sorts 1 piece / 4s; each hand on the
    // conveyor adds 1 piece / 6.4s. Rates stack; expansion speeds the belt.
    const sortRate =
      (passActive ? 1 / AUTO_SORT_INTERVAL_SEC : 0) +
      conveyorHands / (AUTO_SORT_INTERVAL_SEC * CREW_SORT_INTERVAL_MULT);
    if (sortRate > 0) {
      const expansion = expansionTotals(s.yardRank.totalStars);
      const interval = 1 / (sortRate * (1 + expansion.autoSortPct / 100));
      autoSortAccum += safeDt;
      let picks = 0;
      while (autoSortAccum >= interval && picks < 4) {
        const item = items.find(
          (it) =>
            it.zone === 'yard' &&
            it.owner !== 'customer_offer' &&
            it.id !== s.heldItemId &&
            !it.sortedBonus &&
            MATERIAL_REGISTRY[it.grade].canEarnSortBonus &&
            (it.contaminationRate ?? 0) < 0.05 &&
            SORTING_BINS.some((b) => doesItemMatchBin(it.grade, b.grade))
        );
        if (!item) {
          autoSortAccum = Math.min(autoSortAccum, interval);
          break;
        }
        const bin = SORTING_BINS.find((b) => doesItemMatchBin(item.grade, b.grade))!;
        const jitter = (Math.random() - 0.5) * 0.8;
        items = items.map((it) =>
          it.id === item.id
            ? {
                ...it,
                zone: 'bin' as const,
                sortedBonus: true,
                ownerSorted: false,
                position: [bin.center[0] + jitter * 0.5, 0.32, bin.center[2] + jitter] as [number, number, number],
              }
            : it
        );
        autoSortAccum -= interval;
        picks += 1;
        changed = true;
      }
    }

    // Scale Runner: carries sorted bin pieces to the scale deck, one every
    // 12s per runner, stopping at the printed deck cap. You make the sale.
    if (scaleHands > 0) {
      const interval = SCALE_RUNNER_INTERVAL_SEC / scaleHands;
      scaleRunnerAccum += safeDt;
      let carries = 0;
      while (scaleRunnerAccum >= interval && carries < 4) {
        const onScale = items.filter((it) => it.zone === 'scale');
        if (onScale.length >= SCALE_RUNNER_MAX_ON_SCALE) {
          scaleRunnerAccum = Math.min(scaleRunnerAccum, interval);
          break;
        }
        const item = items.find(
          (it) =>
            it.zone === 'bin' &&
            it.owner !== 'customer_offer' &&
            it.id !== s.heldItemId &&
            it.sortedBonus
        );
        if (!item) {
          scaleRunnerAccum = Math.min(scaleRunnerAccum, interval);
          break;
        }
        const slot = nextScaleSlot(
          onScale.map((it) => [it.position[0], it.position[2]] as [number, number])
        );
        items = items.map((it) =>
          it.id === item.id
            ? { ...it, zone: 'scale' as const, position: [slot[0], slot[1], slot[2]] as [number, number, number] }
            : it
        );
        scaleRunnerAccum -= interval;
        carries += 1;
        changed = true;
      }
    }

    if (!changed) return;
    set({ autoSortAt: Date.now(), items });
    scheduleAutosave(get);
  },

  markGuideFlag: (flag) => {
    const s = get();
    if (s.guideFlags.includes(flag)) return;
    set({ guideFlags: [...s.guideFlags, flag] });
    scheduleAutosave(get);
  },

  setHelpOpen: (open) =>
    set(open ? { helpOpen: true, pauseMenuOpen: false } : { helpOpen: false }),

  teleportPlayer: (pos, yaw, pitch) => {
    const s = get();
    set({
      playerPosition: [pos[0], 0, pos[2]],
      playerYaw: yaw ?? s.playerYaw,
      playerPitch: pitch ?? s.playerPitch,
      playerTeleportSeq: s.playerTeleportSeq + 1,
    });
  },

  returnToOffice: () => {
    const s = get();
    if (s.forklift.isMounted) s.dismountForklift();
    get().teleportPlayer([...PLAYER_SPAWN], 0, -0.08);
    set({ pauseMenuOpen: false });
    get().showToast('Back at the yard office');
  },

  setEndOfDayModalOpen: (open) => set({ endOfDayModalOpen: open }),

  dismissShiftGuide: () => {
    set((s) => ({ shiftGuideDismissed: !s.shiftGuideDismissed }));
    scheduleAutosave(get);
  },

  claimGuideRewards: () => {
    const s = get();
    if (!s.initialized) return;
    const rawPayout = computeGuideRewardPayout(guideStepsFromState(s), s.guideRewardsClaimed);
    if (rawPayout.newlyClaimed.length === 0) return;
    const payout = {
      ...rawPayout,
      cash: applyPayout(rawPayout.cash, s.difficulty),
      xp: awardXp(rawPayout.xp, s.difficulty),
    };
    set({
      cash: Math.round((s.cash + payout.cash) * 100) / 100,
      xp: s.xp + payout.xp,
      guideRewardsClaimed: [...s.guideRewardsClaimed, ...payout.newlyClaimed],
    });
    scheduleAutosave(get);
    // Let the action's own toast (sale receipt, deal, etc.) read first
    setTimeout(() => {
      get().showToast(
        payout.cash > 0
          ? `Guide milestone! +$${payout.cash} · +${payout.xp} XP`
          : `Guide milestone! +${payout.xp} XP`
      );
    }, 1800);
  },

  resetForkliftPosition: () => {
    const state = get();
    set({
      forklift: {
        ...state.forklift,
        isMounted: false,
        position: [...FORKLIFT_PARK_POS],
        rotationY: 0,
        speed: 0,
        steerAngle: 0,
        parkingBrake: true,
        reverseBeepActive: false,
      },
      pauseMenuOpen: false,
    });
    state.showToast('Forklift towed back to central yard bay');
    scheduleAutosave(get);
  },

  tickShiftClock: (dt) => {
    const s = get();
    if (isGameplayBlocked(s)) {
      return;
    }
    if (s.shiftEndedDay === s.dayNumber) return;
    // Closing bell at 0, then a 60s grace to finish the current job;
    // after that the shift ends itself so contracts/jobs/prices roll.
    const nextSec = Math.max(-SHIFT_GRACE_SECONDS, s.shiftTimeRemainingSec - dt);
    if (nextSec <= 0 && s.shiftTimeRemainingSec > 0) {
      audioEngine.playShiftBell();
      s.showToast('Shift closing bell! Finish up — shift ends in 60s.');
    }
    set({ shiftTimeRemainingSec: nextSec });
    if (nextSec <= -SHIFT_GRACE_SECONDS) get().endCurrentShift();
  },

  endCurrentShift: () => {
    const s = get();
    if (s.shiftEndedDay === s.dayNumber && s.endOfDaySummary) {
      // Bell already paid this shift (report was closed, or save reloaded):
      // reopen the same report instead of grading/paying it a second time.
      set({ endOfDayModalOpen: true, pauseMenuOpen: false, ledgerModalOpen: false });
      return;
    }
    const activeMachinesCount =
      (s.wireStripper.totalProcessedKg > 0 ? 1 : 0) +
      (s.hydraulicBaler.totalBalesProduced > 0 ? 1 : 0) +
      (s.vehicleCrusher.totalShellsCrushed > 0 ? 1 : 0) +
      (s.foundry.totalBatchesCompleted > 0 ? 1 : 0);
    const rawUpkeep = applyCost(20 + activeMachinesCount * 8, s.difficulty);
    const upkeepCharged = Math.min(s.cash, rawUpkeep);
    // Crew wage and loan payment settle after upkeep; neither can push cash below zero.
    // Upkeep and wage are difficulty costs; the loan payment is not (debt is debt).
    const afterUpkeep = Math.max(0, s.cash - upkeepCharged);
    const crewWageCharged = Math.min(applyCost(crewShiftWage(s.crew), s.difficulty), afterUpkeep);
    const afterWage = Math.round((afterUpkeep - crewWageCharged) * 100) / 100;
    const loanCharged = Math.min(loanPaymentDue(s.loan), afterWage);
    const nextLoan =
      loanCharged <= 0
        ? s.loan
        : loanCharged >= (s.loan?.owed ?? 0)
          ? null
          : { ...s.loan!, owed: Math.round((s.loan!.owed - loanCharged) * 100) / 100 };
    // Today's challenge pays at the bell like the quota, once per calendar day.
    const challengeStats: ChallengeStats = {
      grossSales: s.dailyStats.grossSales,
      kgSold: s.dailyStats.kgSold,
      itemsSold: s.dailyStats.itemsSoldCount,
    };
    const challengeClaim = claimDailyChallenge(
      s.dailyChallenge,
      s.dailyChallengeMeta,
      challengeStats,
      challengeDateKey(s.dailyChallenge, localDateKey(new Date()), s.shiftEndedDay === null)
    );
    const challengeCash = applyPayout(challengeClaim?.cash ?? 0, s.difficulty);
    const challengeXp = awardXp(challengeClaim?.xp ?? 0, s.difficulty);
    const forecast =
      s.marketForecast.length > 0
        ? s.marketForecast
        : generateMarketForecast(s.marketMultipliers, s.dayNumber);

    // Shift quota stars -> bell bonus, and the Yard Rank ladder (rewards paid once).
    const stars = shiftStars(
      s.dailyStats.grossSales,
      s.dayNumber,
      s.yardRank.recentGross ?? []
    );
    const rawStarBonus = shiftStarBonus(stars, s.dayNumber);
    const starBonus = {
      cash: applyPayout(rawStarBonus.cash, s.difficulty),
      xp: awardXp(rawStarBonus.xp, s.difficulty),
    };
    const netProfit =
      Math.round(
        (s.dailyStats.grossSales +
          starBonus.cash +
          challengeCash -
          s.dailyStats.scrapPurchases -
          s.dailyStats.vehiclePurchases -
          s.dailyStats.operatingExpenses -
          (s.dailyStats.capitalInvestments ?? 0) -
          upkeepCharged -
          crewWageCharged -
          loanCharged) *
          100
      ) / 100;
    const rankStep = applyShiftStars(s.yardRank, stars, netProfit, s.dailyStats.grossSales);
    const rankCash = rankStep.newRanks.reduce((a, r) => a + applyPayout(r.rewardCash, s.difficulty), 0);
    const rankRep = rankStep.newRanks.reduce((a, r) => a + r.rewardRep, 0);
    const rankNow = yardRankFor(rankStep.state.totalStars);

    audioEngine.playShiftBell();
    // Closing the Gate stamp ding — only on the fresh settle-up, never on
    // reopening the card; the audio engine honours mute/volume settings.
    audioEngine.playDayCardStamp();
    set({
      cash: Math.max(
        0,
        Math.round(
          (s.cash - upkeepCharged - crewWageCharged - loanCharged + starBonus.cash + rankCash + challengeCash) *
            100
        ) / 100
      ),
      xp: s.xp + starBonus.xp + challengeXp,
      reputation: s.reputation + rankRep,
      yardRank: rankStep.state,
      loan: nextLoan,
      dailyChallengeMeta: challengeClaim?.meta ?? s.dailyChallengeMeta,
      endOfDaySummary: {
        dayCompleted: s.dayNumber,
        grossSales: s.dailyStats.grossSales,
        scrapPurchases: s.dailyStats.scrapPurchases,
        vehiclePurchases: s.dailyStats.vehiclePurchases,
        operatingExpenses: s.dailyStats.operatingExpenses,
        capitalInvestments: s.dailyStats.capitalInvestments ?? 0,
        upkeepCharged,
        crewWage: crewWageCharged,
        loanPayment: loanCharged,
        netProfit,
        kgSold: s.dailyStats.kgSold,
        contractsCompleted: s.dailyStats.contractsCompleted,
        salesCount: s.dailyStats.itemsSoldCount,
        xpEarnedShift: Math.max(0, s.xp - (s.shiftStartXp ?? 0)),
        dailyJobsCompleted: s.progression.dailyJobs.jobs.filter((j) => j.completed).length,
        dailyJobsTotal: s.progression.dailyJobs.jobs.length,
        stars,
        quotaTargets: shiftQuotaTargets(s.dayNumber, s.yardRank.recentGross ?? []),
        shiftBonusCash: starBonus.cash,
        yardRankTitle: rankNow.rank.title,
        totalStars: rankStep.state.totalStars,
        nextRankTitle: rankNow.next ? rankNow.next.title : null,
        nextRankStars: rankNow.next ? rankNow.next.stars : null,
        newYardRanks: rankStep.newRanks.map((r) => ({ title: r.title, rewardCash: applyPayout(r.rewardCash, s.difficulty) })),
        profitableStreak: rankStep.state.profitableStreak,
        bestShiftProfit: rankStep.state.bestShiftProfit,
        isNewBestProfit: rankStep.isNewBestProfit,
        challengeTitle: challengeClaim ? (s.dailyChallenge?.title ?? null) : null,
        challengeCash,
        challengeStreak: challengeClaim?.streak ?? 0,
        yardName: s.yardName || undefined,
        bottleneck: computeShiftBottleneck({
          kgSold: s.dailyStats.kgSold,
          itemsSoldCount: s.dailyStats.itemsSoldCount,
          scrapPurchases: s.dailyStats.scrapPurchases,
          vehiclePurchases: s.dailyStats.vehiclePurchases,
          items: s.items,
          shiftMinutes: SHIFT_DURATION_SECONDS / 60,
        }),
        dayCard: computeDayCard({
          grossSales: s.dailyStats.grossSales,
          shiftBonusCash: starBonus.cash,
          challengeCash,
          scrapPurchases: s.dailyStats.scrapPurchases,
          vehiclePurchases: s.dailyStats.vehiclePurchases,
          operatingExpenses: s.dailyStats.operatingExpenses,
          capitalInvestments: s.dailyStats.capitalInvestments ?? 0,
          upkeepCharged,
          crewWage: crewWageCharged,
          loanPayment: loanCharged,
          bestSalePayout: s.dailyStats.bestSalePayout,
          bestSaleKg: s.dailyStats.bestSaleKg,
          bestSaleCount: s.dailyStats.bestSaleCount,
          stripperCycles: s.dailyStats.stripperCycles,
          stripperKg: s.dailyStats.stripperKg,
          balerCycles: s.dailyStats.balerCycles,
          balerKg: s.dailyStats.balerKg,
          crusherCycles: s.dailyStats.crusherCycles,
          crusherKg: s.dailyStats.crusherKg,
          foundryCycles: s.dailyStats.foundryCycles,
          foundryKg: s.dailyStats.foundryKg,
          partialTracking: (s.dailyStats.dayCardPartial ?? 0) > 0,
        }),
        forecast,
        ledgerKeeper: isLedgerComplete(normalizeYardLedger(s.yardLedger)) || undefined,
      },
      // Yard Keeper hands: +4 condition per keeper to every machine at the bell.
      ...(handsOnAssignment(normalizeCrew(s.crew), 'upkeep') > 0
        ? (() => {
            const bump = KEEPER_CONDITION_PER_SHIFT * handsOnAssignment(normalizeCrew(s.crew), 'upkeep');
            const fix = (pct: number) => Math.min(100, Math.round((pct + bump) * 10) / 10);
            return {
              wireStripper: { ...s.wireStripper, conditionPct: fix(s.wireStripper.conditionPct) },
              hydraulicBaler: { ...s.hydraulicBaler, conditionPct: fix(s.hydraulicBaler.conditionPct) },
              vehicleCrusher: { ...s.vehicleCrusher, conditionPct: fix(s.vehicleCrusher.conditionPct) },
              foundry: { ...s.foundry, conditionPct: fix(s.foundry.conditionPct) },
            };
          })()
        : {}),
      endOfDayModalOpen: true,
      shiftEndedDay: s.dayNumber,
      pauseMenuOpen: false,
      ledgerModalOpen: false,
      // An unpurchased estate crate expires at the bell (no stockpiling).
      yardLedger: { ...s.yardLedger, crateOffer: null, crateDay: s.dayNumber },
      crateReveal: null,
    });
    get().markGuideFlag('shift_ended');
    for (const r of rankStep.newRanks)
      get().showToast(`YARD RANK UP: ${r.title} · +$${applyPayout(r.rewardCash, s.difficulty)} +${r.rewardRep} rep`, 'reward');
    if (challengeClaim && s.dailyChallenge)
      get().showToast(
        `DAILY CHALLENGE: ${s.dailyChallenge.title} · +$${challengeCash} · ${challengeClaim.streak}-day streak`,
        'reward'
      );
    // A 3-star shift turns up one guaranteed keepsake roll at the bell.
    if (stars >= 3) {
      rollLedgerFind(get, set, 'threeStar');
      const after = get();
      if (isLedgerComplete(after.yardLedger) && after.endOfDaySummary && !after.endOfDaySummary.ledgerKeeper) {
        set({ endOfDaySummary: { ...after.endOfDaySummary, ledgerKeeper: true } });
      }
    }
    scheduleAutosave(get);
  },

  refreshOfflineEarnings: (nowMs) => {
    const s = get();
    if (!s.initialized) return false;
    const result = computeOfflineEarnings(s.offline, nowMs ?? Date.now(), {
      careerLevel: getCareerProgress(s.xp).level,
      upgradeLevelsTotal: UPGRADE_SPECS.reduce(
        (sum, spec) => sum + Math.max(0, Math.min(spec.maxLevel, s.upgrades[spec.id] ?? 0)),
        0
      ),
      crewHired: s.crew.hired,
      prestigeLevel: s.prestige.level,
      difficulty: s.difficulty,
    });
    if (!result.changed) return false;
    // The claim sheet is the first thing a returning player sees: it
    // replaces the pause menu the host-pause handler opened.
    set({
      offline: result.state,
      ...(result.state.pending ? { pauseMenuOpen: false } : {}),
    });
    return true;
  },

  claimOfflineEarnings: (nowMs) => {
    const s = get();
    if (!s.initialized || !s.offline.pending) return false;
    const { state, cash } = applyOfflineClaim(s.offline, nowMs ?? Date.now());
    if (cash <= 0) return false;
    set({
      offline: state,
      cash: Math.min(1e12, Math.round((s.cash + cash) * 100) / 100),
    });
    // Persist at once, not on the autosave debounce: a kill right after
    // collecting must not resurrect the pending claim for a second payout.
    void get().persistNow();
    return true;
  },

  claimDailyBonus: (now) => {
    const s = get();
    get().refreshDailyChallenge(now);
    const claimed = claimDailyBonusPure(s.dailyStreak, now ?? new Date());
    if (!claimed) return false;
    const r = {
      ...claimed,
      cash: applyPayout(claimed.cash, s.difficulty),
      xp: awardXp(claimed.xp, s.difficulty),
    };
    set({
      dailyStreak: r.state,
      cash: Math.round((s.cash + r.cash) * 100) / 100,
      xp: s.xp + r.xp,
      dailyBonusClaim: { seq: (s.dailyBonusClaim?.seq ?? 0) + 1, streak: r.streak, cash: r.cash, xp: r.xp },
    });
    get().showToast(
      r.streak > 1
        ? `DAILY BONUS · ${r.streak}-day streak · +$${r.cash} +${r.xp} XP`
        : `DAILY BONUS · +$${r.cash} +${r.xp} XP · come back tomorrow to start a streak`,
      'reward'
    );
    scheduleAutosave(get);
    return true;
  },

  startNextShift: () => {
    const s = get();
    if (!s.endOfDaySummary || s.shiftEndedDay !== s.dayNumber) return;
    const forecast =
      s.endOfDaySummary?.forecast ??
      s.marketForecast ??
      generateMarketForecast(s.marketMultipliers, s.dayNumber);
    const nextDay = s.dayNumber + 1;
    // Un-apply yesterday's weather nudge first so it does not compound
    // day after day on top of the forecast.
    const oldFerrousPct = weatherDef(s.weather).ferrousPct;
    const unweathered = oldFerrousPct
      ? { ...s.marketMultipliers, ferrous_steel: Math.round(Math.max(0.75, Math.min(1.48, (s.marketMultipliers.ferrous_steel ?? 1) / (1 + oldFerrousPct / 100))) * 100) / 100 }
      : s.marketMultipliers;
    const nextMultipliers = applyForecastToMultipliers(unweathered, forecast, nextDay);
    // Weather is rolled for the new day and nudges the ferrous bid before the
    // forecast (and the ledger) read the multipliers.
    const nextWeather = weatherForDay(nextDay);
    const weatherMultipliers = applyWeatherToMarket(nextMultipliers, nextWeather);
    const agedContracts = s.contracts
      .filter((c) => !c.completed)
      .map((c) => ({ ...c, daysLeft: c.daysLeft - 1 }));
    const expiredContracts = agedContracts.filter((c) => c.daysLeft <= 0);
    const decrementedContracts = agedContracts.filter((c) => c.daysLeft > 0);
    // Expired contracts pay partial credit for what was delivered.
    const expirySettlement = settleExpiredContracts(
      expiredContracts,
      weatherMultipliers,
      s.upgrades.yard_marketing ?? 0,
      expansionTotals(s.yardRank.totalStars).contractPct
    );
    const nextContracts = generateContractsForDay(
      nextDay,
      s.reputation,
      decrementedContracts,
      0
    );
    const nextForecast = generateMarketForecast(weatherMultipliers, nextDay);
    const nextChallenge = ensureDailyChallenge(
      s.dailyChallenge,
      localDateKey(new Date()),
      nextDay
    );

    audioEngine.playGateBell();
    set({
      cash: Math.round((s.cash + expirySettlement.bonusCash) * 100) / 100,
      dayNumber: nextDay,
      marketMultipliers: weatherMultipliers,
      contracts: nextContracts,
      marketForecast: nextForecast,
      weather: nextWeather,
      bulkLot: bulkLotForDay(nextDay, s.reputation),
      yardLedger: ensureCrateOffer(s.yardLedger, nextDay, s.reputation),
      crateReveal: null,
      dailyChallenge: nextChallenge,
      dailyStats: createEmptyDailyStats(),
      shiftTimeRemainingSec: SHIFT_DURATION_SECONDS,
      endOfDayModalOpen: false,
      endOfDaySummary: null,
      shiftEndedDay: null,
      shiftStartXp: s.xp,
    });
    s.showToast(
      expirySettlement.bonusCash > 0
        ? `Day ${nextDay} shift open! Expired order partial credit +$${expirySettlement.bonusCash.toFixed(2)}.`
        : `Day ${nextDay} shift open! ${weatherDef(nextWeather).label} · market prices & mill contracts updated.`
    );
    scheduleAutosave(get);
  },

  purchaseUpgrade: (upgradeId) => {
    const s = get();
    const spec = UPGRADE_SPECS.find((u) => u.id === upgradeId);
    if (!spec) return false;
    const currentLv = s.upgrades[upgradeId] ?? 0;
    if (currentLv >= spec.maxLevel) {
      s.showToast(`${spec.name} is already maxed out!`);
      return false;
    }
    const cost = applyCost(getUpgradeCost(spec, currentLv), s.difficulty);
    if (s.cash < cost) {
      s.showToast(`Need $${cost} to install ${spec.name}`);
      return false;
    }
    audioEngine.playUpgradeInstalled();
    haptic(25);
    set({
      cash: Math.round((s.cash - cost) * 100) / 100,
      xp: s.xp + awardXp(25, s.difficulty),
      upgrades: {
        ...s.upgrades,
        [upgradeId]: currentLv + 1,
      },
      dailyStats: {
        ...s.dailyStats,
        capitalInvestments:
          Math.round(((s.dailyStats.capitalInvestments ?? 0) + cost) * 100) / 100,
      },
    });
    s.showToast(`Installed ${spec.name} Lv.${currentLv + 1}!`);
    get().markGuideFlag('upgrade_bought');
    scheduleAutosave(get);
    return true;
  },

  setYardOfficeOpen: (open) => set({ yardOfficeOpen: open }),

  setYardName: (name) => {
    const yardName = normalizeYardName(name);
    if (yardName !== get().yardName) {
      set({ yardName });
      scheduleAutosave(get);
    }
    return yardName;
  },

  hireCrew: () => {
    const s = get();
    const crew = normalizeCrew(s.crew);
    const fee = nextHireFee(crew);
    if (fee === null) {
      s.showToast('Crew full — 3 hands max');
      return false;
    }
    const hireFee = applyCost(fee, s.difficulty);
    if (s.cash < hireFee) {
      s.showToast(`Need $${hireFee} to hire a yard hand`);
      return false;
    }
    const next = hireHand(crew, s.dayNumber);
    const hand = (next.hands ?? [])[(next.hands ?? []).length - 1];
    const wage = applyCost(crewShiftWage(next) - crewShiftWage(crew), s.difficulty);
    audioEngine.playUpgradeInstalled();
    set({
      cash: Math.round((s.cash - hireFee) * 100) / 100,
      crew: next,
      dailyStats: {
        ...s.dailyStats,
        capitalInvestments:
          Math.round(((s.dailyStats.capitalInvestments ?? 0) + hireFee) * 100) / 100,
      },
    });
    s.showToast(`Hired ${hand?.name ?? 'a yard hand'} · $${hireFee} fee, $${wage}/shift wage`);
    scheduleAutosave(get);
    return true;
  },

  dismissCrew: () => {
    const s = get();
    const crew = normalizeCrew(s.crew);
    const hands = crew.hands ?? [];
    if (hands.length === 0) return;
    const last = hands[hands.length - 1];
    set({ crew: dismissHand(crew, last.id) });
    s.showToast(`${last.name} let go · wage saved`);
    scheduleAutosave(get);
  },

  setHandAssignment: (handId, assignment) => {
    const s = get();
    const crew = normalizeCrew(s.crew);
    const next = reassignHand(crew, handId, assignment);
    if (next === crew) return;
    set({ crew: next });
    scheduleAutosave(get);
  },

  dismissYardHand: (handId) => {
    const s = get();
    const crew = normalizeCrew(s.crew);
    const hand = (crew.hands ?? []).find((h) => h.id === handId);
    if (!hand) return;
    set({ crew: dismissHand(crew, handId) });
    s.showToast(`${hand.name} let go · wage saved`);
    scheduleAutosave(get);
  },

  takeLoan: (amount) => {
    const s = get();
    if (s.loan) {
      s.showToast('Pay off the current loan before borrowing again');
      return false;
    }
    const loan = createLoan(amount);
    if (!loan) {
      s.showToast('Loan amount not available');
      return false;
    }
    audioEngine.playCashRegister();
    set({
      cash: Math.round((s.cash + loan.principal) * 100) / 100,
      loan,
    });
    s.showToast(
      `Loan taken: +$${loan.principal} · $${loan.paymentPerShift}/shift until $${loan.owed} repaid`
    );
    scheduleAutosave(get);
    return true;
  },

  repayLoan: () => {
    const s = get();
    if (!s.loan) return false;
    const owed = s.loan.owed;
    if (s.cash < owed) {
      s.showToast(`Need $${owed} to clear the loan`);
      return false;
    }
    audioEngine.playCashRegister();
    set({ cash: Math.round((s.cash - owed) * 100) / 100, loan: null });
    s.showToast(`Loan cleared: -$${owed}`);
    scheduleAutosave(get);
    return true;
  },

  buyBulkLot: () => {
    const s = get();
    // Re-validate at purchase: a hand-edited save must not mint cash.
    const lot = normalizeBulkLot(s.bulkLot);
    if (!lot) {
      s.showToast('No auction lot on the block today');
      return false;
    }
    if (s.items.length >= YARD_ITEM_CAP) {
      s.showToast(YARD_FULL_TOAST);
      return false;
    }
    if (s.cash < lot.price) {
      s.showToast(`Need $${lot.price} to win the auction lot`);
      return false;
    }
    const items: ScrapItemState[] = lot.pieces.map((p, i) => ({
      id: nextItemId('lot'),
      grade: p.grade,
      weightKg: p.weightKg,
      position: [
        -5.4 + (i % 4) * 1.3,
        0.16,
        6.2 + Math.floor(i / 4) * 1.2,
      ] as [number, number, number],
      rotationY: (i * 0.93) % (Math.PI * 2),
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: p.contaminationRate,
      contaminationType: p.contaminationRate > 0 ? 'oil_grease' : 'none',
    }));
    audioEngine.playMetalClank();
    set({
      cash: Math.round((s.cash - lot.price) * 100) / 100,
      items: [...s.items, ...items],
      bulkLot: null,
      dailyStats: {
        ...s.dailyStats,
        scrapPurchases: Math.round((s.dailyStats.scrapPurchases + lot.price) * 100) / 100,
      },
    });
    s.showToast(
      `Won the ${lot.title}: ${items.length} pieces, ${Math.round(lot.totalWeightKg)} kg for $${lot.price}`
    );
    rollLedgerFind(get, set, 'bulk');
    scheduleAutosave(get);
    return true;
  },

  ensureEstateCrateOffer: () => {
    const s = get();
    const next = ensureCrateOffer(normalizeYardLedger(s.yardLedger), s.dayNumber, s.reputation);
    if (JSON.stringify(next) !== JSON.stringify(s.yardLedger)) {
      set({ yardLedger: next });
      scheduleAutosave(get);
    }
  },

  clearCrateReveal: () => set({ crateReveal: null }),

  runHotTest: (test) => {
    const s = get();
    const jobs = normalizeYardJobs(s.yardJobs);
    if (jobs.hotSettledDay === s.dayNumber) return false;
    const run = jobs.hotTestDay === s.dayNumber ? jobs.hotTestsRun : [];
    if (run.includes(test)) return false;
    const cost = HOT_TESTS.find((x) => x.id === test)?.cost ?? 0;
    if (s.cash < cost) { s.showToast(`Need $${cost} for that test`); return false; }
    audioEngine.playInspectTick();
    set({
      cash: Math.round((s.cash - cost) * 100) / 100,
      yardJobs: { ...jobs, hotTestDay: s.dayNumber, hotTestsRun: [...run, test] },
      dailyStats: { ...s.dailyStats, operatingExpenses: Math.round((s.dailyStats.operatingExpenses + cost) * 100) / 100 },
    });
    scheduleAutosave(get);
    return true;
  },

  settleHotLoad: (decision) => {
    const s = get();
    const jobs = normalizeYardJobs(s.yardJobs);
    if (jobs.hotSettledDay === s.dayNumber) return false;
    const offer = hotLoadForDay(s.dayNumber, s.reputation);
    const payoff = offer.payoffs[decision][offer.truth];
    if (decision === 'accept' && s.items.length >= YARD_ITEM_CAP) {
      s.showToast(YARD_FULL_TOAST);
      return false;
    }
    if (payoff.cash < 0 && s.cash < -payoff.cash) {
      s.showToast(`Need $${-payoff.cash} to ${decision} this load`);
      return false;
    }
    const items: ScrapItemState[] = decision === 'accept'
      ? offer.pieces.map((piece, i) => ({
          id: nextItemId('hot'), grade: piece.grade, weightKg: piece.weightKg,
          position: [-5.4 + (i % 4) * 1.3, 0.16, 4.6] as [number, number, number],
          rotationY: (i * 1.07) % (Math.PI * 2), zone: 'yard' as const, sortedBonus: false,
          owner: 'player' as const, contaminationRate: piece.contaminationRate,
          contaminationType: piece.contaminationRate > 0 ? (offer.truth === 'iron_core' ? 'iron_core' as const : 'oil_grease' as const) : 'none' as const,
        }))
      : [];
    const caught = decision !== 'accept' && offer.truth !== 'clean';
    audioEngine.playMetalClank();
    set({
      cash: Math.round((s.cash + payoff.cash) * 100) / 100,
      reputation: Math.max(0, s.reputation + payoff.rep),
      xp: s.xp + awardXp(payoff.xp, s.difficulty),
      items: [...s.items, ...items],
      yardJobs: { ...jobs, hotSettledDay: s.dayNumber, totals: { ...jobs.totals,
        hotCaught: jobs.totals.hotCaught + (caught ? 1 : 0),
        hotAccepted: jobs.totals.hotAccepted + (decision === 'accept' ? 1 : 0) } },
    });
    s.showToast(
      decision === 'accept'
        ? offer.truth === 'clean' ? 'Clean load — copper in the yard' : 'Dirty load accepted — hazmat fine paid'
        : caught ? 'Caught it — that load was not clean copper' : 'Load turned away',
      caught || offer.truth === 'clean' ? 'reward' : 'info'
    );
    scheduleAutosave(get);
    return true;
  },

  runHaulerRoute: (routeId) => {
    const s = get();
    const jobs = normalizeYardJobs(s.yardJobs);
    if (jobs.routeSettledDay === s.dayNumber) return false;
    const route = haulerRoutesForDay(s.dayNumber, s.reputation).find((r) => r.id === routeId);
    if (!route) return false;
    if (s.cash < route.fuel) { s.showToast(`Need $${route.fuel} fuel for that route`); return false; }
    if (s.items.length >= YARD_ITEM_CAP) { s.showToast(YARD_FULL_TOAST); return false; }
    const items: ScrapItemState[] = route.pieces.map((piece, i) => ({
      id: nextItemId('route'), grade: piece.grade, weightKg: piece.weightKg,
      position: [-5.4 + (i % 4) * 1.3, 0.16, 10.4 + Math.floor(i / 4) * 1.2] as [number, number, number],
      rotationY: (i * 0.83) % (Math.PI * 2), zone: 'yard' as const, sortedBonus: false,
      owner: 'player' as const, contaminationRate: piece.contaminationRate,
      contaminationType: piece.contaminationRate > 0 ? 'oil_grease' as const : 'none' as const,
    }));
    audioEngine.playMetalClank();
    set({
      cash: Math.round((s.cash - route.fuel) * 100) / 100,
      xp: s.xp + awardXp(25, s.difficulty),
      items: [...s.items, ...items],
      dailyStats: { ...s.dailyStats, operatingExpenses: Math.round((s.dailyStats.operatingExpenses + route.fuel) * 100) / 100 },
      yardJobs: { ...jobs, routeSettledDay: s.dayNumber, totals: { ...jobs.totals, routesRun: jobs.totals.routesRun + 1 } },
    });
    s.showToast(`Hauler back: ${items.length} pieces, ${route.totalKg} kg in the yard`, 'reward');
    scheduleAutosave(get);
    return true;
  },

  callScaleAudit: (call) => {
    const s = get();
    const jobs = normalizeYardJobs(s.yardJobs);
    if (jobs.auditSettledDay === s.dayNumber) return false;
    const ticket = scaleTicketForDay(s.dayNumber, s.reputation);
    const right = call === ticket.answer;
    const cashDelta = right ? applyPayout(ticket.reward, s.difficulty) : 0;
    set({
      cash: Math.round((s.cash + cashDelta) * 100) / 100,
      reputation: Math.max(0, s.reputation + (right ? 3 : -2)),
      xp: s.xp + awardXp(right ? 40 : 10, s.difficulty),
      yardJobs: { ...jobs, auditSettledDay: s.dayNumber, totals: { ...jobs.totals,
        auditsWon: jobs.totals.auditsWon + (right ? 1 : 0),
        auditsLost: jobs.totals.auditsLost + (right ? 0 : 1) } },
    });
    s.showToast(
      right ? `Audit right — +$${cashDelta} recovered` : 'Audit wrong — the ticket stood',
      right ? 'reward' : 'info'
    );
    scheduleAutosave(get);
    return true;
  },

  buyKeepsakeWithStamps: (keepsakeId) => {
    const s = get();
    const ledger = normalizeYardLedger(s.yardLedger);
    const def = KEEPSAKE_BY_ID[keepsakeId];
    if (!def || (ledger.found[def.id] ?? 0) >= 1) return false;
    const grant = buyKeepsakeWithStampsPure(ledger, def.id, s.dayNumber);
    if (!grant) {
      s.showToast(
        `Need ${STAMP_PRICE[def.rarity]} stamps for ${def.name} — you have ${ledger.stamps}`
      );
      return false;
    }
    const inSet = setOwnedCount(grant.state, def.set);
    commitLedger(get, set, grant.state, () => {
      get().showToast(
        `Bought with stamps: ${def.name} (${rarityLabel(def.rarity)}) — ${setDef(def.set).name} ${inSet}/6`,
        'reward'
      );
    });
    return true;
  },

  buyEstateCrate: () => {
    get().ensureEstateCrateOffer();
    const s = get();
    // Re-validate at purchase: a hand-edited save must not mint cash.
    const offer = normalizeCrateOffer(s.yardLedger.crateOffer);
    if (!offer || offer.day !== s.dayNumber) {
      s.showToast('No estate crate on offer today');
      return false;
    }
    if (s.items.length >= YARD_ITEM_CAP) {
      s.showToast(YARD_FULL_TOAST);
      return false;
    }
    const tier = CRATE_TIERS[offer.tier];
    if (s.cash < offer.price) {
      s.showToast(`Need $${offer.price} for the ${tier.name} — you have $${Math.floor(s.cash)}`);
      return false;
    }
    const items: ScrapItemState[] = offer.pieces.map((piece, i) => ({
      id: nextItemId('crate'),
      grade: piece.grade,
      weightKg: piece.weightKg,
      position: [
        -5.4 + (i % 4) * 1.3,
        0.16,
        8.8 + Math.floor(i / 4) * 1.2,
      ] as [number, number, number],
      rotationY: (i * 1.13) % (Math.PI * 2),
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: piece.contaminationRate,
      contaminationType: piece.contaminationRate > 0 ? 'oil_grease' : 'none',
    }));
    // Grant the sealed keepsakes against the live ledger (a piece found
    // since the offer was sealed becomes duplicate stamps, as printed).
    let ledger = applyCrateRollCounters(normalizeYardLedger(s.yardLedger), offer.keepsakeIds);
    const revealKeepsakes: CrateReveal['keepsakes'] = [];
    for (const id of offer.keepsakeIds) {
      const grant = grantKeepsake(ledger, id, s.dayNumber);
      if (!grant) continue;
      ledger = grant.state;
      revealKeepsakes.push({
        id,
        name: grant.keepsake.name,
        rarity: grant.keepsake.rarity,
        isNew: grant.isNew,
        stampsGained: grant.stampsGained,
      });
    }
    ledger = { ...ledger, crateOffer: null, crateDay: s.dayNumber };
    audioEngine.playMetalClank();
    haptic(20);
    set({
      cash: Math.round((s.cash - offer.price) * 100) / 100,
      items: [...s.items, ...items],
      dailyStats: {
        ...s.dailyStats,
        scrapPurchases: Math.round((s.dailyStats.scrapPurchases + offer.price) * 100) / 100,
      },
      crateReveal: {
        tier: offer.tier,
        tierName: tier.name,
        price: offer.price,
        estimatedResale: offer.estimatedResale,
        pieces: offer.pieces.map((piece) => ({ ...piece })),
        keepsakes: revealKeepsakes,
      },
    });
    commitLedger(get, set, ledger, () => {
      get().showToast(
        `Opened the ${tier.name}: ${items.length} pieces + ${revealKeepsakes.length} keepsake(s) for $${offer.price}`,
        'reward'
      );
    });
    return true;
  },

  buyMaintenanceContract: () => {
    const s = get();
    const cost = applyCost(
      maintenanceContractCost([
        s.wireStripper.conditionPct,
        s.hydraulicBaler.conditionPct,
        s.vehicleCrusher.conditionPct,
        s.foundry.conditionPct,
      ]),
      s.difficulty
    );
    if (cost <= 0) {
      s.showToast('Every machine is already at full condition');
      return false;
    }
    if (s.cash < cost) {
      s.showToast(`Need $${cost} for the maintenance contract`);
      return false;
    }
    audioEngine.playUpgradeInstalled();
    set({
      cash: Math.round((s.cash - cost) * 100) / 100,
      wireStripper: { ...s.wireStripper, conditionPct: 100 },
      hydraulicBaler: { ...s.hydraulicBaler, conditionPct: 100 },
      vehicleCrusher: { ...s.vehicleCrusher, conditionPct: 100 },
      foundry: { ...s.foundry, conditionPct: 100 },
      dailyStats: {
        ...s.dailyStats,
        operatingExpenses: Math.round((s.dailyStats.operatingExpenses + cost) * 100) / 100,
      },
    });
    s.showToast(`Maintenance contract paid: all machines back to 100% (-$${cost})`);
    scheduleAutosave(get);
    return true;
  },

  chooseSpecialization: (id) => {
    const s = get();
    const def = specializationDef(id);
    if (!def) return false;
    if (s.specialization) {
      s.showToast('This yard is already specialised — one line per save');
      return false;
    }
    const level = s.upgrades[def.requiresUpgrade] ?? 0;
    if (level < def.requiredLevel) {
      s.showToast(`${def.name} needs ${def.requiresUpgrade} at Lv ${def.requiredLevel}`);
      return false;
    }
    const specCost = applyCost(def.cost, s.difficulty);
    if (s.cash < specCost) {
      s.showToast(`Need $${specCost} to tool up ${def.name}`);
      return false;
    }
    audioEngine.playUpgradeInstalled();
    haptic(25);
    set({
      cash: Math.round((s.cash - specCost) * 100) / 100,
      specialization: id,
      xp: s.xp + awardXp(60, s.difficulty),
      dailyStats: {
        ...s.dailyStats,
        capitalInvestments:
          Math.round(((s.dailyStats.capitalInvestments ?? 0) + specCost) * 100) / 100,
      },
    });
    s.showToast(`SPECIALISED: ${def.name} · ${def.blurb}`);
    scheduleAutosave(get);
    return true;
  },

  refreshDailyChallenge: (now) => {
    const s = get();
    const next = ensureDailyChallenge(
      s.dailyChallenge,
      challengeDateKey(s.dailyChallenge, localDateKey(now ?? new Date()), s.shiftEndedDay === null),
      s.dayNumber
    );
    if (next !== s.dailyChallenge) set({ dailyChallenge: next });
  },

  prestigeReset: async () => {
    if (prestigeInFlight) return false;
    prestigeInFlight = true;
    try {
    const s = get();
    if (!canPrestige(s.prestige, s.yardRank.totalStars)) {
      s.showToast(
        s.prestige.level >= MAX_PRESTIGE_LEVEL
          ? `Legacy level ${MAX_PRESTIGE_LEVEL} is the maximum — this yard keeps its bonus`
          : `Retire the yard at ${prestigeStarsRequired(s.prestige.level)}★ — this run has ${s.yardRank.totalStars}★`
      );
      return false;
    }
    const nextPrestige = applyPrestige(s.prestige, s.yardRank.totalStars, s.dayNumber);
    // Kept across the retirement: the specialisation (the save's identity),
    // lifetime counters, achievements and the day's existing claims.
    const kept = {
      prestige: nextPrestige,
      specialization: s.specialization,
      difficulty: s.difficulty,      yardName: s.yardName,
      lifetimeStats: s.lifetimeStats,
      dailyStreak: s.dailyStreak,
      // Offline lifetime totals survive; any pending claim was collected
      // before the office could open, and the new yard stamps from now.
      offline: {
        ...createInitialOfflineEarnings(),
        lastSeenAtMs: Date.now(),
        totalClaimedCash: s.offline.totalClaimedCash,
        claims: s.offline.claims,
      },
      dailyChallenge: s.dailyChallenge,
      dailyChallengeMeta: s.dailyChallengeMeta,
      // The Ledger is a lifetime collection (like achievements): kept
      // across retirement; today's crate offer is cleared.
      yardLedger: {
        ...normalizeYardLedger(s.yardLedger),
        crateOffer: null,
        crateDay: 0,
        machineRolls: { day: 0, used: 0, types: [] },
      },
      crateReveal: null,
      // Gate & Scale lifetime totals survive; daily markers reset with the run.
      yardJobs: { ...createInitialYardJobs(), totals: normalizeYardJobs(s.yardJobs).totals },
    };
    // Reset the run without erasing the slot: the legacy lives in this save.
    // persist:false — the intermediate fresh yard (prestige 0) must never hit
    // storage; only the final yard with the legacy applied is saved, so a
    // crash/failed write leaves the pre-prestige yard intact, not a legacy-less one.
    const ok = await get().resetNewGame({ eraseStored: false, persist: false });
    if (!ok) return false;
    set({
      ...kept,
      progression: { ...get().progression, achievements: s.progression.achievements },
      // Lifetime counters survive prestige, so objectives reading them must
      // stay claimed or they instantly re-pay; run-metric objectives replay.
      claimedObjectives: s.claimedObjectives.filter((c) => {
        const def = OBJECTIVES.find((o) => o.id === c.id);
        return def !== undefined && LIFETIME_OBJECTIVE_METRICS.has(def.metric);
      }),
      cash: legacyStartCash(nextPrestige.level),
    });
    const persisted = await get().persistNow();
    get().showToast(
      persisted
        ? `LEGACY LEVEL ${nextPrestige.level} · every sale +${Math.round(legacySalePct(nextPrestige.level) * 100)}% · new yard open`
        : 'Legacy level earned, but the new yard could not be saved',
      'reward'
    );
    return true;
    } finally {
      prestigeInFlight = false;
    }
  },

  refreshContracts: () => {
    const s = get();
    const fee = applyCost(25, s.difficulty);
    if (s.cash < fee) {
      s.showToast(`Need $${fee} broker fee to refresh mill contracts`);
      return;
    }
    const nextContracts = generateContractsForDay(
      s.dayNumber,
      s.reputation,
      [],
      Math.round(s.dailyStats.operatingExpenses * 100) + 1
    );
    audioEngine.playInspectTick();
    set({
      cash: Math.round((s.cash - fee) * 100) / 100,
      contracts: nextContracts,
      dailyStats: {
        ...s.dailyStats,
        operatingExpenses:
          Math.round((s.dailyStats.operatingExpenses + fee) * 100) / 100,
      },
    });
    s.showToast(`Brokered fresh mill supply contracts (-$${fee})`);
    scheduleAutosave(get);
  },

  hydrateFromSave: async (slot) => {
    if (slot) {
      setActiveSaveSlot(slot);
      set({ saveSlot: slot });
    }
    const saved = await loadLatestSave(getActiveSaveSlot());
    if (saved) {
      try {
        const next = stateFromSaveData(saved.data);
        audioEngine.setEnabled(next.settings!.soundEnabled);
        audioEngine.applySettings(next.settings!);
        set({ ...next, initialized: true, playerTeleportSeq: get().playerTeleportSeq + 1 });
        // Offline earnings: compute (or first-stamp an old save) and persist
        // before the yard opens, so the same absence can never pay twice.
        if (get().refreshOfflineEarnings()) await get().persistNow();
        get().showToast(
          lastLoadRecoveredFromBackup()
            ? 'Your latest save was damaged, so the previous backup was restored'
            : 'Yard progress restored'
        );
        return;
      } catch {
        // A save that validates but cannot be applied must not soft-lock the
        // title screen. Start fresh in memory; the stored copies are kept
        // (eraseStored: false) so nothing is destroyed by a load failure.
        await get().resetNewGame({ eraseStored: false });
        set({ initialized: true });
        get().showToast('Your saved yard could not be loaded, so a fresh yard was started');
        return;
      }
    }
    await get().resetNewGame({ eraseStored: false });
    set({ initialized: true });
  },

  persistNow: async () => {
    const s = get();
    if (!s.initialized) return false;
    // Every save refreshes the offline stamp (monotonic: never backwards).
    const stamped = stampOfflineSeen(s.offline, Date.now());
    if (stamped !== s.offline) set({ offline: stamped });
    const saved = await saveToStorage(createSavePayload(buildSaveData(get())), s.saveSlot);
    if (!saved && Date.now() - lastSaveFailureNoticeAt > 30_000) {
      lastSaveFailureNoticeAt = Date.now();
      get().showToast('Save failed: device storage is unavailable. Your latest progress may not be preserved.', 'info');
    }
    return saved;
  },

  exportSave: async () => {
    const s = get();
    const stamped = stampOfflineSeen(s.offline, Date.now());
    if (stamped !== s.offline) set({ offline: stamped });
    const payload: SavePayload = createSavePayload(buildSaveData(get()));
    const ok = await getPlatformBridge().exportSaveJson(
      // Local calendar date, like the daily challenge (UTC named an evening
      // export after tomorrow, e.g. 8 pm EST on 12-31 as 2027-01-01).
      `scrapyard_slot${s.saveSlot}_day${s.dayNumber}_${localDateKey(new Date())}.json`,
      JSON.stringify(payload, null, 2)
    );
    get().showToast(ok ? 'Save exported to JSON' : 'Save export cancelled');
    return ok;
  },

  importSave: async () => {
    let raw: string | null;
    try {
      raw = await getPlatformBridge().requestImportSaveJson();
    } catch {
      get().showToast('Could not open the save file picker');
      return false;
    }
    if (!raw) {
      get().showToast('Import cancelled');
      return false;
    }
    if (isSaveImportTooLarge(raw.length)) {
      get().showToast('Save file is too large to import');
      return false;
    }

    let parsed: ReturnType<typeof validateSavePayload>;
    try {
      parsed = validateSavePayload(JSON.parse(raw));
    } catch {
      get().showToast('Could not parse save JSON');
      return false;
    }
    if (!parsed) {
      get().showToast('Invalid or corrupted save file');
      return false;
    }

    try {
      const next = stateFromSaveData(parsed.data);
      audioEngine.setEnabled(next.settings!.soundEnabled);
      audioEngine.applySettings(next.settings!);
      set({
        ...next,
        pauseMenuOpen: false,
        playerTeleportSeq: get().playerTeleportSeq + 1,
      });
    } catch {
      get().showToast('Could not apply imported save');
      return false;
    }

    // An imported yard earns for its time away too (capped, same rules);
    // the persist below makes the claim durable before it can be collected.
    get().refreshOfflineEarnings();
    const persisted = await get().persistNow();
    get().showToast(
      persisted
        ? 'Save imported successfully'
        : 'Save imported into this session, but could not be saved to device storage. Export a backup before closing.'
    );
    return persisted;
  },

  resetNewGame: async (opts) => {
    // An explicit reset/erase must remove the stored copies too, not just
    // overwrite the newest one: the rotation/_prev backups would otherwise
    // still hold the erased yard and could resurrect it (e.g. if the device
    // clock moved backwards, making the old copies look newest). Callers
    // that merely fall back to a fresh yard after a failed/absent load pass
    // eraseStored: false so a load failure never destroys stored data.
    if (opts?.eraseStored !== false) {
      const cleared = await clearSaveSlot(get().saveSlot);
      if (!cleared) {
        get().showToast('Could not verify removal of all saved data. Reset was cancelled.', 'info');
        return false;
      }
    }
    // Automation timers are process-local, not part of the save. A fresh yard
    // must not inherit fractional conveyor/scale-runner progress from the
    // previous yard (including prestige resets).
    autoSortAccum = 0;
    scaleRunnerAccum = 0;
    const startWeather = weatherForDay(1);
    const startMultipliers = applyWeatherToMarket(DEFAULT_MULTIPLIERS, startWeather);
    set({
      cash: 1200,
      reputation: 10,
      xp: 0,
      dayNumber: 1,
      totalKgSold: 0,
      totalSalesCount: 0,
      playerPosition: [...PLAYER_SPAWN],
      playerYaw: 0,
      playerPitch: -0.08,
      cameraMode: 'fps',
      equippedTool: 'hands',
      heldItemId: null,
      hoveredTarget: null,
      marketMultipliers: startMultipliers,
      items: createStarterItems(),
      activeCustomer: null,
      purchaseHistory: [],
      customerMemory: {},
      wireStripper: createInitialWireStripperState(),
      hydraulicBaler: createInitialHydraulicBalerState(),
      activeVehicle: null,
      dismantlingJob: null,
      stagedShells: [],
      vehicleHistory: [],
      vehicleCrusher: createInitialVehicleCrusherState(),
      forklift: createInitialForkliftState(),
      foundry: createInitialFoundryState(),
      upgrades: createInitialUpgrades(),
      contracts: generateContractsForDay(1, 10, [], 0),
      shiftTimeRemainingSec: SHIFT_DURATION_SECONDS,
      dailyStats: createEmptyDailyStats(),
      marketForecast: generateMarketForecast(startMultipliers, 1),
      shiftGuideDismissed: false,
      guideRewardsClaimed: [],
      guideFlags: [],
      helpOpen: false,
      endOfDayModalOpen: false,
      playerTeleportSeq: get().playerTeleportSeq + 1,
      endOfDaySummary: null,
      shiftEndedDay: null,
      customizerOpen: false,
      lastSaleReceipt: null,
      lastInspection: null,
      pauseMenuOpen: false,
      ledgerModalOpen: false,
      negotiationModalOpen: false,
      stripperModalOpen: false,
      balerModalOpen: false,
      vehicleModalOpen: false,
      vehicleCrusherModalOpen: false,
      foundryModalOpen: false,
      lifetimeStats: createInitialLifetimeStats(),
      progression: {
        dailyJobs: generateDailyJobs(1, computeMetrics({
          totalKgSold: 0,
          totalSalesCount: 0,
          dayNumber: 1,
          cash: 1200,
          xp: 0,
          wireStripper: { totalProcessedKg: 0 },
          hydraulicBaler: { totalBalesProduced: 0 },
          vehicleCrusher: { totalShellsCrushed: 0 },
          foundry: { totalBatchesCompleted: 0 },
          upgrades: {},
          lifetimeStats: createInitialLifetimeStats(),
        })),
        achievements: [],
      },
      claimedObjectives: [],
      shiftStartXp: 0,
      yardRank: createInitialYardRank(),
      dailyStreak: createInitialDailyStreak(),
      dailyBonusClaim: null,
      crew: createInitialCrew(),
      loan: null,
      bulkLot: bulkLotForDay(1, 10),
      yardLedger: createInitialYardLedger(),
      yardJobs: createInitialYardJobs(),
      crateReveal: null,
      weather: weatherForDay(1),
      specialization: null,
      difficulty: normalizeDifficulty(opts?.difficulty),      yardName: '',
      yardOfficeOpen: false,
      prestige: createInitialPrestige(),
      offline: { ...createInitialOfflineEarnings(), lastSeenAtMs: Date.now() },
      dailyChallenge: ensureDailyChallenge(null, localDateKey(new Date()), 1),
      dailyChallengeMeta: createInitialChallengeMeta(),
      settings: { ...normalizeSettings(get().settings), doubleSpeed: false },
    });
    if (opts?.persist === false) return true;
    const wasInit = get().initialized;
    set({ initialized: true });
    const saved = await get().persistNow();
    if (!wasInit) set({ initialized: false });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = null;
    set({ toastMessage: null, toastKind: 'info', toastQueue: [] });
    get().showToast(saved
      ? 'Started fresh Stage 1 yard'
      : 'New yard started, but its save could not be written');
    return true;
  },

  setPlayerTransform: (pos, yaw, pitch) => {
    set({ playerPosition: pos, playerYaw: yaw, playerPitch: pitch });
  },

  setCameraMode: (mode) => {
    haptic(10);
    set({ cameraMode: mode });
    scheduleAutosave(get);
  },

  cycleCameraMode: () => {
    const order: CameraMode[] = ['fps', 'tps', 'overview'];
    const current = get().cameraMode;
    const next = order[(order.indexOf(current) + 1) % order.length];
    get().setCameraMode(next);
  },

  setEquippedTool: (tool) => {
    if (tool === 'magnet' && get().heldItemId) {
      get().showToast('Drop held scrap before equipping magnet');
      return;
    }
    haptic(10);
    set({ equippedTool: tool });
  },

  setHoveredTarget: (target) => set({ hoveredTarget: target }),
  setPauseMenuOpen: (open) => set({ pauseMenuOpen: open }),
  setCustomizerOpen: (open) =>
    set(open ? { customizerOpen: true, pauseMenuOpen: false } : { customizerOpen: false }),
  setPlayerAppearance: (appearance) => {
    set({ playerAppearance: normalizeAppearance(appearance) });
    scheduleAutosave(get);
  },
  setLedgerModalOpen: (open) => set({ ledgerModalOpen: open }),
  setNegotiationModalOpen: (open) => set({ negotiationModalOpen: open }),
  setStripperModalOpen: (open) => set({ stripperModalOpen: open }),
  setBalerModalOpen: (open) => set({ balerModalOpen: open }),
  setVehicleModalOpen: (open) => set({ vehicleModalOpen: open }),
  setCareerModalOpen: (open) => set({ careerModalOpen: open }),
  setFoundryModalOpen: (open) => set({ foundryModalOpen: open }),

  updateSettings: (partial) => {
    const next = normalizeSettings({ ...get().settings, ...partial });
    audioEngine.applySettings(next);
    saveDevicePrefs(next);
    set({ settings: next });
    scheduleAutosave(get);
  },

  showToast: (msg, kind = 'info') => {
    const s = get();
    const current: ToastEntry | null = s.toastMessage
      ? { message: s.toastMessage, kind: s.toastKind }
      : null;
    const res = enqueueToastState(current, s.toastQueue, { message: msg, kind });
    set({ toastMessage: res.active.message, toastKind: res.active.kind, toastQueue: res.queue });
    if (!res.replacedActive) return;
    const arm = (k: ToastKind) => {
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        const nx = advanceToastQueue(get().toastQueue);
        set({
          toastMessage: nx.active ? nx.active.message : null,
          toastKind: nx.active ? nx.active.kind : 'info',
          toastQueue: nx.queue,
        });
        if (nx.active) arm(nx.active.kind);
        else toastTimer = null;
      }, k === 'reward' ? 2600 : 2900);
    };
    arm(res.active.kind);
  },

  pickupScrap: (itemId) => {
    const state = get();
    if (state.equippedTool === 'magnet') {
      state.showToast('Switch to Hands to pick up scrap');
      return;
    }
    if (state.heldItemId) {
      state.showToast('Hands full — drop current item first');
      return;
    }
    const target = state.items.find((i) => i.id === itemId);
    if (!target) return;

    audioEngine.playPickup();
    haptic(14);

    set({ heldItemId: itemId });
    state.markGuideFlag('grabbed');
    scheduleAutosave(get);
  },

  placeHeldScrap: (worldDropPoint) => {
    const state = get();
    if (!state.heldItemId) return;

    const item = state.items.find((i) => i.id === state.heldItemId);
    if (!item) {
      set({ heldItemId: null });
      return;
    }

    const forwardX = -Math.sin(state.playerYaw);
    const forwardZ = -Math.cos(state.playerYaw);
    const rawX = worldDropPoint
      ? worldDropPoint[0]
      : state.playerPosition[0] + forwardX * 1.55;
    const rawZ = worldDropPoint
      ? worldDropPoint[2]
      : state.playerPosition[2] + forwardZ * 1.55;

    const x = Math.max(YARD_BOUNDS.minX + 0.5, Math.min(YARD_BOUNDS.maxX - 0.5, rawX));
    const z = Math.max(YARD_BOUNDS.minZ + 0.5, Math.min(YARD_BOUNDS.maxZ - 0.5, rawZ));

    const onScale = isPointInsideScale(x, z);
    const matchedBin = findMatchingBin(x, z);
    const onBaleStorage = isPointInsideBaleStorage(x, z);
    const onPartsRack = isPointInsidePartsRack(x, z);
    const onFoundryCharge = isPointInsideFoundryChargePad(x, z);
    const onFoundryCooling = isPointInsideFoundryCoolingRack(x, z);

    let finalX = x;
    let finalZ = z;
    let y = 0.16;
    let zone: ScrapItemState['zone'] = 'yard';
    let sortedBonus = item.sortedBonus;
    let ownerSorted = item.ownerSorted === true && item.sortedBonus;

    if (onScale) {
      const slot = nextScaleSlot(
        state.items
          .filter((i) => i.zone === 'scale' && i.id !== item.id)
          .map((i) => [i.position[0], i.position[2]] as [number, number])
      );
      finalX = slot[0];
      y = slot[1];
      finalZ = slot[2];
      zone = 'scale';
      audioEngine.playScaleBeep();
    } else if (onFoundryCharge) {
      if (item.owner === 'customer_offer') {
        state.showToast('Purchase scrap before staging on Foundry Charging Pad');
        zone = 'yard';
        y = 0.16;
        audioEngine.playMetalClank();
      } else {
        const countOnCharge = state.items.filter(
          (i) => i.zone === 'foundry_charge' && i.id !== item.id
        ).length;
        finalX = FOUNDRY_CHARGE_PAD_POS[0] + ((countOnCharge % 3) - 1) * 0.42;
        finalZ = FOUNDRY_CHARGE_PAD_POS[2] + (Math.floor(countOnCharge / 3) - 0.5) * 0.45;
        y = 0.2;
        zone = 'foundry_charge';
        audioEngine.playMetalClank();
        state.showToast(`Staged ${MATERIAL_REGISTRY[item.grade].shortLabel} on Foundry Charge Pad`);
      }
    } else if (
      onFoundryCooling &&
      (item.grade === 'copper_ingot' || item.grade === 'aluminum_ingot')
    ) {
      const countOnPallet = state.items.filter(
        (i) => i.zone === 'foundry_ingot_pallet' && i.id !== item.id
      ).length;
      const col = countOnPallet % 3;
      const row = Math.floor(countOnPallet / 3) % 2;
      finalX = FOUNDRY_COOLING_RACK_POS[0] - 0.35 + col * 0.35;
      finalZ = FOUNDRY_COOLING_RACK_POS[2] - 0.25 + row * 0.5;
      y = 0.24;
      zone = 'foundry_ingot_pallet';
      audioEngine.playMetalClank();
      state.showToast(`Stacked ${MATERIAL_REGISTRY[item.grade].shortLabel} on Ingot Pallet`);
    } else if (onBaleStorage && item.grade === 'aluminum_bale') {
      const storedBales = state.items.filter(
        (i) => i.zone === 'bale_storage' && i.id !== item.id
      ).length;
      const col = storedBales % 2;
      const row = Math.floor(storedBales / 2) % 2;
      const layer = Math.floor(storedBales / 4);
      finalX = BALE_STORAGE_POS[0] - 0.36 + col * 0.72;
      finalZ = BALE_STORAGE_POS[2] - 0.32 + row * 0.64;
      y = 0.24 + layer * 0.36;
      zone = 'bale_storage';
      audioEngine.playMetalClank();
      state.showToast(`Stacked Aluminum Bale on Storage Pallet (#${storedBales + 1})`);
    } else if (onPartsRack) {
      if (item.owner === 'customer_offer') {
        state.showToast('Purchase scrap before storing on Parts Rack');
        zone = 'yard';
        y = 0.16;
        audioEngine.playMetalClank();
      } else {
        const storedParts = state.items.filter(
          (i) => i.zone === 'parts_rack' && i.id !== item.id
        ).length;
        const slotZ = (storedParts % 4) - 1.5;
        const shelf = Math.floor(storedParts / 4) % 2;
        finalX = PARTS_RACK_POS[0] + (shelf === 0 ? -0.14 : 0.14);
        finalZ = PARTS_RACK_POS[2] + slotZ * 0.52;
        y = shelf === 0 ? 0.42 : 1.05;
        zone = 'parts_rack';
        audioEngine.playMetalClank();
        state.showToast(`Organized ${MATERIAL_REGISTRY[item.grade].shortLabel} on Parts Rack`);
      }
    } else if (matchedBin) {
      if (item.owner === 'customer_offer') {
        state.showToast('Buy this delivery from customer before putting in sorting bins!');
        zone = 'yard';
        y = 0.16;
        audioEngine.playMetalClank();
      } else {
        zone = 'bin';
        y = 0.32;
        const def = MATERIAL_REGISTRY[item.grade];
        if (!def.canEarnSortBonus) {
          sortedBonus = false;
          ownerSorted = false;
          state.showToast(`${def.shortLabel} cannot qualify for clean-metal sorting bonus`);
        } else if (doesItemMatchBin(item.grade, matchedBin) && (item.contaminationRate ?? 0) < 0.05) {
          sortedBonus = true;
          ownerSorted = true;
          state.showToast(
            `Sorted ${def.shortLabel} — Owner's Touch +25%!`
          );
        } else if (doesItemMatchBin(item.grade, matchedBin)) {
          sortedBonus = false;
          ownerSorted = false;
          state.showToast('Contaminated scrap cannot earn clean sorting bonus');
        } else {
          sortedBonus = false;
          ownerSorted = false;
          state.showToast('Wrong bin! Contamination removes sorting bonus');
        }
        audioEngine.playMetalClank();
      }
    } else {
      audioEngine.playDrop();
    }

    haptic(18);

    set({
      heldItemId: null,
      items: state.items.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              position: [
                Math.round(finalX * 100) / 100,
                Math.round(y * 100) / 100,
                Math.round(finalZ * 100) / 100,
              ],
              zone,
              sortedBonus,
              ownerSorted: sortedBonus && ownerSorted,
            }
          : entry
      ),
    });
    scheduleAutosave(get);
  },

  sellScaleLoad: () => {
    const state = get();
    const onScale = state.items.filter((i) => i.zone === 'scale');
    if (onScale.length === 0) {
      state.showToast('Place scrap onto the platform scale first');
      return;
    }

    const playerItemsOnScale = onScale.filter((i) => i.owner !== 'customer_offer');
    const unboughtItemsOnScale = onScale.filter((i) => i.owner === 'customer_offer');

    if (playerItemsOnScale.length === 0 && unboughtItemsOnScale.length > 0) {
      state.showToast('Purchase delivery from customer before selling their scrap!');
      return;
    }

    const summary = calculateScaleSummary(state.items, state.marketMultipliers);
    const sortedBonusApplied = playerItemsOnScale.some((i) => i.sortedBonus);
    const hasHotSurgeSale = playerItemsOnScale.some(
      (i) => (state.marketMultipliers[i.grade] ?? 1) >= 1.12
    );
    const xpEarned = Math.max(5, Math.round(summary.playerWeightKg * 2));
    const repGain = Math.max(1, Math.round(playerItemsOnScale.length * 0.8));

    audioEngine.playCashRegister();
    haptic(hasHotSurgeSale ? 42 : 32);

    const remaining = state.items.filter(
      (i) => !(i.zone === 'scale' && i.owner !== 'customer_offer')
    );
    const nextSalesCount = state.totalSalesCount + 1;

    // Attribute revenue from any vehicle-salvaged parts back to vehicle ledger & activeVehicle
    const partRevenueByVehicle: Record<string, number> = {};
    // Parts, crushed cubes and separated crusher output all count toward the car deal.
    for (const soldItem of playerItemsOnScale) {
      const vid =
        soldItem.partMeta?.vehicleId ?? soldItem.crushedShellMeta?.vehicleId ?? soldItem.sourceVehicleId;
      if (vid) {
        const val = computeEffectiveItemResaleValue(
          soldItem.grade,
          soldItem.weightKg,
          state.marketMultipliers,
          {
            sortedBonus: soldItem.sortedBonus,
            ownerSorted: soldItem.ownerSorted,
            contaminationRate: soldItem.contaminationRate ?? 0,
            contaminationType: soldItem.contaminationType ?? 'none',
            partConditionPct: soldItem.partMeta?.conditionPct ?? soldItem.partConditionPct,
            compressionQualityPct: soldItem.crushedShellMeta?.compressionQualityPct,
            wireCondition: soldItem.wireCondition,
          }
        );
        partRevenueByVehicle[vid] = (partRevenueByVehicle[vid] ?? 0) + val;
      }
    }

    const updatedActiveVehicle =
      state.activeVehicle && partRevenueByVehicle[state.activeVehicle.id]
        ? {
            ...state.activeVehicle,
            revenueEarnedFromParts:
              Math.round(
                (state.activeVehicle.revenueEarnedFromParts +
                  partRevenueByVehicle[state.activeVehicle.id]) *
                  100
              ) / 100,
          }
        : state.activeVehicle;

    const updatedVehicleHistory = state.vehicleHistory.map((rec) => {
      const addRev = partRevenueByVehicle[rec.vehicleId];
      if (!addRev) return rec;
      const nextRev = Math.round((rec.revenueFromSoldParts + addRev) * 100) / 100;
      return {
        ...rec,
        revenueFromSoldParts: nextRev,
        realizedProfit:
          Math.round(
            (nextRev -
              rec.purchasePrice -
              rec.dismantlingExpenses -
              rec.disposalExpenses -
              (rec.crushingExpenses ?? 0)) *
              100
          ) / 100,
      };
    });

    const marketingLv = state.upgrades.yard_marketing ?? 0;
    // Yard expansions earned through the Yard Rank ladder lift the contract
    // bonus and the scale payout, so the yard's growth is felt in the numbers.
    const yardExpansion = expansionTotals(state.yardRank.totalStars);
    const contractEval = applySaleToContracts(
      state.contracts,
      playerItemsOnScale,
      state.marketMultipliers,
      marketingLv,
      yardExpansion.contractPct
    );
    const basePayout = summary.estimatedValue + contractEval.bonusCash;
    // Career rank bonus: every level earned so far adds a small, capped uplift
    // so the XP the yard has accumulated actually pays dividends.
    const careerBonusPct = getCareerProgress(state.xp).payoutBonusPct;
    const careerBonus = basePayout * careerBonusPct;
    const expansionBonus = basePayout * (yardExpansion.scalePct / 100);
    // Legacy levels (prestige) add a permanent cut to every scale payout.
    const legacyBonus = basePayout * legacySalePct(state.prestige.level);
    // Difficulty payout is sale-side only: a named line on basePayout (which
    // includes contract bonus cash), never on item resale value, so customer
    // ask/floor prices are untouched. Negative on Hard/Baron.
    const difficultyBonus = difficultyPayoutBonus(basePayout, state.difficulty);
    // Today's challenge pays a premium on its boosted grades until it is claimed.
    const challengeActive = challengeIsOpen(
      state.dailyChallenge,
      state.dailyChallengeMeta,
      challengeDateKey(state.dailyChallenge, localDateKey(new Date()), state.shiftEndedDay === null)
    );
    const challengeBonus =
      challengeActive && state.dailyChallenge
        ? playerItemsOnScale.reduce((acc, it) => {
            const pct = challengeBoostPctFor(state.dailyChallenge, it.grade);
            if (pct <= 0) return acc;
            return (
              acc +
              computeEffectiveItemResaleValue(it.grade, it.weightKg, state.marketMultipliers, {
                sortedBonus: it.sortedBonus,
          ownerSorted: it.ownerSorted,
                contaminationRate: it.contaminationRate ?? 0,
                contaminationType: it.contaminationType ?? 'none',
                partConditionPct: it.partMeta?.conditionPct ?? it.partConditionPct,
                compressionQualityPct: it.crushedShellMeta?.compressionQualityPct,
                wireCondition: it.wireCondition,
              }) *
                pct
            );
          }, 0)
        : 0;
    const totalPayout =
      Math.round(
        (basePayout + careerBonus + expansionBonus + legacyBonus + challengeBonus + difficultyBonus) * 100
      ) / 100;
    const finalRepGain =
      Math.round(repGain * (1 + marketingLv * 0.25)) + contractEval.bonusRep;

    const nextXp = state.xp + awardXp(xpEarned + contractEval.completedTitles.length * 40, state.difficulty);
    const promotion = detectPromotion(state.xp, nextXp);

    if (contractEval.completedTitles.length > 0) {
      audioEngine.playContractComplete();
      haptic(52);
      setTimeout(() => haptic(34), 120);
    } else if (hasHotSurgeSale) {
      audioEngine.playHotSaleChime();
    }
    // Bigger sales throw more cash confetti (JuiceLayer adds the banner + sound).
    emitParticles('cash', [SCALE_ZONE.center[0], 0.45, SCALE_ZONE.center[2]], 16 + bigSaleTier(totalPayout) * 12);

    set({
      cash: Math.round((state.cash + totalPayout) * 100) / 100,
      xp: nextXp,
      reputation: state.reputation + finalRepGain,
      totalKgSold: Math.round((state.totalKgSold + summary.playerWeightKg) * 10) / 10,
      totalSalesCount: nextSalesCount,
      lifetimeStats: bumpLifetime(addSoldKg(state.lifetimeStats, playerItemsOnScale), {
        millContractsDone: contractEval.completedTitles.length,
      }),
      items: remaining,
      activeVehicle: updatedActiveVehicle,
      vehicleHistory: updatedVehicleHistory,
      contracts: contractEval.updatedContracts,
      dailyStats: {
        ...state.dailyStats,
        grossSales: Math.round((state.dailyStats.grossSales + totalPayout) * 100) / 100,
        itemsSoldCount: state.dailyStats.itemsSoldCount + summary.playerCount,
        kgSold: Math.round((state.dailyStats.kgSold + summary.playerWeightKg) * 10) / 10,
        contractsCompleted:
          state.dailyStats.contractsCompleted + contractEval.completedTitles.length,
        // Day Card: biggest single scale payout this shift (true payout,
        // bonuses included, exactly what hit the cash drawer).
        ...(totalPayout > (state.dailyStats.bestSalePayout ?? 0)
          ? {
              bestSalePayout: totalPayout,
              bestSaleKg: Math.round(summary.playerWeightKg * 10) / 10,
              bestSaleCount: summary.playerCount,
            }
          : {}),
      },
      lastSaleReceipt: {
        id: nextSalesCount,
        count: summary.playerCount,
        weightKg: summary.playerWeightKg,
        payout: totalPayout,
        sortedBonusApplied,
      },
    });

    get().tickMarketPrices();
    if (promotion.rankedUp) {
      get().showToast(
        `PROMOTED — ${promotion.progress.rank.title}! +$${totalPayout.toFixed(2)}`,
        'reward'
      );
    } else if (promotion.leveledUp) {
      get().showToast(
        `Career Level ${promotion.progress.level}! Sale paid +$${totalPayout.toFixed(2)}`,
        'reward'
      );
    } else if (contractEval.completedTitles.length > 0) {
      get().showToast(`Sold + Contract Complete! +$${totalPayout.toFixed(2)}`, 'reward');
    } else if (hasHotSurgeSale) {
      get().showToast(
        `Sold ${summary.playerCount} item(s) at HOT DEMAND for +$${totalPayout.toFixed(2)}`,
        'reward'
      );
    } else if (Math.abs(difficultyBonus) > 0.01) {
      get().showToast(
        `Sold ${summary.playerCount} item(s) for +$${totalPayout.toFixed(2)} (incl. ${difficultyBonus >= 0 ? '+' : '-'}$${Math.abs(difficultyBonus).toFixed(2)} ${difficultyDef(state.difficulty).name} difficulty)`
      );
    } else if (legacyBonus + challengeBonus > 0.01) {
      get().showToast(
        `Sold ${summary.playerCount} item(s) for +$${totalPayout.toFixed(2)} (incl. +$${(legacyBonus + challengeBonus).toFixed(2)} legacy bonus)`
      );
    } else if (careerBonus > 0.01) {
      get().showToast(
        `Sold ${summary.playerCount} item(s) for +$${totalPayout.toFixed(2)} (incl. +$${careerBonus.toFixed(2)} career bonus)`
      );
    } else {
      get().showToast(
        `Sold ${summary.playerCount} item(s) for +$${totalPayout.toFixed(2)}`
      );
    }
    scheduleAutosave(get);
  },

  clearScaleToYard: () => {
    const state = get();
    const onScale = state.items.filter((i) => i.zone === 'scale');
    if (onScale.length === 0) {
      state.showToast('Scale deck is already clear');
      return;
    }
    audioEngine.playMetalClank();
    let offset = 0;
    set({
      items: state.items.map((item) => {
        if (item.zone !== 'scale') return item;
        offset += 1;
        const angle = offset * 0.9;
        return {
          ...item,
          zone: item.owner === 'customer_offer' ? 'receiving' : 'yard',
          position: [
            Math.round((-2.4 + Math.cos(angle) * 0.9) * 100) / 100,
            0.16,
            Math.round((-1.5 + Math.sin(angle) * 0.9) * 100) / 100,
          ],
        };
      }),
    });
    state.showToast('Moved scale load back to yard apron');
    scheduleAutosave(get);
  },

  spawnGateDropoff: (forcedPersonality) => {
    const state = get();
    if (state.activeCustomer) {
      state.showToast(`${state.activeCustomer.name} is already at the receiving pad!`);
      return;
    }
    if (state.items.length >= YARD_ITEM_CAP) {
      state.showToast(YARD_FULL_TOAST);
      return;
    }

    const { customer, worldItems } = generateCustomerDelivery(
      state.dayNumber,
      state.reputation,
      state.marketMultipliers,
      forcedPersonality,
      state.customerMemory
    );

    audioEngine.playGateBell();
    haptic(22);

    // Calling a customer must not advance the calendar: only END SHIFT does.
    set({
      activeCustomer: customer,
      items: [...state.items, ...worldItems],
    });

    get().tickMarketPrices();
    state.showToast(`${customer.name} (${customer.personalityLabel}) arriving at Gate!`);
    scheduleAutosave(get);
  },

  tickCustomerWalk: (dt) => {
    const c = get().activeCustomer;
    if (!c) return;

    if (c.status === 'arriving') {
      const dx = CUSTOMER_WAIT_POS[0] - c.position[0];
      const dz = CUSTOMER_WAIT_POS[2] - c.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.12) {
        set({
          activeCustomer: {
            ...c,
            status: 'waiting',
            position: [...CUSTOMER_WAIT_POS],
            rotationY: Math.atan2(dx, dz),
          },
        });
        return;
      }
      const step = Math.min(dist, 2.3 * dt);
      const nx = c.position[0] + (dx / dist) * step;
      const nz = c.position[2] + (dz / dist) * step;
      set({
        activeCustomer: {
          ...c,
          position: [nx, 0, nz],
          rotationY: Math.atan2(dx, dz),
        },
      });
    } else if (c.status === 'leaving_sold' || c.status === 'leaving_rejected') {
      const dx = CUSTOMER_SPAWN_POS[0] - c.position[0];
      const dz = CUSTOMER_SPAWN_POS[2] - c.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.2) {
        set({ activeCustomer: null });
        scheduleAutosave(get);
        return;
      }
      const step = Math.min(dist, 2.5 * dt);
      const nx = c.position[0] + (dx / dist) * step;
      const nz = c.position[2] + (dz / dist) * step;
      set({
        activeCustomer: {
          ...c,
          position: [nx, 0, nz],
          rotationY: Math.atan2(dx, dz),
        },
      });
    }
  },

  inspectWithMagnet: (itemId) => {
    const state = get();
    const worldItem = state.items.find((i) => i.id === itemId);
    if (!worldItem) return null;

    const customer = state.activeCustomer;
    const customerSpec = customer?.items.find((s) => s.itemId === itemId);

    let magnetic = false;
    let message = '';

    if (customerSpec) {
      state.markGuideFlag('magnet_tested');
      const fb = getMagnetInspectionFeedback(customerSpec);
      magnetic = fb.magnetic;
      message = fb.label;

      set({
        activeCustomer: customer
          ? {
              ...customer,
              items: customer.items.map((spec) =>
                spec.itemId === itemId
                  ? {
                      ...spec,
                      magnetChecked: true,
                      magnetResult: magnetic ? 'magnetic' : 'non_magnetic',
                    }
                  : spec
              ),
            }
          : null,
        magnetPulseAt: Date.now(),
        lastInspection: {
          itemId,
          kind: 'magnet',
          magnetic,
          message,
        },
      });
    } else {
      magnetic = isItemMagnetic(
        worldItem.grade,
        worldItem.contaminationType ?? 'none'
      );
      message = magnetic
        ? `MAGNET SNAP — Ferrous (${MATERIAL_REGISTRY[worldItem.grade].shortLabel})`
        : `NO MAGNETIC PULL — Non-Ferrous (${MATERIAL_REGISTRY[worldItem.grade].shortLabel})`;
      set({
        magnetPulseAt: Date.now(),
        lastInspection: {
          itemId,
          kind: 'magnet',
          magnetic,
          message,
        },
      });
    }

    if (magnetic) {
      audioEngine.playMagnetSnap();
      haptic(28);
    } else {
      audioEngine.playMagnetClear();
      haptic(10);
    }

    state.showToast(message);
    return { magnetic, message };
  },

  inspectVisual: (itemId) => {
    const state = get();
    const worldItem = state.items.find((i) => i.id === itemId);
    if (!worldItem) return null;

    audioEngine.playInspectTick();
    haptic(12);

    const customer = state.activeCustomer;
    const spec = customer?.items.find((s) => s.itemId === itemId);
    let finding = '';

    if (spec && customer) {
      finding = buildVisualFinding(spec);
      set({
        activeCustomer: {
          ...customer,
          items: customer.items.map((entry) =>
            entry.itemId === itemId
              ? {
                  ...entry,
                  visualChecked: true,
                  visualFinding: finding,
                }
              : entry
          ),
        },
        lastInspection: {
          itemId,
          kind: 'visual',
          message: finding,
        },
      });
    } else if (worldItem.grade === 'insulated_copper_wire') {
      const cond = worldItem.wireCondition ?? 'mixed_wire';
      const wSpec = WIRE_CONDITION_SPECS[cond];
      finding = `${wSpec.label} (${worldItem.weightKg.toFixed(1)} kg) — ${wSpec.shortHint}`;
      set({
        lastInspection: {
          itemId,
          kind: 'visual',
          message: finding,
        },
      });
    } else if (worldItem.ingotMeta) {
      const im = worldItem.ingotMeta;
      finding = `${im.qualityGrade} (${im.purityPct.toFixed(1)}% purity) · ${im.ingotWeightKg.toFixed(2)} kg from ${im.sourceMaterialLabel} [Batch ${im.batchId}]`;
      set({
        lastInspection: {
          itemId,
          kind: 'visual',
          message: finding,
        },
      });
    } else {
      const def = MATERIAL_REGISTRY[worldItem.grade];
      const contam = Math.round((worldItem.contaminationRate ?? 0) * 100);
      finding =
        contam > 0
          ? `${def.name} (${worldItem.weightKg.toFixed(1)} kg) — ~${contam}% residue/coating`
          : `Clean ${def.name} (${worldItem.weightKg.toFixed(1)} kg)`;
      set({
        lastInspection: {
          itemId,
          kind: 'visual',
          message: finding,
        },
      });
    }

    state.showToast(finding);
    return finding;
  },

  submitCustomerOffer: (offer) => {
    const state = get();
    const customer = state.activeCustomer;
    if (!customer || (customer.status !== 'waiting' && customer.status !== 'arriving')) {
      return;
    }

    if (offer > state.cash) {
      state.showToast(`Not enough cash! You have $${state.cash.toFixed(2)}`);
      return;
    }

    const evalResult = evaluateCustomerOffer(customer, offer);

    if (evalResult.outcome === 'accepted' && evalResult.finalPrice !== undefined) {
      const finalPrice = evalResult.finalPrice;
      audioEngine.playCashRegister();
      haptic(30);

      const record = buildPurchaseRecord(
        state.dayNumber,
        customer,
        finalPrice,
        'purchased'
      );

      set({
        cash: Math.round((state.cash - finalPrice) * 100) / 100,
        xp: state.xp + awardXp(12, state.difficulty),
        reputation: state.reputation + 2,
        negotiationModalOpen: false,
        items: state.items.map((item) =>
          item.deliveryLotId === customer.id
            ? {
                ...item,
                owner: 'player',
                zone: item.zone === 'scale' ? 'scale' : 'yard',
              }
            : item
        ),
        activeCustomer: {
          ...customer,
          status: 'leaving_sold',
          dialogue: evalResult.dialogue,
        },
        purchaseHistory: [record, ...state.purchaseHistory].slice(0, 40),
        customerMemory: applyCustomerOutcome(
          state.customerMemory,
          customerDealInput(customer),
          'purchased',
          finalPrice,
          state.dayNumber
        ),
        lifetimeStats: bumpLifetime(state.lifetimeStats, { lotsBought: 1 }),
        dailyStats: {
          ...state.dailyStats,
          scrapPurchases:
            Math.round((state.dailyStats.scrapPurchases + finalPrice) * 100) / 100,
        },
      });

      state.showToast(`Purchased ${customer.deliveryLabel} for -$${finalPrice.toFixed(2)}`);
      rollLedgerFind(get, set, 'customer');
      scheduleAutosave(get);
      return;
    }

    if (evalResult.outcome === 'counter' && evalResult.counterPrice !== undefined) {
      audioEngine.playInspectTick();
      set({
        activeCustomer: {
          ...customer,
          round: evalResult.nextRound,
          patience: evalResult.nextPatience,
          lastPlayerOffer: offer,
          currentCounterPrice: evalResult.counterPrice,
          dialogue: evalResult.dialogue,
        },
      });
      scheduleAutosave(get);
      return;
    }

    audioEngine.playDealRejected();
    haptic(25);
    const heldBelongsToLot = state.items.some(
      (i) => i.id === state.heldItemId && i.deliveryLotId === customer.id
    );
    const record = buildPurchaseRecord(state.dayNumber, customer, 0, 'rejected');

    set({
      heldItemId: heldBelongsToLot ? null : state.heldItemId,
      negotiationModalOpen: false,
      items: state.items.filter((i) => i.deliveryLotId !== customer.id),
      activeCustomer: {
        ...customer,
        status: 'leaving_rejected',
        dialogue: evalResult.dialogue,
      },
      purchaseHistory: [record, ...state.purchaseHistory].slice(0, 40),
      customerMemory: applyCustomerOutcome(
        state.customerMemory,
        customerDealInput(customer),
        'rejected',
        0,
        state.dayNumber
      ),
    });

    state.showToast(`${customer.name} packed up and left.`);
    scheduleAutosave(get);
  },

  acceptCustomerAsking: () => {
    const customer = get().activeCustomer;
    if (!customer) return;
    const price = customer.currentCounterPrice ?? customer.askingPrice;
    get().submitCustomerOffer(price);
  },

  declineCustomer: () => {
    const state = get();
    const customer = state.activeCustomer;
    if (!customer) return;

    audioEngine.playDealRejected();
    const heldBelongsToLot = state.items.some(
      (i) => i.id === state.heldItemId && i.deliveryLotId === customer.id
    );
    const record = buildPurchaseRecord(state.dayNumber, customer, 0, 'rejected');

    set({
      heldItemId: heldBelongsToLot ? null : state.heldItemId,
      negotiationModalOpen: false,
      items: state.items.filter((i) => i.deliveryLotId !== customer.id),
      activeCustomer: {
        ...customer,
        status: 'leaving_rejected',
        dialogue: `"Fair enough. Maybe next time."`,
      },
      purchaseHistory: [record, ...state.purchaseHistory].slice(0, 40),
      customerMemory: applyCustomerOutcome(
        state.customerMemory,
        customerDealInput(customer),
        'rejected',
        0,
        state.dayNumber
      ),
    });

    state.showToast(`Declined ${customer.name}'s delivery`);
    scheduleAutosave(get);
  },

  tickMarketPrices: () => {
    const current = get().marketMultipliers;
    const next: Record<MetalGradeId, number> = { ...current };
    for (const def of MATERIAL_LIST) {
      // Zero-mean walk: acting must not ratchet prices upward. Clamp matches
      // forecast-apply / save-load (0.75..1.48).
      const delta = (Math.random() - 0.5) * 0.14;
      const clamped = Math.max(0.75, Math.min(1.48, current[def.id] + delta));
      next[def.id] = Math.round(clamped * 100) / 100;
    }
    set({ marketMultipliers: next });
  },

  // --- Phase 2B: Wire-Stripping Workstation ---

  loadWireIntoStripper: (explicitItemId) => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.loadedWire) {
      state.showToast('Feed chute already holds wire — run or unload it first');
      return false;
    }
    if (ws.status === 'estop') {
      state.showToast('Reset E-STOP before loading wire');
      return false;
    }

    const targetId = explicitItemId ?? state.heldItemId;
    if (!targetId) {
      state.showToast('Carry insulated copper wire to the feed chute first');
      return false;
    }

    const item = state.items.find((i) => i.id === targetId);
    if (!item) return false;

    if (item.owner === 'customer_offer') {
      state.showToast('Purchase this wire from the customer before processing it!');
      return false;
    }

    const validation = isValidWireInput(item.grade, item.contaminationType);
    if (!validation.valid) {
      audioEngine.playDealRejected();
      state.showToast(validation.reason ?? 'Invalid material for wire stripper');
      return false;
    }

    const wireCondition: WireCondition = item.wireCondition ?? 'mixed_wire';
    audioEngine.playMetalClank();
    haptic(16);

    set({
      heldItemId: state.heldItemId === item.id ? null : state.heldItemId,
      items: state.items.filter((i) => i.id !== item.id),
      wireStripper: {
        ...ws,
        loadedWire: {
          itemId: item.id,
          sourceVehicleId: item.partMeta?.vehicleId ?? item.sourceVehicleId,
          wireCondition,
          weightKg: item.weightKg,
          contaminationRate: item.contaminationRate ?? 0,
          contaminationType: item.contaminationType ?? 'none',
        },
        progress: 0,
        jamClearedCount: 0,
        jamReason: null,
      },
    });

    const wSpec = WIRE_CONDITION_SPECS[wireCondition];
    lastWireLoadAt = Date.now();
    state.showToast(`Loaded ${wSpec.label} (${item.weightKg.toFixed(1)} kg) into chute`);
    scheduleAutosave(get);
    return true;
  },

  unloadWireFromStripper: () => {
    const state = get();
    const ws = state.wireStripper;
    if (!ws.loadedWire) return;
    // "Unload Spool" appears where LOAD WIRE was: a double tap (or a tap that
    // lands on a slow frame) must not eject the spool that was just loaded.
    if (Date.now() - lastWireLoadAt < 900) return;
    if (ws.status === 'running') {
      state.showToast('Stop the machine before unloading wire');
      return;
    }
    if (ws.progress > 0.05) {
      state.showToast('Wire is already partially stripped — finish feeding or clear jam');
      return;
    }

    const returnedItem: ScrapItemState = {
      id: ws.loadedWire.itemId,
      grade: 'insulated_copper_wire',
      weightKg: ws.loadedWire.weightKg,
      position: [WIRE_STRIPPER_POS[0] + 1.9, 0.16, WIRE_STRIPPER_POS[2]],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: ws.loadedWire.contaminationRate,
      contaminationType: ws.loadedWire.contaminationType,
      wireCondition: ws.loadedWire.wireCondition,
    };

    audioEngine.playPickup();
    set({
      items: [...state.items, returnedItem],
      wireStripper: {
        ...ws,
        loadedWire: null,
        progress: 0,
        jamClearedCount: 0,
        jamReason: null,
      },
    });
    state.showToast('Removed wire spool back onto work apron');
    scheduleAutosave(get);
  },

  setStripperBlade: (setting) => {
    const state = get();
    if (state.wireStripper.status === 'running') {
      state.showToast('Stop machine before adjusting blade gap');
      return;
    }
    audioEngine.playWheelClick();
    haptic(8);
    set({
      wireStripper: {
        ...state.wireStripper,
        bladeSetting: setting,
      },
    });
    scheduleAutosave(get);
  },

  cycleStripperBlade: () => {
    const cur = get().wireStripper.bladeSetting;
    const next = (cur >= 5 ? 1 : cur + 1) as 1 | 2 | 3 | 4 | 5;
    get().setStripperBlade(next);
    get().showToast(`Stripper Blade Gap set to ${next}/5`);
  },

  setStripperSpeed: (speed) => {
    const state = get();
    audioEngine.playWheelClick();
    set({
      wireStripper: {
        ...state.wireStripper,
        feedSpeed: speed,
      },
    });
    scheduleAutosave(get);
  },

  startWireStripper: () => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.status === 'estop') {
      state.showToast('E-STOP engaged — release E-STOP first');
      return false;
    }
    if (ws.status === 'jammed') {
      state.showToast('Roller jammed — clear jam before restarting');
      return false;
    }
    if (!ws.loadedWire) {
      state.showToast('Load insulated copper wire into the intake chute first');
      return false;
    }

    const preview = calculateStrippingOutcome(
      ws.loadedWire,
      ws.bladeSetting,
      ws.feedSpeed,
      ws.conditionPct,
      specializationEffects(state.specialization).stripYieldPct
    );
    const powerCost = applyCost(preview.powerCost, state.difficulty);
    if (state.cash < powerCost && ws.progress === 0) {
      state.showToast(`Need $${powerCost.toFixed(2)} for electricity`);
      return false;
    }

    audioEngine.playStripperStart();
    haptic(20);

    set({
      wireStripper: {
        ...ws,
        status: 'running',
        jamReason: null,
      },
    });
    return true;
  },

  stopWireStripper: () => {
    const state = get();
    if (state.wireStripper.status !== 'running') return;
    audioEngine.playStripperStop();
    set({
      wireStripper: {
        ...state.wireStripper,
        status: 'idle',
      },
    });
    scheduleAutosave(get);
  },

  triggerWireStripperEStop: () => {
    const state = get();
    audioEngine.playEStop();
    haptic(40);
    set({
      wireStripper: {
        ...state.wireStripper,
        status: 'estop',
      },
    });
    state.showToast('EMERGENCY STOP ENGAGED');
    scheduleAutosave(get);
  },

  resetWireStripperEStop: () => {
    const state = get();
    if (state.wireStripper.status !== 'estop') return;
    audioEngine.playWheelClick();
    set({
      wireStripper: {
        ...state.wireStripper,
        status: state.wireStripper.jamReason ? 'jammed' : 'idle',
      },
    });
    state.showToast('E-STOP reset — machine safe');
    scheduleAutosave(get);
  },

  clearWireStripperJam: () => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.status !== 'jammed') return;
    audioEngine.playMetalClank();
    haptic(18);
    set({
      wireStripper: {
        ...ws,
        status: 'idle',
        jamClearedCount: ws.jamClearedCount + 1,
        jamReason: null,
      },
    });
    state.showToast('Feed jam cleared — adjust blade/speed if needed & Start');
    scheduleAutosave(get);
  },

  tickWireStripper: (dt) => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.status !== 'running' || !ws.loadedWire) return;

    const stripSpec = specializationEffects(state.specialization);
    const outcome = calculateStrippingOutcome(
      ws.loadedWire,
      ws.bladeSetting,
      ws.feedSpeed,
      ws.conditionPct,
      stripSpec.stripYieldPct
    );
    const speedMult =
      (1 + (state.upgrades.stripper_motor ?? 0) * 0.25) * (1 + stripSpec.stripSpeedPct / 100);
    const deltaProgress = (dt * speedMult) / Math.max(1.5, outcome.durationSec);
    const nextProgress = Math.min(1, ws.progress + deltaProgress);

    // Trigger deterministic jam once if settings mismatch or reckless speed
    if (
      ws.jamClearedCount === 0 &&
      outcome.willJamAtProgress !== null &&
      nextProgress >= outcome.willJamAtProgress
    ) {
      audioEngine.playJamAlarm();
      haptic(38);
      set({
        wireStripper: {
          ...ws,
          status: 'jammed',
          progress: outcome.willJamAtProgress,
          jamReason: outcome.jamReason ?? 'Roller feed jam — clear chute!',
          conditionPct: Math.max(15, Math.round((ws.conditionPct - 2) * 10) / 10),
        },
      });
      state.showToast('MACHINE JAM! Clear rollers & check blade gap');
      scheduleAutosave(get);
      return;
    }

    if (nextProgress >= 1) {
      audioEngine.playStripperComplete();
      emitParticles('sparks', [WIRE_STRIPPER_POS[0], 0.9, WIRE_STRIPPER_POS[2]], 10);
      haptic(25);

      const newCopper =
        Math.round((ws.uncollectedCopperKg + outcome.copperKg) * 100) / 100;
      const newIns =
        Math.round((ws.uncollectedInsulationKg + outcome.insulationKg) * 100) / 100;
      // A catch tray can be attributed to one vehicle only while all of its
      // contributing wire batches share that source. Mixed/legacy batches
      // deliberately lose attribution rather than charging revenue to the
      // wrong vehicle.
      const copperSourceVehicleId =
        ws.uncollectedCopperKg > 0
          ? ws.uncollectedCopperSourceVehicleId === ws.loadedWire.sourceVehicleId
            ? ws.uncollectedCopperSourceVehicleId ?? null
            : null
          : ws.loadedWire.sourceVehicleId ?? null;
      const insulationSourceVehicleId =
        ws.uncollectedInsulationKg > 0
          ? ws.uncollectedInsulationSourceVehicleId === ws.loadedWire.sourceVehicleId
            ? ws.uncollectedInsulationSourceVehicleId ?? null
            : null
          : ws.loadedWire.sourceVehicleId ?? null;
      const wearLoss = Math.max(0.4, ws.loadedWire.weightKg * 0.25);
      const powerCost = applyCost(outcome.powerCost, state.difficulty);

      set({
        cash: Math.max(0, Math.round((state.cash - powerCost) * 100) / 100),
        xp: state.xp + awardXp(Math.max(6, Math.round(outcome.copperKg * 4)), state.difficulty),
        dailyStats: {
          ...state.dailyStats,
          operatingExpenses:
            Math.round((state.dailyStats.operatingExpenses + powerCost) * 100) / 100,
          stripperCycles: (state.dailyStats.stripperCycles ?? 0) + 1,
          stripperKg:
            Math.round(((state.dailyStats.stripperKg ?? 0) + outcome.copperKg) * 10) / 10,
        },
        wireStripper: {
          ...ws,
          status: 'idle',
          loadedWire: null,
          progress: 0,
          jamClearedCount: 0,
          jamReason: null,
          conditionPct: Math.max(15, Math.round((ws.conditionPct - wearLoss) * 10) / 10),
          uncollectedCopperKg: newCopper,
          uncollectedInsulationKg: newIns,
          uncollectedCopperSourceVehicleId: copperSourceVehicleId,
          uncollectedInsulationSourceVehicleId: insulationSourceVehicleId,
          totalProcessedKg:
            Math.round((ws.totalProcessedKg + ws.loadedWire.weightKg) * 10) / 10,
          totalPowerCostPaid:
            Math.round((ws.totalPowerCostPaid + powerCost) * 100) / 100,
        },
      });

      state.showToast(
        `Stripped +${outcome.copperKg.toFixed(1)} kg Bare Copper (-$${powerCost.toFixed(2)} power)`
      );
      scheduleAutosave(get);
      return;
    }

    set({
      wireStripper: {
        ...ws,
        progress: nextProgress,
      },
    });
  },

  collectStrippedCopper: () => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.uncollectedCopperKg <= 0.05) {
      state.showToast('Copper catch tray is empty');
      return false;
    }
    if (state.heldItemId) {
      state.showToast('Hands full — drop current item first');
      return false;
    }

    // Yield bonuses are applied during the mass-balanced stripping cycle.
    // Collection only rounds the already-recovered copper; it must not mint mass.
    const weightKg = Math.round(ws.uncollectedCopperKg * 100) / 100;
    const newItem: ScrapItemState = {
      id: nextItemId('bare_cu'),
      grade: 'bare_bright_copper',
      weightKg,
      position: [WIRE_STRIPPER_POS[0] + 1.9, 0.25, WIRE_STRIPPER_POS[2] + 0.3],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: 0,
      contaminationType: 'none',
      ...(ws.uncollectedCopperSourceVehicleId
        ? { sourceVehicleId: ws.uncollectedCopperSourceVehicleId }
        : {}),
    };

    audioEngine.playPickup();
    haptic(16);

    set({
      equippedTool: 'hands',
      heldItemId: newItem.id,
      items: [...state.items, newItem],
      wireStripper: {
        ...ws,
        uncollectedCopperKg: 0,
        uncollectedCopperSourceVehicleId: null,
      },
    });
    state.showToast(`Collected ${weightKg.toFixed(1)} kg Bare Bright Copper!`);
    rollMachineFind(get, set, 'stripper');
    scheduleAutosave(get);
    return true;
  },

  collectStrippedInsulation: () => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.uncollectedInsulationKg <= 0.05) {
      state.showToast('Insulation waste bin is empty');
      return false;
    }
    if (state.heldItemId) {
      state.showToast('Hands full — drop current item first');
      return false;
    }

    const weightKg = Math.round(ws.uncollectedInsulationKg * 100) / 100;
    const newItem: ScrapItemState = {
      id: nextItemId('pvc_waste'),
      grade: 'insulation_waste',
      weightKg,
      position: [WIRE_STRIPPER_POS[0] + 1.9, 0.2, WIRE_STRIPPER_POS[2] - 0.3],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: 0,
      contaminationType: 'none',
      ...(ws.uncollectedInsulationSourceVehicleId
        ? { sourceVehicleId: ws.uncollectedInsulationSourceVehicleId }
        : {}),
    };

    audioEngine.playPickup();
    haptic(14);

    set({
      equippedTool: 'hands',
      heldItemId: newItem.id,
      items: [...state.items, newItem],
      wireStripper: {
        ...ws,
        uncollectedInsulationKg: 0,
        uncollectedInsulationSourceVehicleId: null,
      },
    });
    state.showToast(`Collected ${weightKg.toFixed(1)} kg Stripped PVC Insulation`);
    scheduleAutosave(get);
    return true;
  },

  serviceWireStripper: () => {
    const state = get();
    const ws = state.wireStripper;
    if (ws.conditionPct >= 95) {
      state.showToast('Blades & rollers are already sharp');
      return false;
    }
    const cost = applyCost(20, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost.toFixed(2)} to replace worn stripper blades`);
      return false;
    }
    audioEngine.playWheelClick();
    set({
      cash: Math.round((state.cash - cost) * 100) / 100,
      dailyStats: withOpex(state.dailyStats, cost),
      wireStripper: {
        ...ws,
        conditionPct: 100,
      },
    });
    state.showToast(`Serviced stripper blades & oiled rollers (-$${cost.toFixed(2)})`);
    scheduleAutosave(get);
    return true;
  },

  // --- Phase 2C: Hydraulic Scrap Baler ---

  toggleBalerDoor: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset Baler E-STOP before operating chamber door');
      return false;
    }
    if (hb.doorLocked) {
      state.showToast('Unlock mechanical door latch before opening chamber door');
      return false;
    }
    if (hb.ramPhase !== 'retracted' && hb.ramPhase !== 'compressed') {
      state.showToast('Wait until hydraulic ram finishes moving');
      return false;
    }
    if (hb.ramPosition > 0.05) {
      state.showToast('Retract hydraulic ram before opening loading door');
      return false;
    }

    const nextDoor = hb.doorState === 'open' ? 'closed' : 'open';
    audioEngine.playDoorLatch(nextDoor === 'closed');
    haptic(16);

    set({
      hydraulicBaler: {
        ...hb,
        doorState: nextDoor,
        faultState:
          hb.faultState === 'door_interlock' && nextDoor === 'closed'
            ? 'none'
            : hb.faultState,
        faultReason:
          hb.faultState === 'door_interlock' && nextDoor === 'closed'
            ? null
            : hb.faultReason,
      },
    });
    state.showToast(
      nextDoor === 'open' ? 'Baler loading door OPEN' : 'Baler loading door CLOSED — engage lock'
    );
    scheduleAutosave(get);
    return true;
  },

  toggleBalerDoorLock: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset E-STOP before toggling door lock');
      return false;
    }
    if (!hb.doorLocked && hb.doorState !== 'closed') {
      state.showToast('Close loading door completely before engaging latch lock!');
      return false;
    }
    if (hb.doorLocked && (hb.ramPhase === 'extending' || hb.ramPhase === 'retracting')) {
      state.showToast('Safety interlock: cannot unlock door while ram is cycling!');
      return false;
    }
    if (hb.doorLocked && hb.ramPosition > 0.05) {
      state.showToast('Retract ram fully before unlocking chamber door');
      return false;
    }

    const nextLocked = !hb.doorLocked;
    audioEngine.playDoorLatch(nextLocked);
    haptic(20);

    set({
      hydraulicBaler: {
        ...hb,
        doorLocked: nextLocked,
        faultState:
          nextLocked && hb.faultState === 'door_interlock' ? 'none' : hb.faultState,
        faultReason:
          nextLocked && hb.faultState === 'door_interlock' ? null : hb.faultReason,
      },
    });
    state.showToast(
      nextLocked ? 'Chamber door LOCKED — safety interlock armed' : 'Chamber door UNLOCKED'
    );
    scheduleAutosave(get);
    return true;
  },

  loadScrapIntoBaler: (explicitItemId) => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset Baler E-STOP before loading');
      return false;
    }
    if (hb.uncollectedBale) {
      state.showToast('Discharge & collect finished bale before loading new scrap');
      return false;
    }
    if (hb.doorState !== 'open' || hb.doorLocked) {
      state.showToast('Unlock and OPEN the loading door first');
      return false;
    }
    if (hb.ramPhase !== 'retracted' || hb.ramPosition > 0.05) {
      state.showToast('Retract hydraulic ram before loading');
      return false;
    }

    const targetId = explicitItemId ?? state.heldItemId;
    if (!targetId) {
      state.showToast('Carry Aluminum Cans or Aluminum Sheet to the baler chamber');
      return false;
    }

    const item = state.items.find((i) => i.id === targetId);
    if (!item) return false;

    if (item.owner === 'customer_offer') {
      state.showToast('Purchase this scrap from the customer before baling it!');
      return false;
    }

    const check = isValidBalerInput(item.grade, item.contaminationType);
    if (!check.valid) {
      audioEngine.playDealRejected();
      state.showToast(check.reason ?? 'Incompatible material for Hydraulic Baler');
      return false;
    }

    const curSummary = getBalerLoadSummary(hb.loadedItems);
    if (curSummary.itemCount >= BALER_CONFIG.maxItemCount) {
      audioEngine.playDealRejected();
      state.showToast(
        `Chamber full (${BALER_CONFIG.maxItemCount} pieces max) — close door & compress!`
      );
      return false;
    }
    if (curSummary.totalWeightKg + item.weightKg > BALER_CONFIG.maxCapacityKg) {
      audioEngine.playDealRejected();
      state.showToast(
        `Chamber overload blocked! (${(curSummary.totalWeightKg + item.weightKg).toFixed(1)} / ${BALER_CONFIG.maxCapacityKg} kg max)`
      );
      return false;
    }

    const inputValueAtLoad = computeEffectiveItemResaleValue(
      item.grade,
      item.weightKg,
      state.marketMultipliers,
      {
        sortedBonus: item.sortedBonus,
            ownerSorted: item.ownerSorted,
        contaminationRate: item.contaminationRate ?? 0,
        contaminationType: item.contaminationType ?? 'none',
      }
    );

    const loadedEntry: BalerLoadedItem = {
      itemId: item.id,
      grade: item.grade,
      weightKg: item.weightKg,
      contaminationRate: item.contaminationRate ?? 0,
      contaminationType: item.contaminationType ?? 'none',
      inputValueAtLoad,
    };

    audioEngine.playMetalClank();
    haptic(16);

    const nextLoaded = [...hb.loadedItems, loadedEntry];
    const nextTotal = getBalerLoadSummary(nextLoaded).totalWeightKg;

    set({
      heldItemId: state.heldItemId === item.id ? null : state.heldItemId,
      items: state.items.filter((i) => i.id !== item.id),
      hydraulicBaler: {
        ...hb,
        loadedItems: nextLoaded,
      },
    });
    state.showToast(
      `Loaded ${MATERIAL_REGISTRY[item.grade].shortLabel} (${nextTotal.toFixed(1)}/${BALER_CONFIG.maxCapacityKg} kg)`
    );
    scheduleAutosave(get);
    return true;
  },

  unloadLastBalerItem: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.loadedItems.length === 0) return;
    if (hb.doorState !== 'open' || hb.doorLocked || hb.ramPosition > 0.05) {
      state.showToast('Open loading door with ram retracted to unload scrap');
      return;
    }

    const popped = hb.loadedItems[hb.loadedItems.length - 1];
    const returned: ScrapItemState = {
      id: popped.itemId,
      grade: popped.grade,
      weightKg: popped.weightKg,
      position: [BALER_POS[0] + 1.4, 0.16, BALER_POS[2]],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: popped.contaminationRate,
      contaminationType: popped.contaminationType,
    };

    audioEngine.playPickup();
    set({
      items: [...state.items, returned],
      hydraulicBaler: {
        ...hb,
        loadedItems: hb.loadedItems.slice(0, -1),
      },
    });
    state.showToast(`Removed ${MATERIAL_REGISTRY[popped.grade].shortLabel} from chamber`);
    scheduleAutosave(get);
  },

  toggleBalerPower: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset E-STOP before powering hydraulic unit');
      return false;
    }
    if (hb.ramPhase === 'extending' || hb.ramPhase === 'retracting') {
      state.showToast('Wait for ram cycle or use E-STOP to halt');
      return false;
    }
    const nextPower = !hb.hydraulicPowerOn;
    if (nextPower) {
      audioEngine.playHydraulicPowerOn();
    } else {
      audioEngine.playStripperStop();
    }
    haptic(14);
    set({
      hydraulicBaler: {
        ...hb,
        hydraulicPowerOn: nextPower,
        currentPressurePsi: nextPower ? 120 : 0,
      },
    });
    state.showToast(
      nextPower ? 'Hydraulic Power Unit ONLINE (120 PSI standby)' : 'Hydraulic Power Unit OFF'
    );
    scheduleAutosave(get);
    return true;
  },

  setBalerTargetPressure: (psi) => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.ramPhase === 'extending' || hb.ramPhase === 'retracting') {
      state.showToast('Cannot change relief pressure mid-stroke');
      return;
    }
    audioEngine.playWheelClick();
    set({
      hydraulicBaler: {
        ...hb,
        targetPressurePsi: psi,
      },
    });
    scheduleAutosave(get);
  },

  startBalerCompression: () => {
    const state = get();
    const hb = state.hydraulicBaler;

    if (hb.faultState === 'estop') {
      state.showToast('E-STOP engaged — reset E-STOP first');
      return false;
    }
    if (hb.faultState !== 'none') {
      state.showToast(`Clear active fault (${hb.faultState}) before starting compression`);
      return false;
    }
    if (hb.doorState !== 'closed' || !hb.doorLocked) {
      audioEngine.playJamAlarm();
      haptic(32);
      set({
        hydraulicBaler: {
          ...hb,
          faultState: 'door_interlock',
          faultReason:
            'Door Safety Interlock tripped! Close & lock chamber door before compressing.',
        },
      });
      state.showToast('DOOR INTERLOCK FAULT: Close and lock door first!');
      return false;
    }
    if (!hb.hydraulicPowerOn) {
      state.showToast('Turn ON Hydraulic Power Unit before compressing');
      return false;
    }
    if (hb.uncollectedBale) {
      state.showToast('Retract, unlock & collect finished bale first');
      return false;
    }

    const loadSummary = getBalerLoadSummary(hb.loadedItems);
    if (hb.loadedItems.length === 0 || loadSummary.totalWeightKg < BALER_CONFIG.minBaleWeightKg) {
      state.showToast(
        `Load at least ${BALER_CONFIG.minBaleWeightKg.toFixed(1)} kg of aluminum scrap first`
      );
      return false;
    }
    if (hb.ramPhase !== 'retracted') {
      state.showToast('Retract ram completely before starting a new compression stroke');
      return false;
    }

    const outcome = calculateBalerCompressionOutcome(
      hb.loadedItems,
      hb.targetPressurePsi,
      hb.conditionPct,
      hb.jamClearedCount
    );
    if (state.cash < applyCost(outcome.powerCost, state.difficulty)) {
      state.showToast(`Need $${applyCost(outcome.powerCost, state.difficulty).toFixed(2)} for hydraulic power`);
      return false;
    }

    audioEngine.playCompressionCreak();
    haptic(22);

    set({
      hydraulicBaler: {
        ...hb,
        ramPhase: 'extending',
        dischargeOpen: false,
      },
    });
    state.showToast('Hydraulic ram extending — compressing aluminum load...');
    return true;
  },

  retractBalerRam: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset E-STOP before retracting ram');
      return false;
    }
    if (hb.faultState !== 'none') {
      state.showToast('Resolve active fault before retracting ram');
      return false;
    }
    if (!hb.hydraulicPowerOn) {
      state.showToast('Turn ON Hydraulic Power Unit to retract ram');
      return false;
    }
    if (hb.ramPosition <= 0.01) {
      state.showToast('Hydraulic ram is already fully retracted');
      return false;
    }
    audioEngine.playHydraulicPumpPulse(800);
    set({
      hydraulicBaler: {
        ...hb,
        ramPhase: 'retracting',
      },
    });
    return true;
  },

  toggleBalerDischarge: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState === 'estop') {
      state.showToast('Reset E-STOP first');
      return false;
    }
    if (hb.doorLocked) {
      state.showToast('Unlock mechanical chamber latch before opening bale discharge');
      return false;
    }
    if (hb.ramPhase !== 'retracted' || hb.ramPosition > 0.05) {
      state.showToast('Retract hydraulic ram completely before opening bale discharge');
      return false;
    }
    if (!hb.uncollectedBale && !hb.dischargeOpen) {
      state.showToast('No finished bale in discharge chute yet');
      return false;
    }

    const nextOpen = !hb.dischargeOpen;
    audioEngine.playBaleDischarge();
    haptic(18);
    set({
      hydraulicBaler: {
        ...hb,
        dischargeOpen: nextOpen,
      },
    });
    state.showToast(
      nextOpen ? 'Discharge gate OPEN — collect finished bale!' : 'Discharge gate closed'
    );
    scheduleAutosave(get);
    return true;
  },

  collectBalerBale: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (!hb.uncollectedBale) {
      state.showToast('No finished bale ready in discharge chute');
      return false;
    }
    if (!hb.dischargeOpen) {
      state.showToast('Unlock chamber & open bale discharge gate first');
      return false;
    }
    if (state.heldItemId) {
      state.showToast('Hands full — drop current item first');
      return false;
    }

    const baleMeta = hb.uncollectedBale;
    const avgContam =
      baleMeta.compressionQuality === 'Contaminated / Loose' ? 0.12 : 0;

    const baleItem: ScrapItemState = {
      id: baleMeta.baleId,
      grade: 'aluminum_bale',
      weightKg: baleMeta.totalWeightKg,
      position: [BALER_POS[0] + 1.5, 0.24, BALER_POS[2] + 0.3],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: avgContam,
      contaminationType: avgContam > 0 ? 'oil_grease' : 'none',
      baleMeta,
    };

    audioEngine.playPickup();
    haptic(20);

    set({
      equippedTool: 'hands',
      heldItemId: baleItem.id,
      items: [...state.items, baleItem],
      hydraulicBaler: {
        ...hb,
        uncollectedBale: null,
        dischargeOpen: false,
        doorState: 'open',
      },
    });
    state.showToast(
      `Collected ${baleMeta.totalWeightKg.toFixed(1)} kg ${baleMeta.compressionQuality} Aluminum Bale!`
    );
    rollMachineFind(get, set, 'baler');
    scheduleAutosave(get);
    return true;
  },

  triggerBalerEStop: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    audioEngine.playEStop();
    haptic(42);
    set({
      hydraulicBaler: {
        ...hb,
        hydraulicPowerOn: false,
        currentPressurePsi: 0,
        ramPhase: hb.ramPosition >= 0.99 ? 'compressed' : 'retracted',
        faultState: 'estop',
        faultReason: 'Emergency Stop button depressed — hydraulic pump locked out.',
      },
    });
    state.showToast('BALER EMERGENCY STOP ENGAGED');
    scheduleAutosave(get);
  },

  resetBalerEStop: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState !== 'estop') return;
    audioEngine.playWheelClick();
    set({
      hydraulicBaler: {
        ...hb,
        faultState: 'none',
        faultReason: null,
        ramPhase: hb.ramPosition > 0.05 ? 'compressed' : 'retracted',
      },
    });
    state.showToast('Baler E-STOP reset — turn Hydraulic Power ON to resume');
    scheduleAutosave(get);
  },

  clearBalerInterlock: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState !== 'door_interlock') return;
    audioEngine.playWheelClick();
    set({
      hydraulicBaler: {
        ...hb,
        faultState: 'none',
        faultReason: null,
      },
    });
    state.showToast('Interlock cleared — close and lock chamber door');
  },

  bleedBalerPressure: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState !== 'overpressure') return;
    audioEngine.playDoorLatch(false);
    set({
      hydraulicBaler: {
        ...hb,
        faultState: 'none',
        faultReason: null,
        currentPressurePsi: 120,
        targetPressurePsi: 2400,
        ramPhase: hb.ramPosition > 0.05 ? 'compressed' : 'retracted',
      },
    });
    state.showToast('Relief valve bled — target pressure dropped to 2400 PSI. Retract ram.');
    scheduleAutosave(get);
  },

  clearBalerJam: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState !== 'jam') return;
    audioEngine.playMetalClank();
    haptic(20);
    set({
      hydraulicBaler: {
        ...hb,
        faultState: 'none',
        faultReason: null,
        jamClearedCount: hb.jamClearedCount + 1,
        ramPhase: 'retracted',
        ramPosition: 0,
        currentPressurePsi: hb.hydraulicPowerOn ? 120 : 0,
      },
    });
    state.showToast('Cleared chamber jam & jogged ram back to top');
    scheduleAutosave(get);
  },

  serviceHydraulicBaler: () => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.conditionPct >= 95 && hb.faultState !== 'hydraulic_low') {
      state.showToast('Hydraulic seals & fluid are already in top shape');
      return false;
    }
    const cost = applyCost(BALER_CONFIG.serviceCost, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost.toFixed(2)} to service hydraulic seals & pump`);
      return false;
    }
    audioEngine.playWheelClick();
    set({
      cash: Math.round((state.cash - cost) * 100) / 100,
      dailyStats: withOpex(state.dailyStats, cost),
      hydraulicBaler: {
        ...hb,
        conditionPct: 100,
        faultState: hb.faultState === 'hydraulic_low' ? 'none' : hb.faultState,
        faultReason: hb.faultState === 'hydraulic_low' ? null : hb.faultReason,
      },
    });
    state.showToast(`Serviced hydraulic baler seals & fluid (-$${cost.toFixed(2)})`);
    scheduleAutosave(get);
    return true;
  },

  tickHydraulicBaler: (dt) => {
    const state = get();
    const hb = state.hydraulicBaler;
    if (hb.faultState !== 'none') return;

    if (hb.ramPhase === 'extending') {
      const outcome = calculateBalerCompressionOutcome(
        hb.loadedItems,
        hb.targetPressurePsi,
        hb.conditionPct,
        hb.jamClearedCount
      );
      const balerLv = state.upgrades.baler_hydraulics ?? 0;
      const step = (dt * (1 + balerLv * 0.25)) / Math.max(2.0, outcome.strokeDurationSec);
      const nextPos = Math.min(1, hb.ramPosition + step);
      const nextPsi = Math.round(
        180 + (outcome.peakExpectedPsi - 180) * Math.pow(nextPos, 1.35)
      );

      if (
        outcome.deterministicFault &&
        nextPos >= outcome.deterministicFault.atRamPos
      ) {
        audioEngine.playJamAlarm();
        haptic(38);
        set({
          hydraulicBaler: {
            ...hb,
            ramPhase: 'compressed',
            ramPosition: outcome.deterministicFault.atRamPos,
            currentPressurePsi:
              outcome.deterministicFault.faultState === 'hydraulic_low'
                ? 420
                : outcome.peakExpectedPsi,
            faultState: outcome.deterministicFault.faultState,
            faultReason: outcome.deterministicFault.reason,
            conditionPct: Math.max(
              15,
              Math.round((hb.conditionPct - 2.2) * 10) / 10
            ),
          },
        });
        state.showToast(`BALER FAULT: ${outcome.deterministicFault.faultState.toUpperCase()}`);
        scheduleAutosave(get);
        return;
      }

      if (nextPos >= 1) {
        const loadSummary = getBalerLoadSummary(hb.loadedItems);
        const composition: FinishedBaleMeta['composition'] = [];
        if (loadSummary.canKg > 0) {
          composition.push({
            grade: 'aluminum_can',
            weightKg: loadSummary.canKg,
            ratio: Math.round((loadSummary.canKg / loadSummary.totalWeightKg) * 100) / 100,
          });
        }
        if (loadSummary.sheetKg > 0) {
          composition.push({
            grade: 'aluminum_sheet',
            weightKg: loadSummary.sheetKg,
            ratio: Math.round((loadSummary.sheetKg / loadSummary.totalWeightKg) * 100) / 100,
          });
        }

        const boostedQualityPct = Math.min(
          100,
          outcome.compressionQualityPct + balerLv * 4
        );
        const estValue = computeEffectiveItemResaleValue(
          'aluminum_bale',
          outcome.finishedWeightKg,
          state.marketMultipliers,
          {
            contaminationRate:
              outcome.compressionQuality === 'Contaminated / Loose' ? 0.12 : 0,
            compressionQualityPct: boostedQualityPct,
          }
        );

        const powerCost = applyCost(outcome.powerCost, state.difficulty);
        const baleMeta: FinishedBaleMeta = {
          baleId: nextItemId('al_bale'),
          materialType: 'aluminum',
          composition,
          totalWeightKg: outcome.finishedWeightKg,
          dimensionsCm: outcome.dimensionsCm,
          compressionQuality: outcome.compressionQuality,
          compressionQualityPct: boostedQualityPct,
          producedDay: state.dayNumber,
          estimatedResaleValue: estValue,
          powerCostPaid: powerCost,
        };

        audioEngine.playStripperComplete();
        emitParticles('sparks', [BALER_POS[0], 1.1, BALER_POS[2]], 10);
        haptic(26);

        set({
          cash: Math.max(0, Math.round((state.cash - powerCost) * 100) / 100),
          xp: state.xp + awardXp(Math.max(8, Math.round(outcome.finishedWeightKg * 2.5)), state.difficulty),
          dailyStats: {
            ...state.dailyStats,
            operatingExpenses:
              Math.round((state.dailyStats.operatingExpenses + powerCost) * 100) / 100,
            balerCycles: (state.dailyStats.balerCycles ?? 0) + 1,
            balerKg:
              Math.round(((state.dailyStats.balerKg ?? 0) + outcome.finishedWeightKg) * 10) / 10,
          },
          hydraulicBaler: {
            ...hb,
            ramPhase: 'compressed',
            ramPosition: 1,
            currentPressurePsi: outcome.peakExpectedPsi,
            loadedItems: [],
            jamClearedCount: 0,
            uncollectedBale: baleMeta,
            conditionPct: Math.max(
              15,
              Math.round((hb.conditionPct - BALER_CONFIG.wearPerCycleBase) * 10) / 10
            ),
            totalBalesProduced: hb.totalBalesProduced + 1,
            totalBaledKg:
              Math.round((hb.totalBaledKg + outcome.finishedWeightKg) * 10) / 10,
            totalPowerCostPaid:
              Math.round((hb.totalPowerCostPaid + powerCost) * 100) / 100,
          },
        });
        state.showToast(
          `Compressed ${outcome.finishedWeightKg.toFixed(1)} kg ${outcome.compressionQuality} Bale! Retract ram & unlock to discharge.`
        );
        scheduleAutosave(get);
        return;
      }

      set({
        hydraulicBaler: {
          ...hb,
          ramPosition: nextPos,
          currentPressurePsi: nextPsi,
        },
      });
      return;
    }

    if (hb.ramPhase === 'retracting') {
      const nextPos = Math.max(0, hb.ramPosition - dt / 2.2);
      const nextPsi = hb.hydraulicPowerOn ? Math.round(120 + nextPos * 600) : 0;
      if (nextPos <= 0) {
        audioEngine.playWheelClick();
        set({
          hydraulicBaler: {
            ...hb,
            ramPhase: 'retracted',
            ramPosition: 0,
            currentPressurePsi: hb.hydraulicPowerOn ? 120 : 0,
          },
        });
        state.showToast(
          hb.uncollectedBale
            ? 'Ram retracted — unlock door & open discharge to collect bale!'
            : 'Hydraulic ram retracted'
        );
        scheduleAutosave(get);
        return;
      }
      set({
        hydraulicBaler: {
          ...hb,
          ramPosition: nextPos,
          currentPressurePsi: nextPsi,
        },
      });
    }
  },

  // --- Phase 3A: Vehicle Intake, Inspection & Physical Dismantling ---

  callVehicleSeller: (options) => {
    const state = get();
    if (state.activeVehicle) {
      state.showToast(
        `${state.activeVehicle.modelName} is already active (${state.activeVehicle.owner === 'seller_offer' ? 'on Intake Pad' : 'in Dismantling Bay'})`
      );
      return false;
    }

    const vehicle = generateIncomingVehicle(
      state.dayNumber,
      state.reputation,
      state.marketMultipliers,
      options
    );

    audioEngine.playVehicleArrive();
    haptic(24);

    set({ activeVehicle: vehicle });
    state.showToast(
      `${vehicle.seller.name} (${vehicle.seller.personalityLabel}) arrived with ${vehicle.modelName}!`
    );
    scheduleAutosave(get);
    return true;
  },

  inspectVehicleZone: (zone) => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return null;

    const record = v.inspection[zone];
    if (!record) return null;

    audioEngine.playInspectTick();
    haptic(12);

    const updatedRecord: VehicleInspectionRecord = {
      ...record,
      inspected: true,
    };

    const nextVehicle: VehicleState = {
      ...v,
      hoodOpen: zone === 'engine' ? true : v.hoodOpen,
      inspection: {
        ...v.inspection,
        [zone]: updatedRecord,
      },
    };

    set({ activeVehicle: nextVehicle });
    const defectNote = updatedRecord.hiddenDefectFound
      ? ` DEFECT: ${updatedRecord.hiddenDefectFound}`
      : '';
    state.showToast(
      `Inspected ${updatedRecord.label} (${updatedRecord.conditionPct}%): ${updatedRecord.summary}${defectNote}`
    );
    scheduleAutosave(get);
    return updatedRecord;
  },

  toggleVehicleHood: () => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return;
    audioEngine.playDoorLatch(!v.hoodOpen);
    set({
      activeVehicle: {
        ...v,
        hoodOpen: !v.hoodOpen,
      },
    });
  },

  submitVehicleOffer: (offer) => {
    const state = get();
    const v = state.activeVehicle;
    if (!v || v.owner !== 'seller_offer') return;

    if (offer > state.cash) {
      state.showToast(`Not enough cash! Balance is $${state.cash.toFixed(2)}`);
      return;
    }

    const evalRes = evaluateVehicleOffer(v.seller, offer);
    if (evalRes.outcome === 'accepted' && evalRes.finalPrice !== undefined) {
      const price = evalRes.finalPrice;
      const val = computeVehicleValuationSummary(v, state.marketMultipliers, false);
      const tx: VehicleTransactionRecord = {
        id: `vtx_${v.id}`,
        vehicleId: v.id,
        dayNumber: state.dayNumber,
        modelName: v.modelName,
        sellerName: v.seller.name,
        personality: v.seller.personality,
        overallConditionPct: v.overallConditionPct,
        purchasePrice: price,
        estimatedRecoveryValue: val.netEstimatedValue,
        dismantlingExpenses: 0,
        disposalExpenses: 0,
        recoveredPartsCount: 0,
        revenueFromSoldParts: 0,
        projectedProfit: Math.round((val.netEstimatedValue - price) * 100) / 100,
        realizedProfit: -price,
        outcome: 'purchased',
        shellCompleted: false,
      };

      audioEngine.playCashRegister();
      haptic(32);

      set({
        cash: Math.round((state.cash - price) * 100) / 100,
        xp: state.xp + awardXp(18, state.difficulty),
        reputation: state.reputation + 2,
        vehicleModalOpen: false,
        activeVehicle: {
          ...v,
          owner: 'player',
          purchasePrice: price,
          seller: {
            ...v.seller,
            dialogue: evalRes.dialogue,
          },
        },
        vehicleHistory: [tx, ...state.vehicleHistory].slice(0, 30),
        lifetimeStats: bumpLifetime(state.lifetimeStats, { carsBought: 1 }),
        dailyStats: {
          ...state.dailyStats,
          vehiclePurchases:
            Math.round((state.dailyStats.vehiclePurchases + price) * 100) / 100,
        },
      });
      state.showToast(
        `Purchased ${v.modelName} for -$${price.toFixed(2)} — move it to Dismantling Bay!`
      );
      scheduleAutosave(get);
      return;
    }

    if (evalRes.outcome === 'counter' && evalRes.counterPrice !== undefined) {
      audioEngine.playInspectTick();
      set({
        activeVehicle: {
          ...v,
          seller: {
            ...v.seller,
            round: evalRes.nextRound,
            patience: evalRes.nextPatience,
            lastPlayerOffer: offer,
            currentCounterPrice: evalRes.counterPrice,
            dialogue: evalRes.dialogue,
          },
        },
      });
      scheduleAutosave(get);
      return;
    }

    audioEngine.playDealRejected();
    haptic(25);
    const val = computeVehicleValuationSummary(v, state.marketMultipliers, false);
    const declinedTx: VehicleTransactionRecord = {
      id: `vtx_${v.id}`,
      vehicleId: v.id,
      dayNumber: state.dayNumber,
      modelName: v.modelName,
      sellerName: v.seller.name,
      personality: v.seller.personality,
      overallConditionPct: v.overallConditionPct,
      purchasePrice: 0,
      estimatedRecoveryValue: val.netEstimatedValue,
      dismantlingExpenses: 0,
      disposalExpenses: 0,
      recoveredPartsCount: 0,
      revenueFromSoldParts: 0,
      projectedProfit: 0,
      realizedProfit: 0,
      outcome: 'rejected',
      shellCompleted: false,
    };

    set({
      vehicleModalOpen: false,
      activeVehicle: null,
      dismantlingJob: null,
      vehicleHistory: [declinedTx, ...state.vehicleHistory].slice(0, 30),
    });
    state.showToast(`${v.seller.name} drove the ${v.modelName} off the lot.`);
    scheduleAutosave(get);
  },

  acceptVehicleAsking: () => {
    const v = get().activeVehicle;
    if (!v || v.owner !== 'seller_offer') return;
    const price = v.seller.currentCounterPrice ?? v.seller.askingPrice;
    get().submitVehicleOffer(price);
  },

  declineVehicleSeller: () => {
    const state = get();
    const v = state.activeVehicle;
    if (!v || v.owner !== 'seller_offer') return;
    audioEngine.playDealRejected();
    const val = computeVehicleValuationSummary(v, state.marketMultipliers, false);
    const declinedTx: VehicleTransactionRecord = {
      id: `vtx_${v.id}`,
      vehicleId: v.id,
      dayNumber: state.dayNumber,
      modelName: v.modelName,
      sellerName: v.seller.name,
      personality: v.seller.personality,
      overallConditionPct: v.overallConditionPct,
      purchasePrice: 0,
      estimatedRecoveryValue: val.netEstimatedValue,
      dismantlingExpenses: 0,
      disposalExpenses: 0,
      recoveredPartsCount: 0,
      revenueFromSoldParts: 0,
      projectedProfit: 0,
      realizedProfit: 0,
      outcome: 'rejected',
      shellCompleted: false,
    };
    set({
      vehicleModalOpen: false,
      activeVehicle: null,
      dismantlingJob: null,
      vehicleHistory: [declinedTx, ...state.vehicleHistory].slice(0, 30),
    });
    state.showToast(`Declined ${v.seller.name}'s ${v.modelName}`);
    scheduleAutosave(get);
  },

  moveVehicleToDismantlingBay: () => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return false;
    if (v.owner !== 'player') {
      state.showToast('Purchase this vehicle from the seller before moving it!');
      return false;
    }
    if (v.location === 'dismantling_bay') {
      state.showToast('Vehicle is already inside the Dismantling Bay');
      return true;
    }
    if (v.shellCompleted) {
      state.showToast('Shell dismantling is already completed');
      return false;
    }

    audioEngine.playVehicleTow();
    haptic(25);

    set({
      activeVehicle: {
        ...v,
        location: 'dismantling_bay',
        position: [...DISMANTLING_BAY_POS],
        rotationY: Math.PI,
        hoodOpen: true,
      },
    });
    state.showToast(`${v.modelName} positioned in Dismantling Bay`);
    scheduleAutosave(get);
    return true;
  },

  drainVehicleFluid: (fluid) => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return false;
    if (v.owner !== 'player') {
      state.showToast('Purchase vehicle before servicing fluids!');
      return false;
    }
    if (v.location !== 'dismantling_bay') {
      state.showToast('Move vehicle into the Dismantling Bay to drain fluids');
      return false;
    }

    if (fluid === 'oil') {
      if (v.fluids.oilDrained) {
        state.showToast('Engine oil already drained into recovery tank');
        return false;
      }
      const fee = applyCost(VEHICLE_ECONOMY.oilDrainDisposalFee, state.difficulty);
      const credit = VEHICLE_ECONOMY.oilRecycleCredit;
      if (state.cash < fee) {
        state.showToast(`Need $${fee.toFixed(2)} for oil filter & drain service`);
        return false;
      }
      audioEngine.playFluidDrain();
      haptic(18);
      const nextFluids = {
        ...v.fluids,
        oilDrained: true,
        disposalCostPaid: v.fluids.disposalCostPaid + fee,
        recycledFluidCredit: v.fluids.recycledFluidCredit + credit,
      };
      set({
        cash: Math.round((state.cash - fee + credit) * 100) / 100,
        dailyStats: withOpex(state.dailyStats, fee, credit),
        xp: state.xp + awardXp(6, state.difficulty),
        activeVehicle: { ...v, fluids: nextFluids },
        vehicleHistory: state.vehicleHistory.map((rec) =>
          rec.vehicleId === v.id
            ? {
                ...rec,
                disposalExpenses: rec.disposalExpenses + fee,
                revenueFromSoldParts: Math.round((rec.revenueFromSoldParts + credit) * 100) / 100,
                realizedProfit:
                  Math.round(
                    (rec.revenueFromSoldParts +
                      credit -
                      rec.purchasePrice -
                      rec.dismantlingExpenses -
                      (rec.disposalExpenses + fee) -
                      (rec.crushingExpenses ?? 0)) *
                      100
                  ) / 100,
              }
            : rec
        ),
      });
      state.showToast(
        `Drained ${v.fluids.engineOilLiters}L used motor oil (-$${fee} service, +$${credit} oil recycle)`
      );
      scheduleAutosave(get);
      return true;
    }

    if (v.fluids.coolantDrained) {
      state.showToast('Radiator coolant already recovered');
      return false;
    }
    const fee = applyCost(VEHICLE_ECONOMY.coolantDrainDisposalFee, state.difficulty);
    if (state.cash < fee) {
      state.showToast(`Need $${fee.toFixed(2)} for hazardous coolant disposal`);
      return false;
    }
    audioEngine.playFluidDrain();
    haptic(18);
    const nextFluids = {
      ...v.fluids,
      coolantDrained: true,
      disposalCostPaid: v.fluids.disposalCostPaid + fee,
    };
    set({
      cash: Math.round((state.cash - fee) * 100) / 100,
      dailyStats: withOpex(state.dailyStats, fee),
      xp: state.xp + awardXp(6, state.difficulty),
      activeVehicle: { ...v, fluids: nextFluids },
      vehicleHistory: state.vehicleHistory.map((rec) =>
        rec.vehicleId === v.id
          ? {
              ...rec,
              disposalExpenses: rec.disposalExpenses + fee,
              realizedProfit:
                Math.round(
                  (rec.revenueFromSoldParts -
                    rec.purchasePrice -
                    rec.dismantlingExpenses -
                    (rec.disposalExpenses + fee) -
                      (rec.crushingExpenses ?? 0)) *
                    100
                ) / 100,
            }
          : rec
      ),
    });
    state.showToast(
      `Recovered ${v.fluids.coolantLiters}L antifreeze coolant (-$${fee} hazmat disposal)`
    );
    scheduleAutosave(get);
    return true;
  },

  startDismantleComponent: (componentId, forceWithFluidSpill = false) => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return false;
    if (v.owner !== 'player') {
      state.showToast('Purchase this vehicle before dismantling components!');
      return false;
    }
    if (v.location !== 'dismantling_bay') {
      state.showToast('Move the vehicle into the Dismantling Bay first');
      return false;
    }
    if (state.dismantlingJob) {
      state.showToast(`Already removing ${state.dismantlingJob.label}...`);
      return false;
    }

    const comp = v.components.find((c) => c.id === componentId);
    if (!comp) return false;
    if (!comp.present) {
      state.showToast(`${comp.label} is already missing from this car!`);
      return false;
    }
    if (comp.removed) {
      state.showToast(`${comp.label} was already removed`);
      return false;
    }

    // Check fluid safety before Stage C structural/wiring stripping
    let updatedVehicle = v;
    let updatedCash = state.cash;
    let updatedRep = state.reputation;
    let updatedHistory = state.vehicleHistory;

    if (comp.stage === 'C' && (!v.fluids.oilDrained || !v.fluids.coolantDrained)) {
      if (!forceWithFluidSpill) {
        state.showToast(
          'SAFETY: Drain Engine Oil & Coolant at the Fluid Station before Stage C stripping!'
        );
        return false;
      }
      if (!v.fluids.spilledPenaltyApplied) {
        const fine = VEHICLE_ECONOMY.spillCleanupFine;
        audioEngine.playJamAlarm();
        updatedCash = Math.max(0, Math.round((updatedCash - fine) * 100) / 100);
        updatedRep = Math.max(0, updatedRep - VEHICLE_ECONOMY.spillRepPenalty);
        updatedVehicle = {
          ...v,
          fluids: {
            ...v.fluids,
            spilledPenaltyApplied: true,
            spillCleanupFine: fine,
            disposalCostPaid: v.fluids.disposalCostPaid + fine,
          },
        };
        updatedHistory = updatedHistory.map((rec) =>
          rec.vehicleId === v.id
            ? {
                ...rec,
                disposalExpenses: rec.disposalExpenses + fine,
                realizedProfit:
                  Math.round(
                    (rec.revenueFromSoldParts -
                      rec.purchasePrice -
                      rec.dismantlingExpenses -
                      (rec.disposalExpenses + fine)) *
                      100
                  ) / 100,
              }
            : rec
        );
        state.showToast(
          `FLUID SPILL PENALTY! -$${fine} cleanup fine & -${VEHICLE_ECONOMY.spillRepPenalty} REP — recovered Stage C metals contaminated!`
        );
      }
    }

    const dismantleCost = applyCost(comp.dismantleExpense, state.difficulty);
    if (dismantleCost > 0 && updatedCash < dismantleCost) {
      state.showToast(
        `Need $${dismantleCost.toFixed(2)} for cutting consumables/lift time`
      );
      return false;
    }

    audioEngine.playWrenchRatchet();
    haptic(14);

    set({
      cash: updatedCash,
      dailyStats:
        updatedCash < state.cash
          ? withOpex(state.dailyStats, state.cash - updatedCash)
          : state.dailyStats,
      reputation: updatedRep,
      activeVehicle: updatedVehicle,
      vehicleHistory: updatedHistory,
      dismantlingJob: {
        vehicleId: v.id,
        componentId: comp.id,
        label: comp.label,
        progress: 0,
        durationSec: comp.dismantleDurationSec,
      },
    });
    return true;
  },

  tickDismantlingJob: (dt) => {
    const state = get();
    const job = state.dismantlingJob;
    const v = state.activeVehicle;
    if (!job || !v || job.vehicleId !== v.id) return;

    const impactLv = state.upgrades.dismantle_impact ?? 0;
    const speedMult =
      (1 + impactLv * 0.3) *
      (1 + specializationEffects(state.specialization).dismantleSpeedPct / 100);
    const nextProgress = Math.min(1, job.progress + (dt * speedMult) / Math.max(0.5, job.durationSec));
    if (nextProgress < 1) {
      set({
        dismantlingJob: {
          ...job,
          progress: nextProgress,
        },
      });
      return;
    }
    emitParticles('sparks', [DISMANTLING_BAY_POS[0], 0.85, DISMANTLING_BAY_POS[2]], 14);

    const comp = v.components.find((c) => c.id === job.componentId);
    if (!comp || comp.removed || !comp.present) {
      set({ dismantlingJob: null });
      return;
    }

    const { contaminationRate, contaminationType } =
      comp.stage === 'C'
        ? getContaminationRateForFluidState(v.fluids)
        : { contaminationRate: 0, contaminationType: 'none' as const };

    const recoveredCount = v.recoveredItemIds.length;
    const dropOffset = recoveredCount % 4;
    const dropPos: [number, number, number] = [
      Math.round((PARTS_RACK_POS[0] - 0.15 + (recoveredCount >= 4 ? 0.25 : 0)) * 100) / 100,
      recoveredCount >= 4 ? 1.05 : 0.42,
      Math.round((PARTS_RACK_POS[2] - 0.8 + dropOffset * 0.52) * 100) / 100,
    ];

    const newItemId = nextItemId(`part_${comp.id}`);
    const newItem: ScrapItemState = {
      id: newItemId,
      grade: comp.outputGrade,
      weightKg: comp.weightKg,
      position: dropPos,
      rotationY: 0,
      zone: 'parts_rack',
      sortedBonus: false,
      owner: 'player',
      contaminationRate,
      contaminationType,
      wireCondition: comp.wireCondition,
      partMeta: {
        vehicleId: v.id,
        componentId: comp.id,
        conditionPct: comp.conditionPct,
        label: comp.label,
      },
    };

    const nextComponents = v.components.map((c) =>
      c.id === comp.id ? { ...c, removed: true } : c
    );
    const updatedForShell = { ...v, components: nextComponents };
    const shellStats = computeRemainingShellState(updatedForShell);

    const dismantleCost = applyCost(comp.dismantleExpense, state.difficulty);
    const nextExpenses =
      Math.round((v.dismantlingExpensesPaid + dismantleCost) * 100) / 100;
    const nextVehicle: VehicleState = {
      ...v,
      hoodOpen:
        comp.inspectZone === 'engine' || comp.stage === 'B' ? true : v.hoodOpen,
      dismantlingExpensesPaid: nextExpenses,
      components: nextComponents,
      shellRemainingWeightKg: shellStats.shellRemainingWeightKg,
      shellComposition: shellStats.shellComposition,
      recoveredItemIds: [...v.recoveredItemIds, newItemId],
    };

    const autoHold = !state.heldItemId;

    audioEngine.playPartRemoved();
    haptic(24);

    set({
      cash: Math.max(0, Math.round((state.cash - dismantleCost) * 100) / 100),
      dailyStats: withOpex(state.dailyStats, dismantleCost),
      xp: state.xp + awardXp(10, state.difficulty),
      heldItemId: autoHold ? newItemId : state.heldItemId,
      equippedTool: autoHold ? 'hands' : state.equippedTool,
      items: [...state.items, newItem],
      activeVehicle: nextVehicle,
      dismantlingJob: null,
      lifetimeStats: bumpLifetime(state.lifetimeStats, { partsPulled: 1 }),
      vehicleHistory: state.vehicleHistory.map((rec) =>
        rec.vehicleId === v.id
          ? {
              ...rec,
              dismantlingExpenses: nextExpenses,
              recoveredPartsCount: nextVehicle.recoveredItemIds.length,
              realizedProfit:
                Math.round(
                  (rec.revenueFromSoldParts -
                    rec.purchasePrice -
                    nextExpenses -
                    rec.disposalExpenses -
                    (rec.crushingExpenses ?? 0)) *
                    100
                ) / 100,
            }
          : rec
      ),
    });

    state.showToast(
      `Recovered ${comp.label} (${comp.weightKg.toFixed(1)} kg)${autoHold ? ' — carrying in hands' : ' — placed on Parts Rack'}`
    );
    if (
      comp.stage === 'C' &&
      !nextComponents.some((c) => c.present && !c.removed && c.stage === 'C')
    ) {
      rollLedgerFind(get, set, 'car');
    }
    scheduleAutosave(get);
  },

  completeVehicleShell: (forceWithFluidSpill = false) => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return false;
    if (v.owner !== 'player') {
      state.showToast('Purchase vehicle before finalizing shell');
      return false;
    }
    if (v.shellCompleted) {
      state.showToast('Shell already certified — move it to Shell Staging');
      return false;
    }

    const remainingImportant = v.components.filter(
      (c) => c.present && !c.removed && (c.stage === 'A' || c.stage === 'B')
    );
    if (remainingImportant.length > 0) {
      state.showToast(
        `Recover remaining Stage A/B parts first (${remainingImportant.length} left)`
      );
      return false;
    }

    let updatedCash = state.cash;
    let updatedRep = state.reputation;
    let nextFluids = v.fluids;
    let updatedHistory = state.vehicleHistory;

    if (!v.fluids.oilDrained || !v.fluids.coolantDrained) {
      if (!forceWithFluidSpill) {
        state.showToast('Drain oil & coolant before certifying shell for crusher staging!');
        return false;
      }
      if (!v.fluids.spilledPenaltyApplied) {
        const fine = VEHICLE_ECONOMY.spillCleanupFine;
        audioEngine.playJamAlarm();
        updatedCash = Math.max(0, Math.round((updatedCash - fine) * 100) / 100);
        updatedRep = Math.max(0, updatedRep - VEHICLE_ECONOMY.spillRepPenalty);
        nextFluids = {
          ...v.fluids,
          spilledPenaltyApplied: true,
          spillCleanupFine: fine,
          disposalCostPaid: v.fluids.disposalCostPaid + fine,
        };
        updatedHistory = updatedHistory.map((rec) =>
          rec.vehicleId === v.id
            ? {
                ...rec,
                disposalExpenses: rec.disposalExpenses + fine,
                realizedProfit:
                  Math.round(
                    (rec.revenueFromSoldParts -
                      rec.purchasePrice -
                      rec.dismantlingExpenses -
                      (rec.disposalExpenses + fine)) *
                      100
                  ) / 100,
              }
            : rec
        );
      }
    }

    const shellStats = computeRemainingShellState({ ...v, fluids: nextFluids });
    audioEngine.playStripperComplete();
    haptic(24);

    set({
      cash: updatedCash,
      reputation: updatedRep,
      xp: state.xp + awardXp(25, state.difficulty),
      activeVehicle: {
        ...v,
        fluids: nextFluids,
        shellCompleted: true,
        shellRemainingWeightKg: shellStats.shellRemainingWeightKg,
        shellComposition: shellStats.shellComposition,
      },
      vehicleHistory: updatedHistory.map((rec) =>
        rec.vehicleId === v.id ? { ...rec, shellCompleted: true } : rec
      ),
    });
    state.showToast(
      `Vehicle shell stripped (${shellStats.shellRemainingWeightKg} kg remaining) — move to Shell Staging!`
    );
    scheduleAutosave(get);
    return true;
  },

  moveShellToStaging: () => {
    const state = get();
    const v = state.activeVehicle;
    if (!v) return false;
    if (!v.shellCompleted) {
      state.showToast('Complete dismantling & fluid handling before staging shell');
      return false;
    }

    const slotOffset = (state.stagedShells.length % 2) * 0.6;
    const stagedShell: VehicleState = {
      ...v,
      location: 'shell_staging',
      position: [
        SHELL_STAGING_POS[0],
        0,
        SHELL_STAGING_POS[2] + slotOffset,
      ],
      rotationY: Math.PI / 2,
    };

    audioEngine.playVehicleTow();
    haptic(22);

    set({
      activeVehicle: null,
      dismantlingJob: null,
      vehicleModalOpen: false,
      stagedShells: [stagedShell, ...state.stagedShells].slice(0, 6),
    });
    state.showToast('Stripped shell moved to Crusher Staging Pad — Dismantling Bay clear!');
    scheduleAutosave(get);
    return true;
  },

  setVehicleCrusherModalOpen: (open) => set({ vehicleCrusherModalOpen: open }),

  startShellTransportToCrusher: (vehicleId) => {
    const state = get();
    if (
      state.vehicleCrusher.cyclePhase !== 'idle' ||
      state.vehicleCrusher.loadedShell ||
      state.vehicleCrusher.transportingShell
    ) {
      state.showToast('Crusher is currently busy or loaded.');
      return false;
    }

    const shell = state.stagedShells.find((s) => s.id === vehicleId);
    const valid = validateShellForCrusher(shell);
    if (!valid.eligible || !shell) {
      state.showToast(valid.reason ?? 'Shell not eligible for crusher.');
      return false;
    }

    audioEngine.playVehicleTow();
    haptic(20);

    set({
      vehicleCrusher: {
        ...state.vehicleCrusher,
        cyclePhase: 'loading',
        transportProgress: 0,
        transportingShell: shell,
      },
      stagedShells: state.stagedShells.filter((s) => s.id !== vehicleId),
    });
    state.showToast(`Towing ${shell.modelName} into crusher loading sled...`);
    scheduleAutosave(get);
    return true;
  },

  toggleCrusherPlatformLock: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (cur.cyclePhase !== 'idle') {
      state.showToast('Cannot change platform lock while machine is cycling.');
      return false;
    }
    const next = !cur.platformLocked;
    audioEngine.playDoorLatch(next);
    haptic(12);
    set({
      vehicleCrusher: {
        ...cur,
        platformLocked: next,
        faultState:
          cur.faultState === 'platform_interlock' && next ? 'none' : cur.faultState,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  toggleCrusherGuards: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (cur.cyclePhase !== 'idle') {
      state.showToast('Cannot open safety guards while machine is cycling.');
      return false;
    }
    const next = !cur.guardsClosed;
    audioEngine.playCrusherGuardLock(next);
    haptic(12);
    set({
      vehicleCrusher: {
        ...cur,
        guardsClosed: next,
        faultState:
          cur.faultState === 'guard_interlock' && next ? 'none' : cur.faultState,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  toggleCrusherDischarge: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (cur.cyclePhase !== 'idle' && cur.crushProgress > 0.05) {
      state.showToast('Cannot open discharge gate while ram is extended.');
      return false;
    }
    const next = !cur.dischargeOpen;
    audioEngine.playDoorLatch(next);
    haptic(12);
    set({
      vehicleCrusher: {
        ...cur,
        dischargeOpen: next,
        faultState:
          cur.faultState === 'discharge_interlock' && !next ? 'none' : cur.faultState,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  toggleCrusherPower: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (cur.faultState === 'estop') {
      state.showToast('E-Stop active! Reset E-Stop before turning HPU on.');
      return false;
    }
    const next = !cur.hydraulicPowerOn;
    if (next) {
      audioEngine.playHydraulicPowerOn();
    } else {
      audioEngine.playStripperStop();
    }
    haptic(14);
    set({
      vehicleCrusher: {
        ...cur,
        hydraulicPowerOn: next,
        currentPressurePsi: next ? 280 : 0,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  setCrusherProgram: (program) => {
    const state = get();
    if (state.vehicleCrusher.cyclePhase !== 'idle') {
      state.showToast('Cannot change program during active compression cycle.');
      return;
    }
    audioEngine.playWheelClick();
    set({
      vehicleCrusher: {
        ...state.vehicleCrusher,
        program,
        faultState: state.vehicleCrusher.faultState === 'overpressure' ? 'none' : state.vehicleCrusher.faultState,
      },
    });
    scheduleAutosave(get);
  },

  startCrusherCycle: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (!cur.hydraulicPowerOn) {
      state.showToast('Turn HPU hydraulic power ONLINE first.');
      return false;
    }
    if (cur.faultState !== 'none') {
      state.showToast(`Cannot start: active fault (${cur.faultState}).`);
      return false;
    }
    if (!cur.loadedShell) {
      state.showToast('No vehicle shell loaded into crusher sled.');
      return false;
    }
    if (!cur.platformLocked) {
      state.showToast('SAFETY: Lock platform sled before crushing.');
      set({
        vehicleCrusher: { ...cur, faultState: 'platform_interlock', faultReason: 'Platform sled not locked.' },
      });
      return false;
    }
    if (!cur.guardsClosed) {
      state.showToast('SAFETY: Close safety side guards before crushing.');
      set({
        vehicleCrusher: { ...cur, faultState: 'guard_interlock', faultReason: 'Safety side guards open.' },
      });
      return false;
    }
    if (cur.uncollectedOutput) {
      state.showToast('Remove previous crushed cube from sled before starting new cycle.');
      return false;
    }

    audioEngine.playCrusherStartup();
    haptic(28);

    set({
      vehicleCrusher: {
        ...cur,
        cyclePhase: 'compressing',
        crushProgress: 0,
        dischargeOpen: false,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  retractCrusherPlaten: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    if (cur.cyclePhase === 'compressing') {
      state.showToast('Pause or wait for compression cycle to finish before retracting.');
      return false;
    }
    audioEngine.playHydraulicPowerOn();
    haptic(14);
    set({
      vehicleCrusher: {
        ...cur,
        cyclePhase: 'retracting',
      },
    });
    scheduleAutosave(get);
    return true;
  },

  collectCrushedShellOutput: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    const output = cur.uncollectedOutput;
    if (!output) {
      state.showToast('No crushed shell output ready to collect.');
      return false;
    }
    if (!cur.dischargeOpen) {
      state.showToast('Open front discharge gate to retrieve crushed shell cube.');
      return false;
    }
    if (state.heldItemId) {
      state.showToast('Hands full — drop held item first.');
      return false;
    }

    const newItemId = nextItemId('crushed_shell');
    const newItem: ScrapItemState = {
      id: newItemId,
      grade: 'crushed_vehicle_shell',
      weightKg: output.crushedWeightKg,
      position: [...CRUSHER_POS],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: output.contaminationRate,
      contaminationType: output.contaminationType,
      crushedShellMeta: output,
    };

    audioEngine.playPickup();
    haptic(25);

    set({
      heldItemId: newItemId,
      equippedTool: 'hands',
      items: [...state.items, newItem],
      vehicleCrusher: {
        ...cur,
        uncollectedOutput: null,
        loadedShell: null,
      },
    });
    state.showToast(`Collected ${output.compressionLabel} (${output.crushedWeightKg} kg) in hands!`);
    rollLedgerFind(get, set, 'car');
    scheduleAutosave(get);
    return true;
  },

  separateCrushedShellOutput: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    const output = cur.uncollectedOutput;
    if (!output) {
      state.showToast('No crushed shell output available for separation.');
      return false;
    }
    if (!cur.dischargeOpen) {
      state.showToast('Open discharge gate to access output separation bench.');
      return false;
    }

    const newItems: ScrapItemState[] = [];
    output.outputItems.forEach((spec, idx) => {
      const angle = idx * (Math.PI / 2);
      newItems.push({
        id: nextItemId(`sep_${spec.grade}`),
        grade: spec.grade,
        weightKg: spec.weightKg,
        position: [
          Math.round((CRUSHER_OUTPUT_POS[0] + Math.cos(angle) * 0.4) * 100) / 100,
          0.16,
          Math.round((CRUSHER_OUTPUT_POS[2] + Math.sin(angle) * 0.4) * 100) / 100,
        ],
        rotationY: angle,
        zone: 'yard',
        sortedBonus: false,
        owner: 'player',
        contaminationRate: spec.contaminationRate,
        contaminationType: spec.contaminationType,
        partConditionPct: spec.partConditionPct,
        sourceVehicleId: output.vehicleId,
      });
    });

    audioEngine.playShellSeparate();
    haptic(30);

    set({
      items: [...state.items, ...newItems],
      vehicleCrusher: {
        ...cur,
        uncollectedOutput: null,
        loadedShell: null,
      },
    });
    state.showToast(`Separated crushed shell into ${output.outputItems.length} sorted metal/ASR lots!`);
    rollLedgerFind(get, set, 'car');
    scheduleAutosave(get);
    return true;
  },

  triggerCrusherEStop: () => {
    audioEngine.playEStop();
    haptic(35);
    set({
      vehicleCrusher: {
        ...get().vehicleCrusher,
        faultState: 'estop',
        faultReason: 'Emergency stop activated by operator.',
        cyclePhase: 'idle',
        hydraulicPowerOn: false,
        currentPressurePsi: 0,
      },
    });
    get().showToast('EMERGENCY STOP ACTIVATED — Crusher halted.');
    scheduleAutosave(get);
  },

  resetCrusherEStop: () => {
    const cur = get().vehicleCrusher;
    if (cur.faultState !== 'estop') return;
    audioEngine.playHydraulicPowerOn();
    set({
      vehicleCrusher: {
        ...cur,
        faultState: 'none',
        faultReason: null,
      },
    });
    get().showToast('E-Stop reset — ready for hydraulic power.');
    scheduleAutosave(get);
  },

  clearCrusherFault: () => {
    audioEngine.playInspectTick();
    set({
      vehicleCrusher: {
        ...get().vehicleCrusher,
        faultState: 'none',
        faultReason: null,
      },
    });
    get().showToast('Crusher safety interlock cleared.');
    scheduleAutosave(get);
  },

  serviceVehicleCrusher: () => {
    const state = get();
    const cur = state.vehicleCrusher;
    const cost = applyCost(CRUSHER_CONFIG.serviceCost, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost} for hydraulic service seals & fluid flush.`);
      return false;
    }
    audioEngine.playCashRegister();
    haptic(24);

    set({
      cash: Math.max(0, Math.round((state.cash - cost) * 100) / 100),
      dailyStats: withOpex(state.dailyStats, cost),
      vehicleCrusher: {
        ...cur,
        conditionPct: 100,
        faultState: cur.faultState === 'hydraulic_low' ? 'none' : cur.faultState,
        faultReason: cur.faultState === 'hydraulic_low' ? null : cur.faultReason,
      },
    });
    state.showToast(`Serviced crusher HPU & seals for -$${cost} (100% restored)`);
    scheduleAutosave(get);
    return true;
  },

  tickVehicleCrusher: (dt) => {
    const state = get();
    const cur = state.vehicleCrusher;

    if (cur.cyclePhase === 'loading' && cur.transportingShell) {
      const nextProg = Math.min(1, cur.transportProgress + dt / CRUSHER_CONFIG.transportDurationSec);
      if (nextProg < 1) {
        set({
          vehicleCrusher: { ...cur, transportProgress: nextProg },
        });
        return;
      }
      const shell = cur.transportingShell;
      set({
        vehicleCrusher: {
          ...cur,
          cyclePhase: 'idle',
          transportProgress: 1,
          transportingShell: null,
          loadedShell: shell,
        },
      });
      state.showToast(`${shell.modelName} loaded into crusher sled. Ready for compression.`);
      return;
    }

    if (cur.cyclePhase === 'compressing' && cur.loadedShell) {
      const outcome = calculateCrusherOutcome(cur.loadedShell, cur.program, cur.conditionPct);
      const nextCrush = Math.min(1, cur.crushProgress + dt / Math.max(1.0, outcome.strokeDurationSec));
      const targetPsi = outcome.peakExpectedPsi;
      const curPsi = Math.round(targetPsi * Math.sin(nextCrush * (Math.PI / 2)));

      if (outcome.deterministicFault && nextCrush >= outcome.deterministicFault.atProgress) {
        audioEngine.playCrusherOverload();
        set({
          vehicleCrusher: {
            ...cur,
            cyclePhase: 'idle',
            crushProgress: outcome.deterministicFault.atProgress,
            currentPressurePsi: curPsi,
            faultState: outcome.deterministicFault.faultState,
            faultReason: outcome.deterministicFault.reason,
          },
        });
        state.showToast(`CRUSHER FAULT: ${outcome.deterministicFault.reason}`);
        return;
      }

      if (nextCrush < 1) {
        set({
          vehicleCrusher: {
            ...cur,
            crushProgress: nextCrush,
            currentPressurePsi: curPsi,
          },
        });
        return;
      }

      emitParticles('sparks', [CRUSHER_POS[0], 1.1, CRUSHER_POS[2]], 18);
      const valuations = estimateCrushedShellValues(outcome, state.marketMultipliers);
      const energyCost = applyCost(outcome.energyCost, state.difficulty);
      const disposalFee = applyCost(outcome.residueDisposalFee, state.difficulty);
      const crushedMeta: CrushedVehicleShellMeta = {
        crushedId: nextItemId('crushed_meta'),
        vehicleId: cur.loadedShell.id,
        modelName: cur.loadedShell.modelName,
        vinShort: cur.loadedShell.vinShort,
        paintColor: cur.loadedShell.paintColor,
        program: cur.program,
        originalShellWeightKg: outcome.originalWeightKg,
        crushedWeightKg: outcome.crushedWeightKg,
        dimensionsCm: outcome.dimensionsCm,
        compressionQualityPct: outcome.compressionQualityPct,
        compressionLabel: outcome.compressionLabel,
        energyCostPaid: energyCost,
        residueDisposalFeePaid: disposalFee,
        contaminationRate: outcome.contaminationRate,
        contaminationType: outcome.contaminationType,
        recoveredBreakdown: outcome.recoveredBreakdown,
        outputItems: outcome.outputItems,
        producedDay: state.dayNumber,
        estimatedCubeValue: valuations.estimatedCubeValue,
        estimatedSeparatedValue: valuations.estimatedSeparatedValue,
      };

      const nextCondition = Math.max(10, cur.conditionPct - outcome.wearLoss);
      const nextTotalKg = state.vehicleCrusher.totalCrushedKg + outcome.crushedWeightKg;
      const nextTotalShells = state.vehicleCrusher.totalShellsCrushed + 1;
      const nextEnergyCost = state.vehicleCrusher.totalEnergyCostPaid + energyCost;
      const nextDisposalCost = state.vehicleCrusher.totalDisposalCostPaid + disposalFee;

      const spentTotal = Math.round((energyCost + disposalFee) * 100) / 100;
      const updatedCash = Math.max(0, Math.round((state.cash - spentTotal) * 100) / 100);

      audioEngine.playShellSeparate();
      haptic(34);
      set({
        cash: updatedCash,
        dailyStats: {
          ...withOpex(state.dailyStats, spentTotal),
          crusherCycles: (state.dailyStats.crusherCycles ?? 0) + 1,
          crusherKg:
            Math.round(((state.dailyStats.crusherKg ?? 0) + outcome.crushedWeightKg) * 10) / 10,
        },
        vehicleCrusher: {
          ...cur,
          cyclePhase: 'idle',
          crushProgress: 1,
          currentPressurePsi: 0,
          conditionPct: nextCondition,
          uncollectedOutput: crushedMeta,
          totalShellsCrushed: nextTotalShells,
          totalCrushedKg: nextTotalKg,
          totalEnergyCostPaid: nextEnergyCost,
          totalDisposalCostPaid: nextDisposalCost,
        },
        vehicleHistory: state.vehicleHistory.map((rec) =>
          rec.vehicleId === cur.loadedShell?.id
            ? {
                ...rec,
                crushingExpenses: Math.round(((rec.crushingExpenses ?? 0) + spentTotal) * 100) / 100,
                crushedCompleted: true,
                shellRecoveredKg: outcome.crushedWeightKg,
                realizedProfit: Math.round(
                  (rec.revenueFromSoldParts -
                    rec.purchasePrice -
                    rec.dismantlingExpenses -
                    rec.disposalExpenses -
                    ((rec.crushingExpenses ?? 0) + spentTotal)) *
                    100
                ) / 100,
              }
            : rec
        ),
      });
      state.showToast(`Successfully crushed ${cur.loadedShell.modelName} into ${outcome.compressionLabel} (-$${spentTotal.toFixed(2)} energy/disposal)`);
      return;
    }

    if (cur.cyclePhase === 'retracting') {
      const nextProg = Math.max(0, cur.crushProgress - dt / 3.2);
      if (nextProg > 0) {
        set({
          vehicleCrusher: { ...cur, crushProgress: nextProg, currentPressurePsi: Math.round(cur.currentPressurePsi * 0.9) },
        });
        return;
      }
      set({
        vehicleCrusher: { ...cur, cyclePhase: 'idle', crushProgress: 0, currentPressurePsi: 0 },
      });
      return;
    }
  },

  mountForklift: () => {
    const state = get();
    const cur = state.forklift;
    if (cur.isMounted) return false;
    const dx = cur.position[0] - state.playerPosition[0];
    const dz = cur.position[2] - state.playerPosition[2];
    const dist = Math.hypot(dx, dz);
    if (dist > 3.6) {
      state.showToast('Too far from forklift cabin — walk closer to operator seat.');
      return false;
    }
    audioEngine.playDoorLatch(false);
    haptic(18);
    set({
      forklift: {
        ...cur,
        isMounted: true,
      },
    });
    state.showToast('Mounted Forklift — Start engine to drive!');
    scheduleAutosave(get);
    return true;
  },

  dismountForklift: () => {
    const state = get();
    const cur = state.forklift;
    if (!cur.isMounted) return false;
    if (Math.abs(cur.speed) > 0.25) {
      state.showToast('Come to a complete stop before dismounting!');
      return false;
    }
    audioEngine.playDoorLatch(true);
    haptic(14);

    const sinY = Math.sin(cur.rotationY);
    const cosY = Math.cos(cur.rotationY);
    const exitX = cur.position[0] - cosY * 1.35;
    const exitZ = cur.position[2] + sinY * 1.35;

    set({
      playerPosition: [
        Math.max(YARD_BOUNDS.minX + 0.5, Math.min(YARD_BOUNDS.maxX - 0.5, exitX)),
        0,
        Math.max(YARD_BOUNDS.minZ + 0.5, Math.min(YARD_BOUNDS.maxZ - 0.5, exitZ)),
      ],
      playerYaw: cur.rotationY,
      cameraMode: 'fps',
      forklift: {
        ...cur,
        isMounted: false,
        speed: 0,
        parkingBrake: true,
      },
    });
    resetForkliftInputs();
    state.showToast('Exited forklift cabin.');
    scheduleAutosave(get);
    return true;
  },

  toggleForkliftEngine: () => {
    const state = get();
    const cur = state.forklift;
    if (!cur.engineRunning) {
      if (cur.fuelLiters <= 0.1) {
        state.showToast('Diesel fuel tank empty! Refuel forklift first.');
        return false;
      }
      audioEngine.playForkliftEngineStart();
      haptic(24);
      set({
        forklift: {
          ...cur,
          engineRunning: true,
          parkingBrake: false,
        },
      });
      state.showToast('Diesel Engine Started — Hydraulic Mast Online.');
    } else {
      audioEngine.playForkliftEngineStop();
      haptic(14);
      set({
        forklift: {
          ...cur,
          engineRunning: false,
          speed: 0,
          parkingBrake: true,
        },
      });
      state.showToast('Engine Shutdown — Parking Brake Set.');
    }
    scheduleAutosave(get);
    return true;
  },

  toggleForkliftParkingBrake: () => {
    const state = get();
    const cur = state.forklift;
    const next = !cur.parkingBrake;
    audioEngine.playDoorLatch(next);
    haptic(12);
    set({
      forklift: {
        ...cur,
        parkingBrake: next,
        speed: next ? 0 : cur.speed,
      },
    });
    state.showToast(next ? 'Parking Brake ENGAGED' : 'Parking Brake RELEASED');
    scheduleAutosave(get);
    return true;
  },

  honkForkliftHorn: () => {
    audioEngine.playForkliftHorn();
    haptic(22);
  },

  pickUpNearbyLoadWithForklift: () => {
    const state = get();
    const cur = state.forklift;
    if (cur.carriedLoad) {
      state.showToast('Forks already carrying a load — deposit it first!');
      return false;
    }
    const candidates = scanForkliftPickupCandidates(cur, state.items);
    if (candidates.length === 0) {
      state.showToast('No compatible pallets or crushed cubes in front of forks.');
      return false;
    }
    const best = candidates[0];
    if (!best.canPickUp) {
      state.showToast(best.rejectionReason ?? 'Cannot pick up load — check alignment and height.');
      return false;
    }

    const unpurchased = best.items.some((i) => i.owner === 'customer_offer');
    if (unpurchased) {
      state.showToast('Cannot lift customer scrap before purchasing delivery!');
      return false;
    }

    audioEngine.playForkliftClunk();
    haptic(28);

    const [fx, fy, fz] = computeForkTipsPosition(cur.position, cur.rotationY, cur.forkHeight, cur.mastTilt);

    const updatedItems = state.items.map((i) => {
      if (best.items.some((b) => b.id === i.id)) {
        return {
          ...i,
          zone: 'forklift_forks' as const,
          position: [fx, fy, fz] as [number, number, number],
        };
      }
      return i;
    });

    const carriedLoad: ForkliftCarriedLoad = {
      loadType: best.loadType,
      itemIds: best.items.map((i) => i.id),
      label: best.label,
      totalWeightKg: best.totalWeightKg,
      dimensionsCm: best.dimensionsCm,
      baleCount: best.loadType === 'pallet_bales' ? best.items.length : undefined,
      ingotStream:
        best.loadType === 'ingot_pallet'
          ? best.items[0]?.grade === 'copper_ingot'
            ? 'copper'
            : 'aluminum'
          : undefined,
      ingotCount: best.loadType === 'ingot_pallet' ? best.items.length : undefined,
    };

    set({
      items: updatedItems,
      forklift: {
        ...cur,
        carriedLoad,
      },
    });
    state.showToast(`Loaded ${best.label} (${best.totalWeightKg.toFixed(0)} kg) on forks!`);
    scheduleAutosave(get);
    return true;
  },

  depositCarriedLoadFromForklift: () => {
    const state = get();
    const cur = state.forklift;
    const load = cur.carriedLoad;
    if (!load) {
      state.showToast('No load carried on forks to deposit.');
      return false;
    }
    const [fx, _fy, fz] = computeForkTipsPosition(cur.position, cur.rotationY, cur.forkHeight, cur.mastTilt);
    const onScale = isPointInsideScale(fx, fz);
    const onBaleStorage = Math.hypot(fx - BALE_STORAGE_POS[0], fz - BALE_STORAGE_POS[2]) <= 1.25;
    const onFoundryCharge = isPointInsideFoundryChargePad(fx, fz);
    const onFoundryCooling = isPointInsideFoundryCoolingRack(fx, fz);

    let targetZone: ScrapItemState['zone'] = 'yard';
    let targetPos: [number, number, number] = [
      Math.round(fx * 100) / 100,
      0.16,
      Math.round(fz * 100) / 100,
    ];

    if (onScale) {
      targetZone = 'scale';
      targetPos = [...SCALE_FORK_DROP_POS];
      audioEngine.playScaleBeep();
      state.showToast(`Deposited ${load.label} onto Platform Scale deck!`);
    } else if (onFoundryCharge) {
      targetZone = 'foundry_charge';
      targetPos = [FOUNDRY_CHARGE_PAD_POS[0], 0.2, FOUNDRY_CHARGE_PAD_POS[2]];
      audioEngine.playMetalClank();
      state.showToast(`Staged ${load.label} onto Foundry Charging Pad!`);
    } else if (onFoundryCooling && load.loadType === 'ingot_pallet') {
      targetZone = 'foundry_ingot_pallet';
      targetPos = [FOUNDRY_COOLING_RACK_POS[0], 0.24, FOUNDRY_COOLING_RACK_POS[2]];
      audioEngine.playMetalClank();
      state.showToast(`Returned ${load.label} to Foundry Cooling Pallet!`);
    } else if (onBaleStorage && load.loadType === 'pallet_bales') {
      targetZone = 'bale_storage';
      targetPos = [BALE_STORAGE_POS[0], 0.24, BALE_STORAGE_POS[2]];
      audioEngine.playMetalClank();
      state.showToast(`Restocked ${load.label} on Bale Storage Pallet!`);
    } else {
      audioEngine.playForkliftDeposit();
      state.showToast(`Deposited ${load.label} on yard ground.`);
    }

    haptic(20);

    const scaleTaken: Array<[number, number]> = state.items
      .filter((i) => i.zone === 'scale' && !load.itemIds.includes(i.id))
      .map((i) => [i.position[0], i.position[2]]);
    const updatedItems = state.items.map((i, idx) => {
      if (load.itemIds.includes(i.id) && targetZone === 'scale') {
        const slot = nextScaleSlot(scaleTaken);
        scaleTaken.push([slot[0], slot[2]]);
        return { ...i, zone: targetZone, position: slot };
      }
      if (load.itemIds.includes(i.id)) {
        const offsetX = targetZone === 'foundry_ingot_pallet' ? ((idx % 3) - 1) * 0.32 : 0;
        const offsetZ = targetZone === 'foundry_ingot_pallet' ? (Math.floor(idx / 3) % 2) * 0.32 - 0.16 : 0;
        return {
          ...i,
          zone: targetZone,
          position: [
            Math.round((targetPos[0] + offsetX) * 100) / 100,
            targetPos[1],
            Math.round((targetPos[2] + offsetZ) * 100) / 100,
          ] as [number, number, number],
        };
      }
      return i;
    });

    set({
      items: updatedItems,
      forklift: {
        ...cur,
        carriedLoad: null,
      },
    });
    scheduleAutosave(get);
    return true;
  },

  refuelForklift: () => {
    const state = get();
    const cur = state.forklift;
    const needed = FORKLIFT_CONFIG.fuelCapacityLiters - cur.fuelLiters;
    if (needed <= 0.5) {
      state.showToast('Diesel fuel tank is full (45.0 L).');
      return false;
    }
    const cost = applyCost(needed * FORKLIFT_CONFIG.refuelCostPerLiter, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost.toFixed(2)} for ${needed.toFixed(1)} L diesel.`);
      return false;
    }
    audioEngine.playFluidDrain();
    haptic(24);
    set({
      cash: Math.max(0, Math.round((state.cash - cost) * 100) / 100),
      dailyStats: withOpex(state.dailyStats, cost),
      forklift: {
        ...cur,
        fuelLiters: FORKLIFT_CONFIG.fuelCapacityLiters,
      },
    });
    state.showToast(`Refueled +${needed.toFixed(1)} L diesel for -$${cost.toFixed(2)}.`);
    scheduleAutosave(get);
    return true;
  },

  serviceForklift: () => {
    const state = get();
    const cur = state.forklift;
    const cost = applyCost(FORKLIFT_CONFIG.serviceCostBase, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost} for hydraulic mast lubrication and engine service.`);
      return false;
    }
    audioEngine.playCashRegister();
    haptic(24);
    set({
      cash: Math.max(0, Math.round((state.cash - cost) * 100) / 100),
      dailyStats: withOpex(state.dailyStats, cost),
      forklift: {
        ...cur,
        conditionPct: 100,
      },
    });
    state.showToast(`Forklift serviced & lubricated for -$${cost} (100% restored)`);
    scheduleAutosave(get);
    return true;
  },

  cycleForkliftCamera: () => {
    const modes: CameraMode[] = ['fps', 'tps', 'forks', 'overview'];
    const cur = get().cameraMode;
    const next = modes[(modes.indexOf(cur) + 1) % modes.length];
    get().setCameraMode(next);
  },

  tickForkliftDrive: (dt, inputs) => {
    const state = get();
    if (!state.forklift.isMounted) return;
    const turboLv = state.upgrades.forklift_turbo ?? 0;
    const prevFuel = state.forklift.fuelLiters;
    const rawUpdated = updateForkliftKinematics(
      state.forklift,
      inputs,
      dt * (1 + turboLv * 0.15),
      YARD_BOUNDS
    );
    const [cx, cz] = resolveYardCircleCollision(
      rawUpdated.position[0],
      rawUpdated.position[2],
      0.95,
      YARD_BOUNDS
    );
    const fuelRefund =
      turboLv > 0 ? (prevFuel - rawUpdated.fuelLiters) * Math.min(0.45, turboLv * 0.15) : 0;
    const updated: ForkliftState = {
      ...rawUpdated,
      position: [Math.round(cx * 1000) / 1000, 0, Math.round(cz * 1000) / 1000],
      fuelLiters: Math.min(45, rawUpdated.fuelLiters + fuelRefund),
    };

    if (inputs.brake && Math.abs(state.forklift.speed) > 1.8) {
      emitParticles('dust', [updated.position[0], 0.1, updated.position[2]], 5);
    }

    let updatedItems = state.items;
    if (updated.carriedLoad) {
      const [fx, fy, fz] = computeForkTipsPosition(
        updated.position,
        updated.rotationY,
        updated.forkHeight,
        updated.mastTilt
      );
      const itemIds = updated.carriedLoad.itemIds;
      updatedItems = state.items.map((i) => {
        if (itemIds.includes(i.id)) {
          return {
            ...i,
            position: [fx, fy + 0.12, fz],
            rotationY: updated.rotationY,
          };
        }
        return i;
      });
    }

    set({
      forklift: updated,
      items: updatedItems,
    });
    if (Math.abs(updated.speed) > 0.6 && !state.guideFlags.includes('forklift_drove')) {
      get().markGuideFlag('forklift_drove');
    }
  },

  toggleFoundryHatch: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.doorLocked) {
      state.showToast('Unlock mechanical safety latch before opening charging hatch.');
      return false;
    }
    if (
      cur.cyclePhase === 'heating' ||
      cur.cyclePhase === 'molten_ready' ||
      cur.cyclePhase === 'pouring'
    ) {
      state.showToast('Cannot open charging hatch while furnace holds hot molten metal!');
      return false;
    }
    const nextOpen = !cur.hatchOpen;
    audioEngine.playDoorLatch(!nextOpen);
    haptic(14);
    set({
      foundry: {
        ...cur,
        hatchOpen: nextOpen,
        faultState: cur.faultState === 'hatch_interlock' ? 'none' : cur.faultState,
        faultReason: cur.faultState === 'hatch_interlock' ? null : cur.faultReason,
      },
    });
    state.showToast(nextOpen ? 'Furnace charging hatch OPEN.' : 'Furnace charging hatch CLOSED.');
    scheduleAutosave(get);
    return true;
  },

  toggleFoundryLock: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.hatchOpen && !cur.doorLocked) {
      state.showToast('Close furnace charging hatch before locking safety interlock.');
      return false;
    }
    if (cur.cyclePhase === 'heating' || cur.cyclePhase === 'pouring') {
      state.showToast('Safety interlock cannot be unlocked during active heating/pouring.');
      return false;
    }
    const nextLocked = !cur.doorLocked;
    audioEngine.playDoorLatch(nextLocked);
    haptic(14);
    set({
      foundry: {
        ...cur,
        doorLocked: nextLocked,
        faultState: cur.faultState === 'hatch_interlock' && nextLocked ? 'none' : cur.faultState,
        faultReason: cur.faultState === 'hatch_interlock' && nextLocked ? null : cur.faultReason,
      },
    });
    state.showToast(
      nextLocked
        ? 'Furnace safety latch LOCKED & sealed.'
        : 'Furnace safety latch UNLOCKED.'
    );
    scheduleAutosave(get);
    return true;
  },

  loadFeedstockIntoFoundry: (itemId) => {
    const state = get();
    const cur = state.foundry;
    const targetId = itemId ?? state.heldItemId;
    if (!targetId) {
      state.showToast('Hold eligible copper/aluminum scrap or select from yard to charge furnace.');
      return false;
    }
    const item = state.items.find((i) => i.id === targetId);
    if (!item) return false;

    const validation = validateFoundryFeedstock(item, cur);
    if (!validation.valid || !validation.stream) {
      audioEngine.playDealRejected();
      state.showToast(validation.reason ?? 'Item cannot be smelted in foundry.');
      return false;
    }

    const loadedEntry: FoundryLoadedItem = {
      itemId: item.id,
      grade: item.grade,
      weightKg: item.weightKg,
      contaminationRate: item.contaminationRate ?? 0,
      contaminationType: item.contaminationType ?? 'none',
      label: item.partMeta?.label ?? MATERIAL_REGISTRY[item.grade].name,
    };

    const nextLoaded = [...cur.loadedItems, loadedEntry];
    const nextStream = cur.stream ?? validation.stream;
    const streamCfg = FOUNDRY_CONFIG[nextStream];
    const nextTargetTemp =
      cur.stream === null ? streamCfg.optimalTempC : cur.targetTempC;

    audioEngine.playMetalClank();
    haptic(18);

    set({
      heldItemId: state.heldItemId === item.id ? null : state.heldItemId,
      items: state.items.filter((i) => i.id !== item.id),
      foundry: {
        ...cur,
        stream: nextStream,
        cyclePhase: 'charging',
        loadedItems: nextLoaded,
        targetTempC: nextTargetTemp,
        faultState: cur.faultState === 'casting_unavailable' ? 'none' : cur.faultState,
        faultReason: cur.faultState === 'casting_unavailable' ? null : cur.faultReason,
      },
    });
    state.showToast(
      `Charged ${item.weightKg.toFixed(1)} kg ${MATERIAL_REGISTRY[item.grade].shortLabel} into ${nextStream.toUpperCase()} crucible.`
    );
    scheduleAutosave(get);
    return true;
  },

  loadChargePadContainerIntoFoundry: () => {
    const state = get();
    const cur = state.foundry;
    const padItems = state.items.filter(
      (i) => i.zone === 'foundry_charge' && i.owner !== 'customer_offer'
    );
    if (padItems.length === 0) {
      state.showToast('No staged feedstock on Foundry Charging Pad.');
      return false;
    }

    let workingFoundry = { ...cur };
    const loadedIds: string[] = [];
    const addedEntries: FoundryLoadedItem[] = [];
    let lastRejection: string | undefined;

    for (const item of padItems) {
      const check = validateFoundryFeedstock(item, workingFoundry);
      if (!check.valid || !check.stream) {
        lastRejection = check.reason;
        continue;
      }
      const entry: FoundryLoadedItem = {
        itemId: item.id,
        grade: item.grade,
        weightKg: item.weightKg,
        contaminationRate: item.contaminationRate ?? 0,
        contaminationType: item.contaminationType ?? 'none',
        label: item.partMeta?.label ?? MATERIAL_REGISTRY[item.grade].name,
      };
      addedEntries.push(entry);
      loadedIds.push(item.id);
      workingFoundry = {
        ...workingFoundry,
        stream: workingFoundry.stream ?? check.stream,
        cyclePhase: 'charging',
        loadedItems: [...workingFoundry.loadedItems, entry],
      };
    }

    if (addedEntries.length === 0) {
      audioEngine.playDealRejected();
      state.showToast(lastRejection ?? 'Staged charge pad items cannot enter current crucible batch.');
      return false;
    }

    const nextStream = workingFoundry.stream!;
    const streamCfg = FOUNDRY_CONFIG[nextStream];
    const nextTargetTemp =
      cur.stream === null ? streamCfg.optimalTempC : cur.targetTempC;

    audioEngine.playMetalClank();
    haptic(22);

    set({
      items: state.items.filter((i) => !loadedIds.includes(i.id)),
      foundry: {
        ...workingFoundry,
        targetTempC: nextTargetTemp,
      },
    });
    state.showToast(
      `Loaded ${addedEntries.length} lot(s) from Charge Pad into ${nextStream.toUpperCase()} furnace.`
    );
    scheduleAutosave(get);
    return true;
  },

  unloadLastFoundryItem: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.loadedItems.length === 0) {
      state.showToast('Furnace crucible is empty.');
      return;
    }
    if (cur.cyclePhase !== 'idle' && cur.cyclePhase !== 'charging') {
      state.showToast('Cannot unload metal after heating cycle has begun.');
      return;
    }
    if (!cur.hatchOpen || cur.doorLocked) {
      state.showToast('Unlock and open charging hatch to unload scrap.');
      return;
    }

    const removed = cur.loadedItems[cur.loadedItems.length - 1];
    const nextLoaded = cur.loadedItems.slice(0, -1);
    const restoredItem: ScrapItemState = {
      id: removed.itemId,
      grade: removed.grade,
      weightKg: removed.weightKg,
      position: [
        FOUNDRY_CHARGE_PAD_POS[0],
        0.2,
        FOUNDRY_CHARGE_PAD_POS[2],
      ],
      rotationY: 0,
      zone: 'foundry_charge',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: removed.contaminationRate,
      contaminationType: removed.contaminationType,
    };

    audioEngine.playPickup();
    set({
      items: [...state.items, restoredItem],
      foundry: {
        ...cur,
        loadedItems: nextLoaded,
        stream: nextLoaded.length === 0 ? null : cur.stream,
        cyclePhase: nextLoaded.length === 0 ? 'idle' : 'charging',
      },
    });
    state.showToast(`Returned ${removed.weightKg.toFixed(1)} kg ${MATERIAL_REGISTRY[removed.grade].shortLabel} to Charge Pad.`);
    scheduleAutosave(get);
  },

  toggleFoundryPower: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.faultState === 'estop') {
      state.showToast('Reset Foundry Emergency Stop before powering furnace.');
      return false;
    }
    const nextOn = !cur.powerOn;
    if (nextOn) {
      audioEngine.playFurnaceIgnite();
      haptic(18);
      set({
        foundry: {
          ...cur,
          powerOn: true,
        },
      });
      state.showToast('Foundry Induction Power ONLINE.');
    } else {
      const wasHeating = cur.cyclePhase === 'heating';
      audioEngine.playStripperStop();
      set({
        foundry: {
          ...cur,
          powerOn: false,
          faultState: wasHeating ? 'heating_interrupted' : cur.faultState,
          faultReason: wasHeating
            ? 'Furnace power shut off mid-heat. Charge preserved — power ON and resume heating.'
            : cur.faultReason,
        },
      });
      state.showToast(
        wasHeating
          ? 'Heating interrupted! Crucible charge preserved safely.'
          : 'Foundry power OFF.'
      );
    }
    scheduleAutosave(get);
    return true;
  },

  setFoundryTargetTemp: (tempC) => {
    const state = get();
    const cur = state.foundry;
    const clamped = Math.max(680, Math.min(1320, Math.round(tempC)));
    audioEngine.playWheelClick();
    set({
      foundry: {
        ...cur,
        targetTempC: clamped,
      },
    });
    scheduleAutosave(get);
  },

  startFoundryHeating: () => {
    const state = get();
    const cur = state.foundry;

    if (cur.faultState === 'estop') {
      audioEngine.playFoundryAlarm();
      state.showToast('E-STOP active — reset Emergency Stop before heating.');
      return false;
    }
    if (cur.conditionPct <= 15) {
      audioEngine.playFoundryAlarm();
      set({
        foundry: {
          ...cur,
          faultState: 'wear_lockout',
          faultReason: 'Refractory crucible lining critically worn (<=15%). Service furnace first.',
        },
      });
      state.showToast('Service worn furnace refractory lining before firing!');
      return false;
    }
    if (cur.loadedItems.length === 0) {
      state.showToast('Load Copper or Aluminum feedstock into furnace first.');
      return false;
    }
    if (cur.hatchOpen || !cur.doorLocked) {
      audioEngine.playFoundryAlarm();
      set({
        foundry: {
          ...cur,
          faultState: 'hatch_interlock',
          faultReason: 'SAFETY INTERLOCK: Close and lock charging hatch before heating.',
        },
      });
      state.showToast('SAFETY: Close and lock charging hatch first!');
      return false;
    }
    if (!cur.powerOn) {
      state.showToast('Turn Foundry Induction Power ONLINE first.');
      return false;
    }
    if (
      cur.faultState !== 'none' &&
      cur.faultState !== 'heating_interrupted'
    ) {
      state.showToast(`Resolve active fault (${cur.faultState}) before heating.`);
      return false;
    }
    if (cur.cyclePhase === 'molten_ready' || cur.cyclePhase === 'pouring' || cur.cyclePhase === 'cooling' || cur.cyclePhase === 'ingots_ready') {
      state.showToast('Batch already heated or in casting/cooling stage.');
      return false;
    }

    const preview = calculateSmeltPreview(cur.loadedItems, cur.conditionPct, cur.targetTempC);
    if (!preview) return false;

    // Deduct utility & flux cost once per batch (difficulty cost)
    const batchCost = applyCost(preview.totalOperatingCost, state.difficulty);
    let nextCash = state.cash;
    let paidCost = cur.currentBatchCostPaid;
    let chargedThisCall = false;
    let nextTotalOpCost = cur.totalOperatingCostPaid;
    let newlyPaidCost = 0;

    if (paidCost <= 0) {
      if (state.cash < batchCost) {
        audioEngine.playFoundryAlarm();
        set({
          foundry: {
            ...cur,
            faultState: 'low_utility',
            faultReason: `Need $${batchCost.toFixed(2)} for furnace power & flux consumables.`,
          },
        });
        state.showToast(`Insufficient funds ($${batchCost.toFixed(2)} needed) for heating cycle.`);
        return false;
      }
      nextCash = Math.max(0, Math.round((state.cash - batchCost) * 100) / 100);
      paidCost = batchCost;
      chargedThisCall = true;
      newlyPaidCost = batchCost;
      nextTotalOpCost = Math.round((cur.totalOperatingCostPaid + paidCost) * 100) / 100;
    }

    audioEngine.playFurnaceIgnite();
    haptic(25);

    set({
      cash: nextCash,
      // Ledger the charge actually taken this call (paidCost is already
      // positive here, so re-testing it would skip the opex entry).
      dailyStats: chargedThisCall
        ? withOpex(state.dailyStats, newlyPaidCost)
        : state.dailyStats,
      foundry: {
        ...cur,
        cyclePhase: 'heating',
        faultState: 'none',
        faultReason: null,
        currentBatchCostPaid: paidCost,
        totalOperatingCostPaid: nextTotalOpCost,
      },
    });
    state.showToast(
      `Heating ${preview.stream.toUpperCase()} batch toward ${cur.targetTempC}°C (-$${paidCost > 0 ? paidCost.toFixed(2) : '0.00'} power/flux).`
    );
    scheduleAutosave(get);
    return true;
  },

  interruptFoundryHeating: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.cyclePhase !== 'heating') {
      state.showToast('Furnace is not currently heating.');
      return false;
    }
    audioEngine.playStripperStop();
    set({
      foundry: {
        ...cur,
        powerOn: false,
        faultState: 'heating_interrupted',
        faultReason: 'Heating paused by operator — charge safely retained in crucible.',
      },
    });
    state.showToast('Heating paused — charge safely held in furnace.');
    scheduleAutosave(get);
    return true;
  },

  startMoltenPour: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.faultState === 'estop' || (cur.faultState !== 'none')) {
      audioEngine.playFoundryAlarm();
      state.showToast(`Clear fault (${cur.faultState}) before pouring molten metal.`);
      return false;
    }
    if (cur.activeBatchOutput) {
      audioEngine.playFoundryAlarm();
      set({
        foundry: {
          ...cur,
          faultState: 'casting_unavailable',
          faultReason: 'Casting moulds are occupied by previous batch — collect ingots first.',
        },
      });
      state.showToast('Casting moulds unavailable — collect existing ingots first!');
      return false;
    }
    if (cur.cyclePhase !== 'molten_ready') {
      state.showToast('Heat feedstock to molten temperature before pouring into moulds.');
      return false;
    }

    audioEngine.playMoltenPour();
    haptic(28);

    set({
      foundry: {
        ...cur,
        cyclePhase: 'pouring',
        phaseProgress: 0,
      },
    });
    state.showToast(`Pouring molten ${cur.stream?.toUpperCase() ?? 'metal'} into ingot moulds...`);
    scheduleAutosave(get);
    return true;
  },

  collectFoundryIngots: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.cyclePhase === 'cooling') {
      audioEngine.playFoundryAlarm();
      set({
        foundry: {
          ...cur,
          faultState: 'cooling_incomplete',
          faultReason: `Ingots still hot (${Math.round(cur.temperatureC)}°C) — wait until cooling finishes (<${FOUNDRY_CONFIG.safeHandlingTempC}°C).`,
        },
      });
      state.showToast('DANGER: Ingots still molten/hot! Wait for cooling cycle to finish.');
      return false;
    }
    if (!cur.activeBatchOutput || cur.cyclePhase !== 'ingots_ready') {
      state.showToast('No solidified ingots ready on the casting table.');
      return false;
    }

    const batch = cur.activeBatchOutput;
    const grade: MetalGradeId =
      batch.stream === 'copper' ? 'copper_ingot' : 'aluminum_ingot';

    const existingPalletCount = state.items.filter(
      (i) => i.zone === 'foundry_ingot_pallet'
    ).length;

    const spawnedIngots: ScrapItemState[] = batch.ingotWeightEachKg.map((w, idx) => {
      const slot = existingPalletCount + idx;
      const col = slot % 3;
      const row = Math.floor(slot / 3) % 2;
      const layer = Math.floor(slot / 6);
      return {
        id: nextItemId(batch.stream === 'copper' ? 'cu_ingot' : 'al_ingot'),
        grade,
        weightKg: w,
        position: [
          Math.round((FOUNDRY_COOLING_RACK_POS[0] - 0.35 + col * 0.35) * 100) / 100,
          Math.round((0.24 + layer * 0.14) * 100) / 100,
          Math.round((FOUNDRY_COOLING_RACK_POS[2] - 0.25 + row * 0.5) * 100) / 100,
        ],
        rotationY: 0,
        zone: 'foundry_ingot_pallet',
        sortedBonus: false,
        owner: 'player',
        contaminationRate: 0,
        contaminationType: 'none',
        ingotMeta: {
          batchId: batch.batchId,
          stream: batch.stream,
          totalBatchFeedstockKg: batch.originalFeedstockKg,
          ingotWeightKg: w,
          ingotIndex: idx + 1,
          ingotCount: batch.ingotCount,
          purityPct: batch.purityPct,
          qualityGrade: batch.qualityGrade,
          recoveryYieldPct: batch.recoveryYieldPct,
          sourceMaterialLabel: batch.sourceMaterialLabel,
          productionCostPaid: batch.productionCostPaid,
          producedDay: state.dayNumber,
          contaminationRate: 0,
        },
      };
    });

    audioEngine.playIngotCollect();
    haptic(25);

    set({
      xp: state.xp + awardXp(22, state.difficulty),
      items: [...state.items, ...spawnedIngots],
      foundry: {
        ...cur,
        stream: null,
        powerOn: false,
        cyclePhase: 'idle',
        phaseProgress: 0,
        currentBatchCostPaid: 0,
        activeBatchOutput: null,
        faultState: 'none',
        faultReason: null,
      },
    });
    state.showToast(
      `Stacked ${spawnedIngots.length} ${batch.qualityGrade} ${batch.stream.toUpperCase()} ingot(s) (${batch.totalIngotsKg.toFixed(1)} kg) onto Cooling Pallet!`
    );
    rollMachineFind(get, set, 'foundry');
    scheduleAutosave(get);
    return true;
  },

  collectFoundryResidue: () => {
    const state = get();
    const cur = state.foundry;
    if (cur.uncollectedResidueKg < 0.05) {
      state.showToast('Slag & dross catch drum is empty.');
      return false;
    }
    const slagWeight = Math.round(cur.uncollectedResidueKg * 100) / 100;
    const slagId = nextItemId('slag');
    const handEmpty = !state.heldItemId;

    const slagItem: ScrapItemState = {
      id: slagId,
      grade: 'foundry_slag',
      weightKg: slagWeight,
      position: [...FOUNDRY_RESIDUE_POS],
      rotationY: 0,
      zone: 'yard',
      sortedBonus: false,
      owner: 'player',
      contaminationRate: 0,
      contaminationType: 'none',
    };

    audioEngine.playMetalClank();
    haptic(16);

    set({
      heldItemId: handEmpty ? slagId : state.heldItemId,
      equippedTool: handEmpty ? 'hands' : state.equippedTool,
      items: [...state.items, slagItem],
      foundry: {
        ...cur,
        uncollectedResidueKg: 0,
      },
    });
    state.showToast(
      handEmpty
        ? `Collected ${slagWeight.toFixed(2)} kg Foundry Slag/Dross in hands`
        : `Placed ${slagWeight.toFixed(2)} kg Slag/Dross beside residue bin`
    );
    scheduleAutosave(get);
    return true;
  },

  triggerFoundryEStop: () => {
    const cur = get().foundry;
    audioEngine.playEStop();
    haptic(35);
    set({
      foundry: {
        ...cur,
        powerOn: false,
        faultState: 'estop',
        faultReason: 'Emergency stop activated — crucible charge preserved safely.',
        // Safely hold state without destroying loaded feedstock or cooling batch
        cyclePhase: cur.cyclePhase === 'pouring' ? 'molten_ready' : cur.cyclePhase,
      },
    });
    get().showToast('EMERGENCY STOP ACTIVATED — Foundry halted safely.');
    scheduleAutosave(get);
  },

  resetFoundryEStop: () => {
    const cur = get().foundry;
    if (cur.faultState !== 'estop') return;
    audioEngine.playInspectTick();
    set({
      foundry: {
        ...cur,
        faultState: 'none',
        faultReason: null,
      },
    });
    get().showToast('Foundry E-Stop reset — ready to resume.');
    scheduleAutosave(get);
  },

  clearFoundryFault: () => {
    const cur = get().foundry;
    if (cur.faultState === 'estop') {
      get().resetFoundryEStop();
      return;
    }
    const streamCfg = FOUNDRY_CONFIG[cur.stream ?? 'copper'];
    const safeTargetTemp =
      cur.faultState === 'overtemp'
        ? Math.min(cur.targetTempC, streamCfg.optimalTempC)
        : cur.targetTempC;
    audioEngine.playInspectTick();
    set({
      foundry: {
        ...cur,
        targetTempC: safeTargetTemp,
        faultState: 'none',
        faultReason: null,
      },
    });
    get().showToast('Foundry fault cleared.');
    scheduleAutosave(get);
  },

  serviceFoundry: () => {
    const state = get();
    const cur = state.foundry;
    const cost = applyCost(FOUNDRY_CONFIG.serviceCost, state.difficulty);
    if (state.cash < cost) {
      state.showToast(`Need $${cost} to reline refractory crucible & clean burners.`);
      return false;
    }
    audioEngine.playCashRegister();
    haptic(24);
    set({
      cash: Math.max(0, Math.round((state.cash - cost) * 100) / 100),
      dailyStats: withOpex(state.dailyStats, cost),
      foundry: {
        ...cur,
        conditionPct: 100,
        faultState: cur.faultState === 'wear_lockout' ? 'none' : cur.faultState,
        faultReason: cur.faultState === 'wear_lockout' ? null : cur.faultReason,
      },
    });
    state.showToast(`Serviced Foundry refractory & coils for -$${cost} (100% restored)`);
    scheduleAutosave(get);
    return true;
  },

  tickFoundry: (dt) => {
    const state = get();
    const cur = state.foundry;

    // 1. Heating phase
    if (
      cur.cyclePhase === 'heating' &&
      cur.powerOn &&
      cur.faultState === 'none' &&
      cur.loadedItems.length > 0
    ) {
      const stream = cur.stream ?? getStreamForGrade(cur.loadedItems[0].grade) ?? 'copper';
      const streamCfg = FOUNDRY_CONFIG[stream];
      const coilLv = state.upgrades.foundry_coils ?? 0;
      const heatMult =
        (1 + coilLv * 0.25) *
        (1 + specializationEffects(state.specialization).heatPct / 100) *
        (1 + weatherDef(state.weather).foundryHeatPct / 100);

      const tempStep = streamCfg.heatRateCPerSec * heatMult * dt;
      const nextTemp =
        cur.temperatureC < cur.targetTempC
          ? Math.min(cur.targetTempC, cur.temperatureC + tempStep)
          : Math.max(cur.targetTempC, cur.temperatureC - tempStep * 0.35);

      if (nextTemp >= streamCfg.overtempTripC) {
        audioEngine.playFoundryAlarm();
        set({
          foundry: {
            ...cur,
            temperatureC: nextTemp,
            powerOn: false,
            faultState: 'overtemp',
            faultReason: `OVERTEMPERATURE TRIP (${Math.round(nextTemp)}°C >= ${streamCfg.overtempTripC}°C). Lower target temp & clear fault.`,
          },
        });
        state.showToast(`FOUNDRY OVERTEMP TRIP (${Math.round(nextTemp)}°C)! Crucible safeguarded.`);
        return;
      }

      let nextProg = cur.phaseProgress;
      if (nextTemp >= streamCfg.meltTempC) {
        const temperatureProfile = getFoundryTemperatureProfile(stream, cur.targetTempC);
        nextProg = Math.min(
          1,
          cur.phaseProgress + (dt * heatMult * temperatureProfile.soakRateMultiplier) / streamCfg.soakDurationSec
        );
      }

      if (nextProg >= 1) {
        audioEngine.playCoolingComplete();
        haptic(24);
        emitParticles('embers', [FOUNDRY_POS[0], 1.2, FOUNDRY_POS[2]], 14);
        set({
          foundry: {
            ...cur,
            temperatureC: nextTemp,
            phaseProgress: 1,
            cyclePhase: 'molten_ready',
          },
        });
        state.showToast(`${stream.toUpperCase()} charge fully molten! Ready to pour into ingot moulds.`);
        return;
      }

      set({
        foundry: {
          ...cur,
          temperatureC: nextTemp,
          phaseProgress: nextProg,
        },
      });
      return;
    }

    // 2. Pouring molten metal into ingot moulds
    if (
      cur.cyclePhase === 'pouring' &&
      cur.faultState === 'none' &&
      cur.loadedItems.length > 0
    ) {
      const stream = cur.stream ?? getStreamForGrade(cur.loadedItems[0].grade) ?? 'copper';
      const streamCfg = FOUNDRY_CONFIG[stream];
      const nextProg = Math.min(1, cur.phaseProgress + dt / streamCfg.pourDurationSec);

      if (nextProg < 1) {
        set({
          foundry: {
            ...cur,
            phaseProgress: nextProg,
          },
        });
        return;
      }

      const outcome = calculateSmeltPreview(
        cur.loadedItems,
        Math.min(100, cur.conditionPct + (state.upgrades.foundry_coils ?? 0) * 6),
        cur.targetTempC,
        specializationEffects(state.specialization).ingotYieldPct
      );
      if (!outcome) return;
      emitParticles('embers', [FOUNDRY_POS[0], 0.9, FOUNDRY_POS[2]], 16);

      const batchId = `B${state.dayNumber}-${cur.totalBatchesCompleted + 1}`;
      const ingotWeights = splitIngotMasses(outcome.finishedIngotsKg, outcome.ingotCount);
      const output: FoundryBatchOutput = {
        batchId,
        stream: outcome.stream,
        ingotCount: outcome.ingotCount,
        ingotWeightEachKg: ingotWeights,
        totalIngotsKg: outcome.finishedIngotsKg,
        recoverableResidueKg: outcome.recoverableResidueKg,
        accountedProcessLossKg: outcome.accountedProcessLossKg,
        originalFeedstockKg: outcome.originalFeedstockKg,
        purityPct: outcome.purityPct,
        qualityGrade: outcome.qualityGrade,
        recoveryYieldPct: outcome.recoveryYieldPct,
        sourceMaterialLabel: outcome.sourceMaterialLabel,
        productionCostPaid: cur.currentBatchCostPaid,
      };

      const nextCondition = Math.max(10, Math.round((cur.conditionPct - outcome.wearLoss) * 10) / 10);
      const nextResidue = Math.round((cur.uncollectedResidueKg + outcome.recoverableResidueKg) * 100) / 100;

      set({
        dailyStats: {
          ...state.dailyStats,
          foundryCycles: (state.dailyStats.foundryCycles ?? 0) + 1,
          foundryKg:
            Math.round(((state.dailyStats.foundryKg ?? 0) + outcome.finishedIngotsKg) * 10) / 10,
        },
        foundry: {
          ...cur,
          powerOn: false,
          cyclePhase: 'cooling',
          phaseProgress: 0,
          loadedItems: [],
          activeBatchOutput: output,
          uncollectedResidueKg: nextResidue,
          conditionPct: nextCondition,
          totalBatchesCompleted: cur.totalBatchesCompleted + 1,
          totalCopperIngotsKg:
            outcome.stream === 'copper'
              ? Math.round((cur.totalCopperIngotsKg + outcome.finishedIngotsKg) * 100) / 100
              : cur.totalCopperIngotsKg,
          totalAluminumIngotsKg:
            outcome.stream === 'aluminum'
              ? Math.round((cur.totalAluminumIngotsKg + outcome.finishedIngotsKg) * 100) / 100
              : cur.totalAluminumIngotsKg,
          totalResidueKg: Math.round((cur.totalResidueKg + outcome.recoverableResidueKg) * 100) / 100,
        },
      });
      state.showToast(
        `Cast ${output.ingotCount} ${output.stream.toUpperCase()} ingot(s) (${output.totalIngotsKg.toFixed(1)} kg) — cooling down...`
      );
      return;
    }

    // 3. Ingot cooling phase
    if (cur.cyclePhase === 'cooling' && cur.activeBatchOutput) {
      const streamCfg = FOUNDRY_CONFIG[cur.activeBatchOutput.stream];
      const nextProg = Math.min(1, cur.phaseProgress + dt / streamCfg.coolDurationSec);
      const startTemp = streamCfg.meltTempC;
      const targetCoolTemp = FOUNDRY_CONFIG.safeHandlingTempC - 15;
      const nextTemp = Math.max(
        targetCoolTemp,
        startTemp - (startTemp - targetCoolTemp) * nextProg
      );

      if (nextProg >= 1) {
        audioEngine.playCoolingComplete();
        haptic(28);
        set({
          foundry: {
            ...cur,
            cyclePhase: 'ingots_ready',
            phaseProgress: 1,
            temperatureC: targetCoolTemp,
            faultState:
              cur.faultState === 'cooling_incomplete' ? 'none' : cur.faultState,
            faultReason:
              cur.faultState === 'cooling_incomplete' ? null : cur.faultReason,
          },
        });
        state.showToast(
          `${cur.activeBatchOutput.stream.toUpperCase()} ingots cooled & solidified! Collect onto Cooling Pallet.`
        );
        return;
      }

      set({
        foundry: {
          ...cur,
          phaseProgress: nextProg,
          temperatureC: nextTemp,
        },
      });
      return;
    }

    // 4. Passive ambient cool-down when furnace is off / idle / paused
    if (
      cur.cyclePhase !== 'molten_ready' &&
      cur.temperatureC > FOUNDRY_CONFIG.ambientTempC + 0.5
    ) {
      const nextTemp = Math.max(
        FOUNDRY_CONFIG.ambientTempC,
        cur.temperatureC - 38 * dt
      );
      set({
        foundry: {
          ...cur,
          temperatureC: nextTemp,
        },
      });
    }
  },
}));

// Pay one-time guide milestone rewards whenever a guide step becomes done.
// Runs after every state change but only does work when progress fields move.
useGameStore.subscribe((state, prev) => {
  if (!state.initialized) return;
  if (
    state.totalSalesCount === prev.totalSalesCount &&
    state.items === prev.items &&
    state.purchaseHistory === prev.purchaseHistory &&
    state.wireStripper.totalProcessedKg === prev.wireStripper.totalProcessedKg &&
    state.hydraulicBaler.totalBalesProduced === prev.hydraulicBaler.totalBalesProduced &&
    state.vehicleHistory === prev.vehicleHistory &&
    state.foundry.totalBatchesCompleted === prev.foundry.totalBatchesCompleted &&
    state.guideRewardsClaimed === prev.guideRewardsClaimed &&
    state.guideFlags === prev.guideFlags &&
    state.initialized === prev.initialized
  ) {
    return;
  }
  state.claimGuideRewards();
});
