import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { gameMode, GameModeManager } from '@/systems/GameMode';

interface ModeCard {
  frame: Phaser.GameObjects.Rectangle;
  title: Phaser.GameObjects.Text;
  tagline: Phaser.GameObjects.Text;
  detail: Phaser.GameObjects.Text;
}

interface DifficultyCard {
  frame: Phaser.GameObjects.Rectangle;
  title: Phaser.GameObjects.Text;
  detail: Phaser.GameObjects.Text;
}

const MODES = [
  {
    title: 'SOLO',
    tagline: 'One decoder · original rules',
    detail: 'The Frozen Cipher, exactly as before',
  },
  {
    title: 'DUO',
    tagline: 'Arrows + WASD · chained together',
    detail: 'Shared fate, saw gates, cannons, bosses',
  },
] as const;

const DIFFICULTIES = [
  { title: 'EASY', detail: 'Hints on · no puzzle timer' },
  { title: 'NORMAL', detail: 'Intended run · 30 s gates' },
  { title: 'HARD', detail: 'No previews · type answers' },
] as const;

const GOLD = 0xffd166;
const ICE = 0x8fd3ff;
const GREEN = 0x7ef2d0;

/**
 * Mode select: pick Solo or Duo, then a Duo difficulty.
 *
 * Keyboard first (both players share one keyboard), mouse optional. The choice
 * is persisted through GameModeManager, so a reload lands on the same option.
 * Entering Solo goes straight to Level Select; Duo reveals the difficulty row.
 */
export class ModeSelectScene extends Phaser.Scene {
  private modeCards: ModeCard[] = [];
  private difficultyCards: DifficultyCard[] = [];
  private modeIndex = 0;
  private difficultyIndex = 1;
  private row: 'mode' | 'difficulty' = 'mode';
  private showingDifficulty = false;
  private prompt!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.MODE_SELECT);
  }

  create(): void {
    const theme = resolveTheme('frost');
    createBackground(this, theme, GAME.WIDTH);

    // Phaser reuses scene instances: reset per-visit state on every create.
    this.modeCards = [];
    this.difficultyCards = [];

    this.modeIndex = gameMode.mode === 'duo' ? 1 : 0;
    this.difficultyIndex = GameModeManager.indexOf(gameMode.difficulty);
    this.showingDifficulty = this.modeIndex === 1;
    this.row = 'mode';

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 56, 'CHOOSE YOUR PROTOCOL', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#eaf6ff',
        stroke: '#0b1426',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(centerX, 92, 'Beat the Archive alone, or chain two decoders together', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9fd6ff',
      })
      .setOrigin(0.5);

    this.createModeCards(centerX);
    this.createDifficultyCards(centerX);
    this.createTouchNote();

    this.prompt = this.add
      .text(centerX, GAME.HEIGHT - 62, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#bffbea',
      })
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        GAME.HEIGHT - 30,
        '← →  choose   ↑ ↓ / TAB  row   ENTER  confirm   ESC  back',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown', this.onKey);
    this.refresh();
  }

  private createModeCards(centerX: number): void {
    const y = 270;
    const width = 320;
    const height = 158;

    MODES.forEach((mode, index) => {
      const x = centerX + (index === 0 ? -190 : 190);
      const frame = this.add
        .rectangle(x, y, width, height, 0x16202e, 0.94)
        .setStrokeStyle(2, ICE, 0.22)
        .setInteractive({ useHandCursor: true });

      const title = this.add
        .text(x, y - 44, mode.title, {
          fontFamily: GAME.FONT,
          fontSize: '34px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const tagline = this.add
        .text(x, y + 6, mode.tagline, {
          fontFamily: GAME.FONT,
          fontSize: '16px',
          color: index === 1 ? '#ffd166' : '#bffbea',
          align: 'center',
          wordWrap: { width: width - 32 },
        })
        .setOrigin(0.5);

      const detail = this.add
        .text(x, y + 52, mode.detail, {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#9fb4cc',
          align: 'center',
          wordWrap: { width: width - 36 },
        })
        .setOrigin(0.5);

      frame.on('pointerover', () => {
        this.modeIndex = index;
        this.row = 'mode';
        this.showingDifficulty = index === 1;
        this.refresh();
      });
      frame.on('pointerdown', () => {
        this.modeIndex = index;
        this.row = 'mode';
        this.showingDifficulty = index === 1;
        this.confirm();
      });

      this.modeCards.push({ frame, title, tagline, detail });
    });
  }

  private createDifficultyCards(centerX: number): void {
    const y = 424;
    const width = 220;
    const height = 72;

    DIFFICULTIES.forEach((difficulty, index) => {
      const x = centerX + (index - 1) * 250;
      const frame = this.add
        .rectangle(x, y, width, height, 0x16202e, 0.94)
        .setStrokeStyle(2, ICE, 0.22)
        .setInteractive({ useHandCursor: true });

      const title = this.add
        .text(x, y - 12, difficulty.title, {
          fontFamily: GAME.FONT,
          fontSize: '19px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const detail = this.add
        .text(x, y + 18, difficulty.detail, {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          color: '#9fb4cc',
        })
        .setOrigin(0.5);

      frame.on('pointerover', () => {
        if (!this.showingDifficulty) return;
        this.difficultyIndex = index;
        this.row = 'difficulty';
        this.refresh();
      });
      frame.on('pointerdown', () => {
        if (!this.showingDifficulty) return;
        this.difficultyIndex = index;
        this.row = 'difficulty';
        this.confirm();
      });

      this.difficultyCards.push({ frame, title, detail });
    });
  }

  private createTouchNote(): void {
    let coarse = false;
    try {
      coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    } catch {
      coarse = false;
    }
    if (!coarse) return;

    this.add
      .text(GAME.WIDTH / 2, 482, 'Duo needs a keyboard — Solo is the default here', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#ffd166',
      })
      .setOrigin(0.5);
  }

  private onKey = (event: KeyboardEvent): void => {
    switch (event.code) {
      case 'ArrowLeft':
        this.nudge(-1);
        break;
      case 'ArrowRight':
        this.nudge(1);
        break;
      case 'ArrowUp':
        this.changeRow(-1);
        break;
      case 'ArrowDown':
        this.changeRow(1);
        break;
      case 'Tab':
        // Keyboard-only flow: keep focus on the canvas.
        event.preventDefault();
        this.changeRow(event.shiftKey ? -1 : 1);
        break;
      case 'Enter':
        this.confirm();
        break;
      case 'Escape':
        this.back();
        break;
      case 'Digit1':
      case 'Digit2':
      case 'Digit3': {
        const digit = Number(event.code.slice(5)) - 1;
        if (this.row === 'difficulty') {
          this.difficultyIndex = digit;
          this.confirm();
        } else if (digit < MODES.length) {
          this.modeIndex = digit;
          this.showingDifficulty = digit === 1;
          this.confirm();
        }
        break;
      }
      default:
        break;
    }
  };

  private nudge(delta: number): void {
    if (this.row === 'mode') {
      this.modeIndex = (this.modeIndex + delta + MODES.length) % MODES.length;
      this.showingDifficulty = this.modeIndex === 1;
    } else {
      this.difficultyIndex =
        (this.difficultyIndex + delta + DIFFICULTIES.length) % DIFFICULTIES.length;
    }
    this.refresh();
  }

  private changeRow(delta: number): void {
    if (this.modeIndex !== 1) {
      this.row = 'mode';
      this.refresh();
      return;
    }
    this.showingDifficulty = true;
    if (delta < 0) this.row = 'mode';
    else if (delta > 0) this.row = 'difficulty';
    this.refresh();
  }

  private confirm(): void {
    if (this.row === 'mode') {
      if (this.modeIndex === 0) {
        gameMode.setMode('solo');
        this.start();
        return;
      }
      gameMode.setMode('duo');
      this.showingDifficulty = true;
      this.row = 'difficulty';
      this.refresh();
      return;
    }

    if (this.modeIndex !== 1) {
      this.row = 'mode';
      this.refresh();
      return;
    }

    gameMode.set('duo', GameModeManager.difficultyAt(this.difficultyIndex));
    this.start();
  }

  private back(): void {
    if (this.row === 'difficulty') {
      this.row = 'mode';
      this.refresh();
      return;
    }
    this.scene.start(SCENES.TITLE);
  }

  private start(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private refresh(): void {
    this.showingDifficulty = this.modeIndex === 1;

    this.modeCards.forEach((card, index) => {
      const selected = index === this.modeIndex;
      const focused = selected && this.row === 'mode';
      card.frame.setStrokeStyle(
        focused ? 3 : 2,
        focused ? GOLD : selected ? GREEN : ICE,
        focused ? 0.95 : selected ? 0.7 : 0.22,
      );
      card.frame.setFillStyle(focused ? 0x1f2d40 : 0x16202e, focused ? 0.98 : 0.94);
      card.title.setColor(selected ? '#ffffff' : '#9fb4cc');
      card.detail.setColor(selected ? '#dbe7ff' : '#7d8ea6');
    });

    this.difficultyCards.forEach((card, index) => {
      const visible = this.showingDifficulty;
      const selected = index === this.difficultyIndex;
      const focused = selected && this.row === 'difficulty';
      card.frame.setVisible(visible);
      card.title.setVisible(visible);
      card.detail.setVisible(visible);
      if (!visible) return;
      card.frame.setStrokeStyle(
        focused ? 3 : 2,
        focused ? GOLD : selected ? GREEN : ICE,
        focused ? 0.95 : selected ? 0.7 : 0.22,
      );
      card.frame.setFillStyle(focused ? 0x1f2d40 : 0x16202e, focused ? 0.98 : 0.94);
      card.title.setColor(selected ? '#ffffff' : '#9fb4cc');
      card.detail.setColor(selected ? '#dbe7ff' : '#7d8ea6');
    });

    if (this.prompt) {
      this.prompt.setText(
        this.row === 'difficulty'
          ? `Duo · ${GameModeManager.difficultyAt(this.difficultyIndex).toUpperCase()} — ENTER to begin`
          : this.modeIndex === 1
            ? 'DUO selected — ENTER for difficulty'
            : 'SOLO selected — ENTER to continue',
      );
    }
  }
}
