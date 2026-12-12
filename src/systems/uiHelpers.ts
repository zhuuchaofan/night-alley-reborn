import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { sound } from './audio';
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
  originY = 0.5
): Phaser.GameObjects.Text {
  const t = scene.add
    .text(Math.round(x), Math.round(y), text, {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: `${sizePx}px`,
      color,
      fontStyle: 'bold',
    })
    .setOrigin(originX, originY);
  // 禁用高分辨率缩放插值，保持像素锐利
  t.setResolution(1);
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
    textColor?: string;
    fontSize?: number;
  }
): { bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; destroy: () => void } {
  const bgCol = hexToInt(opts?.bg ?? PALETTE.SHADOW_SLATE);
  const hoverCol = hexToInt(opts?.hoverBg ?? PALETTE.BRICK_MID);
  const borderCol = hexToInt(opts?.border ?? PALETTE.GOLD_MID);

  const bg = scene.add
    .rectangle(Math.round(x), Math.round(y), w, h, bgCol)
    .setStrokeStyle(2, borderCol)
    .setInteractive({ useHandCursor: true });

  const text = makePixelText(
    scene,
    x,
    y,
    label,
    opts?.fontSize ?? 12,
    opts?.textColor ?? PALETTE.BONE_WHITE
  );

  bg.on('pointerover', () => {
    bg.setFillStyle(hoverCol);
  });
  bg.on('pointerout', () => {
    bg.setFillStyle(bgCol);
  });
  bg.on('pointerdown', () => {
    onClick();
  });

  return {
    bg,
    text,
    destroy: () => {
      bg.destroy();
      text.destroy();
    },
  };
}

export function addMuteButton(scene: Phaser.Scene, x = 602, y = 18): Phaser.GameObjects.Text {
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
