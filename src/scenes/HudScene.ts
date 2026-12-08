import Phaser from 'phaser';
import { aiStatus } from '@/ai/aiStatus';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { sfx } from '@/systems/Sfx';
import { TouchControls } from '@/ui/TouchControls';
import { gameMode } from '@/systems/GameMode';
import type { GamePhase } from '@/types';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private shardText!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private aiBadge!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.55)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(112, 27, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.shardText = this.add
      .text(240, 27, '', { fontFamily: GAME.FONT, fontSize: '16px', color: '#7ef2d0' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 10, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.phaseText = this.add
      .text(GAME.WIDTH / 2, 32, '', { fontFamily: GAME.MONO, fontSize: '12px' })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.timerText = this.add
      .text(14, GAME.HEIGHT - 12, '0:00', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.aiBadge = this.add
      .text(GAME.WIDTH - 14, GAME.HEIGHT - 12, '◇ AI OFFLINE · local mode', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#7d8ea6',
      })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();
    this.refreshShards(gameState.shards, gameState.shardsTotal);
    this.setPhase('encrypted');

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('shards:changed', ({ shards, total }) => this.refreshShards(shards, total)),
      bus.on('phase:toggled', ({ phase }) => this.setPhase(phase)),
      bus.on('ai:status', ({ online }) => this.setAiBadge(online)),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (
      !gameMode.isDuo &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches
    ) {
      this.touch = new TouchControls(this);
    }

    this.input.keyboard?.on('keydown', this.onKeyDown);

    const initialOnline = aiStatus.online;
    if (initialOnline !== null) this.setAiBadge(initialOnline);
    else this.aiBadge.setText('◇ AI CHECKING…');
    void aiStatus.probe();

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.input.keyboard?.off('keydown', this.onKeyDown);
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  override update(): void {
    if (!this.timerText) return;
    const total = Math.floor(gameState.elapsedMs / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    this.timerText.setText(`${minutes}:${String(seconds).padStart(2, '0')}`);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.code !== 'KeyM') return;
    const muted = sfx.toggleMute();
    const level = getLevel(this.levelId);
    void level;
    this.showToast(muted ? 'AUDIO MUTED' : 'AUDIO ON');
  };

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private refreshShards(shards: number, total: number): void {
    this.shardText.setVisible(total > 0);
    if (total === 0) return;
    this.shardText.setText(`◆ ${shards}/${total}`);
    this.tweens.killTweensOf(this.shardText);
    this.shardText.setScale(1);
    this.tweens.add({
      targets: this.shardText,
      scale: 1.28,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private setPhase(phase: GamePhase): void {
    if (phase === 'decoded') {
      this.phaseText.setText('◈ DECODED').setColor('#7ef2d0');
    } else {
      this.phaseText.setText('◇ ENCRYPTED').setColor('#ff4fd8');
    }
  }

  private setAiBadge(online: boolean): void {
    if (online) {
      this.aiBadge.setText('◆ AI ONLINE').setColor('#7ef2d0');
    } else {
      this.aiBadge.setText('◇ AI OFFLINE · local mode').setColor('#7d8ea6');
    }
  }

  private showToast(text: string): void {
    if (!text) return;
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
