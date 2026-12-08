import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export type CannonHazard = 'water' | 'fire';

export interface CannonLauncherOptions {
  landX1: number;
  landX2: number;
  landY: number;
  hazard: CannonHazard;
}

/** Reusable co-op launcher with a configured safe landing strip. */
export class CannonLauncher extends Phaser.GameObjects.Image {
  readonly landX1: number;
  readonly landX2: number;
  readonly landY: number;
  readonly hazard: CannonHazard;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    options: CannonLauncherOptions,
  ) {
    super(scene, x, y, TEX.cannon);
    this.landX1 = Math.min(options.landX1, options.landX2);
    this.landX2 = Math.max(options.landX1, options.landX2);
    this.landY = options.landY;
    this.hazard = options.hazard;
    this.setDisplaySize(48, 32).setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.groups.cannons.add(this);
  }
}
