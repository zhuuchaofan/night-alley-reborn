import { NORMAL_ROOM_THEMES } from '../data/rooms';
import { MapNode, NodeType, RoomThemeId } from '../types';

const REWARD_HINTS: Record<NodeType, string> = {
  combat: '构筑强化 + 铜钱',
  elite: '高阶强化 + 大量铜钱',
  event: '夜巷奇遇（抉择）',
  shop: '行脚货郎（补给/强化）',
  rest: '茶摊歇脚（回血/锻体）',
  boss: '镇魂古坛（首领决战）',
};

export function generateRunMap(rng: () => number = Math.random): MapNode[] {
  const totalLayers = 8; // 0..7 共 8 个节点层，一局 8~12 分钟
  const layers: MapNode[][] = [];

  const pickTheme = (layer: number, lane: number): RoomThemeId => {
    const idx = Math.floor((rng() * NORMAL_ROOM_THEMES.length + layer + lane) % NORMAL_ROOM_THEMES.length);
    return NORMAL_ROOM_THEMES[idx];
  };

  for (let layer = 0; layer < totalLayers; layer++) {
    const nodesInLayer: MapNode[] = [];

    if (layer === 0) {
      nodesInLayer.push({
        id: 'n_0_0',
        layer: 0,
        lane: 1,
        type: 'combat',
        rewardHint: REWARD_HINTS.combat,
        roomTheme: 'alley',
        nextIds: [],
        visited: false,
      });
    } else if (layer === totalLayers - 1) {
      nodesInLayer.push({
        id: `n_${layer}_0`,
        layer,
        lane: 1,
        type: 'boss',
        rewardHint: REWARD_HINTS.boss,
        roomTheme: 'boss_altar',
        nextIds: [],
        visited: false,
      });
    } else {
      const count = layer === 3 || layer === 5 ? 3 : 2;
      for (let lane = 0; lane < count; lane++) {
        let type: NodeType = 'combat';
        if (layer === 1) {
          // 地图第一步保证至少有休息或奇遇可选
          type = lane === 0 ? 'combat' : rng() < 0.5 ? 'rest' : 'event';
        } else if (layer === 2) {
          type = lane === 0 ? 'elite' : 'combat';
        } else if (layer === 4) {
          type = lane === 0 ? 'shop' : lane === 1 ? 'rest' : 'elite';
        } else if (layer === 6) {
          type = lane === 0 ? 'rest' : 'shop';
        } else {
          const roll = rng();
          if (roll < 0.45) type = 'combat';
          else if (roll < 0.7) type = 'elite';
          else if (roll < 0.85) type = 'event';
          else type = 'rest';
        }

        nodesInLayer.push({
          id: `n_${layer}_${lane}`,
          layer,
          lane,
          type,
          rewardHint: REWARD_HINTS[type],
          roomTheme: pickTheme(layer, lane),
          nextIds: [],
          visited: false,
        });
      }
    }

    layers.push(nodesInLayer);
  }

  // 建立层间连线：保证每个节点至少连向下一层 1 个节点，且下一层每个节点至少有 1 个入口
  for (let l = 0; l < totalLayers - 1; l++) {
    const curr = layers[l];
    const next = layers[l + 1];
    const incoming = new Set<string>();

    // 第一层起点连向第 1 层所有分支，确保休息/奇遇必可选
    if (l === 0) {
      for (const nxt of next) {
        curr[0].nextIds.push(nxt.id);
        incoming.add(nxt.id);
      }
      continue;
    }

    for (let i = 0; i < curr.length; i++) {
      const primaryIdx = Math.min(next.length - 1, Math.floor((i * next.length) / curr.length));
      curr[i].nextIds.push(next[primaryIdx].id);
      incoming.add(next[primaryIdx].id);

      if (next.length > 1 && i + 1 < next.length && rng() < 0.55) {
        const alt = next[i + 1].id;
        if (!curr[i].nextIds.includes(alt)) {
          curr[i].nextIds.push(alt);
          incoming.add(alt);
        }
      }
    }

    // 确保下一层无孤立节点
    for (let j = 0; j < next.length; j++) {
      if (!incoming.has(next[j].id)) {
        const parent = curr[Math.min(curr.length - 1, j)];
        if (!parent.nextIds.includes(next[j].id)) {
          parent.nextIds.push(next[j].id);
        }
      }
    }
  }

  return layers.flat();
}
