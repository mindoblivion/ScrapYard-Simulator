import { tx, txAuto, useLang } from '../i18n/strings';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  ClipboardList,
  Clock,
  Eye,
  Hand,
  Magnet,
  PackageOpen,
  Pause,
  Scale,
  Star,
  Sunset,
  UserCheck,
  X,
} from 'lucide-react';
import { clearHeldInputs, inputState } from '../input/inputState';
import { padDisplayName, startGamepad } from '../input/gamepad';
import { audioEngine } from '../sim/audio';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  icwGradeLabel,
} from '../sim/materials';
import { BALER_CONFIG, getBalerLoadSummary } from '../sim/hydraulicBaler';
import { WIRE_CONDITION_SPECS } from '../sim/wireStripper';
import { FOUNDRY_CONFIG } from '../sim/foundry';
import { calculateScaleSummary, effectiveContractBonusPct, estimateScalePayout, isGameplayBlocked, useGameStore } from '../sim/store';
import { expansionTotals } from '../sim/yardExpansion';
import { applyCost } from '../sim/difficulty';
import { VEHICLE_ECONOMY } from '../sim/vehicles';
import { useEntitlements } from '../sim/entitlements';
import { useShiftGuide } from './useShiftGuide';
import { handleHostBack } from './hostBack';
import { showMoveStick, useInputMode } from './inputMode';
import { cameraModeLabel } from './cameraLabel';
import { getCareerProgress } from '../sim/career';
import { hudUnlocks } from '../sim/hudUnlocks';
import { ForkliftHud } from './ForkliftHud';
import { GuideWaypointMeter } from './GuideWaypointMeter';
import { ObjectiveTracker } from './ObjectiveTracker';
import { scaleDeckDropPoint } from '../sim/yardLayout';
import {
  END_SHIFT_CONFIRM_MS,
  endShiftTapDecision,
  getHotMarketGrades,
  getMarketTrendBadge,
} from '../sim/simulatorSystems';
import { fmtKg } from './units';
import { useT } from '../i18n/strings';

export function TouchHud({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const t = useT();
  useLang();
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const reputation = useGameStore((s) => s.reputation);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const xp = useGameStore((s) => s.xp);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const career = useMemo(() => getCareerProgress(xp), [xp]);
  // Day one teaches; each deeper readout appears once its system can move.
  const unlocks = useMemo(
    () => hudUnlocks({ salesCount: totalSalesCount, dayNumber }),
    [totalSalesCount, dayNumber]
  );
  const cameraMode = useGameStore((s) => s.cameraMode);
  const equippedTool = useGameStore((s) => s.equippedTool);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const items = useGameStore((s) => s.items);
  const activeCustomer = useGameStore((s) => s.activeCustomer);
  const wireStripper = useGameStore((s) => s.wireStripper);
  const hydraulicBaler = useGameStore((s) => s.hydraulicBaler);
  const activeVehicle = useGameStore((s) => s.activeVehicle);
  const vehicleCrusher = useGameStore((s) => s.vehicleCrusher);
  const dismantlingJob = useGameStore((s) => s.dismantlingJob);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const hotGrades = useMemo(() => getHotMarketGrades(marketMultipliers), [marketMultipliers]);
  const contracts = useGameStore((s) => s.contracts);
  const activeContractsCount = useMemo(
    () => contracts.filter((c) => !c.completed).length,
    [contracts]
  );
  const scaleContractMatch = useMemo(() => {
    const active = contracts.filter((c) => !c.completed);
    if (active.length === 0) return null;
    const scaleGrades = new Set(
      items.filter((i) => i.zone === 'scale' && i.owner !== 'customer_offer').map((i) => i.grade)
    );
    return active.find((c) => scaleGrades.has(c.targetGrade)) ?? null;
  }, [contracts, items]);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const toastKind = useGameStore((s) => s.toastKind);
  const shiftTimeRemainingSec = useGameStore((s) => s.shiftTimeRemainingSec);
  const showHints = useGameStore((s) => s.settings.showHints !== false);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const stickSize = useGameStore((s) => s.settings.joystickSize ?? 1);
  const stickOpacity = useGameStore((s) => s.settings.joystickOpacity ?? 0.85);
  const leftHandedHud = useGameStore((s) => Boolean(s.settings.leftHandedHud));
  const ownsPass = useEntitlements((s) => s.ownsPass);
  const handlerMode = useGameStore((s) => s.handlerMode);
  const autoSortOn = useGameStore((s) => Boolean(s.settings.autoSort));

  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode);
  const setEquippedTool = useGameStore((s) => s.setEquippedTool);
  const setPauseMenuOpen = useGameStore((s) => s.setPauseMenuOpen);
  const setLedgerModalOpen = useGameStore((s) => s.setLedgerModalOpen);
  const endCurrentShift = useGameStore((s) => s.endCurrentShift);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const setNegotiationModalOpen = useGameStore((s) => s.setNegotiationModalOpen);
  const setStripperModalOpen = useGameStore((s) => s.setStripperModalOpen);
  const setBalerModalOpen = useGameStore((s) => s.setBalerModalOpen);
  const setVehicleModalOpen = useGameStore((s) => s.setVehicleModalOpen);
  const setCareerModalOpen = useGameStore((s) => s.setCareerModalOpen);
  const pickupScrap = useGameStore((s) => s.pickupScrap);
  const placeHeldScrap = useGameStore((s) => s.placeHeldScrap);
  const sellScaleLoad = useGameStore((s) => s.sellScaleLoad);
  const clearScaleToYard = useGameStore((s) => s.clearScaleToYard);
  const spawnGateDropoff = useGameStore((s) => s.spawnGateDropoff);
  const inspectWithMagnet = useGameStore((s) => s.inspectWithMagnet);
  const inspectVisual = useGameStore((s) => s.inspectVisual);
  const loadWireIntoStripper = useGameStore((s) => s.loadWireIntoStripper);
  const cycleStripperBlade = useGameStore((s) => s.cycleStripperBlade);
  const triggerWireStripperEStop = useGameStore((s) => s.triggerWireStripperEStop);
  const resetWireStripperEStop = useGameStore((s) => s.resetWireStripperEStop);
  const collectStrippedCopper = useGameStore((s) => s.collectStrippedCopper);
  const collectStrippedInsulation = useGameStore((s) => s.collectStrippedInsulation);
  const toggleBalerDoor = useGameStore((s) => s.toggleBalerDoor);
  const toggleBalerDoorLock = useGameStore((s) => s.toggleBalerDoorLock);
  const loadScrapIntoBaler = useGameStore((s) => s.loadScrapIntoBaler);
  const toggleBalerDischarge = useGameStore((s) => s.toggleBalerDischarge);
  const collectBalerBale = useGameStore((s) => s.collectBalerBale);
  const triggerBalerEStop = useGameStore((s) => s.triggerBalerEStop);
  const resetBalerEStop = useGameStore((s) => s.resetBalerEStop);
  const callVehicleSeller = useGameStore((s) => s.callVehicleSeller);
  const inspectVehicleZone = useGameStore((s) => s.inspectVehicleZone);
  const drainVehicleFluid = useGameStore((s) => s.drainVehicleFluid);
  const startDismantleComponent = useGameStore((s) => s.startDismantleComponent);
  const setVehicleCrusherModalOpen = useGameStore((s) => s.setVehicleCrusherModalOpen);
  const toggleCrusherGuards = useGameStore((s) => s.toggleCrusherGuards);
  const toggleCrusherDischarge = useGameStore((s) => s.toggleCrusherDischarge);
  const collectCrushedShellOutput = useGameStore((s) => s.collectCrushedShellOutput);
  const separateCrushedShellOutput = useGameStore((s) => s.separateCrushedShellOutput);
  const triggerCrusherEStop = useGameStore((s) => s.triggerCrusherEStop);
  const resetCrusherEStop = useGameStore((s) => s.resetCrusherEStop);
  // Narrow forklift reads: the full object changes every frame while driving,
  // which re-rendered this whole HUD at frame rate on low-end phones.
  const forkliftMounted = useGameStore((s) => s.forklift.isMounted);
  const forkliftFuelTenths = useGameStore((s) => Math.round(s.forklift.fuelLiters * 10) / 10);
  const forkliftCondPct = useGameStore((s) => Math.round(s.forklift.conditionPct));
  const forklift = { isMounted: forkliftMounted, fuelLiters: forkliftFuelTenths, conditionPct: forkliftCondPct };
  const mountForklift = useGameStore((s) => s.mountForklift);
  const refuelForklift = useGameStore((s) => s.refuelForklift);
  const foundry = useGameStore((s) => s.foundry);
  const setFoundryModalOpen = useGameStore((s) => s.setFoundryModalOpen);
  const toggleFoundryHatch = useGameStore((s) => s.toggleFoundryHatch);
  const toggleFoundryLock = useGameStore((s) => s.toggleFoundryLock);
  const loadFeedstockIntoFoundry = useGameStore((s) => s.loadFeedstockIntoFoundry);
  const startMoltenPour = useGameStore((s) => s.startMoltenPour);
  const collectFoundryIngots = useGameStore((s) => s.collectFoundryIngots);
  const collectFoundryResidue = useGameStore((s) => s.collectFoundryResidue);
  const triggerFoundryEStop = useGameStore((s) => s.triggerFoundryEStop);
  const resetFoundryEStop = useGameStore((s) => s.resetFoundryEStop);

  const scaleSummary = useMemo(
    () => calculateScaleSummary(items, marketMultipliers),
    [items, marketMultipliers]
  );
  const marketingLevel = useGameStore((s) => s.upgrades.yard_marketing ?? 0);
  const totalStars = useGameStore((s) => s.yardRank.totalStars);
  const prestigeLevel = useGameStore((s) => s.prestige.level);
  const dailyChallenge = useGameStore((s) => s.dailyChallenge);
  const dailyChallengeMeta = useGameStore((s) => s.dailyChallengeMeta);
  const shiftOpen = useGameStore((s) => s.shiftEndedDay === null);
  // Printed estimate = actual payout stack, not base value only.
  const scalePayoutEstimate = useMemo(
    () => estimateScalePayout({
      items, marketMultipliers, contracts, marketingLevel, totalStars,
      prestigeLevel, xp, dailyChallenge, dailyChallengeMeta, difficulty, shiftOpen,
    }),
    [items, marketMultipliers, contracts, marketingLevel, totalStars, prestigeLevel, xp, dailyChallenge, dailyChallengeMeta, difficulty, shiftOpen]
  );

  const guide = useShiftGuide();
  const shiftSteps = guide.steps;
  const activeShiftStep = guide.active;
  const completedStepsCount = guide.doneCount;
  const inputMode = useInputMode();
  // The shift-guide card already prints STEP x OF y + the step + its hint, so
  // while it is up the objective chip drops its duplicate AIM/NEXT lines.
  const guideCardVisible = showHints && !shiftGuideDismissed && Boolean(activeShiftStep);
  const hasMoved = useGameStore((s) => s.guideFlags.includes('moved'));
  const [guideExpanded, setGuideExpanded] = useState(false);
  // The top bar wraps to a second row on narrow phones (or when a customer pill
  // appears). Publish its height so the guide card and banners sit below it.
  const topBarRef = useRef<HTMLElement | null>(null);
  const forkliftMountedForLayout = useGameStore((st) => st.forklift.isMounted);
  useEffect(() => {
    const el = topBarRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const root = el.parentElement;
    const apply = () => root?.style.setProperty('--hud-top-h', `${Math.round(el.offsetHeight)}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [forkliftMountedForLayout]);
  const endShiftArmedAt = useRef<number | null>(null);
  const [endShiftArmed, setEndShiftArmed] = useState(false);
  useEffect(() => {
    if (!endShiftArmed) return;
    const t = window.setTimeout(() => {
      endShiftArmedAt.current = null;
      setEndShiftArmed(false);
    }, END_SHIFT_CONFIRM_MS);
    return () => window.clearTimeout(t);
  }, [endShiftArmed]);
  const onEndShiftTap = () => {
    const now = performance.now();
    if (
      endShiftTapDecision(endShiftArmedAt.current, now, useGameStore.getState().shiftTimeRemainingSec) === 'end'
    ) {
      endShiftArmedAt.current = null;
      setEndShiftArmed(false);
      endCurrentShift();
    } else {
      endShiftArmedAt.current = now;
      setEndShiftArmed(true);
    }
  };
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);

  const shiftMins = Math.floor(Math.max(0, shiftTimeRemainingSec) / 60);
  const shiftSecs = Math.floor(Math.max(0, shiftTimeRemainingSec) % 60);
  const shiftClockText = `${shiftMins}:${String(shiftSecs).padStart(2, '0')}`;

  const heldItem = heldItemId ? items.find((i) => i.id === heldItemId) : null;

  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  // Switching to keys (hybrid device) unmounts the stick; never leave a
  // stuck move vector behind from a half-finished touch drag.
  useEffect(() => {
    if (inputMode !== 'keys') return;
    stickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputState.moveX = 0;
    inputState.moveY = 0;
    inputState.sprint = false;
  }, [inputMode]);
  const stickZoneRef = useRef<HTMLDivElement>(null);

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handlePrimaryAction = useCallback(() => {
    audioEngine.unlock();
    if (hoveredTarget) {
      if (hoveredTarget.kind === 'customer') {
        setNegotiationModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'scale_sell' || hoveredTarget.kind === 'scale_clear') {
        if (heldItemId) {
          // Holding scrap at the scale: put it on the deck instead of selling an empty scale.
          placeHeldScrap(scaleDeckDropPoint());
          return;
        }
      }
      if (hoveredTarget.kind === 'scale_sell') {
        sellScaleLoad();
        return;
      }
      if (hoveredTarget.kind === 'scale_clear') {
        clearScaleToYard();
        return;
      }
      if (hoveredTarget.kind === 'gate_bell') {
        spawnGateDropoff();
        return;
      }
      if (hoveredTarget.kind === 'material_handler') {
        useGameStore.getState().operateMaterialHandler();
        return;
      }
      if (hoveredTarget.kind === 'auto_sort') {
        const st = useGameStore.getState();
        if (!useEntitlements.getState().ownsPass) {
          st.setPassStoreOpen(true, 'handler');
        } else {
          st.updateSettings({ autoSort: !st.settings.autoSort });
          st.showToast(st.settings.autoSort ? tx("Auto-sort conveyor OFF") : tx("Auto-sort conveyor ON: loose clean scrap goes to its bin"));
        }
        return;
      }
      if (hoveredTarget.kind === 'stripper_feed') {
        if (heldItemId) {
          loadWireIntoStripper();
        } else {
          setStripperModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'stripper_blade') {
        cycleStripperBlade();
        return;
      }
      if (hoveredTarget.kind === 'stripper_panel') {
        setStripperModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'stripper_estop') {
        if (wireStripper.status === 'estop') {
          resetWireStripperEStop();
        } else {
          triggerWireStripperEStop();
        }
        return;
      }
      if (hoveredTarget.kind === 'stripper_collect_copper') {
        collectStrippedCopper();
        return;
      }
      if (hoveredTarget.kind === 'stripper_collect_insulation') {
        collectStrippedInsulation();
        return;
      }
      if (hoveredTarget.kind === 'baler_door') {
        toggleBalerDoor();
        return;
      }
      if (hoveredTarget.kind === 'baler_lock') {
        toggleBalerDoorLock();
        return;
      }
      if (hoveredTarget.kind === 'baler_chamber') {
        if (heldItemId) {
          loadScrapIntoBaler();
        } else {
          setBalerModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'baler_panel') {
        setBalerModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'baler_estop') {
        if (hydraulicBaler.faultState === 'estop') {
          resetBalerEStop();
        } else {
          triggerBalerEStop();
        }
        return;
      }
      if (hoveredTarget.kind === 'baler_discharge') {
        toggleBalerDischarge();
        return;
      }
      if (hoveredTarget.kind === 'baler_collect_bale') {
        collectBalerBale();
        return;
      }
      if (hoveredTarget.kind === 'crusher_platform') {
        setVehicleCrusherModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'crusher_guards') {
        toggleCrusherGuards();
        return;
      }
      if (hoveredTarget.kind === 'crusher_panel') {
        setVehicleCrusherModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'crusher_estop') {
        if (vehicleCrusher.faultState === 'estop') {
          resetCrusherEStop();
        } else {
          triggerCrusherEStop();
        }
        return;
      }
      if (hoveredTarget.kind === 'crusher_discharge') {
        toggleCrusherDischarge();
        return;
      }
      if (hoveredTarget.kind === 'crusher_collect_output') {
        collectCrushedShellOutput();
        return;
      }
      if (hoveredTarget.kind === 'crusher_separator_bench') {
        separateCrushedShellOutput();
        return;
      }
      if (hoveredTarget.kind === 'vehicle_intake_call') {
        if (!activeVehicle) {
          callVehicleSeller();
        } else {
          setVehicleModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'vehicle_seller' || hoveredTarget.kind === 'vehicle_body') {
        setVehicleModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'vehicle_inspect') {
        const rec = activeVehicle?.inspection[hoveredTarget.zone];
        if (rec && !rec.inspected) {
          inspectVehicleZone(hoveredTarget.zone);
        } else {
          setVehicleModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'vehicle_part') {
        startDismantleComponent(hoveredTarget.componentId);
        return;
      }
      if (hoveredTarget.kind === 'fluid_station') {
        if (activeVehicle?.owner === 'player' && activeVehicle.location === 'dismantling_bay') {
          if (!activeVehicle.fluids.oilDrained) {
            drainVehicleFluid('oil');
            return;
          }
          if (!activeVehicle.fluids.coolantDrained) {
            drainVehicleFluid('coolant');
            return;
          }
        }
        if (activeVehicle) {
          setVehicleModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'forklift_seat') {
        mountForklift();
        return;
      }
      if (hoveredTarget.kind === 'forklift_fuel') {
        refuelForklift();
        return;
      }
      if (hoveredTarget.kind === 'foundry_hatch') {
        toggleFoundryHatch();
        return;
      }
      if (hoveredTarget.kind === 'foundry_lock') {
        toggleFoundryLock();
        return;
      }
      if (hoveredTarget.kind === 'foundry_charge') {
        if (heldItemId) {
          loadFeedstockIntoFoundry();
        } else {
          setFoundryModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'foundry_panel') {
        setFoundryModalOpen(true);
        return;
      }
      if (hoveredTarget.kind === 'foundry_estop') {
        if (foundry.faultState === 'estop') {
          resetFoundryEStop();
        } else {
          triggerFoundryEStop();
        }
        return;
      }
      if (hoveredTarget.kind === 'foundry_pour') {
        if (foundry.cyclePhase === 'molten_ready' && foundry.faultState === 'none') {
          startMoltenPour();
        } else {
          setFoundryModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'foundry_moulds') {
        if (foundry.cyclePhase === 'ingots_ready') {
          collectFoundryIngots();
        } else {
          setFoundryModalOpen(true);
        }
        return;
      }
      if (hoveredTarget.kind === 'foundry_collect_ingots') {
        collectFoundryIngots();
        return;
      }
      if (hoveredTarget.kind === 'foundry_collect_residue') {
        collectFoundryResidue();
        return;
      }
      if (hoveredTarget.kind === 'scrap') {
        if (equippedTool === 'magnet') {
          inspectWithMagnet(hoveredTarget.itemId);
          return;
        }
        if (!heldItemId) {
          pickupScrap(hoveredTarget.itemId);
          return;
        }
      }
    }

    if (heldItemId) {
      placeHeldScrap(dropPointRef.current ?? undefined);
    }
  }, [
    hoveredTarget,
    equippedTool,
    heldItemId,
    wireStripper.status,
    hydraulicBaler.faultState,
    vehicleCrusher.faultState,
    foundry.faultState,
    foundry.cyclePhase,
    activeVehicle,
    setNegotiationModalOpen,
    setStripperModalOpen,
    setBalerModalOpen,
    setVehicleModalOpen,
    setVehicleCrusherModalOpen,
    setFoundryModalOpen,
    sellScaleLoad,
    clearScaleToYard,
    spawnGateDropoff,
    loadWireIntoStripper,
    cycleStripperBlade,
    triggerWireStripperEStop,
    resetWireStripperEStop,
    collectStrippedCopper,
    collectStrippedInsulation,
    toggleBalerDoor,
    toggleBalerDoorLock,
    loadScrapIntoBaler,
    toggleBalerDischarge,
    collectBalerBale,
    triggerBalerEStop,
    resetBalerEStop,
    toggleCrusherGuards,
    toggleCrusherDischarge,
    collectCrushedShellOutput,
    separateCrushedShellOutput,
    triggerCrusherEStop,
    resetCrusherEStop,
    callVehicleSeller,
    inspectVehicleZone,
    drainVehicleFluid,
    startDismantleComponent,
    mountForklift,
    refuelForklift,
    toggleFoundryHatch,
    toggleFoundryLock,
    loadFeedstockIntoFoundry,
    startMoltenPour,
    collectFoundryIngots,
    collectFoundryResidue,
    triggerFoundryEStop,
    resetFoundryEStop,
    inspectWithMagnet,
    pickupScrap,
    placeHeldScrap,
    dropPointRef,
  ]);

  const handleSecondaryInspect = useCallback(() => {
    audioEngine.unlock();
    if (hoveredTarget?.kind === 'scrap') {
      inspectVisual(hoveredTarget.itemId);
      return;
    }
    if (
      hoveredTarget?.kind === 'vehicle_inspect' ||
      hoveredTarget?.kind === 'vehicle_part'
    ) {
      setVehicleModalOpen(true);
      return;
    }
    if (heldItemId) {
      placeHeldScrap(dropPointRef.current ?? undefined);
    }
  }, [hoveredTarget, heldItemId, inspectVisual, setVehicleModalOpen, placeHeldScrap, dropPointRef]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = useGameStore.getState();
      // No game hotkeys behind a menu or sheet (E would act on whatever was
      // under the crosshair). The customizer also has a text field.
      if (isGameplayBlocked(s) && e.code !== 'Escape') return;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inputState.keyForward = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputState.keyBackward = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputState.keyLeft = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputState.keyRight = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inputState.sprint = true;

      // Forklift mounted specific shortcuts
      if (s.forklift.isMounted) {
        if (e.code === 'KeyR') inputState.forkRaise = true;
        if (e.code === 'KeyF') inputState.forkLower = true;
        if (e.code === 'KeyT') inputState.mastTiltBack = true;
        if (e.code === 'KeyG') inputState.mastTiltFwd = true;
        if (e.code === 'Space') inputState.brake = true;
        // Held keys above may re-assert on auto-repeat; one-shot actions
        // below must not (holding E would pick up + deposit repeatedly,
        // holding I/P/C would flap engine/brake/camera).
        if (e.repeat) return;
        if (e.code === 'KeyH') s.honkForkliftHorn();
        if (e.code === 'KeyI') s.toggleForkliftEngine();
        if (e.code === 'KeyP') s.toggleForkliftParkingBrake();
        if (e.code === 'KeyQ') s.dismountForklift();
        if (e.code === 'KeyE') {
          if (s.forklift.carriedLoad) {
            s.depositCarriedLoadFromForklift();
          } else {
            s.pickUpNearbyLoadWithForklift();
          }
        }
        if (e.code === 'KeyC') s.cycleForkliftCamera();
        if (e.code === 'Escape') handleHostBack();
        return;
      }

      // Auto-repeat must not re-fire actions: holding E would grab/place/
      // sell over and over, holding M would flap the magnet toggle.
      if (e.repeat) return;
      if (e.code === 'Digit1') setEquippedTool('hands');
      if (e.code === 'Digit2' || e.code === 'KeyM') {
        setEquippedTool(s.equippedTool === 'magnet' ? 'hands' : 'magnet');
      }
      if (e.code === 'KeyE') handlePrimaryAction();
      if (e.code === 'KeyV') handleSecondaryInspect();
      if (e.code === 'KeyF' && s.heldItemId) {
        s.placeHeldScrap(dropPointRef.current ?? undefined);
      }
      if (e.code === 'KeyC') s.cycleCameraMode();
      if (e.code === 'Escape') handleHostBack();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inputState.keyForward = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputState.keyBackward = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputState.keyLeft = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputState.keyRight = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inputState.sprint = false;
      if (e.code === 'KeyR') inputState.forkRaise = false;
      if (e.code === 'KeyF') inputState.forkLower = false;
      if (e.code === 'KeyT') inputState.mastTiltBack = false;
      if (e.code === 'KeyG') inputState.mastTiltFwd = false;
      if (e.code === 'Space') inputState.brake = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handlePrimaryAction, handleSecondaryInspect, setEquippedTool, dropPointRef]);

  // Alt-tab / app-switch: the keyup (or stick pointerup) for a held control
  // may never arrive, leaving movement/forks/brake stuck on when the player
  // returns. Clear all held input on blur and when the page is hidden.
  useEffect(() => {
    const clear = () => {
      clearHeldInputs();
      stickPointerId.current = null;
      lookPointerId.current = null;
      setKnobOffset({ x: 0, y: 0 });
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') clear();
    };
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', onVisibility);
      clear();
    };
  }, []);

  // Controller (Bluetooth/USB pad, Fire TV remote-style pads): polled via
  // the Gamepad API and translated into the same keys / stick vector /
  // look deltas as keyboard+touch, so every existing handler just works.
  // Mapping is printed in Help → Controls → Controller.
  useEffect(
    () =>
      startGamepad({
        inForklift: () => useGameStore.getState().forklift.isMounted,
        gameplayBlocked: () => isGameplayBlocked(useGameStore.getState()),
        onConnect: (id) =>
          useGameStore
            .getState()
            .showToast(`Controller connected: ${padDisplayName(id)} — see Help → Controls`),
        onDisconnect: () =>
          useGameStore.getState().showToast('Controller disconnected — touch and keys still work'),
      }),
    []
  );

  const onStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    audioEngine.unlock();
    if (stickPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    stickCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const onStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    const maxRadius = 46 * stickSize;
    const dx = e.clientX - stickCenter.current.x;
    const dy = e.clientY - stickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;

    setKnobOffset({ x: ox, y: oy });
    inputState.moveX = ox / maxRadius;
    inputState.moveY = -oy / maxRadius;
    inputState.sprint = dist > maxRadius * 0.9;
  };

  const onStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputState.moveX = 0;
    inputState.moveY = 0;
    inputState.sprint = false;
  };

  const onLookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    audioEngine.unlock();
    if (lookPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };

  const onLookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    inputState.lookDeltaX += dx;
    inputState.lookDeltaY += dy;
  };

  const onLookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  let targetTitle: string | null = null;
  let targetSubtitle: string | null = null;
  let primaryBtnLabel = heldItem ? tx("PLACE") : equippedTool === 'magnet' ? tx("MAGNET") : tx("INTERACT");
  let primaryBtnActive = Boolean(heldItem);
  let showInspectBtn = false;

  if (hoveredTarget?.kind === 'customer' && activeCustomer) {
    const ask = activeCustomer.currentCounterPrice ?? activeCustomer.askingPrice;
    targetTitle = `${activeCustomer.name} (${activeCustomer.personalityLabel})`;
    targetSubtitle = tx("{0} · Asking ${1}", [activeCustomer.deliveryLabel, ask.toFixed(2)]);
    primaryBtnLabel = tx("DEAL");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scrap') {
    const targetItem = items.find((i) => i.id === hoveredTarget.itemId);
    if (targetItem) {
      showInspectBtn = !heldItem;
      if (targetItem.owner === 'customer_offer') {
        const claimed = targetItem.claimedGrade ?? targetItem.grade;
        const spec = activeCustomer?.items.find((s) => s.itemId === targetItem.id);
        targetTitle = tx("DELIVERY: Claimed {0}", [MATERIAL_REGISTRY[claimed].shortLabel]);
        targetSubtitle =
          targetItem.zone === 'scale'
            ? tx("Scaled Weight: {0} · {1}", [fmtKg(targetItem.weightKg, 1), spec?.magnetChecked ? (spec.magnetResult === 'magnetic' ? 'MAGNETIC!' : 'Non-Ferrous') : 'Untested'])
            : tx("Weigh on scale or inspect with Magnet/Visual");
      } else {
        const def = MATERIAL_REGISTRY[targetItem.grade];
        const val = computeEffectiveItemResaleValue(
          targetItem.grade,
          targetItem.weightKg,
          marketMultipliers,
          {
            sortedBonus: targetItem.sortedBonus,
            ownerSorted: targetItem.ownerSorted,
            contaminationRate: targetItem.contaminationRate ?? 0,
            contaminationType: targetItem.contaminationType ?? 'none',
            compressionQualityPct: targetItem.baleMeta?.compressionQualityPct,
            partConditionPct: targetItem.partMeta?.conditionPct,
            ingotPurityPct: targetItem.ingotMeta?.purityPct,
            wireCondition: targetItem.wireCondition,
          }
        );
        targetTitle = `${targetItem.partMeta ? targetItem.partMeta.label : def.name}${targetItem.sortedBonus ? tx(targetItem.ownerSorted ? " [OWNER'S TOUCH +25%]" : " [SORTED +15%]") : ''}`;
        const wireHint =
          targetItem.grade === 'insulated_copper_wire' && targetItem.wireCondition
            ? ` · ${icwGradeLabel(targetItem.wireCondition)}`
            : '';
        const baleHint =
          targetItem.grade === 'aluminum_bale' && targetItem.baleMeta
            ? tx(" · {0} ({1}cm)", [targetItem.baleMeta.compressionQuality, targetItem.baleMeta.dimensionsCm.join('×')])
            : '';
        const ingotHint = targetItem.ingotMeta
          ? tx(" · {0}% Purity ({1})", [targetItem.ingotMeta.purityPct.toFixed(1), targetItem.ingotMeta.qualityGrade])
          : '';
        const partHint = targetItem.partMeta
          ? tx(" · Cond {0}%", [targetItem.partMeta.conditionPct])
          : '';
        const trend = getMarketTrendBadge(targetItem.grade, marketMultipliers);
        const hotHint = trend.status === 'hot' && trend.label ? ` · ${txAuto(trend.label)}` : '';
        targetSubtitle = tx("{0} · Est. ${1}{2}{3}{4}{5}", [fmtKg(targetItem.weightKg, 1), val.toFixed(2), hotHint + wireHint, baleHint, ingotHint, partHint]);
      }
      if (equippedTool === 'magnet') {
        primaryBtnLabel = tx("TEST");
        primaryBtnActive = true;
      } else if (!heldItem) {
        primaryBtnLabel = tx("GRAB");
        primaryBtnActive = true;
      }
    }
  } else if (
    heldItem &&
    (hoveredTarget?.kind === 'scale_sell' || hoveredTarget?.kind === 'scale_clear')
  ) {
    targetTitle = tx("PLATFORM SCALE");
    targetSubtitle = tx("Put what you are carrying on the deck, then tap SELL");
    primaryBtnLabel = tx("PLACE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scale_sell') {
    targetTitle = tx("PLATFORM SCALE: WEIGH & SELL");
    targetSubtitle =
      scaleSummary.customerCheckCount > 0 && scaleSummary.playerCount === 0
        ? tx("Verifying delivery weight ({0})", [fmtKg(scaleSummary.totalWeightKg, 1)])
        : scaleSummary.playerCount > 0
          ? `${fmtKg(scaleSummary.playerWeightKg, 1)} → +$${scalePayoutEstimate.toFixed(2)}${scaleContractMatch ? tx(" · Order +{0}%", [effectiveContractBonusPct(scaleContractMatch.bonusPct, marketingLevel, expansionTotals(totalStars).contractPct)]) : ''}`
          : hotGrades.length > 0
            ? tx("Drop scrap on deck · Hot: {0} +{1}%", [MATERIAL_REGISTRY[hotGrades[0].grade].shortLabel, hotGrades[0].deltaPct])
            : tx("Drop scrap onto scale deck first");
    primaryBtnLabel = tx("SELL");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scale_clear') {
    targetTitle = tx("CLEAR SCALE DECK");
    targetSubtitle = tx("Unload items back onto yard apron");
    primaryBtnLabel = tx("CLEAR");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'gate_bell') {
    targetTitle = tx("YARD GATE DELIVERY BELL");
    targetSubtitle = activeCustomer
      ? tx("{0} is at receiving pad", [activeCustomer.name])
      : tx("Call next customer delivery to gate");
    primaryBtnLabel = tx("CALL");
    primaryBtnActive = !activeCustomer;
  } else if (hoveredTarget?.kind === 'stripper_feed') {
    targetTitle = tx("WIRE STRIPPER INTAKE CHUTE");
    if (heldItem) {
      targetSubtitle =
        heldItem.grade === 'insulated_copper_wire'
          ? tx("Feed {0} wire spool into stripper", [fmtKg(heldItem.weightKg, 1)])
          : tx("Only insulated copper wire can enter this chute");
      primaryBtnLabel = tx("FEED");
      primaryBtnActive = true;
    } else if (wireStripper.loadedWire) {
      targetSubtitle = tx("{0} loaded ({1}%)", [WIRE_CONDITION_SPECS[wireStripper.loadedWire.wireCondition].label, Math.round(wireStripper.progress * 100)]);
      primaryBtnLabel = tx("PANEL");
      primaryBtnActive = true;
    } else {
      targetSubtitle = tx("Carry Insulated Copper Wire here or open workstation panel");
      primaryBtnLabel = tx("PANEL");
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'stripper_blade') {
    targetTitle = tx("BLADE GAP WHEEL ({0}/5)", [wireStripper.bladeSetting]);
    targetSubtitle =
      wireStripper.status === 'running'
        ? tx("Stop machine before adjusting blade gap")
        : tx("Tap to step blade gap setting 1–5");
    primaryBtnLabel = tx("GAP");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_panel') {
    targetTitle = tx("WIRE STRIPPER CONTROL PANEL");
    targetSubtitle =
      wireStripper.status === 'jammed'
        ? tx("JAMMED — Open panel to clear feed rollers")
        : wireStripper.status === 'estop'
          ? tx("E-STOP ENGAGED — Open panel to reset")
          : wireStripper.loadedWire
            ? `${wireStripper.status.toUpperCase()} · ${Math.round(wireStripper.progress * 100)}%`
            : tx("Open controls, speed & yield telemetry");
    primaryBtnLabel = tx("OPERATE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_estop') {
    targetTitle = tx("EMERGENCY STOP BUTTON");
    targetSubtitle =
      wireStripper.status === 'estop'
        ? tx("E-STOP locked — tap to reset machine safety")
        : tx("Immediately halts rollers & locks out motor");
    primaryBtnLabel = wireStripper.status === 'estop' ? tx("RESET") : tx("E-STOP");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_collect_copper') {
    targetTitle = tx("BARE COPPER CATCH TRAY");
    targetSubtitle =
      wireStripper.uncollectedCopperKg > 0.05
        ? `${fmtKg(wireStripper.uncollectedCopperKg, 2)} #1 Bare Bright Copper ready`
        : tx("Tray empty — strip insulated wire first");
    primaryBtnLabel = tx("COLLECT");
    primaryBtnActive = wireStripper.uncollectedCopperKg > 0.05 && !heldItem;
  } else if (hoveredTarget?.kind === 'stripper_collect_insulation') {
    targetTitle = tx("PVC INSULATION WASTE BIN");
    targetSubtitle =
      wireStripper.uncollectedInsulationKg > 0.05
        ? tx("{0} stripped PVC ready", [fmtKg(wireStripper.uncollectedInsulationKg, 2)])
        : tx("Waste bin empty");
    primaryBtnLabel = tx("COLLECT");
    primaryBtnActive = wireStripper.uncollectedInsulationKg > 0.05 && !heldItem;
  } else if (hoveredTarget?.kind === 'baler_door') {
    targetTitle = tx("BALER CHAMBER LOADING DOOR");
    targetSubtitle = hydraulicBaler.doorLocked
      ? tx("Door locked — unlock mechanical latch first")
      : hydraulicBaler.doorState === 'open'
        ? tx("Tap to close upper loading door")
        : tx("Tap to open chamber loading door");
    primaryBtnLabel = hydraulicBaler.doorState === 'open' ? tx("CLOSE") : tx("OPEN");
    primaryBtnActive = !hydraulicBaler.doorLocked && hydraulicBaler.ramPosition <= 0.05;
  } else if (hoveredTarget?.kind === 'baler_lock') {
    targetTitle = tx("MECHANICAL DOOR SAFETY LATCH");
    targetSubtitle = hydraulicBaler.doorLocked
      ? tx("Locked & interlock armed — tap to unlock")
      : hydraulicBaler.doorState === 'closed'
        ? tx("Tap to engage chamber lock latch")
        : tx("Close loading door before locking");
    primaryBtnLabel = hydraulicBaler.doorLocked ? tx("UNLOCK") : tx("LOCK");
    primaryBtnActive =
      hydraulicBaler.doorLocked || hydraulicBaler.doorState === 'closed';
  } else if (hoveredTarget?.kind === 'baler_chamber') {
    const loadSummary = getBalerLoadSummary(hydraulicBaler.loadedItems);
    targetTitle = tx("BALER CHAMBER ({0} / {1})", [loadSummary.totalWeightKg.toFixed(1), fmtKg(BALER_CONFIG.maxCapacityKg, 0)]);
    if (heldItem) {
      const canLoad =
        heldItem.grade === 'aluminum_can' || heldItem.grade === 'aluminum_sheet';
      targetSubtitle = canLoad
        ? tx("Load {0} {1} into hopper", [fmtKg(heldItem.weightKg, 1), MATERIAL_REGISTRY[heldItem.grade].shortLabel])
        : tx("Baler only accepts Aluminum Cans & Aluminum Sheet");
      primaryBtnLabel = tx("LOAD");
      primaryBtnActive = true;
    } else {
      targetSubtitle =
        hydraulicBaler.loadedItems.length > 0
          ? tx("{0} pcs loaded — open control panel to compress", [loadSummary.itemCount])
          : tx("Open door & load Aluminum Cans/Sheet, or open panel");
      primaryBtnLabel = tx("PANEL");
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'baler_panel') {
    targetTitle = tx("HYDRAULIC BALER CONTROL CABINET");
    targetSubtitle =
      hydraulicBaler.faultState !== 'none'
        ? tx("FAULT: {0} — Open panel to resolve", [hydraulicBaler.faultState.toUpperCase()])
        : tx("{0} · {1} PSI · Ram {2}%", [hydraulicBaler.hydraulicPowerOn ? 'HPU ON' : 'HPU OFF', Math.round(hydraulicBaler.currentPressurePsi), Math.round(hydraulicBaler.ramPosition * 100)]);
    primaryBtnLabel = tx("OPERATE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'baler_estop') {
    targetTitle = tx("BALER EMERGENCY STOP");
    targetSubtitle =
      hydraulicBaler.faultState === 'estop'
        ? tx("E-STOP locked — tap to reset pump lockout")
        : tx("Immediately halts hydraulic pump & locks ram");
    primaryBtnLabel = hydraulicBaler.faultState === 'estop' ? tx("RESET") : tx("E-STOP");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'baler_discharge') {
    targetTitle = tx("BALE DISCHARGE GATE");
    targetSubtitle = hydraulicBaler.uncollectedBale
      ? hydraulicBaler.dischargeOpen
        ? tx("Gate open — collect strapped aluminum bale")
        : tx("Tap to open lower discharge chute")
      : tx("No finished bale in discharge chute");
    primaryBtnLabel = hydraulicBaler.dischargeOpen ? tx("CLOSE") : tx("OPEN");
    primaryBtnActive =
      Boolean(hydraulicBaler.uncollectedBale || hydraulicBaler.dischargeOpen) &&
      !hydraulicBaler.doorLocked &&
      hydraulicBaler.ramPosition <= 0.05;
  } else if (hoveredTarget?.kind === 'baler_collect_bale') {
    const bale = hydraulicBaler.uncollectedBale;
    targetTitle = tx("FINISHED ALUMINUM BALE");
    targetSubtitle = bale
      ? tx("{0} · {1} · Tap to collect", [fmtKg(bale.totalWeightKg, 1), bale.compressionQuality])
      : tx("No bale ready");
    primaryBtnLabel = tx("COLLECT");
    primaryBtnActive = Boolean(bale) && !heldItem;
  } else if (hoveredTarget?.kind === 'crusher_platform') {
    targetTitle = tx("VEHICLE CRUSHER LOADING SLED");
    targetSubtitle = vehicleCrusher.loadedShell
      ? `${vehicleCrusher.loadedShell.modelName} loaded`
      : tx("Load staged stripped vehicle shell onto sled");
    primaryBtnLabel = tx("CRUSHER");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_guards') {
    targetTitle = tx("SAFETY SIDE GUARDS");
    targetSubtitle = vehicleCrusher.guardsClosed ? tx("Guards closed & interlocked") : tx("Guards open — tap to close");
    primaryBtnLabel = vehicleCrusher.guardsClosed ? tx("OPEN") : tx("CLOSE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_panel') {
    targetTitle = tx("INDUSTRIAL CRUSHER CONTROL PANEL");
    targetSubtitle = vehicleCrusher.faultState !== 'none'
      ? tx("FAULT: {0}", [vehicleCrusher.faultState.toUpperCase()])
      : tx("{0} · {1} PSI", [vehicleCrusher.hydraulicPowerOn ? 'HPU ON' : 'HPU OFF', Math.round(vehicleCrusher.currentPressurePsi)]);
    primaryBtnLabel = tx("OPERATE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_estop') {
    targetTitle = tx("CRUSHER EMERGENCY STOP");
    targetSubtitle = vehicleCrusher.faultState === 'estop' ? tx("E-stop active — tap to reset") : tx("Emergency stop switch");
    primaryBtnLabel = vehicleCrusher.faultState === 'estop' ? tx("RESET") : tx("E-STOP");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_discharge') {
    targetTitle = tx("FRONT DISCHARGE GATE");
    targetSubtitle = vehicleCrusher.dischargeOpen ? tx("Gate open — ready for collection/separation") : tx("Gate closed");
    primaryBtnLabel = vehicleCrusher.dischargeOpen ? tx("CLOSE") : tx("OPEN");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_collect_output') {
    targetTitle = tx("CRUSHED VEHICLE CUBE");
    targetSubtitle = vehicleCrusher.uncollectedOutput
      ? `${vehicleCrusher.uncollectedOutput.compressionLabel} (${fmtKg(vehicleCrusher.uncollectedOutput.crushedWeightKg, 0)})`
      : tx("No output ready");
    primaryBtnLabel = tx("COLLECT");
    primaryBtnActive = Boolean(vehicleCrusher.uncollectedOutput) && !heldItem;
  } else if (hoveredTarget?.kind === 'crusher_separator_bench') {
    targetTitle = tx("OUTPUT SEPARATION BENCH");
    targetSubtitle = vehicleCrusher.uncollectedOutput
      ? tx("Tap to separate crushed shell into individual metals & ASR residue")
      : tx("No crushed shell on sled to separate");
    primaryBtnLabel = tx("SEPARATE");
    primaryBtnActive = Boolean(vehicleCrusher.uncollectedOutput);
  } else if (hoveredTarget?.kind === 'vehicle_intake_call') {
    targetTitle = tx("VEHICLE INTAKE CALL POST");
    targetSubtitle = activeVehicle
      ? tx("{0} active — tap to open Vehicle Sheet", [activeVehicle.modelName])
      : tx("Summon seller driving a salvage sedan to Intake Pad");
    primaryBtnLabel = activeVehicle ? tx("VEHICLE") : tx("CALL CAR");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_seller' && activeVehicle) {
    const ask = activeVehicle.seller.currentCounterPrice ?? activeVehicle.seller.askingPrice;
    targetTitle = `${activeVehicle.seller.name} (${activeVehicle.seller.personalityLabel})`;
    targetSubtitle = tx("{0} · Asking ${1}", [activeVehicle.modelName, ask.toFixed(0)]);
    primaryBtnLabel = tx("OFFER");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_inspect' && activeVehicle) {
    const rec = activeVehicle.inspection[hoveredTarget.zone];
    targetTitle = tx("INSPECT ZONE: {0}", [rec.label.toUpperCase()]);
    targetSubtitle = rec.inspected
      ? `${rec.conditionPct}% · ${rec.hiddenDefectFound ?? rec.summary}`
      : tx("Tap to inspect zone & uncover true condition");
    primaryBtnLabel = rec.inspected ? tx("DEAL") : tx("INSPECT");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_part' && activeVehicle) {
    const comp = activeVehicle.components.find((c) => c.id === hoveredTarget.componentId);
    showInspectBtn = true;
    targetTitle = comp ? tx("STAGE {0}: {1}", [comp.stage, comp.label]) : tx("VEHICLE PART");
    targetSubtitle = dismantlingJob
      ? tx("Working on {0} ({1}%)...", [dismantlingJob.label, Math.round(dismantlingJob.progress * 100)])
      : comp
        ? tx("{0} · Cond {1}% · Tap to remove or open sheet", [fmtKg(comp.weightKg, 1), comp.conditionPct])
        : tx("Tap to dismantle");
    primaryBtnLabel = tx("STRIP");
    primaryBtnActive = !dismantlingJob;
  } else if (hoveredTarget?.kind === 'vehicle_body' && activeVehicle) {
    targetTitle = `${activeVehicle.modelName} (#${activeVehicle.vinShort})`;
    targetSubtitle =
      activeVehicle.location === 'intake_pad'
        ? tx("Open Vehicle Panel to move sedan into Dismantling Bay")
        : tx("Shell {0} · Open Dismantling Bay Panel", [fmtKg(activeVehicle.shellRemainingWeightKg, 0)]);
    primaryBtnLabel = tx("BAY UI");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'fluid_station') {
    targetTitle = tx("HAZMAT FLUID RECOVERY STATION");
    if (activeVehicle?.owner === 'player' && activeVehicle.location === 'dismantling_bay') {
      if (!activeVehicle.fluids.oilDrained) {
        targetSubtitle = tx("Drain {0}L Engine Oil (-${1} / +$14 oil recycle)", [activeVehicle.fluids.engineOilLiters, applyCost(VEHICLE_ECONOMY.oilDrainDisposalFee, difficulty)]);
        primaryBtnLabel = tx("OIL");
      } else if (!activeVehicle.fluids.coolantDrained) {
        targetSubtitle = tx("Drain {0}L Coolant (-${1} hazmat disposal)", [activeVehicle.fluids.coolantLiters, applyCost(VEHICLE_ECONOMY.coolantDrainDisposalFee, difficulty)]);
        primaryBtnLabel = tx("COOLANT");
      } else {
        targetSubtitle = tx("All vehicle fluids safely recovered");
        primaryBtnLabel = tx("BAY UI");
      }
      primaryBtnActive = true;
    } else {
      targetSubtitle = tx("Move purchased vehicle into Dismantling Bay to drain fluids");
      primaryBtnLabel = activeVehicle ? tx("BAY UI") : tx("READY");
      primaryBtnActive = Boolean(activeVehicle);
    }
  } else if (hoveredTarget?.kind === 'forklift_seat') {
    targetTitle = tx("INDUSTRIAL DIESEL FORKLIFT (1,600 KG)");
    targetSubtitle = tx("Operator Cab · Fuel {0}L · Cond {1}%", [forklift.fuelLiters.toFixed(1), Math.round(forklift.conditionPct)]);
    primaryBtnLabel = tx("DRIVE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'forklift_fuel') {
    const needed = Math.max(0, 45.0 - forklift.fuelLiters);
    const cost = needed * 1.85;
    targetTitle = tx("FORKLIFT DIESEL FUEL PORT");
    targetSubtitle =
      needed > 0.5
        ? tx("Need +{0} L diesel (-${1})", [needed.toFixed(1), cost.toFixed(2)])
        : tx("Diesel fuel tank is full (45.0 L)");
    primaryBtnLabel = tx("REFUEL");
    primaryBtnActive = needed > 0.5;
  } else if (hoveredTarget?.kind === 'foundry_hatch') {
    targetTitle = tx("FURNACE CHARGING HATCH");
    targetSubtitle = foundry.doorLocked
      ? tx("Unlock safety latch before opening hatch")
      : foundry.hatchOpen
        ? tx("Tap to close induction furnace hatch")
        : tx("Tap to open furnace hatch for charging");
    primaryBtnLabel = foundry.hatchOpen ? tx("CLOSE") : tx("OPEN");
    primaryBtnActive =
      !foundry.doorLocked &&
      (foundry.cyclePhase === 'idle' || foundry.cyclePhase === 'charging');
  } else if (hoveredTarget?.kind === 'foundry_lock') {
    targetTitle = tx("FURNACE SAFETY INTERLOCK LATCH");
    targetSubtitle = foundry.doorLocked
      ? tx("Sealed & interlocked — tap to unlock")
      : foundry.hatchOpen
        ? tx("Close charging hatch before locking latch")
        : tx("Tap to lock crucible hatch for heating");
    primaryBtnLabel = foundry.doorLocked ? tx("UNLOCK") : tx("LOCK");
    primaryBtnActive = foundry.doorLocked || !foundry.hatchOpen;
  } else if (hoveredTarget?.kind === 'foundry_charge') {
    const loadedKg = foundry.loadedItems.reduce((a, i) => a + i.weightKg, 0);
    targetTitle = tx("FOUNDRY CHARGING PAD ({0} / {1})", [fmtKg(loadedKg, 1), fmtKg(FOUNDRY_CONFIG.maxCapacityKg, 0)]);
    if (heldItem) {
      const eligible =
        heldItem.grade === 'bare_bright_copper' ||
        heldItem.grade === 'copper_pipe' ||
        heldItem.grade === 'aluminum_bale' ||
        heldItem.grade === 'aluminum_sheet' ||
        heldItem.grade === 'aluminum_can';
      targetSubtitle = eligible
        ? tx("Charge {0} {1} into furnace", [fmtKg(heldItem.weightKg, 1), MATERIAL_REGISTRY[heldItem.grade].shortLabel])
        : tx("Only separated Bare Copper, Copper Pipe, or Aluminum scrap fits furnace");
      primaryBtnLabel = tx("CHARGE");
      primaryBtnActive = true;
    } else {
      targetSubtitle = foundry.stream
        ? tx("{0} stream active · Open Foundry Panel", [foundry.stream.toUpperCase()])
        : tx("Carry Copper/Aluminum here, fork container, or open panel");
      primaryBtnLabel = tx("PANEL");
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'foundry_panel') {
    targetTitle = tx("INDUSTRIAL FOUNDRY CONTROL CONSOLE");
    targetSubtitle =
      foundry.faultState !== 'none'
        ? tx("FAULT: {0} — Open panel to resolve", [foundry.faultState.toUpperCase()])
        : `${foundry.powerOn ? tx("POWER ON") : tx("STANDBY")} · ${Math.round(foundry.temperatureC)}°C · ${foundry.cyclePhase.toUpperCase()}`;
    primaryBtnLabel = tx("OPERATE");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_estop') {
    targetTitle = tx("FOUNDRY EMERGENCY STOP");
    targetSubtitle =
      foundry.faultState === 'estop'
        ? tx("E-STOP engaged — tap to reset lockout")
        : tx("Immediately kills induction power & safeguards crucible");
    primaryBtnLabel = foundry.faultState === 'estop' ? tx("RESET") : tx("E-STOP");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_pour') {
    targetTitle = tx("MOLTEN CRUCIBLE POUR SPOUT");
    targetSubtitle =
      foundry.cyclePhase === 'molten_ready'
        ? tx("Tap to pour molten {0} into moulds", [foundry.stream?.toUpperCase() ?? 'metal'])
        : tx("Open Foundry Panel to heat batch to molten ready");
    primaryBtnLabel = foundry.cyclePhase === 'molten_ready' ? tx("POUR") : tx("PANEL");
    primaryBtnActive = true;
  } else if (
    hoveredTarget?.kind === 'foundry_moulds' ||
    hoveredTarget?.kind === 'foundry_collect_ingots'
  ) {
    targetTitle = tx("CASTING MOULDS & COOLING PALLET");
    targetSubtitle =
      foundry.cyclePhase === 'ingots_ready' && foundry.activeBatchOutput
        ? tx("Tap to collect {0} {1} ingot(s) ({2})", [foundry.activeBatchOutput.ingotCount, foundry.activeBatchOutput.stream.toUpperCase(), fmtKg(foundry.activeBatchOutput.totalIngotsKg, 1)])
        : foundry.cyclePhase === 'cooling'
          ? tx("Ingots cooling ({0}°C)...", [Math.round(foundry.temperatureC)])
          : tx("No finished ingots on moulds");
    primaryBtnLabel = foundry.cyclePhase === 'ingots_ready' ? tx("COLLECT") : tx("PANEL");
    primaryBtnActive =
      foundry.cyclePhase === 'ingots_ready' ||
      hoveredTarget.kind === 'foundry_moulds';
  } else if (hoveredTarget?.kind === 'material_handler') {
    targetTitle = tx("MATERIAL HANDLER MH-22 (YARD OWNER PASS)");
    if (!ownsPass) {
      targetSubtitle = tx("Owner's equipment: grapple-feed the baler, magnet steel to the scale");
      primaryBtnLabel = tx("VIEW PASS");
      primaryBtnActive = true;
    } else {
      targetSubtitle =
        handlerMode === 'grapple'
          ? tx("GRAPPLE: loads loose aluminum into the open baler")
          : tx("MAGNET: lifts loose steel within reach onto the scale");
      primaryBtnLabel = handlerMode === 'grapple' ? tx("GRAPPLE") : tx("MAGNET");
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'auto_sort') {
    targetTitle = tx("AUTO-SORT CONVEYOR (YARD OWNER PASS)");
    targetSubtitle = !ownsPass
      ? tx("Owner's equipment: sorts loose clean scrap into the bins")
      : autoSortOn
        ? tx("Running: one loose clean piece every few seconds")
        : tx("Stopped: tap to start sorting loose scrap");
    primaryBtnLabel = !ownsPass ? tx("VIEW PASS") : autoSortOn ? tx("STOP") : tx("START");
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_collect_residue') {
    targetTitle = tx("FOUNDRY SLAG & DROSS DRUM");
    targetSubtitle =
      foundry.uncollectedResidueKg >= 0.05
        ? tx("{0} dross residue ready to collect", [fmtKg(foundry.uncollectedResidueKg, 2)])
        : tx("Slag catch drum empty");
    primaryBtnLabel = tx("COLLECT");
    primaryBtnActive = foundry.uncollectedResidueKg >= 0.05;
  }

  if (forklift.isMounted) {
    return (
      <div className={`hud-root ${leftHandedHud ? 'left-handed' : ''} ${inputMode}-mode`}>
        <div
          className="look-pad"
          onPointerDown={onLookPointerDown}
          onPointerMove={onLookPointerMove}
          onPointerUp={onLookPointerUp}
          onPointerCancel={onLookPointerUp}
        />
        <ForkliftHud />
        {toastMessage && (
          <div className={`toast-banner ${toastKind === 'reward' ? 'reward' : ''}`} role="status" aria-live="polite">
            {txAuto(toastMessage)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`hud-root ${leftHandedHud ? 'left-handed' : ''} ${inputMode}-mode`}>
      <div
        className="look-pad"
        onPointerDown={onLookPointerDown}
        onPointerMove={onLookPointerMove}
        onPointerUp={onLookPointerUp}
        onPointerCancel={onLookPointerUp}
      />

      <header className="hud-top-bar" ref={topBarRef}>
        <div className="telemetry-group">
          <div className="stat-pill cash-pill">
            <span className="stat-label">{t('hud.cash')}</span>
            <span className="stat-value tabular">${cash.toFixed(2)}</span>
          </div>
          {unlocks.reputation && (
            <div className="stat-pill">
              <Star size={14} className="accent-icon" />
              <span className="stat-value tabular">{t('hud.rep')} {reputation}</span>
            </div>
          )}
          {unlocks.career && (
            <button
              type="button"
              className="stat-pill career-pill"
              onClick={() => setCareerModalOpen(true)}
              aria-label={tx("Career: level {0}, {1}. Open career ladder.", [career.level, career.rank.title])}
              title={`${tx(career.rank.title)} — ${tx(career.rank.blurb)}${
                career.payoutBonusPct > 0
                  ? tx(" (+{0}% sale bonus)", [(career.payoutBonusPct * 100).toFixed(0)])
                  : ''
              }`}
            >
              <span className="career-badge">{career.rank.glyph}</span>
              <span className="career-stack">
                <span className="career-title">{tx("LV")}{' '}{career.level}
                  <span className="career-rank-name"> · {tx(career.rank.title)}</span>
                </span>
                <span className="career-track">
                  <span
                    className="career-fill"
                    style={{ width: `${Math.round(career.levelProgressPct * 100)}%` }}
                  />
                </span>
              </span>
            </button>
          )}
          <div className="stat-pill">
            <Clock size={14} className={shiftTimeRemainingSec <= 30 ? 'accent-icon' : ''} />
            <span className="stat-value tabular">
              D{dayNumber} · {shiftClockText}
            </span>
          </div>
          <button
            type="button"
            className={`stat-pill end-shift-pill ${shiftTimeRemainingSec <= 0 || endShiftArmed ? 'urgent' : ''}`}
            onClick={onEndShiftTap}
            aria-label={endShiftArmed ? tx("Tap again to end the shift") : tx("End shift")}
          >
            <Sunset size={14} />
            <span>{endShiftArmed ? t('hud.endShiftConfirm') : t('hud.endShift')}</span>
          </button>
          <div className="stat-pill scale-pill">
            <Scale size={14} className="green-icon" />
            <span className="stat-value tabular">
              {fmtKg(scaleSummary.totalWeightKg, 1)}
            </span>
          </div>
          {activeCustomer && (activeCustomer.status === 'waiting' || activeCustomer.status === 'arriving') && (
            <button
              type="button"
              className="stat-pill customer-alert-pill"
              onClick={() => setNegotiationModalOpen(true)}
            >
              <UserCheck size={14} />
              <span className="tabular">
                {activeCustomer.name.split(' ')[0]} · $
                {(activeCustomer.currentCounterPrice ?? activeCustomer.askingPrice).toFixed(0)}
              </span>
            </button>
          )}
          {activeVehicle && (
            <button
              type="button"
              className="stat-pill customer-alert-pill"
              onClick={() => setVehicleModalOpen(true)}
            >
              <Car size={14} />
              <span className="tabular">
                {activeVehicle.owner === 'seller_offer'
                  ? tx("Car · ${0}", [(activeVehicle.seller.currentCounterPrice ?? activeVehicle.seller.askingPrice).toFixed(0)])
                  : activeVehicle.location === 'intake_pad'
                    ? tx("Car · Tow Bay")
                    : tx("Bay · {0}/{1}", [activeVehicle.recoveredItemIds.length, activeVehicle.components.filter((c) => c.present).length])}
              </span>
            </button>
          )}
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="hud-camera"
            onClick={cycleCameraMode}
            title={tx("Camera view: {0}. Activate to switch.", [tx(cameraModeLabel(cameraMode))])}
            aria-label={tx("Camera view: {0}. Activate to switch.", [tx(cameraModeLabel(cameraMode))])}
          >
            <Camera size={18} />
            <span className="btn-mini-label camera-mode-label">{tx(cameraModeLabel(cameraMode))}</span>
          </button>
          {unlocks.ledger && (
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => setLedgerModalOpen(true)}
              aria-label={tx("Open market ledger")}
            >
              <ClipboardList size={18} />
              <span className="btn-mini-label">
                {t('hud.ledger')}{activeContractsCount > 0 ? ` · ${activeContractsCount}` : ''}
              </span>
            </button>
          )}
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="hud-pause"
            onClick={() => setPauseMenuOpen(true)}
            aria-label={tx("Pause menu")}
          >
            <Pause size={18} />
          </button>
        </div>
      </header>

      {guideCardVisible && activeShiftStep && (
        <div className="shift-guide-card" data-testid="shift-guide">
          <div className="shift-guide-head">
            <span className="shift-guide-badge tabular">
              <CheckCircle2 size={13} />{' '}{tx("STEP")}{' '}{guide.activeIndex + 1}{' '}{tx("OF")}{' '}{shiftSteps.length}
            </span>
            <span className="shift-guide-tools">
              <button
                type="button"
                className="shift-guide-icon"
                onClick={() => setGuideExpanded((v) => !v)}
                aria-label={guideExpanded ? tx("Hide all guide steps") : tx("Show all guide steps")}
              >
                {guideExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <button
                type="button"
                className="shift-guide-icon"
                onClick={() => setHelpOpen(true)}
                aria-label={tx("Open controls and help")}
              >
                <CircleHelp size={14} />
              </button>
              <button
                type="button"
                className="shift-guide-icon"
                onClick={dismissShiftGuide}
                aria-label={tx("Dismiss shift guide")}
              >
                <X size={14} />
              </button>
            </span>
          </div>
          <div className="shift-guide-title">{tx(activeShiftStep.label)}</div>
          <div className="shift-guide-hint">
            {tx(inputMode === 'touch' ? activeShiftStep.hintTouch : activeShiftStep.hintKeys)}
          </div>
          <GuideWaypointMeter stepId={activeShiftStep.id} waypoint={activeShiftStep.waypoint} />
          {guideExpanded && (
            <ol className="shift-guide-list">
              {shiftSteps.map((st, i) => (
                <li
                  key={st.id}
                  className={st.done ? 'done' : i === guide.activeIndex ? 'active' : ''}
                >
                  {st.done ? '✓' : `${i + 1}.`} {tx(st.label)}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {showHints && shiftGuideDismissed && activeShiftStep && (
        <button
          type="button"
          className="shift-guide-pill tabular"
          onClick={dismissShiftGuide}
          aria-label={tx("Show shift guide")}
        >
          <CheckCircle2 size={13} />{' '}{tx("GUIDE")}{' '}{completedStepsCount}/{shiftSteps.length}
        </button>
      )}

      <ObjectiveTracker guideCardVisible={guideCardVisible} />

      {heldItem && (
        <div className="held-banner">
          <PackageOpen size={16} />
          <span>
            {tx("CARRY:")}{' '}
            {heldItem.partMeta
              ? heldItem.partMeta.label
              : tx(MATERIAL_REGISTRY[heldItem.claimedGrade ?? heldItem.grade].shortLabel)}{' '}
            →{' '}
            {heldItem.partMeta
              ? tx("Parts Rack or Scale")
              : heldItem.grade === 'copper_ingot' || heldItem.grade === 'aluminum_ingot'
                ? tx("Scale (Premium Ingot)")
                : heldItem.grade === 'foundry_slag'
                  ? tx("Scale (Byproduct)")
                  : (heldItem.grade === 'bare_bright_copper' || heldItem.grade === 'copper_pipe') &&
                      heldItem.owner !== 'customer_offer'
                    ? tx("Foundry, Copper Bin (+15%), or Scale")
                    : heldItem.grade === 'aluminum_bale'
                      ? tx("Foundry, Bale Pallet, or Scale")
                      : (heldItem.grade === 'aluminum_can' || heldItem.grade === 'aluminum_sheet') &&
                          heldItem.owner !== 'customer_offer'
                        ? tx("Baler, Foundry, Al. Bin (+15%), or Scale")
                        : heldItem.grade === 'insulated_copper_wire' &&
                            heldItem.owner !== 'customer_offer'
                          ? tx("Wire Stripper or Scale")
                          : tx("Aim at Scale or Bin & PLACE")}
          </span>
        </div>
      )}

      {toastMessage && (
        <div className={`toast-banner ${toastKind === 'reward' ? 'reward' : ''}`} role="status" aria-live="polite">
          {txAuto(toastMessage)}
        </div>
      )}

      <div className="reticle-wrap">
        <div className={`reticle-dot ${primaryBtnActive ? 'active' : ''}`} />
        {targetTitle && (
          <div className="reticle-card">
            <div className="reticle-title">{targetTitle}</div>
            {targetSubtitle && (
              <div className="reticle-sub tabular">{targetSubtitle}</div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Center Tool Switcher (Hands vs Magnet) */}
      <div className="tool-belt">
        <button
          type="button"
          className={`tool-pill ${equippedTool === 'hands' ? 'selected' : ''}`}
          onClick={() => setEquippedTool('hands')}
        >
          <Hand size={16} />
          <span>{t('hud.hands')}</span>
          {inputMode === 'keys' && <span className="key-chip">1</span>}
        </button>
        <button
          type="button"
          className={`tool-pill ${equippedTool === 'magnet' ? 'selected' : ''}`}
          onClick={() => setEquippedTool('magnet')}
        >
          <Magnet size={16} />
          <span>{t('hud.magnet')}</span>
          {inputMode === 'keys' && <span className="key-chip">2</span>}
        </button>
      </div>

      {showMoveStick(inputMode) && (
      <div
        ref={stickZoneRef}
        className="move-stick-base"
        data-testid="move-stick"
        style={{ width: 118 * stickSize, height: 118 * stickSize, opacity: stickOpacity }}
        onPointerDown={onStickPointerDown}
        onPointerMove={onStickPointerMove}
        onPointerUp={onStickPointerUp}
        onPointerCancel={onStickPointerUp}
      >
        <div
          className="move-stick-knob"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>
      )}

      <div className="action-cluster">
        {heldItem && (
          <button
            type="button"
            className="secondary-action-btn"
            onClick={() => placeHeldScrap(dropPointRef.current ?? undefined)}
          >
            {t('hud.drop')}
            {inputMode === 'keys' && <span className="key-chip">F</span>}
          </button>
        )}
        {hoveredTarget?.kind === 'material_handler' && ownsPass && (
          <button
            type="button"
            className="secondary-action-btn"
            data-testid="handler-mode-btn"
            onClick={() =>
              useGameStore.getState().setHandlerMode(handlerMode === 'grapple' ? 'magnet' : 'grapple')
            }
          >
            <span>{handlerMode === 'grapple' ? tx("USE MAGNET") : tx("USE GRAPPLE")}</span>
          </button>
        )}
        {showInspectBtn && (
          <button
            type="button"
            className="secondary-action-btn inspect-btn"
            onClick={handleSecondaryInspect}
          >
            <Eye size={16} />
            <span>{tx("INSPECT")}</span>
            {inputMode === 'keys' && <span className="key-chip">V</span>}
          </button>
        )}
        <button
          type="button"
          className={`primary-action-btn ${primaryBtnActive ? 'ready' : 'idle'}`}
          onClick={handlePrimaryAction}
          disabled={!primaryBtnActive}
        >
          {equippedTool === 'magnet' && !heldItem ? <Magnet size={22} /> : <Hand size={22} />}
          <span>{primaryBtnLabel}</span>
          {inputMode === 'keys' && <span className="key-chip">E</span>}
        </button>
      </div>
      {!hasMoved && showHints && (
        <>
          {inputMode === 'touch' && <div className="control-ghost move">{tx("MOVE")}</div>}
          <div className="control-ghost look" data-testid="control-ghost-look">
            {inputMode === 'touch' ? tx("← DRAG TO LOOK →") : tx("W A S D TO WALK · DRAG MOUSE TO LOOK")}
          </div>
        </>
      )}
    </div>
  );
}
