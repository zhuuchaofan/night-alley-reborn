import { EliteAffixId, EnemyConfig, EnemyId } from '../types';

export const ENEMIES: Record<EnemyId, EnemyConfig> = {
  wandering_spirit: {
    id: 'wandering_spirit',
    name: '巷尾游魂',
    maxHp: 46,
    damage: 12,
    speed: 78,
    width: 44,
    height: 58,
    windupMs: 740,
    attackDurationMs: 260,
    cooldownMs: 1300,
    attackRange: 92,
    coinDrop: 6,
    scoreValue: 10,
    behavior: 'dash_claw',
    description: '举手红光蓄力后前冲爪击，可翻滚穿过、跳起躲避或重击打断。',
  },
  paper_lantern: {
    id: 'paper_lantern',
    name: '纸灯煞',
    maxHp: 38,
    damage: 11,
    speed: 52,
    width: 42,
    height: 52,
    windupMs: 880,
    attackDurationMs: 200,
    cooldownMs: 1700,
    attackRange: 270,
    coinDrop: 7,
    scoreValue: 12,
    behavior: 'ranged_wisp',
    description: '悬浮低空，灯芯亮红蓄力后发射鬼火弹，可跳跃闪避或用油纸伞弹反。',
  },
  tongue_ghoul: {
    id: 'tongue_ghoul',
    name: '长舌伥鬼',
    maxHp: 64,
    damage: 15,
    speed: 86,
    width: 48,
    height: 60,
    windupMs: 820,
    attackDurationMs: 240,
    cooldownMs: 1450,
    attackRange: 118,
    coinDrop: 9,
    scoreValue: 15,
    behavior: 'tongue_lunge',
    description: '俯身亮眼蓄力后抽击长舌，中距离横扫，需跳上平台或后撤拉开。',
  },
  bronze_zombie: {
    id: 'bronze_zombie',
    name: '铜钱甲尸',
    maxHp: 105,
    damage: 20,
    speed: 42,
    width: 50,
    height: 64,
    windupMs: 980,
    attackDurationMs: 320,
    cooldownMs: 1800,
    attackRange: 88,
    coinDrop: 12,
    scoreValue: 20,
    behavior: 'ground_slam',
    description: '举双臂蓄力重砸地面掀起冲击波，跳起可躲，切勿硬吃震波。',
  },
  boss_nightmare: {
    id: 'boss_nightmare',
    name: '巡夜魇王·老巷心魔',
    maxHp: 460,
    damage: 22,
    speed: 74,
    width: 84,
    height: 104,
    windupMs: 720,
    attackDurationMs: 340,
    cooldownMs: 1150,
    attackRange: 180,
    coinDrop: 50,
    scoreValue: 100,
    behavior: 'boss_dual',
    description: '一阶段冲锋重斩与鬼火弹幕；半血二阶段狂化，新增瞬移背刺与全屏地煞预警。',
  },
};

export interface EliteAffixConfig {
  id: EliteAffixId;
  name: string;
  description: string;
}

export const ELITE_AFFIXES: Record<EliteAffixId, EliteAffixConfig> = {
  frenzy: {
    id: 'frenzy',
    name: '狂煞',
    description: '移速 +35%，攻击前摇与冷却缩短 25%',
  },
  thorns: {
    id: 'thorns',
    name: '阴刺',
    description: '近战受击时会反弹 4 点阴煞伤害',
  },
  wisp_aura: {
    id: 'wisp_aura',
    name: '鬼火',
    description: '每隔数秒向四周释放 2 枚缓慢鬼火弹',
  },
  iron_skin: {
    id: 'iron_skin',
    name: '铜皮',
    description: '最大生命 +50%，受到的击退减半',
  },
};

export const REGULAR_ENEMY_IDS: EnemyId[] = [
  'wandering_spirit',
  'paper_lantern',
  'tongue_ghoul',
  'bronze_zombie',
];

export const ELITE_AFFIX_IDS: EliteAffixId[] = ['frenzy', 'thorns', 'wisp_aura', 'iron_skin'];
