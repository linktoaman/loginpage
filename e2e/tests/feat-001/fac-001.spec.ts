import { expect, test } from '@playwright/test';
import { login, submission, success } from '../../support/login';

const fac = 'FAC-001';

test('Open the demo and use the displayed credentials', { tag: ['@FEAT-001', '@FAC-001'] }, async ({ page }) => {
  const form = login(page);
  const demo = submission(fac, 'demo-match');
  let initialUrl: string;

  await test.step('Given I have just opened the login page', async () => {
    initialUrl = await form.open();
  });
  await test.step('Then the fields labeled Email and Password are empty and marked as required', async () => {
    for (const field of [form.email, form.password]) {
      await expect(field).toBeVisible();
      await expect(field).toHaveValue('');
      await expect(field).toHaveJSProperty('required', true);
    }
  });
  await test.step('And the Sign in button and the demo email and password are visible', async () => {
    await expect(form.submit).toBeVisible();
    await expect(page.getByText(demo.email, { exact: true })).toBeVisible();
    await expect(page.getByText(demo.password, { exact: true })).toBeVisible();
  });
  await test.step('And no sign-in feedback is shown', async () => {
    await form.noResult();
    await expect(form.error('email')).toBeHidden();
    await expect(form.error('password')).toBeHidden();
  });
  await test.step('When I enter the displayed demo email and password', async () => {
    await form.fill(demo);
  });
  await test.step('Then the characters I typed into Password are masked', async () => {
    await expect(form.password).toHaveValue(demo.password);
    await expect(form.password).toHaveJSProperty('type', 'password');
  });
  await test.step('When I select Sign in', async () => {
    await form.submit.click();
  });
  await test.step('Then I see "Sign-in successful. This was a demo." without leaving the page', async () => {
    await form.result(success);
    await expect(page).toHaveURL(initialUrl);
  });
});
