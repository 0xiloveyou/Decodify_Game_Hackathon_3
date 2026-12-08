import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { DUO } from '@/config/duo';
import { distance } from '@/systems/ChainPhysics';

const STYLE_ID = 'chain-overlay-style';
const LAYER_ID = 'chain-layer';

const CHAIN_CSS = `
#${LAYER_ID}{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;overflow:hidden;z-index:5}
#${LAYER_ID} .chain-link{position:absolute;width:12px;height:6px;border:2px solid #7ef2d0;border-radius:4px;
  box-shadow:0 0 6px #7ef2d0;background:#0b1426;transform-origin:50% 50%;will-change:transform;
  transition:border-color 90ms linear,box-shadow 90ms linear}
#${LAYER_ID} .chain-link:nth-child(odd){width:6px;height:12px}
#${LAYER_ID}.taut .chain-link{border-color:#ffb454;box-shadow:0 0 7px #ffb454}
#${LAYER_ID}.danger .chain-link{border-color:#ff4fd8;box-shadow:0 0 11px #ff4fd8}
`;

interface Point {
  x: number;
  y: number;
}

/**
 * HTML/CSS chain drawn above the canvas.
 *
 * The link nodes are created once and only their `left/top/transform` change,
 * so there is no per-frame allocation. If anything in the DOM path fails, the
 * class falls back to a Phaser Graphics line and the game keeps playing.
 */
export class ChainOverlay {
  private layer: HTMLDivElement | null = null;
  private links: HTMLDivElement[] = [];
  private injectedStyle = false;
  private restoreParentPosition: string | null = null;
  private parent: HTMLElement | null = null;
  private graphics?: Phaser.GameObjects.Graphics;
  private reduceMotion = false;
  private metrics = { offsetX: 0, offsetY: 0, width: 0, height: 0 };

  constructor(private scene: Phaser.Scene) {
    try {
      this.reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    } catch {
      this.reduceMotion = false;
    }

    try {
      this.buildDom();
    } catch {
      this.destroyDom();
      this.buildFallback();
    }
  }

  private buildDom(): void {
    const canvas = this.scene.game.canvas;
    const parent = canvas.parentElement;
    if (!parent) throw new Error('chain overlay: canvas has no parent');

    this.parent = parent;
    const computed = typeof getComputedStyle === 'function' ? getComputedStyle(parent) : null;
    if (computed && computed.position === 'static') {
      this.restoreParentPosition = parent.style.position;
      parent.style.position = 'relative';
    }

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CHAIN_CSS;
      document.head.appendChild(style);
      this.injectedStyle = true;
    }

    const layer = document.createElement('div');
    layer.id = LAYER_ID;
    layer.setAttribute('aria-hidden', 'true');

    for (let i = 0; i < DUO.overlay.linkCount; i++) {
      const link = document.createElement('div');
      link.className = 'chain-link';
      layer.appendChild(link);
      this.links.push(link);
    }

    parent.appendChild(layer);
    this.layer = layer;

    this.scene.scale.on(Phaser.Scale.Events.RESIZE, this.onResize);
    this.refreshMetrics();
  }

  private onResize = (): void => {
    this.refreshMetrics();
  };

  private refreshMetrics(): void {
    if (!this.layer) return;
    const canvasRect = this.scene.game.canvas.getBoundingClientRect();
    const parentRect = this.layer.getBoundingClientRect();
    this.metrics.offsetX = canvasRect.left - parentRect.left;
    this.metrics.offsetY = canvasRect.top - parentRect.top;
    this.metrics.width = canvasRect.width;
    this.metrics.height = canvasRect.height;
  }

  private buildFallback(): void {
    try {
      this.graphics = this.scene.add.graphics().setDepth(DEPTH.effects);
    } catch {
      this.graphics = undefined;
    }
  }

  /** Called once per frame with both players' world centres. */
  update(a: Point, b: Point): void {
    const worldDistance = distance(a, b);
    if (this.layer) this.updateDom(a, b, worldDistance);
    else this.updateFallback(a, b, worldDistance);
  }

  private updateDom(a: Point, b: Point, worldDistance: number): void {
    const layer = this.layer;
    if (!layer) return;

    const rest = DUO.chain.restLength;
    const snap = DUO.chain.snapLength;
    const ratio = Math.min(1, Math.max(0, (worldDistance - rest) / (snap - rest)));
    layer.classList.toggle('taut', worldDistance > rest);
    layer.classList.toggle('danger', ratio >= DUO.overlay.dangerRatio);

    const view = this.scene.cameras.main.worldView;
    if (view.width <= 0 || view.height <= 0) return;

    const { offsetX, offsetY, width, height } = this.metrics;
    if (width <= 0 || height <= 0) return;

    const x1 = ((a.x - view.x) / view.width) * width + offsetX;
    const y1 = ((a.y - view.y) / view.height) * height + offsetY;
    const x2 = ((b.x - view.x) / view.width) * width + offsetX;
    const y2 = ((b.y - view.y) / view.height) * height + offsetY;

    const screenDistance = Math.hypot(x2 - x1, y2 - y1);
    const scale = worldDistance > 0.001 ? screenDistance / worldDistance : 1;
    const slack = Math.max(0, rest - worldDistance);
    const sag = this.reduceMotion ? 0 : Math.min(slack * 0.6 * scale, DUO.overlay.sagMax);

    // Quadratic Bezier control point; +2*sag puts exactly `sag` at the middle.
    const controlX = (x1 + x2) / 2;
    const controlY = (y1 + y2) / 2 + sag * 2;

    const count = this.links.length;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const it = 1 - t;
      const x = it * it * x1 + 2 * it * t * controlX + t * t * x2;
      const y = it * it * y1 + 2 * it * t * controlY + t * t * y2;
      const dx = 2 * it * (controlX - x1) + 2 * t * (x2 - controlX);
      const dy = 2 * it * (controlY - y1) + 2 * t * (y2 - controlY);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      const link = this.links[i];
      link.style.left = `${x.toFixed(1)}px`;
      link.style.top = `${y.toFixed(1)}px`;
      link.style.transform = `translate(-50%,-50%) rotate(${angle.toFixed(1)}deg)`;
    }
  }

  private updateFallback(a: Point, b: Point, worldDistance: number): void {
    const graphics = this.graphics;
    if (!graphics) return;
    const ratio = Math.min(
      1,
      Math.max(
        0,
        (worldDistance - DUO.chain.restLength) /
          (DUO.chain.snapLength - DUO.chain.restLength),
      ),
    );
    const color = ratio >= 0.75 ? 0xff4fd8 : ratio > 0 ? 0xffb454 : 0x7ef2d0;
    graphics.clear();
    graphics.lineStyle(3, color, 0.9);
    graphics.lineBetween(a.x, a.y, b.x, b.y);
  }

  private destroyDom(): void {
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.onResize);
    for (const link of this.links) link.remove();
    this.links = [];
    this.layer?.remove();
    this.layer = null;
    if (this.injectedStyle) {
      document.getElementById(STYLE_ID)?.remove();
      this.injectedStyle = false;
    }
    if (this.parent && this.restoreParentPosition !== null) {
      this.parent.style.position = this.restoreParentPosition;
    }
    this.parent = null;
    this.restoreParentPosition = null;
  }

  destroy(): void {
    this.destroyDom();
    this.graphics?.destroy();
    this.graphics = undefined;
  }
}
