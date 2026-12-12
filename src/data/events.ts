export interface AlleyEventChoice {
  label: string;
  description: string;
  effect: 'heal_full' | 'gain_coins' | 'trade_hp_for_upgrade' | 'gain_random_upgrade' | 'leave';
  hpDelta?: number;
  coinDelta?: number;
}

export interface AlleyEventConfig {
  id: string;
  title: string;
  narrative: string;
  choices: AlleyEventChoice[];
}

export const ALLEY_EVENTS: AlleyEventConfig[] = [
  {
    id: 'old_tea_stall',
    title: '残夜茶摊',
    narrative: '路灯下摆着一碗还冒热气的草药凉茶，摊主早已不见踪影，只留下一张泛黄便条。',
    choices: [
      {
        label: '饮下草药茶',
        description: '恢复 35 点生命',
        effect: 'heal_full',
        hpDelta: 35,
      },
      {
        label: '搜寻铜钱匣',
        description: '获得 28 枚铜钱',
        effect: 'gain_coins',
        coinDelta: 28,
      },
    ],
  },
  {
    id: 'ancestral_incense',
    title: '无名香炉',
    narrative: '巷口神龛前的铜香炉里余烬未熄，似乎能以精血换取守夜前辈的秘传法门。',
    choices: [
      {
        label: '滴血祭香（-18 生命）',
        description: '失去 18 生命，随机获得 1 项构筑强化',
        effect: 'trade_hp_for_upgrade',
        hpDelta: -18,
      },
      {
        label: '拱手离开',
        description: '恢复 12 点生命',
        effect: 'heal_full',
        hpDelta: 12,
      },
    ],
  },
  {
    id: 'broken_watch_drum',
    title: '旧更鼓亭',
    narrative: '1987 年前的老更鼓挂在梁上，鼓槌旁压着几枚古铜钱与一张残缺符箓。',
    choices: [
      {
        label: '取走残符',
        description: '随机获得 1 项构筑强化',
        effect: 'gain_random_upgrade',
      },
      {
        label: '收下铜钱',
        description: '获得 32 枚铜钱',
        effect: 'gain_coins',
        coinDelta: 32,
      },
    ],
  },
];
