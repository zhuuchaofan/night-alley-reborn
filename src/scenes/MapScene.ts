import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { WEAPONS } from '../data/weapons';
import { sound } from '../systems/audio';
import { showBuildPanelOverlay } from '../systems/battleOverlays';
import { runManager } from '../systems/runState';
import { addMuteButton, makePixelButton, makePixelText } from '../systems/uiHelpers';
import { NodeType } from '../types';

const NODE_LABEL: Record<NodeType, string> = {
  combat: '战',
  elite: '精',
  event: '奇',
  shop: '商',
  rest: '休',
  boss: '王',
};

const NODE_COLOR: Record<NodeType, string> = {
  combat: PALETTE.VERMILION,
  elite: PALETTE.ELITE_VIOLET,
  event: PALETTE.SPIRIT_GLOW,
  shop: PALETTE.LAMP_AMBER,
  rest: PALETTE.SPIRIT_MID,
  boss: PALETTE.CINNABAR,
};

export class MapScene extends Phaser.Scene {
  private buildOverlay?: Phaser.GameObjects.Container;

  constructor() {
    super('MapScene');
  }

  public create(): void {
    const run = runManager.run;
    if (!run) {
      this.scene.start('MenuScene');
      return;
    }

    this.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
    this.add.rectangle(320, 186, 616, 250, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(1, hexToInt(PALETTE.BRICK_MID));
    makePixelText(this, 320, 22, '夜巷巡路图 · 选择下一处节点', 15, PALETTE.LAMP_AMBER);
    makePixelText(
      this,
      320,
      44,
      `兵器:${WEAPONS[run.weaponId].name}  生命:${run.hp}/${run.maxHp}  铜钱:${run.coins}  当前进度:第${run.currentLayer + 1}/8层`,
      11,
      PALETTE.PAPER_CREAM
    );

    const selectable = new Set(runManager.getSelectableNextNodes().map((n) => n.id));

    const getPos = (layer: number, lane: number, countInLayer: number) => {
      const x = 66 + layer * 72;
      const spacing = 74;
      const y = 186 + (lane - (countInLayer - 1) / 2) * spacing;
      return { x, y };
    };

    const layerCounts: Record<number, number> = {};
    run.mapNodes.forEach((n) => {
      layerCounts[n.layer] = (layerCounts[n.layer] ?? 0) + 1;
    });

    // 先画连线（可选路径发光双层线）
    const g = this.add.graphics();
    run.mapNodes.forEach((n) => {
      const p1 = getPos(n.layer, n.lane, layerCounts[n.layer]);
      n.nextIds.forEach((nid) => {
        const target = run.mapNodes.find((m) => m.id === nid);
        if (!target) return;
        const p2 = getPos(target.layer, target.lane, layerCounts[target.layer]);
        const isActiveEdge = n.id === run.currentNodeId && selectable.has(target.id);
        if (isActiveEdge) {
          g.lineStyle(5, hexToInt(PALETTE.GOLD_DARK));
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
          g.lineStyle(2, hexToInt(PALETTE.LAMP_AMBER));
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        } else {
          g.lineStyle(1, hexToInt(PALETTE.BRICK_LIGHT));
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        }
      });
    });

    // 再画节点（加图标底框与高亮角标）
    run.mapNodes.forEach((n) => {
      const count = layerCounts[n.layer];
      const { x, y } = getPos(n.layer, n.lane, count);
      const isCurrent = n.id === run.currentNodeId;
      const isNext = selectable.has(n.id);

      const bgCol = n.visited ? PALETTE.BRICK_MID : isNext ? NODE_COLOR[n.type] : PALETTE.SHADOW_SLATE;
      const borderCol = isCurrent ? PALETTE.SPIRIT_GLOW : isNext ? PALETTE.LAMP_AMBER : PALETTE.STONE_PALE;

      if (isNext) {
        this.add.rectangle(x, y, 42, 42, hexToInt(PALETTE.GOLD_DARK));
      }

      const box = this.add
        .rectangle(x, y, 36, 36, hexToInt(bgCol))
        .setStrokeStyle(isNext || isCurrent ? 2 : 1, hexToInt(borderCol));

      // 节点角标像素点
      this.add.rectangle(x - 14, y - 14, 4, 4, hexToInt(borderCol));
      this.add.rectangle(x + 14, y - 14, 4, 4, hexToInt(borderCol));

      // 难度星级与奖励标注
      const stars =
        n.type === 'boss'
          ? '★★★★'
          : n.type === 'elite'
            ? '★★★'
            : n.type === 'combat'
              ? n.layer >= 3
                ? '★★'
                : '★'
              : '安全';
      const starCol = n.type === 'boss' || n.type === 'elite' ? PALETTE.VERMILION : n.type === 'combat' ? PALETTE.LAMP_AMBER : PALETTE.SPIRIT_GLOW;
      makePixelText(this, x, y - 26, stars, 10, starCol);

      makePixelText(this, x, y - 5, NODE_LABEL[n.type], 13, PALETTE.BONE_WHITE);
      const hintShort = n.type === 'boss' ? '首领' : n.type === 'elite' ? '高阶' : n.type === 'shop' ? '商店' : n.type === 'rest' ? '回血' : n.type === 'event' ? '奇遇' : '强化';
      makePixelText(this, x, y + 10, hintShort, 10, PALETTE.PAPER_CREAM);

      if (isNext) {
        box.setInteractive({ useHandCursor: true });
        box.on('pointerover', () => {
          box.setFillStyle(hexToInt(PALETTE.EMBER_ORANGE)).setStrokeStyle(2, hexToInt(PALETTE.BONE_WHITE));
        });
        box.on('pointerout', () => {
          box.setFillStyle(hexToInt(bgCol)).setStrokeStyle(2, hexToInt(borderCol));
        });
        box.on('pointerdown', () => {
          sound.playSelectUpgrade();
          runManager.advanceToNode(n.id);
          if (n.type === 'combat' || n.type === 'elite' || n.type === 'boss') {
            this.scene.start('BattleScene');
          } else {
            this.scene.start('EventShopRestScene', { nodeType: n.type });
          }
        });
      }
    });

    // 下方显示可选节点奖励倾向提示
    const nextNodes = runManager.getSelectableNextNodes();
    const hints = nextNodes.map((n) => `[${NODE_LABEL[n.type]}] ${n.rewardHint}`).join('   |   ');
    makePixelText(this, 320, 314, `可选路线：${hints}`, 10, PALETTE.SPIRIT_GLOW);

    makePixelButton(this, 86, 340, 120, 24, '查看构筑', () => {
      if (this.buildOverlay) return;
      this.buildOverlay = showBuildPanelOverlay(this, () => {
        this.buildOverlay = undefined;
      });
    }, { fontSize: 10 });

    addMuteButton(this, 598, 20);
  }
}
