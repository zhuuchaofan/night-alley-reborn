import Phaser from 'phaser';
import { ELITE_AFFIX_IDS, REGULAR_ENEMY_IDS } from '../data/enemies';
import { hexToInt, PALETTE } from '../data/palette';
import { ROOM_TEMPLATES } from '../data/rooms';
import { WEAPONS } from '../data/weapons';
import { sound } from '../systems/audio';
import { showBuildPanelOverlay, showPauseOverlay, showUpgradeDraftOverlay } from '../systems/battleOverlays';
import { calculateDamage, getAttackCooldownMs, getSkillCooldownMs } from '../systems/combat';
import { destroyEnemyEntity, EnemyEntity, enemyTexKey, spawnEnemyEntity, updateEnemyEntity } from '../systems/enemyAI';
import { PixelText } from '../systems/pixelFont';
import { drawLayeredRoom } from '../systems/roomArt';
import { runManager } from '../systems/runState';
import { TouchControls } from '../systems/touchControls';
import { addMuteButton, makePixelButton, makePixelText } from '../systems/uiHelpers';
import { EnemyId, PropType } from '../types';

interface Projectile {
  sprite: Phaser.Physics.Arcade.Sprite;
  fromPlayer: boolean;
  damage: number;
  isCrit: boolean;
  pierceLeft: number;
  hitSet: Set<EnemyEntity>;
  lifeMs: number;
}

interface RoomProp {
  type: PropType;
  sprite: Phaser.Physics.Arcade.Sprite;
  triggered: boolean;
  falling?: boolean;
  cooldownMs: number;
}

interface PendingEnemyDef {
  id: EnemyId;
  x: number;
  y: number;
  isElite: boolean;
  affix?: import('../types').EliteAffixId;
}

export class BattleScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private enemies: EnemyEntity[] = [];
  private pendingWaves: PendingEnemyDef[][] = [];
  private projectiles: Projectile[] = [];
  private props: RoomProp[] = [];
  private blockShieldGfx?: Phaser.GameObjects.Rectangle;

  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private touch!: TouchControls;

  // 动作手感状态
  private facing = 1;
  private coyoteTimerMs = 0;
  private jumpBufferMs = 0;
  private attackBufferMs = 0;
  private attackCooldownMs = 0;
  private attackAnimMs = 0;
  private comboStep = 0;
  private comboResetMs = 0;
  private rollTimerMs = 0;
  private rollCooldownMs = 0;
  private skillCooldownMs = 0;
  private blockTimerMs = 0;
  private invulnTimerMs = 0;
  private hitstopMs = 0;
  private rollAfterimageMs = 0;
  private wasOnGround = true;
  private roomCleared = false;
  private paused = false;
  private overlay?: Phaser.GameObjects.Container;

  // HUD 元素
  private hpFill!: Phaser.GameObjects.Rectangle;
  private hpText!: PixelText;
  private skillText!: PixelText;
  private skillBarFill!: Phaser.GameObjects.Rectangle;
  private rollText!: PixelText;
  private rollBarFill!: Phaser.GameObjects.Rectangle;
  private coinText!: PixelText;
  private bannerBg!: Phaser.GameObjects.Rectangle;
  private bannerText!: PixelText;

  // 第一房墙面情境教学（非弹窗，做对即消失）
  private tutStep = 99;
  private tutBg?: Phaser.GameObjects.Rectangle;
  private tutText?: PixelText;

  constructor() {
    super('BattleScene');
  }

  public create(): void {
    const run = runManager.run;
    if (!run) {
      this.scene.start('MenuScene');
      return;
    }

    this.enemies = [];
    this.pendingWaves = [];
    this.projectiles = [];
    this.props = [];
    this.blockShieldGfx?.destroy();
    this.blockShieldGfx = undefined;
    this.roomCleared = false;
    this.paused = false;
    this.hitstopMs = 0;
    this.invulnTimerMs = 0;
    this.rollTimerMs = 0;
    this.rollAfterimageMs = 0;
    this.wasOnGround = true;
    this.blockTimerMs = 0;

    const node = runManager.getCurrentNode()!;
    const room = ROOM_TEMPLATES[node.roomTheme];

    // 分层主题背景、平台支撑与像素杂物（纯调色板实色）
    drawLayeredRoom(this, room);

    // 平台碰撞组
    this.platforms = this.physics.add.staticGroup();
    this.oneWayPlatforms = this.physics.add.staticGroup();

    room.platforms.forEach((p) => {
      const group = p.oneWay ? this.oneWayPlatforms : this.platforms;
      for (let tx = p.x; tx < p.x + p.w; tx += 16) {
        for (let ty = p.y; ty < p.y + p.h; ty += 16) {
          const tex = p.oneWay ? 'tile_platform' : 'tile_brick';
          const tile = group.create(tx + 8, ty + 8, tex) as Phaser.Physics.Arcade.Sprite;
          tile.setDepth(10);
          tile.refreshBody();
          if (p.oneWay) break;
        }
      }
    });

    // 玩家 (48x64)
    this.player = this.physics.add.sprite(room.playerSpawn.x, room.playerSpawn.y, 'player_idle_0');
    this.player.setCollideWorldBounds(true).setDepth(30);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setSize(22, 60).setOffset(13, 4);

    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(
      this.player,
      this.oneWayPlatforms,
      undefined,
      (pl, plat) => {
        const pb = (pl as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
        const tb = (plat as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
        return pb.velocity.y >= 0 && pb.bottom <= tb.top + 10;
      }
    );

    // 房间机关
    room.props.forEach((pr) => this.spawnRoomProp(pr.type, pr.x, pr.y));

    // 敌人生成
    this.spawnRoomEnemies(node.type, node.layer, room.spawnPoints);

    // 输入绑定
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('A,D,W,S,J,K,L,U,E,Z,X,C,LEFT,RIGHT,UP,SPACE,SHIFT,ESC,TAB') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    this.touch = new TouchControls(this);

    // HUD
    this.buildHUD(room.name, node.layer + 1, node.type === 'boss');

    if (node.type === 'boss') {
      sound.playBossWarning();
      this.showBanner('巡夜魇王现身 · 死战！', PALETTE.ELITE_VIOLET);
    } else if (node.type === 'elite') {
      this.showBanner(`精英夜巡 · ${room.name}`, PALETTE.ELITE_VIOLET);
    } else {
      this.showBanner(`${room.name} · 拔刀守夜！`, PALETTE.LAMP_AMBER);
    }

    // 第一房墙上粉笔字情境教学（分步提示，做对即消）
    this.initRoom1Tutorial(node.layer === 0 && node.type === 'combat');
  }

  private spawnRoomProp(type: PropType, x: number, y: number): void {
    const tex =
      type === 'oil_barrel'
        ? 'prop_oil_barrel'
        : type === 'lantern_trap'
          ? 'prop_lantern_trap'
          : 'prop_floor_spike';
    const sprite = this.physics.add.sprite(x, y, tex).setDepth(20);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false).setImmovable(true);
    this.props.push({ type, sprite, triggered: false, cooldownMs: 0 });
  }

  private spawnRoomEnemies(
    nodeType: string,
    layer: number,
    spawnPoints: { x: number; y: number }[]
  ): void {
    if (nodeType === 'boss') {
      const boss = spawnEnemyEntity(this, 'boss_nightmare', 480, 250, layer, false);
      this.bindEnemyPhysics(boss);
      this.enemies.push(boss);
      this.spawnEntryTelegraph(480, 250);
      return;
    }

    if (nodeType === 'elite') {
      const wave1: PendingEnemyDef[] = [0, 1].map((i) => {
        const pt = spawnPoints[i % spawnPoints.length];
        const enemyId = REGULAR_ENEMY_IDS[(layer + i) % REGULAR_ENEMY_IDS.length];
        const isElite = i === 0;
        const affix = isElite ? ELITE_AFFIX_IDS[(layer + i) % ELITE_AFFIX_IDS.length] : undefined;
        return { id: enemyId, x: pt.x, y: pt.y, isElite, affix };
      });
      this.spawnWave(wave1, layer);
      return;
    }

    // 普通战斗房：分两波刷新，第一波利用地面油桶与平台吊灯高低差，第二波补齐至 3~4 怪
    const wave1: PendingEnemyDef[] = [
      {
        id: layer === 0 ? 'wandering_spirit' : REGULAR_ENEMY_IDS[layer % REGULAR_ENEMY_IDS.length],
        x: spawnPoints[0].x,
        y: spawnPoints[0].y,
        isElite: false,
      },
      {
        id: layer === 0 ? 'paper_lantern' : REGULAR_ENEMY_IDS[(layer + 1) % REGULAR_ENEMY_IDS.length],
        x: spawnPoints[1 % spawnPoints.length].x,
        y: spawnPoints[1 % spawnPoints.length].y,
        isElite: false,
      },
    ];

    const wave2Count = layer >= 3 ? 2 : 2;
    const wave2: PendingEnemyDef[] = [];
    for (let i = 0; i < wave2Count; i++) {
      const pt = spawnPoints[(2 + i) % spawnPoints.length];
      const id =
        layer === 0 && i === 0
          ? 'wandering_spirit'
          : layer === 0 && i === 1
            ? 'tongue_ghoul'
            : REGULAR_ENEMY_IDS[(layer + 2 + i) % REGULAR_ENEMY_IDS.length];
      wave2.push({ id, x: pt.x, y: pt.y, isElite: false });
    }
    this.pendingWaves.push(wave2);
    this.spawnWave(wave1, layer);
  }

  private spawnWave(defs: PendingEnemyDef[], layer: number): void {
    const px = this.player ? this.player.x : 88;
    for (const d of defs) {
      let safeX = d.x;
      if (Math.abs(safeX - px) < 180) {
        safeX = px < 320 ? Math.min(584, Math.max(safeX, px + 210)) : Math.max(56, Math.min(safeX, px - 210));
      }
      const e = spawnEnemyEntity(this, d.id, safeX, d.y, layer, d.isElite, d.affix);
      this.bindEnemyPhysics(e);
      this.enemies.push(e);
      this.spawnEntryTelegraph(safeX, d.y);
    }
  }

  private spawnEntryTelegraph(x: number, y: number): void {
    const marker = this.add.rectangle(x, y - 34, 18, 18, hexToInt(PALETTE.VERMILION)).setStrokeStyle(2, hexToInt(PALETTE.LAMP_AMBER)).setDepth(55);
    const bang = makePixelText(this, x, y - 34, '!', 12, PALETTE.BONE_WHITE).setDepth(56);
    const hint = makePixelText(this, x, y - 50, '预警', 10, PALETTE.LAMP_AMBER).setDepth(56);
    this.time.delayedCall(800, () => {
      marker.destroy();
      bang.destroy();
      hint.destroy();
    });
  }

  private bindEnemyPhysics(e: EnemyEntity): void {
    this.physics.add.collider(e.sprite, this.platforms);
    this.physics.add.collider(e.sprite, this.oneWayPlatforms, undefined, (en, plat) => {
      const eb = (en as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      const tb = (plat as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      return eb.velocity.y >= 0 && eb.bottom <= tb.top + 10;
    });
  }

  private buildHUD(roomName: string, stageNum: number, isBoss: boolean): void {
    const run = runManager.run!;
    const weapon = WEAPONS[run.weaponId];

    // 顶部 HUD 实色条
    this.add.rectangle(320, 18, 640, 36, hexToInt(PALETTE.INK_BLACK)).setScrollFactor(0).setDepth(100);
    this.add.rectangle(78, 14, 124, 12, hexToInt(PALETTE.CRIMSON_DARK)).setScrollFactor(0).setDepth(101);
    this.hpFill = this.add
      .rectangle(17, 14, 122, 10, hexToInt(PALETTE.VERMILION))
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
    this.hpText = makePixelText(this, 78, 14, `${run.hp}/${run.maxHp}`, 10, PALETTE.BONE_WHITE)
      .setScrollFactor(0)
      .setDepth(103);

    makePixelText(this, 16, 28, `${weapon.name}`, 10, PALETTE.LAMP_AMBER, 0, 0.5).setScrollFactor(0).setDepth(103);

    // 技能图标 + 充能条 + 冷却秒数
    this.add.rectangle(86, 28, 16, 16, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(1, hexToInt(PALETTE.SPIRIT_MID)).setScrollFactor(0).setDepth(102);
    this.add.image(86, 28, 'hud_icon_skill').setScrollFactor(0).setDepth(103);
    this.add.rectangle(97, 32, 34, 4, hexToInt(PALETTE.SHADOW_SLATE)).setOrigin(0, 0.5).setScrollFactor(0).setDepth(102);
    this.skillBarFill = this.add.rectangle(97, 32, 34, 4, hexToInt(PALETTE.SPIRIT_GLOW)).setOrigin(0, 0.5).setScrollFactor(0).setDepth(103);
    this.skillText = makePixelText(this, 97, 24, 'U就绪', 10, PALETTE.SPIRIT_GLOW, 0, 0.5).setScrollFactor(0).setDepth(103);

    // 翻滚图标 + 充能条 + 冷却秒数
    this.add.rectangle(152, 28, 16, 16, hexToInt(PALETTE.SHADOW_SLATE)).setStrokeStyle(1, hexToInt(PALETTE.STONE_PALE)).setScrollFactor(0).setDepth(102);
    this.add.image(152, 28, 'hud_icon_roll').setScrollFactor(0).setDepth(103);
    this.add.rectangle(163, 32, 34, 4, hexToInt(PALETTE.SHADOW_SLATE)).setOrigin(0, 0.5).setScrollFactor(0).setDepth(102);
    this.rollBarFill = this.add.rectangle(163, 32, 34, 4, hexToInt(PALETTE.PAPER_CREAM)).setOrigin(0, 0.5).setScrollFactor(0).setDepth(103);
    this.rollText = makePixelText(this, 163, 24, 'L就绪', 10, PALETTE.PAPER_CREAM, 0, 0.5).setScrollFactor(0).setDepth(103);

    makePixelText(
      this,
      320,
      12,
      `第${stageNum}/8关 · ${roomName}${isBoss ? ' [首领]' : ''}`,
      11,
      PALETTE.BONE_WHITE
    )
      .setScrollFactor(0)
      .setDepth(103);

    const upCount = Object.values(run.upgrades).reduce((a, b) => a + b, 0);
    this.coinText = makePixelText(
      this,
      320,
      27,
      `铜钱:${run.coins}  强化:${upCount}  杀敌:${run.kills}`,
      10,
      PALETTE.GOLD_MID
    )
      .setScrollFactor(0)
      .setDepth(103);

    const buildBtn = makePixelButton(this, 492, 18, 52, 22, '构筑', () => this.openBuildOverlay(), { fontSize: 10 });
    buildBtn.bg.setDepth(105);
    buildBtn.bevel.setDepth(106);
    buildBtn.text.setDepth(106);
    const pauseBtn = makePixelButton(this, 548, 18, 52, 22, '暂停', () => this.togglePause(), { fontSize: 10 });
    pauseBtn.bg.setDepth(105);
    pauseBtn.bevel.setDepth(106);
    pauseBtn.text.setDepth(106);
    addMuteButton(this, 606, 18);

    this.bannerBg = this.add
      .rectangle(320, 62, 340, 22, hexToInt(PALETTE.INK_BLACK))
      .setStrokeStyle(1, hexToInt(PALETTE.GOLD_MID))
      .setDepth(114)
      .setVisible(false);
    this.bannerText = makePixelText(this, 320, 62, '', 13, PALETTE.LAMP_AMBER).setDepth(115);
  }

  private initRoom1Tutorial(enabled: boolean): void {
    this.tutBg?.destroy();
    this.tutText?.destroy();
    this.tutBg = undefined;
    this.tutText = undefined;
    if (!enabled) {
      this.tutStep = 99;
      return;
    }
    this.tutStep = 0;
    this.tutBg = this.add
      .rectangle(320, 88, 360, 22, hexToInt(PALETTE.ROOF_DARK))
      .setStrokeStyle(1, hexToInt(PALETTE.PAPER_CREAM))
      .setDepth(15);
    this.tutText = makePixelText(
      this,
      320,
      88,
      '墙面提示 1/3：靠近按 J 三连斩击败地面游魂',
      11,
      PALETTE.PAPER_CREAM
    ).setDepth(16);
  }

  private advanceTutorial(expectedStep: number): void {
    if (this.tutStep !== expectedStep) return;
    this.tutStep += 1;
    if (!this.tutText || !this.tutBg) return;
    if (this.tutStep === 1) {
      this.tutText.setText('墙面提示 2/3：W/空格跳起按 J 跳斩，或 U 放剑气打灯笼');
    } else if (this.tutStep === 2) {
      this.tutText.setText('墙面提示 3/3：敌人红光蓄力时按 L 翻滚闪避');
    } else {
      this.tutBg.destroy();
      this.tutText.destroy();
      this.tutBg = undefined;
      this.tutText = undefined;
    }
  }

  private showBanner(msg: string, color: string): void {
    this.bannerBg.setVisible(true).setStrokeStyle(1, hexToInt(color));
    this.bannerText.setText(msg).setColor(color);
    this.time.delayedCall(2000, () => {
      if (this.bannerText.active) {
        this.bannerText.setText('');
        this.bannerBg.setVisible(false);
      }
    });
  }

  private refreshHUD(): void {
    const run = runManager.run!;
    this.hpFill.width = Math.max(0, Math.round((122 * run.hp) / run.maxHp));
    this.hpText.setText(`${run.hp}/${run.maxHp}`);

    const maxSkillCd = getSkillCooldownMs(run.weaponId, run.stats);
    const skillRatio = this.skillCooldownMs > 0 ? Math.max(0, 1 - this.skillCooldownMs / maxSkillCd) : 1;
    this.skillBarFill.width = Math.round(34 * skillRatio);
    this.skillBarFill.setFillStyle(hexToInt(this.skillCooldownMs > 0 ? PALETTE.GOLD_MID : PALETTE.SPIRIT_GLOW));
    this.skillText.setText(this.skillCooldownMs > 0 ? `U ${(this.skillCooldownMs / 1000).toFixed(1)}s` : 'U就绪');
    this.skillText.setColor(this.skillCooldownMs > 0 ? PALETTE.STONE_PALE : PALETTE.SPIRIT_GLOW);

    const rollRatio = this.rollCooldownMs > 0 ? Math.max(0, 1 - this.rollCooldownMs / 650) : 1;
    this.rollBarFill.width = Math.round(34 * rollRatio);
    this.rollBarFill.setFillStyle(hexToInt(this.rollCooldownMs > 0 ? PALETTE.GOLD_DARK : PALETTE.PAPER_CREAM));
    this.rollText.setText(this.rollCooldownMs > 0 ? `L ${(this.rollCooldownMs / 1000).toFixed(1)}s` : 'L就绪');
    this.rollText.setColor(this.rollCooldownMs > 0 ? PALETTE.STONE_PALE : PALETTE.PAPER_CREAM);

    const upCount = Object.values(run.upgrades).reduce((a, b) => a + b, 0);
    this.coinText.setText(`铜钱:${run.coins}  强化:${upCount}  杀敌:${run.kills}`);
  }

  public update(_time: number, delta: number): void {
    if (!runManager.run) return;

    if (Phaser.Input.Keyboard.JustDown(this.keys.ESC)) {
      this.togglePause();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.TAB)) {
      this.openBuildOverlay();
      return;
    }
    if (this.paused || this.roomCleared) {
      this.touch.consumeFrameEdges();
      return;
    }

    // 命中停顿
    if (this.hitstopMs > 0) {
      this.hitstopMs -= delta;
      return;
    }

    this.handlePlayerTimers(delta);
    this.handlePlayerMovementAndActions();
    this.updatePlayerAnimation();
    this.updateEnemies(delta);
    this.updateProjectiles(delta);
    this.updateProps(delta);
    this.refreshHUD();
    this.touch.consumeFrameEdges();
  }

  private handlePlayerTimers(dt: number): void {
    this.coyoteTimerMs = Math.max(0, this.coyoteTimerMs - dt);
    this.jumpBufferMs = Math.max(0, this.jumpBufferMs - dt);
    this.attackBufferMs = Math.max(0, this.attackBufferMs - dt);
    this.attackCooldownMs = Math.max(0, this.attackCooldownMs - dt);
    this.attackAnimMs = Math.max(0, this.attackAnimMs - dt);
    this.comboResetMs = Math.max(0, this.comboResetMs - dt);
    if (this.comboResetMs === 0) this.comboStep = 0;
    this.rollTimerMs = Math.max(0, this.rollTimerMs - dt);
    this.rollAfterimageMs = Math.max(0, this.rollAfterimageMs - dt);
    this.rollCooldownMs = Math.max(0, this.rollCooldownMs - dt);
    this.skillCooldownMs = Math.max(0, this.skillCooldownMs - dt);
    this.blockTimerMs = Math.max(0, this.blockTimerMs - dt);
    this.invulnTimerMs = Math.max(0, this.invulnTimerMs - dt);
  }

  private handlePlayerMovementAndActions(): void {
    const run = runManager.run!;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    if (onGround) {
      if (!this.wasOnGround) {
        // 落地灰尘
        this.spawnDustPuff(this.player.x, this.player.y + 30, PALETTE.STONE_PALE, 4);
      }
      this.coyoteTimerMs = 100;
    }
    this.wasOnGround = onGround;

    const leftDown = this.keys.A.isDown || this.keys.LEFT.isDown || this.touch.state.left;
    const rightDown = this.keys.D.isDown || this.keys.RIGHT.isDown || this.touch.state.right;

    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.keys.W) ||
      Phaser.Input.Keyboard.JustDown(this.keys.K) ||
      Phaser.Input.Keyboard.JustDown(this.keys.X) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
      this.touch.state.jumpJustPressed;
    if (jumpJust) this.jumpBufferMs = 120;

    const jumpHeld =
      this.keys.W.isDown || this.keys.K.isDown || this.keys.X.isDown || this.keys.SPACE.isDown || this.touch.state.jumpHeld;

    const atkJust =
      Phaser.Input.Keyboard.JustDown(this.keys.J) ||
      Phaser.Input.Keyboard.JustDown(this.keys.Z) ||
      this.touch.state.attackJustPressed;
    if (atkJust) this.attackBufferMs = 120;

    const rollJust =
      Phaser.Input.Keyboard.JustDown(this.keys.L) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SHIFT) ||
      Phaser.Input.Keyboard.JustDown(this.keys.C) ||
      this.touch.state.rollJustPressed;

    const skillJust =
      Phaser.Input.Keyboard.JustDown(this.keys.U) ||
      Phaser.Input.Keyboard.JustDown(this.keys.E) ||
      this.touch.state.skillJustPressed;

    // 翻滚：可取消攻击后摇
    if (rollJust && this.rollCooldownMs <= 0 && this.rollTimerMs <= 0) {
      this.rollTimerMs = 260;
      this.rollAfterimageMs = 0;
      this.rollCooldownMs = 650;
      this.invulnTimerMs = Math.max(this.invulnTimerMs, 320);
      this.attackAnimMs = 0;
      if (leftDown) this.facing = -1;
      else if (rightDown) this.facing = 1;
      body.setVelocityX(this.facing * 320);
      sound.playRoll();
      this.spawnDustPuff(this.player.x, this.player.y + 28, PALETTE.PAPER_CREAM, 5);
      this.advanceTutorial(2);
    }

    if (this.rollTimerMs > 0 && this.rollAfterimageMs <= 0) {
      this.rollAfterimageMs = 42;
      const ghost = this.add
        .rectangle(Math.round(this.player.x), Math.round(this.player.y), 20, 44, hexToInt(PALETTE.SPIRIT_MID))
        .setDepth(29);
      const streak = this.add
        .rectangle(Math.round(this.player.x - this.facing * 8), Math.round(this.player.y + 8), 22, 6, hexToInt(PALETTE.PAPER_CREAM))
        .setDepth(28);
      this.time.delayedCall(75, () => {
        if (ghost.active) ghost.setFillStyle(hexToInt(PALETTE.ROBE_MID)).setSize(14, 34);
        if (streak.active) streak.setFillStyle(hexToInt(PALETTE.SPIRIT_GLOW)).setSize(12, 4);
      });
      this.time.delayedCall(160, () => {
        ghost.destroy();
        streak.destroy();
      });
    }

    if (this.rollTimerMs <= 0) {
      const moveSpeed = 168 * (1 + run.stats.moveSpeedPct / 100);
      if (leftDown) {
        this.facing = -1;
        body.setVelocityX(-moveSpeed);
      } else if (rightDown) {
        this.facing = 1;
        body.setVelocityX(moveSpeed);
      } else {
        body.setVelocityX(0);
      }
    }

    // 跳跃（土狼时间 + 输入缓冲 + 可变高度）
    if (this.jumpBufferMs > 0 && this.coyoteTimerMs > 0) {
      body.setVelocityY(-430);
      this.jumpBufferMs = 0;
      this.coyoteTimerMs = 0;
      sound.playJump();
      this.spawnDustPuff(this.player.x, this.player.y + 30, PALETTE.PAPER_CREAM, 4);
    }
    if (!jumpHeld && body.velocity.y < -150) {
      body.setVelocityY(body.velocity.y * 0.65);
    }

    // 攻击（输入缓冲）
    if (this.attackBufferMs > 0 && this.attackCooldownMs <= 0 && this.rollTimerMs <= 0) {
      this.attackBufferMs = 0;
      this.performPrimaryAttack();
    }

    // 武器技能
    if (skillJust && this.skillCooldownMs <= 0 && this.rollTimerMs <= 0) {
      this.performWeaponSkill();
    }
  }

  private performPrimaryAttack(): void {
    const run = runManager.run!;
    const weapon = WEAPONS[run.weaponId];
    this.comboStep = (this.comboStep % weapon.comboSteps) + 1;
    this.comboResetMs = 850;
    this.attackCooldownMs = getAttackCooldownMs(run.weaponId, run.stats);
    this.attackAnimMs = 180;
    sound.playSwing();

    const { damage, isCrit } = calculateDamage({
      weaponId: run.weaponId,
      stats: run.stats,
      comboStep: this.comboStep,
    });

    if (weapon.isRanged) {
      const count = 1 + run.stats.extraProjectiles;
      for (let i = 0; i < count; i++) {
        const vy = (i - (count - 1) / 2) * 38;
        this.spawnPlayerProjectile(
          this.player.x + this.facing * 20,
          this.player.y - 4,
          this.facing * 350,
          vy,
          'proj_talisman',
          damage,
          isCrit,
          1 + run.stats.pierceCount
        );
      }
      return;
    }

    // 近战或音波攻击判定 + 逐帧展开刀光弧
    const hitX = run.weaponId === 'soul_bell' ? this.player.x : this.player.x + this.facing * (weapon.range * 0.55);
    const slashW = run.weaponId === 'soul_bell' ? weapon.range * 2 : weapon.range;
    if (run.weaponId === 'soul_bell') {
      const ring = this.add.rectangle(hitX, this.player.y, slashW, 34, hexToInt(PALETTE.SPIRIT_GLOW)).setDepth(35);
      this.time.delayedCall(90, () => ring.destroy());
    } else {
      const prefix = isCrit ? 'slash_crit' : 'slash_arc';
      const arc = this.add
        .image(Math.round(this.player.x + this.facing * 26), Math.round(this.player.y - 4), `${prefix}_0`)
        .setFlipX(this.facing < 0)
        .setDepth(35);
      this.time.delayedCall(35, () => arc.active && arc.setTexture(`${prefix}_1`));
      this.time.delayedCall(75, () => arc.active && arc.setTexture(`${prefix}_2`));
      this.time.delayedCall(120, () => arc.destroy());
    }

    let hitAny = false;
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = pBody.blocked.down || pBody.touching.down;
    const verticalReach = onGround ? 48 : 74;
    const hitY = onGround ? this.player.y : this.player.y - 10;
    const isFinisher = this.comboStep >= weapon.comboSteps;
    const kbMult = isFinisher ? 1.35 : 1;

    for (const e of [...this.enemies]) {
      const horizReach = (onGround ? slashW * 0.62 : slashW * 0.74) + e.config.width * 0.42;
      if (Math.abs(e.sprite.x - hitX) <= horizReach && Math.abs(e.sprite.y - hitY) <= verticalReach) {
        this.damageEnemy(e, damage, isCrit, weapon.knockbackX * this.facing * kbMult, weapon.knockbackY, true);
        hitAny = true;
      }
    }

    // 检查是否打中房间机关
    for (const pr of this.props) {
      if (pr.triggered) continue;
      if (Math.abs(pr.sprite.x - hitX) <= slashW * 0.65 + 16 && Math.abs(pr.sprite.y - hitY) <= verticalReach + 8) {
        this.triggerProp(pr);
      }
    }

    if (hitAny) {
      if (!onGround) {
        this.showFloatingText(this.player.x, this.player.y - 36, '跳斩命中!', PALETTE.LAMP_AMBER);
        this.advanceTutorial(1);
      } else {
        this.advanceTutorial(0);
      }
      this.hitstopMs = isCrit || isFinisher ? 70 : 48;
    }
  }

  private performWeaponSkill(): void {
    const run = runManager.run!;
    this.skillCooldownMs = getSkillCooldownMs(run.weaponId, run.stats);
    this.advanceTutorial(1);
    const { damage, isCrit } = calculateDamage({
      weaponId: run.weaponId,
      stats: run.stats,
      comboStep: 1,
      isSkill: true,
    });

    if (run.weaponId === 'peach_sword') {
      sound.playSwing();
      const castFlash = this.add
        .rectangle(this.player.x + this.facing * 20, this.player.y - 4, 24, 48, hexToInt(PALETTE.LAMP_AMBER))
        .setDepth(35);
      this.time.delayedCall(90, () => castFlash.destroy());
      this.spawnSolidBurst(this.player.x + this.facing * 22, this.player.y - 4, PALETTE.LAMP_AMBER, 8);
      this.showFloatingText(this.player.x, this.player.y - 38, '镇煞剑气!', PALETTE.LAMP_AMBER);
      this.spawnPlayerProjectile(
        this.player.x + this.facing * 26,
        this.player.y - 6,
        this.facing * 310,
        0,
        'proj_sword_wave',
        damage,
        isCrit,
        5
      );
    } else if (run.weaponId === 'talisman') {
      sound.playSwing();
      this.showFloatingText(this.player.x, this.player.y - 38, '五雷符爆!', PALETTE.SPIRIT_GLOW);
      this.spawnSolidBurst(this.player.x + this.facing * 18, this.player.y - 4, PALETTE.SPIRIT_GLOW, 10);
      [-80, -40, 0, 40, 80].forEach((vy) => {
        this.spawnPlayerProjectile(
          this.player.x + this.facing * 18,
          this.player.y - 4,
          this.facing * 320,
          vy,
          'proj_talisman',
          Math.round(damage * 0.72),
          isCrit,
          2 + run.stats.pierceCount
        );
      });
    } else if (run.weaponId === 'umbrella') {
      this.blockTimerMs = 950;
      sound.playBlock();
      this.blockShieldGfx?.destroy();
      this.blockShieldGfx = this.add
        .rectangle(this.player.x + this.facing * 18, this.player.y, 14, 54, hexToInt(PALETTE.LAMP_AMBER))
        .setStrokeStyle(2, hexToInt(PALETTE.BONE_WHITE))
        .setDepth(36);
      this.spawnSolidBurst(this.player.x + this.facing * 18, this.player.y, PALETTE.LAMP_AMBER, 8);
      this.showFloatingText(this.player.x, this.player.y - 38, '撑伞格挡!', PALETTE.LAMP_AMBER);
    } else if (run.weaponId === 'soul_bell') {
      sound.playBlock();
      const outerRing = this.add
        .rectangle(this.player.x, this.player.y, 220, 96, hexToInt(PALETTE.SPIRIT_MID))
        .setStrokeStyle(2, hexToInt(PALETTE.BONE_WHITE))
        .setDepth(27);
      const innerRing = this.add.rectangle(this.player.x, this.player.y, 150, 66, hexToInt(PALETTE.SPIRIT_GLOW)).setDepth(28);
      this.time.delayedCall(140, () => {
        outerRing.destroy();
        innerRing.destroy();
      });
      this.showFloatingText(this.player.x, this.player.y - 38, '镇魂音波!', PALETTE.SPIRIT_GLOW);
      this.cameras.main.shake(90, 0.005);
      for (const e of [...this.enemies]) {
        if (Math.abs(e.sprite.x - this.player.x) <= 125 && Math.abs(e.sprite.y - this.player.y) <= 80) {
          this.damageEnemy(e, damage, isCrit, (e.sprite.x >= this.player.x ? 1 : -1) * 200, -100, false);
        }
      }
    }
  }

  private spawnPlayerProjectile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    tex: string,
    damage: number,
    isCrit: boolean,
    pierceLeft: number
  ): void {
    const sp = this.physics.add.sprite(x, y, tex).setDepth(32);
    const body = sp.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false).setVelocity(vx, vy);
    sp.setFlipX(vx < 0);
    this.projectiles.push({
      sprite: sp,
      fromPlayer: true,
      damage,
      isCrit,
      pierceLeft,
      hitSet: new Set(),
      lifeMs: 1600,
    });
  }

  private updatePlayerAnimation(): void {
    this.player.setFlipX(this.facing < 0);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (this.blockTimerMs > 0) {
      if (this.blockShieldGfx?.active) {
        this.blockShieldGfx.setPosition(Math.round(this.player.x + this.facing * 18), Math.round(this.player.y));
      }
    } else if (this.blockShieldGfx) {
      this.blockShieldGfx.destroy();
      this.blockShieldGfx = undefined;
    }

    // 无敌帧闪烁（1 秒无敌期间明显闪烁切换）
    if (this.invulnTimerMs > 0 && Math.floor(this.invulnTimerMs / 75) % 2 === 0) {
      this.player.setTexture('player_hurt');
      this.player.setTint(hexToInt(PALETTE.BONE_WHITE));
      return;
    }
    this.player.clearTint();

    if (this.rollTimerMs > 0) {
      this.player.setTexture('player_roll');
    } else if (this.attackAnimMs > 0) {
      const atkIdx = (this.comboStep - 1) % 3;
      this.player.setTexture(`player_atk_${atkIdx}`);
    } else if (!onGround) {
      this.player.setTexture('player_jump');
    } else if (Math.abs(body.velocity.x) > 10) {
      const frame = Math.floor(this.time.now / 140) % 2;
      this.player.setTexture(frame === 0 ? 'player_run_0' : 'player_run_1');
    } else {
      const frame = Math.floor(this.time.now / 360) % 2;
      this.player.setTexture(frame === 0 ? 'player_idle_0' : 'player_idle_1');
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of [...this.enemies]) {
      updateEnemyEntity(e, dt, this.player.x, this.player.y, {
        onSpawnWisp: (x, y, vx, vy, dmg, isBossOrb) => {
          const sp = this.physics.add.sprite(x, y, isBossOrb ? 'proj_boss_orb' : 'proj_wisp').setDepth(32);
          (sp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setVelocity(vx, vy);
          this.projectiles.push({
            sprite: sp,
            fromPlayer: false,
            damage: dmg,
            isCrit: false,
            pierceLeft: 1,
            hitSet: new Set(),
            lifeMs: 2600,
          });
        },
        onShockwave: (x, y, radius, dmg) => {
          sound.playExplosion();
          const wave = this.add.rectangle(x, y, radius * 2, 16, hexToInt(PALETTE.EMBER_ORANGE)).setDepth(28);
          this.time.delayedCall(150, () => wave.destroy());
          if (Math.abs(this.player.x - x) <= radius && Math.abs(this.player.y + 26 - y) <= 26) {
            this.damagePlayer(dmg, x);
          }
        },
        onBossPhase2: () => {
          sound.playBossWarning();
          this.showBanner('魇王二阶段 · 狂煞降临！', PALETTE.VERMILION);
        },
        onMeleeHitPlayer: (dmg, srcX) => {
          this.damagePlayer(dmg, srcX);
        },
      });
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    damage: number,
    isCrit: boolean,
    kbX: number,
    kbY: number,
    isMelee: boolean
  ): void {
    if (!e.sprite.active || e.hp <= 0 || e.spawnGraceMs > 0) return;
    e.hp -= damage;
    sound.playHit(isCrit);

    const body = e.sprite.body as Phaser.Physics.Arcade.Body;
    const kbMult = e.isBoss ? 0.35 : e.isElite && e.affix === 'iron_skin' ? 0.5 : 1.25;
    body.setVelocity(kbX * kbMult, kbY * kbMult);
    e.state = 'hurt';
    const weapon = WEAPONS[runManager.run!.weaponId];
    e.stateTimerMs = isMelee ? (this.comboStep >= weapon.comboSteps ? 260 : 220) : 170;
    e.sprite.setTexture(enemyTexKey(e, 'hurt'));

    // 受击闪白再闪红 + 微震 + 命中火花粒子 + 伤害数字跳动
    this.spawnSteppedHurtFlash(e.sprite.x, e.sprite.y, e.config.width, e.config.height);
    this.cameras.main.shake(isCrit ? 110 : 65, isCrit ? 0.008 : 0.004);
    this.showFloatingText(e.sprite.x, e.sprite.y - Math.round(e.config.height / 2) - 8, isCrit ? `${damage}!` : `${damage}`, isCrit ? PALETTE.LAMP_AMBER : PALETTE.BONE_WHITE);
    this.spawnSolidBurst(e.sprite.x, e.sprite.y, isCrit ? PALETTE.LAMP_AMBER : PALETTE.EMBER_ORANGE, isCrit ? 10 : 7);

    // 精英阴刺词缀反伤
    if (isMelee && e.isElite && e.affix === 'thorns') {
      this.damagePlayer(4, e.sprite.x, '阴刺反伤');
    }

    if (e.hp <= 0) {
      sound.playKill();
      const run = runManager.run!;
      run.kills += 1;
      run.coins += e.config.coinDrop + (e.isElite ? 10 : 0);
      if (run.stats.lifestealFlat > 0) {
        this.changePlayerHp(run.stats.lifestealFlat, '饮魂回血');
      }
      this.cameras.main.shake(140, 0.01);
      this.spawnSolidBurst(e.sprite.x, e.sprite.y, PALETTE.SPIRIT_GLOW, 14);
      this.spawnSolidBurst(e.sprite.x, e.sprite.y - 8, PALETTE.LAMP_AMBER, 6);
      destroyEnemyEntity(e);
      this.enemies = this.enemies.filter((item) => item !== e);
      this.checkRoomClear();
    }
  }

  private changePlayerHp(delta: number, reason: string): void {
    const run = runManager.run;
    if (!run || delta === 0) return;
    const prev = run.hp;
    run.hp = Math.max(0, Math.min(run.maxHp, run.hp + delta));
    const actual = run.hp - prev;
    if (actual !== 0) {
      const sign = actual > 0 ? `+${actual}` : `${actual}`;
      const col = actual > 0 ? PALETTE.SPIRIT_GLOW : PALETTE.VERMILION;
      this.showFloatingText(this.player.x, this.player.y - 34, `${sign} ${reason}`, col);
    }
    this.refreshHUD();
  }

  private damagePlayer(amount: number, sourceX: number, reason = '受击'): void {
    if (this.invulnTimerMs > 0 || this.roomCleared || this.paused) return;
    const run = runManager.run!;

    // 油纸伞撑伞格挡反击
    if (this.blockTimerMs > 0) {
      sound.playBlock();
      this.blockTimerMs = 0;
      this.blockShieldGfx?.destroy();
      this.blockShieldGfx = undefined;
      this.invulnTimerMs = 450;
      const ring = this.add
        .rectangle(this.player.x, this.player.y, 170, 80, hexToInt(PALETTE.LAMP_AMBER))
        .setStrokeStyle(2, hexToInt(PALETTE.BONE_WHITE))
        .setDepth(35);
      this.time.delayedCall(120, () => ring.destroy());
      this.showFloatingText(this.player.x, this.player.y - 38, '完美弹反!', PALETTE.LAMP_AMBER);
      const { damage, isCrit } = calculateDamage({
        weaponId: run.weaponId,
        stats: run.stats,
        comboStep: 1,
        isCounter: true,
      });
      for (const e of [...this.enemies]) {
        if (Math.abs(e.sprite.x - this.player.x) <= 120) {
          this.damageEnemy(e, damage, isCrit, (e.sprite.x >= this.player.x ? 1 : -1) * 240, -100, false);
        }
      }
      return;
    }

    this.invulnTimerMs = 1000;
    sound.playPlayerHurt();
    this.changePlayerHp(-amount, reason);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const dir = this.player.x >= sourceX ? 1 : -1;
    body.setVelocity(dir * 160, -140);

    if (run.hp <= 0) {
      this.player.setTexture('player_dead');
      this.roomCleared = true;
      this.time.delayedCall(700, () => {
        this.scene.start('ResultScene', { victory: false });
      });
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of [...this.projectiles]) {
      p.lifeMs -= dt;
      if (p.lifeMs <= 0 || p.sprite.x < -20 || p.sprite.x > 660) {
        p.sprite.destroy();
        this.projectiles = this.projectiles.filter((x) => x !== p);
        continue;
      }

      if (p.fromPlayer) {
        for (const e of [...this.enemies]) {
          if (p.hitSet.has(e)) continue;
          if (Phaser.Geom.Intersects.RectangleToRectangle(p.sprite.getBounds(), e.sprite.getBounds())) {
            p.hitSet.add(e);
            if (p.sprite.texture.key === 'proj_sword_wave') {
              this.spawnSolidBurst(e.sprite.x, e.sprite.y, PALETTE.LAMP_AMBER, 8);
            }
            this.damageEnemy(e, p.damage, p.isCrit, (p.sprite.body as Phaser.Physics.Arcade.Body).velocity.x > 0 ? 110 : -110, -40, false);
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              p.sprite.destroy();
              this.projectiles = this.projectiles.filter((x) => x !== p);
              break;
            }
          }
        }
        // 投射物也能引爆油桶/打落吊灯
        for (const pr of this.props) {
          if (!pr.triggered && pr.type !== 'floor_spike') {
            if (Phaser.Geom.Intersects.RectangleToRectangle(p.sprite.getBounds(), pr.sprite.getBounds())) {
              this.triggerProp(pr);
            }
          }
        }
      } else {
        if (Phaser.Geom.Intersects.RectangleToRectangle(p.sprite.getBounds(), this.player.getBounds())) {
          this.damagePlayer(p.damage, p.sprite.x);
          p.sprite.destroy();
          this.projectiles = this.projectiles.filter((x) => x !== p);
        }
      }
    }
  }

  private updateProps(dt: number): void {
    for (const pr of this.props) {
      if (pr.cooldownMs > 0) pr.cooldownMs -= dt;
      if (pr.type === 'floor_spike' && pr.cooldownMs <= 0) {
        for (const e of [...this.enemies]) {
          if (Phaser.Geom.Intersects.RectangleToRectangle(pr.sprite.getBounds(), e.sprite.getBounds())) {
            pr.cooldownMs = 700;
            this.damageEnemy(e, 14, false, 0, -120, false);
          }
        }
      }
      if (pr.falling && !pr.triggered) {
        const body = pr.sprite.body as Phaser.Physics.Arcade.Body;
        for (const e of [...this.enemies]) {
          if (Phaser.Geom.Intersects.RectangleToRectangle(pr.sprite.getBounds(), e.sprite.getBounds())) {
            this.damageEnemy(e, 38, true, 0, -100, false);
          }
        }
        if (pr.sprite.y >= 298 || body.blocked.down) {
          pr.triggered = true;
          sound.playExplosion();
          this.spawnSolidBurst(pr.sprite.x, pr.sprite.y, PALETTE.LAMP_AMBER, 10);
          pr.sprite.destroy();
        }
      }
    }
  }

  private triggerProp(pr: RoomProp): void {
    if (pr.triggered) return;
    if (pr.type === 'oil_barrel') {
      pr.triggered = true;
      sound.playExplosion();
      this.spawnSolidBurst(pr.sprite.x, pr.sprite.y, PALETTE.EMBER_ORANGE, 14);
      const blast = this.add.rectangle(pr.sprite.x, pr.sprite.y, 130, 90, hexToInt(PALETTE.VERMILION)).setDepth(28);
      this.time.delayedCall(120, () => blast.destroy());
      for (const e of [...this.enemies]) {
        if (Math.abs(e.sprite.x - pr.sprite.x) <= 85 && Math.abs(e.sprite.y - pr.sprite.y) <= 75) {
          this.damageEnemy(e, 42, true, (e.sprite.x >= pr.sprite.x ? 1 : -1) * 240, -140, false);
        }
      }
      pr.sprite.destroy();
    } else if (pr.type === 'lantern_trap') {
      pr.falling = true;
      const body = pr.sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true).setVelocityY(260);
    }
  }

  private checkRoomClear(): void {
    if (this.enemies.length > 0 || this.roomCleared) return;
    const node = runManager.getCurrentNode()!;

    // 若还有后续波次，先刷新下一波
    if (this.pendingWaves.length > 0) {
      const nextWave = this.pendingWaves.shift()!;
      this.showBanner('第二波妖邪现身！', PALETTE.EMBER_ORANGE);
      this.spawnWave(nextWave, node.layer);
      return;
    }

    this.roomCleared = true;
    // 清房瞬间冻结敌人和投射物，选强化期间玩家无敌，杜绝偷扣血
    this.invulnTimerMs = 999999;
    this.player.clearTint();
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setVelocity(0, 0);
    for (const p of this.projectiles) {
      p.sprite.destroy();
    }
    this.projectiles = [];

    if (node.type === 'boss') {
      this.showBanner('心魔伏诛 · 夜巷重明！', PALETTE.SPIRIT_GLOW);
      this.time.delayedCall(900, () => {
        this.scene.start('ResultScene', { victory: true });
      });
      return;
    }

    // 清房回血 15%（带原因飘字 + 立即刷新 HUD）
    const run = runManager.run!;
    const healAmt = Math.max(1, Math.round(run.maxHp * 0.15));
    this.changePlayerHp(healAmt, '清房回血');

    // 清房提示与出口指引箭头
    this.showBanner('清房成功 · 恢复15%生命 ▶', PALETTE.SPIRIT_GLOW);
    const exitArrow = this.add.image(592, 268, 'ui_exit_arrow').setDepth(90);
    this.tweens.add({
      targets: exitArrow,
      x: 604,
      duration: 240,
      yoyo: true,
      repeat: 1,
    });

    this.time.delayedCall(450, () => {
      exitArrow.destroy();
      this.overlay = showUpgradeDraftOverlay(this, () => {
        this.overlay = undefined;
        this.refreshHUD();
        this.scene.start('MapScene');
      });
    });
  }

  private spawnSteppedHurtFlash(x: number, y: number, w: number, h: number): void {
    const flash = this.add
      .rectangle(Math.round(x), Math.round(y), Math.max(22, w), Math.max(28, h), hexToInt(PALETTE.BONE_WHITE))
      .setDepth(42);
    this.time.delayedCall(45, () => {
      if (flash.active) flash.setFillStyle(hexToInt(PALETTE.VERMILION)).setSize(Math.max(16, w - 8), Math.max(20, h - 8));
    });
    this.time.delayedCall(100, () => flash.destroy());
  }

  private spawnDustPuff(x: number, y: number, color: string, count: number): void {
    const col = hexToInt(color);
    for (let i = 0; i < count; i++) {
      const size = i % 2 === 0 ? 4 : 3;
      const dx = (i - (count - 1) / 2) * 7;
      const puff = this.add.rectangle(Math.round(x + dx), Math.round(y), size, size, col).setDepth(34);
      this.tweens.add({
        targets: puff,
        x: Math.round(x + dx * 2),
        y: Math.round(y - 6 - (i % 3) * 3),
        scaleX: 0,
        scaleY: 0,
        duration: 180,
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnSolidBurst(x: number, y: number, color: string, count: number): void {
    const colors = [hexToInt(PALETTE.BONE_WHITE), hexToInt(color), hexToInt(PALETTE.VERMILION)];
    for (let i = 0; i < count; i++) {
      const size = i % 3 === 0 ? 5 : 3;
      const dot = this.add.rectangle(Math.round(x), Math.round(y), size, size, colors[i % colors.length]).setDepth(45);
      const vx = (Math.random() - 0.5) * 160;
      const vy = (Math.random() - 0.85) * 150;
      this.tweens.add({
        targets: dot,
        x: Math.round(x + vx * 0.36),
        y: Math.round(y + vy * 0.36),
        scaleX: 0,
        scaleY: 0,
        duration: 240,
        onComplete: () => dot.destroy(),
      });
    }
  }

  private showFloatingText(x: number, y: number, text: string, color: string): void {
    const t = makePixelText(this, x, y, text, 12, color).setDepth(80);
    this.tweens.add({
      targets: t,
      y: Math.round(y - 16),
      duration: 140,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!t.active) return;
        this.tweens.add({
          targets: t,
          y: Math.round(y - 28),
          duration: 240,
          onComplete: () => t.destroy(),
        });
      },
    });
  }

  private togglePause(): void {
    if (this.roomCleared) return;
    if (this.paused) {
      this.paused = false;
      this.physics.resume();
      this.overlay?.destroy();
      this.overlay = undefined;
      return;
    }
    this.paused = true;
    this.physics.pause();
    this.overlay = showPauseOverlay(this, {
      onResume: () => this.togglePause(),
      onOpenBuild: () => {
        this.overlay = showBuildPanelOverlay(this, () => {
          this.paused = false;
          this.physics.resume();
        });
      },
      onRestart: () => {
        const w = runManager.run!.weaponId;
        runManager.startNewRun(w);
        this.scene.restart();
      },
      onMainMenu: () => this.scene.start('MenuScene'),
    });
  }

  private openBuildOverlay(): void {
    if (this.roomCleared) return;
    if (this.paused) return;
    this.paused = true;
    this.physics.pause();
    this.overlay = showBuildPanelOverlay(this, () => {
      this.paused = false;
      this.physics.resume();
    });
  }
}
