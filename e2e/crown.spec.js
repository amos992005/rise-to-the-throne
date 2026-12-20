import { test, expect } from '@playwright/test';
import { createGame } from '../src/engine.js';

function readyChronicle() {
  const game = createGame('Alys Veyne', 'lord', 'normal', 7);
  game.player.prestige = 100;
  game.player.legitimacy = 70;
  game.player.army = 3000;
  for (const region of game.regions.filter(r => r.owner !== game.player.house).slice(0, 3)) {
    const previous = game.houses.find(h => h.id === region.owner);
    if (previous) previous.regions = previous.regions.filter(id => id !== region.id);
    region.owner = game.player.house;
  }
  game.actionsLeft = 3;
  return game;
}

async function loadChronicle(page, game) {
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({
    status: 200, contentType: 'text/javascript', body: 'throw new Error("offline map fixture");'
  }));
  await page.goto('/');
  await page.evaluate(save => localStorage.setItem('rise-to-the-throne-save', save), JSON.stringify(game));
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.locator('#game-shell')).toBeVisible();
}

test('coronation opens the RULE phase, saves and reloads without browser errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await loadChronicle(page, readyChronicle());
  await expect(page.locator('#action-buttons [data-action="claim_crown"]')).toBeEnabled();
  await page.locator('#action-buttons [data-action="claim_crown"]').click();
  await expect(page.locator('#season-label')).toContainText('RULE');
  await expect(page.locator('#chronicle')).toContainText('coronation bells');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.locator('#season-label')).toContainText('RULE');
  expect(errors).toEqual([]);
});

test('the court can start a siege and issue a starvation order from the command box', async ({ page }) => {
  const game = createGame('Mara', 'lord', 'easy', 9);
  game.player.army = 3000;
  game.actionsLeft = 3;
  await loadChronicle(page, game);
  await page.locator('#command-input').fill('besiege Thornfield');
  await page.locator('#command-form button').click();
  await expect(page.locator('#chronicle')).toContainText('encamps outside Thornfield');
  await page.locator('#action-buttons [data-action="siege_wait"]').click();
  await page.locator('#action-modal-form select[name="region"]').selectOption('thornfield');
  await page.getByRole('button', { name: 'Confirm action' }).click();
  await expect(page.locator('#toast')).toContainText('You wait outside the walls');
});
test('terminal screen shows the ruler summary and final score', async ({ page }) => {
  const game = createGame('Alys Veyne', 'lord', 'normal', 23);
  game.gameOver = true;
  game.outcome = 'victory';
  game.phase = 'RULE';
  game.crownClaimed = true;
  game.coronation = { turn: 2, reignTurns: 12 };
  game.score = 840;
  game.endingShown = false;
  await loadChronicle(page, game);
  await expect(page.locator('#modal-content')).toContainText('Sovereign of the Vale');
  await expect(page.locator('#modal-content')).toContainText('Score 840');
});
