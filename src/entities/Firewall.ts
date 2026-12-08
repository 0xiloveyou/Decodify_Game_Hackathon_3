import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { firewallOnAt, firewallWarningAt } from '@/systems/firewall';
import type { GameScene } from '@/scenes/GameScene';
import type { GamePhase } from '@/types';

export type FirewallPhase = GamePhase | 'any';

export interface FirewallOptions {
  on?: number;
  off?: number;
  offset?: number;
  phase?: FirewallPhase;
}

/**
 * A vertical data firewall. It alternates between lethal and safe, telegraphs
 * the switch-on with an amber flicker, and can be bound to one reality phase.
 *
 * Timers use the scene clock, so pause/restart behave correctly; the body is
 * simply disabled while safe or phase-inactive.
 */
export class Firewall extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly onMs: number;
  private readonly offMs: number;
  private readonly offsetMs: number;
  private readonly phase: FirewallPhase;
  private timer?: Phaser.Time.TimerEvent;

  constructor(scene: GameScene, x: number, y: number, options: FirewallOptions = {}) {
    super(scene, x, y, TEX.firewall);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.hazards);

    this.onMs = Math.max(200, options.on ?? 1500);
    this.offMs = Math.max(200, options.off ?? 1200);
    this.offsetMs = options.offset ?? 0;
    this.phase = options.phase ?? 'any';

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(18, 92);
    this.body.setOffset(3, 2);
    scene.groups.hazards.add(this);

    this.refresh();
    this.timer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => this.refresh(),
    });

    this.once('destroy', () => {
      this.timer?.remove();
      this.timer = undefined;
    });
  }

  get isLethal(): boolean {
    return this.body.enable;
  }

  private refresh(): void {
    const scene = this.scene as GameScene;
    const phaseOk = this.phase === 'any' || this.phase === scene.level.phase;

    if (!phaseOk) {
      this.body.enable = false;
      this.setAlpha(0.08);
      this.clearTint();
      return;
    }

    const timing = { on: this.onMs, off: this.offMs, offset: this.offsetMs };
    const now = scene.time.now;
    const lethal = firewallOnAt(now, timing);
    const warning = !lethal && firewallWarningAt(now, timing);

    this.body.enable = lethal;
    this.setAlpha(lethal ? 1 : warning ? 0.85 : 0.28);

    if (warning) this.setTint(0xffd166);
    else if (lethal) this.setTint(0xffffff);
    else this.setTint(0x8fd3ff);
  }
}
