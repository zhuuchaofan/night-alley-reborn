import Phaser from 'phaser';
import { ALLEY_EVENTS } from '../data/events';
import { hexToInt, PALETTE } from '../data/palette';
import { sound } from '../systems/audio';
import { rollUpgradeChoices } from '../systems/build';
import { runManager } from '../systems/runState';
import { addMuteButton, makePixelButton, makePixelText } from '../systems/uiHelpers';
import { NodeType } from '../types';

export class EventShopRestScene extends Phaser.Scene {
  private nodeType: NodeType = 'event';

  constructor() {
    super('EventShopRestScene');
  }

  public init(data: { nodeType?: NodeType }): void {
    this.nodeType = data.nodeType ?? 'event';
  }

  public create(): void {
    const run = runManager.run;
    if (!run) {
      this.scene.start('MenuScene');
      return;
    }

    this.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
    this.add.rectangle(320, 180, 560, 286, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
    addMuteButton(this, 598, 20);

    if (this.nodeType === 'rest') {
      this.renderRest();
    } else if (this.nodeType === 'shop') {
      this.renderShop();
    } else {
      this.renderEvent();
    }
  }

  private renderRest(): void {
    const run = runManager.run!;
    makePixelText(this, 320, 68, '夜巷茶摊 · 歇脚整备', 16, PALETTE.LAMP_AMBER);
    makePixelText(this, 320, 96, `当前生命: ${run.hp}/${run.maxHp}   铜钱: ${run.coins}`, 11, PALETTE.PAPER_CREAM);

    const healAmt = Math.round(run.maxHp * 0.45);
    makePixelButton(this, 320, 158, 300, 38, `饮茶疗伤（恢复 ${healAmt} 点生命）`, () => {
      run.hp = Math.min(run.maxHp, run.hp + healAmt);
      sound.playSelectUpgrade();
      this.scene.start('MapScene');
    });

    makePixelButton(this, 320, 214, 300, 38, '磨砺兵器（本局伤害永久 +10%）', () => {
      run.stats.damageBonusPct += 10;
      sound.playSelectUpgrade();
      this.scene.start('MapScene');
    });
  }

  private renderShop(): void {
    const run = runManager.run!;
    makePixelText(this, 320, 64, `行脚货郎 · 铜钱: ${run.coins}`, 16, PALETTE.LAMP_AMBER);
    const items = rollUpgradeChoices(run.weaponId, run.upgrades, runManager.meta.unlockedUpgrades, 2);

    const healCost = 18;
    makePixelButton(
      this,
      320,
      118,
      360,
      34,
      `金疮药：恢复 35 生命（${healCost} 铜钱）`,
      () => {
        if (run.coins >= healCost && run.hp < run.maxHp) {
          run.coins -= healCost;
          run.hp = Math.min(run.maxHp, run.hp + 35);
          sound.playSelectUpgrade();
          this.scene.restart({ nodeType: 'shop' });
        }
      }
    );

    items.forEach((up, idx) => {
      const cost = up.rarity === 'legendary' ? 45 : up.rarity === 'rare' ? 32 : 22;
      makePixelButton(
        this,
        320,
        168 + idx * 46,
        360,
        36,
        `${up.name}：${up.description.slice(0, 14)}（${cost} 铜钱）`,
        () => {
          if (run.coins >= cost) {
            run.coins -= cost;
            runManager.addUpgrade(up.id);
            sound.playSelectUpgrade();
            this.scene.restart({ nodeType: 'shop' });
          }
        }
      );
    });

    makePixelButton(this, 320, 286, 160, 30, '离开货摊', () => this.scene.start('MapScene'));
  }

  private renderEvent(): void {
    const run = runManager.run!;
    const ev = ALLEY_EVENTS[run.currentLayer % ALLEY_EVENTS.length];
    makePixelText(this, 320, 68, `夜巷奇遇 · ${ev.title}`, 16, PALETTE.SPIRIT_GLOW);

    this.add
      .text(320, 122, ev.narrative, {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '12px',
        color: PALETTE.PAPER_CREAM,
        align: 'center',
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5)
      .setResolution(1);

    ev.choices.forEach((ch, idx) => {
      makePixelButton(this, 320, 192 + idx * 50, 360, 38, `${ch.label} — ${ch.description}`, () => {
        if (ch.effect === 'heal_full' && ch.hpDelta) {
          run.hp = Math.min(run.maxHp, run.hp + ch.hpDelta);
        } else if (ch.effect === 'gain_coins' && ch.coinDelta) {
          run.coins += ch.coinDelta;
        } else if (ch.effect === 'trade_hp_for_upgrade') {
          run.hp = Math.max(1, run.hp + (ch.hpDelta ?? -15));
          const picks = rollUpgradeChoices(run.weaponId, run.upgrades, runManager.meta.unlockedUpgrades, 1);
          if (picks[0]) runManager.addUpgrade(picks[0].id);
        } else if (ch.effect === 'gain_random_upgrade') {
          const picks = rollUpgradeChoices(run.weaponId, run.upgrades, runManager.meta.unlockedUpgrades, 1);
          if (picks[0]) runManager.addUpgrade(picks[0].id);
        }
        sound.playSelectUpgrade();
        this.scene.start('MapScene');
      });
    });
  }
}
