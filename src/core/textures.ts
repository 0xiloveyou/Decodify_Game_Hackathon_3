import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  heroBit: 'hero-bit',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileFrost: 'tile-frost',
  tileFrostTop: 'tile-frost-top',
  phaseA: 'phase-encrypted',
  phaseB: 'phase-decoded',
  shard: 'cipher-shard',
  gate: 'cipher-gate',
  terminal: 'save-terminal',
  crawler: 'glitch-crawler',
  drone: 'packet-drone',
  firewall: 'firewall',
  sawWall: 'saw-wall',
  sawBlade: 'saw-blade',
  cannon: 'cannon',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#4fae56';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#6fd272';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#4fae56';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8ab63';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // antenna
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // body
  ctx.fillStyle = '#5aa9f2';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#8ac6ff';
  rounded(ctx, 9, 8, 14, 8, 5);
  ctx.fill();
  // visor
  ctx.fillStyle = '#122030';
  rounded(ctx, 9, 14, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  circle(ctx, 13, 17, 1.6);
  ctx.fill();
  circle(ctx, 19, 17, 1.6);
  ctx.fill();
  // feet
  ctx.fillStyle = '#2f5f8f';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#8f5cf7';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#b58bff';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // feet
    ctx.fillStyle = '#4a2f99';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

interface HeroPalette {
  ink: string;
  body: string;
  bodyDark: string;
  scarf: string;
  shoe: string;
  /** When set, the face is a visor instead of two eyes (BIT). */
  visor?: string;
}

const HERO_PALETTE: HeroPalette = {
  ink: '#0b1426',
  body: '#8fd3ff',
  bodyDark: '#5aa9d6',
  scarf: '#7ef2d0',
  shoe: '#16324a',
};

/** BIT: amber body, magenta visor — BYTE's twin, readable at a glance. */
const BIT_PALETTE: HeroPalette = {
  ink: '#1a1020',
  body: '#ffb454',
  bodyDark: '#c9872f',
  scarf: '#ff4fd8',
  shoe: '#4a2b12',
  visor: '#ff4fd8',
};

function drawHero(ctx: Ctx, palette: HeroPalette = HERO_PALETTE): void {
  const { ink, body, bodyDark, scarf, shoe, visor } = palette;

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      // jump: feet tucked
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      // fall: feet spread
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // body
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 21 + bob, 16, 6, 5);
    ctx.fill();

    // scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 16 + bob, 16, 4, 2);
    ctx.fill();
    ctx.fillRect(ox + 21, 18 + bob, 5, 3);

    // face: BYTE has eyes; BIT has an amber/magenta visor
    if (visor) {
      ctx.fillStyle = visor;
      rounded(ctx, ox + 10, 10 + bob, 12, 7, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(11, 20, 38, 0.55)';
      ctx.fillRect(ox + 11, 13.4 + bob, 10, 1);
      if (hurt) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ox + 12, 10.5 + bob);
        ctx.lineTo(ox + 19, 16.5 + bob);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#ffffff';
      circle(ctx, ox + 13, 12.5 + bob, 2.9);
      ctx.fill();
      circle(ctx, ox + 20, 12.5 + bob, 2.9);
      ctx.fill();

      if (hurt) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.4;
        [13, 20].forEach((x) => {
          ctx.beginPath();
          ctx.moveTo(ox + x - 1.6, 11 + bob);
          ctx.lineTo(ox + x + 1.6, 14.2 + bob);
          ctx.moveTo(ox + x + 1.6, 11 + bob);
          ctx.lineTo(ox + x - 1.6, 14.2 + bob);
          ctx.stroke();
        });
      } else {
        ctx.fillStyle = ink;
        circle(ctx, ox + 14, 13.2 + bob, 1.3);
        ctx.fill();
        circle(ctx, ox + 21, 13.2 + bob, 1.3);
        ctx.fill();
      }
    }

    // arms
    ctx.fillStyle = body;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
    }

    // outline
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------- frozen archive art */

function drawFrost(ctx: Ctx): void {
  ctx.fillStyle = '#15304d';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(143, 211, 255, 0.18)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(2 + i * 5, 8 + ((i * 7) % 18), 3, 2);
  }
  ctx.strokeStyle = 'rgba(143, 211, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, 28);
  ctx.lineTo(14, 12);
  ctx.lineTo(24, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawFrostTop(ctx: Ctx): void {
  drawFrost(ctx);
  ctx.fillStyle = '#8fd3ff';
  ctx.fillRect(0, 0, 32, 8);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(11, 20, 38, 0.28)';
  ctx.fillRect(0, 8, 32, 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#8fd3ff';
    ctx.fillRect(3 + i * 8, 8, 3, 3);
  }
}

function drawPhaseBlock(ctx: Ctx, encrypted: boolean): void {
  ctx.clearRect(0, 0, 32, 32);
  const edge = encrypted ? '#ff4fd8' : '#7ef2d0';
  const fill = encrypted ? 'rgba(255, 79, 216, 0.22)' : 'rgba(126, 242, 208, 0.22)';
  ctx.fillStyle = fill;
  ctx.fillRect(2, 2, 28, 28);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 28, 28);
  // Inner glyph: a filled block (decoded) vs broken dashes (encrypted).
  if (encrypted) {
    ctx.setLineDash([4, 3]);
  }
  ctx.beginPath();
  ctx.moveTo(8, 23);
  ctx.lineTo(16, 8);
  ctx.lineTo(24, 23);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = edge;
  ctx.fillRect(14, 14, 4, 4);
}

function drawShard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.beginPath();
  ctx.moveTo(12, 1);
  ctx.lineTo(21, 12);
  ctx.lineTo(12, 23);
  ctx.lineTo(3, 12);
  ctx.closePath();
  ctx.fillStyle = '#7ef2d0';
  ctx.fill();
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(17, 12);
  ctx.lineTo(12, 20);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fillStyle = '#bffbea';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(11, 7, 2, 6);
}

function drawGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  ctx.fillStyle = '#101c2e';
  ctx.fillRect(0, 0, 32, 96);
  ctx.strokeStyle = '#7ef2d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 30, 94);
  for (let i = 0; i < 3; i++) {
    const cy = 16 + i * 30;
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7ef2d0';
    ctx.fillRect(11, cy - 1, 10, 2);
  }
  ctx.fillStyle = 'rgba(126, 242, 208, 0.25)';
  ctx.fillRect(4, 4, 24, 88);
}

function drawTerminal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#24445f';
  rounded(ctx, 3, 6, 26, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#0b1426';
  rounded(ctx, 6, 9, 20, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(8, 12, 6, 2);
  ctx.fillRect(8, 16, 10, 2);
  ctx.fillStyle = '#8fd3ff';
  ctx.fillRect(23, 13, 2, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(12, 24, 8, 2);
}

function drawCrawler(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, wobble: number) => {
    ctx.fillStyle = '#a63bd4';
    rounded(ctx, ox + 6, 12 + wobble, 20, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#ff4fd8';
    rounded(ctx, ox + 9, 13 + wobble, 14, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#0b1426';
    ctx.fillRect(ox + 12, 16 + wobble, 3, 3);
    ctx.fillRect(ox + 19, 16 + wobble, 3, 3);
    ctx.fillStyle = '#7ef2d0';
    ctx.fillRect(ox + 13, 17 + wobble, 1, 1);
    ctx.fillRect(ox + 20, 17 + wobble, 1, 1);
    ctx.fillStyle = '#4a1f66';
    ctx.fillRect(ox + 7, 26, 6, 3);
    ctx.fillRect(ox + 19, 26, 6, 3);
    // glitch offset bar
    ctx.fillStyle = 'rgba(255, 79, 216, 0.55)';
    ctx.fillRect(ox + 4, 10 + wobble, 10, 2);
  };
  frame(0, 0);
  frame(32, 1);
}

function drawDrone(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#2f5f8f';
  ctx.fillRect(6, 14, 20, 5);
  ctx.fillStyle = '#8fd3ff';
  rounded(ctx, 10, 8, 12, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#0b1426';
  ctx.fillRect(13, 12, 6, 3);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(14, 13, 4, 1);
  ctx.strokeStyle = '#8fd3ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 16);
  ctx.lineTo(10, 16);
  ctx.moveTo(22, 16);
  ctx.lineTo(28, 16);
  ctx.stroke();
  ctx.fillStyle = 'rgba(126, 242, 208, 0.5)';
  ctx.fillRect(12, 24, 8, 2);
}

function drawFirewall(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 96);
  ctx.fillStyle = 'rgba(255, 79, 216, 0.18)';
  ctx.fillRect(2, 0, 20, 96);
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(9, 0, 6, 96);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(11, 0, 2, 96);
}

function drawSawWall(ctx: Ctx): void {
  // A four-tile modular panel; the entity scales it to `height * 32`.
  ctx.clearRect(0, 0, 32, 128);
  ctx.fillStyle = '#0e1b2a';
  ctx.fillRect(0, 0, 32, 128);
  ctx.strokeStyle = '#8fd3ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 30, 126);
  for (let i = 0; i < 4; i++) {
    const y = i * 32;
    ctx.fillStyle = i % 2 === 0 ? '#14283c' : '#101f31';
    ctx.fillRect(4, y + 4, 24, 24);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.16)';
    for (let d = 0; d < 3; d++) {
      ctx.fillRect(6 + d * 8, y + 6, 4, 3);
    }
    ctx.strokeStyle = 'rgba(143, 211, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, y + 9.5, 19, 19);
  }
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(14, 0, 4, 128);
}

function drawSawBlade(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * 2 * i) / 16;
    const radius = i % 2 === 0 ? 14 : 10.5;
    const x = 16 + Math.cos(angle) * radius;
    const y = 16 + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#c9d1d9';
  ctx.fill();
  ctx.strokeStyle = '#3d4450';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  circle(ctx, 16, 16, 5.5);
  ctx.fillStyle = '#8fd3ff';
  ctx.fill();
  circle(ctx, 16, 16, 2.5);
  ctx.fillStyle = '#0b1426';
  ctx.fill();
}

function drawCannon(ctx: Ctx): void {
  ctx.clearRect(0, 0, 48, 32);
  ctx.fillStyle = '#25364a';
  rounded(ctx, 3, 15, 39, 13, 5);
  ctx.fill();
  ctx.fillStyle = '#8fd3ff';
  rounded(ctx, 5, 10, 32, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#b7e6ff';
  rounded(ctx, 8, 10, 23, 4, 3);
  ctx.fill();
  ctx.fillStyle = '#14283c';
  ctx.fillRect(32, 12, 13, 8);
  ctx.fillStyle = '#ffb454';
  ctx.fillRect(37, 13, 7, 6);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(8, 24, 6, 4);
  ctx.fillRect(31, 24, 6, 4);
  ctx.strokeStyle = '#0b1426';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(2, 14, 41, 14);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileFrost, 32, 32, drawFrost);
  makeCanvas(scene, TEX.tileFrostTop, 32, 32, drawFrostTop);
  makeCanvas(scene, TEX.phaseA, 32, 32, (ctx) => drawPhaseBlock(ctx, true));
  makeCanvas(scene, TEX.phaseB, 32, 32, (ctx) => drawPhaseBlock(ctx, false));
  makeCanvas(scene, TEX.shard, 24, 24, drawShard);
  makeCanvas(scene, TEX.gate, 32, 96, drawGate);
  makeCanvas(scene, TEX.terminal, 32, 32, drawTerminal);
  makeCanvas(scene, TEX.crawler, 64, 32, drawCrawler);
  makeCanvas(scene, TEX.drone, 32, 32, drawDrone);
  makeCanvas(scene, TEX.firewall, 24, 96, drawFirewall);
  makeCanvas(scene, TEX.sawWall, 32, 128, drawSawWall);
  makeCanvas(scene, TEX.sawBlade, 32, 32, drawSawBlade);
  makeCanvas(scene, TEX.cannon, 48, 32, drawCannon);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  makeCanvas(scene, TEX.heroBit, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx, BIT_PALETTE);
  });
  addStripFrames(scene, TEX.heroBit, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
  addStripFrames(scene, TEX.crawler, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
