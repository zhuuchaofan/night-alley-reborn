export type WeaponId = 'peach_sword' | 'talisman' | 'umbrella' | 'soul_bell';

export type NodeType = 'combat' | 'elite' | 'event' | 'shop' | 'rest' | 'boss';

export type RoomThemeId = 'alley' | 'market' | 'shrine' | 'rooftop' | 'back_alley' | 'boss_altar';

export type EnemyId = 'wandering_spirit' | 'paper_lantern' | 'tongue_ghoul' | 'bronze_zombie' | 'boss_nightmare';

export type EliteAffixId = 'frenzy' | 'thorns' | 'wisp_aura' | 'iron_skin';

export type UpgradeRarity = 'common' | 'rare' | 'legendary';

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  subtitle: string;
  description: string;
  damage: number;
  attackCooldownMs: number;
  range: number;
  knockbackX: number;
  knockbackY: number;
  comboSteps: number;
  isRanged: boolean;
  canBlock: boolean;
  skillName: string;
  skillCooldownMs: number;
  unlockedByDefault: boolean;
  unlockCost: number;
}

export interface UpgradeConfig {
  id: string;
  name: string;
  description: string;
  rarity: UpgradeRarity;
  weaponTag: WeaponId | 'all';
  maxStacks: number;
  unlockedByDefault: boolean;
  effects: {
    damagePct?: number;
    attackSpeedPct?: number;
    critChancePct?: number;
    maxHpFlat?: number;
    healFlat?: number;
    moveSpeedPct?: number;
    extraProjectiles?: number;
    pierceCount?: number;
    lifestealFlat?: number;
    thornsReflectPct?: number;
    skillCooldownPct?: number;
    comboFinisherPct?: number;
    blockCounterPct?: number;
  };
}

export interface EnemyConfig {
  id: EnemyId;
  name: string;
  maxHp: number;
  damage: number;
  speed: number;
  width: number;
  height: number;
  windupMs: number;
  attackDurationMs: number;
  cooldownMs: number;
  attackRange: number;
  coinDrop: number;
  scoreValue: number;
  behavior: 'dash_claw' | 'ranged_wisp' | 'tongue_lunge' | 'ground_slam' | 'boss_dual';
  description: string;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
}

export type PropType = 'oil_barrel' | 'lantern_trap' | 'floor_spike';

export interface PropDef {
  type: PropType;
  x: number;
  y: number;
}

export interface RoomTemplate {
  id: RoomThemeId;
  name: string;
  skyColor: string;
  wallColor: string;
  floorColor: string;
  accentColor: string;
  platforms: PlatformDef[];
  props: PropDef[];
  spawnPoints: { x: number; y: number }[];
  playerSpawn: { x: number; y: number };
}

export interface MapNode {
  id: string;
  layer: number;
  lane: number;
  type: NodeType;
  rewardHint: string;
  roomTheme: RoomThemeId;
  nextIds: string[];
  visited: boolean;
}

export interface RunStats {
  damageBonusPct: number;
  attackSpeedPct: number;
  critChancePct: number;
  maxHpBonus: number;
  moveSpeedPct: number;
  extraProjectiles: number;
  pierceCount: number;
  lifestealFlat: number;
  thornsReflectPct: number;
  skillCooldownPct: number;
  comboFinisherPct: number;
  blockCounterPct: number;
}

export interface MetaSaveData {
  incense: number;
  totalRuns: number;
  totalKills: number;
  bestLayer: number;
  victories: number;
  unlockedWeapons: WeaponId[];
  unlockedUpgrades: string[];
  metaHpLevel: number;
  metaDmgLevel: number;
  muted: boolean;
}

export interface ActiveRunState {
  weaponId: WeaponId;
  hp: number;
  maxHp: number;
  coins: number;
  kills: number;
  startTimeMs: number;
  currentLayer: number;
  currentNodeId: string;
  mapNodes: MapNode[];
  upgrades: Record<string, number>;
  stats: RunStats;
}
