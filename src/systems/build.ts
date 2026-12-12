import { UPGRADES } from '../data/upgrades';
import { MetaSaveData, RunStats, UpgradeConfig, WeaponId } from '../types';

export function createEmptyStats(meta?: Pick<MetaSaveData, 'metaHpLevel' | 'metaDmgLevel'>): RunStats {
  return {
    damageBonusPct: (meta?.metaDmgLevel ?? 0) * 6,
    attackSpeedPct: 0,
    critChancePct: 5,
    maxHpBonus: (meta?.metaHpLevel ?? 0) * 10,
    moveSpeedPct: 0,
    extraProjectiles: 0,
    pierceCount: 0,
    lifestealFlat: 0,
    thornsReflectPct: 0,
    skillCooldownPct: 0,
    comboFinisherPct: 0,
    blockCounterPct: 0,
  };
}

export function recalculateStats(
  upgrades: Record<string, number>,
  meta?: Pick<MetaSaveData, 'metaHpLevel' | 'metaDmgLevel'>
): RunStats {
  const stats = createEmptyStats(meta);
  for (const [id, count] of Object.entries(upgrades)) {
    if (count <= 0) continue;
    const cfg = UPGRADES.find((u) => u.id === id);
    if (!cfg) continue;
    const e = cfg.effects;
    stats.damageBonusPct += (e.damagePct ?? 0) * count;
    stats.attackSpeedPct += (e.attackSpeedPct ?? 0) * count;
    stats.critChancePct += (e.critChancePct ?? 0) * count;
    stats.maxHpBonus += (e.maxHpFlat ?? 0) * count;
    stats.moveSpeedPct += (e.moveSpeedPct ?? 0) * count;
    stats.extraProjectiles += (e.extraProjectiles ?? 0) * count;
    stats.pierceCount += (e.pierceCount ?? 0) * count;
    stats.lifestealFlat += (e.lifestealFlat ?? 0) * count;
    stats.thornsReflectPct += (e.thornsReflectPct ?? 0) * count;
    stats.skillCooldownPct = Math.min(60, stats.skillCooldownPct + (e.skillCooldownPct ?? 0) * count);
    stats.comboFinisherPct += (e.comboFinisherPct ?? 0) * count;
    stats.blockCounterPct += (e.blockCounterPct ?? 0) * count;
  }
  return stats;
}

export function isSurvivalUpgrade(u: UpgradeConfig): boolean {
  return Boolean(u.effects.healFlat || u.effects.maxHpFlat || u.effects.lifestealFlat);
}

export function rollUpgradeChoices(
  weaponId: WeaponId,
  currentUpgrades: Record<string, number>,
  unlockedIds: string[],
  count = 3,
  rng: () => number = Math.random,
  hpRatio?: number
): UpgradeConfig[] {
  const eligible = UPGRADES.filter((u) => {
    const isUnlocked = u.unlockedByDefault || unlockedIds.includes(u.id);
    if (!isUnlocked) return false;
    if (u.weaponTag !== 'all' && u.weaponTag !== weaponId) return false;
    const stacks = currentUpgrades[u.id] ?? 0;
    return stacks < u.maxStacks;
  });

  if (eligible.length <= count) {
    return [...eligible];
  }

  // 按武器流派加权：本武器专属权重 2.4，通用权重 1.0，稀有度微调
  const pool = [...eligible];
  const picked: UpgradeConfig[] = [];

  // 残血时（<= 55%）保底先抽 1 张回血/生存强化
  if (hpRatio !== undefined && hpRatio <= 0.55) {
    const survivalPool = pool.filter(isSurvivalUpgrade);
    if (survivalPool.length > 0) {
      const sIdx = Math.floor(rng() * survivalPool.length) % survivalPool.length;
      const chosen = survivalPool[sIdx];
      picked.push(chosen);
      const rmIdx = pool.indexOf(chosen);
      if (rmIdx >= 0) pool.splice(rmIdx, 1);
    }
  }

  while (picked.length < count && pool.length > 0) {
    const weights = pool.map((u) => {
      const weaponWeight = u.weaponTag === weaponId ? 2.4 : 1.0;
      const rarityWeight = u.rarity === 'common' ? 1.2 : u.rarity === 'rare' ? 1.0 : 0.7;
      return weaponWeight * rarityWeight;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let idx = 0;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }

  return picked;
}
