import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { RoomTemplate } from '../types';
import { makePixelText } from './uiHelpers';

/**
 * 绘制分层主题背景与平台支撑结构（严格调色板实色，零 alpha）。
 */
export function drawLayeredRoom(scene: Phaser.Scene, room: RoomTemplate): void {
  // 1. 远景夜空与水平分层色带（减少纯黑面积，增加夜色层次）
  scene.add.rectangle(320, 180, 640, 360, hexToInt(room.skyColor)).setDepth(0);
  scene.add.rectangle(320, 195, 640, 220, hexToInt(PALETTE.NIGHT_INDIGO)).setDepth(1);
  scene.add.rectangle(320, 255, 640, 110, hexToInt(PALETTE.ROOF_DARK)).setDepth(1);

  // 远景像素星点（严格 2x2 实色）
  const stars = [
    [52, 48],
    [138, 62],
    [224, 44],
    [340, 56],
    [432, 42],
    [588, 52],
  ];
  stars.forEach(([sx, sy], i) => {
    scene.add
      .rectangle(sx, sy, 2, 2, hexToInt(i % 2 === 0 ? PALETTE.PAPER_CREAM : PALETTE.STONE_PALE))
      .setDepth(1);
  });

  // 月亮（分层像素圆盘，无 alpha）
  const moonX = room.id === 'boss_altar' ? 320 : 540;
  const moonY = room.id === 'boss_altar' ? 76 : 68;
  const moonCol = room.id === 'boss_altar' ? PALETTE.VERMILION : PALETTE.PAPER_CREAM;
  const haloCol = room.id === 'boss_altar' ? PALETTE.CRIMSON_DARK : PALETTE.SHADOW_SLATE;
  scene.add.rectangle(moonX, moonY, 44, 44, hexToInt(haloCol)).setDepth(1);
  scene.add.rectangle(moonX, moonY, 32, 32, hexToInt(moonCol)).setDepth(2);
  scene.add.rectangle(moonX - 4, moonY - 4, 20, 20, hexToInt(room.id === 'boss_altar' ? PALETTE.EMBER_ORANGE : PALETTE.BONE_WHITE)).setDepth(2);

  // 远景屋顶剪影、远景楼群与电线杆/电线
  drawDistantRoofs(scene, room.id);
  drawOverheadPowerLines(scene, room.id);

  // 2. 中景砖墙、门窗、招牌、灯笼、晾衣绳
  if (room.id === 'boss_altar') {
    drawBossAltarBackdrop(scene);
  } else {
    drawMidgroundAlley(scene, room);
  }

  // 3. 平台支撑结构与屋檐逻辑（消除悬空棍）
  drawPlatformSupports(scene, room);

  // 4. 近景地面砖缝与程序化像素杂物（木箱、水缸、自行车）
  drawNeargroundProps(scene, room);
}

function drawDistantRoofs(scene: Phaser.Scene, themeId: string): void {
  const roofDark = hexToInt(PALETTE.ROOF_DARK);
  const roofLight = hexToInt(PALETTE.ROOF_LIGHT);
  const ridgeCol = hexToInt(themeId === 'boss_altar' ? PALETTE.CRIMSON_DARK : PALETTE.SHADOW_SLATE);

  const buildings = [
    { x: 58, y: 186, w: 116, h: 132, winRows: 3 },
    { x: 182, y: 168, w: 108, h: 162, winRows: 4 },
    { x: 306, y: 182, w: 118, h: 138, winRows: 3 },
    { x: 432, y: 174, w: 124, h: 152, winRows: 4 },
    { x: 572, y: 162, w: 132, h: 176, winRows: 4 },
  ];

  buildings.forEach((b, idx) => {
    const topY = b.y - b.h / 2;
    scene.add.rectangle(b.x, b.y, b.w, b.h, roofDark).setDepth(3);
    // 坡顶与飞檐翘角
    scene.add.rectangle(b.x, topY, b.w + 12, 8, roofLight).setDepth(3);
    scene.add.rectangle(b.x, topY - 6, b.w - 14, 6, ridgeCol).setDepth(3);
    scene.add.rectangle(b.x - b.w / 2 - 4, topY - 4, 8, 6, roofLight).setDepth(3);
    scene.add.rectangle(b.x + b.w / 2 + 4, topY - 4, 8, 6, roofLight).setDepth(3);
    // 远景楼群零星窗光
    for (let r = 0; r < b.winRows; r++) {
      for (let c = -1; c <= 1; c++) {
        if ((idx + r + c) % 2 === 0) {
          const wx = b.x + c * 22;
          const wy = topY + 20 + r * 20;
          scene.add.rectangle(wx, wy, 8, 10, hexToInt((r + idx) % 3 === 0 ? PALETTE.GOLD_DARK : PALETTE.SHADOW_SLATE)).setDepth(3);
        }
      }
    }
  });
}

function drawOverheadPowerLines(scene: Phaser.Scene, themeId: string): void {
  if (themeId === 'boss_altar') return;
  const poleCol = hexToInt(PALETTE.WOOD_DARK);
  const wireCol = hexToInt(PALETTE.BRICK_LIGHT);
  // 电线杆与横担
  [44, 336, 608].forEach((px) => {
    scene.add.rectangle(px, 198, 6, 228, poleCol).setDepth(4);
    scene.add.rectangle(px, 88, 28, 4, hexToInt(PALETTE.STONE_PALE)).setDepth(4);
  });
  // 架空电线（分段折线模拟下垂）
  const g = scene.add.graphics().setDepth(4);
  g.lineStyle(1, wireCol);
  g.beginPath();
  g.moveTo(44, 88);
  g.lineTo(190, 104);
  g.lineTo(336, 88);
  g.lineTo(472, 102);
  g.lineTo(608, 88);
  g.strokePath();

  g.lineStyle(1, hexToInt(PALETTE.SHADOW_SLATE));
  g.beginPath();
  g.moveTo(44, 96);
  g.lineTo(190, 114);
  g.lineTo(336, 96);
  g.lineTo(472, 112);
  g.lineTo(608, 96);
  g.strokePath();
}

function drawMidgroundAlley(scene: Phaser.Scene, room: RoomTemplate): void {
  const wallCol = hexToInt(room.wallColor);
  const brickLine = hexToInt(PALETTE.SHADOW_SLATE);
  const woodDark = hexToInt(PALETTE.WOOD_DARK);
  const woodMid = hexToInt(PALETTE.WOOD_MID);
  const warmWin = hexToInt(PALETTE.GOLD_DARK);
  const lamp = hexToInt(PALETTE.LAMP_AMBER);
  const accent = hexToInt(room.accentColor);

  // 中景低墙与砖缝
  scene.add.rectangle(320, 266, 640, 92, wallCol).setDepth(4);
  for (let y = 228; y <= 300; y += 18) {
    scene.add.rectangle(320, y, 640, 2, brickLine).setDepth(4);
  }

  // 木门、暖色窗光与墙贴海报
  const facades = [72, 268, 536];
  facades.forEach((fx, idx) => {
    // 门框
    scene.add.rectangle(fx, 276, 36, 72, woodDark).setDepth(5);
    scene.add.rectangle(fx, 278, 28, 68, woodMid).setDepth(5);
    scene.add.rectangle(fx - 4, 278, 2, 68, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
    // 格子窗 + 暖光
    const wx = fx + (idx % 2 === 0 ? 54 : -54);
    scene.add.rectangle(wx, 252, 34, 30, woodDark).setDepth(5);
    scene.add.rectangle(wx, 252, 26, 22, idx !== 2 ? warmWin : hexToInt(PALETTE.NIGHT_INDIGO)).setDepth(5);
    if (idx !== 2) {
      scene.add.rectangle(wx, 252, 16, 12, lamp).setDepth(5);
    }
    scene.add.rectangle(wx, 252, 26, 2, woodDark).setDepth(6);
    scene.add.rectangle(wx, 252, 2, 22, woodDark).setDepth(6);
  });

  // 墙贴老海报/告示
  const posters = [
    { x: 174, y: 266, col: PALETTE.PAPER_CREAM, mark: PALETTE.CINNABAR },
    { x: 344, y: 268, col: PALETTE.LAMP_AMBER, mark: PALETTE.INK_BLACK },
    { x: 434, y: 264, col: PALETTE.PAPER_CREAM, mark: PALETTE.ROBE_MID },
  ];
  posters.forEach((p) => {
    scene.add.rectangle(p.x, p.y, 14, 18, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
    scene.add.rectangle(p.x, p.y, 12, 16, hexToInt(p.col)).setDepth(5);
    scene.add.rectangle(p.x, p.y - 3, 8, 4, hexToInt(p.mark)).setDepth(6);
  });

  // 街边摊位/棚屋（巷口、夜市、后巷）
  if (room.id === 'alley' || room.id === 'market' || room.id === 'back_alley') {
    const stallX = room.id === 'market' ? 390 : 388;
    scene.add.rectangle(stallX, 286, 68, 52, woodDark).setDepth(5);
    scene.add.rectangle(stallX, 260, 76, 10, hexToInt(PALETTE.CINNABAR)).setDepth(6);
    scene.add.rectangle(stallX - 18, 260, 12, 10, hexToInt(PALETTE.PAPER_CREAM)).setDepth(6);
    scene.add.rectangle(stallX + 18, 260, 12, 10, hexToInt(PALETTE.PAPER_CREAM)).setDepth(6);
    scene.add.rectangle(stallX, 274, 52, 16, hexToInt(PALETTE.GOLD_DARK)).setDepth(6);
  }

  // 宗祠专属：牌匾、香炉、烛火
  if (room.id === 'shrine') {
    scene.add.rectangle(320, 134, 96, 30, woodDark).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID)).setDepth(6);
    makePixelText(scene, 320, 134, '老巷宗祠', 12, PALETTE.LAMP_AMBER).setDepth(7);
    // 香炉与香烟
    scene.add.rectangle(320, 294, 34, 18, hexToInt(PALETTE.GOLD_DARK)).setStrokeStyle(1, hexToInt(PALETTE.GOLD_MID)).setDepth(6);
    scene.add.rectangle(316, 276, 2, 10, hexToInt(PALETTE.STONE_PALE)).setDepth(6);
    scene.add.rectangle(324, 272, 2, 12, hexToInt(PALETTE.PAPER_CREAM)).setDepth(6);
    // 双烛台与烛火
    [262, 378].forEach((cx) => {
      scene.add.rectangle(cx, 288, 6, 32, hexToInt(PALETTE.GOLD_MID)).setDepth(6);
      scene.add.rectangle(cx, 268, 4, 8, hexToInt(PALETTE.CINNABAR)).setDepth(6);
      scene.add.rectangle(cx, 261, 4, 6, lamp).setDepth(7);
      scene.add.rectangle(cx, 260, 2, 3, hexToInt(PALETTE.BONE_WHITE)).setDepth(7);
    });
  }

  // 瓦檐高屋专属：天台水塔、晾衣竿、窗灯烟囱
  if (room.id === 'rooftop') {
    scene.add.rectangle(94, 240, 26, 28, hexToInt(PALETTE.ROOF_LIGHT)).setDepth(5);
    scene.add.rectangle(546, 236, 24, 34, hexToInt(PALETTE.BRICK_MID)).setDepth(5);
    scene.add.rectangle(546, 214, 10, 10, hexToInt(PALETTE.STONE_PALE)).setDepth(5);
  }

  // 主题招牌与灯笼
  if (room.id === 'market' || room.id === 'alley' || room.id === 'back_alley') {
    const signs = [
      { x: 178, y: 156, label: room.id === 'back_alley' ? '药' : '茶' },
      { x: 422, y: 150, label: room.id === 'market' ? '面' : '当' },
    ];
    signs.forEach((s) => {
      scene.add.rectangle(s.x, s.y, 28, 46, woodDark).setStrokeStyle(2, accent).setDepth(6);
      makePixelText(scene, s.x, s.y, s.label, 14, PALETTE.LAMP_AMBER).setDepth(7);
    });
  }

  // 晾衣绳与挂衣轮廓（生活气息）
  if (room.id === 'alley' || room.id === 'back_alley' || room.id === 'rooftop') {
    scene.add.rectangle(320, 146, 250, 2, hexToInt(PALETTE.STONE_PALE)).setDepth(5);
    [244, 296, 356, 396].forEach((cx, i) => {
      const col = i % 2 === 0 ? PALETTE.ROBE_MID : PALETTE.PAPER_CREAM;
      scene.add.rectangle(cx, 158, 16, 22, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
      scene.add.rectangle(cx, 158, 12, 18, hexToInt(col)).setDepth(6);
    });
  }

  // 老巷路灯柱与红灯笼
  [148, 492].forEach((lx) => {
    scene.add.rectangle(lx, 218, 6, 188, hexToInt(PALETTE.STONE_PALE)).setDepth(6);
    scene.add.rectangle(lx, 126, 22, 6, woodDark).setDepth(6);
    scene.add.rectangle(lx, 134, 14, 14, hexToInt(PALETTE.CINNABAR)).setDepth(7);
    scene.add.rectangle(lx, 134, 6, 8, lamp).setDepth(7);
  });
}

function drawBossAltarBackdrop(scene: Phaser.Scene): void {
  // 分级雾层色块（绝不用整屏纯红）
  scene.add.rectangle(320, 286, 640, 52, hexToInt(PALETTE.SHADOW_SLATE)).setDepth(4);
  scene.add.rectangle(320, 266, 640, 24, hexToInt(PALETTE.BRICK_MID)).setDepth(4);
  scene.add.rectangle(320, 250, 640, 12, hexToInt(PALETTE.CRIMSON_DARK)).setDepth(4);

  // 牌坊（双朱红立柱 + 飞檐横梁）
  [124, 516].forEach((px) => {
    scene.add.rectangle(px, 212, 22, 200, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
    scene.add.rectangle(px, 212, 16, 196, hexToInt(PALETTE.CRIMSON_DARK)).setDepth(5);
    scene.add.rectangle(px - 3, 212, 4, 196, hexToInt(PALETTE.CINNABAR)).setDepth(5);
  });
  scene.add.rectangle(320, 114, 440, 18, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
  scene.add.rectangle(320, 114, 432, 12, hexToInt(PALETTE.ROOF_DARK)).setDepth(5);
  scene.add.rectangle(320, 108, 448, 6, hexToInt(PALETTE.GOLD_MID)).setDepth(6);

  // 中央祭坛与香炉牌位
  scene.add.rectangle(320, 286, 128, 52, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(2, hexToInt(PALETTE.BRICK_LIGHT)).setDepth(5);
  scene.add.rectangle(320, 244, 72, 34, hexToInt(PALETTE.WOOD_DARK)).setStrokeStyle(2, hexToInt(PALETTE.GOLD_MID)).setDepth(5);
  scene.add.rectangle(320, 242, 18, 22, hexToInt(PALETTE.INK_BLACK)).setDepth(6);
  scene.add.rectangle(320, 242, 12, 18, hexToInt(PALETTE.ELITE_VIOLET)).setDepth(6);

  // 一排红灯笼
  for (let lx = 180; lx <= 460; lx += 70) {
    scene.add.rectangle(lx, 128, 4, 12, hexToInt(PALETTE.GOLD_DARK)).setDepth(6);
    scene.add.rectangle(lx, 140, 16, 18, hexToInt(PALETTE.INK_BLACK)).setDepth(6);
    scene.add.rectangle(lx, 140, 12, 14, hexToInt(PALETTE.CINNABAR)).setDepth(6);
    scene.add.rectangle(lx, 140, 4, 8, hexToInt(PALETTE.VERMILION)).setDepth(6);
  }
}

function drawPlatformSupports(scene: Phaser.Scene, room: RoomTemplate): void {
  const woodDark = hexToInt(PALETTE.WOOD_DARK);
  const woodMid = hexToInt(PALETTE.WOOD_MID);
  const roofDark = hexToInt(PALETTE.ROOF_DARK);
  const ink = hexToInt(PALETTE.INK_BLACK);

  room.platforms.forEach((p) => {
    if (!p.oneWay) return;
    // 在单向平台下方绘制木柱/屋檐斜撑，支撑到地面或下方墙体
    const leftPostX = p.x + 12;
    const rightPostX = p.x + p.w - 12;
    const topY = p.y + 10;
    const bottomY = 312;
    const postH = Math.max(8, bottomY - topY);

    // 平台下沿斜撑/屋檐瓦裙
    scene.add.rectangle(p.x + p.w / 2, topY + 3, p.w - 4, 6, roofDark).setDepth(8);
    scene.add.rectangle(p.x + 14, topY + 8, 18, 6, woodMid).setDepth(8);
    scene.add.rectangle(p.x + p.w - 14, topY + 8, 18, 6, woodMid).setDepth(8);

    // 可跳上平台视觉暗示：边缘亮金高光与两端角标
    scene.add.rectangle(p.x + p.w / 2, p.y + 1, p.w, 2, hexToInt(PALETTE.LAMP_AMBER)).setDepth(11);
    scene.add.rectangle(p.x + 2, p.y + 2, 4, 4, hexToInt(PALETTE.BONE_WHITE)).setDepth(11);
    scene.add.rectangle(p.x + p.w - 2, p.y + 2, 4, 4, hexToInt(PALETTE.BONE_WHITE)).setDepth(11);
    for (let sx = p.x + 16; sx < p.x + p.w - 16; sx += 20) {
      scene.add.rectangle(sx, p.y + 10, 8, 2, hexToInt(PALETTE.GOLD_MID)).setDepth(11);
    }

    // 两侧木柱支撑落地
    [leftPostX, rightPostX].forEach((px) => {
      scene.add.rectangle(px, topY + postH / 2, 8, postH, ink).setDepth(7);
      scene.add.rectangle(px, topY + postH / 2, 4, postH, woodDark).setDepth(7);
    });
  });
}

function drawNeargroundProps(scene: Phaser.Scene, room: RoomTemplate): void {
  // 地面砖缝高光条
  scene.add.rectangle(320, 313, 640, 2, hexToInt(PALETTE.BRICK_LIGHT)).setDepth(12);

  if (room.id === 'rooftop') return;

  if (room.id === 'alley' || room.id === 'back_alley') {
    scene.add.image(56, 299, 'decor_crate').setDepth(9);
    scene.add.image(584, 298, 'decor_bicycle').setDepth(9);
    scene.add.image(252, 299, 'decor_water_jar').setDepth(9);
  } else if (room.id === 'market') {
    scene.add.image(62, 299, 'decor_water_jar').setDepth(9);
    scene.add.image(576, 299, 'decor_crate').setDepth(9);
  } else if (room.id === 'shrine') {
    scene.add.image(118, 299, 'decor_water_jar').setDepth(9);
    scene.add.image(524, 299, 'decor_water_jar').setDepth(9);
  }
}
