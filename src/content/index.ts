import { registerEntity } from '@/core/Registry';
import { CipherGate } from '@/entities/CipherGate';
import { CipherShard } from '@/entities/CipherShard';
import { CannonLauncher } from '@/entities/CannonLauncher';
import { Coin } from '@/entities/Coin';
import { Firewall } from '@/entities/Firewall';
import { Goal } from '@/entities/Goal';
import { MathGate } from '@/entities/MathGate';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { SaveTerminal } from '@/entities/SaveTerminal';
import { GlitchCrawler } from '@/entities/enemies/GlitchCrawler';
import { PacketDrone } from '@/entities/enemies/PacketDrone';
import { Walker } from '@/entities/enemies/Walker';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR GAME LIVES HERE                                            │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * Every object in a level JSON is created by a factory registered below.
 * `"type": "coin"` in JSON -> the coin factory -> `new Coin(...)`.
 *
 * The built-ins are registered first. Add your own in the PARTICIPANT ZONE.
 *
 * The factory receives pixel coordinates (the level loader has already
 * converted the tile position for you).
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    // Optional: `"texture": "npc-smith"` in level JSON after preloading
    // `assets/npc-smith.png`. See docs/CHARACTERS.md.
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

registerEntity('item.shard', (scene, spec) => new CipherShard(scene, spec.x, spec.y));

registerEntity('gate.cipher', (scene, spec) => {
  return new CipherGate(scene, spec.x, spec.y, Number(spec.requires ?? 3));
});

registerEntity('checkpoint.terminal', (scene, spec) => {
  return new SaveTerminal(scene, spec.x, spec.y);
});

registerEntity('enemy.glitch', (scene, spec) => new GlitchCrawler(scene, spec.x, spec.y));

registerEntity('hazard.firewall', (scene, spec) => {
  return new Firewall(scene, spec.x, spec.y, {
    on: Number(spec.on ?? 1500),
    off: Number(spec.off ?? 1200),
    offset: Number(spec.offset ?? 0),
    phase: spec.phase === 'encrypted' || spec.phase === 'decoded' ? spec.phase : 'any',
  });
});

registerEntity('enemy.drone', (scene, spec) => {
  return new PacketDrone(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 72),
    dy: Number(spec.dy ?? 18),
    speed: Number(spec.speed ?? 1),
    phase: Number(spec.phase ?? 0),
  });
});

registerEntity('npc.oracle', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'ORACLE'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

registerEntity('gate.math', (scene, spec) => {
  return new MathGate(scene, spec.x, spec.y, {
    height: Number(spec.height ?? 4),
    topic: typeof spec.topic === 'string' ? spec.topic : 'mix',
    id: typeof spec.id === 'string' ? spec.id : undefined,
  });
});

registerEntity('launcher.cannon', (scene, spec) => {
  const tileSize = scene.level.tileSize;
  const hazard = spec.hazard === 'fire' ? 'fire' : 'water';
  return new CannonLauncher(scene, spec.x, spec.y, {
    landX1: Number(spec.landX1 ?? 0) * tileSize,
    landX2: Number(spec.landX2 ?? 0) * tileSize,
    landY: Number(spec.landY ?? 0) * tileSize,
    hazard,
  });
});

// TODO(workshop): register your NPC here (challenge 1).
// TODO(workshop): register your enemy here (challenge 2).
// TODO(workshop): register your collectible here (challenge 6).
//
// One line each. The walkthroughs are in docs/CHALLENGES.md.
//
// Pattern:
//   import { MyThing } from '@/entities/MyThing';
//   registerEntity('my.thing', (scene, spec) => new MyThing(scene, spec.x, spec.y));

/**
 * A second NPC type. Copy this pattern for your own characters.
 *
 *   import { Npc } from '@/entities/Npc';
 *
 *   registerEntity('npc.smith', (scene, spec) =>
 *     new Npc(scene, spec.x, spec.y, {
 *       name: 'Smith',
 *       lines: ['I fix things.', 'Mostly things I broke.'],
 *     }),
 *   );
 *
 * Then in any level JSON:
 *
 *   { "type": "npc.smith", "x": 12, "y": 13 }
 */

/**
 * Your first enemy. Copy `Walker` (src/entities/enemies/Walker.ts) to a new
 * file, change how it moves, then register it here.
 *
 *   import { MySlime } from '@/entities/enemies/MySlime';
 *   registerEntity('enemy.slime', (scene, spec) => new MySlime(scene, spec.x, spec.y));
 */

// Nothing else needed: importing this file runs the registrations.
