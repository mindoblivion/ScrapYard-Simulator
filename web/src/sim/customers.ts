import {
  MATERIAL_REGISTRY,
  MIDGAME_GATE_GRADES,
  computeEffectiveItemResaleValue,
  icwGradeLabel,
  isItemMagnetic,
  type ContaminationType,
  type MetalGradeId,
  type WireCondition,
} from './materials';
import { WIRE_CONDITION_SPECS } from './wireStripper';
import type { ScrapItemState } from './saveSystem';
import {
  NEUTRAL_LOYALTY,
  customerKey,
  getCustomerMemory,
  loyaltyAskDiscount,
  loyaltyExtraRounds,
  pickCustomerName,
  type CustomerMemoryMap,
} from './customerMemory';
import { RECEIVING_PAD_CENTER, CUSTOMER_SPAWN_POS } from './yardLayout';

export type CustomerPersonality =
  | 'regular'
  | 'bargain_hunter'
  | 'urgent_seller'
  | 'commercial_supplier'
  | 'unreliable_seller';

export type CustomerStatus =
  | 'arriving'
  | 'waiting'
  | 'leaving_sold'
  | 'leaving_rejected';

export interface CustomerDeliveryItemSpec {
  itemId: string;
  claimedGrade: MetalGradeId;
  trueGrade: MetalGradeId;
  weightKg: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  wireCondition?: WireCondition;
  magnetChecked: boolean;
  visualChecked: boolean;
  magnetResult: 'magnetic' | 'non_magnetic' | null;
  visualFinding: string | null;
}

export interface CustomerDeliveryState {
  id: string;
  name: string;
  /** Stable identity in the customer memory (name-based). */
  customerKey: string;
  /** 0-100 loyalty carried over from previous deals; neutral for a new seller. */
  loyalty: number;
  /** Deals completed before this visit. */
  visitCount: number;
  isReturning: boolean;
  personality: CustomerPersonality;
  personalityLabel: string;
  jacketColor: string;
  deliveryLabel: string;
  urgency: number;
  patience: number;
  maxRounds: number;
  round: number;
  status: CustomerStatus;
  position: [number, number, number];
  rotationY: number;
  claimedSummary: string;
  claimedWeightKg: number;
  askingPrice: number;
  currentCounterPrice: number | null;
  lastPlayerOffer: number | null;
  minAcceptablePrice: number;
  estimatedTrueResale: number;
  dialogue: string;
  items: CustomerDeliveryItemSpec[];
}

export interface PurchaseRecord {
  id: string;
  dayNumber: number;
  customerName: string;
  personality: CustomerPersonality;
  deliveryLabel: string;
  totalWeightKg: number;
  primaryGrade: MetalGradeId;
  avgContaminationPct: number;
  askingPrice: number;
  finalPrice: number;
  estimatedResaleValue: number;
  projectedProfit: number;
  outcome: 'purchased' | 'rejected';
}

// Positions come from the zoned yard layout (single source of truth).
export { RECEIVING_PAD_CENTER, CUSTOMER_WAIT_POS, CUSTOMER_SPAWN_POS } from './yardLayout';

const PERSONALITY_META: Record<
  CustomerPersonality,
  {
    label: string;
    names: string[];
    jacketColor: string;
    askFactorRange: [number, number];
    minFactorRange: [number, number];
    urgencyRange: [number, number];
    maxRounds: number;
  }
> = {
  regular: {
    label: 'Regular Seller',
    names: ['Dan Mercer', 'Elena Morales', 'Greg Vance', 'Tasha Brooks'],
    jacketColor: '#3B6E8C',
    askFactorRange: [0.68, 0.78],
    minFactorRange: [0.56, 0.65],
    urgencyRange: [0.35, 0.55],
    maxRounds: 3,
  },
  bargain_hunter: {
    label: 'Bargain Hunter',
    names: ['Victor Knox', 'Sandra Hale', 'Marcus Finch'],
    jacketColor: '#7C3AED',
    askFactorRange: [0.85, 0.98],
    minFactorRange: [0.68, 0.76],
    urgencyRange: [0.15, 0.35],
    maxRounds: 3,
  },
  urgent_seller: {
    label: 'Urgent Seller',
    names: ['Ray Kowalski', 'Jodie Park', 'Sammy Ortiz'],
    jacketColor: '#D97706',
    askFactorRange: [0.58, 0.68],
    minFactorRange: [0.42, 0.52],
    urgencyRange: [0.75, 0.95],
    maxRounds: 3,
  },
  commercial_supplier: {
    label: 'Commercial Contractor',
    names: ['Apex Mechanical', 'Harrington Electric', 'Metro Plumbing Co.'],
    jacketColor: '#0F766E',
    askFactorRange: [0.72, 0.82],
    minFactorRange: [0.62, 0.7],
    urgencyRange: [0.25, 0.45],
    maxRounds: 2,
  },
  unreliable_seller: {
    label: 'Shady Hauler',
    names: ['Slick Eddie', 'Nicky Rourke', 'Buster Flynn'],
    jacketColor: '#991B1B',
    askFactorRange: [0.78, 0.94],
    minFactorRange: [0.48, 0.6],
    urgencyRange: [0.45, 0.7],
    maxRounds: 3,
  },
};

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildVisualFinding(spec: {
  claimedGrade: MetalGradeId;
  trueGrade: MetalGradeId;
  contaminationRate: number;
  contaminationType: ContaminationType;
  wireCondition?: WireCondition;
  weightKg: number;
}): string {
  const claimedName = MATERIAL_REGISTRY[spec.claimedGrade].shortLabel;
  if (spec.contaminationType === 'iron_core') {
    return `Scratch test reveals dark gray steel core beneath ${claimedName.toLowerCase()} coating!`;
  }
  if (spec.trueGrade === 'insulated_copper_wire' && spec.wireCondition) {
    const wSpec = WIRE_CONDITION_SPECS[spec.wireCondition];
    const extraPct = Math.round(spec.contaminationRate * 100);
    const grimeNote = extraPct > 0 ? ` (+~${extraPct}% dirt/oil)` : '';
    return `${wSpec.label} — ${icwGradeLabel(spec.wireCondition)} (${spec.weightKg.toFixed(1)} kg)${grimeNote} — ${wSpec.shortHint}.`;
  }
  if (spec.contaminationType === 'insulation_coat') {
    const pct = Math.round(spec.contaminationRate * 100);
    return `Thick sleeve/plastic jacket present (~${pct}% non-metal weight loss).`;
  }
  if (spec.contaminationType === 'oil_grease') {
    const pct = Math.round(spec.contaminationRate * 100);
    return `Heavy oil & grit buildup (~${pct}% contamination deduction).`;
  }
  return `Clean ${MATERIAL_REGISTRY[spec.trueGrade].name} (${spec.weightKg.toFixed(1)} kg), no visible filler.`;
}

export function generateCustomerDelivery(
  dayNumber: number,
  reputation: number,
  marketMultipliers: Record<MetalGradeId, number>,
  forcedPersonality?: CustomerPersonality,
  memory: CustomerMemoryMap = {}
): { customer: CustomerDeliveryState; worldItems: ScrapItemState[] } {
  const personalities: CustomerPersonality[] = [
    'regular',
    'bargain_hunter',
    'urgent_seller',
    'commercial_supplier',
    'unreliable_seller',
  ];
  const personality = forcedPersonality ?? pickRandom(personalities);
  const meta = PERSONALITY_META[personality];
  // Repeat sellers come back more often, and their memory shapes the visit.
  const name = pickCustomerName(meta.names, memory);
  const memoryEntry = getCustomerMemory(memory, name);
  const loyalty = memoryEntry?.loyalty ?? NEUTRAL_LOYALTY;
  const visitCount = memoryEntry?.visits ?? 0;
  const isReturning = visitCount > 0;
  const loyaltyDiscount = loyaltyAskDiscount(loyalty);
  const maxRounds = meta.maxRounds + loyaltyExtraRounds(loyalty);
  const deliveryId = `deliv_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;

  const itemCount =
    personality === 'commercial_supplier'
      ? 5
      : personality === 'regular'
        ? 3
        : 3 + (Math.random() > 0.5 ? 1 : 0);

  const nonFerrousGrades: MetalGradeId[] = [
    'copper_pipe',
    'brass_valve',
    'aluminum_can',
    'aluminum_sheet',
    'insulated_copper_wire',
  ];
  const allGrades: MetalGradeId[] = [
    'aluminum_can',
    'aluminum_sheet',
    'copper_pipe',
    'brass_valve',
    'ferrous_steel',
    'insulated_copper_wire',
  ];
  // Established yards get new scrap at the gate (stainless from day 3, radiators from day 5).
  for (const g of MIDGAME_GATE_GRADES) if (dayNumber >= g.fromDay) allGrades.push(g.grade);

  const specs: CustomerDeliveryItemSpec[] = [];
  const worldItems: ScrapItemState[] = [];

  let claimedTotalResale = 0;
  let trueTotalResale = 0;
  let claimedWeightKg = 0;

  for (let i = 0; i < itemCount; i += 1) {
    // Ensure deliveries frequently carry strip-ready wire and bale-ready aluminum!
    const baseGrade: MetalGradeId =
      personality === 'commercial_supplier'
        ? i < 2
          ? 'insulated_copper_wire'
          : pickRandom(['copper_pipe', 'aluminum_sheet', 'insulated_copper_wire'])
        : i === 0 && Math.random() < 0.5
          ? 'insulated_copper_wire'
          : i === 1 && Math.random() < 0.45
            ? 'aluminum_sheet'
            : pickRandom(allGrades);

    let claimedGrade = baseGrade;
    let trueGrade = baseGrade;
    let contaminationRate = 0;
    let contaminationType: ContaminationType = 'none';
    let wireCondition: WireCondition | undefined;

    if (baseGrade === 'insulated_copper_wire') {
      wireCondition =
        personality === 'unreliable_seller'
          ? pickRandom(['damaged_contaminated', 'heavy_insulated'])
          : personality === 'commercial_supplier'
            ? pickRandom(['clean_wire', 'heavy_insulated'])
            : pickRandom(['clean_wire', 'mixed_wire', 'heavy_insulated']);
    }

    if (personality === 'unreliable_seller') {
      if (i === 0 || Math.random() < 0.55) {
        claimedGrade = pickRandom(nonFerrousGrades);
        if (Math.random() < 0.65) {
          trueGrade = claimedGrade;
          contaminationType = 'iron_core';
          contaminationRate = 0.2;
        } else {
          trueGrade = claimedGrade;
          contaminationType = pickRandom(['oil_grease', 'insulation_coat']);
          contaminationRate = Math.round(randBetween(0.22, 0.38) * 100) / 100;
        }
      }
    } else if (personality === 'bargain_hunter' && Math.random() < 0.3) {
      contaminationType = 'oil_grease';
      contaminationRate = 0.12;
    } else if (
      personality === 'regular' &&
      baseGrade !== 'insulated_copper_wire' &&
      Math.random() < 0.2
    ) {
      contaminationType = 'insulation_coat';
      contaminationRate = 0.1;
    }

    const def = MATERIAL_REGISTRY[trueGrade];
    const weightKg =
      Math.round(randBetween(def.minWeightKg, def.maxWeightKg) * 10) / 10;

    const weightExaggeration =
      personality === 'unreliable_seller' ? randBetween(1.08, 1.25) : 1.0;
    claimedWeightKg += Math.round(weightKg * weightExaggeration * 10) / 10;

    const claimedItemVal = computeEffectiveItemResaleValue(
      claimedGrade,
      weightKg * weightExaggeration,
      marketMultipliers
    );
    const trueItemVal = computeEffectiveItemResaleValue(
      trueGrade,
      weightKg,
      marketMultipliers,
      { contaminationRate, contaminationType, wireCondition }
    );

    claimedTotalResale += claimedItemVal;
    trueTotalResale += trueItemVal;

    const itemId = `${deliveryId}_item_${i + 1}`;
    specs.push({
      itemId,
      claimedGrade,
      trueGrade,
      weightKg,
      contaminationRate,
      contaminationType,
      wireCondition,
      magnetChecked: false,
      visualChecked: false,
      magnetResult: null,
      visualFinding: null,
    });

    const col = i % 2;
    const row = Math.floor(i / 2);
    const posX = Math.round((RECEIVING_PAD_CENTER[0] - 0.55 + col * 1.05) * 100) / 100;
    const posZ = Math.round((RECEIVING_PAD_CENTER[2] - 0.55 + row * 0.95) * 100) / 100;

    worldItems.push({
      id: itemId,
      grade: trueGrade,
      weightKg,
      position: [posX, 0.22, posZ],
      rotationY: (i * 0.85) % (Math.PI * 2),
      zone: 'receiving',
      sortedBonus: false,
      owner: 'customer_offer',
      deliveryLotId: deliveryId,
      contaminationRate,
      contaminationType,
      claimedGrade,
      wireCondition,
    });
  }

  const urgency = Math.round(randBetween(meta.urgencyRange[0], meta.urgencyRange[1]) * 100) / 100;
  const repDiscount = Math.min(0.06, Math.max(0, (reputation - 10) * 0.001));
  const askFactor =
    randBetween(meta.askFactorRange[0], meta.askFactorRange[1]) -
    repDiscount -
    loyaltyDiscount;
  const minFactor =
    randBetween(meta.minFactorRange[0], meta.minFactorRange[1]) -
    repDiscount * 0.5 -
    loyaltyDiscount * 0.5;

  const pricingBasis =
    personality === 'unreliable_seller' ? claimedTotalResale : trueTotalResale;

  const askingPrice = Math.max(4, Math.round(pricingBasis * askFactor * 100) / 100);
  const minAcceptablePrice = Math.max(
    2,
    Math.round(trueTotalResale * minFactor * 100) / 100
  );

  const gradeCounts: Partial<Record<MetalGradeId, number>> = {};
  for (const s of specs) {
    gradeCounts[s.claimedGrade] = (gradeCounts[s.claimedGrade] ?? 0) + 1;
  }
  const topGrade = (Object.entries(gradeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'copper_pipe') as MetalGradeId;

  const deliveryLabel =
    personality === 'commercial_supplier'
      ? `Commercial ${MATERIAL_REGISTRY[topGrade].shortLabel} Pallet`
      : `Mixed ${MATERIAL_REGISTRY[topGrade].shortLabel} Drop-Off`;

  const openingDialogue =
    personality === 'urgent_seller'
      ? `"Need cash fast today — take this whole load for $${askingPrice.toFixed(2)} and it's yours."`
      : personality === 'unreliable_seller'
        ? `"Top-shelf clean ${MATERIAL_REGISTRY[topGrade].shortLabel.toLowerCase()}, weighed it myself at ${claimedWeightKg.toFixed(1)} kg. Want $${askingPrice.toFixed(2)}."`
        : personality === 'bargain_hunter'
          ? `"I know metal prices are up. Give me $${askingPrice.toFixed(2)} for the lot."`
          : personality === 'commercial_supplier'
            ? `"Day ${dayNumber} electrical & shop cleanout — ${itemCount} pieces on your pad. Asking $${askingPrice.toFixed(2)}."`
            : `"Got ${itemCount} pieces on the receiving pad. Looking for $${askingPrice.toFixed(2)}."`;

  const customer: CustomerDeliveryState = {
    id: deliveryId,
    name,
    customerKey: customerKey(name),
    loyalty,
    visitCount,
    isReturning,
    personality,
    personalityLabel: meta.label,
    jacketColor: meta.jacketColor,
    deliveryLabel,
    urgency,
    patience: maxRounds,
    maxRounds: maxRounds,
    round: 0,
    status: 'arriving',
    position: [...CUSTOMER_SPAWN_POS],
    rotationY: Math.PI,
    claimedSummary: `${itemCount} pcs · Claimed ${claimedWeightKg.toFixed(1)} kg`,
    claimedWeightKg: Math.round(claimedWeightKg * 10) / 10,
    askingPrice,
    currentCounterPrice: null,
    lastPlayerOffer: null,
    minAcceptablePrice,
    estimatedTrueResale: Math.round(trueTotalResale * 100) / 100,
    dialogue: openingDialogue,
    items: specs,
  };

  return { customer, worldItems };
}

export interface OfferEvaluation {
  outcome: 'accepted' | 'counter' | 'rejected';
  finalPrice?: number;
  counterPrice?: number;
  dialogue: string;
  nextRound: number;
  nextPatience: number;
}

export function evaluateCustomerOffer(
  customer: CustomerDeliveryState,
  rawOffer: number
): OfferEvaluation {
  const offer = Math.round(rawOffer * 100) / 100;
  const activeAsk = customer.currentCounterPrice ?? customer.askingPrice;

  if (!Number.isFinite(offer) || offer <= 0) {
    return {
      outcome: 'rejected',
      dialogue: `"Trying to take it for free? Forget it, I'm hauling elsewhere."`,
      nextRound: customer.round + 1,
      nextPatience: 0,
    };
  }

  if (customer.lastPlayerOffer !== null && offer < customer.lastPlayerOffer) {
    return {
      outcome: 'rejected',
      dialogue: `"You're dropping your offer lower? Deal's off."`,
      nextRound: customer.round + 1,
      nextPatience: 0,
    };
  }

  if (offer < customer.minAcceptablePrice * 0.55) {
    return {
      outcome: 'rejected',
      dialogue: `"$${offer.toFixed(2)} is insulting. I'm taking my scrap down the road."`,
      nextRound: customer.round + 1,
      nextPatience: 0,
    };
  }

  const urgencyFloor = customer.minAcceptablePrice * (1 - customer.urgency * 0.08);
  if (offer >= Math.max(1, urgencyFloor)) {
    return {
      outcome: 'accepted',
      finalPrice: Math.min(offer, activeAsk),
      dialogue: `"Deal! $${Math.min(offer, activeAsk).toFixed(2)} works for me. Pleasure doing business."`,
      nextRound: customer.round + 1,
      nextPatience: customer.patience,
    };
  }

  const nextRound = customer.round + 1;
  const nextPatience = customer.patience - 1;

  if (nextPatience <= 0 || nextRound >= customer.maxRounds) {
    return {
      outcome: 'rejected',
      dialogue: `"We're too far apart on price. I'll try another yard."`,
      nextRound,
      nextPatience: 0,
    };
  }

  const concession = 0.42 + customer.urgency * 0.25;
  const rawCounter =
    activeAsk - (activeAsk - Math.max(offer, customer.minAcceptablePrice)) * concession;
  const counterPrice = Math.max(
    customer.minAcceptablePrice,
    Math.round(rawCounter * 100) / 100
  );

  return {
    outcome: 'counter',
    counterPrice,
    dialogue: `"$${offer.toFixed(2)} is too light. Meet me at $${counterPrice.toFixed(2)} and we shake on it."`,
    nextRound,
    nextPatience,
  };
}

export function getMagnetInspectionFeedback(spec: CustomerDeliveryItemSpec): {
  magnetic: boolean;
  label: string;
} {
  const magnetic = isItemMagnetic(spec.trueGrade, spec.contaminationType);
  if (magnetic && spec.claimedGrade !== 'ferrous_steel' && spec.contaminationType === 'iron_core') {
    return {
      magnetic: true,
      label: `MAGNET SNAP! Hidden ferrous steel detected inside ${MATERIAL_REGISTRY[spec.claimedGrade].shortLabel}!`,
    };
  }
  if (magnetic) {
    return {
      magnetic: true,
      label: `MAGNET SNAP — Ferrous metal (${MATERIAL_REGISTRY[spec.trueGrade].shortLabel})`,
    };
  }
  return {
    magnetic: false,
    label: `NO MAGNETIC PULL — Confirmed Non-Ferrous`,
  };
}
