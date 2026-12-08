import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

type GameWindow = {
  __DECODIFY__?: {
    scene: {
      getScenes(active: boolean): Array<{ scene: { key: string } }>;
      getScene(key: string): any;
      isActive(key: string): boolean;
      start(key: string, data?: unknown): void;
      stop(key: string): void;
    };
    isBooted?: boolean;
  };
};

async function bootToSelect(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as GameWindow).__DECODIFY__?.isBooted));
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as GameWindow).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene) => scene.scene.key);
  });
}

async function gameState(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    return {
      levelId: scene?.levelDef?.id ?? null,
      phase: scene?.level?.phase ?? null,
      gates: (scene?.groups?.gates?.getChildren() ?? []).map((gate: any) => ({
        opened: Boolean(gate.opened),
        enabled: gate.body?.enable ?? null,
      })),
    };
  });
}

test('world 2: story, shift, shards open the gate, completion screen', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToSelect(page);

  await page.keyboard.press('u');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);

  const title = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('LevelSelect');
    return scene.children.list
      .filter((object: any) => object.type === 'Text')
      .map((object: any) => object.text)
      .join(' | ');
  });
  expect(title).toContain('The Frozen Archive');

  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('Story');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(() => activeScenes(page)).toContain('Hud');

  expect(await gameState(page)).toMatchObject({ levelId: '2-1', phase: 'encrypted' });

  await page.keyboard.press('x');
  await page.waitForTimeout(120);
  await expect.poll(async () => (await gameState(page)).phase).toBe('decoded');
  await page.waitForTimeout(300);
  await page.keyboard.press('x');
  await page.waitForTimeout(120);
  await expect.poll(async () => (await gameState(page)).phase).toBe('encrypted');

  const shardPositions = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    return (scene.groups.shards.getChildren() ?? []).map((shard: any) => ({
      x: shard.x,
      y: shard.y,
    }));
  });
  for (const position of shardPositions) {
    await page.evaluate((point) => {
      const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
      scene.player.body.reset(point.x, point.y);
    }, position);
    await page.waitForTimeout(220);
  }
  await page.waitForTimeout(700);

  const state = await gameState(page);
  expect(state.gates).toEqual([{ opened: true, enabled: false }]);

  const hud = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Hud');
    return scene.children.list
      .filter((object: any) => object.type === 'Text')
      .map((object: any) => object.text)
      .join(' | ');
  });
  expect(hud).toContain('AI OFFLINE');

  await page.evaluate(() => {
    const game = (window as GameWindow).__DECODIFY__!;
    game.scene.stop('Hud');
    game.scene.stop('Game');
    game.scene.start('Game', { levelId: '2-4' });
  });
  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(async () => (await gameState(page)).levelId).toBe('2-4');

  const threats = await page.evaluate(async () => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    const hazards = scene.groups.hazards.getChildren() ?? [];
    const enemies = scene.groups.enemies.getChildren() ?? [];
    const firewall = hazards.find((object: any) => object.texture?.key === 'firewall');
    const drone = enemies.find((object: any) => object.texture?.key === 'packet-drone');
    const samples: boolean[] = [];
    for (let i = 0; i < 24; i++) {
      samples.push(Boolean(firewall?.isLethal));
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    return {
      hasFirewall: Boolean(firewall),
      hasDrone: Boolean(drone),
      toggles: new Set(samples).size === 2,
    };
  });
  expect(threats).toEqual({ hasFirewall: true, hasDrone: true, toggles: true });

  await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
  await expect.poll(() => activeScenes(page)).toContain('Result');

  const resultTitle = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Result');
    return scene.children.list
      .filter((object: any) => object.type === 'Text')
      .map((object: any) => object.text)
      .join(' | ');
  });
  // World 3 now follows 2-4, so this is a normal completion, not the finale.
  expect(resultTitle).toContain('LEVEL COMPLETE');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('daily cipher starts offline and the offline badge is shown', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToSelect(page);
  await page.keyboard.press('g');
  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(async () => (await gameState(page)).levelId).toBe('daily');

  const shardCount = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    return (scene.groups.shards.getChildren() ?? []).length;
  });
  expect(shardCount).toBe(3);
  expect(errors, errors.join('\n')).toEqual([]);
});
