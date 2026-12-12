import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../data/palette';
import { makePixelText } from './uiHelpers';

export interface VirtualInputState {
  left: boolean;
  right: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  attackJustPressed: boolean;
  rollJustPressed: boolean;
  skillJustPressed: boolean;
}

export class TouchControls {
  public state: VirtualInputState = {
    left: false,
    right: false,
    jumpJustPressed: false,
    jumpHeld: false,
    attackJustPressed: false,
    rollJustPressed: false,
    skillJustPressed: false,
  };

  private container: Phaser.GameObjects.Container;
  private visible = false;

  constructor(scene: Phaser.Scene) {
    this.container = scene.add.container(0, 0).setDepth(110).setScrollFactor(0);

    const isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    this.visible = isTouchDevice;
    this.container.setVisible(this.visible);

    const makePadBtn = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      onDown: () => void,
      onUp?: () => void
    ) => {
      const rect = scene.add
        .rectangle(x, y, w, h, hexToInt(PALETTE.SHADOW_SLATE))
        .setStrokeStyle(2, hexToInt(PALETTE.STONE_PALE))
        .setInteractive();
      const txt = makePixelText(scene, x, y, label, 11, PALETTE.BONE_WHITE);
      rect.on('pointerdown', onDown);
      if (onUp) {
        rect.on('pointerup', onUp);
        rect.on('pointerout', onUp);
      }
      this.container.add([rect, txt]);
    };

    // 左侧方向键
    makePadBtn(40, 326, 44, 38, '左', () => (this.state.left = true), () => (this.state.left = false));
    makePadBtn(92, 326, 44, 38, '右', () => (this.state.right = true), () => (this.state.right = false));

    // 右侧动作键
    makePadBtn(484, 326, 42, 38, '滚', () => (this.state.rollJustPressed = true));
    makePadBtn(534, 326, 42, 38, '技', () => (this.state.skillJustPressed = true));
    makePadBtn(588, 326, 46, 38, '攻', () => (this.state.attackJustPressed = true));
    makePadBtn(
      588,
      278,
      46,
      36,
      '跳',
      () => {
        this.state.jumpJustPressed = true;
        this.state.jumpHeld = true;
      },
      () => {
        this.state.jumpHeld = false;
      }
    );
  }

  public toggleVisible(): boolean {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);
    return this.visible;
  }

  public consumeFrameEdges(): void {
    this.state.jumpJustPressed = false;
    this.state.attackJustPressed = false;
    this.state.rollJustPressed = false;
    this.state.skillJustPressed = false;
  }
}
