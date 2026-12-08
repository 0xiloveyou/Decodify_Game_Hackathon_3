import { expect, test, type Page } from '@playwright/test';

type GameWindow = {
  __DECODIFY__?: {
    isBooted?: boolean;
    scene: {
      getScenes(active: boolean): Array<{ scene: { key: string } }>;
      getScene(key: string): any;
      isActive(key: string): boolean;
    };
  };
};

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as GameWindow).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene) => scene.scene.key);
  });
}

async function bootToDuoLevel(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as GameWindow).__DECODIFY__?.isBooted));
  await page.waitForTimeout(700);

  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('ModeSelect');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
  await page.keyboard.press('Enter');

  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(() => activeScenes(page)).toContain('Hud');
}

async function players(page: Page): Promise<{ p1x: number; p2x: number; p2texture: string }> {
  return page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    return {
      p1x: scene.player.x,
      p2x: scene.player2.x,
      p2texture: scene.player2.texture.key,
    };
  });
}

test('duo: player 2 exists, moves with WASD, and the goal waits for both', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToDuoLevel(page);

  const start = await players(page);
  expect(start.p2texture).toBe('hero-bit');
  expect(Math.abs(start.p1x - start.p2x)).toBeGreaterThan(8);

  await page.keyboard.down('d');
  await page.waitForTimeout(450);
  await page.keyboard.up('d');
  await page.waitForTimeout(120);

  const moved = await players(page);
  expect(moved.p2x - start.p2x).toBeGreaterThan(12);
  // P2's `D` must not drag P1 (P1 is arrows-only in Duo).
  expect(Math.abs(moved.p1x - start.p1x)).toBeLessThan(6);

  const chainCount = async (): Promise<{ layers: number; links: number; pointer: string | null }> =>
    page.evaluate(() => {
      const layer = document.getElementById('chain-layer');
      return {
        layers: document.querySelectorAll('#chain-layer').length,
        links: layer?.querySelectorAll('.chain-link').length ?? 0,
        pointer: layer ? getComputedStyle(layer).pointerEvents : null,
      };
    });

  expect(await chainCount()).toEqual({ layers: 1, links: 18, pointer: 'none' });

  // Restart must clean up and recreate exactly one overlay (no DOM leak).
  await page.keyboard.press('r');
  await page.waitForTimeout(900);
  expect(await chainCount()).toEqual({ layers: 1, links: 18, pointer: 'none' });

  // One player on the goal is not enough.
  await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 40);
  });
  await page.waitForTimeout(900);
  expect(await activeScenes(page)).toContain('Game');
  expect(await activeScenes(page)).not.toContain('Result');

  // Both players complete it (the chain pulls a lone player off the goal, so
  // teleport the pair together — the same way two people would stand there).
  await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    const x = scene.level.goal.x;
    const y = scene.level.goal.y - 40;
    scene.player.body.reset(x, y);
    scene.player2.body.reset(x, y);
  });
  await expect.poll(() => activeScenes(page)).toContain('Result');

  expect(errors, errors.join('\n')).toEqual([]);
});
