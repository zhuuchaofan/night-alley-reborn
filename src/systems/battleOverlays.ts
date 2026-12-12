import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS } from '../data/weapons';
import { UpgradeConfig } from '../types';
import { sound } from './audio';
import { rollUpgradeChoices } from './build';
import { runManager } from './runState';
import { makePixelButton, makePixelText } from './uiHelpers';

function getUpgradeIconKey(up: UpgradeConfig): string {
  if (up.weaponTag !== 'all') return `icon_${up.weaponTag}`;
  const e = up.effects;
  if (e.healFlat || e.maxHpFlat || e.lifestealFlat) return 'icon_survival';
  if (e.moveSpeedPct || e.attackSpeedPct) return 'icon_swift';
  if (e.skillCooldownPct) return 'icon_cooldown';
  return 'icon_crit';
}

export function showUpgradeDraftOverlay(
  scene: Phaser.Scene,
  onPicked: (upgrade: UpgradeConfig) => void
): Phaser.GameObjects.Container {
  const run = runManager.run!;
  const choices = rollUpgradeChoices(
    run.weaponId,
    run.upgrades,
    runManager.meta.unlockedUpgrades,
    3,
    Math.random,
    run.hp / run.maxHp
  );
  const container = scene.add.container(0, 0).setDepth(200).setScrollFactor(0);

  const backdrop = scene.add.rectangle(320, 180, 640, 360, hexToInt(PALETTE.INK_BLACK));
  const panel = scene.add
    .rectangle(320, 182, 588, 304, hexToInt(PALETTE.NIGHT_INDIGO))
    .setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
  const title = makePixelText(scene, 320, 48, '清房赐福 · 三选一构筑', 16, PALETTE.LAMP_AMBER);
  const sub = makePixelText(
    scene,
    320,
    68,
    `当前流派：${WEAPONS[run.weaponId].name}（已按流派加权）`,
    11,
    PALETTE.PAPER_CREAM
  );

  // 顶部当前血条与铜钱显示
  const hpRatio = Math.max(0, Math.min(1, run.hp / Math.max(1, run.maxHp)));
  const hpBarBg = scene.add
    .rectangle(196, 88, 104, 10, hexToInt(PALETTE.CRIMSON_DARK))
    .setStrokeStyle(1, hexToInt(PALETTE.INK_BLACK));
  const hpBarFill = scene.add
    .rectangle(145, 88, Math.round(102 * hpRatio), 8, hexToInt(hpRatio <= 0.45 ? PALETTE.EMBER_ORANGE : PALETTE.VERMILION))
    .setOrigin(0, 0.5);
  const hpTxt = makePixelText(scene, 286, 88, `生命 ${run.hp}/${run.maxHp}`, 11, PALETTE.BONE_WHITE);
  const coinTxt = makePixelText(scene, 424, 88, `铜钱 ${run.coins}`, 11, PALETTE.GOLD_MID);
  container.add([backdrop, panel, title, sub, hpBarBg, hpBarFill, hpTxt, coinTxt]);

    if (choices.length === 0) {
    const emptyTxt = makePixelText(scene, 320, 170, '构筑已满！额外获得 25 铜钱与 20 生命', 12, PALETTE.SPIRIT_GLOW);
    const btn = makePixelButton(scene, 320, 236, 160, 34, '收下并继续', () => {
      run.coins += 25;
      run.hp = Math.min(run.maxHp, run.hp + 20);
      sound.playSelectUpgrade();
      container.destroy();
      onPicked({
        id: 'fallback_bonus',
        name: '铜钱补给',
        description: '',
        rarity: 'common',
        weaponTag: 'all',
        maxStacks: 1,
        unlockedByDefault: true,
        effects: {},
      });
    });
    container.add([emptyTxt, btn.bg, btn.bevel, btn.text]);
    return container;
  }

  const cardW = 174;
  const startX = 320 - ((choices.length - 1) * 188) / 2;
  const isLowHp = run.hp / Math.max(1, run.maxHp) <= 0.65;

  choices.forEach((up, idx) => {
    const cx = startX + idx * 188;
    const cy = 202;
    const isHealCard = Boolean(up.effects.healFlat || up.effects.maxHpFlat || up.effects.lifestealFlat);
    const isRecommended = isLowHp && isHealCard;
    const baseBorderCol =
      up.rarity === 'legendary'
        ? PALETTE.LAMP_AMBER
        : up.rarity === 'rare'
          ? PALETTE.ELITE_VIOLET
          : PALETTE.STONE_PALE;
    const borderCol = isRecommended ? PALETTE.SPIRIT_GLOW : baseBorderCol;

    const card = scene.add
      .rectangle(cx, cy, cardW, 180, hexToInt(isRecommended ? PALETTE.SPIRIT_DARK : PALETTE.SHADOW_SLATE))
      .setStrokeStyle(2, hexToInt(borderCol))
      .setInteractive({ useHandCursor: true });

    // 稀有度内框高光条与武器流派图标
    const topStrip = scene.add.rectangle(cx, cy - 86, cardW - 6, 4, hexToInt(borderCol));
    const iconBg = scene.add.rectangle(cx, cy - 60, 26, 26, hexToInt(PALETTE.INK_BLACK)).setStrokeStyle(1, hexToInt(borderCol));
    const icon = scene.add.image(cx, cy - 60, getUpgradeIconKey(up));

    const tagStr = up.weaponTag === 'all' ? '[通用]' : `[${WEAPONS[up.weaponTag].name}]`;
    const rarityStr = up.rarity === 'legendary' ? '传世' : up.rarity === 'rare' ? '精良' : '寻常';
    const tagTxt = makePixelText(scene, cx, cy - 36, `${tagStr} ${rarityStr}`, 10, borderCol);
    const nameTxt = makePixelText(scene, cx, cy - 16, up.name, 13, PALETTE.BONE_WHITE);
    const descTxt = makePixelText(scene, cx, cy + 22, up.description, 11, PALETTE.PAPER_CREAM, 0.5, 0.5, {
      wordWrapWidth: 152,
      align: 'center',
    });

    const stacks = run.upgrades[up.id] ?? 0;
    const stackTxt = makePixelText(scene, cx, cy + 72, `层数 ${stacks}/${up.maxStacks}`, 10, PALETTE.SPIRIT_GLOW);

    card.on('pointerover', () => {
      card.setFillStyle(hexToInt(PALETTE.BRICK_MID)).setStrokeStyle(2, hexToInt(PALETTE.LAMP_AMBER));
    });
    card.on('pointerout', () => {
      card.setFillStyle(hexToInt(isRecommended ? PALETTE.SPIRIT_DARK : PALETTE.SHADOW_SLATE)).setStrokeStyle(2, hexToInt(borderCol));
    });
    card.on('pointerdown', () => {
      runManager.addUpgrade(up.id);
      if (up.effects.healFlat) {
        run.hp = Math.min(run.maxHp, run.hp + up.effects.healFlat);
      }
      sound.playSelectUpgrade();
      container.destroy();
      onPicked(up);
    });

    container.add([card, topStrip, iconBg, icon, tagTxt, nameTxt, descTxt, stackTxt]);
    if (isRecommended) {
      const recBg = scene.add
        .rectangle(cx, cy - 94, 72, 16, hexToInt(PALETTE.INK_BLACK))
        .setStrokeStyle(1, hexToInt(PALETTE.SPIRIT_GLOW));
      const recTxt = makePixelText(scene, cx, cy - 94, '回血优先', 10, PALETTE.SPIRIT_GLOW);
      container.add([recBg, recTxt]);
    }
  });

  return container;
}

export function showBuildPanelOverlay(
  scene: Phaser.Scene,
  onClose: () => void
): Phaser.GameObjects.Container {
  const run = runManager.run!;
  const container = scene.add.container(0, 0).setDepth(220).setScrollFactor(0);
  const bg = scene.add.rectangle(320, 180, 560, 290, hexToInt(PALETTE.INK_BLACK)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID));
  const weapon = WEAPONS[run.weaponId];
  const title = makePixelText(scene, 320, 56, `构筑面板 · ${weapon.name}`, 15, PALETTE.LAMP_AMBER);

  const s = run.stats;
  const statLine = `伤害+${s.damageBonusPct}%  攻速+${s.attackSpeedPct}%  暴击${s.critChancePct}%  移速+${s.moveSpeedPct}%  吸血+${s.lifestealFlat}`;
  const statTxt = makePixelText(scene, 320, 82, statLine, 10, PALETTE.SPIRIT_GLOW);

  container.add([bg, title, statTxt]);

  const entries = Object.entries(run.upgrades).filter(([, c]) => c > 0);
  if (entries.length === 0) {
    container.add(makePixelText(scene, 320, 172, '尚未获得构筑强化，击败本房敌人即可三选一！', 12, PALETTE.STONE_PALE));
  } else {
    entries.slice(0, 8).forEach(([id, count], idx) => {
      const cfg = UPGRADES.find((u) => u.id === id);
      if (!cfg) return;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 185 + col * 270;
      const y = 118 + row * 40;
      const itemBg = scene.add.rectangle(x, y, 246, 32, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(1, hexToInt(PALETTE.BRICK_LIGHT));
      const itemTxt = makePixelText(scene, x, y, `${cfg.name} x${count} - ${cfg.description.slice(0, 14)}`, 10, PALETTE.PAPER_CREAM);
      container.add([itemBg, itemTxt]);
    });
  }

  const closeBtn = makePixelButton(scene, 320, 296, 120, 28, '关闭 [TAB]', () => {
    container.destroy();
    onClose();
  });
  container.add([closeBtn.bg, closeBtn.bevel, closeBtn.text]);
  return container;
}

export function showPauseOverlay(
  scene: Phaser.Scene,
  actions: {
    onResume: () => void;
    onOpenBuild: () => void;
    onRestart: () => void;
    onMainMenu: () => void;
  }
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(210).setScrollFactor(0);
  const bg = scene.add.rectangle(320, 180, 320, 250, hexToInt(PALETTE.NIGHT_INDIGO)).setStrokeStyle(2, hexToInt(PALETTE.LAMP_AMBER));
  const title = makePixelText(scene, 320, 82, '夜巡暂停', 16, PALETTE.LAMP_AMBER);
  container.add([bg, title]);

  const b1 = makePixelButton(scene, 320, 124, 180, 30, '继续夜巡 [ESC]', () => {
    container.destroy();
    actions.onResume();
  });
  const b2 = makePixelButton(scene, 320, 162, 180, 30, '查看构筑 [TAB]', () => {
    container.destroy();
    actions.onOpenBuild();
  });
  const b3 = makePixelButton(scene, 320, 200, 180, 30, '重开本局', () => {
    container.destroy();
    actions.onRestart();
  });
  const b4 = makePixelButton(scene, 320, 238, 180, 30, '返回主菜单', () => {
    container.destroy();
    actions.onMainMenu();
  });

  container.add([b1.bg, b1.bevel, b1.text, b2.bg, b2.bevel, b2.text, b3.bg, b3.bevel, b3.text, b4.bg, b4.bevel, b4.text]);
  return container;
}
