import { WEAPONS } from '../data/weapons';
import { RunStats, WeaponId } from '../types';

export interface DamageCalcInput {
  weaponId: WeaponId;
  stats: RunStats;
  comboStep: number;
  isSkill?: boolean;
  isCounter?: boolean;
  rng?: () => number;
}

export interface DamageCalcResult {
  damage: number;
  isCrit: boolean;
}

export function calculateDamage(input: DamageCalcInput): DamageCalcResult {
  const weapon = WEAPONS[input.weaponId];
  let base = weapon.damage;

  if (input.comboStep >= weapon.comboSteps && weapon.comboSteps > 1) {
    // 末段连招默认 +35% 伤害，叠加雷击木纹等强化
    base *= 1.35 + input.stats.comboFinisherPct / 100;
  }

  if (input.isSkill) {
    base *= 1.45;
  }

  if (input.isCounter) {
    base *= 1.8 + input.stats.blockCounterPct / 100;
  }

  base *= 1 + input.stats.damageBonusPct / 100;

  const rng = input.rng ?? Math.random;
  const isCrit = rng() * 100 < input.stats.critChancePct;
  if (isCrit) {
    base *= 1.75;
  }

  return {
    damage: Math.max(1, Math.round(base)),
    isCrit,
  };
}

export function getAttackCooldownMs(weaponId: WeaponId, stats: RunStats): number {
  const base = WEAPONS[weaponId].attackCooldownMs;
  return Math.max(110, Math.round(base / (1 + stats.attackSpeedPct / 100)));
}

export function getSkillCooldownMs(weaponId: WeaponId, stats: RunStats): number {
  const base = WEAPONS[weaponId].skillCooldownMs;
  return Math.max(600, Math.round(base * (1 - stats.skillCooldownPct / 100)));
}

export function calculateEnemyScale(layer: number, isElite: boolean, isBoss: boolean): { hpMult: number; dmgMult: number } {
  const layerHp = 1 + layer * 0.14;
  // 前两层（layer 0、1）降低敌人伤害，提升新手容错
  const layerDmg = layer === 0 ? 0.65 : layer === 1 ? 0.82 : 1 + (layer - 1) * 0.09;
  if (isBoss) {
    return { hpMult: 1, dmgMult: 1 };
  }
  if (isElite) {
    return { hpMult: layerHp * 1.65, dmgMult: layerDmg * 1.25 };
  }
  return { hpMult: layerHp, dmgMult: layerDmg };
}
