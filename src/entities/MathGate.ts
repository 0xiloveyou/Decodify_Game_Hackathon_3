import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import { sfx } from '@/systems/Sfx';
import type { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';

export interface MathGateOptions {
  /** Wall height in tiles (default 4). */
  height?: number;
  /** `add | mul | mix | equation`; passed to the puzzle generator. */
  topic?: string;
  /** Optional stable id; otherwise derived from the level id and tile. */
  id?: string;
}

/**
 * A vertical saw wall. It is solid and lethal while closed; a nearby decoder
 * can open the MathPuzzle overlay. Solving retracts it for the rest of the
 * level attempt (the scene restart reads the solved id from `GameState`).
 */
export class MathGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly gateId: string;
  readonly topic: string;
  readonly heightTiles: number;

  private blades: Phaser.GameObjects.Image[] = [];
  private sign: Phaser.GameObjects.Text;
  private prompt: Phaser.GameObjects.Text;
  private opened = false;
  private interacting = false;
  private lockedUntil = 0;
  private unsubscribe: () => void;

  constructor(scene: GameScene, x: number, y: number, options: MathGateOptions = {}) {
    super(scene, x, y, TEX.sawWall);

    this.heightTiles = Math.max(2, Math.min(8, Math.round(options.height ?? 4)));
    this.topic = options.topic ?? 'mix';
    const tile = GAME.TILE_SIZE;
    const heightPx = this.heightTiles * tile;
    const tileX = Math.round(x / tile);
    const tileY = Math.round(y / tile);
    this.gateId =
      options.id && options.id.trim() !== ''
        ? options.id
        : `${scene.levelDef.id}:math:${tileX}:${tileY}`;

    this.setOrigin(0.5, 1);
    this.y = y + tile / 2;
    this.setDisplaySize(tile, heightPx);
    this.setDepth(DEPTH.hazards);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.mathGates.add(this);

    this.body.setSize(28, heightPx - 4);
    this.body.setOffset(2, 2);

    const top = this.y - heightPx;
    for (let i = 0; i < this.heightTiles; i++) {
      const blade = scene.add
        .image(x, top + i * tile + tile / 2, TEX.sawBlade)
        .setDepth(DEPTH.hazards + 1);
      scene.tweens.add({
        targets: blade,
        angle: 360,
        duration: 1200 + i * 90,
        repeat: -1,
        ease: 'Linear',
      });
      this.blades.push(blade);
    }

    this.sign = scene.add
      .text(x, top - 10, 'SAW-LOCK · ENTER / E', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: '#0b1426cc',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.items + 1);

    this.prompt = scene.add
      .text(x, top - 38, 'PRESS E TO DECODE', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#7ef2d0',
        backgroundColor: '#0b1426ee',
        padding: { x: 7, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.items + 2)
      .setVisible(false);

    this.unsubscribe = bus.on('puzzle:solved', ({ gateId }) => {
      if (gateId === this.gateId) this.open();
    });
    const onFailed = bus.on('puzzle:failed', ({ gateId, lockoutMs }) => {
      if (gateId === this.gateId) this.jam(lockoutMs);
    });
    const onClosed = bus.on('puzzle:closed', ({ gateId }) => {
      if (gateId === this.gateId) this.interacting = false;
    });
    const offSolved = this.unsubscribe;
    this.unsubscribe = () => {
      offSolved();
      onFailed();
      onClosed();
    };

    this.once('destroy', () => {
      this.unsubscribe();
      this.blades.forEach((blade) => blade.destroy());
      this.sign.destroy();
      this.prompt.destroy();
    });

    if (gameState.isGateSolved(this.gateId)) this.open(false);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  /** True while a living player is within two tiles horizontally and overlapping vertically. */
  isNear(player: Player): boolean {
    if (player.dead) return false;
    const dx = Math.abs(player.x - this.x);
    const vertical = player.body.bottom >= this.body.top - 6 && player.body.top <= this.body.bottom + 6;
    return dx <= GAME.TILE_SIZE * 2 && vertical;
  }

  canInteract(time: number): boolean {
    return !this.opened && !this.interacting && time >= this.lockedUntil;
  }

  beginInteraction(): void {
    this.interacting = true;
    this.prompt.setVisible(false);
  }

  /** Show the contextual prompt only when the puzzle can actually be opened. */
  updatePrompt(player: Player, partner: Player | undefined, time: number): void {
    if (this.opened || this.interacting) {
      this.prompt.setVisible(false);
      return;
    }
    const near = this.isNear(player) || (partner !== undefined && this.isNear(partner));
    const locked = time < this.lockedUntil;
    this.prompt.setVisible(near);
    if (!near) return;

    if (locked) {
      const seconds = Math.max(1, Math.ceil((this.lockedUntil - time) / 1000));
      this.prompt.setText(`SAWS JAMMED — ${seconds}s`).setColor('#ff8ba5');
    } else {
      this.prompt.setText('PRESS ENTER / E TO DECODE').setColor('#7ef2d0');
    }
  }

  private jam(lockoutMs: number): void {
    this.interacting = false;
    this.lockedUntil = this.scene.time.now + Math.max(0, lockoutMs);
    this.blades.forEach((blade) => blade.setTint(0xff4fd8));
    this.scene.time.delayedCall(360, () => {
      this.blades.forEach((blade) => blade.clearTint());
    });
    this.scene.cameras.main.shake(110, 0.004);
    sfx.play('denied');
  }

  private open(markSolved = true): void {
    if (this.opened) return;
    this.opened = true;
    this.interacting = false;
    this.body.enable = false;
    if (markSolved) {
      gameState.markGateSolved(this.gateId);
      sfx.play('gate');
    }

    this.sign.setVisible(false);
    this.prompt.setVisible(false);
    this.blades.forEach((blade) => {
      this.scene.tweens.killTweensOf(blade);
      this.scene.tweens.add({
        targets: blade,
        alpha: 0,
        y: blade.y + 14,
        duration: 280,
        ease: 'Cubic.easeOut',
      });
    });
    this.scene.tweens.add({
      targets: this,
      alpha: 0.16,
      scaleX: 0.45,
      duration: 320,
      ease: 'Cubic.easeOut',
    });
  }
}
