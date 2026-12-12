import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../src/data/upgrades';
import { createEmptyStats, isSurvivalUpgrade, recalculateStats, rollUpgradeChoices } from '../../src/systems/build';

describe('build system', () => {
  it('rolls 3 unique eligible upgrades matching weapon or all', () => {
    const unlocked = UPGRADES.filter((u) => u.unlockedByDefault).map((u) => u.id);
    const picks = rollUpgradeChoices('talisman', {}, unlocked, 3, () => 0.3);
    expect(picks).toHaveLength(3);
    const ids = new Set(picks.map((p) => p.id));
    expect(ids.size).toBe(3);
    for (const p of picks) {
      expect(p.weaponTag === 'all' || p.weaponTag === 'talisman').toBe(true);
    }
  });

  it('respects maxStacks when rolling upgrades', () => {
    const unlocked = UPGRADES.map((u) => u.id);
    const maxed: Record<string, number> = {};
    for (const u of UPGRADES) {
      maxed[u.id] = u.maxStacks;
    }
    const picks = rollUpgradeChoices('peach_sword', maxed, unlocked, 3);
    expect(picks).toHaveLength(0);
  });

  it('recalculates stats accurately with meta boosts and stacks', () => {
    const base = createEmptyStats({ metaHpLevel: 2, metaDmgLevel: 3 });
    expect(base.maxHpBonus).toBe(20);
    expect(base.damageBonusPct).toBe(18);

    const updated = recalculateStats(
      { cinnabar_ink: 2, swift_step: 1, night_lantern_oil: 1 },
      { metaHpLevel: 2, metaDmgLevel: 3 }
    );
    expect(updated.damageBonusPct).toBe(18 + 40);
    expect(updated.attackSpeedPct).toBe(15);
    expect(updated.moveSpeedPct).toBe(10);
    expect(updated.maxHpBonus).toBe(20 + 25);
  });

  it('guarantees a survival/healing upgrade when hpRatio <= 0.55', () => {
    const unlocked = UPGRADES.filter((u) => u.unlockedByDefault).map((u) => u.id);
    const picks = rollUpgradeChoices('peach_sword', {}, unlocked, 3, () => 0.99, 0.3);
    expect(picks).toHaveLength(3);
    expect(picks.some(isSurvivalUpgrade)).toBe(true);
  });
});
