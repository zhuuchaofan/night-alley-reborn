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
    expect(normal.damage).toBe(21);
    expect(normal.isCrit).toBe(false);

    const finisherCrit = calculateDamage({
      weaponId: 'peach_sword',
      stats,
      comboStep: 3,
      rng: () => 0.0,
    });
    // 21 * 1.45 * 1.75 = 53.2875 -> 53
    expect(finisherCrit.damage).toBe(53);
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
    // 18 * (1.8 + 0.5) = 41.4 -> 41
    expect(counter.damage).toBe(41);
  });

  it('scales attack cooldown and enemy stats', () => {
    const stats = createEmptyStats();
    stats.attackSpeedPct = 100;
    expect(getAttackCooldownMs('peach_sword', stats)).toBe(125);

    const layer0Scale = calculateEnemyScale(0, false, false);
    expect(layer0Scale.dmgMult).toBeLessThan(0.75);
    const layer1Scale = calculateEnemyScale(1, false, false);
    expect(layer1Scale.dmgMult).toBeLessThan(0.9);

    const eliteScale = calculateEnemyScale(2, true, false);
    expect(eliteScale.hpMult).toBeGreaterThan(2);
  });
});
