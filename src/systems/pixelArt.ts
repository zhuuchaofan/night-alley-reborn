import Phaser from 'phaser';
import { PALETTE } from '../data/palette';

/**
 * 像素绘图助手：只在 Canvas 2D 中按整数网格填色，严格使用 PALETTE 28 色，绝不使用半透明或抗锯齿。
 */
function makePixelCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (px: (x: number, y: number, w: number, h: number, color: string) => void) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  draw(px);
  tex.refresh();
}

export function generateAllPixelTextures(scene: Phaser.Scene): void {
  generatePlayerTextures(scene);
  generateEnemyTextures(scene);
  generatePropAndTileTextures(scene);
  generateProjectileTextures(scene);
}

function drawApprenticeBase(
  px: (x: number, y: number, w: number, h: number, c: string) => void,
  opts: {
    bobY?: number;
    legOffset?: number;
    armPose?: 'idle' | 'atk1' | 'atk2' | 'roll' | 'jump' | 'hurt' | 'dead';
  }
): void {
  const b = opts.bobY ?? 0;
  const leg = opts.legOffset ?? 0;

  if (opts.armPose === 'dead') {
    // 倒地姿态 (58px 宽躺平在底部)
    px(4, 42, 32, 14, PALETTE.INK_BLACK);
    px(6, 44, 28, 10, PALETTE.ROBE_DARK);
    px(8, 44, 14, 6, PALETTE.ROBE_MID);
    px(30, 42, 12, 12, PALETTE.INK_BLACK);
    px(32, 44, 8, 8, PALETTE.SKIN_SHADOW);
    return;
  }

  if (opts.armPose === 'roll') {
    // 翻滚团身姿态 (明显低矮团成一团)
    px(6, 24, 24, 28, PALETTE.INK_BLACK);
    px(8, 26, 20, 24, PALETTE.ROBE_DARK);
    px(10, 28, 12, 14, PALETTE.ROBE_MID);
    px(12, 30, 8, 8, PALETTE.LAMP_AMBER);
    px(14, 26, 10, 8, PALETTE.PAPER_CREAM);
    return;
  }

  // 主角 36x58: 头(14px) + 躯干(20px) + 下摆/双腿(22px)
  // 斗笠/发髻与头部 (左上高光)
  px(11, 2 + b, 14, 14, PALETTE.INK_BLACK);
  px(12, 3 + b, 12, 4, PALETTE.ROOF_LIGHT); // 发冠高光
  px(13, 7 + b, 10, 8, PALETTE.SKIN_LIGHT); // 脸部受光
  px(19, 8 + b, 4, 7, PALETTE.SKIN_SHADOW); // 脸部右阴影
  px(18, 9 + b, 2, 2, PALETTE.INK_BLACK);  // 眼
  px(22, 9 + b, 2, 2, PALETTE.INK_BLACK);

  // 红布护额/守夜带
  px(12, 6 + b, 12, 2, PALETTE.CINNABAR);

  // 躯干：1987 守夜学徒靛蓝对襟短打 + 黄铜腰带
  px(9, 16 + b, 18, 20, PALETTE.INK_BLACK);
  px(10, 17 + b, 10, 18, PALETTE.ROBE_MID);   // 左上受光
  px(20, 17 + b, 6, 18, PALETTE.ROBE_DARK);   // 右下阴影
  px(10, 29 + b, 16, 3, PALETTE.GOLD_MID);    // 腰带
  px(16, 29 + b, 4, 3, PALETTE.LAMP_AMBER);   // 铜扣高光

  // 胸前斜挎更锣/符囊
  px(11, 18 + b, 3, 10, PALETTE.WOOD_LIGHT);
  px(21, 24 + b, 4, 6, PALETTE.PAPER_CREAM);

  // 腿部与布鞋
  if (opts.armPose === 'jump') {
    px(10, 36, 7, 14, PALETTE.INK_BLACK);
    px(11, 36, 5, 11, PALETTE.ROBE_DARK);
    px(11, 47, 6, 4, PALETTE.PAPER_CREAM);
    px(19, 34, 7, 14, PALETTE.INK_BLACK);
    px(20, 34, 5, 11, PALETTE.ROBE_MID);
    px(20, 45, 6, 4, PALETTE.PAPER_CREAM);
  } else {
    px(10 - leg, 36, 7, 20, PALETTE.INK_BLACK);
    px(11 - leg, 36, 5, 16, PALETTE.ROBE_MID);
    px(11 - leg, 52, 6, 5, PALETTE.PAPER_CREAM);

    px(19 + leg, 36, 7, 20, PALETTE.INK_BLACK);
    px(20 + leg, 36, 5, 16, PALETTE.ROBE_DARK);
    px(20 + leg, 52, 6, 5, PALETTE.PAPER_CREAM);
  }

  // 手臂与兵器动作
  if (opts.armPose === 'atk1') {
    // 向前平刺/高举挥砍
    px(24, 16 + b, 11, 6, PALETTE.INK_BLACK);
    px(25, 17 + b, 9, 4, PALETTE.SKIN_LIGHT);
    px(28, 6 + b, 6, 20, PALETTE.WOOD_LIGHT);
    px(30, 4 + b, 4, 16, PALETTE.LAMP_AMBER); // 挥砍高光
  } else if (opts.armPose === 'atk2') {
    // 横斩前伸
    px(24, 21 + b, 12, 6, PALETTE.INK_BLACK);
    px(25, 22 + b, 10, 4, PALETTE.SKIN_LIGHT);
    px(22, 23 + b, 14, 4, PALETTE.BONE_WHITE); // 剑气斩痕
  } else if (opts.armPose === 'hurt') {
    // 受击后仰
    px(5, 18 + b, 6, 12, PALETTE.VERMILION);
    px(24, 18 + b, 6, 12, PALETTE.VERMILION);
  } else {
    // 待机垂手
    px(6, 18 + b, 4, 13, PALETTE.INK_BLACK);
    px(7, 19 + b, 2, 9, PALETTE.ROBE_MID);
    px(7, 28 + b, 2, 3, PALETTE.SKIN_LIGHT);

    px(26, 18 + b, 4, 13, PALETTE.INK_BLACK);
    px(27, 19 + b, 2, 9, PALETTE.ROBE_DARK);
    px(27, 28 + b, 2, 3, PALETTE.SKIN_SHADOW);
  }
}

function generatePlayerTextures(scene: Phaser.Scene): void {
  makePixelCanvas(scene, 'player_idle_0', 36, 58, (px) => drawApprenticeBase(px, { bobY: 0, armPose: 'idle' }));
  makePixelCanvas(scene, 'player_idle_1', 36, 58, (px) => drawApprenticeBase(px, { bobY: 2, armPose: 'idle' }));
  makePixelCanvas(scene, 'player_run_0', 36, 58, (px) => drawApprenticeBase(px, { bobY: 0, legOffset: 4, armPose: 'idle' }));
  makePixelCanvas(scene, 'player_run_1', 36, 58, (px) => drawApprenticeBase(px, { bobY: 2, legOffset: -3, armPose: 'idle' }));
  makePixelCanvas(scene, 'player_jump', 36, 58, (px) => drawApprenticeBase(px, { bobY: -1, armPose: 'jump' }));
  makePixelCanvas(scene, 'player_roll', 36, 58, (px) => drawApprenticeBase(px, { armPose: 'roll' }));
  makePixelCanvas(scene, 'player_atk_0', 36, 58, (px) => drawApprenticeBase(px, { bobY: 0, armPose: 'atk1' }));
  makePixelCanvas(scene, 'player_atk_1', 36, 58, (px) => drawApprenticeBase(px, { bobY: 1, armPose: 'atk2' }));
  makePixelCanvas(scene, 'player_hurt', 36, 58, (px) => drawApprenticeBase(px, { bobY: 1, armPose: 'hurt' }));
  makePixelCanvas(scene, 'player_dead', 46, 58, (px) => drawApprenticeBase(px, { armPose: 'dead' }));
}

function generateEnemyTextures(scene: Phaser.Scene): void {
  // 1. 巷尾游魂 (34x52)
  const drawSpirit = (px: (x: number, y: number, w: number, h: number, c: string) => void, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const bodyCol = state === 'hurt' ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.VERMILION : PALETTE.SPIRIT_MID;
    const glowCol = state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.SPIRIT_GLOW;
    px(7, 4, 20, 44, PALETTE.INK_BLACK);
    px(9, 6, 16, 36, bodyCol);
    px(9, 6, 8, 28, glowCol);
    px(11, 42, 4, 8, PALETTE.SPIRIT_DARK);
    px(19, 42, 4, 8, PALETTE.SPIRIT_DARK);
    // 鬼眼
    px(12, 13, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.INK_BLACK);
    px(20, 13, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.INK_BLACK);
    // 手臂前摇
    if (state === 'windup') {
      px(2, 2, 6, 16, PALETTE.VERMILION);
      px(26, 2, 6, 16, PALETTE.VERMILION);
    } else if (state === 'atk') {
      px(24, 18, 10, 8, PALETTE.VERMILION);
    }
  };
  makePixelCanvas(scene, 'wandering_spirit_idle', 34, 52, (px) => drawSpirit(px, 'idle'));
  makePixelCanvas(scene, 'wandering_spirit_windup', 34, 52, (px) => drawSpirit(px, 'windup'));
  makePixelCanvas(scene, 'wandering_spirit_atk', 34, 52, (px) => drawSpirit(px, 'atk'));
  makePixelCanvas(scene, 'wandering_spirit_hurt', 34, 52, (px) => drawSpirit(px, 'hurt'));

  // 2. 纸灯煞 (34x44)
  const drawLantern = (px: (x: number, y: number, w: number, h: number, c: string) => void, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const shell = state === 'hurt' ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.VERMILION : PALETTE.CINNABAR;
    px(5, 4, 24, 32, PALETTE.INK_BLACK);
    px(7, 6, 20, 28, shell);
    px(9, 8, 8, 22, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.EMBER_ORANGE);
    px(11, 2, 12, 4, PALETTE.GOLD_MID);
    px(11, 34, 12, 4, PALETTE.GOLD_DARK);
    px(15, 38, 4, 6, PALETTE.PAPER_CREAM);
    px(11, 16, 4, 4, PALETTE.INK_BLACK);
    px(19, 16, 4, 4, PALETTE.INK_BLACK);
  };
  makePixelCanvas(scene, 'paper_lantern_idle', 34, 44, (px) => drawLantern(px, 'idle'));
  makePixelCanvas(scene, 'paper_lantern_windup', 34, 44, (px) => drawLantern(px, 'windup'));
  makePixelCanvas(scene, 'paper_lantern_atk', 34, 44, (px) => drawLantern(px, 'atk'));
  makePixelCanvas(scene, 'paper_lantern_hurt', 34, 44, (px) => drawLantern(px, 'hurt'));

  // 3. 长舌伥鬼 (38x56)
  const drawGhoul = (px: (x: number, y: number, w: number, h: number, c: string) => void, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const c = state === 'hurt' ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.ELITE_VIOLET : PALETTE.BRICK_MID;
    px(8, 8, 22, 46, PALETTE.INK_BLACK);
    px(10, 10, 18, 30, c);
    px(10, 10, 9, 20, state === 'hurt' ? PALETTE.BONE_WHITE : PALETTE.STONE_PALE);
    px(11, 40, 6, 14, PALETTE.ROOF_DARK);
    px(21, 40, 6, 14, PALETTE.ROOF_DARK);
    // 长舌
    if (state === 'atk') {
      px(24, 22, 14, 5, PALETTE.VERMILION);
    } else if (state === 'windup') {
      px(14, 14, 10, 4, PALETTE.LAMP_AMBER);
    }
    px(13, 14, 3, 3, PALETTE.VERMILION);
    px(21, 14, 3, 3, PALETTE.VERMILION);
  };
  makePixelCanvas(scene, 'tongue_ghoul_idle', 38, 56, (px) => drawGhoul(px, 'idle'));
  makePixelCanvas(scene, 'tongue_ghoul_windup', 38, 56, (px) => drawGhoul(px, 'windup'));
  makePixelCanvas(scene, 'tongue_ghoul_atk', 38, 56, (px) => drawGhoul(px, 'atk'));
  makePixelCanvas(scene, 'tongue_ghoul_hurt', 38, 56, (px) => drawGhoul(px, 'hurt'));

  // 4. 铜钱甲尸 (44x62)
  const drawZombie = (px: (x: number, y: number, w: number, h: number, c: string) => void, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const armor = state === 'hurt' ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.EMBER_ORANGE : PALETTE.GOLD_DARK;
    px(6, 6, 32, 54, PALETTE.INK_BLACK);
    px(8, 8, 28, 36, armor);
    px(10, 10, 12, 24, state === 'hurt' ? PALETTE.BONE_WHITE : PALETTE.GOLD_MID);
    // 官帽与额前黄符
    px(10, 2, 24, 8, PALETTE.ROOF_DARK);
    px(19, 10, 6, 12, PALETTE.LAMP_AMBER);
    px(20, 12, 4, 8, PALETTE.CINNABAR);
    // 双腿
    px(10, 44, 9, 16, PALETTE.ROBE_DARK);
    px(25, 44, 9, 16, PALETTE.ROBE_DARK);
    if (state === 'windup') {
      // 高举双臂准备砸地
      px(2, 0, 8, 18, PALETTE.VERMILION);
      px(34, 0, 8, 18, PALETTE.VERMILION);
    } else if (state === 'atk') {
      px(2, 34, 40, 8, PALETTE.LAMP_AMBER);
    }
  };
  makePixelCanvas(scene, 'bronze_zombie_idle', 44, 62, (px) => drawZombie(px, 'idle'));
  makePixelCanvas(scene, 'bronze_zombie_windup', 44, 62, (px) => drawZombie(px, 'windup'));
  makePixelCanvas(scene, 'bronze_zombie_atk', 44, 62, (px) => drawZombie(px, 'atk'));
  makePixelCanvas(scene, 'bronze_zombie_hurt', 44, 62, (px) => drawZombie(px, 'hurt'));

  // 5. Boss 巡夜魇王 (54x76)
  const drawBoss = (px: (x: number, y: number, w: number, h: number, c: string) => void, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const cloak = state === 'hurt' ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.VERMILION : PALETTE.CRIMSON_DARK;
    const crown = state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.ELITE_VIOLET;
    px(6, 4, 42, 70, PALETTE.INK_BLACK);
    px(8, 12, 38, 56, cloak);
    px(10, 14, 16, 42, state === 'hurt' ? PALETTE.BONE_WHITE : PALETTE.CINNABAR);
    // 鬼面与犄角
    px(14, 2, 6, 12, crown);
    px(34, 2, 6, 12, crown);
    px(16, 16, 22, 16, PALETTE.PAPER_CREAM);
    px(19, 20, 5, 5, PALETTE.VERMILION);
    px(30, 20, 5, 5, PALETTE.VERMILION);
    if (state === 'windup') {
      px(0, 8, 8, 28, PALETTE.LAMP_AMBER);
      px(46, 8, 8, 28, PALETTE.LAMP_AMBER);
    } else if (state === 'atk') {
      px(0, 32, 54, 10, PALETTE.ELITE_VIOLET);
    }
  };
  makePixelCanvas(scene, 'boss_nightmare_idle', 54, 76, (px) => drawBoss(px, 'idle'));
  makePixelCanvas(scene, 'boss_nightmare_windup', 54, 76, (px) => drawBoss(px, 'windup'));
  makePixelCanvas(scene, 'boss_nightmare_atk', 54, 76, (px) => drawBoss(px, 'atk'));
  makePixelCanvas(scene, 'boss_nightmare_hurt', 54, 76, (px) => drawBoss(px, 'hurt'));
}

function generatePropAndTileTextures(scene: Phaser.Scene): void {
  // 16x16 砖块
  makePixelCanvas(scene, 'tile_brick', 16, 16, (px) => {
    px(0, 0, 16, 16, PALETTE.INK_BLACK);
    px(1, 1, 14, 6, PALETTE.BRICK_MID);
    px(1, 1, 14, 2, PALETTE.BRICK_LIGHT);
    px(1, 9, 6, 6, PALETTE.SHADOW_SLATE);
    px(9, 9, 6, 6, PALETTE.BRICK_MID);
  });

  // 16x16 单向木平台
  makePixelCanvas(scene, 'tile_platform', 16, 16, (px) => {
    px(0, 0, 16, 10, PALETTE.INK_BLACK);
    px(0, 1, 16, 2, PALETTE.WOOD_LIGHT);
    px(0, 3, 16, 5, PALETTE.WOOD_MID);
    px(2, 8, 3, 4, PALETTE.WOOD_DARK);
    px(11, 8, 3, 4, PALETTE.WOOD_DARK);
  });

  // 油桶机关 (24x32)
  makePixelCanvas(scene, 'prop_oil_barrel', 24, 32, (px) => {
    px(2, 0, 20, 32, PALETTE.INK_BLACK);
    px(4, 2, 16, 28, PALETTE.CINNABAR);
    px(4, 2, 6, 28, PALETTE.VERMILION);
    px(3, 8, 18, 3, PALETTE.GOLD_MID);
    px(3, 21, 18, 3, PALETTE.GOLD_MID);
    px(9, 12, 6, 8, PALETTE.LAMP_AMBER); // 火险标记
  });

  // 吊灯机关 (24x28)
  makePixelCanvas(scene, 'prop_lantern_trap', 24, 28, (px) => {
    px(10, 0, 4, 8, PALETTE.STONE_PALE);
    px(4, 8, 16, 18, PALETTE.INK_BLACK);
    px(6, 10, 12, 14, PALETTE.GOLD_MID);
    px(8, 12, 6, 10, PALETTE.LAMP_AMBER);
  });

  // 地刺机关 (32x16)
  makePixelCanvas(scene, 'prop_floor_spike', 32, 16, (px) => {
    px(0, 12, 32, 4, PALETTE.INK_BLACK);
    px(1, 12, 30, 2, PALETTE.STONE_PALE);
    for (let x = 2; x < 30; x += 7) {
      px(x, 4, 5, 8, PALETTE.INK_BLACK);
      px(x + 1, 5, 2, 7, PALETTE.BONE_WHITE);
      px(x + 3, 6, 1, 6, PALETTE.STONE_PALE);
    }
  });
}

function generateProjectileTextures(scene: Phaser.Scene): void {
  // 灵符弹 (14x8)
  makePixelCanvas(scene, 'proj_talisman', 14, 8, (px) => {
    px(0, 0, 14, 8, PALETTE.INK_BLACK);
    px(1, 1, 12, 6, PALETTE.LAMP_AMBER);
    px(3, 2, 8, 4, PALETTE.CINNABAR);
  });

  // 镇煞剑气 (16x28)
  makePixelCanvas(scene, 'proj_sword_wave', 16, 28, (px) => {
    px(2, 0, 12, 28, PALETTE.INK_BLACK);
    px(4, 2, 8, 24, PALETTE.LAMP_AMBER);
    px(6, 4, 6, 20, PALETTE.BONE_WHITE);
  });

  // 鬼火弹 (12x12)
  makePixelCanvas(scene, 'proj_wisp', 12, 12, (px) => {
    px(1, 1, 10, 10, PALETTE.INK_BLACK);
    px(2, 2, 8, 8, PALETTE.SPIRIT_MID);
    px(3, 3, 4, 4, PALETTE.SPIRIT_GLOW);
  });

  // Boss 紫煞弹 (14x14)
  makePixelCanvas(scene, 'proj_boss_orb', 14, 14, (px) => {
    px(1, 1, 12, 12, PALETTE.INK_BLACK);
    px(2, 2, 10, 10, PALETTE.ELITE_VIOLET);
    px(4, 4, 4, 4, PALETTE.VERMILION);
  });

  // 1x1 纯白像素方块（用于实心粒子，绝无 alpha 渐变）
  makePixelCanvas(scene, 'pixel_dot', 4, 4, (px) => {
    px(0, 0, 4, 4, PALETTE.BONE_WHITE);
  });
}
