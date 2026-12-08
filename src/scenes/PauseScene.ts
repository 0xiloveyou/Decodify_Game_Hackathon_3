import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { sfx } from '@/systems/Sfx';
import { Button } from '@/ui/Button';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 132, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 216, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    });
    new Button(this, GAME.WIDTH / 2, 272, 'Restart from checkpoint', {
      onClick: () => this.restart(true),
    });
    new Button(this, GAME.WIDTH / 2, 328, 'Restart from beginning', {
      onClick: () => this.restart(false),
    });
    const muteButton = new Button(this, GAME.WIDTH / 2, 384, this.muteLabel(), {
      onClick: () => {
        sfx.toggleMute();
        muteButton.setLabel(this.muteLabel());
      },
    });
    new Button(this, GAME.WIDTH / 2, 440, 'Quit to level select', { onClick: () => this.quit() });

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 26,
        'ESC / P  resume      M  mute      Q  quit',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart(true));
    this.input.keyboard?.on('keydown-Q', () => this.quit());
    this.input.keyboard?.on('keydown-M', () => {
      sfx.toggleMute();
      muteButton.setLabel(this.muteLabel());
    });
  }

  private muteLabel(): string {
    return sfx.isMuted ? 'Audio: OFF' : 'Audio: ON';
  }

  private resume(): void {
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(fromCheckpoint: boolean): void {
    if (!fromCheckpoint) {
      gameState.clearCheckpoint();
      gameState.restoreAttempt();
    }
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
