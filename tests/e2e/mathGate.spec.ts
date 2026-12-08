import { expect, test, type Page } from '@playwright/test';

type GameWindow = {
  __DECODIFY__?: {
    isBooted?: boolean;
    scene: {
      getScenes(active: boolean): Array<{ scene: { key: string } }>;
      getScene(key: string): SceneView;
      start(key: string, data?: unknown): void;
    };
  };
};

interface MathGateView {
  x: number;
  y: number;
  isOpen: boolean;
  body: { enable: boolean };
  prompt: { visible: boolean };
}

interface SceneView {
  levelDef: { id: string };
  groups: { mathGates: { getChildren(): MathGateView[] } };
  player: { body: { reset(x: number, y: number): void } };
  player2: { body: { reset(x: number, y: number): void } };
  puzzleData: { puzzle: { answer: number; choices: number[] } };
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as GameWindow).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene) => scene.scene.key);
  });
}

async function startLevel(page: Page, levelId: string): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as GameWindow).__DECODIFY__?.isBooted));
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('ModeSelect');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
  await page.evaluate((id) => {
    const game = (window as GameWindow).__DECODIFY__!;
    game.scene.start('Game', { levelId: id });
  }, levelId);
  await expect.poll(() => activeScenes(page)).toContain('Game');
  await expect.poll(() =>
    page.evaluate(() => (window as GameWindow).__DECODIFY__!.scene.getScene('Game').levelDef.id),
  ).toBe(levelId);
}

async function approachGate(page: Page, index: number): Promise<void> {
  await page.evaluate((gateIndex) => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
    const gate = scene.groups.mathGates.getChildren()[gateIndex]!;
    scene.player.body.reset(gate.x - 60, gate.y - 24);
    scene.player2.body.reset(gate.x - 108, gate.y - 24);
  }, index);
  await page.waitForTimeout(120);
}

async function solvePuzzleWithKeyboard(page: Page): Promise<void> {
  const answer = await page.evaluate(() => {
    const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('MathPuzzle');
    return {
      answer: scene.puzzleData.puzzle.answer,
      choices: scene.puzzleData.puzzle.choices,
    };
  });
  if (answer.choices.length > 0) {
    await page.keyboard.press(String(answer.choices.indexOf(answer.answer) + 1));
  } else {
    await page.keyboard.type(String(answer.answer));
    await page.keyboard.press('Enter');
  }
}

test('math gate: keyboard solve opens it and solved state survives restart', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await startLevel(page, '3-2');
  await approachGate(page, 0);
  await expect.poll(() =>
    page.evaluate(() => {
      const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
      return scene.groups.mathGates.getChildren()[0].prompt.visible;
    }),
  ).toBe(true);

  await page.keyboard.press('e');
  await expect.poll(() => activeScenes(page)).toContain('MathPuzzle');
  await solvePuzzleWithKeyboard(page);
  await expect.poll(() =>
    page.evaluate(() => {
      const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
      const gate = scene.groups.mathGates.getChildren()[0];
      return { open: gate.isOpen, bodyEnabled: gate.body.enable };
    }),
  ).toEqual({ open: true, bodyEnabled: false });

  await page.keyboard.press('r');
  await expect.poll(() =>
    page.evaluate(() => {
      const scene = (window as GameWindow).__DECODIFY__!.scene.getScene('Game');
      const gate = scene.groups.mathGates.getChildren()[0];
      return { open: gate.isOpen, bodyEnabled: gate.body.enable };
    }),
  ).toEqual({ open: true, bodyEnabled: false });

  expect(errors).toEqual([]);
});

