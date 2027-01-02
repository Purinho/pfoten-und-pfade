import { expect, test } from '@playwright/test';
import { assertNoLayoutIssues, trackRuntimeErrors } from './helpers/ui-guard';

test('UI verification flow: artworks, modals, save/reload, and HUD controls', async ({ page }) => {
  const guard = trackRuntimeErrors(page);

  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem('e2e_cleared')) {
      window.localStorage.clear();
      window.sessionStorage.setItem('e2e_cleared', '1');
    }
  });

  // 1. Initial load & canvas
  await page.goto('/');
  await expect(page.locator('.game-canvas-host canvas')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Höhle & Lager' })).toBeVisible();
  await assertNoLayoutIssues(page, 'initial-camp');

  // 2. Herb Book & all 6 herb artworks
  await page.getByRole('button', { name: /Heilzeile öffnen/i }).click();
  const herbDialog = page.getByRole('dialog', { name: /Heilzeile & Kräuterbuch/i });
  await expect(herbDialog).toBeVisible();
  const herbImgs = herbDialog.locator('.herb-artwork-img');
  await expect(herbImgs).toHaveCount(6);
  await assertNoLayoutIssues(page, 'herb-book');

  // Track Klettenwurzel (closes modal automatically)
  await herbDialog.locator('.herb-entry').first().getByRole('button', { name: 'Geruchsspur' }).click();
  await expect(herbDialog).toBeHidden();

  // 3. Clan modal
  await page.getByRole('button', { name: /Clan \(/i }).click();
  const clanDialog = page.getByRole('dialog', { name: /Clan & Nachwuchs/i });
  await expect(clanDialog).toBeVisible();
  await assertNoLayoutIssues(page, 'clan-modal');
  await clanDialog.getByRole('button', { name: 'Schließen' }).click();
  await expect(clanDialog).toBeHidden();

  // 4. Quest Log modal (via Kreuz-Menü -> Aufgaben-Buch)
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  const menuDialog = page.getByRole('dialog', { name: /Kreuz-Menü/i });
  await expect(menuDialog).toBeVisible();
  await expect(menuDialog.locator('.menu-zone-banner img')).toBeVisible();
  await assertNoLayoutIssues(page, 'menu-banner');

  await menuDialog.getByRole('button', { name: /Aufgaben-Buch/i }).click();
  const questDialog = page.getByRole('dialog', { name: /Naturbuch-Aufgaben/i });
  await expect(questDialog).toBeVisible();
  await assertNoLayoutIssues(page, 'quest-log');
  await questDialog.getByRole('button', { name: 'Schließen' }).click();
  await expect(questDialog).toBeHidden();

  // 5. Kreuz-Menü save, rename & reload persistence
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  await expect(menuDialog).toBeVisible();
  await menuDialog.getByRole('button', { name: 'Jetzt speichern' }).click();
  const slot1 = menuDialog.locator('.save-slot-card').first();
  await expect(slot1).toContainText('Tag 1');
  await expect(slot1.locator('.save-slot-thumb')).toBeVisible();

  await slot1.getByRole('button', { name: 'Clan 1 umbenennen' }).click();
  const nameInput = slot1.getByRole('textbox', { name: 'Clan-Name' });
  await expect(nameInput).toBeVisible();
  await nameInput.press('Escape');
  await expect(nameInput).toBeHidden();
  await expect(menuDialog).toBeVisible();

  await slot1.getByRole('button', { name: 'Clan 1 umbenennen' }).click();
  await slot1.getByRole('textbox', { name: 'Clan-Name' }).fill('Moosclan');
  await slot1.getByRole('button', { name: 'OK' }).click();
  await expect(slot1).toContainText('Moosclan');
  await assertNoLayoutIssues(page, 'menu-saved-slot');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Höhle & Lager' })).toBeVisible();
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  await expect(menuDialog).toBeVisible();
  const reloadedSlot1 = menuDialog.locator('.save-slot-card').first();
  await expect(reloadedSlot1).toContainText('Moosclan');
  await expect(reloadedSlot1).toContainText('Tag 1');
  await assertNoLayoutIssues(page, 'menu-after-reload');
  await menuDialog.getByRole('button', { name: 'Weiter' }).click();
  await expect(menuDialog).toBeHidden();

  // 6. HUD controls (Ducken & Pfote)
  const crouchBtn = page.getByRole('button', { name: 'Ducken' });
  await crouchBtn.click();
  await expect(crouchBtn).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.hud-paw-button').click();
  await assertNoLayoutIssues(page, 'hud-controls');

  guard.assertClean('end-of-flow');
});

test('Save slot lifecycle: switch slots and two-step active slot delete stays deleted after reload', async ({
  page,
}) => {
  const guard = trackRuntimeErrors(page);

  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem('e2e_slot_cleared')) {
      window.localStorage.clear();
      window.sessionStorage.setItem('e2e_slot_cleared', '1');
    }
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Höhle & Lager' })).toBeVisible();

  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  const menuDialog = page.getByRole('dialog', { name: /Kreuz-Menü/i });
  await expect(menuDialog).toBeVisible();

  // Save and rename slot 1
  await menuDialog.getByRole('button', { name: 'Jetzt speichern' }).click();
  const slot1 = menuDialog.locator('.save-slot-card').nth(0);
  const slot2 = menuDialog.locator('.save-slot-card').nth(1);
  await slot1.getByRole('button', { name: 'Clan 1 umbenennen' }).click();
  await slot1.getByRole('textbox', { name: 'Clan-Name' }).fill('Moosclan');
  await slot1.getByRole('button', { name: 'OK' }).click();
  await expect(slot1).toContainText('Moosclan · Aktiv');

  // Switch to empty slot 2 and back to slot 1
  await slot2.getByRole('button', { name: 'Starten' }).click();
  await expect(menuDialog).toBeHidden();
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  await expect(menuDialog).toBeVisible();
  await expect(slot2).toContainText('Slot 2 · Aktiv');
  await expect(slot1).toContainText('Moosclan');
  await expect(slot1).not.toContainText('Aktiv');

  await slot1.getByRole('button', { name: 'Laden' }).click();
  await expect(menuDialog).toBeHidden();
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  await expect(menuDialog).toBeVisible();
  await expect(slot1).toContainText('Moosclan · Aktiv');

  // Two-step delete confirmation: cancel first, then confirm
  await slot1.getByRole('button', { name: 'Slot 1 löschen' }).click();
  await expect(slot1.getByRole('button', { name: 'Slot 1 endgültig löschen' })).toBeVisible();
  await slot1.getByRole('button', { name: 'Löschen abbrechen' }).click();
  await expect(slot1).toContainText('Moosclan · Aktiv');

  await slot1.getByRole('button', { name: 'Slot 1 löschen' }).click();
  await slot1.getByRole('button', { name: 'Slot 1 endgültig löschen' }).click();
  await expect(slot1).toContainText('Leerer Slot');
  await assertNoLayoutIssues(page, 'menu-after-active-delete');

  // Reload and verify deleted active slot was NOT resurrected
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Höhle & Lager' })).toBeVisible();
  await page.getByRole('button', { name: 'Kreuz-Menü öffnen' }).click();
  await expect(menuDialog).toBeVisible();
  await expect(menuDialog.locator('.save-slot-card').nth(0)).toContainText('Leerer Slot');
  await assertNoLayoutIssues(page, 'menu-after-delete-reload');

  guard.assertClean('end-of-slot-lifecycle');
});
