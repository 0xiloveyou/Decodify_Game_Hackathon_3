import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import { sfx } from '@/systems/Sfx';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A Cipher Gate: a tall barrier that opens once the player has collected the
 * required number of shards. The requirement comes from level JSON
 * (`"requires": 3`) so nothing here is level-specific.
 */
export class CipherGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly requires: number;
  private opened = false;
  private label: Phaser.GameObjects.Text;
  private unsubscribe: () => void;

  constructor(scene: GameScene, x: number, y: number, requires = 3) {
    super(scene, x, y, TEX.gate);
    this.requires = Math.max(1, Math.floor(requires));
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.hazards);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.gates.add(this);

    this.body.setSize(28, 92);
    this.body.setOffset(2, 2);

    this.label = scene.add
      .text(this.x, this.y - 100, this.labelText(gameState.shards), {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#7ef2d0',
        backgroundColor: '#0b1426cc',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.items + 1);

    this.unsubscribe = bus.on('shards:changed', ({ shards }) => this.onShards(shards));
    this.once('destroy', () => {
      this.unsubscribe();
      this.label.destroy();
    });

    this.onShards(gameState.shards);
  }

  private labelText(shards: number): string {
    return `${Math.min(shards, this.requires)}/${this.requires}`;
  }

  private onShards(shards: number): void {
    if (this.opened) return;
    this.label.setText(this.labelText(shards));
    if (shards >= this.requires) this.open();
  }

  private open(): void {
    if (this.opened) return;
    this.opened = true;
    this.body.enable = false;
    this.label.setVisible(false);
    sfx.play('gate');
    bus.emit('toast', { text: 'GATE OPEN — the Archive yields' });

    this.scene.tweens.add({
      targets: this,
      alpha: 0.15,
      scaleY: 0.85,
      duration: 320,
      ease: 'Cubic.easeOut',
    });
  }
}
