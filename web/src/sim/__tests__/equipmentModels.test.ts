import { describe, expect, it } from 'vitest';
import machineModelsSrc from '../../scene/MachineModels.tsx?raw';
import yardWorldSrc from '../../scene/YardWorld.tsx?raw';

const shippedGlbs = import.meta.glob('../../../public/models/blender-equipment/*.glb');
import {
  EQUIPMENT_STATIONS,
  equipmentFileCount,
  equipmentFileFor,
  equipmentFitScale,
  equipmentVisible,
} from '../equipmentModels';

describe('Blender equipment wiring', () => {
  it('every station file exists in public models (shipped payload)', () => {
    for (const station of EQUIPMENT_STATIONS) {
      for (const file of new Set(station.files)) {
        const key = `../../../public/models/blender-equipment/${file}.glb`;
        expect(key in shippedGlbs, `${station.id}:${file}`).toBe(true);
      }
    }
    expect(equipmentFileCount()).toBe(18);
  });

  it('tier variants swap rusty -> painted -> industrial', () => {
    const baler = EQUIPMENT_STATIONS.find((s) => s.id === 'baler')!;
    expect(equipmentFileFor(baler, 0)).toBe('baler_t1_rusty');
    expect(equipmentFileFor(baler, 1)).toBe('baler_t1_rusty');
    expect(equipmentFileFor(baler, 2)).toBe('baler');
    expect(equipmentFileFor(baler, 3)).toBe('baler_t3_industrial');
    expect(equipmentFileFor(baler, 99)).toBe('baler_t3_industrial');
    expect(equipmentFileFor(baler, Number.NaN)).toBe('baler_t1_rusty');
    const shear = EQUIPMENT_STATIONS.find((s) => s.id === 'shear')!;
    expect(equipmentFileFor(shear, 3)).toBe('shredder');
  });

  it('fit scale fits footprint, clamps, and rejects degenerate bounds', () => {
    expect(equipmentFitScale(4, 8, [2, 4])).toBeCloseTo(0.5);
    expect(equipmentFitScale(100, 100, [2, 2])).toBe(0.05);
    expect(equipmentFitScale(0.1, 0.1, [4, 4])).toBe(2.5);
    expect(equipmentFitScale(0, 4, [2, 2])).toBeNull();
    expect(equipmentFitScale(Number.NaN, 4, [2, 2])).toBeNull();
    expect(equipmentFitScale(4, 4, [0, 2])).toBeNull();
  });

  it('dressing is earned and skipped on low gfx; core always loads', () => {
    const shear = EQUIPMENT_STATIONS.find((s) => s.id === 'shear')!;
    expect(equipmentVisible(shear, 1, 'high')).toBe(false);
    expect(equipmentVisible(shear, 2, 'high')).toBe(true);
    expect(equipmentVisible(shear, 3, 'low')).toBe(false);
    const baler = EQUIPMENT_STATIONS.find((s) => s.id === 'baler')!;
    expect(equipmentVisible(baler, 0, 'low')).toBe(true);
  });

  it('flag on, procedural fallback contract in source', () => {
    const src = machineModelsSrc;
    expect(src).toContain('export const GLB_MACHINES_ENABLED = true;');
    // No machines URL mock override ships; procedural is the
    // automatic load-failure fallback only.
    expect(src).not.toContain("get('machines')");
    expect(src).toContain('.catch(() => undefined)');
    expect(src).toContain('setStationLoaded(station.id, true)');
    const yard = yardWorldSrc;
    // Procedural stations hide per-station on load, never blindly.
    expect(yard).not.toContain('visible={!glbMachines}');
    expect(yard).toContain("useEquipmentLoaded('baler')");
    expect(yard).toContain("useEquipmentLoaded('forklift')");
  });
});
