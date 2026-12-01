import { expect, test } from '@playwright/test';
import { login, submission, success } from '../../support/login';

for (const scenario of [
  { title: 'Sign in with the button', when: 'When I select Sign in', enter: false },
  { title: 'Sign in by pressing Enter', when: 'When I press Enter while focused on Password', enter: true },
]) {
  test(scenario.title, { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page }) => {
    const form = login(page);
    let initialUrl: string;
    await test.step('Given I have entered the displayed demo email and password', async () => {
      initialUrl = await form.open();
      await form.fill(submission('FAC-003', 'demo-match'));
    });
    await test.step(scenario.when, async () => {
      if (scenario.enter) {
        await expect(form.password).toBeFocused();
        await page.keyboard.press('Enter');
      } else {
        await form.submit.click();
      }
    });
    await test.step('Then I see "Sign-in successful. This was a demo." at the same URL', async () => {
      await form.result(success);
      await expect(page).toHaveURL(initialUrl);
    });
    await test.step('And both fields remain editable and Sign in remains enabled', async () => {
      await expect(form.email).toBeEditable();
      await expect(form.password).toBeEditable();
      await expect(form.submit).toBeEnabled();
    });
  });
}
