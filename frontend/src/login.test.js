import { afterEach, beforeEach, expect, test } from '@jest/globals';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import LoginPage from './LoginPage.jsx';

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
