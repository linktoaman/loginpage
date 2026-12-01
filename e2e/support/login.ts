import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';

export type Submission = { id: string; email: string; password: string };
const seed = JSON.parse(readFileSync(join(__dirname, '../fixtures/feat-001-login.seed.json'), 'utf8')) as {
  submissions: Submission[];
  scenarios: Record<string, string[]>;
};

export function submissions(fac: string) {
  return seed.scenarios[fac].map(id => {
    const record = seed.submissions.find(item => item.id === id);
    if (!record) throw new Error(`Unknown seed submission ${id} for ${fac}`);
    return record;
  });
}

export function submission(fac: string, id: string) {
  const record = submissions(fac).find(item => item.id === id);
  if (!record) throw new Error(`Submission ${id} is not mapped to ${fac}`);
  return record;
}

export const success = 'Sign-in successful. This was a demo.';
export const mismatch = 'Incorrect email or password. Check the demo credentials and try again.';
export const required = { email: 'Enter your email.', password: 'Enter your password.' };
export type Field = keyof typeof required;

export function login(page: Page) {
  const email = page.getByLabel('Email', { exact: true });
  const password = page.getByLabel('Password', { exact: true });
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  const status = page.getByRole('status');
  const fields = { email, password };
  const error = (field: Field) => page.getByText(required[field], { exact: true }).filter({ visible: true });

  return {
    email, password, submit, status, fields, error,
    open: async () => {
      await page.goto('/');
      await expect(submit).toBeVisible();
      return page.url();
    },
    fill: async (record: Submission) => {
      await email.fill(record.email);
      await password.fill(record.password);
    },
    result: async (message: string) => {
      await expect(status.filter({ hasText: message })).toBeVisible();
      await expect(status).toHaveText(message);
    },
    noResult: async () => {
      await expect(page.getByText(success, { exact: true })).toBeHidden();
      await expect(page.getByText(mismatch, { exact: true })).toBeHidden();
      await expect(status).toHaveText('');
    },
    missing: async (field: Field) => {
      await expect(error(field)).toBeVisible();
      const [controlBox, errorBox] = await Promise.all([fields[field].boundingBox(), error(field).boundingBox()]);
      expect(errorBox!.y).toBeGreaterThanOrEqual(controlBox!.y + controlBox!.height);
      expect(errorBox!.x).toBeLessThan(controlBox!.x + controlBox!.width);
      expect(errorBox!.x + errorBox!.width).toBeGreaterThan(controlBox!.x);
    },
    invalid: async (field: Field) => {
      await expect(fields[field]).toHaveAttribute('aria-invalid', 'true');
      await expect(fields[field]).toHaveAccessibleDescription(required[field]);
    },
    valid: async (field: Field) => {
      await expect(error(field)).toBeHidden();
      await expect(fields[field]).not.toHaveAttribute('aria-invalid', 'true');
      await expect(fields[field]).not.toHaveAccessibleDescription(required[field]);
    },
  };
}

export async function expectOutcome(form: ReturnType<typeof login>, record: Submission) {
  if (!record.email || !record.password) {
    if (!record.email) await form.missing('email');
    if (!record.password) await form.missing('password');
    await form.noResult();
  } else {
    await form.result(record.id === 'demo-match' ? success : mismatch);
  }
}
