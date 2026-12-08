import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { createEntity } from '@/core/Registry';
import { TEX } from '@/core/textures';
import { levelHeight, levelWidth, kindForChar } from '@/data/legend';
import { Spring } from '@/entities/Spring';
import { Spikes } from '@/entities/Spikes';
import { tileCenter } from '@/utils/math';
import type { GameScene } from '@/scenes/GameScene';
import type { Goal } from '@/entities/Goal';
import type { PhaseRect } from '@/systems/PhaseSystem';
import type { GamePhase, LevelDef, TileKind } from '@/types';

/**
 * Turns a level definition into a playable world.
 *
 * Responsibilities:
 *  - draw tiles
 *  - build *merged* static bodies for solid and one-way runs
 *  - place objects through the entity registry
 *  - answer `isSolidAt()` for enemies and other systems
 *
 * It knows nothing about the player, HUD, or scoring.
 */
export class LevelManager {
  readonly tileSize: number;
  readonly widthTiles: number;
  readonly heightTiles: number;
  readonly widthPx: number;
  readonly heightPx: number;

  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  readonly oneways: Phaser.Physics.Arcade.StaticGroup;
  /** Encrypted-phase-only blocks (solid while `phase === 'encrypted'`). */
  readonly phaseA: Phaser.Physics.Arcade.StaticGroup;
  /** Decoded-phase-only blocks (solid while `phase === 'decoded'`). */
  readonly phaseB: Phaser.Physics.Arcade.StaticGroup;

  goal?: Goal;

  private solidGrid = new Set<string>();
  private phaseAGrid = new Set<string>();
  private phaseBGrid = new Set<string>();
  private phaseAImages: Phaser.GameObjects.Image[] = [];
  private phaseBImages: Phaser.GameObjects.Image[] = [];
  private currentPhase: GamePhase = 'encrypted';
  private spawned: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: GameScene,
    private def: LevelDef,
  ) {
    this.tileSize = def.tileSize ?? GAME.TILE_SIZE;
    this.widthTiles = levelWidth(def);
    this.heightTiles = levelHeight(def);
    this.widthPx = this.widthTiles * this.tileSize;
    this.heightPx = this.heightTiles * this.tileSize;

    this.solids = scene.physics.add.staticGroup();
    this.oneways = scene.physics.add.staticGroup();
    this.phaseA = scene.physics.add.staticGroup();
    this.phaseB = scene.physics.add.staticGroup();
  }

  build(): void {
    this.buildTiles();
    this.buildBodies();
    this.spawnObjects();
    this.setPhase('encrypted');

    this.scene.physics.world.setBounds(0, 0, this.widthPx, this.heightPx);
  }

  get phase(): GamePhase {
    return this.currentPhase;
  }

  /**
   * Enable the tile bodies that belong to `phase` and disable the other set.
   * Images fade between a readable "solid" opacity and a faint ghost outline.
   */
  setPhase(phase: GamePhase): void {
    this.currentPhase = phase;

    const aActive = phase === 'encrypted';
    this.setBodiesEnabled(this.phaseA, aActive);
    this.setBodiesEnabled(this.phaseB, !aActive);
    this.phaseAImages.forEach((image) => image.setAlpha(aActive ? 1 : 0.16));
    this.phaseBImages.forEach((image) => image.setAlpha(aActive ? 0.16 : 1));
  }

  /** Tiles that would become solid if we switched to `phase`. */
  blocksForPhase(phase: GamePhase): PhaseRect[] {
    const grid = phase === 'encrypted' ? this.phaseAGrid : this.phaseBGrid;
    const rects: PhaseRect[] = [];
    for (const key of grid) {
      const [col, row] = key.split(',').map(Number);
      rects.push({
        x: col * this.tileSize,
        y: row * this.tileSize,
        width: this.tileSize,
        height: this.tileSize,
      });
    }
    return rects;
  }

  private setBodiesEnabled(group: Phaser.Physics.Arcade.StaticGroup, enabled: boolean): void {
    for (const child of group.getChildren()) {
      const body = (child as Phaser.GameObjects.Rectangle)
        .body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = enabled;
    }
  }

  /** Tile coordinates -> centre of that tile, in pixels. */
  tileToWorld(tx: number, ty: number): { x: number; y: number } {
    return { x: tileCenter(tx, this.tileSize), y: tileCenter(ty, this.tileSize) };
  }

  /** Is the tile under this world position solid *in the active phase*? */
  isSolidAt(px: number, py: number): boolean {
    const col = Math.floor(px / this.tileSize);
    const row = Math.floor(py / this.tileSize);
    const key = `${col},${row}`;
    if (this.solidGrid.has(key)) return true;
    if (this.currentPhase === 'encrypted') return this.phaseAGrid.has(key);
    return this.phaseBGrid.has(key);
  }

  private kindAt(x: number, y: number): TileKind | null {
    const row = this.def.map[y];
    if (!row) return null;
    const char = row[x] ?? '.';
    return kindForChar(this.def, char);
  }

  private buildTiles(): void {
    for (let y = 0; y < this.heightTiles; y++) {
      for (let x = 0; x < this.widthTiles; x++) {
        const kind = this.kindAt(x, y);
        if (!kind) continue;

        const px = tileCenter(x, this.tileSize);
        const py = tileCenter(y, this.tileSize);

        const frost = this.def.theme === 'frost';

        switch (kind) {
          case 'solid': {
            this.solidGrid.add(`${x},${y}`);
            const exposedTop = this.kindAt(x, y - 1) !== 'solid';
            const top = frost ? TEX.tileFrostTop : TEX.tileGrass;
            const body = frost ? TEX.tileFrost : TEX.tileDirt;
            this.scene.add.image(px, py, exposedTop ? top : body).setDepth(DEPTH.tiles);
            break;
          }
          case 'oneway':
            this.scene.add.image(px, py, TEX.tileOneway).setDepth(DEPTH.oneway);
            break;
          case 'phaseA': {
            this.phaseAGrid.add(`${x},${y}`);
            this.phaseAImages.push(
              this.scene.add.image(px, py, TEX.phaseA).setDepth(DEPTH.tiles + 1),
            );
            break;
          }
          case 'phaseB': {
            this.phaseBGrid.add(`${x},${y}`);
            this.phaseBImages.push(
              this.scene.add.image(px, py, TEX.phaseB).setDepth(DEPTH.tiles + 1),
            );
            break;
          }
          case 'spike':
            this.spawned.push(new Spikes(this.scene, px, py));
            break;
          case 'spring':
            this.spawned.push(new Spring(this.scene, px, py));
            break;
        }
      }
    }
  }

  /**
   * One body per contiguous run of tiles, not one per tile. Fewer bodies means
   * fewer collision checks and no "catching" on seams between tiles.
   */
  private buildBodies(): void {
    for (let y = 0; y < this.heightTiles; y++) {
      this.buildRunsInRow(y, 'solid', this.solids, false);
      this.buildRunsInRow(y, 'oneway', this.oneways, true);
      this.buildRunsInRow(y, 'phaseA', this.phaseA, false);
      this.buildRunsInRow(y, 'phaseB', this.phaseB, false);
    }
  }

  private buildRunsInRow(
    y: number,
    kind: TileKind,
    group: Phaser.Physics.Arcade.StaticGroup,
    oneWay: boolean,
  ): void {
    let runStart = -1;

    const close = (endExclusive: number) => {
      if (runStart < 0) return;
      const count = endExclusive - runStart;
      const width = count * this.tileSize;
      const cx = runStart * this.tileSize + width / 2;
      const cy = y * this.tileSize + this.tileSize / 2;

      const rect = this.scene.add.rectangle(cx, cy, width, this.tileSize, 0x000000, 0);
      this.scene.physics.add.existing(rect, true);
      group.add(rect);
      const body = rect.body as Phaser.Physics.Arcade.StaticBody;
      if (oneWay) {
        // Only the top face collides: jump up through it, stand on top.
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      }
      runStart = -1;
    };

    for (let x = 0; x <= this.widthTiles; x++) {
      const matches = x < this.widthTiles && this.kindAt(x, y) === kind;
      if (matches && runStart < 0) runStart = x;
      if (!matches) close(x);
    }
  }

  private spawnObjects(): void {
    for (const spec of this.def.objects ?? []) {
      const world = {
        ...spec,
        x: tileCenter(spec.x, this.tileSize),
        y: tileCenter(spec.y, this.tileSize),
      };

      const object = createEntity(this.scene, world);
      if (!object) continue;
      this.spawned.push(object);

      if (spec.type === 'goal') this.goal = object as Goal;
    }
  }
}
