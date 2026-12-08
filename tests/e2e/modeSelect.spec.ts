import { expect, test, type Page } from '@playwright/test';

type GameWindow = {
  __DECODIFY__?: {
    isBooted?: boolean;
    scene: {
      getScenes(active: boolean): Array<{ scene: { key: string } }>;
      getScene(key: string): { children: { list: Array<{ type: string; text?: string }> } };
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

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as GameWindow).__DECODIFY__?.isBooted));
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function sceneText(page: Page, key: string): Promise<string> {
  return page.evaluate((sceneKey) => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene(sceneKey);
    return scene.children.list
      .filter((object) => object.type === 'Text')
      .map((object) => object.text ?? '')
      .join(' | ');
  }, key);
}

test('mode select: duo + hard is remembered after reload, Tab returns', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('ModeSelect');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
  expect(await sceneText(page, 'LevelSelect')).toContain('MODE: DUO · HARD');

  await page.keyboard.press('Tab');
  await expect.poll(() => activeScenes(page)).toContain('ModeSelect');

  const saved = await page.evaluate(() => {
    const raw = localStorage.getItem('decodify.save.v1');
    return raw ? JSON.parse(raw) : null;
  });
  expect(saved).toMatchObject({ version: 3, mode: 'duo', difficulty: 'hard' });

  await page.reload();
  await page.waitForFunction(() => Boolean((window as GameWindow).__DECODIFY__?.isBooted));
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('ModeSelect');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
  expect(await sceneText(page, 'LevelSelect')).toContain('MODE: DUO · HARD');

  expect(errors, errors.join('\n')).toEqual([]);
});
