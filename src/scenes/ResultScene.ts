import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS } from '../data/weapons';
import { runManager } from '../systems/runState';
import { recordRunResult } from '../systems/save';
import { makePixelButton, makePixelText } from '../systems/uiHelpers';

export class ResultScene extends Phaser.Scene {
  private victory = false;

  constructor() {
    super('ResultScene');
  }

  public init(data: { victory?: boolean }): void {
    this.victory = Boolean(data?.victory);
  }

  public create(): void {
    const run = runManager.run;
    if (!run) {
      this.scene.start('MenuScene');
      return;
    }

    const elapsedSec = Math.max(1, Math.round((Date.now() - run.startTimeMs) / 1000));
    const { updated, incenseEarned, newlyUnlocked } = recordRunResult(runManager.meta, {
      kills: run.kills,
      layerReached: run.currentLayer,
      victory: this.victory,
    });
    runManager.meta = updated;

    this.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
    this.add
      .rectangle(320, 180, 540, 290, hexToInt(PALETTE.NIGHT_INDIGO))
      .setStrokeStyle(2, hexToInt(this.victory ? PALETTE.LAMP_AMBER : PALETTE.CINNABAR));

    makePixelText(
      this,
      320,
      68,
      this.victory ? '破晓通关 · 夜巷重明' : '灯灭身陨 · 再接再厉',
      20,
      this.victory ? PALETTE.LAMP_AMBER : PALETTE.VERMILION
    );

    const weaponName = WEAPONS[run.weaponId].name;
    const upTotal = Object.values(run.upgrades).reduce((a, b) => a + b, 0);
    makePixelText(this, 320, 112, `本局兵器：${weaponName}   |   构筑强化：${upTotal} 层`, 12, PALETTE.PAPER_CREAM);
    makePixelText(
      this,
      320,
      140,
      `到达层数：第 ${run.currentLayer + 1}/8 关   |   斩煞：${run.kills}   |   用时：${elapsedSec} 秒`,
      12,
      PALETTE.BONE_WHITE
    );
    makePixelText(
      this,
      320,
      174,
      `获得守夜香火：+${incenseEarned}（累计：${updated.incense}）`,
      13,
      PALETTE.SPIRIT_GLOW
    );

    if (newlyUnlocked.length > 0) {
      makePixelText(this, 320, 198, `局外新解锁：${newlyUnlocked.join('、')}`, 12, PALETTE.LAMP_AMBER);
    } else {
      makePixelText(this, 320, 198, '可在主菜单「守夜工坊」用香火解锁新兵器与常驻加成', 11, PALETTE.STONE_PALE);
    }

    // 本局构筑图标列
    const entries = Object.entries(run.upgrades).filter(([, c]) => c > 0).slice(0, 7);
    const totalIcons = 1 + entries.length;
    const iconStartX = 320 - ((totalIcons - 1) * 44) / 2;
    this.add.rectangle(iconStartX, 228, 28, 28, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(1, hexToInt(PALETTE.LAMP_AMBER));
    this.add.image(iconStartX, 228, `icon_${run.weaponId}`);
    entries.forEach(([upId, count], i) => {
      const cfg = UPGRADES.find((u) => u.id === upId);
      const ix = iconStartX + (i + 1) * 44;
      const border = cfg?.rarity === 'legendary' ? PALETTE.LAMP_AMBER : cfg?.rarity === 'rare' ? PALETTE.ELITE_VIOLET : PALETTE.STONE_PALE;
      this.add.rectangle(ix, 228, 28, 28, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(1, hexToInt(border));
      this.add.image(ix, 228, `icon_${cfg?.weaponTag ?? 'all'}`);
      makePixelText(this, ix + 10, 238, `x${count}`, 9, PALETTE.BONE_WHITE);
    });

    makePixelButton(
      this,
      230,
      272,
      150,
      34,
      '再来一局',
      () => {
        runManager.startNewRun(run.weaponId);
        this.scene.start('BattleScene');
      },
      { bg: PALETTE.CINNABAR, hoverBg: PALETTE.VERMILION, border: PALETTE.LAMP_AMBER }
    );

    makePixelButton(this, 410, 272, 150, 34, '返回主菜单', () => {
      this.scene.start('MenuScene');
    });
  }
}
