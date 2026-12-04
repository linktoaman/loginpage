import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import LoginPage from './LoginPage.jsx';
import { DEMO_CREDENTIALS, evaluateLogin } from './login.js';

const { email: demoEmail, password: demoPassword } = DEMO_CREDENTIALS;

describe('evaluateLogin', () => {
  const otherEmail = 'other@example.test';
  const otherPassword = 'wrong password';

  /** FEAT-001 TASK-004 AC-008: Verifies the outcome and both missing flags for each named case. */
  test.each([
    ['matches the configured pair', demoEmail, demoPassword, false, false, 'success'],
    ['rejects a different email', otherEmail, demoPassword, false, false, 'mismatch'],
    ['rejects a different password', demoEmail, otherPassword, false, false, 'mismatch'],
    ['requires only the email', '', demoPassword, true, false, 'missing'],
    ['requires only the password', demoEmail, '', false, true, 'missing'],
    ['requires both fields', '', '', true, true, 'missing'],
    ['reports missing email despite a wrong password', '', otherPassword, true, false, 'missing'],
    ['reports missing password despite a wrong email', otherEmail, '', false, true, 'missing'],
    ['treats whitespace-only email as missing', ' \t', demoPassword, true, false, 'missing'],
    ['treats whitespace-only password as a mismatch', demoEmail, ' ', false, false, 'mismatch'],
    ['treats malformed email as a mismatch', 'malformed', demoPassword, false, false, 'mismatch'],
    ['compares email case exactly', demoEmail.toUpperCase(), demoPassword, false, false, 'mismatch'],
    [
      'compares password case exactly',
      demoEmail, demoPassword.toLowerCase(), false, false, 'mismatch',
    ],
    ['does not trim a populated email', ` ${demoEmail}`, demoPassword, false, false, 'mismatch'],
  ])('%s', (name, email, password, emailMissing, passwordMissing, outcome) => {
    expect(evaluateLogin(email, password)).toStrictEqual({
      emailMissing,
      passwordMissing,
      outcome,
    });
  });
});

describe('LoginPage', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    flushSync(() => root.render(<LoginPage />));
  });

  afterEach(() => {
    root.unmount();
    container.remove();
  });

  function expectWelcomeBannerBeforeForm() {
    const banners = container.querySelectorAll('.welcome-banner');
    expect(banners).toHaveLength(1);

    const [banner] = banners;
    const form = container.querySelector('form');
    expect(banner.textContent).toBe('WELCOME TO CDW');
    expect(banner.nextElementSibling).toBe(container.querySelector('main'));
    expect(banner.closest('form, [role="status"], [aria-live]')).toBeNull();
    expect(banner.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    return banner;
  }

  /** FEAT-001 TASK-001 AC-001: Checks the single banner above the form on load. */
  /** FEAT-001 TASK-002 AC-003: Checks exact banner text, uniqueness, and form order on load. */
  test('renders one welcome banner before the login form on load', () => {
    expectWelcomeBannerBeforeForm();
  });

  /** FEAT-001 TASK-002 AC-003: Checks screen copy, labeled controls, masking, and demo values. */
  test('renders the sign-in walkthrough and demo access form', () => {
    expect(container.querySelector('header').textContent).toBe('Login prototype');
    expect(container.querySelector('aside').textContent).toContain('Internal design review');
    expect(container.querySelector('aside').textContent).toContain('Sign-in walkthrough');
    expect(container.querySelector('aside').textContent).toContain(
      'Try a successful sign-in, incorrect credentials, or a blank field using the form.',
    );
    expect(container.querySelector('main h1').textContent).toBe('Sign in');
    expect(container.querySelector('.sign-in-panel').textContent).toContain('Demo access');
    expect(container.querySelector('.sign-in-panel').textContent).toContain(
      'Use the shared demo credentials below.',
    );

    const fields = Array.from(container.querySelectorAll('form input'));
    expect(fields.map((field) => [field.labels[0].textContent, field.type, field.required]))
      .toEqual([['Email', 'email', true], ['Password', 'password', true]]);
    expect(fields.every((field) => !field.hasAttribute('name'))).toBe(true);
    expect(fields[0].placeholder).toBe('name@example.test');
    expect(container.querySelector('.demo-card h2').textContent).toBe('Shared demo credentials');
    expect(Array.from(container.querySelectorAll('.demo-values dt, .demo-values code'), (
      item,
    ) => item.textContent)).toEqual(['Email', 'reviewer@example.test', 'Password', 'ReviewOnly!24']);
    expect(container.querySelector('footer').textContent).toBe(
      'Prototype only. Entered credentials are not sent or stored.',
    );
  });

  /** FEAT-001 TASK-002 AC-003: Checks that each page instance owns its label and heading targets. */
  test('keeps accessible references local to each login page instance', () => {
    flushSync(() => root.render(
      <>
        <LoginPage />
        <LoginPage />
      </>,
    ));

    expect(container.children).toHaveLength(2);
    Array.from(container.children).forEach((page) => {
      page.querySelectorAll('label').forEach((label) => {
        expect(label.control).toBe(label.parentElement.querySelector('input'));
      });
      page.querySelectorAll('section[aria-labelledby]').forEach((section) => {
        const heading = document.getElementById(section.getAttribute('aria-labelledby'));
        expect(heading).toBe(section.querySelector('h1, h2'));
      });
    });
  });

  /** FEAT-001 TASK-002 AC-004: Checks native focus order and theme activation without submission. */
  test('keeps the theme control first and preserves the form on theme changes', () => {
    const [theme, email, password, submit] = container.querySelectorAll('button, input, [tabindex]');
    const form = container.querySelector('form');
    const submitEvents = [];
    form.addEventListener('submit', (event) => submitEvents.push(event));

    expect([theme.type, email.type, password.type, submit.type])
      .toEqual(['button', 'email', 'password', 'submit']);
    expect([theme, email, password, submit].map((control) => control.tabIndex)).toEqual([0, 0, 0, 0]);
    expect(theme.getAttribute('aria-pressed')).toBe('false');
    expect(theme.getAttribute('aria-label')).toBe('Switch to dark theme');
    expect(theme.title).toBe('Switch to dark theme');
    const moon = theme.querySelector('path').getAttribute('d');

    email.value = 'draft@example.test';
    password.value = 'draft value';
    theme.focus();
    flushSync(() => theme.click());

    expect(document.activeElement).toBe(theme);
    expect(container.firstElementChild.dataset.theme).toBe('dark');
    expect(theme.getAttribute('aria-pressed')).toBe('true');
    expect(theme.getAttribute('aria-label')).toBe('Switch to light theme');
    expect(theme.title).toBe('Switch to light theme');
    expect(theme.querySelector('path').getAttribute('d')).not.toBe(moon);
    expect([email.value, password.value]).toEqual(['draft@example.test', 'draft value']);
    expect(submitEvents).toHaveLength(0);

    flushSync(() => theme.click());
    expect(container.firstElementChild.dataset.theme).toBe('light');
    expect(theme.getAttribute('aria-pressed')).toBe('false');
    expect(submitEvents).toHaveLength(0);
  });

  /** FEAT-001 TASK-002 AC-003: Checks the privacy promise by canceling the first native submit. */
  test('cancels a submission synchronously without naming or targeting the form', () => {
    const form = container.querySelector('form');
    const event = new Event('submit', { bubbles: true, cancelable: true });

    expect(form.noValidate).toBe(true);
    expect(form.getAttribute('autocomplete')).toBe('off');
    expect(form.hasAttribute('action')).toBe(false);
    expect(form.dispatchEvent(event)).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  const success = 'Sign-in successful. This was a demo.';
  const mismatch = 'Incorrect email or password. Check the demo credentials and try again.';

  function editInput(input, value) {
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    set.call(input, value);
    flushSync(() => input.dispatchEvent(new Event('input', { bubbles: true })));
  }

  /** FEAT-001 TASK-003 AC-005: Checks the submit button's feedback, unchanged values, and URL. */
  /** FEAT-001 TASK-001 AC-002: Checks the unchanged banner across all feedback outcomes. */
  /** FEAT-001 TASK-002 AC-003: Checks banner persistence alongside each feedback outcome. */
  test.each([
    [demoEmail, demoPassword, success, []],
    ['malformed', demoPassword, mismatch, []],
    [demoEmail, 'wrong password', mismatch, []],
    ['', demoPassword, '', ['Enter your email.']],
    [demoEmail, '', '', ['Enter your password.']],
    ['', '', '', ['Enter your email.', 'Enter your password.']],
  ])('shows only the feedback for the current submission', (emailValue, passwordValue, message, errors) => {
    const form = container.querySelector('form');
    const [email, password] = form.querySelectorAll('input');
    const status = form.nextElementSibling;
    const url = window.location.href;
    const banner = expectWelcomeBannerBeforeForm();

    expect(status.getAttribute('role')).toBe('status');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(status.textContent).toBe('');
    email.value = emailValue;
    password.value = passwordValue;
    flushSync(() => form.querySelector('button').click());

    expect(status.textContent).toBe(message);
    expect(Array.from(form.querySelectorAll('.sign-in-error'), (error) => error.textContent))
      .toEqual(errors);
    expect([email.value, password.value]).toEqual([emailValue, passwordValue]);
    expect(window.location.href).toBe(url);
    expect(expectWelcomeBannerBeforeForm()).toBe(banner);
  });

  /** FEAT-001 TASK-003 AC-006: Checks focus, linked errors, and independent clearing on input. */
  test('focuses the first missing input and clears feedback as fields are edited', () => {
    const form = container.querySelector('form');
    const [email, password] = form.querySelectorAll('input');
    const submit = form.querySelector('button');
    const status = form.nextElementSibling;

    expect(form.querySelector('[aria-invalid]')).toBeNull();
    flushSync(() => submit.click());
    expect(document.activeElement).toBe(email);
    expect(form.querySelector('[aria-live]').textContent).toBe('');

    [email, password].forEach((input) => {
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(document.getElementById(input.getAttribute('aria-describedby')))
        .toBe(input.nextElementSibling);
    });

    editInput(email, '\u00a0');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    editInput(email, demoEmail);
    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(email.hasAttribute('aria-describedby')).toBe(false);
    expect(email.nextElementSibling).toBeNull();
    expect(password.getAttribute('aria-invalid')).toBe('true');
    flushSync(() => submit.click());
    expect(document.activeElement).toBe(password);

    editInput(password, demoPassword);
    expect(form.querySelector('.sign-in-error')).toBeNull();
    flushSync(() => submit.click());
    expect(status.textContent).toBe(success);
    editInput(password, ' ');
    expect(status.textContent).toBe('');
    flushSync(() => submit.click());
    expect(status.textContent).toBe(mismatch);
    editInput(email, '');
    expect(status.textContent).toBe('');
    expect(form.querySelector('[aria-invalid]')).toBeNull();
  });

  /** FEAT-001 TASK-003 AC-006: Checks the live region when focus stays on a missing field. */
  test.each([
    ['', 'email', demoEmail, 'Enter your email.'],
    [demoEmail, 'password', demoPassword, 'Enter your password.'],
  ])('announces a newly shown required error without moving focus', (
    emailValue, inputType, repairedValue, message,
  ) => {
    const form = container.querySelector('form');
    const email = form.querySelector('input[type="email"]');
    const input = form.querySelector(`input[type="${inputType}"]`);
    const announcement = form.querySelector('[aria-live="polite"][aria-atomic="true"]');
    email.value = emailValue;
    input.focus();
    expect(announcement.textContent).toBe('');

    flushSync(() => form.requestSubmit());

    expect(document.activeElement).toBe(input);
    expect(announcement.textContent).toBe(message);
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(message);
    expect(form.nextElementSibling.textContent).toBe('');

    editInput(input, repairedValue);
    expect(announcement.textContent).toBe('');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  /** FEAT-001 TASK-003 AC-007: Checks browser storage and that a fresh mount restores nothing. */
  test('keeps submitted values and feedback out of persistent app state', () => {
    const form = container.querySelector('form');
    const [email, password] = form.querySelectorAll('input');
    const cookies = document.cookie;
    const local = { ...window.localStorage };
    const session = { ...window.sessionStorage };
    email.value = demoEmail;
    password.value = demoPassword;
    flushSync(() => form.requestSubmit());

    expect(form.nextElementSibling.textContent).toBe(success);
    expect({ ...window.localStorage }).toEqual(local);
    expect({ ...window.sessionStorage }).toEqual(session);
    expect(document.cookie).toBe(cookies);

    root.unmount();
    root = createRoot(container);
    flushSync(() => root.render(<LoginPage />));
    expect(Array.from(container.querySelectorAll('input'), (input) => input.value)).toEqual(['', '']);
    expect(container.querySelector('[role="status"]').textContent).toBe('');
  });
});
