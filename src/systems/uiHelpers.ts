import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { sound } from './audio';
import { PixelText, PixelTextOptions } from './pixelFont';
import { runManager } from './runState';
import { saveMetaSave } from './save';

export function makePixelText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  sizePx = 12,
  color: string = PALETTE.BONE_WHITE,
  originX = 0.5,
  originY = 0.5,
  extra?: Partial<PixelTextOptions>
): PixelText {
  const scale = extra?.scale ?? (sizePx >= 20 ? 2 : 1);
  const t = new PixelText(scene, Math.round(x), Math.round(y), text, {
    color,
    shadow: extra?.shadow ?? true,
    shadowColor: extra?.shadowColor ?? PALETTE.INK_BLACK,
    wordWrapWidth: extra?.wordWrapWidth ?? 0,
    align: extra?.align ?? 'center',
    lineSpacing: extra?.lineSpacing ?? 2,
    scale,
  });
  t.setOrigin(originX, originY);
  return t;
}

export function makePixelButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  opts?: {
    bg?: string;
    hoverBg?: string;
    border?: string;
    hoverBorder?: string;
    textColor?: string;
    fontSize?: number;
  }
): {
  bg: Phaser.GameObjects.Rectangle;
  bevel: Phaser.GameObjects.Rectangle;
  text: PixelText;
  destroy: () => void;
} {
  const bgCol = hexToInt(opts?.bg ?? PALETTE.SHADOW_SLATE);
  const hoverCol = hexToInt(opts?.hoverBg ?? PALETTE.BRICK_MID);
  const borderCol = hexToInt(opts?.border ?? PALETTE.GOLD_MID);
  const hoverBorderCol = hexToInt(opts?.hoverBorder ?? PALETTE.LAMP_AMBER);
  const rx = Math.round(x);
  const ry = Math.round(y);

  const bg = scene.add
    .rectangle(rx, ry, w, h, bgCol)
    .setStrokeStyle(2, borderCol)
    .setInteractive({ useHandCursor: true });

  const bevel = scene.add
    .rectangle(rx, ry - Math.floor(h / 2) + 2, Math.max(4, w - 6), 2, hexToInt(PALETTE.STONE_PALE))
    .setOrigin(0.5);

  const text = makePixelText(
    scene,
    rx,
    ry,
    label,
    opts?.fontSize ?? 12,
    opts?.textColor ?? PALETTE.BONE_WHITE
  );

  bg.on('pointerover', () => {
    bg.setFillStyle(hoverCol).setStrokeStyle(2, hoverBorderCol);
    bevel.setFillStyle(hexToInt(PALETTE.LAMP_AMBER));
    text.setColor(PALETTE.LAMP_AMBER);
  });
  bg.on('pointerout', () => {
    bg.setFillStyle(bgCol).setStrokeStyle(2, borderCol);
    bevel.setFillStyle(hexToInt(PALETTE.STONE_PALE));
    text.setColor(opts?.textColor ?? PALETTE.BONE_WHITE);
    bg.y = ry;
    bevel.y = ry - Math.floor(h / 2) + 2;
    text.y = ry;
  });
  bg.on('pointerdown', () => {
    bg.y = ry + 1;
    bevel.y = ry - Math.floor(h / 2) + 3;
    text.y = ry + 1;
    onClick();
  });
  bg.on('pointerup', () => {
    bg.y = ry;
    bevel.y = ry - Math.floor(h / 2) + 2;
    text.y = ry;
  });

  return {
    bg,
    bevel,
    text,
    destroy: () => {
      bg.destroy();
      bevel.destroy();
      text.destroy();
    },
  };
}

export function addMuteButton(scene: Phaser.Scene, x = 602, y = 18): PixelText {
  const label = () => (sound.isMuted() ? '[静音]' : '[音效]');
  const btn = makePixelText(scene, x, y, label(), 11, PALETTE.LAMP_AMBER, 0.5, 0.5)
    .setInteractive({ useHandCursor: true })
    .setScrollFactor(0)
    .setDepth(120);

  btn.on('pointerdown', () => {
    const next = !sound.isMuted();
    sound.setMuted(next);
    runManager.meta.muted = next;
    saveMetaSave(runManager.meta);
    btn.setText(label());
  });
  return btn;
}
