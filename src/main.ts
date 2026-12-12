import Phaser from 'phaser';
import { PALETTE } from './data/palette';
import { BattleScene } from './scenes/BattleScene';
import { EventShopRestScene } from './scenes/EventShopRestScene';
import { MapScene } from './scenes/MapScene';
import { MenuScene } from './scenes/MenuScene';
import { ResultScene } from './scenes/ResultScene';
import { WeaponSelectScene } from './scenes/WeaponSelectScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 640,
  height: 360,
  backgroundColor: PALETTE.INK_BLACK,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 980 },
      debug: false,
    },
  },
  scene: [
    MenuScene,
    WeaponSelectScene,
    BattleScene,
    MapScene,
    EventShopRestScene,
    ResultScene,
  ],
};

import { runManager } from './systems/runState';

const game = new Phaser.Game(config);
// 暴露只读调试句柄以便 E2E 验证状态与截图（不干预正常玩法）
(window as unknown as { __NIGHT_ALLEY_GAME__?: Phaser.Game; __NIGHT_ALLEY_RUN__?: typeof runManager }).__NIGHT_ALLEY_GAME__ = game;
(window as unknown as { __NIGHT_ALLEY_RUN__?: typeof runManager }).__NIGHT_ALLEY_RUN__ = runManager;
