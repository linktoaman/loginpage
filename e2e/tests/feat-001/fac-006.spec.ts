import { expect, test } from '@playwright/test';
import { login, mismatch, submission, success } from '../../support/login';

const fac = 'FAC-006';
const metadata = { tag: ['@FEAT-001', '@FAC-006'] };
const demo = submission(fac, 'demo-match');

test('Edit the email after success, retry with a mismatch, then recover', metadata, async ({ page }) => {
  const form = login(page);
  await test.step('Given I have signed in successfully with the displayed demo credentials', async () => {
    await form.open();
    await form.fill(demo);
    await form.submit.click();
    await form.result(success);
  });
  await test.step('When I replace the displayed demo email with a different demo email', async () => {
    await form.email.fill(submission(fac, 'wrong-email').email);
  });
  await test.step('Then the success message disappears before I submit again', form.noResult);
  await test.step('When I select Sign in', async () => { await form.submit.click(); });
  await test.step('Then I see "Incorrect email or password. Check the demo credentials and try again."', async () => {
    await form.result(mismatch);
  });
  await test.step('And the success message stays absent', async () => {
    await expect(page.getByText(success, { exact: true })).toBeHidden();
  });
  await test.step('When I restore the displayed demo email', async () => { await form.email.fill(demo.email); });
  await test.step('Then the incorrect-credentials message disappears before I submit again', form.noResult);
  await test.step('When I select Sign in', async () => { await form.submit.click(); });
  await test.step('Then I see "Sign-in successful. This was a demo." again', async () => { await form.result(success); });
});

test('Edit the password after success and repair missing fields one at a time', metadata, async ({ page }) => {
  const form = login(page);
  await test.step('Given I have signed in successfully with the displayed demo credentials', async () => {
    await form.open();
    await form.fill(demo);
    await form.submit.click();
    await form.result(success);
  });
  await test.step('When I clear Password', async () => { await form.password.fill(submission(fac, 'password-missing').password); });
  await test.step('Then the success message disappears before I submit again', form.noResult);
  await test.step('When I select Sign in', async () => { await form.submit.click(); });
  await test.step('Then I see "Enter your password." and no global result', async () => {
    await form.missing('password');
    await form.noResult();
  });
  await test.step('When I clear Email and select Sign in again', async () => {
    await form.email.fill(submission(fac, 'both-missing').email);
    await form.submit.click();
  });
  await test.step('Then I see "Enter your email." below Email and "Enter your password." below Password', async () => {
    await form.missing('email');
    await form.missing('password');
  });
  await test.step('When I enter the displayed demo email without submitting', async () => { await form.email.fill(demo.email); });
  await test.step('Then only the email error and its invalid state disappear', async () => {
    await form.valid('email');
    await form.missing('password');
    await form.invalid('password');
  });
  await test.step('And the password error remains visible and Password is still marked invalid', async () => {
    await form.missing('password');
    await form.invalid('password');
  });
  await test.step('When I enter the displayed demo password without submitting', async () => { await form.password.fill(demo.password); });
  await test.step('Then the password error and its invalid state disappear and there is still no global result', async () => {
    await form.valid('password');
    await form.noResult();
  });
  await test.step('When I select Sign in', async () => { await form.submit.click(); });
  await test.step('Then I see "Sign-in successful. This was a demo." again', async () => { await form.result(success); });
});
