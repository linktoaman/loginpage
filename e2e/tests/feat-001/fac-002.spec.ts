import { expect, test, type Locator } from '@playwright/test';
import { login, submission, success } from '../../support/login';

const fac = 'FAC-002';
const metadata = { tag: ['@FEAT-001', '@FAC-002'] };

test('The cover adapts to the available width', metadata, async ({ page }) => {
  const cover = page.getByRole('complementary');
  const panel = page.getByRole('region', { name: 'Sign in', exact: true });
  const bounds = async () => {
    await expect(cover).toBeVisible();
    await expect(panel).toBeVisible();
    return { coverBox: (await cover.boundingBox())!, formBox: (await panel.boundingBox())! };
  };
  const beside = async () => {
    const { coverBox, formBox } = await bounds();
    expect(coverBox.x + coverBox.width).toBeLessThanOrEqual(formBox.x + 0.5);
    expect(coverBox.y).toBeLessThan(formBox.y + formBox.height);
    expect(formBox.y).toBeLessThan(coverBox.y + coverBox.height);
  };

  await test.step('Given I have opened the login page at a viewport width below 40 rem', async () => {
    await page.setViewportSize({ width: 639, height: 900 });
    await login(page).open();
  });
  await test.step('Then the cover sits above the form', async () => {
    const { coverBox, formBox } = await bounds();
    expect(coverBox.y + coverBox.height).toBeLessThanOrEqual(formBox.y + 0.5);
    expect(coverBox.x).toBeLessThan(formBox.x + formBox.width);
    expect(formBox.x).toBeLessThan(coverBox.x + coverBox.width);
  });
  await test.step('When I widen the viewport to 40 rem', async () => {
    await page.setViewportSize({ width: 640, height: 900 });
  });
  await test.step('Then the cover sits beside the form', beside);
  await test.step('When I widen the viewport further', async () => {
    await page.setViewportSize({ width: 1100, height: 900 });
  });
  await test.step('Then the cover still sits beside the form', beside);
});

test('Change themes with the keyboard without submitting the form', metadata, async ({ page }) => {
  const form = login(page);
  const record = submission(fac, 'password-missing');
  const lightToggle = page.getByRole('button', { name: 'Switch to dark theme' });
  const darkToggle = page.getByRole('button', { name: 'Switch to light theme' });
  const root = page.locator('html');
  const focused: { name: string; outlined: boolean }[] = [];
  const observeFocus = async (name: string, locator: Locator, key: string) => {
    await page.keyboard.press(key);
    await expect(locator).toBeFocused();
    focused.push({ name, outlined: await locator.evaluate(element => {
      const style = getComputedStyle(element);
      return element.matches(':focus-visible') && parseFloat(style.outlineWidth) > 0
        && !['none', 'hidden'].includes(style.outlineStyle) && style.outlineColor !== 'transparent'
        && style.outlineColor !== 'rgba(0, 0, 0, 0)';
    }) });
  };
  const retained = async () => {
    await expect(form.email).toHaveValue(record.email);
    await expect(form.password).toHaveValue('');
    await form.missing('password');
  };
  const notSubmitted = async (toggle: Locator) => {
    await expect(toggle).toBeFocused();
    expect(await page.evaluate(() => Reflect.get(window, '__e2eSubmitCount'))).toBe(1);
  };

  await test.step('Given I have just opened the login page', async () => {
    await page.addInitScript(() => {
      let submissions = 0;
      document.addEventListener('submit', () => { submissions += 1; }, true);
      Object.defineProperty(window, '__e2eSubmitCount', { get: () => submissions });
    });
    await form.open();
  });
  await test.step('Then the page uses the light theme', async () => {
    await expect(root).toHaveCSS('color-scheme', 'light');
  });
  await test.step('And the theme toggle is announced as not pressed with the action "Switch to dark theme"', async () => {
    await expect(lightToggle).toHaveAccessibleName('Switch to dark theme');
    await expect(lightToggle).toHaveAttribute('aria-pressed', 'false');
  });
  await test.step('When I enter the displayed demo email, leave Password blank and submit the form', async () => {
    await form.fill(record);
    await form.submit.click();
  });
  await test.step('Then I see "Enter your password." below Password', async () => {
    await form.missing('password');
  });
  await test.step('When I tab through the form controls and back to the theme toggle', async () => {
    await form.password.focus();
    await observeFocus('Email', form.email, 'Shift+Tab');
    await observeFocus('theme toggle', lightToggle, 'Shift+Tab');
    await observeFocus('Email', form.email, 'Tab');
    await observeFocus('Password', form.password, 'Tab');
    await observeFocus('Sign in', form.submit, 'Tab');
    await observeFocus('Password', form.password, 'Shift+Tab');
    await observeFocus('Email', form.email, 'Shift+Tab');
    await observeFocus('theme toggle', lightToggle, 'Shift+Tab');
  });
  await test.step('Then the theme toggle, Email, Password and Sign in each have a visible focus indicator while focused', async () => {
    for (const observation of focused) expect(observation.outlined, observation.name).toBe(true);
  });
  await test.step('When I press Space on the theme toggle', async () => { await page.keyboard.press('Space'); });
  await test.step('Then the page uses the dark theme', async () => { await expect(root).toHaveCSS('color-scheme', 'dark'); });
  await test.step('And the toggle is announced as pressed with the action "Switch to light theme"', async () => {
    await expect(darkToggle).toHaveAccessibleName('Switch to light theme');
    await expect(darkToggle).toHaveAttribute('aria-pressed', 'true');
  });
  await test.step('And the displayed demo email remains entered, Password stays blank and its error remains visible', retained);
  await test.step('And no new submission occurs or moves focus away from the toggle', async () => { await notSubmitted(darkToggle); });
  await test.step('When I press Enter on the theme toggle', async () => { await page.keyboard.press('Enter'); });
  await test.step('Then the page uses the light theme again', async () => { await expect(root).toHaveCSS('color-scheme', 'light'); });
  await test.step('And the toggle is announced as not pressed with the action "Switch to dark theme"', async () => {
    await expect(lightToggle).toHaveAccessibleName('Switch to dark theme');
    await expect(lightToggle).toHaveAttribute('aria-pressed', 'false');
  });
  await test.step('And the displayed demo email remains entered, Password stays blank and its error remains visible', retained);
  await test.step('And no new submission occurs or moves focus away from the toggle', async () => { await notSubmitted(lightToggle); });
});

test('The complete sign-in result is available to assistive technology', metadata, async ({ page }) => {
  const form = login(page);
  await test.step('Given I have entered the displayed demo email and password', async () => {
    await form.open();
    await form.fill(submission(fac, 'demo-match'));
  });
  await test.step('When I submit the form', async () => { await form.submit.click(); });
  await test.step('Then "Sign-in successful. This was a demo." appears in a status region exposed as atomic to assistive technology', async () => {
    await form.result(success);
    await expect(form.status).toHaveAttribute('aria-atomic', 'true');
  });
});
