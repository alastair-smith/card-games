import type { Page } from '@playwright/test';

export async function joinLobby(page: Page, gameUrl: string): Promise<void> {
  await page.goto(gameUrl);
  await page.getByRole('switch', { name: 'Ready' }).click();
}

export async function getErrorToastMessage(page: Page): Promise<string | null> {
  try {
    const toast = page.locator('[data-sonner-toast][data-type="error"]');
    if (!(await toast.isVisible())) return null;
    const content = await toast.locator('[data-content]').textContent();
    return content?.trim() || '(error toast with no message)';
  } catch {
    return null;
  }
}
