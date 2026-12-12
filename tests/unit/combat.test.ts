import { describe, expect, it } from 'vitest';
import { createEmptyStats } from '../../src/systems/build';
import { calculateDamage, calculateEnemyScale, getAttackCooldownMs } from '../../src/systems/combat';

describe('combat system', () => {
  it('calculates base, combo finisher, and crit damage', () => {
    const stats = createEmptyStats();
    const normal = calculateDamage({
      weaponId: 'peach_sword',
      stats,
      comboStep: 1,
      rng: () => 0.99,
    });
    expect(normal.damage).toBe(18);
    expect(normal.isCrit).toBe(false);

    const finisherCrit = calculateDamage({
      weaponId: 'peach_sword',
      stats,
      comboStep: 3,
      rng: () => 0.0,
    });
    // 18 * 1.35 * 1.75 = 42.525 -> 43
    expect(finisherCrit.damage).toBe(43);
    expect(finisherCrit.isCrit).toBe(true);
  });

  it('applies umbrella counter bonus', () => {
    const stats = createEmptyStats();
    stats.blockCounterPct = 50;
    const counter = calculateDamage({
      weaponId: 'umbrella',
      stats,
      comboStep: 1,
      isCounter: true,
      rng: () => 0.99,
    });
    // 16 * (1.8 + 0.5) = 36.8 -> 37
    expect(counter.damage).toBe(37);
  });

  it('scales attack cooldown and enemy stats', () => {
    const stats = createEmptyStats();
    stats.attackSpeedPct = 100;
    expect(getAttackCooldownMs('peach_sword', stats)).toBe(130);

    const layer0Scale = calculateEnemyScale(0, false, false);
    expect(layer0Scale.dmgMult).toBeLessThan(0.75);
    const layer1Scale = calculateEnemyScale(1, false, false);
    expect(layer1Scale.dmgMult).toBeLessThan(0.9);

    const eliteScale = calculateEnemyScale(2, true, false);
    expect(eliteScale.hpMult).toBeGreaterThan(2);
  });
});
