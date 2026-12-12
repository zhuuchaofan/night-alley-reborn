import { UPGRADES } from '../data/upgrades';
import { WEAPONS } from '../data/weapons';
import { MetaSaveData, WeaponId } from '../types';

const STORAGE_KEY = 'night_alley_reborn_save_v1';

export function createDefaultSave(): MetaSaveData {
  return {
    incense: 0,
    totalRuns: 0,
    totalKills: 0,
    bestLayer: 0,
    victories: 0,
    unlockedWeapons: ['peach_sword', 'talisman', 'umbrella'],
    unlockedUpgrades: UPGRADES.filter((u) => u.unlockedByDefault).map((u) => u.id),
    metaHpLevel: 0,
    metaDmgLevel: 0,
    muted: false,
  };
}

export function loadMetaSave(): MetaSaveData {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MetaSaveData>;
    return {
      ...fallback,
      ...parsed,
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? parsed.unlockedWeapons
        : fallback.unlockedWeapons,
      unlockedUpgrades: Array.isArray(parsed.unlockedUpgrades) && parsed.unlockedUpgrades.length > 0
        ? parsed.unlockedUpgrades
        : fallback.unlockedUpgrades,
    };
  } catch {
    return fallback;
  }
}

export function saveMetaSave(data: MetaSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function recordRunResult(
  save: MetaSaveData,
  params: { kills: number; layerReached: number; victory: boolean }
): { updated: MetaSaveData; incenseEarned: number; newlyUnlocked: string[] } {
  const incenseEarned =
    params.kills * 2 + (params.layerReached + 1) * 8 + (params.victory ? 45 : 0);

  const updated: MetaSaveData = {
    ...save,
    incense: save.incense + incenseEarned,
    totalRuns: save.totalRuns + 1,
    totalKills: save.totalKills + params.kills,
    bestLayer: Math.max(save.bestLayer, params.layerReached + 1),
    victories: save.victories + (params.victory ? 1 : 0),
    unlockedWeapons: [...save.unlockedWeapons],
    unlockedUpgrades: [...save.unlockedUpgrades],
  };

  const newlyUnlocked: string[] = [];

  // 自动里程碑解锁新强化进构筑池
  const lockedUpgrades = UPGRADES.filter((u) => !updated.unlockedUpgrades.includes(u.id));
  if (lockedUpgrades.length > 0 && (params.layerReached >= 2 || params.kills >= 6)) {
    const nextUp = lockedUpgrades[0];
    updated.unlockedUpgrades.push(nextUp.id);
    newlyUnlocked.push(`构筑强化：${nextUp.name}`);
  }

  saveMetaSave(updated);
  return { updated, incenseEarned, newlyUnlocked };
}

export function purchaseWeaponUnlock(save: MetaSaveData, weaponId: WeaponId): { ok: boolean; save: MetaSaveData } {
  const cfg = WEAPONS[weaponId];
  if (!cfg || save.unlockedWeapons.includes(weaponId)) {
    return { ok: false, save };
  }
  if (save.incense < cfg.unlockCost) {
    return { ok: false, save };
  }
  const updated: MetaSaveData = {
    ...save,
    incense: save.incense - cfg.unlockCost,
    unlockedWeapons: [...save.unlockedWeapons, weaponId],
  };
  saveMetaSave(updated);
  return { ok: true, save: updated };
}

export function purchaseMetaBoost(
  save: MetaSaveData,
  kind: 'hp' | 'dmg'
): { ok: boolean; save: MetaSaveData } {
  const currentLvl = kind === 'hp' ? save.metaHpLevel : save.metaDmgLevel;
  if (currentLvl >= 5) return { ok: false, save };
  const cost = 20 + currentLvl * 15;
  if (save.incense < cost) return { ok: false, save };

  const updated: MetaSaveData = {
    ...save,
    incense: save.incense - cost,
    metaHpLevel: kind === 'hp' ? currentLvl + 1 : save.metaHpLevel,
    metaDmgLevel: kind === 'dmg' ? currentLvl + 1 : save.metaDmgLevel,
  };
  saveMetaSave(updated);
  return { ok: true, save: updated };
}
