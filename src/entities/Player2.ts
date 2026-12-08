import type Phaser from 'phaser';
import { Player } from '@/entities/Player';
import { PLAYER2_SPEC } from '@/content/player';
import { input } from '@/systems/InputManager';

/**
 * BIT — the second decoder.
 *
 * Same controller as BYTE (coyote time, jump buffer, variable jump) but reads
 * the dedicated P2 control source (WASD + Q). It only exists in Duo mode.
 */
export class Player2 extends Player {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, PLAYER2_SPEC, input.p2());
  }
}

export function createPlayer2(scene: Phaser.Scene, x: number, y: number): Player2 {
  return new Player2(scene, x, y);
}
