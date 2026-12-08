import Phaser from 'phaser';
import { getOracleLines } from '@/ai/oracle';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { DUO } from '@/config/duo';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import { createPlayer2 } from '@/entities/Player2';
import type { CipherShard } from '@/entities/CipherShard';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { MathGate } from '@/entities/MathGate';
import type { CannonLauncher } from '@/entities/CannonLauncher';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { SaveTerminal } from '@/entities/SaveTerminal';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { generateMathPuzzle } from '@/systems/MathPuzzle';
import { launchVelocity, landsInZone, samplePath } from '@/systems/Cannon';
import { gameState } from '@/systems/GameState';
import { gameMode } from '@/systems/GameMode';
import { input } from '@/systems/InputManager';
import { isSnapped, pullVelocities } from '@/systems/ChainPhysics';
import { LevelManager } from '@/systems/LevelManager';
import { PhaseSystem, otherPhase, type PhaseRect } from '@/systems/PhaseSystem';
import { save } from '@/systems/SaveManager';
import { shouldTeamDie, type TeamDeathCause } from '@/systems/SharedFate';
import { sfx } from '@/systems/Sfx';
import { TuningPanel } from '@/ui/TuningPanel';
import { ChainOverlay } from '@/ui/ChainOverlay';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  shards: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.StaticGroup;
  mathGates: Phaser.Physics.Arcade.StaticGroup;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  cannons: Phaser.GameObjects.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish, cipher shift).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  player2?: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  private followTarget?: Phaser.GameObjects.Image;
  private chain?: ChainOverlay;
  private chainSnapped = false;
  private goalTouchAt = { p1: Number.NEGATIVE_INFINITY, p2: Number.NEGATIVE_INFINITY };
  private partnerToastAt = Number.NEGATIVE_INFINITY;
  private puzzleSeed = 1;
  private readonly phases = new PhaseSystem();
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();
  private cannon?: CannonLauncher;
  private cannonAim?: Phaser.GameObjects.Container;
  private cannonPath?: Phaser.GameObjects.Graphics;
  private cannonAngle = 45;
  private cannonPower = 8;
  private cannonP1At = Number.NEGATIVE_INFINITY;
  private cannonP2At = Number.NEGATIVE_INFINITY;
  private cannonWasP1Down = false;
  private cannonWasP2Down = false;
  private cannonFlight = false;
  private cannonFlightElapsed = 0;
  private cannonUsed = new Set<CannonLauncher>();
  private cannonList: CannonLauncher[] = [];
  private cannonExpectedLanding = false;
  private cannonPromptAt = Number.NEGATIVE_INFINITY;
  private aimKeys?: { up: Phaser.Input.Keyboard.Key; down: Phaser.Input.Keyboard.Key; w: Phaser.Input.Keyboard.Key; s: Phaser.Input.Keyboard.Key };

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.player2 = undefined;
    this.followTarget = undefined;
    this.chain?.destroy();
    this.chain = undefined;
    this.chainSnapped = false;
    this.cannon = undefined;
    this.cannonAim?.destroy();
    this.cannonAim = undefined;
    this.cannonPath?.destroy();
    this.cannonPath = undefined;
    this.cannonFlight = false;
    this.cannonUsed.clear();
    this.cannonP1At = this.cannonP2At = Number.NEGATIVE_INFINITY;
    this.cannonWasP1Down = this.cannonWasP2Down = false;
    this.cannonPromptAt = Number.NEGATIVE_INFINITY;
    this.goalTouchAt = { p1: Number.NEGATIVE_INFINITY, p2: Number.NEGATIVE_INFINITY };
    this.partnerToastAt = Number.NEGATIVE_INFINITY;
    this.phases.reset();
    this.platformPrev.clear();
    const shardsTotal = (def.objects ?? []).filter((o) => o.type === 'item.shard').length;
    gameState.startLevel(def.id, shardsTotal);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    sfx.attach(this);
    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      shards: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      gates: this.physics.add.staticGroup(),
      mathGates: this.physics.add.staticGroup(),
      checkpoints: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      cannons: this.add.group(),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    this.cannonList = this.groups.cannons.getChildren() as CannonLauncher[];
    this.aimKeys = this.input.keyboard?.addKeys('UP,DOWN,W,S') as typeof this.aimKeys;

    const checkpoint = gameState.checkpoint;
    const atCheckpoint = checkpoint && checkpoint.levelId === def.id;
    const spawn = atCheckpoint
      ? { x: checkpoint.x, y: checkpoint.y }
      : this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    if (gameMode.isDuo) {
      const second = atCheckpoint
        ? this.duoOffsetSpawn(spawn)
        : def.playerStart2
          ? this.level.tileToWorld(def.playerStart2.x, def.playerStart2.y)
          : this.duoOffsetSpawn(spawn);
      this.player2 = createPlayer2(this, second.x, second.y);
    }

    this.setupCamera();
    this.setupCollisions();
    if (this.player2) {
      try {
        this.chain = new ChainOverlay(this);
      } catch {
        this.chain = undefined;
      }
    }
    this.refreshOracle();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });
    bus.emit('phase:toggled', { phase: this.phases.phase });
    bus.emit('shards:changed', { shards: gameState.shards, total: gameState.shardsTotal });

    this.bindKeys();

    this.events.once('shutdown', () => {
      this.input.keyboard?.off('keydown', this.onKeyDown);
      this.scene.stop(SCENES.HUD);
      this.chain?.destroy();
      this.chain = undefined;
      this.tuning?.destroy();
      this.tuning = undefined;
      this.cannonAim?.destroy();
      this.cannonPath?.destroy();
      this.cannonList = [];
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    if (!this.cannon) {
      this.player.update(time, delta);
      this.player2?.update(time, delta);
    }
    if (this.updateCannon(time, delta)) return;
    this.updateDuoCamera(delta);
    this.updateChain(delta);

    const interactP1 = input.p1().consumeInteract();
    const interactP2 = input.p2().consumeInteract();
    const gateInteracted = this.updateMathGates(time, interactP1, interactP2);

    if (gameMode.isDuo) {
      const p1 = input.p1().consumeShift();
      const p2 = input.p2().consumeShift();
      if (!gateInteracted && (p1 || p2)) this.tryPhaseShift();
    } else if (input.consumeShift()) {
      this.tryPhaseShift();
    }

    this.carryRiders();
    this.checkDuoGoal(time);

    if (this.player2) {
      const fate = shouldTeamDie({
        p1Alive: !this.player.dead,
        p2Alive: !this.player2.dead,
        p1Y: this.player.y,
        p2Y: this.player2.y,
        killY: this.level.heightPx + 120,
        chainSnapped: this.chainSnapped,
      });
      if (fate.dead) this.die(fate.cause);
    } else if (this.player.y > this.level.heightPx + 120) {
      // Solo keeps the original silent pit death.
      this.die();
    }
  }

  /** Co-op cannon boarding, aiming and flight. Returns true while cannons own input. */
  private updateCannon(time: number, delta: number): boolean {
    const partner = this.player2;
    const keyboard = this.input.keyboard;
    if (!partner || !keyboard || this.cannonList.length === 0) return false;

    if (this.cannon) {
      this.updateDuoCamera(delta);
      this.chain?.update({ x: this.player.x, y: this.player.y }, { x: partner.x, y: partner.y });
      if (!this.cannonFlight) {
        const keys = this.aimKeys;
        if (keys) {
          if (Phaser.Input.Keyboard.JustDown(keys.up)) this.cannonAngle = Math.min(80, this.cannonAngle + 2);
          if (Phaser.Input.Keyboard.JustDown(keys.down)) this.cannonAngle = Math.max(20, this.cannonAngle - 2);
          if (Phaser.Input.Keyboard.JustDown(keys.w)) this.cannonPower = Math.min(10, this.cannonPower + 1);
          if (Phaser.Input.Keyboard.JustDown(keys.s)) this.cannonPower = Math.max(1, this.cannonPower - 1);
        }
        this.drawCannonAim();
        return true;
      }

      const shiftP1 = input.p1().consumeShift();
      const shiftP2 = input.p2().consumeShift();
      if (shiftP1 || shiftP2) this.tryPhaseShift();
      this.cannonFlightElapsed += delta;
      if (this.cannonExpectedLanding && this.player.body.blocked.down && partner.body.blocked.down &&
        this.player.x >= this.cannon.landX1 && this.player.x <= this.cannon.landX2 &&
        partner.x >= this.cannon.landX1 && partner.x <= this.cannon.landX2) {
        const center = (this.cannon.landX1 + this.cannon.landX2) / 2;
        this.player.setPosition(center - 20, this.cannon.landY - 14);
        partner.setPosition(center + 20, this.cannon.landY - 14);
        this.player.body.setVelocity(0, 0);
        partner.body.setVelocity(0, 0);
        this.cannonUsed.add(this.cannon);
        this.cannonFlight = false;
        this.cannon = undefined;
        this.cannonAim?.destroy(); this.cannonAim = undefined;
        this.cannonPath?.destroy(); this.cannonPath = undefined;
        return false;
      }
      if (this.cannonFlightElapsed > 6500 || Math.min(this.player.y, partner.y) > this.cannon.landY + 100) {
        sfx.play('hurt');
        this.cannonFlight = false;
        this.cannonAim?.destroy(); this.cannonAim = undefined;
        this.cannonPath?.destroy(); this.cannonPath = undefined;
        this.die('fall');
      }
      return true;
    }

    if (this.cannonFlight) return true;
    let closest: CannonLauncher | undefined;
    let closestDistance = Number.POSITIVE_INFINITY;
    for (const launcher of this.cannonList) {
      if (this.cannonUsed.has(launcher)) continue;
      const d1 = Phaser.Math.Distance.Between(this.player.x, this.player.y, launcher.x, launcher.y);
      const d2 = Phaser.Math.Distance.Between(partner.x, partner.y, launcher.x, launcher.y);
      const distance = Math.max(d1, d2);
      if (distance <= this.level.tileSize * 3 && distance < closestDistance) {
        closest = launcher;
        closestDistance = distance;
      }
    }
    if (!closest) {
      this.cannonP1At = this.cannonP2At = Number.NEGATIVE_INFINITY;
      this.cannonWasP1Down = this.cannonWasP2Down = false;
      return false;
    }

    if (time - this.cannonPromptAt > 2200) {
      this.cannonPromptAt = time;
      bus.emit('toast', { text: 'ENTER CANNON: press Down (P1) / S (P2)' });
    }

    const p1Down = input.p1().down;
    const p2Down = input.p2().down;
    if (time - this.cannonP1At > 2000) this.cannonP1At = Number.NEGATIVE_INFINITY;
    if (time - this.cannonP2At > 2000) this.cannonP2At = Number.NEGATIVE_INFINITY;
    if (p1Down && !this.cannonWasP1Down) this.cannonP1At = time;
    if (p2Down && !this.cannonWasP2Down) this.cannonP2At = time;
    this.cannonWasP1Down = p1Down;
    this.cannonWasP2Down = p2Down;
    if (Math.abs(this.cannonP1At - this.cannonP2At) <= 2000) {
      this.cannon = closest;
      this.cannonAngle = 45;
      this.cannonPower = gameMode.difficulty === 'easy' ? 8 : 9;
      this.cannonFlight = false;
      this.player.body.setVelocity(0, 0); partner.body.setVelocity(0, 0);
      this.player.body.enable = false; partner.body.enable = false;
      this.player.setVisible(false); partner.setVisible(false);
      this.cannonAim = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.overlay);
      this.cannonAim.add(this.add.text(GAME.WIDTH / 2, 72, 'CANNON AIM', {
        fontFamily: GAME.MONO, fontSize: '20px', color: '#7ef2d0', backgroundColor: '#101a2acc',
        padding: { x: 12, y: 8 },
      }).setOrigin(0.5));
      this.cannonAim.add(this.add.text(GAME.WIDTH / 2, 108, '', {
        fontFamily: GAME.MONO, fontSize: '14px', color: '#ffffff', backgroundColor: '#101a2acc',
        padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setName('cannon-values'));
      this.cannonPath = this.add.graphics().setDepth(DEPTH.effects);
      sfx.play('select');
      this.drawCannonAim();
      return true;
    }
    return false;
  }

  private drawCannonAim(): void {
    if (!this.cannon || !this.cannonAim || !this.cannonPath) return;
    const values = this.cannonAim.getByName('cannon-values') as Phaser.GameObjects.Text;
    values.setText(`P1 UP/DOWN: ANGLE ${this.cannonAngle}°   P2 W/S: POWER ${this.cannonPower}   SPACE: FIRE`);
    this.cannonPath.clear();
    if (gameMode.difficulty === 'hard') return;
    const velocity = launchVelocity({ angleDeg: this.cannonAngle, power: this.cannonPower }, 1000);
    const points = samplePath(this.cannon.x, this.cannon.y, velocity, TUNING.gravity, 0.08,
      gameMode.difficulty === 'easy' ? 38 : 16);
    this.cannonPath.fillStyle(0x7ef2d0, 0.85);
    for (let i = 0; i < points.length; i += 2) {
      const point = points[i];
      if (point) this.cannonPath.fillCircle(point.x, point.y, 2.5);
    }
  }

  private fireCannon(): void {
    if (!this.cannon || this.cannonFlight || !this.player2) return;
    const velocity = launchVelocity({ angleDeg: this.cannonAngle, power: this.cannonPower }, 1000);
    const path = samplePath(this.cannon.x, this.cannon.y, velocity, TUNING.gravity, 0.04, 220);
    this.cannonExpectedLanding = landsInZone(path, {
      x1: this.cannon.landX1, x2: this.cannon.landX2, y: this.cannon.landY,
    });
    this.cannonFlightElapsed = 0;
    this.cannonFlight = true;
    this.player.setPosition(this.cannon.x - 20, this.cannon.y);
    this.player2.setPosition(this.cannon.x + 20, this.cannon.y);
    for (const player of [this.player, this.player2]) {
      player.setVisible(true);
      player.body.enable = true;
      player.body.setAllowGravity(true);
      player.body.setVelocity(velocity.vx, velocity.vy);
    }
    this.cannonAim?.destroy(); this.cannonAim = undefined;
    this.cannonPath?.destroy(); this.cannonPath = undefined;
    this.cameras.main.shake(180, 0.012);
    this.cameras.main.flash(90, 255, 236, 178);
    this.physics.world.pause();
    this.time.delayedCall(55, () => this.physics.world.resume());
    sfx.play('cannon');
    bus.emit('cannon:fired', { angleDeg: this.cannonAngle, power: this.cannonPower, hazard: this.cannon.hazard });
  }

  /** Keep the midpoint target and pull the zoom back for wide splits. */
  private updateDuoCamera(delta: number): void {
    if (!this.player2 || !this.followTarget) return;

    const midX = (this.player.x + this.player2.x) / 2;
    const midY = (this.player.y + this.player2.y) / 2;
    this.followTarget.setPosition(midX, midY);

    const distance = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.player2.x,
      this.player2.y,
    );
    const tiles = distance / this.level.tileSize;
    const targetZoom =
      tiles > 8 ? Phaser.Math.Clamp(1 - (tiles - 8) * 0.025, 0.75, 1) : 1;
    const cam = this.cameras.main;
    cam.zoom += (targetZoom - cam.zoom) * Math.min(1, delta / 90);
  }

  /**
   * Pull both bodies along the chain axis, then redraw the overlay.
   * Runs once per frame in `update()` — never inside a physics callback.
   */
  private updateChain(delta: number): void {
    const partner = this.player2;
    if (!partner) return;

    const a = { x: this.player.x, y: this.player.y };
    const b = { x: partner.x, y: partner.y };
    this.chain?.update(a, b);

    if (isSnapped(a, b, DUO.chain.snapLength)) {
      // The team-fate check in `update()` turns this into one shared death.
      this.chainSnapped = true;
      return;
    }

    const dt = Math.min(delta, 40) / 1000;
    const result = pullVelocities(
      a,
      b,
      { x: this.player.body.velocity.x, y: this.player.body.velocity.y },
      { x: partner.body.velocity.x, y: partner.body.velocity.y },
      DUO.chain,
      dt,
    );
    this.player.body.setVelocity(result.va.x, result.va.y);
    partner.body.setVelocity(result.vb.x, result.vb.y);
  }

  /** Both players must touch the goal (within 2 s of each other) in Duo. */
  private checkDuoGoal(time: number): void {
    if (!this.player2 || !this.level.goal || this.finished) return;

    if (time - this.goalTouchAt.p1 > 2000) this.goalTouchAt.p1 = Number.NEGATIVE_INFINITY;
    if (time - this.goalTouchAt.p2 > 2000) this.goalTouchAt.p2 = Number.NEGATIVE_INFINITY;

    const p1 = this.goalTouchAt.p1 !== Number.NEGATIVE_INFINITY;
    const p2 = this.goalTouchAt.p2 !== Number.NEGATIVE_INFINITY;
    if (p1 && p2) {
      this.completeLevel();
      return;
    }
    if ((p1 || p2) && time - this.partnerToastAt > 2500) {
      this.partnerToastAt = time;
      bus.emit('toast', { text: 'WAITING FOR PARTNER' });
    }
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    if (this.player2) {
      // Follow the midpoint so neither player can leave the frame.
      this.followTarget = this.add
        .image((this.player.x + this.player2.x) / 2, (this.player.y + this.player2.y) / 2, TEX.particle)
        .setVisible(false);
      cam.startFollow(this.followTarget, true, 0.14, 0.14);
      cam.setDeadzone(220, 120);
    } else {
      cam.startFollow(this.player, true, 0.14, 0.14);
      cam.setDeadzone(150, 90);
    }
    cam.fadeIn(220, 0, 0, 0);
  }

  /** Find a spawn one tile beside `base` that is not inside a wall. */
  private duoOffsetSpawn(base: { x: number; y: number }): { x: number; y: number } {
    const tile = this.level.tileSize;
    for (const dx of [1, -1, 2, -2, 3, -3]) {
      const x = base.x + dx * tile;
      if (!this.level.isSolidAt(x, base.y) && !this.level.isSolidAt(x, base.y - tile / 2)) {
        return { x, y: base.y };
      }
    }
    return base;
  }

  private setupCollisions(): void {
    this.wirePlayer(this.player, 'p1');
    if (this.player2) this.wirePlayer(this.player2, 'p2');

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.level.phaseA);
    this.physics.add.collider(this.groups.enemies, this.level.phaseB);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.mathGates);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);
  }

  /** One player's full interaction set. Solo wires P1 exactly as before. */
  private wirePlayer(player: Player, tag: 'p1' | 'p2'): void {
    this.physics.add.collider(player, this.level.solids);
    this.physics.add.collider(player, this.level.oneways);
    this.physics.add.collider(player, this.level.phaseA);
    this.physics.add.collider(player, this.level.phaseB);
    this.physics.add.collider(player, this.groups.platforms);
    this.physics.add.collider(player, this.groups.gates);
    this.physics.add.collider(player, this.groups.mathGates);
    this.physics.add.overlap(player, this.groups.mathGates, (_player, object) => {
      const gate = object as MathGate;
      if (!gate.isOpen) this.die(tag);
    });

    this.physics.add.overlap(player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(player, this.groups.shards, (_p, object) => {
      this.handleShard(object as CipherShard);
    });

    this.physics.add.overlap(player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy, player, tag);
    });

    this.physics.add.overlap(player, this.groups.hazards, () => {
      this.die(tag);
    });

    this.physics.add.overlap(player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring, player);
    });

    this.physics.add.overlap(player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    this.physics.add.overlap(player, this.groups.checkpoints, (_p, object) => {
      (object as SaveTerminal).activate();
    });

    if (this.level.goal) {
      this.physics.add.overlap(player, this.level.goal, () => {
        if (this.player2) this.goalTouchAt[tag] = this.time.now;
        else this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown', this.onKeyDown);
  }

  private updateMathGates(time: number, interactP1: boolean, interactP2: boolean): boolean {
    const gates = this.groups.mathGates.getChildren() as MathGate[];
    let closest: MathGate | undefined;
    let closestDistance = Number.POSITIVE_INFINITY;
    for (const gate of gates) {
      gate.updatePrompt(this.player, this.player2, time);
      if (!gate.canInteract(time)) continue;
      if (gate.isNear(this.player)) {
        const distance = Math.abs(gate.x - this.player.x);
        if (distance < closestDistance) {
          closest = gate;
          closestDistance = distance;
        }
      }
      if (this.player2 && gate.isNear(this.player2)) {
        const distance = Math.abs(gate.x - this.player2.x);
        if (distance < closestDistance) {
          closest = gate;
          closestDistance = distance;
        }
      }
    }
    if (!closest || (!interactP1 && !interactP2)) return false;

    closest.beginInteraction();
    const puzzle = generateMathPuzzle(gameMode.difficulty, this.puzzleSeed++, closest.topic);
    this.scene.pause();
    this.scene.launch(SCENES.MATH_PUZZLE, {
      gateId: closest.gateId,
      puzzle,
      difficulty: gameMode.difficulty,
    });
    this.scene.bringToTop(SCENES.MATH_PUZZLE);
    return true;
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (this.cannon) {
      if (event.code === 'Space' || event.code === 'Enter') this.fireCannon();
      return;
    }
    switch (event.code) {
      case 'Escape':
      case 'KeyP':
        this.pauseGame();
        break;
      case 'KeyR':
        if (!this.finished) {
          sfx.play('select');
          this.scene.restart({ levelId: this.levelDef.id });
        }
        break;
      case 'KeyH':
        if (this.levelDef.hint) bus.emit('toast', { text: this.levelDef.hint });
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyX':
        // Duo uses its own team-action keys (`/`/`Enter` and `Q`) via InputManager.
        if (!gameMode.isDuo) this.tryPhaseShift();
        break;
      case 'Backquote':
        if (!this.tuning) this.tuning = new TuningPanel(this);
        this.tuning.toggle();
        break;
      default:
        break;
    }
  };

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin();
    sfx.play('coin');
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleShard(shard: CipherShard): void {
    if (!shard.collect()) return;
    gameState.addShard();
    sfx.play('shard', gameState.shards);
    this.burst(shard.x, shard.y, 0x7ef2d0, 12);
  }

  private handleEnemy(enemy: Enemy, player: Player, tag: 'p1' | 'p2'): void {
    if (!enemy.alive) return;

    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      sfx.play('stomp');
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    this.burst(player.x, player.y, 0xff6b6b, 5);
    this.die(tag);
  }

  private handleSpring(spring: Spring, player: Player): void {
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    sfx.play('jump');
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /**
   * Refresh ORACLE's dialogue in the background. Authored JSON lines show
   * immediately; generated lines replace them only while this scene lives.
   */
  private refreshOracle(): void {
    const oracle = this.groups.npcs
      .getChildren()
      .find((child) => (child as Npc).npcName === 'ORACLE') as Npc | undefined;
    if (!oracle) return;

    const ctx = {
      levelName: this.levelDef.name,
      deaths: gameState.levelDeaths,
      shards: gameState.shards,
      shardsTotal: gameState.shardsTotal,
      timeSec: gameState.elapsedMs / 1000,
    };

    void getOracleLines(ctx, this.levelDef.hints ?? [])
      .then((lines) => {
        if (!this.scene.isActive() || !oracle.active) return;
        oracle.setLines(lines);
      })
      .catch(() => undefined);
  }

  /* --------------------------------------------------------- cipher shift */

  private tryPhaseShift(): void {
    if (this.dying || this.finished) return;
    const rects: PhaseRect[] = [this.rectFor(this.player)];
    if (this.player2) rects.push(this.rectFor(this.player2));
    const target = otherPhase(this.phases.phase);
    const blocks = this.level.blocksForPhase(target);
    const result = this.phases.tryShift(this.time.now, rects, blocks);

    if (!result.shifted) {
      sfx.play('denied');
      this.cameras.main.shake(90, 0.003);
      if (result.reason === 'blocked') bus.emit('toast', { text: 'SHIFT BLOCKED — no room to decode here' });
      return;
    }

    this.level.setPhase(result.phase);
    bus.emit('phase:toggled', { phase: result.phase });
    sfx.play('shift', result.phase === 'decoded' ? 1 : 0);
    this.cameras.main.flash(
      120,
      result.phase === 'decoded' ? 126 : 255,
      result.phase === 'decoded' ? 242 : 79,
      result.phase === 'decoded' ? 208 : 216,
    );
  }

  /** Body rectangle used by the phase safety check. */
  private rectFor(player: Player): PhaseRect {
    const body = player.body;
    return { x: body.x, y: body.y, width: body.width, height: body.height };
  }

  /* ------------------------------------------------------------- state */

  /** Unified death: costs one shared life, rolls back attempt totals, respawns. */
  private die(cause: TeamDeathCause | null = null): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    if (cause === 'snap') bus.emit('toast', { text: 'CHAIN SNAPPED' });
    else if (cause === 'fall') bus.emit('toast', { text: 'BOTH DECODERS FELL' });

    this.player.kill();
    this.player2?.kill();
    const alive = gameState.loseLife();
    gameState.restoreAttempt();
    sfx.play('hurt');
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.finished = true;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;
    if (this.player2) {
      this.player2.body.setVelocity(0, 0);
      this.player2.body.enable = false;
    }
    sfx.play('levelClear');

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
      timeMs: gameState.elapsedMs,
      shards: gameState.shards,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    if (this.player2) this.burst(this.player2.x, this.player2.y - 24, 0xffb454, 14);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      timeMs: gameState.elapsedMs,
      deaths: gameState.levelDeaths,
      shards: gameState.shards,
      shardsTotal: gameState.shardsTotal,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying || this.scene.isPaused()) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const riders = this.player2 ? [this.player, this.player2] : [this.player];
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      for (const rider of riders) {
        const body = rider.body;
        if (!body.blocked.down) continue;
        if (Math.abs(body.bottom - platformBody.top) > 8) continue;
        if (body.right <= platformBody.left || body.left >= platformBody.right) continue;
        rider.x += dx;
        rider.y += dy;
      }
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
