import { gameMode } from '@/systems/GameMode';

/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `controls.left`, `controls.right`, `controls.jumpHeld`, `controls.consumeJump()`.
 *
 * Solo keeps the original merged bindings on `input.p1()`. Duo splits them:
 * P1 is arrows + `/`/`Enter`, P2 is WASD + `Q`. No listener ever calls
 * `preventDefault()` — that broke Phaser's menu keys before (bug B11).
 */

export type PlayerId = 'p1' | 'p2';

export interface ControlSource {
  readonly left: boolean;
  readonly right: boolean;
  readonly down: boolean;
  readonly up: boolean;
  readonly jumpHeld: boolean;
  consumeJump(): boolean;
  consumeShift(): boolean;
  /** One-shot interact: P1 Enter, P2 E. */
  consumeInteract(): boolean;
}

const LEGACY_LEFT = ['ArrowLeft', 'KeyA'];
const LEGACY_RIGHT = ['ArrowRight', 'KeyD'];
const LEGACY_DOWN = ['ArrowDown', 'KeyS'];
const LEGACY_JUMP = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];

const P1_LEFT = ['ArrowLeft'];
const P1_RIGHT = ['ArrowRight'];
const P1_DOWN = ['ArrowDown'];
const P1_UP = ['ArrowUp'];
const P1_JUMP = ['ArrowUp'];
const P1_SHIFT = ['Slash', 'Enter'];
const P1_INTERACT = ['Enter'];

const P2_LEFT = ['KeyA'];
const P2_RIGHT = ['KeyD'];
const P2_DOWN = ['KeyS'];
const P2_UP = ['KeyW'];
const P2_JUMP = ['KeyW'];
const P2_SHIFT = ['KeyQ'];
const P2_INTERACT = ['KeyE'];

const setOf = (keys: readonly string[]): ReadonlySet<string> => new Set(keys);
const LEGACY_JUMP_SET = setOf(LEGACY_JUMP);
const P1_JUMP_SET = setOf(P1_JUMP);
const P2_JUMP_SET = setOf(P2_JUMP);
const P1_SHIFT_SET = setOf(P1_SHIFT);
const P2_SHIFT_SET = setOf(P2_SHIFT);
const P1_INTERACT_SET = setOf(P1_INTERACT);
const P2_INTERACT_SET = setOf(P2_INTERACT);

const CAPTURED = new Set([
  ...LEGACY_LEFT,
  ...LEGACY_RIGHT,
  ...LEGACY_DOWN,
  ...LEGACY_JUMP,
  ...P1_SHIFT,
  ...P2_LEFT,
  ...P2_RIGHT,
  ...P2_DOWN,
  ...P2_JUMP,
  ...P2_SHIFT,
  ...P1_INTERACT,
  ...P2_INTERACT,
]);

class InputManager {
  private held = new Set<string>();
  private jumpP1 = false;
  private jumpP2 = false;
  private shiftP1 = false;
  private shiftP2 = false;
  private interactP1 = false;
  private interactP2 = false;
  private shiftQueued = false;
  private touch = { left: false, right: false, jump: false, shift: false };
  private readonly p1Source: ControlSource;
  private readonly p2Source: ControlSource;

  constructor() {
    this.p1Source = this.makeSource('p1');
    this.p2Source = this.makeSource('p2');

    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  // Do not preventDefault: Phaser's keyboard manager ignores events whose
  // default was already prevented, which broke the Level Select arrow keys.
  // The page has `overflow: hidden`, so arrows/space cannot scroll it.
  private onKeyDown = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code) || event.repeat) return;
    this.held.add(event.code);

    if (!gameMode.isDuo) {
      if (LEGACY_JUMP_SET.has(event.code)) this.jumpP1 = true;
      if (P1_INTERACT_SET.has(event.code)) this.interactP1 = true;
      return;
    }

    if (P1_JUMP_SET.has(event.code)) this.jumpP1 = true;
    if (P2_JUMP_SET.has(event.code)) this.jumpP2 = true;
    if (P1_SHIFT_SET.has(event.code)) this.shiftP1 = true;
    if (P2_SHIFT_SET.has(event.code)) this.shiftP2 = true;
    if (P1_INTERACT_SET.has(event.code)) this.interactP1 = true;
    if (P2_INTERACT_SET.has(event.code)) this.interactP2 = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.held.clear();
    this.touch.left = this.touch.right = this.touch.jump = false;
    this.touch.shift = false;
    this.jumpP1 = this.jumpP2 = false;
    this.shiftP1 = this.shiftP2 = false;
    this.interactP1 = this.interactP2 = false;
    this.shiftQueued = false;
  };

  private heldAny(keys: readonly string[]): boolean {
    return keys.some((key) => this.held.has(key));
  }

  private makeSource(id: PlayerId): ControlSource {
    const manager = this;
    return {
      get left() {
        return manager.leftFor(id);
      },
      get right() {
        return manager.rightFor(id);
      },
      get down() {
        return manager.downFor(id);
      },
      get up() {
        return manager.upFor(id);
      },
      get jumpHeld() {
        return manager.jumpHeldFor(id);
      },
      consumeJump() {
        return manager.consumeJumpFor(id);
      },
      consumeShift() {
        return manager.consumeShiftFor(id);
      },
      consumeInteract() {
        return manager.consumeInteractFor(id);
      },
    };
  }

  private leftFor(id: PlayerId): boolean {
    if (id === 'p2') return gameMode.isDuo && this.heldAny(P2_LEFT);
    if (gameMode.isDuo) return this.heldAny(P1_LEFT);
    return this.touch.left || this.heldAny(LEGACY_LEFT);
  }

  private rightFor(id: PlayerId): boolean {
    if (id === 'p2') return gameMode.isDuo && this.heldAny(P2_RIGHT);
    if (gameMode.isDuo) return this.heldAny(P1_RIGHT);
    return this.touch.right || this.heldAny(LEGACY_RIGHT);
  }

  private downFor(id: PlayerId): boolean {
    if (id === 'p2') return gameMode.isDuo && this.heldAny(P2_DOWN);
    if (gameMode.isDuo) return this.heldAny(P1_DOWN);
    return this.heldAny(LEGACY_DOWN);
  }

  private upFor(id: PlayerId): boolean {
    if (id === 'p2') return gameMode.isDuo && this.heldAny(P2_UP);
    if (gameMode.isDuo) return this.heldAny(P1_UP);
    return this.heldAny(['ArrowUp', 'KeyW']);
  }

  private jumpHeldFor(id: PlayerId): boolean {
    if (id === 'p2') return gameMode.isDuo && this.heldAny(P2_JUMP);
    if (gameMode.isDuo) return this.heldAny(P1_JUMP);
    return this.touch.jump || this.heldAny(LEGACY_JUMP);
  }

  private consumeJumpFor(id: PlayerId): boolean {
    if (id === 'p2') {
      const queued = this.jumpP2;
      this.jumpP2 = false;
      return queued;
    }
    const queued = this.jumpP1;
    this.jumpP1 = false;
    return queued;
  }

  private consumeShiftFor(id: PlayerId): boolean {
    if (id === 'p2') {
      const queued = this.shiftP2;
      this.shiftP2 = false;
      return queued;
    }
    const queued = this.shiftP1;
    this.shiftP1 = false;
    return queued;
  }

  private consumeInteractFor(id: PlayerId): boolean {
    if (id === 'p2') {
      const queued = this.interactP2;
      this.interactP2 = false;
      return queued;
    }
    const queued = this.interactP1;
    this.interactP1 = false;
    return queued;
  }

  /** The canonical per-player source used by `Player`. Stable objects. */
  p1(): ControlSource {
    return this.p1Source;
  }

  p2(): ControlSource {
    return this.p2Source;
  }

  /**
   * Legacy merged view (solo debug helpers). Player code uses `p1()` now.
   */
  get left(): boolean {
    return this.p1Source.left;
  }

  get right(): boolean {
    return this.p1Source.right;
  }

  get down(): boolean {
    return this.p1Source.down;
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.p1Source.jumpHeld;
  }

  /** Returns true exactly once per jump press. */
  consumeJump(): boolean {
    return this.p1Source.consumeJump();
  }

  /** Touch: returns true exactly once per tap of the shift button. */
  consumeShift(): boolean {
    if (!this.shiftQueued) return false;
    this.shiftQueued = false;
    return true;
  }

  /** Called by on-screen touch buttons (solo only). */
  setTouch(action: 'left' | 'right' | 'jump' | 'shift', down: boolean): void {
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpP1 = true;
    if (action === 'shift' && down) this.shiftQueued = true;
  }

  /** Drop transient state between levels so a held key does not leak. */
  clearTransient(): void {
    this.jumpP1 = this.jumpP2 = false;
    this.shiftP1 = this.shiftP2 = false;
    this.interactP1 = this.interactP2 = false;
    this.shiftQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
