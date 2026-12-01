import { expect, test } from '@playwright/test';
import { login, mismatch, submission, success } from '../../support/login';

for (const scenario of [
  { title: 'Reject a different email with the demo password', given: 'Given I have entered a different demo email and the displayed demo password', id: 'wrong-email' },
  { title: 'Reject the demo email with a different password', given: 'Given I have entered the displayed demo email and a different demo password', id: 'wrong-password' },
]) {
  test(scenario.title, { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page }) => {
    const form = login(page);
    let initialUrl: string;
    await test.step(scenario.given, async () => {
      initialUrl = await form.open();
      await form.fill(submission('FAC-004', scenario.id));
    });
    await test.step('When I select Sign in', async () => { await form.submit.click(); });
    await test.step('Then I see "Incorrect email or password. Check the demo credentials and try again."', async () => {
      await form.result(mismatch);
    });
    await test.step('And I see no success message and stay at the same URL', async () => {
      await expect(page.getByText(success, { exact: true })).toBeHidden();
      await expect(page).toHaveURL(initialUrl);
    });
  });
}
