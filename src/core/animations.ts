import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import { PLAYER_ANIM } from '@/entities/Player';
import type { PlayerSpec } from '@/content/player';

/**
 * Animation definitions, built from the player spec so that swapping the hero
 * sheet is a data change rather than a code change.
 *
 * Call once per spec (BYTE and BIT) so each texture gets its own animation keys.
 */
export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  const keys = spec.animKeys ?? PLAYER_ANIM;
  const frames = (indices: number[]) => indices.map((frame) => ({ key: spec.texture, frame }));

  create(scene, keys.idle, frames(spec.anims.idle), 3, -1);
  create(scene, keys.run, frames(spec.anims.run), spec.runFrameRate, -1);
  create(scene, keys.jump, frames(spec.anims.jump), 1, 0);
  create(scene, keys.fall, frames(spec.anims.fall), 1, 0);
  create(scene, keys.hurt, frames(spec.anims.hurt), 1, 0);

  create(
    scene,
    'walker-walk',
    [
      { key: TEX.walker, frame: 0 },
      { key: TEX.walker, frame: 1 },
    ],
    6,
    -1,
  );

  create(
    scene,
    'crawler-walk',
    [
      { key: TEX.crawler, frame: 0 },
      { key: TEX.crawler, frame: 1 },
    ],
    10,
    -1,
  );
}

function create(
  scene: Phaser.Scene,
  key: string,
  frames: Phaser.Types.Animations.AnimationFrame[],
  frameRate: number,
  repeat: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames, frameRate, repeat });
}
