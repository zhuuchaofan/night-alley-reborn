import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultSave,
  loadMetaSave,
  purchaseMetaBoost,
  purchaseWeaponUnlock,
  recordRunResult,
  saveMetaSave,
} from '../../src/systems/save';

describe('save system', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists and loads meta save via localStorage', () => {
    const def = createDefaultSave();
    expect(def.unlockedWeapons).toEqual(['peach_sword', 'talisman', 'umbrella']);
    saveMetaSave({ ...def, incense: 88 });
    const loaded = loadMetaSave();
    expect(loaded.incense).toBe(88);
  });

  it('records run result, grants incense, and unlocks new upgrade', () => {
    const def = createDefaultSave();
    const res = recordRunResult(def, { kills: 10, layerReached: 3, victory: false });
    expect(res.incenseEarned).toBe(10 * 2 + 4 * 8);
    expect(res.updated.totalRuns).toBe(1);
    expect(res.updated.bestLayer).toBe(4);
    expect(res.newlyUnlocked.length).toBeGreaterThanOrEqual(1);
  });

  it('allows purchasing weapon unlock and meta boost when incense suffices', () => {
    const save = { ...createDefaultSave(), incense: 100 };
    const wRes = purchaseWeaponUnlock(save, 'soul_bell');
    expect(wRes.ok).toBe(true);
    expect(wRes.save.unlockedWeapons).toContain('soul_bell');
    expect(wRes.save.incense).toBe(40);

    const bRes = purchaseMetaBoost(wRes.save, 'hp');
    expect(bRes.ok).toBe(true);
    expect(bRes.save.metaHpLevel).toBe(1);
    expect(bRes.save.incense).toBe(20);
  });
});
