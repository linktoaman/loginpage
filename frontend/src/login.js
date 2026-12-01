export const DEMO_CREDENTIALS = Object.freeze({
  email: 'reviewer@example.test',
  password: 'ReviewOnly!24',
});

export function isEmailMissing(email) {
  return email.trim() === '';
}

export function evaluateLogin(email, password) {
  const emailMissing = isEmailMissing(email);
  const passwordMissing = password === '';

  if (emailMissing || passwordMissing) {
    return { emailMissing, passwordMissing, outcome: 'missing' };
  }

  const matches = email === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password;
  return { emailMissing, passwordMissing, outcome: matches ? 'success' : 'mismatch' };
}
