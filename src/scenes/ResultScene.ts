import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { FINAL_LEVEL_ID, getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { computeRank, RANK_COLOR } from '@/systems/Rank';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** End-of-level / game-over screen with time, deaths, shards and a rank. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);
    const isDaily = data.levelId === 'daily';
    // Explicit finale: World 3 is being built level by level, so "no next
    // level" is not the same as "the end of the game".
    const isFinal = complete && data.levelId === FINAL_LEVEL_ID && !isDaily;
    const title = isDaily && complete ? 'DAILY CIPHER CLEARED' : isFinal ? 'ARCHIVE DECODED' : complete ? 'LEVEL COMPLETE' : 'GAME OVER';
    const rank = computeRank({
      complete,
      deaths: data.deaths,
      shards: data.shards,
      shardsTotal: data.shardsTotal,
      timeMs: data.timeMs,
    });

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x0b1c2e : 0x26141a, 0.94)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    this.add
      .text(GAME.WIDTH / 2, 100, title, {
        fontFamily: GAME.FONT,
        fontSize: '50px',
        fontStyle: 'bold',
        color: complete ? '#bffbea' : '#ffb4b4',
        stroke: '#06101c',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, 150, level?.name ?? data.levelId, {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const lines = [
      `Time              ${formatTime(data.timeMs)}`,
      `Deaths            ${data.deaths}`,
      `Cipher shards     ${data.shards} / ${data.shardsTotal}`,
      `Coins             ${data.coins}`,
      `Score             ${data.score}`,
    ];

    this.add
      .text(GAME.WIDTH / 2 - 150, 200, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#dbe7ff',
        lineSpacing: 8,
      })
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay);

    if (complete) {
      const rankText = this.add
        .text(GAME.WIDTH / 2 + 200, 218, rank, {
          fontFamily: GAME.FONT,
          fontSize: '92px',
          fontStyle: 'bold',
          color: RANK_COLOR[rank],
          stroke: '#06101c',
          strokeThickness: 8,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay)
        .setScale(0.2);

      this.tweens.add({
        targets: rankText,
        scale: 1,
        duration: 420,
        ease: 'Back.easeOut',
      });

      this.add
        .text(GAME.WIDTH / 2 + 200, 282, 'RANK', {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#9fb4cc',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && best) {
      this.add
        .text(
          GAME.WIDTH / 2,
          366,
          `best  ${formatTime(best.timeMs ?? 0)}  ·  ${best.coins} coins  ·  ${best.score} pts`,
          { fontFamily: GAME.MONO, fontSize: '12px', color: '#9fb4cc' },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 424, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, 424, complete ? 'Back to level select' : 'Try again', {
        primary: true,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 480, complete ? 'Retry this level' : 'Level select', {
        onClick: () => (complete ? this.retry() : this.toSelect()),
      });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 14,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER  continue      R  retry      ESC  level select',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    if (levelId === '2-1' && !this.storySeen()) {
      this.markStorySeen();
      this.scene.start(SCENES.STORY, { levelId });
      return;
    }
    this.scene.start(SCENES.GAME, { levelId });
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

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
