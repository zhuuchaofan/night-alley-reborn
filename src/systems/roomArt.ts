import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { RoomTemplate } from '../types';
import { makePixelText } from './uiHelpers';

/**
 * 绘制分层主题背景与平台支撑结构（严格调色板实色，零 alpha）。
 */
export function drawLayeredRoom(scene: Phaser.Scene, room: RoomTemplate): void {
  // 1. 远景夜空与水平分层色带
  scene.add.rectangle(320, 180, 640, 360, hexToInt(room.skyColor)).setDepth(0);
  scene.add.rectangle(320, 210, 640, 180, hexToInt(PALETTE.NIGHT_INDIGO)).setDepth(1);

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

  // 远景屋顶剪影与飞檐
  drawDistantRoofs(scene, room.id);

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
    { x: 64, y: 186, w: 128, h: 120 },
    { x: 204, y: 174, w: 112, h: 144 },
    { x: 432, y: 182, w: 136, h: 130 },
    { x: 576, y: 168, w: 128, h: 156 },
  ];

  buildings.forEach((b) => {
    const topY = b.y - b.h / 2;
    scene.add.rectangle(b.x, b.y, b.w, b.h, roofDark).setDepth(3);
    // 坡顶与飞檐翘角
    scene.add.rectangle(b.x, topY, b.w + 12, 8, roofLight).setDepth(3);
    scene.add.rectangle(b.x, topY - 6, b.w - 14, 6, ridgeCol).setDepth(3);
    scene.add.rectangle(b.x - b.w / 2 - 4, topY - 4, 8, 6, roofLight).setDepth(3);
    scene.add.rectangle(b.x + b.w / 2 + 4, topY - 4, 8, 6, roofLight).setDepth(3);
  });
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

  // 木门与格子窗
  const facades = [72, 268, 536];
  facades.forEach((fx, idx) => {
    // 门框
    scene.add.rectangle(fx, 276, 36, 72, woodDark).setDepth(5);
    scene.add.rectangle(fx, 278, 28, 68, woodMid).setDepth(5);
    scene.add.rectangle(fx - 4, 278, 2, 68, hexToInt(PALETTE.INK_BLACK)).setDepth(5);
    // 格子窗
    const wx = fx + (idx % 2 === 0 ? 54 : -54);
    scene.add.rectangle(wx, 252, 34, 30, woodDark).setDepth(5);
    scene.add.rectangle(wx, 252, 26, 22, idx === 1 ? warmWin : hexToInt(PALETTE.NIGHT_INDIGO)).setDepth(5);
    scene.add.rectangle(wx, 252, 26, 2, woodDark).setDepth(6);
    scene.add.rectangle(wx, 252, 2, 22, woodDark).setDepth(6);
  });

  // 主题招牌与灯笼
  if (room.id === 'market' || room.id === 'alley') {
    const signs = [
      { x: 178, y: 156, label: '茶' },
      { x: 422, y: 150, label: '当' },
    ];
    signs.forEach((s) => {
      scene.add.rectangle(s.x, s.y, 24, 44, woodDark).setStrokeStyle(2, accent).setDepth(6);
      makePixelText(scene, s.x, s.y, s.label, 12, PALETTE.LAMP_AMBER).setDepth(7);
    });
  }

  // 晾衣绳与挂衣轮廓（生活气息）
  if (room.id === 'alley' || room.id === 'back_alley') {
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
