import Phaser from 'phaser';
import { ELITE_AFFIXES, ENEMIES } from '../data/enemies';
import { hexToInt, PALETTE } from '../data/palette';
import { EliteAffixId, EnemyConfig, EnemyId } from '../types';
import { calculateEnemyScale } from './combat';
import { makePixelText } from './uiHelpers';

export type EnemyAIState = 'patrol' | 'windup' | 'attack' | 'cooldown' | 'hurt';

export interface EnemyEntity {
  id: EnemyId;
  config: EnemyConfig;
  sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  damage: number;
  isElite: boolean;
  affix?: EliteAffixId;
  isBoss: boolean;
  bossPhase: 1 | 2;
  state: EnemyAIState;
  stateTimerMs: number;
  facing: number;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  telegraphTag: Phaser.GameObjects.Text;
  affixTag?: Phaser.GameObjects.Text;
  wispAuraTimerMs: number;
}

export interface EnemyAICallbacks {
  onSpawnWisp: (x: number, y: number, vx: number, vy: number, damage: number, isBossOrb?: boolean) => void;
  onShockwave: (x: number, y: number, radius: number, damage: number) => void;
  onBossPhase2: () => void;
  onMeleeHitPlayer: (damage: number, sourceX: number) => void;
}

export function spawnEnemyEntity(
  scene: Phaser.Scene,
  id: EnemyId,
  x: number,
  y: number,
  layer: number,
  isElite: boolean,
  affix?: EliteAffixId
): EnemyEntity {
  const cfg = ENEMIES[id];
  const isBoss = id === 'boss_nightmare';
  const scale = calculateEnemyScale(layer, isElite, isBoss);

  let maxHp = Math.round(cfg.maxHp * scale.hpMult);
  if (isElite && affix === 'iron_skin') {
    maxHp = Math.round(maxHp * 1.5);
  }
  const damage = Math.round(cfg.damage * scale.dmgMult);

  const sprite = scene.physics.add.sprite(x, y, `${id}_idle`);
  sprite.setCollideWorldBounds(true);
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  body.setSize(cfg.width - 4, cfg.height - 2);
  if (id === 'paper_lantern') {
    body.setAllowGravity(false);
  }

  const barW = isBoss ? 68 : 36;
  const hpBarBg = scene.add.rectangle(x, y - cfg.height / 2 - 10, barW, 5, hexToInt(PALETTE.INK_BLACK)).setDepth(50);
  const hpBarFill = scene.add
    .rectangle(x - barW / 2 + 1, y - cfg.height / 2 - 10, barW - 2, 3, hexToInt(isBoss ? PALETTE.ELITE_VIOLET : PALETTE.VERMILION))
    .setOrigin(0, 0.5)
    .setDepth(51);

  const telegraphTag = makePixelText(scene, x, y - cfg.height / 2 - 22, '', 11, PALETTE.LAMP_AMBER).setDepth(52);
  let affixTag: Phaser.GameObjects.Text | undefined;
  if (isElite && affix) {
    affixTag = makePixelText(
      scene,
      x,
      y - cfg.height / 2 - 22,
      `[${ELITE_AFFIXES[affix].name}]`,
      10,
      PALETTE.ELITE_VIOLET
    ).setDepth(52);
  }

  return {
    id,
    config: cfg,
    sprite,
    hp: maxHp,
    maxHp,
    damage,
    isElite,
    affix,
    isBoss,
    bossPhase: 1,
    state: 'patrol',
    stateTimerMs: 0,
    facing: -1,
    hpBarBg,
    hpBarFill,
    telegraphTag,
    affixTag,
    wispAuraTimerMs: 2200,
  };
}

export function updateEnemyEntity(
  e: EnemyEntity,
  dtMs: number,
  playerX: number,
  playerY: number,
  cb: EnemyAICallbacks
): void {
  if (!e.sprite.active || e.hp <= 0) return;
  const body = e.sprite.body as Phaser.Physics.Arcade.Body;
  const dx = playerX - e.sprite.x;
  const dy = playerY - e.sprite.y;
  const dist = Math.hypot(dx, dy);

  // 更新头顶血条与标签位置
  const barW = e.isBoss ? 68 : 36;
  const topY = e.sprite.y - e.config.height / 2 - 10;
  e.hpBarBg.setPosition(Math.round(e.sprite.x), Math.round(topY));
  e.hpBarFill.setPosition(Math.round(e.sprite.x - barW / 2 + 1), Math.round(topY));
  e.hpBarFill.width = Math.max(0, Math.round(((barW - 2) * e.hp) / e.maxHp));
  e.telegraphTag.setPosition(Math.round(e.sprite.x), Math.round(topY - 12));
  if (e.affixTag) {
    e.affixTag.setPosition(Math.round(e.sprite.x), Math.round(topY - 22));
  }

  // Boss 二阶段检测
  if (e.isBoss && e.bossPhase === 1 && e.hp <= e.maxHp * 0.5) {
    e.bossPhase = 2;
    cb.onBossPhase2();
  }

  // 精英鬼火词缀周期弹幕
  if (e.isElite && e.affix === 'wisp_aura') {
    e.wispAuraTimerMs -= dtMs;
    if (e.wispAuraTimerMs <= 0) {
      e.wispAuraTimerMs = 2800;
      cb.onSpawnWisp(e.sprite.x, e.sprite.y - 8, -110, -30, Math.round(e.damage * 0.7));
      cb.onSpawnWisp(e.sprite.x, e.sprite.y - 8, 110, -30, Math.round(e.damage * 0.7));
    }
  }

  const speedMult = e.isElite && e.affix === 'frenzy' ? 1.35 : e.bossPhase === 2 ? 1.25 : 1;
  const windupMult = e.isElite && e.affix === 'frenzy' ? 0.75 : e.bossPhase === 2 ? 0.8 : 1;

  e.stateTimerMs -= dtMs;

  if (e.state === 'hurt') {
    if (e.stateTimerMs <= 0) {
      e.state = 'patrol';
      e.sprite.setTexture(`${e.id}_idle`);
    }
    return;
  }

  if (e.state === 'windup') {
    body.setVelocityX(0);
    if (e.id === 'paper_lantern') body.setVelocityY(0);
    if (e.stateTimerMs <= 0) {
      e.state = 'attack';
      e.stateTimerMs = e.config.attackDurationMs;
      e.sprite.setTexture(`${e.id}_atk`);
      e.telegraphTag.setText('');
      performEnemyAttack(e, dx, dy, cb);
    }
    return;
  }

  if (e.state === 'attack') {
    if (e.id === 'wandering_spirit' || e.id === 'tongue_ghoul' || e.isBoss) {
      if (Math.abs(dx) < e.config.width * 0.8 + 14 && Math.abs(dy) < e.config.height * 0.7) {
        cb.onMeleeHitPlayer(e.damage, e.sprite.x);
      }
    }
    if (e.stateTimerMs <= 0) {
      e.state = 'cooldown';
      e.stateTimerMs = Math.round(e.config.cooldownMs * windupMult);
      e.sprite.setTexture(`${e.id}_idle`);
      body.setVelocityX(0);
    }
    return;
  }

  if (e.state === 'cooldown') {
    body.setVelocityX(0);
    if (e.stateTimerMs <= 0) {
      e.state = 'patrol';
    }
    return;
  }

  // patrol / chase
  e.facing = dx >= 0 ? 1 : -1;
  e.sprite.setFlipX(e.facing < 0);
  e.telegraphTag.setText('');

  if (dist <= e.config.attackRange) {
    e.state = 'windup';
    e.stateTimerMs = Math.round(e.config.windupMs * windupMult);
    e.sprite.setTexture(`${e.id}_windup`);
    e.telegraphTag.setText(e.isBoss ? '! 杀招蓄力 !' : '! 蓄力 !');
    body.setVelocityX(0);
    return;
  }

  const moveSpd = e.config.speed * speedMult;
  body.setVelocityX(e.facing * moveSpd);

  if (e.id === 'paper_lantern') {
    const targetY = Math.max(96, Math.min(240, playerY - 48));
    body.setVelocityY((targetY - e.sprite.y) * 1.4);
  }
}

function performEnemyAttack(
  e: EnemyEntity,
  dx: number,
  dy: number,
  cb: EnemyAICallbacks
): void {
  const body = e.sprite.body as Phaser.Physics.Arcade.Body;
  if (e.id === 'wandering_spirit') {
    body.setVelocityX(e.facing * 240);
  } else if (e.id === 'tongue_ghoul') {
    body.setVelocityX(e.facing * 190);
  } else if (e.id === 'paper_lantern') {
    const len = Math.max(1, Math.hypot(dx, dy));
    cb.onSpawnWisp(e.sprite.x, e.sprite.y, (dx / len) * 175, (dy / len) * 175, e.damage);
  } else if (e.id === 'bronze_zombie') {
    cb.onShockwave(e.sprite.x, e.sprite.y + e.config.height / 2 - 4, 88, e.damage);
  } else if (e.id === 'boss_nightmare') {
    if (e.bossPhase === 2) {
      // 二阶段：瞬移逼近 + 三连紫煞弹 + 震地
      const targetX = Math.max(48, Math.min(592, e.sprite.x + e.facing * 90));
      e.sprite.setX(targetX);
      body.setVelocityX(e.facing * 220);
      [-45, 0, 45].forEach((vy) => {
        cb.onSpawnWisp(e.sprite.x, e.sprite.y - 8, e.facing * 190, vy, Math.round(e.damage * 0.75), true);
      });
      cb.onShockwave(e.sprite.x, e.sprite.y + e.config.height / 2 - 4, 96, Math.round(e.damage * 0.8));
    } else {
      body.setVelocityX(e.facing * 210);
      cb.onSpawnWisp(e.sprite.x, e.sprite.y - 10, e.facing * 165, -20, Math.round(e.damage * 0.7), true);
    }
  }
}

export function destroyEnemyEntity(e: EnemyEntity): void {
  e.hpBarBg.destroy();
  e.hpBarFill.destroy();
  e.telegraphTag.destroy();
  e.affixTag?.destroy();
  e.sprite.destroy();
}
