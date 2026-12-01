import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYER_APPEARANCE,
  EYEWEAR_STYLES,
  FACIAL_HAIR_STYLES,
  HAIR_STYLES,
  HEADWEAR_STYLES,
  STYLE_OPTIONS,
  appearanceForNpc,
  effectiveOutfit,
  facialHairColorOf,
  locomotionTimeScale,
  normalizeAppearance,
  randomCustomerAppearance,
  randomYardWorkerAppearance,
  sanitizeName,
  seededRandom,
  selectCustomerClip,
  selectPlayerClip,
  wearsPpe,
  withBody,
  type BodyType,
  type CharacterAppearance,
} from '../characterAppearance';
import { SLOT, appearanceTris, buildPaletteBytes, kitMeta, partNamesFor } from '../../scene/humans/palette';
import { createSavePayload, validateSavePayload, type SaveDataV9 } from '../saveSystem';
import { useGameStore } from '../store';

const BODIES: BodyType[] = ['male', 'female'];

function rgbAt(bytes: Uint8Array, slot: number): string {
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(bytes[slot * 4])}${h(bytes[slot * 4 + 1])}${h(bytes[slot * 4 + 2])}`;
}

describe('animation clip pickers', () => {
  it('customers walk in and out, idle while waiting, talk while negotiating', () => {
    expect(selectCustomerClip('arriving', false)).toBe('Walk');
    expect(selectCustomerClip('leaving_sold', false)).toBe('Walk');
    expect(selectCustomerClip('leaving_rejected', true)).toBe('Walk');
    expect(selectCustomerClip('waiting', false)).toBe('Idle');
    expect(selectCustomerClip('waiting', true)).toBe('Talk');
  });

  it('player sits on the forklift, carries scrap, walks and runs', () => {
    expect(selectPlayerClip({ mounted: true, speed: 3, sprinting: true, carrying: true })).toBe('Sit');
    expect(selectPlayerClip({ mounted: false, speed: 0, sprinting: false, carrying: false })).toBe('Idle');
    expect(selectPlayerClip({ mounted: false, speed: 0.1, sprinting: false, carrying: true })).toBe('CarryIdle');
    expect(selectPlayerClip({ mounted: false, speed: 3.5, sprinting: false, carrying: true })).toBe('CarryWalk');
    expect(selectPlayerClip({ mounted: false, speed: 4.1, sprinting: false, carrying: false })).toBe('Walk');
    expect(selectPlayerClip({ mounted: false, speed: 5.8, sprinting: true, carrying: false })).toBe('Run');
  });

  it('keeps feet roughly matched to ground speed', () => {
    expect(locomotionTimeScale('Walk', 2.6)).toBeCloseTo(1);
    expect(locomotionTimeScale('Walk', 100)).toBe(1.6);
    expect(locomotionTimeScale('Idle', 3)).toBe(1);
  });
});

describe('normalizeAppearance (save migration)', () => {
  it('gives the default look for missing / garbage input', () => {
    expect(normalizeAppearance(undefined)).toEqual(DEFAULT_PLAYER_APPEARANCE);
    expect(normalizeAppearance(null)).toEqual(DEFAULT_PLAYER_APPEARANCE);
    expect(normalizeAppearance('nope')).toEqual(DEFAULT_PLAYER_APPEARANCE);
    const bad = normalizeAppearance({ body: 'robot', hair: 42, skinTone: 'red', grime: 99, headwear: 'crown' });
    expect(bad.body).toBe('male');
    expect(bad.hair).toBe(DEFAULT_PLAYER_APPEARANCE.hair);
    expect(bad.skinTone).toBe(DEFAULT_PLAYER_APPEARANCE.skinTone);
    expect(bad.grime).toBe(3);
    expect(bad.headwear).toBe(DEFAULT_PLAYER_APPEARANCE.headwear);
  });

  it('fills every new field when an older look lacks them', () => {
    const partial = normalizeAppearance({ body: 'female', hair: 'bob', skinTone: '#8d5524' });
    expect(partial.body).toBe('female');
    expect(partial.hair).toBe('bob');
    expect(partial.skinTone).toBe('#8d5524');
    for (const key of Object.keys(DEFAULT_PLAYER_APPEARANCE) as (keyof CharacterAppearance)[]) {
      expect(partial[key], key).not.toBeUndefined();
    }
    expect(partial.facialHairColor).toBe(partial.hairColor);
    expect(partial.nameText).toBe('');
  });

  it('migrates the v1 look (per-body head ids, hardHat flag, vest baked into the worker top)', () => {
    const v1Male = normalizeAppearance({
      body: 'male',
      hair: 'Worker',
      top: 'Worker',
      legs: 'Worker',
      feet: 'Worker',
      skinTone: '#c68642',
      hardHat: true,
      hardHatColor: '#3b82f6',
      gloves: false,
    });
    expect(v1Male.hair).toBe('buzz');
    expect(v1Male.facialHair).toBe('mustache');
    expect(v1Male.headwear).toBe('hard_hat');
    expect(v1Male.headwearColor).toBe('#3b82f6');
    expect(v1Male.vest).toBe(true);
    expect(v1Male.gloves).toBe(false);
    expect(v1Male.grime).toBe(0);

    const v1Female = normalizeAppearance({ body: 'female', hair: 'Worker', top: 'Casual', hardHat: false });
    expect(v1Female.hair).toBe('ponytail');
    expect(v1Female.facialHair).toBe('none');
    expect(v1Female.headwear).toBe('none');
    expect(v1Female.vest).toBe(false);

    expect(normalizeAppearance({ body: 'male', hair: 'Farmer', hardHat: false }).headwear).toBe('cowboy_hat');
    expect(normalizeAppearance({ body: 'male', hair: 'Casual_2', hardHat: false }).hair).toBe('curly');
  });

  it('maps a clothing id from the other body by catalogue index', () => {
    const a = normalizeAppearance({ body: 'female', top: 'Casual_Hoodie', legs: 'Farmer' });
    expect(a.top).toBe(STYLE_OPTIONS.female.top[2].id);
    expect(a.legs).toBe(STYLE_OPTIONS.female.legs[4].id);
  });

  it('sanitizes the name patch text', () => {
    expect(sanitizeName('  big   al <3 ')).toBe('BIG AL 3');
    expect(sanitizeName('averyveryverylongname')).toHaveLength(10);
    expect(sanitizeName(7)).toBe('');
  });
});

describe('every option is valid on both bodies', () => {
  for (const body of BODIES) {
    const parts = kitMeta(body).parts;
    const base = normalizeAppearance({ body, headwear: 'none' });

    it(`${body}: every hairstyle, facial hair, headwear and eyewear has its part`, () => {
      for (const h of HAIR_STYLES) {
        for (const f of FACIAL_HAIR_STYLES) {
          const a = normalizeAppearance({ ...base, hair: h.id, facialHair: f.id });
          expect(a.hair).toBe(h.id);
          expect(a.facialHair).toBe(f.id);
          for (const p of partNamesFor(a)) expect(parts[p], `${body} ${p}`).toBeDefined();
        }
      }
      for (const hw of HEADWEAR_STYLES) {
        for (const ew of EYEWEAR_STYLES) {
          const a = normalizeAppearance({ ...base, headwear: hw.id, eyewear: ew.id, earmuffs: true, toolBelt: true, vest: true, top: STYLE_OPTIONS[body].top[1].id });
          const names = partNamesFor(a);
          for (const p of names) expect(parts[p], `${body} ${p}`).toBeDefined();
          if (hw.id !== 'none') expect(names.some((n) => n.startsWith('Hat_'))).toBe(true);
          expect(names).toContain('Ear_Muffs');
          expect(names).toContain('Belt_Tool');
          expect(names).toContain('Vest_HiVis');
        }
      }
    });

    it(`${body}: every clothing option, coveralls and gloves`, () => {
      for (const t of STYLE_OPTIONS[body].top)
        for (const l of STYLE_OPTIONS[body].legs)
          for (const f of STYLE_OPTIONS[body].feet) {
            const a = normalizeAppearance({ ...base, top: t.id, legs: l.id, feet: f.id });
            expect([a.top, a.legs, a.feet]).toEqual([t.id, l.id, f.id]);
            for (const p of partNamesFor(a)) expect(parts[p], `${body} ${p}`).toBeDefined();
          }
      const c = normalizeAppearance({ ...base, coveralls: true, coverallColor: '#e05a1a', top: STYLE_OPTIONS[body].top[3].id });
      const out = effectiveOutfit(c);
      expect(out.shirtColor).toBe('#e05a1a');
      expect(out.pantsColor).toBe('#e05a1a');
      expect(partNamesFor(c)).toContain(`Body_${STYLE_OPTIONS[body].top[0].id}`);
      expect(partNamesFor(c)).not.toContain('Vest_HiVis');
    });

    it(`${body}: hats press hair down to the scalp layer, never through it`, () => {
      const long = normalizeAppearance({ ...base, hair: 'ponytail' });
      expect(partNamesFor(long)).toContain('Hair_ponytail');
      expect(partNamesFor({ ...long, headwear: 'beanie' })).not.toContain('Hair_ponytail');
      expect(partNamesFor({ ...long, hair: 'bald' })).not.toContain('Hair_bald');
    });

    it(`${body}: low tier is cheaper than full detail`, () => {
      const a = normalizeAppearance({ ...base, hair: 'bob', facialHair: 'full_beard', headwear: 'none' });
      expect(appearanceTris(a, true)).toBeLessThan(appearanceTris(a, false));
      expect(appearanceTris(a, false)).toBeLessThan(12000);
    });
  }
});

describe('palette', () => {
  it('colours skin, hair, facial hair and vest slots from the look', () => {
    const a = normalizeAppearance({ skinTone: '#8d5524', hairColor: '#2f5fd0', hair: 'bald', facialHair: 'goatee' });
    const p = buildPaletteBytes(a);
    expect(p).toHaveLength(64 * 4);
    expect(rgbAt(p, SLOT.SKIN)).toBe('#8d5524');
    expect(rgbAt(p, SLOT.HAIR)).toBe('#2f5fd0');
    expect(rgbAt(p, SLOT.SCALP)).not.toBe('#2f5fd0'); // bald: scalp is skin
    expect(rgbAt(p, SLOT.FACIAL)).toBe(facialHairColorOf(a));
    const own = buildPaletteBytes({ ...a, facialHairMatchesHair: false, facialHairColor: '#d6d6d6' });
    expect(rgbAt(own, SLOT.FACIAL)).toBe('#d6d6d6');
    const noVest = buildPaletteBytes({ ...a, vest: false, shirtColor: '#2f5d3a' });
    expect(rgbAt(noVest, SLOT.VEST)).toBe('#2f5d3a');
    // grime weight in alpha: cloth takes the most, brows none
    expect(p[SLOT.SHIRT * 4 + 3]).toBeGreaterThan(p[SLOT.SKIN * 4 + 3]);
    expect(p[SLOT.BROWS * 4 + 3]).toBe(0);
  });
});

describe('randomized looks', () => {
  it('is deterministic per seed / NPC id', () => {
    expect(randomCustomerAppearance(seededRandom('cust-7'))).toEqual(randomCustomerAppearance(seededRandom('cust-7')));
    expect(appearanceForNpc('abc', '#7c3aed')).toEqual(appearanceForNpc('abc', '#7c3aed'));
    expect(randomYardWorkerAppearance(seededRandom(3))).toEqual(randomYardWorkerAppearance(seededRandom(3)));
    expect(appearanceForNpc('abc', '#7c3aed').shirtColor).toBe('#7c3aed');
  });

  it('uses both bodies and stays valid; most customers wear no PPE, workers always do', () => {
    const rng = seededRandom('crowd');
    const bodies = new Set<BodyType>();
    let ppe = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const c = randomCustomerAppearance(rng);
      bodies.add(c.body);
      expect(normalizeAppearance(c)).toEqual(c);
      for (const p of partNamesFor(c)) expect(kitMeta(c.body).parts[p], p).toBeDefined();
      expect(c.headwear).not.toBe('hard_hat');
      if (wearsPpe(c)) ppe++;
      if (c.body === 'female') expect(c.facialHair).toBe('none');
    }
    expect(bodies).toEqual(new Set(['male', 'female']));
    expect(ppe / N).toBeLessThan(0.15);

    const wrng = seededRandom('crew');
    const workerBodies = new Set<BodyType>();
    for (let i = 0; i < 100; i++) {
      const w = randomYardWorkerAppearance(wrng);
      workerBodies.add(w.body);
      expect(w.vest && w.gloves && w.headwear === 'hard_hat').toBe(true);
      expect(w.feet).toBe('Worker');
      for (const p of partNamesFor(w)) expect(kitMeta(w.body).parts[p], p).toBeDefined();
    }
    expect(workerBodies.size).toBe(2);
  });
});

describe('body switching', () => {
  it('keeps hair, facial hair, gear and colours and maps clothes by index', () => {
    const m = normalizeAppearance({
      body: 'male',
      hair: 'ponytail',
      facialHair: 'full_beard',
      headwear: 'welding_cap',
      eyewear: 'welding_goggles',
      earmuffs: true,
      toolBelt: true,
      top: 'Casual_Hoodie',
      legs: 'Punk',
      feet: 'Farmer',
      shirtColor: '#0f766e',
      grime: 3,
      namePatch: true,
      nameText: 'SAL',
    });
    const f = withBody(m, 'female');
    expect(f.body).toBe('female');
    expect([f.hair, f.facialHair, f.headwear, f.eyewear]).toEqual(['ponytail', 'full_beard', 'welding_cap', 'welding_goggles']);
    expect([f.earmuffs, f.toolBelt, f.grime, f.nameText, f.shirtColor]).toEqual([true, true, 3, 'SAL', '#0f766e']);
    expect(f.top).toBe(STYLE_OPTIONS.female.top[2].id);
    expect(f.legs).toBe(STYLE_OPTIONS.female.legs[3].id);
    expect(f.feet).toBe(STYLE_OPTIONS.female.feet[4].id);
    expect(withBody(f, 'male')).toEqual(m);
    expect(normalizeAppearance(f)).toEqual(f);
  });
});

describe('playerAppearance in saves', () => {
  function saveData(extra: Partial<SaveDataV9> = {}): SaveDataV9 {
    const s = useGameStore.getState();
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
      settings: s.settings,
      ...extra,
    };
  }

  it('loads saves without it as the default worker, and round-trips a custom look', () => {
    const old = validateSavePayload(JSON.parse(JSON.stringify(createSavePayload(saveData()))));
    expect(old).not.toBeNull();
    expect(old!.data.playerAppearance).toBeUndefined();
    expect(normalizeAppearance(old!.data.playerAppearance)).toEqual(DEFAULT_PLAYER_APPEARANCE);

    const look = normalizeAppearance({ body: 'female', hair: 'mohawk', hairColor: '#e05aa6', headwear: 'none', grime: 2 });
    const saved = validateSavePayload(JSON.parse(JSON.stringify(createSavePayload(saveData({ playerAppearance: look })))));
    expect(normalizeAppearance(saved!.data.playerAppearance)).toEqual(look);
  });

  it('store setter normalizes, and the customizer pauses like a modal', () => {
    useGameStore.getState().setPlayerAppearance({ ...DEFAULT_PLAYER_APPEARANCE, nameText: 'ok ok!!', grime: 9 as never });
    const a = useGameStore.getState().playerAppearance;
    expect(a.nameText).toBe('OK OK');
    expect(a.grime).toBe(3);
    useGameStore.setState({ pauseMenuOpen: true, shiftTimeRemainingSec: 100 });
    useGameStore.getState().setCustomizerOpen(true);
    expect(useGameStore.getState().customizerOpen).toBe(true);
    expect(useGameStore.getState().pauseMenuOpen).toBe(false);
    useGameStore.getState().tickShiftClock(5);
    expect(useGameStore.getState().shiftTimeRemainingSec).toBe(100);
    useGameStore.getState().setCustomizerOpen(false);
  });
});
