import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { WEAPON_ORDER, WEAPONS } from '../data/weapons';
import { sound } from '../systems/audio';
import { runManager } from '../systems/runState';
import { addMuteButton, makePixelButton, makePixelText } from '../systems/uiHelpers';

export class WeaponSelectScene extends Phaser.Scene {
  constructor() {
    super('WeaponSelectScene');
  }

  public create(): void {
    this.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
    this.add.rectangle(320, 200, 640, 260, hexToInt(PALETTE.NIGHT_INDIGO));
    makePixelText(this, 320, 34, '选择本局守夜兵器（点击即刻入巷）', 16, PALETTE.LAMP_AMBER);
    makePixelText(this, 320, 56, '不同兵器对应不同操作手感和专属构筑池', 11, PALETTE.PAPER_CREAM);

    const available = WEAPON_ORDER.filter((id) => runManager.meta.unlockedWeapons.includes(id));
    const cardW = available.length >= 4 ? 142 : 184;
    const gap = available.length >= 4 ? 152 : 198;
    const startX = 320 - ((available.length - 1) * gap) / 2;

    available.forEach((id, idx) => {
      const cfg = WEAPONS[id];
      const cx = startX + idx * gap;
      const cy = 192;

      const card = this.add
        .rectangle(cx, cy + 4, cardW, 224, hexToInt(PALETTE.SHADOW_SLATE))
        .setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID))
        .setInteractive({ useHandCursor: true });

      this.add.rectangle(cx, cy - 106, cardW - 6, 4, hexToInt(PALETTE.LAMP_AMBER));
      // 攻击预览动画框（48x64 角色挥砍/施法姿态循环 + 武器图标）
      this.add.rectangle(cx, cy - 68, 58, 56, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(1, hexToInt(PALETTE.GOLD_DARK));
      const preview = this.add.image(cx - 8, cy - 68, 'player_idle_0').setScale(0.75);
      const weaponBadge = this.add.image(cx + 18, cy - 68, `icon_${id}`);
      const frames = ['player_idle_0', 'player_atk_0', 'player_atk_1', 'player_atk_2'];
      let fIdx = idx % frames.length;
      this.time.addEvent({
        delay: 320,
        loop: true,
        callback: () => {
          if (!preview.active) return;
          fIdx = (fIdx + 1) % frames.length;
          preview.setTexture(frames[fIdx]);
          weaponBadge.setY(fIdx > 0 ? cy - 71 : cy - 68);
        },
      });

      makePixelText(this, cx, cy - 30, cfg.name, 15, PALETTE.LAMP_AMBER);
      makePixelText(this, cx, cy - 12, cfg.subtitle, 10, PALETTE.SPIRIT_GLOW);
      makePixelText(this, cx, cy + 6, `伤害:${cfg.damage}  连招:${cfg.comboSteps}段`, 10, PALETTE.BONE_WHITE);

      makePixelText(this, cx, cy + 46, cfg.description, 10, PALETTE.PAPER_CREAM, 0.5, 0.5, {
        wordWrapWidth: cardW - 18,
        align: 'center',
      });

      makePixelText(this, cx, cy + 96, `[点击出战]`, 11, PALETTE.VERMILION);

      card.on('pointerover', () => {
        card.setFillStyle(hexToInt(PALETTE.BRICK_MID)).setStrokeStyle(2, hexToInt(PALETTE.LAMP_AMBER));
      });
      card.on('pointerout', () => {
        card.setFillStyle(hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
      });
      card.on('pointerdown', () => {
        sound.playSelectUpgrade();
        runManager.startNewRun(id);
        this.scene.start('BattleScene');
      });
    });

    makePixelButton(this, 76, 336, 110, 26, '返回主菜单', () => this.scene.start('MenuScene'));
    addMuteButton(this, 598, 20);
  }
}
