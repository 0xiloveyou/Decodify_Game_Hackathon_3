import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { TEX } from '@/core/textures';

const PANELS = [
  'The Great Archive froze on the first night of December.',
  'Its knowledge scrambled into ciphertext — and the Corrupter is locking the doors forever.',
  'You are BYTE. Shift between Encrypted and Decoded reality, recover the Cipher Shards, and decode the Archive Core.',
] as const;

interface StoryData {
  levelId?: string;
}

/** Three-panel story intro shown before World 2. Skippable with Enter/Esc. */
export class StoryScene extends Phaser.Scene {
  private levelId = '2-1';
  private index = 0;
  private bodyText!: Phaser.GameObjects.Text;
  private dots!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.STORY);
  }

  create(data: StoryData): void {
    this.levelId = data.levelId ?? '2-1';
    this.index = 0;

    createBackground(this, resolveTheme('frost'), GAME.WIDTH);
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.55)
      .setOrigin(0)
      .setDepth(DEPTH.background + 1);

    this.add
      .text(GAME.WIDTH / 2, 96, 'THE FROZEN ARCHIVE', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#eaf6ff',
        stroke: '#0b1426',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const hero = this.add
      .sprite(GAME.WIDTH / 2, 190, TEX.hero, 0)
      .setScale(3)
      .setDepth(DEPTH.overlay);
    hero.play('player-idle');

    this.bodyText = this.add
      .text(GAME.WIDTH / 2, 300, '', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color: '#dbe7ff',
        align: 'center',
        wordWrap: { width: 720 },
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.dots = this.add
      .text(GAME.WIDTH / 2, 372, '', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 40,
        'ENTER / tap  continue        ESC  skip',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#9fb4cc' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.renderPanel();

    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ESC', () => this.finish());
    this.input.on('pointerdown', () => this.advance());
  }

  private renderPanel(): void {
    this.bodyText.setText(PANELS[this.index] ?? '');
    this.dots.setText(`${this.index + 1} / ${PANELS.length}`);
  }

  private advance(): void {
    this.index += 1;
    if (this.index >= PANELS.length) {
      this.finish();
      return;
    }
    this.renderPanel();
  }

  private finish(): void {
    this.scene.start(SCENES.GAME, { levelId: this.levelId });
  }
}
