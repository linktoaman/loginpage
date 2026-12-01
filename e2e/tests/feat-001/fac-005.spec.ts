import { expect, test } from '@playwright/test';
import { login, required, submission } from '../../support/login';

const fac = 'FAC-005';
const metadata = { tag: ['@FEAT-001', '@FAC-005'] };

for (const scenario of [
  { label: 'Email', otherLabel: 'Password', field: 'email', other: 'password', id: 'email-missing', given: 'Given Email is blank and I have entered the displayed demo password' },
  { label: 'Password', otherLabel: 'Email', field: 'password', other: 'email', id: 'password-missing', given: 'Given I have entered the displayed demo email and Password is blank' },
] as const) {
  test(`Require the ${scenario.field} when only ${scenario.label} is blank`, metadata, async ({ page }) => {
    const form = login(page);
    let initialUrl: string;
    await test.step(scenario.given, async () => {
      initialUrl = await form.open();
      await form.fill(submission(fac, scenario.id));
    });
    await test.step('When I select Sign in', async () => { await form.submit.click(); });
    await test.step(`Then I see "${required[scenario.field]}" only below ${scenario.label}`, async () => {
      await form.missing(scenario.field);
      await expect(form.error(scenario.field)).toHaveCount(1);
    });
    await test.step(`And ${scenario.label} is marked invalid and its error is associated with it for assistive technology`, async () => {
      await form.invalid(scenario.field);
    });
    await test.step(`And ${scenario.otherLabel} has no required error and is not marked invalid`, async () => {
      await form.valid(scenario.other);
      await expect(form.fields[scenario.other]).not.toHaveAccessibleDescription(required[scenario.field]);
    });
    await test.step(`And keyboard focus moves to ${scenario.label}`, async () => {
      await expect(form.fields[scenario.field]).toBeFocused();
    });
    await test.step('And I see no global result and stay at the same URL', async () => {
      await form.noResult();
      await expect(page).toHaveURL(initialUrl);
    });
  });
}

test('Require both fields when both are blank', metadata, async ({ page }) => {
  const form = login(page);
  let initialUrl: string;
  await test.step('Given Email and Password are both blank', async () => {
    initialUrl = await form.open();
    await form.fill(submission(fac, 'both-missing'));
  });
  await test.step('When I select Sign in', async () => { await form.submit.click(); });
  await test.step('Then I see "Enter your email." below Email and "Enter your password." below Password', async () => {
    await form.missing('email');
    await form.missing('password');
  });
  await test.step('And each field is marked invalid and associated only with its own error for assistive technology', async () => {
    await form.invalid('email');
    await form.invalid('password');
  });
  await test.step('And keyboard focus moves to Email, the first missing field', async () => { await expect(form.email).toBeFocused(); });
  await test.step('And I see no global result and stay at the same URL', async () => {
    await form.noResult();
    await expect(page).toHaveURL(initialUrl);
  });
});
