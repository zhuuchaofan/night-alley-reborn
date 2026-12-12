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
  generateDecorTextures(scene);
  generateProjectileAndSlashTextures(scene);
}

type PxFn = (x: number, y: number, w: number, h: number, color: string) => void;

function drawPeachSword(px: PxFn, x: number, y: number, dir: 'down' | 'up' | 'fwd' | 'diag'): void {
  if (dir === 'down') {
    // 垂手斜持桃木剑
    px(x, y, 4, 4, PALETTE.GOLD_MID);
    px(x + 1, y + 4, 3, 18, PALETTE.WOOD_LIGHT);
    px(x + 2, y + 5, 1, 15, PALETTE.LAMP_AMBER);
    px(x + 1, y + 22, 2, 3, PALETTE.PAPER_CREAM);
  } else if (dir === 'up') {
    // 高举劈砍
    px(x, y + 14, 6, 3, PALETTE.GOLD_MID);
    px(x + 1, y, 4, 15, PALETTE.WOOD_LIGHT);
    px(x + 2, y + 1, 2, 13, PALETTE.LAMP_AMBER);
    px(x + 1, y - 3, 2, 4, PALETTE.BONE_WHITE);
  } else if (dir === 'fwd') {
    // 横斩平刺
    px(x, y, 3, 7, PALETTE.GOLD_MID);
    px(x + 3, y + 2, 16, 4, PALETTE.WOOD_LIGHT);
    px(x + 4, y + 2, 14, 2, PALETTE.BONE_WHITE);
  } else {
    // 三段斜上挑斩
    px(x, y + 10, 4, 5, PALETTE.GOLD_MID);
    for (let i = 0; i < 14; i += 2) {
      px(x + 3 + i, y + 9 - i, 4, 4, i > 8 ? PALETTE.BONE_WHITE : PALETTE.WOOD_LIGHT);
    }
  }
}

function drawApprenticeBase(
  px: PxFn,
  opts: {
    bobY?: number;
    legOffset?: number;
    pose?: 'idle' | 'run' | 'atk1' | 'atk2' | 'atk3' | 'roll' | 'jump' | 'hurt' | 'dead';
  }
): void {
  const b = opts.bobY ?? 0;
  const leg = opts.legOffset ?? 0;
  const pose = opts.pose ?? 'idle';

  if (pose === 'dead') {
    px(4, 48, 40, 14, PALETTE.INK_BLACK);
    px(6, 50, 34, 10, PALETTE.ROBE_DARK);
    px(10, 50, 18, 6, PALETTE.ROBE_MID);
    px(34, 46, 14, 14, PALETTE.INK_BLACK);
    px(36, 48, 10, 10, PALETTE.SKIN_SHADOW);
    px(40, 44, 10, 6, PALETTE.WOOD_MID);
    return;
  }

  if (pose === 'roll') {
    // 翻滚团身 (48x64)
    px(10, 26, 28, 30, PALETTE.INK_BLACK);
    px(12, 28, 24, 26, PALETTE.ROBE_DARK);
    px(14, 30, 14, 16, PALETTE.ROBE_MID);
    px(16, 34, 10, 8, PALETTE.LAMP_AMBER);
    px(18, 28, 12, 6, PALETTE.WOOD_LIGHT); // 斗笠旋转轮廓
    px(14, 44, 12, 6, PALETTE.CINNABAR);
    return;
  }

  // 主角 48x64: 斗笠/头部(18px) + 躯干(22px) + 下摆双腿(22px)
  // 1. 守夜竹编斗笠（宽檐有层次）
  px(10, 6 + b, 28, 6, PALETTE.INK_BLACK);
  px(15, 2 + b, 18, 5, PALETTE.INK_BLACK);
  px(17, 3 + b, 14, 3, PALETTE.WOOD_LIGHT); // 斗笠顶受光
  px(12, 7 + b, 24, 3, PALETTE.WOOD_MID);
  px(12, 7 + b, 14, 2, PALETTE.WOOD_LIGHT); // 左上高光

  // 2. 头部与脸部
  px(16, 11 + b, 16, 13, PALETTE.INK_BLACK);
  px(18, 12 + b, 12, 2, PALETTE.CINNABAR);   // 朱砂护额带
  px(18, 14 + b, 11, 9, PALETTE.SKIN_LIGHT); // 脸部受光
  px(25, 14 + b, 4, 9, PALETTE.SKIN_SHADOW); // 脸部右阴影
  px(22, 16 + b, 2, 3, PALETTE.INK_BLACK);   // 左眼
  px(27, 16 + b, 2, 3, PALETTE.INK_BLACK);   // 右眼
  px(24, 20 + b, 3, 1, PALETTE.WOOD_DARK);   // 嘴角

  // 3. 躯干：靛蓝对襟短打 + 护肩 + 铜扣腰带 + 符囊
  px(13, 24 + b, 22, 20, PALETTE.INK_BLACK);
  px(15, 25 + b, 11, 18, PALETTE.ROBE_MID);   // 左半受光
  px(26, 25 + b, 7, 18, PALETTE.ROBE_DARK);   // 右半阴影
  // 领口与斜襟
  px(20, 25 + b, 5, 6, PALETTE.PAPER_CREAM);
  px(22, 26 + b, 2, 9, PALETTE.CINNABAR);
  // 铜扣腰带
  px(14, 38 + b, 20, 4, PALETTE.GOLD_MID);
  px(21, 38 + b, 5, 4, PALETTE.LAMP_AMBER);
  // 腰间符囊与铜铃
  px(15, 32 + b, 5, 8, PALETTE.WOOD_LIGHT);
  px(27, 34 + b, 5, 7, PALETTE.PAPER_CREAM);
  px(28, 36 + b, 3, 3, PALETTE.CINNABAR);

  // 4. 腿部与绑腿布鞋
  if (pose === 'jump') {
    px(14, 44, 8, 13, PALETTE.INK_BLACK);
    px(15, 44, 6, 9, PALETTE.ROBE_MID);
    px(15, 53, 7, 4, PALETTE.PAPER_CREAM);

    px(25, 41, 8, 13, PALETTE.INK_BLACK);
    px(26, 41, 6, 9, PALETTE.ROBE_DARK);
    px(26, 50, 7, 4, PALETTE.PAPER_CREAM);
  } else {
    px(14 - leg, 44, 8, 19, PALETTE.INK_BLACK);
    px(15 - leg, 44, 6, 14, PALETTE.ROBE_MID);
    px(15 - leg, 58, 7, 5, PALETTE.PAPER_CREAM);

    px(25 + leg, 44, 8, 19, PALETTE.INK_BLACK);
    px(26 + leg, 44, 6, 14, PALETTE.ROBE_DARK);
    px(26 + leg, 58, 7, 5, PALETTE.PAPER_CREAM);
  }

  // 5. 手臂与桃木剑三段挥砍姿势
  if (pose === 'atk1') {
    // 一段：高举上劈
    px(29, 16 + b, 10, 6, PALETTE.INK_BLACK);
    px(30, 17 + b, 8, 4, PALETTE.SKIN_LIGHT);
    drawPeachSword(px, 34, 4 + b, 'up');
  } else if (pose === 'atk2') {
    // 二段：前倾横斩
    px(30, 26 + b, 12, 6, PALETTE.INK_BLACK);
    px(31, 27 + b, 10, 4, PALETTE.SKIN_LIGHT);
    drawPeachSword(px, 28, 25 + b, 'fwd');
  } else if (pose === 'atk3') {
    // 三段：大力斜上挑斩 + 披风扬起
    px(7, 25 + b, 7, 14, PALETTE.ROBE_MID);
    px(29, 22 + b, 11, 6, PALETTE.INK_BLACK);
    px(30, 23 + b, 9, 4, PALETTE.SKIN_LIGHT);
    drawPeachSword(px, 30, 14 + b, 'diag');
  } else if (pose === 'hurt') {
    px(7, 24 + b, 7, 12, PALETTE.VERMILION);
    px(34, 24 + b, 7, 12, PALETTE.VERMILION);
  } else if (pose === 'run') {
    // 跑动明显摆臂
    px(8 - Math.floor(leg / 2), 25 + b, 6, 12, PALETTE.INK_BLACK);
    px(9 - Math.floor(leg / 2), 26 + b, 4, 8, PALETTE.ROBE_MID);
    px(9 - Math.floor(leg / 2), 34 + b, 4, 3, PALETTE.SKIN_LIGHT);

    px(33 + Math.floor(leg / 2), 25 + b, 6, 12, PALETTE.INK_BLACK);
    px(34 + Math.floor(leg / 2), 26 + b, 4, 8, PALETTE.ROBE_DARK);
    drawPeachSword(px, 34 + Math.floor(leg / 2), 33 + b, 'down');
  } else {
    // 待机持剑
    px(9, 25 + b, 5, 13, PALETTE.INK_BLACK);
    px(10, 26 + b, 3, 9, PALETTE.ROBE_MID);
    px(10, 35 + b, 3, 3, PALETTE.SKIN_LIGHT);

    px(33, 25 + b, 5, 13, PALETTE.INK_BLACK);
    px(34, 26 + b, 3, 9, PALETTE.ROBE_DARK);
    px(34, 35 + b, 3, 3, PALETTE.SKIN_SHADOW);
    drawPeachSword(px, 34, 34 + b, 'down');
  }
}

function generatePlayerTextures(scene: Phaser.Scene): void {
  makePixelCanvas(scene, 'player_idle_0', 48, 64, (px) => drawApprenticeBase(px, { bobY: 0, pose: 'idle' }));
  makePixelCanvas(scene, 'player_idle_1', 48, 64, (px) => drawApprenticeBase(px, { bobY: 2, pose: 'idle' }));
  makePixelCanvas(scene, 'player_run_0', 48, 64, (px) => drawApprenticeBase(px, { bobY: 0, legOffset: 5, pose: 'run' }));
  makePixelCanvas(scene, 'player_run_1', 48, 64, (px) => drawApprenticeBase(px, { bobY: 2, legOffset: -4, pose: 'run' }));
  makePixelCanvas(scene, 'player_jump', 48, 64, (px) => drawApprenticeBase(px, { bobY: -1, pose: 'jump' }));
  makePixelCanvas(scene, 'player_roll', 48, 64, (px) => drawApprenticeBase(px, { pose: 'roll' }));
  makePixelCanvas(scene, 'player_atk_0', 48, 64, (px) => drawApprenticeBase(px, { bobY: 0, pose: 'atk1' }));
  makePixelCanvas(scene, 'player_atk_1', 48, 64, (px) => drawApprenticeBase(px, { bobY: 1, pose: 'atk2' }));
  makePixelCanvas(scene, 'player_atk_2', 48, 64, (px) => drawApprenticeBase(px, { bobY: -1, pose: 'atk3' }));
  makePixelCanvas(scene, 'player_hurt', 48, 64, (px) => drawApprenticeBase(px, { bobY: 1, pose: 'hurt' }));
  makePixelCanvas(scene, 'player_dead', 56, 64, (px) => drawApprenticeBase(px, { pose: 'dead' }));
}

function generateEnemyTextures(scene: Phaser.Scene): void {
  // 1. 巷尾游魂 (44x58) — 飘带 + 幽绿鬼火核心 + 利爪
  const drawSpirit = (px: PxFn, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const hurt = state === 'hurt';
    const main = hurt ? PALETTE.VERMILION : state === 'windup' ? PALETTE.EMBER_ORANGE : PALETTE.SPIRIT_MID;
    const glow = hurt ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.SPIRIT_GLOW;
    const dark = hurt ? PALETTE.CRIMSON_DARK : PALETTE.SPIRIT_DARK;

    // 飘逸鬼发与头部轮廓（加亮青描边以防融入暗背景）
    px(11, 3, 22, 20, PALETTE.SPIRIT_DARK);
    px(12, 4, 20, 18, PALETTE.INK_BLACK);
    px(14, 6, 16, 14, main);
    px(14, 6, 8, 10, glow);
    // 两侧飘带
    px(5, 16, 7, 26, PALETTE.INK_BLACK);
    px(6, 18, 5, 22, dark);
    px(7, 20, 3, 14, glow);
    px(32, 16, 7, 26, PALETTE.INK_BLACK);
    px(33, 18, 5, 22, dark);
    // 躯干与残破下摆
    px(11, 20, 22, 26, PALETTE.INK_BLACK);
    px(13, 21, 18, 20, main);
    px(14, 22, 9, 14, glow);
    px(13, 41, 4, 13, dark);
    px(20, 41, 5, 15, main);
    px(27, 41, 4, 11, dark);
    // 鬼眼
    px(16, 12, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.INK_BLACK);
    px(24, 12, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.INK_BLACK);
    px(17, 13, 2, 2, state === 'windup' ? PALETTE.BONE_WHITE : PALETTE.SPIRIT_GLOW);
    px(25, 13, 2, 2, state === 'windup' ? PALETTE.BONE_WHITE : PALETTE.SPIRIT_GLOW);

    if (state === 'windup') {
      px(2, 4, 8, 16, PALETTE.VERMILION);
      px(34, 4, 8, 16, PALETTE.VERMILION);
    } else if (state === 'atk') {
      px(30, 20, 13, 8, PALETTE.VERMILION);
      px(36, 21, 7, 3, PALETTE.BONE_WHITE);
    }
  };
  makePixelCanvas(scene, 'wandering_spirit_idle', 44, 58, (px) => drawSpirit(px, 'idle'));
  makePixelCanvas(scene, 'wandering_spirit_windup', 44, 58, (px) => drawSpirit(px, 'windup'));
  makePixelCanvas(scene, 'wandering_spirit_atk', 44, 58, (px) => drawSpirit(px, 'atk'));
  makePixelCanvas(scene, 'wandering_spirit_hurt', 44, 58, (px) => drawSpirit(px, 'hurt'));

  // 2. 纸灯煞 (42x52) — 灯笼骨 + 铜顶 + 符纸流苏
  const drawLantern = (px: PxFn, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const hurt = state === 'hurt';
    const shell = hurt ? PALETTE.BONE_WHITE : state === 'windup' ? PALETTE.VERMILION : PALETTE.CINNABAR;
    const inner = hurt ? PALETTE.VERMILION : state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.EMBER_ORANGE;

    // 提环与木盖
    px(17, 1, 8, 4, PALETTE.GOLD_MID);
    px(11, 5, 20, 5, PALETTE.INK_BLACK);
    px(13, 6, 16, 3, PALETTE.WOOD_LIGHT);
    // 灯笼主身（六角鼓腹轮廓）
    px(6, 10, 30, 26, PALETTE.INK_BLACK);
    px(8, 12, 26, 22, shell);
    px(10, 14, 12, 18, inner);
    // 横向竹骨纹
    px(8, 18, 26, 2, PALETTE.CRIMSON_DARK);
    px(8, 26, 26, 2, PALETTE.CRIMSON_DARK);
    // 凶恶鬼面眼
    px(13, 19, 5, 5, PALETTE.INK_BLACK);
    px(24, 19, 5, 5, PALETTE.INK_BLACK);
    px(15, 21, 2, 2, state === 'windup' ? PALETTE.BONE_WHITE : PALETTE.LAMP_AMBER);
    px(26, 21, 2, 2, state === 'windup' ? PALETTE.BONE_WHITE : PALETTE.LAMP_AMBER);
    // 底座与双流苏+符纸
    px(12, 36, 18, 4, PALETTE.GOLD_DARK);
    px(13, 40, 4, 10, PALETTE.CINNABAR);
    px(19, 40, 5, 11, PALETTE.PAPER_CREAM);
    px(20, 42, 3, 6, PALETTE.CINNABAR);
    px(26, 40, 4, 10, PALETTE.CINNABAR);
  };
  makePixelCanvas(scene, 'paper_lantern_idle', 42, 52, (px) => drawLantern(px, 'idle'));
  makePixelCanvas(scene, 'paper_lantern_windup', 42, 52, (px) => drawLantern(px, 'windup'));
  makePixelCanvas(scene, 'paper_lantern_atk', 42, 52, (px) => drawLantern(px, 'atk'));
  makePixelCanvas(scene, 'paper_lantern_hurt', 42, 52, (px) => drawLantern(px, 'hurt'));

  // 3. 长舌伥鬼 (48x60) — 佝偻轮廓 + 长舌标志物
  const drawGhoul = (px: PxFn, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const hurt = state === 'hurt';
    const skin = hurt ? PALETTE.VERMILION : state === 'windup' ? PALETTE.ELITE_VIOLET : PALETTE.BRICK_MID;
    const hi = hurt ? PALETTE.BONE_WHITE : PALETTE.STONE_PALE;

    // 乱发与佝偻头（加亮轮廓防融入暗景）
    px(11, 5, 24, 20, PALETTE.STONE_PALE);
    px(12, 6, 22, 18, PALETTE.INK_BLACK);
    px(14, 8, 18, 14, skin);
    px(14, 8, 9, 10, hi);
    px(11, 5, 6, 7, PALETTE.ROOF_LIGHT);
    px(25, 4, 7, 6, PALETTE.ROOF_LIGHT);
    // 血红双目
    px(17, 13, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.VERMILION);
    px(25, 13, 4, 4, state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.VERMILION);

    // 佝偻躯干与利爪（加高光轮廓边）
    px(9, 21, 26, 24, PALETTE.STONE_PALE);
    px(10, 22, 24, 22, PALETTE.INK_BLACK);
    px(12, 24, 20, 18, skin);
    px(12, 24, 10, 12, hi);
    px(12, 44, 7, 14, PALETTE.ROOF_DARK);
    px(25, 44, 7, 14, PALETTE.ROOF_DARK);
    px(12, 54, 8, 4, PALETTE.INK_BLACK);
    px(25, 54, 8, 4, PALETTE.INK_BLACK);

    // 标志物：长舌
    if (state === 'atk') {
      px(24, 19, 23, 6, PALETTE.INK_BLACK);
      px(25, 20, 21, 4, PALETTE.VERMILION);
      px(41, 21, 5, 2, PALETTE.BONE_WHITE);
    } else if (state === 'windup') {
      px(24, 18, 12, 5, PALETTE.LAMP_AMBER);
    } else {
      // 待机垂挂长舌
      px(20, 20, 6, 14, PALETTE.INK_BLACK);
      px(21, 20, 4, 12, PALETTE.CINNABAR);
      px(22, 22, 2, 8, PALETTE.VERMILION);
    }
  };
  makePixelCanvas(scene, 'tongue_ghoul_idle', 48, 60, (px) => drawGhoul(px, 'idle'));
  makePixelCanvas(scene, 'tongue_ghoul_windup', 48, 60, (px) => drawGhoul(px, 'windup'));
  makePixelCanvas(scene, 'tongue_ghoul_atk', 48, 60, (px) => drawGhoul(px, 'atk'));
  makePixelCanvas(scene, 'tongue_ghoul_hurt', 48, 60, (px) => drawGhoul(px, 'hurt'));

  // 4. 铜钱甲尸 (50x64) — 官帽黄符 + 铜钱铠甲纹
  const drawZombie = (px: PxFn, state: 'idle' | 'windup' | 'atk' | 'hurt') => {
    const hurt = state === 'hurt';
    const armor = hurt ? PALETTE.VERMILION : state === 'windup' ? PALETTE.EMBER_ORANGE : PALETTE.GOLD_DARK;
    const plate = hurt ? PALETTE.BONE_WHITE : PALETTE.GOLD_MID;

    // 清代官帽与帽顶红珠
    px(11, 4, 28, 8, PALETTE.INK_BLACK);
    px(15, 2, 20, 6, PALETTE.ROOF_DARK);
    px(22, 0, 6, 3, PALETTE.CINNABAR);
    // 僵尸头与额前黄符
    px(13, 12, 24, 14, PALETTE.INK_BLACK);
    px(15, 13, 20, 12, hurt ? PALETTE.BONE_WHITE : PALETTE.STONE_PALE);
    px(22, 12, 6, 13, PALETTE.LAMP_AMBER);
    px(24, 14, 2, 8, PALETTE.CINNABAR);
    // 厚重铜钱甲躯干
    px(9, 26, 32, 24, PALETTE.INK_BLACK);
    px(11, 28, 28, 20, armor);
    // 铜钱圆甲纹（4 枚铜钱）
    for (const [cx, cy] of [
      [14, 30],
      [27, 30],
      [14, 39],
      [27, 39],
    ]) {
      px(cx, cy, 8, 7, plate);
      px(cx + 3, cy + 2, 2, 3, PALETTE.INK_BLACK);
    }
    // 双腿
    px(12, 50, 10, 13, PALETTE.INK_BLACK);
    px(13, 50, 8, 11, PALETTE.ROBE_DARK);
    px(28, 50, 10, 13, PALETTE.INK_BLACK);
    px(29, 50, 8, 11, PALETTE.ROBE_DARK);

    if (state === 'windup') {
      px(2, 6, 9, 20, PALETTE.VERMILION);
      px(39, 6, 9, 20, PALETTE.VERMILION);
    } else if (state === 'atk') {
      px(2, 34, 46, 9, PALETTE.LAMP_AMBER);
    } else {
      // 僵直前伸手臂
      px(3, 28, 8, 8, PALETTE.INK_BLACK);
      px(4, 29, 6, 6, PALETTE.STONE_PALE);
      px(39, 28, 8, 8, PALETTE.INK_BLACK);
      px(40, 29, 6, 6, PALETTE.STONE_PALE);
    }
  };
  makePixelCanvas(scene, 'bronze_zombie_idle', 50, 64, (px) => drawZombie(px, 'idle'));
  makePixelCanvas(scene, 'bronze_zombie_windup', 50, 64, (px) => drawZombie(px, 'windup'));
  makePixelCanvas(scene, 'bronze_zombie_atk', 50, 64, (px) => drawZombie(px, 'atk'));
  makePixelCanvas(scene, 'bronze_zombie_hurt', 50, 64, (px) => drawZombie(px, 'hurt'));

  // 5. Boss 巡夜魇王·老巷心魔 (84x104) — 一阶段 / 二阶段变色
  const drawBoss = (
    px: PxFn,
    state: 'idle' | 'windup' | 'atk' | 'hurt',
    phase2: boolean
  ) => {
    const hurt = state === 'hurt';
    const cloak = hurt
      ? PALETTE.BONE_WHITE
      : state === 'windup'
        ? PALETTE.VERMILION
        : phase2
          ? PALETTE.ELITE_VIOLET
          : PALETTE.CRIMSON_DARK;
    const armor = hurt
      ? PALETTE.VERMILION
      : phase2
        ? PALETTE.VERMILION
        : PALETTE.CINNABAR;
    const horn = phase2 ? PALETTE.LAMP_AMBER : state === 'windup' ? PALETTE.LAMP_AMBER : PALETTE.ELITE_VIOLET;

    // 双角与鬼王头冠
    px(18, 2, 10, 18, PALETTE.INK_BLACK);
    px(20, 4, 6, 14, horn);
    px(56, 2, 10, 18, PALETTE.INK_BLACK);
    px(58, 4, 6, 14, horn);
    px(30, 10, 24, 10, PALETTE.INK_BLACK);
    px(32, 12, 20, 6, PALETTE.GOLD_MID);

    // 狰狞鬼面
    px(24, 18, 36, 24, PALETTE.INK_BLACK);
    px(26, 20, 32, 20, phase2 ? PALETTE.PAPER_CREAM : PALETTE.STONE_PALE);
    px(30, 25, 7, 6, phase2 ? PALETTE.LAMP_AMBER : PALETTE.VERMILION);
    px(47, 25, 7, 6, phase2 ? PALETTE.LAMP_AMBER : PALETTE.VERMILION);
    px(34, 34, 16, 4, PALETTE.INK_BLACK);

    // 宽大肩甲与披风躯干
    px(8, 38, 68, 52, PALETTE.INK_BLACK);
    px(10, 40, 64, 46, cloak);
    px(12, 42, 26, 36, armor);
    // 胸口心魔核心
    px(35, 48, 14, 14, PALETTE.INK_BLACK);
    px(37, 50, 10, 10, phase2 ? PALETTE.LAMP_AMBER : PALETTE.ELITE_VIOLET);
    px(39, 52, 6, 6, PALETTE.BONE_WHITE);

    // 战裙与双足
    px(16, 86, 18, 16, PALETTE.INK_BLACK);
    px(18, 86, 14, 14, PALETTE.ROBE_DARK);
    px(50, 86, 18, 16, PALETTE.INK_BLACK);
    px(52, 86, 14, 14, PALETTE.ROBE_DARK);

    if (state === 'windup') {
      px(0, 18, 10, 36, PALETTE.LAMP_AMBER);
      px(74, 18, 10, 36, PALETTE.LAMP_AMBER);
    } else if (state === 'atk') {
      px(0, 46, 84, 12, phase2 ? PALETTE.LAMP_AMBER : PALETTE.ELITE_VIOLET);
    } else {
      // 巨爪
      px(2, 44, 10, 26, PALETTE.INK_BLACK);
      px(4, 46, 6, 20, armor);
      px(72, 44, 10, 26, PALETTE.INK_BLACK);
      px(74, 46, 6, 20, armor);
    }
  };
  makePixelCanvas(scene, 'boss_nightmare_idle', 84, 104, (px) => drawBoss(px, 'idle', false));
  makePixelCanvas(scene, 'boss_nightmare_windup', 84, 104, (px) => drawBoss(px, 'windup', false));
  makePixelCanvas(scene, 'boss_nightmare_atk', 84, 104, (px) => drawBoss(px, 'atk', false));
  makePixelCanvas(scene, 'boss_nightmare_hurt', 84, 104, (px) => drawBoss(px, 'hurt', false));

  makePixelCanvas(scene, 'boss_nightmare_p2_idle', 84, 104, (px) => drawBoss(px, 'idle', true));
  makePixelCanvas(scene, 'boss_nightmare_p2_windup', 84, 104, (px) => drawBoss(px, 'windup', true));
  makePixelCanvas(scene, 'boss_nightmare_p2_atk', 84, 104, (px) => drawBoss(px, 'atk', true));
  makePixelCanvas(scene, 'boss_nightmare_p2_hurt', 84, 104, (px) => drawBoss(px, 'hurt', true));
}

function generatePropAndTileTextures(scene: Phaser.Scene): void {
  // 16x16 青砖块
  makePixelCanvas(scene, 'tile_brick', 16, 16, (px) => {
    px(0, 0, 16, 16, PALETTE.INK_BLACK);
    px(1, 1, 14, 6, PALETTE.BRICK_MID);
    px(1, 1, 14, 2, PALETTE.BRICK_LIGHT);
    px(1, 9, 6, 6, PALETTE.SHADOW_SLATE);
    px(9, 9, 6, 6, PALETTE.BRICK_MID);
  });

  // 16x16 单向木/屋檐平台
  makePixelCanvas(scene, 'tile_platform', 16, 16, (px) => {
    px(0, 0, 16, 11, PALETTE.INK_BLACK);
    px(0, 1, 16, 2, PALETTE.WOOD_LIGHT);
    px(0, 3, 16, 5, PALETTE.WOOD_MID);
    px(2, 8, 4, 4, PALETTE.WOOD_DARK);
    px(10, 8, 4, 4, PALETTE.WOOD_DARK);
    px(0, 8, 16, 2, PALETTE.ROOF_LIGHT);
  });

  // 油桶机关 (24x32)
  makePixelCanvas(scene, 'prop_oil_barrel', 24, 32, (px) => {
    px(2, 0, 20, 32, PALETTE.INK_BLACK);
    px(4, 2, 16, 28, PALETTE.CINNABAR);
    px(4, 2, 6, 28, PALETTE.VERMILION);
    px(3, 8, 18, 3, PALETTE.GOLD_MID);
    px(3, 21, 18, 3, PALETTE.GOLD_MID);
    px(9, 12, 6, 8, PALETTE.LAMP_AMBER);
  });

  // 吊灯机关 (24x28)
  makePixelCanvas(scene, 'prop_lantern_trap', 24, 28, (px) => {
    px(10, 0, 4, 8, PALETTE.STONE_PALE);
    px(4, 8, 16, 18, PALETTE.INK_BLACK);
    px(6, 10, 12, 14, PALETTE.GOLD_MID);
    px(8, 12, 6, 10, PALETTE.LAMP_AMBER);
  });

  // 地刺机关 (32x16) — 加朱红警示底座与亮白尖刺，在暗背景下醒目
  makePixelCanvas(scene, 'prop_floor_spike', 32, 16, (px) => {
    px(0, 11, 32, 5, PALETTE.INK_BLACK);
    px(1, 12, 30, 3, PALETTE.VERMILION);
    px(1, 11, 30, 1, PALETTE.LAMP_AMBER);
    for (let x = 2; x < 30; x += 7) {
      px(x, 2, 5, 10, PALETTE.INK_BLACK);
      px(x + 1, 3, 3, 8, PALETTE.BONE_WHITE);
      px(x + 2, 2, 1, 3, PALETTE.VERMILION);
      px(x + 3, 5, 1, 6, PALETTE.STONE_PALE);
    }
  });
}

function generateDecorTextures(scene: Phaser.Scene): void {
  // 木箱堆 (30x26)
  makePixelCanvas(scene, 'decor_crate', 30, 26, (px) => {
    px(0, 6, 20, 20, PALETTE.INK_BLACK);
    px(2, 8, 16, 16, PALETTE.WOOD_MID);
    px(2, 8, 16, 3, PALETTE.WOOD_LIGHT);
    px(2, 15, 16, 2, PALETTE.WOOD_DARK);
    px(14, 12, 16, 14, PALETTE.INK_BLACK);
    px(16, 14, 12, 10, PALETTE.WOOD_DARK);
    px(16, 14, 12, 2, PALETTE.WOOD_MID);
  });

  // 大水缸 (24x26)
  makePixelCanvas(scene, 'decor_water_jar', 24, 26, (px) => {
    px(4, 2, 16, 4, PALETTE.INK_BLACK);
    px(6, 3, 12, 2, PALETTE.STONE_PALE);
    px(2, 6, 20, 18, PALETTE.INK_BLACK);
    px(4, 8, 16, 14, PALETTE.BRICK_MID);
    px(5, 9, 6, 11, PALETTE.BRICK_LIGHT);
    px(4, 22, 16, 4, PALETTE.SHADOW_SLATE);
  });

  // 1987 老式二八自行车轮廓 (46x28)
  makePixelCanvas(scene, 'decor_bicycle', 46, 28, (px) => {
    // 前后轮
    px(2, 12, 14, 14, PALETTE.INK_BLACK);
    px(4, 14, 10, 10, PALETTE.SHADOW_SLATE);
    px(6, 16, 6, 6, PALETTE.NIGHT_INDIGO);
    px(30, 12, 14, 14, PALETTE.INK_BLACK);
    px(32, 14, 10, 10, PALETTE.SHADOW_SLATE);
    px(34, 16, 6, 6, PALETTE.NIGHT_INDIGO);
    // 车架、车座、车把
    px(8, 18, 28, 2, PALETTE.STONE_PALE);
    px(14, 10, 16, 2, PALETTE.STONE_PALE);
    px(14, 10, 2, 10, PALETTE.BRICK_LIGHT);
    px(28, 6, 2, 14, PALETTE.BRICK_LIGHT);
    px(11, 8, 7, 3, PALETTE.WOOD_DARK);
    px(27, 4, 7, 2, PALETTE.STONE_PALE);
  });

  // 武器图标 (16x16) 用于三选一/选武器/结算构筑列
  makePixelCanvas(scene, 'icon_peach_sword', 16, 16, (px) => {
    px(2, 12, 3, 3, PALETTE.GOLD_MID);
    px(4, 9, 4, 4, PALETTE.GOLD_DARK);
    px(6, 7, 4, 4, PALETTE.WOOD_LIGHT);
    px(9, 4, 4, 4, PALETTE.LAMP_AMBER);
    px(12, 1, 3, 3, PALETTE.BONE_WHITE);
  });
  makePixelCanvas(scene, 'icon_talisman', 16, 16, (px) => {
    px(4, 1, 8, 14, PALETTE.INK_BLACK);
    px(5, 2, 6, 12, PALETTE.LAMP_AMBER);
    px(7, 4, 2, 8, PALETTE.CINNABAR);
    px(6, 6, 4, 2, PALETTE.CINNABAR);
  });
  makePixelCanvas(scene, 'icon_umbrella', 16, 16, (px) => {
    px(2, 5, 12, 5, PALETTE.CINNABAR);
    px(4, 3, 8, 3, PALETTE.VERMILION);
    px(7, 2, 2, 12, PALETTE.WOOD_LIGHT);
    px(7, 13, 4, 2, PALETTE.GOLD_MID);
  });
  makePixelCanvas(scene, 'icon_soul_bell', 16, 16, (px) => {
    px(4, 3, 8, 9, PALETTE.GOLD_MID);
    px(5, 4, 6, 6, PALETTE.LAMP_AMBER);
    px(3, 11, 10, 2, PALETTE.GOLD_DARK);
    px(7, 13, 2, 2, PALETTE.SPIRIT_GLOW);
  });
  makePixelCanvas(scene, 'icon_all', 16, 16, (px) => {
    px(3, 3, 10, 10, PALETTE.SPIRIT_DARK);
    px(5, 5, 6, 6, PALETTE.SPIRIT_MID);
    px(7, 7, 2, 2, PALETTE.SPIRIT_GLOW);
  });
  // 身法/速度图标 (16x16) — 疾风飞履
  makePixelCanvas(scene, 'icon_swift', 16, 16, (px) => {
    px(2, 5, 6, 2, PALETTE.SPIRIT_GLOW);
    px(1, 8, 5, 2, PALETTE.PAPER_CREAM);
    px(6, 4, 6, 8, PALETTE.ROBE_MID);
    px(5, 10, 9, 4, PALETTE.GOLD_MID);
    px(8, 5, 3, 4, PALETTE.BONE_WHITE);
  });
  // 生存/回血图标 (16x16) — 朱砂回春心/葫芦
  makePixelCanvas(scene, 'icon_survival', 16, 16, (px) => {
    px(3, 3, 4, 4, PALETTE.VERMILION);
    px(9, 3, 4, 4, PALETTE.VERMILION);
    px(2, 5, 12, 5, PALETTE.VERMILION);
    px(4, 9, 8, 3, PALETTE.CINNABAR);
    px(6, 12, 4, 2, PALETTE.CRIMSON_DARK);
    px(4, 5, 3, 2, PALETTE.BONE_WHITE);
  });
  // 暴击/伤害图标 (16x16) — 破煞星芒
  makePixelCanvas(scene, 'icon_crit', 16, 16, (px) => {
    px(7, 1, 2, 14, PALETTE.LAMP_AMBER);
    px(1, 7, 14, 2, PALETTE.LAMP_AMBER);
    px(4, 4, 8, 8, PALETTE.VERMILION);
    px(6, 6, 4, 4, PALETTE.BONE_WHITE);
  });
  // 冷却/灵力图标 (16x16) — 定神香炉/沙漏
  makePixelCanvas(scene, 'icon_cooldown', 16, 16, (px) => {
    px(3, 2, 10, 2, PALETTE.GOLD_MID);
    px(4, 4, 8, 3, PALETTE.SPIRIT_GLOW);
    px(6, 7, 4, 2, PALETTE.PAPER_CREAM);
    px(4, 9, 8, 3, PALETTE.SPIRIT_MID);
    px(3, 12, 10, 2, PALETTE.GOLD_MID);
  });
  // HUD 技能图标 (14x14)
  makePixelCanvas(scene, 'hud_icon_skill', 14, 14, (px) => {
    px(6, 1, 2, 12, PALETTE.SPIRIT_GLOW);
    px(1, 6, 12, 2, PALETTE.SPIRIT_GLOW);
    px(4, 4, 6, 6, PALETTE.LAMP_AMBER);
    px(6, 6, 2, 2, PALETTE.BONE_WHITE);
  });
  // HUD 翻滚图标 (14x14)
  makePixelCanvas(scene, 'hud_icon_roll', 14, 14, (px) => {
    px(1, 4, 7, 2, PALETTE.PAPER_CREAM);
    px(2, 8, 6, 2, PALETTE.SPIRIT_GLOW);
    px(7, 3, 5, 8, PALETTE.ROBE_MID);
    px(8, 4, 3, 3, PALETTE.SKIN_LIGHT);
  });
}

function generateProjectileAndSlashTextures(scene: Phaser.Scene): void {
  // 灵符弹 (14x8)
  makePixelCanvas(scene, 'proj_talisman', 14, 8, (px) => {
    px(0, 0, 14, 8, PALETTE.INK_BLACK);
    px(1, 1, 12, 6, PALETTE.LAMP_AMBER);
    px(3, 2, 8, 4, PALETTE.CINNABAR);
  });

  // 镇煞剑气 (28x44) — 加大加亮
  makePixelCanvas(scene, 'proj_sword_wave', 28, 44, (px) => {
    px(4, 0, 18, 44, PALETTE.INK_BLACK);
    px(6, 2, 14, 40, PALETTE.EMBER_ORANGE);
    px(9, 4, 10, 36, PALETTE.LAMP_AMBER);
    px(13, 6, 6, 32, PALETTE.BONE_WHITE);
  });

  // 鬼火弹 (12x12)
  makePixelCanvas(scene, 'proj_wisp', 12, 12, (px) => {
    px(1, 1, 10, 10, PALETTE.INK_BLACK);
    px(2, 2, 8, 8, PALETTE.SPIRIT_MID);
    px(3, 3, 4, 4, PALETTE.SPIRIT_GLOW);
  });

  // Boss 紫煞弹 (16x16)
  makePixelCanvas(scene, 'proj_boss_orb', 16, 16, (px) => {
    px(1, 1, 14, 14, PALETTE.INK_BLACK);
    px(2, 2, 12, 12, PALETTE.ELITE_VIOLET);
    px(5, 5, 6, 6, PALETTE.VERMILION);
    px(6, 6, 3, 3, PALETTE.LAMP_AMBER);
  });

  // 刀光弧 3 帧（加大加亮，72x56）
  const drawSlashArc = (px: PxFn, frame: 0 | 1 | 2, crit: boolean) => {
    const outer = crit ? PALETTE.VERMILION : PALETTE.EMBER_ORANGE;
    const mid = crit ? PALETTE.LAMP_AMBER : PALETTE.LAMP_AMBER;
    const core = PALETTE.BONE_WHITE;
    if (frame === 0) {
      px(8, 4, 20, 8, outer);
      px(18, 8, 22, 10, mid);
      px(28, 12, 18, 10, core);
    } else if (frame === 1) {
      px(6, 4, 28, 8, outer);
      px(20, 8, 32, 12, mid);
      px(36, 16, 26, 18, core);
      px(26, 32, 28, 12, mid);
      px(12, 42, 24, 8, outer);
    } else {
      px(36, 16, 22, 10, outer);
      px(42, 24, 18, 12, mid);
      px(28, 36, 22, 8, outer);
    }
  };
  makePixelCanvas(scene, 'slash_arc_0', 72, 56, (px) => drawSlashArc(px, 0, false));
  makePixelCanvas(scene, 'slash_arc_1', 72, 56, (px) => drawSlashArc(px, 1, false));
  makePixelCanvas(scene, 'slash_arc_2', 72, 56, (px) => drawSlashArc(px, 2, false));
  makePixelCanvas(scene, 'slash_crit_0', 72, 56, (px) => drawSlashArc(px, 0, true));
  makePixelCanvas(scene, 'slash_crit_1', 72, 56, (px) => drawSlashArc(px, 1, true));
  makePixelCanvas(scene, 'slash_crit_2', 72, 56, (px) => drawSlashArc(px, 2, true));

  // 出口指引箭头 (24x20)
  makePixelCanvas(scene, 'ui_exit_arrow', 24, 20, (px) => {
    px(2, 7, 12, 6, PALETTE.INK_BLACK);
    px(11, 2, 11, 16, PALETTE.INK_BLACK);
    px(3, 8, 10, 4, PALETTE.LAMP_AMBER);
    px(12, 4, 3, 12, PALETTE.LAMP_AMBER);
    px(15, 6, 3, 8, PALETTE.BONE_WHITE);
    px(18, 8, 3, 4, PALETTE.BONE_WHITE);
  });
}
