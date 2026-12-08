import { Enemy } from '@/entities/Enemy';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface PacketDroneOptions {
  /** Horizontal travel radius, in pixels. */
  dx?: number;
  /** Vertical travel radius, in pixels. */
  dy?: number;
  /** Oscillation speed multiplier. */
  speed?: number;
  /** Starting phase offset, in radians. */
  phase?: number;
}

/**
 * A hovering packet drone. It ignores gravity and traces a smooth sine loop
 * around its spawn point, so it is data-driven by `dx`/`dy`/`speed` in JSON.
 * Stompable like any other enemy.
 */
export class PacketDrone extends Enemy {
  private readonly baseX: number;
  private readonly baseY: number;
  private readonly radiusX: number;
  private readonly radiusY: number;
  private readonly rate: number;
  private readonly phaseOffset: number;

  constructor(scene: GameScene, x: number, y: number, options: PacketDroneOptions = {}) {
    super(scene, x, y, TEX.drone, 0);
    this.baseX = x;
    this.baseY = y;
    this.radiusX = options.dx ?? 72;
    this.radiusY = options.dy ?? 18;
    this.rate = Math.max(0.1, options.speed ?? 1);
    this.phaseOffset = options.phase ?? 0;

    this.body.setAllowGravity(false);
    this.body.setSize(26, 18);
    this.body.setOffset(3, 8);
    this.points = 175;
    scene.groups.enemies.add(this);

    scene.tweens.add({
      targets: this,
      angle: { from: -4, to: 4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  protected tick(time: number): void {
    const t = (time / 1000) * this.rate + this.phaseOffset;
    const x = this.baseX + Math.sin(t) * this.radiusX;
    const y = this.baseY + Math.sin(t * 1.7) * this.radiusY;
    this.body.reset(x, y);
    this.setFlipX(Math.cos(t) < 0);
  }
}
