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
import { inputState } from '../input/inputState';
import { audioEngine } from '../sim/audio';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  icwGradeLabel,
} from '../sim/materials';
import { BALER_CONFIG, getBalerLoadSummary } from '../sim/hydraulicBaler';
import { WIRE_CONDITION_SPECS } from '../sim/wireStripper';
import { FOUNDRY_CONFIG } from '../sim/foundry';
import { calculateScaleSummary, isGameplayBlocked, useGameStore } from '../sim/store';
import { useEntitlements } from '../sim/entitlements';
import { useShiftGuide } from './useShiftGuide';
import { handleHostBack } from './hostBack';
import { useInputMode } from './inputMode';
import { getCareerProgress } from '../sim/career';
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
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const xp = useGameStore((s) => s.xp);
  const career = useMemo(() => getCareerProgress(xp), [xp]);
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

  const guide = useShiftGuide();
  const shiftSteps = guide.steps;
  const activeShiftStep = guide.active;
  const completedStepsCount = guide.doneCount;
  const inputMode = useInputMode();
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

  const shiftMins = Math.floor(shiftTimeRemainingSec / 60);
  const shiftSecs = Math.floor(shiftTimeRemainingSec % 60);
  const shiftClockText = `${shiftMins}:${String(shiftSecs).padStart(2, '0')}`;

  const heldItem = heldItemId ? items.find((i) => i.id === heldItemId) : null;

  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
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
          st.showToast(st.settings.autoSort ? 'Auto-sort conveyor OFF' : 'Auto-sort conveyor ON: loose clean scrap goes to its bin');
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
  let primaryBtnLabel = heldItem ? 'PLACE' : equippedTool === 'magnet' ? 'MAGNET' : 'INTERACT';
  let primaryBtnActive = Boolean(heldItem);
  let showInspectBtn = false;

  if (hoveredTarget?.kind === 'customer' && activeCustomer) {
    const ask = activeCustomer.currentCounterPrice ?? activeCustomer.askingPrice;
    targetTitle = `${activeCustomer.name} (${activeCustomer.personalityLabel})`;
    targetSubtitle = `${activeCustomer.deliveryLabel} · Asking $${ask.toFixed(2)}`;
    primaryBtnLabel = 'DEAL';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scrap') {
    const targetItem = items.find((i) => i.id === hoveredTarget.itemId);
    if (targetItem) {
      showInspectBtn = !heldItem;
      if (targetItem.owner === 'customer_offer') {
        const claimed = targetItem.claimedGrade ?? targetItem.grade;
        const spec = activeCustomer?.items.find((s) => s.itemId === targetItem.id);
        targetTitle = `DELIVERY: Claimed ${MATERIAL_REGISTRY[claimed].shortLabel}`;
        targetSubtitle =
          targetItem.zone === 'scale'
            ? `Scaled Weight: ${fmtKg(targetItem.weightKg, 1)} · ${spec?.magnetChecked ? (spec.magnetResult === 'magnetic' ? 'MAGNETIC!' : 'Non-Ferrous') : 'Untested'}`
            : `Weigh on scale or inspect with Magnet/Visual`;
      } else {
        const def = MATERIAL_REGISTRY[targetItem.grade];
        const val = computeEffectiveItemResaleValue(
          targetItem.grade,
          targetItem.weightKg,
          marketMultipliers,
          {
            sortedBonus: targetItem.sortedBonus,
            contaminationRate: targetItem.contaminationRate ?? 0,
            contaminationType: targetItem.contaminationType ?? 'none',
            compressionQualityPct: targetItem.baleMeta?.compressionQualityPct,
            partConditionPct: targetItem.partMeta?.conditionPct,
            ingotPurityPct: targetItem.ingotMeta?.purityPct,
            wireCondition: targetItem.wireCondition,
          }
        );
        targetTitle = `${targetItem.partMeta ? targetItem.partMeta.label : def.name}${targetItem.sortedBonus ? ' [SORTED +15%]' : ''}`;
        const wireHint =
          targetItem.grade === 'insulated_copper_wire' && targetItem.wireCondition
            ? ` · ${icwGradeLabel(targetItem.wireCondition)}`
            : '';
        const baleHint =
          targetItem.grade === 'aluminum_bale' && targetItem.baleMeta
            ? ` · ${targetItem.baleMeta.compressionQuality} (${targetItem.baleMeta.dimensionsCm.join('×')}cm)`
            : '';
        const ingotHint = targetItem.ingotMeta
          ? ` · ${targetItem.ingotMeta.purityPct.toFixed(1)}% Purity (${targetItem.ingotMeta.qualityGrade})`
          : '';
        const partHint = targetItem.partMeta
          ? ` · Cond ${targetItem.partMeta.conditionPct}%`
          : '';
        const trend = getMarketTrendBadge(targetItem.grade, marketMultipliers);
        const hotHint = trend.status === 'hot' && trend.label ? ` · ${trend.label}` : '';
        targetSubtitle = `${fmtKg(targetItem.weightKg, 1)} · Est. $${val.toFixed(2)}${hotHint}${wireHint}${baleHint}${ingotHint}${partHint}`;
      }
      if (equippedTool === 'magnet') {
        primaryBtnLabel = 'TEST';
        primaryBtnActive = true;
      } else if (!heldItem) {
        primaryBtnLabel = 'GRAB';
        primaryBtnActive = true;
      }
    }
  } else if (
    heldItem &&
    (hoveredTarget?.kind === 'scale_sell' || hoveredTarget?.kind === 'scale_clear')
  ) {
    targetTitle = 'PLATFORM SCALE';
    targetSubtitle = 'Put what you are carrying on the deck, then tap SELL';
    primaryBtnLabel = 'PLACE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scale_sell') {
    targetTitle = 'PLATFORM SCALE: WEIGH & SELL';
    targetSubtitle =
      scaleSummary.customerCheckCount > 0 && scaleSummary.playerCount === 0
        ? `Verifying delivery weight (${fmtKg(scaleSummary.totalWeightKg, 1)})`
        : scaleSummary.playerCount > 0
          ? `${fmtKg(scaleSummary.totalWeightKg, 1)} → +$${scaleSummary.estimatedValue.toFixed(2)}${scaleContractMatch ? ` · Order +${scaleContractMatch.bonusPct}%` : ''}`
          : hotGrades.length > 0
            ? `Drop scrap on deck · Hot: ${MATERIAL_REGISTRY[hotGrades[0].grade].shortLabel} +${hotGrades[0].deltaPct}%`
            : 'Drop scrap onto scale deck first';
    primaryBtnLabel = 'SELL';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'scale_clear') {
    targetTitle = 'CLEAR SCALE DECK';
    targetSubtitle = 'Unload items back onto yard apron';
    primaryBtnLabel = 'CLEAR';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'gate_bell') {
    targetTitle = 'YARD GATE DELIVERY BELL';
    targetSubtitle = activeCustomer
      ? `${activeCustomer.name} is at receiving pad`
      : 'Call next customer delivery to gate';
    primaryBtnLabel = 'CALL';
    primaryBtnActive = !activeCustomer;
  } else if (hoveredTarget?.kind === 'stripper_feed') {
    targetTitle = 'WIRE STRIPPER INTAKE CHUTE';
    if (heldItem) {
      targetSubtitle =
        heldItem.grade === 'insulated_copper_wire'
          ? `Feed ${fmtKg(heldItem.weightKg, 1)} wire spool into stripper`
          : 'Only insulated copper wire can enter this chute';
      primaryBtnLabel = 'FEED';
      primaryBtnActive = true;
    } else if (wireStripper.loadedWire) {
      targetSubtitle = `${WIRE_CONDITION_SPECS[wireStripper.loadedWire.wireCondition].label} loaded (${Math.round(wireStripper.progress * 100)}%)`;
      primaryBtnLabel = 'PANEL';
      primaryBtnActive = true;
    } else {
      targetSubtitle = 'Carry Insulated Copper Wire here or open workstation panel';
      primaryBtnLabel = 'PANEL';
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'stripper_blade') {
    targetTitle = `BLADE GAP WHEEL (${wireStripper.bladeSetting}/5)`;
    targetSubtitle =
      wireStripper.status === 'running'
        ? 'Stop machine before adjusting blade gap'
        : 'Tap to step blade gap setting 1–5';
    primaryBtnLabel = 'GAP';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_panel') {
    targetTitle = 'WIRE STRIPPER CONTROL PANEL';
    targetSubtitle =
      wireStripper.status === 'jammed'
        ? 'JAMMED — Open panel to clear feed rollers'
        : wireStripper.status === 'estop'
          ? 'E-STOP ENGAGED — Open panel to reset'
          : wireStripper.loadedWire
            ? `${wireStripper.status.toUpperCase()} · ${Math.round(wireStripper.progress * 100)}%`
            : 'Open controls, speed & yield telemetry';
    primaryBtnLabel = 'OPERATE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_estop') {
    targetTitle = 'EMERGENCY STOP BUTTON';
    targetSubtitle =
      wireStripper.status === 'estop'
        ? 'E-STOP locked — tap to reset machine safety'
        : 'Immediately halts rollers & locks out motor';
    primaryBtnLabel = wireStripper.status === 'estop' ? 'RESET' : 'E-STOP';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'stripper_collect_copper') {
    targetTitle = 'BARE COPPER CATCH TRAY';
    targetSubtitle =
      wireStripper.uncollectedCopperKg > 0.05
        ? `${fmtKg(wireStripper.uncollectedCopperKg, 2)} #1 Bare Bright Copper ready`
        : 'Tray empty — strip insulated wire first';
    primaryBtnLabel = 'COLLECT';
    primaryBtnActive = wireStripper.uncollectedCopperKg > 0.05 && !heldItem;
  } else if (hoveredTarget?.kind === 'stripper_collect_insulation') {
    targetTitle = 'PVC INSULATION WASTE BIN';
    targetSubtitle =
      wireStripper.uncollectedInsulationKg > 0.05
        ? `${fmtKg(wireStripper.uncollectedInsulationKg, 2)} stripped PVC ready`
        : 'Waste bin empty';
    primaryBtnLabel = 'COLLECT';
    primaryBtnActive = wireStripper.uncollectedInsulationKg > 0.05 && !heldItem;
  } else if (hoveredTarget?.kind === 'baler_door') {
    targetTitle = 'BALER CHAMBER LOADING DOOR';
    targetSubtitle = hydraulicBaler.doorLocked
      ? 'Door locked — unlock mechanical latch first'
      : hydraulicBaler.doorState === 'open'
        ? 'Tap to close upper loading door'
        : 'Tap to open chamber loading door';
    primaryBtnLabel = hydraulicBaler.doorState === 'open' ? 'CLOSE' : 'OPEN';
    primaryBtnActive = !hydraulicBaler.doorLocked && hydraulicBaler.ramPosition <= 0.05;
  } else if (hoveredTarget?.kind === 'baler_lock') {
    targetTitle = 'MECHANICAL DOOR SAFETY LATCH';
    targetSubtitle = hydraulicBaler.doorLocked
      ? 'Locked & interlock armed — tap to unlock'
      : hydraulicBaler.doorState === 'closed'
        ? 'Tap to engage chamber lock latch'
        : 'Close loading door before locking';
    primaryBtnLabel = hydraulicBaler.doorLocked ? 'UNLOCK' : 'LOCK';
    primaryBtnActive =
      hydraulicBaler.doorLocked || hydraulicBaler.doorState === 'closed';
  } else if (hoveredTarget?.kind === 'baler_chamber') {
    const loadSummary = getBalerLoadSummary(hydraulicBaler.loadedItems);
    targetTitle = `BALER CHAMBER (${loadSummary.totalWeightKg.toFixed(1)} / ${fmtKg(BALER_CONFIG.maxCapacityKg, 0)})`;
    if (heldItem) {
      const canLoad =
        heldItem.grade === 'aluminum_can' || heldItem.grade === 'aluminum_sheet';
      targetSubtitle = canLoad
        ? `Load ${fmtKg(heldItem.weightKg, 1)} ${MATERIAL_REGISTRY[heldItem.grade].shortLabel} into hopper`
        : 'Baler only accepts Aluminum Cans & Aluminum Sheet';
      primaryBtnLabel = 'LOAD';
      primaryBtnActive = true;
    } else {
      targetSubtitle =
        hydraulicBaler.loadedItems.length > 0
          ? `${loadSummary.itemCount} pcs loaded — open control panel to compress`
          : 'Open door & load Aluminum Cans/Sheet, or open panel';
      primaryBtnLabel = 'PANEL';
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'baler_panel') {
    targetTitle = 'HYDRAULIC BALER CONTROL CABINET';
    targetSubtitle =
      hydraulicBaler.faultState !== 'none'
        ? `FAULT: ${hydraulicBaler.faultState.toUpperCase()} — Open panel to resolve`
        : `${hydraulicBaler.hydraulicPowerOn ? 'HPU ON' : 'HPU OFF'} · ${Math.round(hydraulicBaler.currentPressurePsi)} PSI · Ram ${Math.round(hydraulicBaler.ramPosition * 100)}%`;
    primaryBtnLabel = 'OPERATE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'baler_estop') {
    targetTitle = 'BALER EMERGENCY STOP';
    targetSubtitle =
      hydraulicBaler.faultState === 'estop'
        ? 'E-STOP locked — tap to reset pump lockout'
        : 'Immediately halts hydraulic pump & locks ram';
    primaryBtnLabel = hydraulicBaler.faultState === 'estop' ? 'RESET' : 'E-STOP';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'baler_discharge') {
    targetTitle = 'BALE DISCHARGE GATE';
    targetSubtitle = hydraulicBaler.uncollectedBale
      ? hydraulicBaler.dischargeOpen
        ? 'Gate open — collect strapped aluminum bale'
        : 'Tap to open lower discharge chute'
      : 'No finished bale in discharge chute';
    primaryBtnLabel = hydraulicBaler.dischargeOpen ? 'CLOSE' : 'OPEN';
    primaryBtnActive =
      Boolean(hydraulicBaler.uncollectedBale || hydraulicBaler.dischargeOpen) &&
      !hydraulicBaler.doorLocked &&
      hydraulicBaler.ramPosition <= 0.05;
  } else if (hoveredTarget?.kind === 'baler_collect_bale') {
    const bale = hydraulicBaler.uncollectedBale;
    targetTitle = 'FINISHED ALUMINUM BALE';
    targetSubtitle = bale
      ? `${fmtKg(bale.totalWeightKg, 1)} · ${bale.compressionQuality} · Tap to collect`
      : 'No bale ready';
    primaryBtnLabel = 'COLLECT';
    primaryBtnActive = Boolean(bale) && !heldItem;
  } else if (hoveredTarget?.kind === 'crusher_platform') {
    targetTitle = 'VEHICLE CRUSHER LOADING SLED';
    targetSubtitle = vehicleCrusher.loadedShell
      ? `${vehicleCrusher.loadedShell.modelName} loaded`
      : 'Load staged stripped vehicle shell onto sled';
    primaryBtnLabel = 'CRUSHER';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_guards') {
    targetTitle = 'SAFETY SIDE GUARDS';
    targetSubtitle = vehicleCrusher.guardsClosed ? 'Guards closed & interlocked' : 'Guards open — tap to close';
    primaryBtnLabel = vehicleCrusher.guardsClosed ? 'OPEN' : 'CLOSE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_panel') {
    targetTitle = 'INDUSTRIAL CRUSHER CONTROL PANEL';
    targetSubtitle = vehicleCrusher.faultState !== 'none'
      ? `FAULT: ${vehicleCrusher.faultState.toUpperCase()}`
      : `${vehicleCrusher.hydraulicPowerOn ? 'HPU ON' : 'HPU OFF'} · ${Math.round(vehicleCrusher.currentPressurePsi)} PSI`;
    primaryBtnLabel = 'OPERATE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_estop') {
    targetTitle = 'CRUSHER EMERGENCY STOP';
    targetSubtitle = vehicleCrusher.faultState === 'estop' ? 'E-stop active — tap to reset' : 'Emergency stop switch';
    primaryBtnLabel = vehicleCrusher.faultState === 'estop' ? 'RESET' : 'E-STOP';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_discharge') {
    targetTitle = 'FRONT DISCHARGE GATE';
    targetSubtitle = vehicleCrusher.dischargeOpen ? 'Gate open — ready for collection/separation' : 'Gate closed';
    primaryBtnLabel = vehicleCrusher.dischargeOpen ? 'CLOSE' : 'OPEN';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'crusher_collect_output') {
    targetTitle = 'CRUSHED VEHICLE CUBE';
    targetSubtitle = vehicleCrusher.uncollectedOutput
      ? `${vehicleCrusher.uncollectedOutput.compressionLabel} (${fmtKg(vehicleCrusher.uncollectedOutput.crushedWeightKg, 0)})`
      : 'No output ready';
    primaryBtnLabel = 'COLLECT';
    primaryBtnActive = Boolean(vehicleCrusher.uncollectedOutput) && !heldItem;
  } else if (hoveredTarget?.kind === 'crusher_separator_bench') {
    targetTitle = 'OUTPUT SEPARATION BENCH';
    targetSubtitle = vehicleCrusher.uncollectedOutput
      ? 'Tap to separate crushed shell into individual metals & ASR residue'
      : 'No crushed shell on sled to separate';
    primaryBtnLabel = 'SEPARATE';
    primaryBtnActive = Boolean(vehicleCrusher.uncollectedOutput);
  } else if (hoveredTarget?.kind === 'vehicle_intake_call') {
    targetTitle = 'VEHICLE INTAKE CALL POST';
    targetSubtitle = activeVehicle
      ? `${activeVehicle.modelName} active — tap to open Vehicle Sheet`
      : 'Summon seller driving a salvage sedan to Intake Pad';
    primaryBtnLabel = activeVehicle ? 'VEHICLE' : 'CALL CAR';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_seller' && activeVehicle) {
    const ask = activeVehicle.seller.currentCounterPrice ?? activeVehicle.seller.askingPrice;
    targetTitle = `${activeVehicle.seller.name} (${activeVehicle.seller.personalityLabel})`;
    targetSubtitle = `${activeVehicle.modelName} · Asking $${ask.toFixed(0)}`;
    primaryBtnLabel = 'OFFER';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_inspect' && activeVehicle) {
    const rec = activeVehicle.inspection[hoveredTarget.zone];
    targetTitle = `INSPECT ZONE: ${rec.label.toUpperCase()}`;
    targetSubtitle = rec.inspected
      ? `${rec.conditionPct}% · ${rec.hiddenDefectFound ?? rec.summary}`
      : 'Tap to inspect zone & uncover true condition';
    primaryBtnLabel = rec.inspected ? 'DEAL' : 'INSPECT';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'vehicle_part' && activeVehicle) {
    const comp = activeVehicle.components.find((c) => c.id === hoveredTarget.componentId);
    showInspectBtn = true;
    targetTitle = comp ? `STAGE ${comp.stage}: ${comp.label}` : 'VEHICLE PART';
    targetSubtitle = dismantlingJob
      ? `Working on ${dismantlingJob.label} (${Math.round(dismantlingJob.progress * 100)}%)...`
      : comp
        ? `${fmtKg(comp.weightKg, 1)} · Cond ${comp.conditionPct}% · Tap to remove or open sheet`
        : 'Tap to dismantle';
    primaryBtnLabel = 'STRIP';
    primaryBtnActive = !dismantlingJob;
  } else if (hoveredTarget?.kind === 'vehicle_body' && activeVehicle) {
    targetTitle = `${activeVehicle.modelName} (#${activeVehicle.vinShort})`;
    targetSubtitle =
      activeVehicle.location === 'intake_pad'
        ? 'Open Vehicle Panel to move sedan into Dismantling Bay'
        : `Shell ${fmtKg(activeVehicle.shellRemainingWeightKg, 0)} · Open Dismantling Bay Panel`;
    primaryBtnLabel = 'BAY UI';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'fluid_station') {
    targetTitle = 'HAZMAT FLUID RECOVERY STATION';
    if (activeVehicle?.owner === 'player' && activeVehicle.location === 'dismantling_bay') {
      if (!activeVehicle.fluids.oilDrained) {
        targetSubtitle = `Drain ${activeVehicle.fluids.engineOilLiters}L Engine Oil (-$8 / +$14 oil recycle)`;
        primaryBtnLabel = 'OIL';
      } else if (!activeVehicle.fluids.coolantDrained) {
        targetSubtitle = `Drain ${activeVehicle.fluids.coolantLiters}L Coolant (-$10 hazmat disposal)`;
        primaryBtnLabel = 'COOLANT';
      } else {
        targetSubtitle = 'All vehicle fluids safely recovered';
        primaryBtnLabel = 'BAY UI';
      }
      primaryBtnActive = true;
    } else {
      targetSubtitle = 'Move purchased vehicle into Dismantling Bay to drain fluids';
      primaryBtnLabel = activeVehicle ? 'BAY UI' : 'READY';
      primaryBtnActive = Boolean(activeVehicle);
    }
  } else if (hoveredTarget?.kind === 'forklift_seat') {
    targetTitle = 'INDUSTRIAL DIESEL FORKLIFT (1,600 KG)';
    targetSubtitle = `Operator Cab · Fuel ${forklift.fuelLiters.toFixed(1)}L · Cond ${Math.round(forklift.conditionPct)}%`;
    primaryBtnLabel = 'DRIVE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'forklift_fuel') {
    const needed = Math.max(0, 45.0 - forklift.fuelLiters);
    const cost = needed * 1.85;
    targetTitle = 'FORKLIFT DIESEL FUEL PORT';
    targetSubtitle =
      needed > 0.5
        ? `Need +${needed.toFixed(1)} L diesel (-$${cost.toFixed(2)})`
        : 'Diesel fuel tank is full (45.0 L)';
    primaryBtnLabel = 'REFUEL';
    primaryBtnActive = needed > 0.5;
  } else if (hoveredTarget?.kind === 'foundry_hatch') {
    targetTitle = 'FURNACE CHARGING HATCH';
    targetSubtitle = foundry.doorLocked
      ? 'Unlock safety latch before opening hatch'
      : foundry.hatchOpen
        ? 'Tap to close induction furnace hatch'
        : 'Tap to open furnace hatch for charging';
    primaryBtnLabel = foundry.hatchOpen ? 'CLOSE' : 'OPEN';
    primaryBtnActive =
      !foundry.doorLocked &&
      (foundry.cyclePhase === 'idle' || foundry.cyclePhase === 'charging');
  } else if (hoveredTarget?.kind === 'foundry_lock') {
    targetTitle = 'FURNACE SAFETY INTERLOCK LATCH';
    targetSubtitle = foundry.doorLocked
      ? 'Sealed & interlocked — tap to unlock'
      : foundry.hatchOpen
        ? 'Close charging hatch before locking latch'
        : 'Tap to lock crucible hatch for heating';
    primaryBtnLabel = foundry.doorLocked ? 'UNLOCK' : 'LOCK';
    primaryBtnActive = foundry.doorLocked || !foundry.hatchOpen;
  } else if (hoveredTarget?.kind === 'foundry_charge') {
    const loadedKg = foundry.loadedItems.reduce((a, i) => a + i.weightKg, 0);
    targetTitle = `FOUNDRY CHARGING PAD (${fmtKg(loadedKg, 1)} / ${fmtKg(FOUNDRY_CONFIG.maxCapacityKg, 0)})`;
    if (heldItem) {
      const eligible =
        heldItem.grade === 'bare_bright_copper' ||
        heldItem.grade === 'copper_pipe' ||
        heldItem.grade === 'aluminum_bale' ||
        heldItem.grade === 'aluminum_sheet' ||
        heldItem.grade === 'aluminum_can';
      targetSubtitle = eligible
        ? `Charge ${fmtKg(heldItem.weightKg, 1)} ${MATERIAL_REGISTRY[heldItem.grade].shortLabel} into furnace`
        : 'Only separated Bare Copper, Copper Pipe, or Aluminum scrap fits furnace';
      primaryBtnLabel = 'CHARGE';
      primaryBtnActive = true;
    } else {
      targetSubtitle = foundry.stream
        ? `${foundry.stream.toUpperCase()} stream active · Open Foundry Panel`
        : 'Carry Copper/Aluminum here, fork container, or open panel';
      primaryBtnLabel = 'PANEL';
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'foundry_panel') {
    targetTitle = 'INDUSTRIAL FOUNDRY CONTROL CONSOLE';
    targetSubtitle =
      foundry.faultState !== 'none'
        ? `FAULT: ${foundry.faultState.toUpperCase()} — Open panel to resolve`
        : `${foundry.powerOn ? 'POWER ON' : 'STANDBY'} · ${Math.round(foundry.temperatureC)}°C · ${foundry.cyclePhase.toUpperCase()}`;
    primaryBtnLabel = 'OPERATE';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_estop') {
    targetTitle = 'FOUNDRY EMERGENCY STOP';
    targetSubtitle =
      foundry.faultState === 'estop'
        ? 'E-STOP engaged — tap to reset lockout'
        : 'Immediately kills induction power & safeguards crucible';
    primaryBtnLabel = foundry.faultState === 'estop' ? 'RESET' : 'E-STOP';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_pour') {
    targetTitle = 'MOLTEN CRUCIBLE POUR SPOUT';
    targetSubtitle =
      foundry.cyclePhase === 'molten_ready'
        ? `Tap to pour molten ${foundry.stream?.toUpperCase() ?? 'metal'} into moulds`
        : 'Open Foundry Panel to heat batch to molten ready';
    primaryBtnLabel = foundry.cyclePhase === 'molten_ready' ? 'POUR' : 'PANEL';
    primaryBtnActive = true;
  } else if (
    hoveredTarget?.kind === 'foundry_moulds' ||
    hoveredTarget?.kind === 'foundry_collect_ingots'
  ) {
    targetTitle = 'CASTING MOULDS & COOLING PALLET';
    targetSubtitle =
      foundry.cyclePhase === 'ingots_ready' && foundry.activeBatchOutput
        ? `Tap to collect ${foundry.activeBatchOutput.ingotCount} ${foundry.activeBatchOutput.stream.toUpperCase()} ingot(s) (${fmtKg(foundry.activeBatchOutput.totalIngotsKg, 1)})`
        : foundry.cyclePhase === 'cooling'
          ? `Ingots cooling (${Math.round(foundry.temperatureC)}°C)...`
          : 'No finished ingots on moulds';
    primaryBtnLabel = foundry.cyclePhase === 'ingots_ready' ? 'COLLECT' : 'PANEL';
    primaryBtnActive =
      foundry.cyclePhase === 'ingots_ready' ||
      hoveredTarget.kind === 'foundry_moulds';
  } else if (hoveredTarget?.kind === 'material_handler') {
    targetTitle = 'MATERIAL HANDLER MH-22 (YARD OWNER PASS)';
    if (!ownsPass) {
      targetSubtitle = "Owner's equipment: grapple-feed the baler, magnet steel to the scale";
      primaryBtnLabel = 'VIEW PASS';
      primaryBtnActive = true;
    } else {
      targetSubtitle =
        handlerMode === 'grapple'
          ? 'GRAPPLE: loads loose aluminum into the open baler'
          : 'MAGNET: lifts loose steel within reach onto the scale';
      primaryBtnLabel = handlerMode === 'grapple' ? 'GRAPPLE' : 'MAGNET';
      primaryBtnActive = true;
    }
  } else if (hoveredTarget?.kind === 'auto_sort') {
    targetTitle = 'AUTO-SORT CONVEYOR (YARD OWNER PASS)';
    targetSubtitle = !ownsPass
      ? "Owner's equipment: sorts loose clean scrap into the bins"
      : autoSortOn
        ? 'Running: one loose clean piece every few seconds'
        : 'Stopped: tap to start sorting loose scrap';
    primaryBtnLabel = !ownsPass ? 'VIEW PASS' : autoSortOn ? 'STOP' : 'START';
    primaryBtnActive = true;
  } else if (hoveredTarget?.kind === 'foundry_collect_residue') {
    targetTitle = 'FOUNDRY SLAG & DROSS DRUM';
    targetSubtitle =
      foundry.uncollectedResidueKg >= 0.05
        ? `${fmtKg(foundry.uncollectedResidueKg, 2)} dross residue ready to collect`
        : 'Slag catch drum empty';
    primaryBtnLabel = 'COLLECT';
    primaryBtnActive = foundry.uncollectedResidueKg >= 0.05;
  }

  if (forklift.isMounted) {
    return (
      <div className="hud-root">
        <div
          className="look-pad"
          onPointerDown={onLookPointerDown}
          onPointerMove={onLookPointerMove}
          onPointerUp={onLookPointerUp}
          onPointerCancel={onLookPointerUp}
        />
        <ForkliftHud />
        {toastMessage && (
          <div className={`toast-banner ${toastKind === 'reward' ? 'reward' : ''}`}>
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`hud-root ${leftHandedHud ? 'left-handed' : ''}`}>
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
          <div className="stat-pill">
            <Star size={14} className="accent-icon" />
            <span className="stat-value tabular">{t('hud.rep')} {reputation}</span>
          </div>
          <button
            type="button"
            className="stat-pill career-pill"
            onClick={() => setCareerModalOpen(true)}
            aria-label={`Career: level ${career.level}, ${career.rank.title}. Open career ladder.`}
            title={`${career.rank.title} — ${career.rank.blurb}${
              career.payoutBonusPct > 0
                ? ` (+${(career.payoutBonusPct * 100).toFixed(0)}% sale bonus)`
                : ''
            }`}
          >
            <span className="career-badge">{career.rank.glyph}</span>
            <span className="career-stack">
              <span className="career-title">
                LV {career.level}
                <span className="career-rank-name"> · {career.rank.title}</span>
              </span>
              <span className="career-track">
                <span
                  className="career-fill"
                  style={{ width: `${Math.round(career.levelProgressPct * 100)}%` }}
                />
              </span>
            </span>
          </button>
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
            aria-label={endShiftArmed ? 'Tap again to end the shift' : 'End shift'}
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
                  ? `Car · $${(activeVehicle.seller.currentCounterPrice ?? activeVehicle.seller.askingPrice).toFixed(0)}`
                  : activeVehicle.location === 'intake_pad'
                    ? 'Car · Tow Bay'
                    : `Bay · ${activeVehicle.recoveredItemIds.length}/${activeVehicle.components.filter((c) => c.present).length}`}
              </span>
            </button>
          )}
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="hud-icon-btn"
            onClick={cycleCameraMode}
            aria-label="Switch camera view"
          >
            <Camera size={18} />
            <span className="btn-mini-label">{cameraMode.toUpperCase()}</span>
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setLedgerModalOpen(true)}
            aria-label="Open market ledger"
          >
            <ClipboardList size={18} />
            <span className="btn-mini-label">
              {t('hud.ledger')}{activeContractsCount > 0 ? ` · ${activeContractsCount}` : ''}
            </span>
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            data-testid="hud-pause"
            onClick={() => setPauseMenuOpen(true)}
            aria-label="Pause menu"
          >
            <Pause size={18} />
          </button>
        </div>
      </header>

      {showHints && !shiftGuideDismissed && activeShiftStep && (
        <div className="shift-guide-card" data-testid="shift-guide">
          <div className="shift-guide-head">
            <span className="shift-guide-badge tabular">
              <CheckCircle2 size={13} /> STEP {guide.activeIndex + 1} OF {shiftSteps.length}
            </span>
            <span className="shift-guide-tools">
              <button
                type="button"
                className="shift-guide-icon"
                onClick={() => setGuideExpanded((v) => !v)}
                aria-label={guideExpanded ? 'Hide all guide steps' : 'Show all guide steps'}
              >
                {guideExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <button
                type="button"
                className="shift-guide-icon"
                onClick={() => setHelpOpen(true)}
                aria-label="Open controls and help"
              >
                <CircleHelp size={14} />
              </button>
              <button
                type="button"
                className="shift-guide-icon"
                onClick={dismissShiftGuide}
                aria-label="Dismiss shift guide"
              >
                <X size={14} />
              </button>
            </span>
          </div>
          <div className="shift-guide-title">{activeShiftStep.label}</div>
          <div className="shift-guide-hint">
            {inputMode === 'touch' ? activeShiftStep.hintTouch : activeShiftStep.hintKeys}
          </div>
          <GuideWaypointMeter stepId={activeShiftStep.id} waypoint={activeShiftStep.waypoint} />
          {guideExpanded && (
            <ol className="shift-guide-list">
              {shiftSteps.map((st, i) => (
                <li
                  key={st.id}
                  className={st.done ? 'done' : i === guide.activeIndex ? 'active' : ''}
                >
                  {st.done ? '✓' : `${i + 1}.`} {st.label}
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
          aria-label="Show shift guide"
        >
          <CheckCircle2 size={13} /> GUIDE {completedStepsCount}/{shiftSteps.length}
        </button>
      )}

      <ObjectiveTracker />

      {heldItem && (
        <div className="held-banner">
          <PackageOpen size={16} />
          <span>
            CARRY:{' '}
            {heldItem.partMeta
              ? heldItem.partMeta.label
              : MATERIAL_REGISTRY[heldItem.claimedGrade ?? heldItem.grade].shortLabel}{' '}
            →{' '}
            {heldItem.partMeta
              ? 'Parts Rack or Scale'
              : heldItem.grade === 'copper_ingot' || heldItem.grade === 'aluminum_ingot'
                ? 'Scale (Premium Ingot)'
                : heldItem.grade === 'foundry_slag'
                  ? 'Scale (Byproduct)'
                  : (heldItem.grade === 'bare_bright_copper' || heldItem.grade === 'copper_pipe') &&
                      heldItem.owner !== 'customer_offer'
                    ? 'Foundry, Copper Bin (+15%), or Scale'
                    : heldItem.grade === 'aluminum_bale'
                      ? 'Foundry, Bale Pallet, or Scale'
                      : (heldItem.grade === 'aluminum_can' || heldItem.grade === 'aluminum_sheet') &&
                          heldItem.owner !== 'customer_offer'
                        ? 'Baler, Foundry, Al. Bin (+15%), or Scale'
                        : heldItem.grade === 'insulated_copper_wire' &&
                            heldItem.owner !== 'customer_offer'
                          ? 'Wire Stripper or Scale'
                          : 'Aim at Scale or Bin & PLACE'}
          </span>
        </div>
      )}

      {toastMessage && (
        <div className={`toast-banner ${toastKind === 'reward' ? 'reward' : ''}`}>
          {toastMessage}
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
            <span>{handlerMode === 'grapple' ? 'USE MAGNET' : 'USE GRAPPLE'}</span>
          </button>
        )}
        {showInspectBtn && (
          <button
            type="button"
            className="secondary-action-btn inspect-btn"
            onClick={handleSecondaryInspect}
          >
            <Eye size={16} />
            <span>INSPECT</span>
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
          {inputMode === 'touch' && <div className="control-ghost move">MOVE</div>}
          <div className="control-ghost look">
            {inputMode === 'touch' ? '← DRAG TO LOOK →' : 'W A S D TO WALK · DRAG MOUSE TO LOOK'}
          </div>
        </>
      )}
    </div>
  );
}
