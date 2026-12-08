import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A Cipher Shard: the collectible that powers a Cipher Gate.
 *
 * It lives in its own `shards` group so the count is independent from coins,
 * bobs and spins, and pops with a rising burst when collected.
 */
export class CipherShard extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.shard);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(18, 18);
    this.body.setOffset(3, 3);

    scene.groups.shards.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 5,
      angle: 360,
      duration: 1400,
      delay: Math.random() * 300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 26,
      angle: 540,
      alpha: 0,
      scale: 1.8,
      duration: 280,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
