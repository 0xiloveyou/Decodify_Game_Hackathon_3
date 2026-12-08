import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { Difficulty } from '@/types';
import type { MathPuzzle } from '@/systems/MathPuzzle';
import { puzzleLockoutMs } from '@/systems/MathPuzzle';
import { input } from '@/systems/InputManager';

interface MathPuzzleData {
  gateId: string;
  puzzle: MathPuzzle;
  difficulty: Difficulty;
}

/** Keyboard-first saw-lock overlay. It owns no gameplay physics. */
export class MathPuzzleScene extends Phaser.Scene {
  private puzzleData!: MathPuzzleData;
  private elapsedMs = 0;
  private submitted = false;
  private answerText = '';
  private answerLabel?: Phaser.GameObjects.Text;
  private timerBar?: Phaser.GameObjects.Rectangle;
  private keyHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super(SCENES.MATH_PUZZLE);
  }

  create(data: MathPuzzleData): void {
    this.puzzleData = data;
    this.elapsedMs = 0;
    this.submitted = false;
    this.answerText = '';
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x050914, 0.88).setOrigin(0).setDepth(DEPTH.overlay);
    this.add.rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 650, 360, 0x10243a, 0.98)
      .setStrokeStyle(3, 0x7ef2d0).setDepth(DEPTH.overlay + 1);
    this.add.text(GAME.WIDTH / 2, 125, 'SAW-LOCK DECODER', {
      fontFamily: GAME.MONO, fontSize: '20px', fontStyle: 'bold', color: '#7ef2d0',
    }).setOrigin(0.5).setDepth(DEPTH.overlay + 2);
    this.add.text(GAME.WIDTH / 2, 182, data.puzzle.question, {
      fontFamily: GAME.FONT, fontSize: '38px', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5).setDepth(DEPTH.overlay + 2);

    if (data.puzzle.choices.length > 0) this.createChoices();
    else this.createTypedAnswer();

    if (data.puzzle.timeLimitSec !== null) {
      this.timerBar = this.add.rectangle(205, 340, 550, 8, 0x7ef2d0).setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay + 2);
    }
    const instructions = data.puzzle.choices.length > 0
      ? '1-4 CHOOSE   ·   ESC CLOSE'
      : 'TYPE ANSWER   ·   ENTER SUBMIT   ·   ESC CLOSE';
    this.add.text(GAME.WIDTH / 2, 390, instructions, {
      fontFamily: GAME.MONO, fontSize: '13px', color: '#c9d6e8',
    }).setOrigin(0.5).setDepth(DEPTH.overlay + 2);

    this.keyHandler = (event) => this.handleKey(event);
    this.input.keyboard?.on('keydown', this.keyHandler);
    this.events.once('shutdown', () => {
      if (this.keyHandler) this.input.keyboard?.off('keydown', this.keyHandler);
    });
  }

  override update(_time: number, delta: number): void {
    const limit = this.puzzleData.puzzle.timeLimitSec;
    if (limit === null || this.submitted) return;
    this.elapsedMs += delta;
    const fraction = Math.max(0, 1 - this.elapsedMs / (limit * 1000));
    this.timerBar?.setScale(fraction, 1).setFillStyle(fraction < 0.25 ? 0xff4fd8 : 0x7ef2d0);
    if (fraction <= 0) this.fail();
  }

  private createChoices(): void {
    const choices = this.puzzleData.puzzle.choices;
    const width = 132;
    const gap = 18;
    const total = choices.length * width + (choices.length - 1) * gap;
    const start = (GAME.WIDTH - total) / 2 + width / 2;
    choices.forEach((choice, index) => {
      const x = start + index * (width + gap);
      const button = this.add.rectangle(x, 278, width, 62, 0x1b3550)
        .setStrokeStyle(2, 0x8fd3ff).setInteractive({ useHandCursor: true })
        .setDepth(DEPTH.overlay + 2);
      const label = this.add.text(x, 278, String(choice), {
        fontFamily: GAME.MONO, fontSize: '22px', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0.5).setDepth(DEPTH.overlay + 3);
      this.add.text(x, 315, String(index + 1), {
        fontFamily: GAME.MONO, fontSize: '11px', color: '#7ef2d0',
      }).setOrigin(0.5).setDepth(DEPTH.overlay + 3);
      button.on('pointerdown', () => this.submit(choice));
      label.setInteractive().on('pointerdown', () => this.submit(choice));
    });
  }

  private createTypedAnswer(): void {
    this.answerLabel = this.add.text(GAME.WIDTH / 2, 282, 'ANSWER: _', {
      fontFamily: GAME.MONO, fontSize: '24px', color: '#ffffff', backgroundColor: '#07111e',
      padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setDepth(DEPTH.overlay + 2);
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.code === 'Escape') {
      this.close();
      return;
    }
    if (this.submitted) return;

    if (this.puzzleData.puzzle.choices.length > 0) {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < this.puzzleData.puzzle.choices.length) {
        this.submit(this.puzzleData.puzzle.choices[index] as number);
      }
      return;
    }

    if (/^\d$/.test(event.key) && this.answerText.length < 3) this.answerText += event.key;
    else if (event.code === 'Backspace') this.answerText = this.answerText.slice(0, -1);
    else if (event.code === 'Enter' && this.answerText.length > 0) {
      this.submit(Number(this.answerText));
      return;
    }
    this.answerLabel?.setText('ANSWER: ' + (this.answerText || '_'));
  }

  private submit(answer: number): void {
    if (this.submitted) return;
    if (Number.isInteger(answer) && answer === this.puzzleData.puzzle.answer) {
      this.submitted = true;
      bus.emit('puzzle:solved', { gateId: this.puzzleData.gateId });
      this.close();
    } else {
      this.fail();
    }
  }

  private fail(): void {
    if (this.submitted) return;
    this.submitted = true;
    bus.emit('puzzle:failed', {
      gateId: this.puzzleData.gateId,
      lockoutMs: puzzleLockoutMs(this.puzzleData.difficulty),
    });
    this.close();
  }

  private close(): void {
    bus.emit('puzzle:closed', { gateId: this.puzzleData.gateId });
    input.clearTransient();
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }
}

