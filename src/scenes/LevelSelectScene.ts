import Phaser from 'phaser';
import { dailySeed, generateDailyLevel } from '@/ai/levelGen';
import { proceduralLevel } from '@/ai/proceduralLevel';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { WORLDS, registerLevel, type World } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import { gameMode } from '@/systems/GameMode';
import type { LevelDef } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

interface DuoPrompt {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
}

const COLUMNS = 4;
const CARD_W = 200;
const CARD_H = 150;
const GAP_X = 20;
const GAP_Y = 24;

/**
 * Level select with world tabs.
 *
 * ← / → pick a level, ↑ / ↓ switch world, Enter plays. This scales to any
 * number of levels (the starter's single overflow row did not) and `U` still
 * unlocks every level, including World 2.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private worldIndex = 0;
  private selected = 0;
  private selectedByWorld: number[] = [];
  private worldTitle!: Phaser.GameObjects.Text;
  private layer?: Phaser.GameObjects.Container;
  private dailyLevel: LevelDef = proceduralLevel(dailySeed());
  private dailySource: 'ai' | 'procedural' = 'procedural';
  private dailyLabel!: Phaser.GameObjects.Text;
  private modeLabel!: Phaser.GameObjects.Text;
  private duoPrompt?: DuoPrompt;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    const theme = resolveTheme('frost');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 46, 'DECODE THE ARCHIVE', {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#eaf6ff',
        stroke: '#0b1426',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        88,
        'Beat a level to unlock the next one · press U to unlock everything',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#9fd6ff' },
      )
      .setOrigin(0.5);

    this.modeLabel = this.add
      .text(16, 20, `MODE: ${gameMode.label}`, {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        fontStyle: 'bold',
        color: gameMode.isDuo ? '#ffd166' : '#bffbea',
      })
      .setOrigin(0, 0.5);

    this.worldTitle = this.add
      .text(GAME.WIDTH / 2, 126, '', {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#bffbea',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 30,
        '← →  level   ↑ ↓  world   ENTER  play   TAB  mode   G  daily   1-4  quick play   U  unlock all   ESC  title',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    this.duoPrompt = undefined;
    this.createDailyCard();
    this.selectedByWorld = WORLDS.map(() => 0);
    this.renderWorld();

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-UP', () => this.switchWorld(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.switchWorld(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-G', () => this.startDaily());
    this.input.keyboard?.on('keydown-U', () => {
      if (this.duoPrompt) return;
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.renderWorld();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.back());
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.code === 'Tab') {
        // Keep focus on the canvas; Tab is the mode-switch shortcut here.
        event.preventDefault();
        if (!this.duoPrompt) this.scene.start(SCENES.MODE_SELECT);
        return;
      }
      if (this.duoPrompt) return;
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private back(): void {
    if (this.duoPrompt) {
      this.closeDuoPrompt();
      return;
    }
    this.scene.start(SCENES.TITLE);
  }

  private createDailyCard(): void {
    const width = 460;
    const y = GAME.HEIGHT - 92;
    const frame = this.add.rectangle(0, 0, width, 66, 0x14283c, 0.95).setOrigin(0.5);
    frame.setStrokeStyle(2, 0x7ef2d0, 0.55);

    const title = this.add
      .text(-width / 2 + 18, -10, '★ DAILY CIPHER', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#bffbea',
      })
      .setOrigin(0, 0.5);

    this.dailyLabel = this.add
      .text(-width / 2 + 18, 14, '', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#9fb4cc',
      })
      .setOrigin(0, 0.5);

    const play = this.add
      .text(width / 2 - 18, 0, 'PLAY', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(1, 0.5);

    const card = this.add.container(GAME.WIDTH / 2, y, [frame, title, this.dailyLabel, play]);
    card.setSize(width, 66);
    card.setInteractive({ useHandCursor: true });
    card.on('pointerdown', () => this.startDaily());
    card.on('pointerover', () => frame.setFillStyle(0x1b354e, 0.98));
    card.on('pointerout', () => frame.setFillStyle(0x14283c, 0.95));

    this.updateDailyLabel();

    // Procedural level is ready instantly; the model (if reachable) upgrades it.
    void generateDailyLevel(dailySeed())
      .then((result) => {
        if (!this.scene.isActive()) return;
        this.dailyLevel = result.level;
        this.dailySource = result.source;
        this.updateDailyLabel();
      })
      .catch(() => undefined);
  }

  private updateDailyLabel(): void {
    if (!this.dailyLabel) return;
    const source =
      this.dailySource === 'ai' ? 'AI-generated layout' : 'Procedural layout · offline safe';
    this.dailyLabel.setText(`${source}  ·  seeded ${dailySeed()}`);
  }

  private startDaily(): void {
    if (this.duoPrompt) return;
    registerLevel(this.dailyLevel);
    gameState.startRun(this.dailyLevel.id);
    this.scene.start(SCENES.GAME, { levelId: this.dailyLevel.id });
  }

  private currentWorld(): World {
    return WORLDS[this.worldIndex];
  }

  private renderWorld(): void {
    this.layer?.destroy(true);
    this.cards = [];

    const world = this.currentWorld();
    const duoTag = world.id === 3 ? '      ·      DUO ONLY' : '';
    this.worldTitle.setText(
      `WORLD ${world.id} · ${world.name}      (${this.worldIndex + 1}/${WORLDS.length})${duoTag}`,
    );

    const layer = this.add.container(0, 0);
    this.layer = layer;

    const count = world.levels.length;
    const rows = Math.ceil(count / COLUMNS);
    const totalWidth = Math.min(count, COLUMNS) * CARD_W + (Math.min(count, COLUMNS) - 1) * GAP_X;
    const startX = GAME.WIDTH / 2 - totalWidth / 2 + CARD_W / 2;
    const startY = 220;

    world.levels.forEach((level, index) => {
      const col = index % COLUMNS;
      const row = Math.floor(index / COLUMNS);
      const x = startX + col * (CARD_W + GAP_X);
      const y = startY + row * (CARD_H + GAP_Y);
      const card = this.createCard(level, x, y);
      this.cards.push(card);
      layer.add(card.container);
    });

    // Keep the per-world selection valid after a rebuild.
    const savedIndex = this.selectedByWorld[this.worldIndex] ?? 0;
    this.selected = Math.min(savedIndex, Math.max(0, this.cards.length - 1));
    if (rows > 1) this.worldTitle.setY(150);
    this.select(this.selected);
  }

  private createCard(level: LevelDef, x: number, y: number): Card {
    const unlocked = save.isUnlocked(level.id);

    const frame = this.add.rectangle(0, 0, CARD_W, CARD_H, 0x16202e, 0.94).setOrigin(0.5);
    frame.setStrokeStyle(2, 0x8fd3ff, 0.22);

    const number = this.add
      .text(0, -CARD_H / 2 + 10, level.id, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0);

    const name = this.add
      .text(0, -18, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '19px',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: CARD_W - 24 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 32, this.statsLine(best), {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, CARD_H / 2 - 24, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef2d0' : '#c98a8a',
      })
      .setOrigin(0.5);

    const children: Phaser.GameObjects.GameObject[] = [frame, number, name, stats, badge];
    if (level.world === 3) {
      const duoTag = this.add
        .text(CARD_W / 2 - 10, -CARD_H / 2 + 10, 'DUO ONLY', {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffd166',
        })
        .setOrigin(1, 0);
      children.push(duoTag);
    }

    const container = this.add.container(x, y, children);
    container.setSize(CARD_W, CARD_H);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => {
      if (!this.duoPrompt) this.select(cardIndex);
    });
    container.on('pointerdown', () => {
      if (this.duoPrompt) return;
      this.select(cardIndex);
      this.startSelected();
    });

    return { level, container, frame, locked: !unlocked };
  }

  private statsLine(best: ReturnType<typeof save.bestFor>): string {
    if (!best) return 'not played yet';
    const parts: string[] = [];
    if (typeof best.timeMs === 'number') parts.push(`${(best.timeMs / 1000).toFixed(1)}s`);
    if (typeof best.shards === 'number') parts.push(`◆${best.shards}`);
    parts.push(`${best.coins}c`);
    return parts.join('  ·  ');
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.selectedByWorld[this.worldIndex] = this.selected;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0x8fd3ff, active ? 0.95 : 0.22);
      card.frame.setFillStyle(active ? 0x1f2d40 : 0x16202e, 0.94);
    });
  }

  private move(delta: number): void {
    if (this.duoPrompt) return;
    this.select(this.selected + delta);
  }

  private switchWorld(delta: number): void {
    if (this.duoPrompt) return;
    this.worldIndex = (this.worldIndex + delta + WORLDS.length) % WORLDS.length;
    this.renderWorld();
  }

  private startSelected(): void {
    if (this.duoPrompt) {
      this.confirmDuo();
      return;
    }

    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    if (card.level.world === 3 && !gameMode.isDuo) {
      this.askDuo(card.level);
      return;
    }

    this.startLevel(card.level);
  }

  private startLevel(level: LevelDef): void {
    gameState.startRun(level.id);

    if (level.id === '2-1' && !this.storySeen()) {
      this.markStorySeen();
      this.scene.start(SCENES.STORY, { levelId: level.id });
      return;
    }

    this.scene.start(SCENES.GAME, { levelId: level.id });
  }

  /** World 3 is built around the chain: never start it with one decoder. */
  private askDuo(level: LevelDef): void {
    if (this.duoPrompt) return;

    const shade = this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x02060d, 0.78)
      .setOrigin(0)
      .setInteractive();
    const panel = this.add
      .rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, 620, 260, 0x101f31, 0.99)
      .setStrokeStyle(3, 0xffd166, 0.9);
    const title = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT / 2 - 78, 'WORLD 3 · DUO ONLY', {
        fontFamily: GAME.FONT,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(0.5);
    const body = this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT / 2 - 8,
        'The Chained Archive links two decoders with one chain.\nSolo cannot enter this world.\nP1: arrows + /    P2: WASD + Q',
        {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#dbe7ff',
          align: 'center',
          lineSpacing: 6,
          wordWrap: { width: 560 },
        },
      )
      .setOrigin(0.5);
    const prompt = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT / 2 + 82, 'ENTER  switch to Duo & play     ·     ESC  cancel', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    const container = this.add
      .container(0, 0, [shade, panel, title, body, prompt])
      .setDepth(1000);
    this.duoPrompt = { level, container };
    this.cameras.main.shake(90, 0.0025);
  }

  private confirmDuo(): void {
    const pending = this.duoPrompt;
    if (!pending) return;

    this.closeDuoPrompt();
    gameMode.setMode('duo');
    this.modeLabel.setText(`MODE: ${gameMode.label}`);
    this.startLevel(pending.level);
  }

  private closeDuoPrompt(): void {
    this.duoPrompt?.container.destroy(true);
    this.duoPrompt = undefined;
  }

  private storySeen(): boolean {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem('decodify.story.seen') === '1';
    } catch {
      return true;
    }
  }

  private markStorySeen(): void {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('decodify.story.seen', '1');
    } catch {
      // ignore
    }
  }
}
