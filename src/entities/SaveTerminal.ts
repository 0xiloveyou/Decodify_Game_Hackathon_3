import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import { sfx } from '@/systems/Sfx';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A checkpoint terminal. Touching it records a respawn point for the current
 * level; `R` and death restarts return there instead of the level start.
 */
export class SaveTerminal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private activated = false;
  private levelId: string;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.terminal);
    this.levelId = scene.levelDef.id;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(26, 28);
    this.body.setOffset(3, 4);
    scene.groups.checkpoints.add(this);

    scene.tweens.add({
      targets: this,
      scaleX: 1.06,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  get isActivated(): boolean {
    return this.activated;
  }

  activate(): void {
    if (this.activated) return;
    this.activated = true;

    const existing = gameState.checkpoint;
    if (existing && existing.levelId === this.levelId && existing.x === this.x) return;

    // Respawn slightly above the terminal so the player is never inside it.
    gameState.setCheckpoint(this.levelId, this.x, this.y - 26);
    this.setTint(0x7ef2d0);
    this.scene.tweens.add({
      targets: this,
      scale: 1.25,
      duration: 150,
      yoyo: true,
    });
    this.scene.cameras.main.flash(160, 126, 242, 208);
    sfx.play('checkpoint');
    bus.emit('toast', { text: 'SAVED — checkpoint terminal online' });
  }
}
