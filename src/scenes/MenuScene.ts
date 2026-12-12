import Phaser from 'phaser';
import { ENEMIES } from '../data/enemies';
import { hexToInt, PALETTE } from '../data/palette';
import { WEAPONS } from '../data/weapons';
import { sound } from '../systems/audio';
import { generateAllPixelTextures } from '../systems/pixelArt';
import { runManager } from '../systems/runState';
import { loadMetaSave, purchaseMetaBoost, purchaseWeaponUnlock } from '../systems/save';
import { addMuteButton, makePixelButton, makePixelText } from '../systems/uiHelpers';

export class MenuScene extends Phaser.Scene {
  private modal?: Phaser.GameObjects.Container;

  constructor() {
    super('MenuScene');
  }

  public create(): void {
    runManager.meta = loadMetaSave();
    sound.setMuted(runManager.meta.muted);
    generateAllPixelTextures(this);

    // 夜空与1987老巷分层背景（严格使用调色板实色）
    this.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
    this.add.rectangle(320, 210, 640, 220, hexToInt(PALETTE.NIGHT_INDIGO));
    // 月亮与远景屋檐剪影
    this.add.rectangle(536, 68, 40, 40, hexToInt(PALETTE.SHADOW_SLATE));
    this.add.rectangle(536, 68, 28, 28, hexToInt(PALETTE.PAPER_CREAM));
    this.add.rectangle(104, 152, 190, 140, hexToInt(PALETTE.ROOF_DARK));
    this.add.rectangle(104, 82, 202, 8, hexToInt(PALETTE.ROOF_LIGHT));
    this.add.rectangle(536, 142, 200, 156, hexToInt(PALETTE.ROOF_DARK));
    this.add.rectangle(536, 64, 212, 8, hexToInt(PALETTE.ROOF_LIGHT));

    // 中景砖墙与灯笼暖光
    this.add.rectangle(320, 272, 640, 80, hexToInt(PALETTE.SHADOW_SLATE));
    this.add.rectangle(116, 214, 6, 196, hexToInt(PALETTE.STONE_PALE));
    this.add.rectangle(116, 118, 24, 8, hexToInt(PALETTE.WOOD_DARK));
    this.add.rectangle(116, 128, 14, 14, hexToInt(PALETTE.CINNABAR));
    this.add.rectangle(116, 128, 8, 8, hexToInt(PALETTE.LAMP_AMBER));
    this.add.rectangle(524, 214, 6, 196, hexToInt(PALETTE.STONE_PALE));
    this.add.rectangle(524, 128, 14, 14, hexToInt(PALETTE.CINNABAR));
    this.add.rectangle(524, 128, 8, 8, hexToInt(PALETTE.LAMP_AMBER));

    // 地面砖块与老巷道具
    for (let x = 0; x < 640; x += 16) {
      this.add.image(x + 8, 320, 'tile_brick');
      this.add.image(x + 8, 336, 'tile_brick');
      this.add.image(x + 8, 352, 'tile_brick');
    }
    this.add.image(56, 299, 'decor_crate');
    this.add.image(584, 298, 'decor_bicycle');

    // 64px 守夜学徒与对峙游魂展示
    this.add.image(156, 280, 'player_idle_0');
    this.add.image(500, 283, 'wandering_spirit_idle').setFlipX(true);

    // 标题牌匾与像素字效
    this.add.rectangle(320, 64, 340, 54, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
    this.add.rectangle(320, 64, 332, 46, hexToInt(PALETTE.INK_BLACK)).setStrokeStyle(1, hexToInt(PALETTE.CINNABAR));
    makePixelText(this, 320, 56, '夜  巷  ·  1987', 24, PALETTE.LAMP_AMBER);
    makePixelText(this, 320, 80, '守夜学徒 · 纯动作 Roguelite', 12, PALETTE.PAPER_CREAM);

    // 局外香火统计
    makePixelText(
      this,
      320,
      118,
      `守夜香火: ${runManager.meta.incense}  |  通关: ${runManager.meta.victories}  |  累计斩煞: ${runManager.meta.totalKills}`,
      11,
      PALETTE.SPIRIT_GLOW
    );

    // 主菜单四个按钮
    makePixelButton(
      this,
      320,
      160,
      200,
      34,
      '开始夜巡（选武器）',
      () => this.scene.start('WeaponSelectScene'),
      { bg: PALETTE.CINNABAR, hoverBg: PALETTE.VERMILION, border: PALETTE.LAMP_AMBER, fontSize: 13 }
    );

    makePixelButton(this, 320, 202, 200, 30, '守夜工坊（局外解锁）', () => this.openWorkshopModal());
    makePixelButton(this, 320, 240, 200, 30, '操作说明', () => this.openControlsModal());
    makePixelButton(this, 320, 278, 200, 30, '妖煞图鉴与战绩', () => this.openCodexModal());

    addMuteButton(this, 598, 20);
  }

  private closeModal(): void {
    this.modal?.destroy();
    this.modal = undefined;
  }

  private openControlsModal(): void {
    this.closeModal();
    const c = this.add.container(0, 0).setDepth(200);
    const bg = this.add.rectangle(320, 180, 540, 276, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.LAMP_AMBER));
    const title = makePixelText(this, 320, 66, '操作说明（键盘 + 触屏）', 15, PALETTE.LAMP_AMBER);
    const lines = [
      '移动：A / D 或 左 / 右方向键',
      '跳跃：W / K / X / 空格（支持土狼时间与可变跳高）',
      '攻击：J / Z（支持输入缓冲与三段连招）',
      '翻滚：L / Shift / C（无敌帧，可取消攻击后摇）',
      '武器技能：U / E（剑气 / 五雷符 / 撑伞格挡 / 震魂）',
      '暂停：ESC   |   查看构筑：TAB   |   油桶/吊灯可攻击引爆',
    ];
    c.add([bg, title]);
    lines.forEach((line, i) => {
      c.add(makePixelText(this, 320, 106 + i * 26, line, 11, PALETTE.PAPER_CREAM));
    });
    const closeBtn = makePixelButton(this, 320, 286, 120, 28, '关闭', () => this.closeModal());
    c.add([closeBtn.bg, closeBtn.bevel, closeBtn.text]);
    this.modal = c;
  }

  private openCodexModal(): void {
    this.closeModal();
    const c = this.add.container(0, 0).setDepth(200);
    const bg = this.add.rectangle(320, 180, 580, 300, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
    const title = makePixelText(this, 320, 56, '夜巷妖煞图鉴', 15, PALETTE.LAMP_AMBER);
    c.add([bg, title]);

    const list = Object.values(ENEMIES);
    list.forEach((e, i) => {
      const y = 94 + i * 38;
      c.add(makePixelText(this, 56, y, `${e.name} (HP:${e.maxHp})`, 11, PALETTE.VERMILION, 0, 0.5));
      c.add(makePixelText(this, 210, y, e.description, 10, PALETTE.PAPER_CREAM, 0, 0.5));
    });

    const closeBtn = makePixelButton(this, 320, 298, 120, 28, '关闭', () => this.closeModal());
    c.add([closeBtn.bg, closeBtn.bevel, closeBtn.text]);
    this.modal = c;
  }

  private openWorkshopModal(): void {
    this.closeModal();
    const c = this.add.container(0, 0).setDepth(200);
    const bg = this.add.rectangle(320, 180, 560, 290, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.SPIRIT_GLOW));
    const title = makePixelText(this, 320, 56, `守夜工坊 · 可用香火: ${runManager.meta.incense}`, 15, PALETTE.LAMP_AMBER);
    c.add([bg, title]);

    const bellUnlocked = runManager.meta.unlockedWeapons.includes('soul_bell');
    const bellBtn = makePixelButton(
      this,
      320,
      116,
      380,
      34,
      bellUnlocked ? '镇魂铃：已解锁（开局可选）' : `解锁新武器「镇魂铃」（消耗 ${WEAPONS.soul_bell.unlockCost} 香火）`,
      () => {
        const res = purchaseWeaponUnlock(runManager.meta, 'soul_bell');
        if (res.ok) {
          runManager.meta = res.save;
          sound.playSelectUpgrade();
          this.openWorkshopModal();
        }
      }
    );

    const hpLvl = runManager.meta.metaHpLevel;
    const hpCost = 20 + hpLvl * 15;
    const hpBtn = makePixelButton(
      this,
      320,
      166,
      380,
      34,
      hpLvl >= 5 ? '强身符（初始生命 +50）：已满级' : `强身符 Lv.${hpLvl}/5（初始生命+10，消耗 ${hpCost} 香火）`,
      () => {
        const res = purchaseMetaBoost(runManager.meta, 'hp');
        if (res.ok) {
          runManager.meta = res.save;
          sound.playSelectUpgrade();
          this.openWorkshopModal();
        }
      }
    );

    const dmgLvl = runManager.meta.metaDmgLevel;
    const dmgCost = 20 + dmgLvl * 15;
    const dmgBtn = makePixelButton(
      this,
      320,
      216,
      380,
      34,
      dmgLvl >= 5 ? '开刃诀（初始伤害 +30%）：已满级' : `开刃诀 Lv.${dmgLvl}/5（初始伤害+6%，消耗 ${dmgCost} 香火）`,
      () => {
        const res = purchaseMetaBoost(runManager.meta, 'dmg');
        if (res.ok) {
          runManager.meta = res.save;
          sound.playSelectUpgrade();
          this.openWorkshopModal();
        }
      }
    );

    const closeBtn = makePixelButton(this, 320, 286, 120, 28, '返回', () => {
      this.closeModal();
      this.scene.restart();
    });
    c.add([
      bellBtn.bg,
      bellBtn.bevel,
      bellBtn.text,
      hpBtn.bg,
      hpBtn.bevel,
      hpBtn.text,
      dmgBtn.bg,
      dmgBtn.bevel,
      dmgBtn.text,
      closeBtn.bg,
      closeBtn.bevel,
      closeBtn.text,
    ]);
    this.modal = c;
  }
}
