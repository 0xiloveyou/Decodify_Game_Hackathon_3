import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

const BLINK_INTERVAL_MS = 2500;
const TELEGRAPH_MS = 400;
const BLINK_TILES = 2;

/**
 * A patrol enemy that telegraphs, then teleports two tiles forward through the
 * glitch. It only blinks onto solid floor with no wall in the destination tile,
 * so it can never phase into geometry.
 */
export class GlitchCrawler extends Enemy {
  private dir = -1;
  private sinceBlink = 0;
  private telegraphLeft = 0;
  private blinking = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.crawler, 0);
    this.body.setSize(24, 24);
    this.body.setOffset(4, 6);
    this.speed = 52;
    this.points = 150;
    this.play('crawler-walk');
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, delta: number): void {
    if (this.telegraphLeft > 0) {
      this.telegraphLeft -= delta;
      this.setVelocityX(0);
      this.setAlpha(0.35 + 0.55 * Math.abs(Math.sin(time / 40)));
      if (this.telegraphLeft <= 0) {
        this.setAlpha(1);
        this.blink();
      }
      return;
    }

    if (this.blinking) return;

    this.patrol();
    this.sinceBlink += delta;
    if (this.sinceBlink >= BLINK_INTERVAL_MS) {
      this.sinceBlink = 0;
      this.telegraphLeft = TELEGRAPH_MS;
    }
  }

  private patrol(): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const level = (this.scene as GameScene).level;
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isSolidAt(aheadX, footY)) this.dir *= -1;
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
    this.setTint(0xff4fd8);
    this.scene.time.delayedCall(80, () => {
      if (this.active) this.clearTint();
    });
  }

  private blink(): void {
    const level = (this.scene as GameScene).level;
    if (!level) return;

    const targetX = this.x + this.dir * BLINK_TILES * GAME.TILE_SIZE;
    const footY = this.body.bottom + 4;
    const hasFloor = level.isSolidAt(targetX, footY);
    const blocked = level.isSolidAt(targetX, this.y);
    if (!hasFloor || blocked) return;

    this.blinking = true;
    this.body.reset(targetX, this.y);

    this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.2, to: 1 },
      duration: 160,
      onComplete: () => {
        this.blinking = false;
      },
    });
  }
}
