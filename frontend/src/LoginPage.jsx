import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { DEMO_CREDENTIALS, evaluateLogin, isEmailMissing } from './login.js';

const iconShapes = {
  lock: <path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3" />,
  moon: <path d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z" />,
  sun: <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  info: <path d="M12 11v5m0-8v.1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
  shield: <path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Zm-3-10 2 2 4-4" />,
  check: <path d="m7 12 3 3 7-7M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
  alert: <path d="M12 8v5m0 3v.1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
};

const feedbackByOutcome = {
  success: { icon: 'check', text: 'Sign-in successful. This was a demo.' },
  mismatch: {
    icon: 'alert',
    text: 'Incorrect email or password. Check the demo credentials and try again.',
  },
};

const emailRequiredMessage = 'Enter your email.';
const passwordRequiredMessage = 'Enter your password.';

function Icon({ name }) {
  return (
    <svg
      className="login-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  );
}

function OrbitalLock() {
  const gridId = useId();

  return (
    <svg className="cover-engraving" viewBox="0 0 320 244" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={gridId} x="16" y="10" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0v16" fill="none" stroke="currentColor" strokeOpacity=".22" />
        </pattern>
      </defs>
      <rect x="16" y="10" width="288" height="224" fill={`url(#${gridId})`} />
      <g fill="none" stroke="currentColor">
        <path d="M16 122h288M160 10v224" opacity=".36" />
        <path d="M16 22V10h12m264 0h12v12m0 200v12h-12m-264 0H16v-12" opacity=".6" />
        <circle cx="160" cy="122" r="96" opacity=".46" />
        <circle cx="160" cy="122" r="80" opacity=".55" strokeDasharray="2 5" />
        <circle cx="160" cy="122" r="64" opacity=".6" />
        <ellipse cx="160" cy="122" rx="120" ry="35" transform="rotate(-27 160 122)" opacity=".6" />
        <circle className="engraving-lock" cx="160" cy="122" r="42" />
        <path strokeWidth="1.5" d="M146 119h28v23h-28zm5 0v-8a9 9 0 0 1 18 0v8m-9 9v6" />
      </g>
      <g fill="currentColor">
        <circle cx="64" cy="122" r="2.5" />
        <circle cx="256" cy="122" r="2.5" />
        <circle cx="160" cy="26" r="2.5" />
        <circle cx="160" cy="218" r="2.5" />
      </g>
    </svg>
  );
}

function Cover() {
  return (
    <aside className="login-cover">
      <div>
        <p className="eyebrow cover-eyebrow">Internal design review</p>
        <p className="cover-headline">Sign-in walkthrough</p>
        <p className="cover-description">
          Try a successful sign-in, incorrect credentials, or a blank field using the form.
        </p>
      </div>
      <OrbitalLock />
      <dl className="cover-metadata">
        <dt>Login</dt>
        <dd>FEAT-001</dd>
      </dl>
    </aside>
  );
}

function CredentialCard() {
  const headingId = useId();

  return (
    <section className="demo-card" aria-labelledby={headingId}>
      <Icon name="info" />
      <div className="demo-card-content">
        <h2 id={headingId}>Shared demo credentials</h2>
        <dl className="demo-values">
          <div>
            <dt>Email</dt>
            <dd><code>{DEMO_CREDENTIALS.email}</code></dd>
          </div>
          <div>
            <dt>Password</dt>
            <dd><code>{DEMO_CREDENTIALS.password}</code></dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function LoginPage() {
  const [isDark, setIsDark] = useState(false);
  const [result, setResult] = useState({ emailMissing: false, passwordMissing: false, outcome: null });
  const [requiredAnnouncement, setRequiredAnnouncement] = useState('');
  const { emailMissing, passwordMissing, outcome } = result;
  const headingId = useId();
  const emailId = useId();
  const passwordId = useId();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const emailErrorId = `${emailId}-error`;
  const passwordErrorId = `${passwordId}-error`;
  const feedback = feedbackByOutcome[outcome];
  const themeLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  function handleSubmit(event) {
    event.preventDefault();
    const emailInput = emailRef.current;
    const passwordInput = passwordRef.current;
    const nextResult = evaluateLogin(emailInput.value, passwordInput.value);

    if (nextResult.outcome === 'missing') {
      const firstMissingInput = nextResult.emailMissing ? emailInput : passwordInput;
      const alreadyFocused = firstMissingInput.ownerDocument.activeElement === firstMissingInput;
      const alreadyInvalid = nextResult.emailMissing ? emailMissing : passwordMissing;
      const requiredMessage = nextResult.emailMissing ? emailRequiredMessage : passwordRequiredMessage;

      flushSync(() => {
        setResult(nextResult);
        setRequiredAnnouncement(alreadyFocused && !alreadyInvalid ? requiredMessage : '');
      });
      if (!alreadyFocused) {
        firstMissingInput.focus();
      }
      return;
    }

    setResult(nextResult);
    setRequiredAnnouncement('');
  }

  function clearFeedbackOnEdit(missingFlag, isMissing) {
    setRequiredAnnouncement('');
    setResult((current) => ({
      ...current,
      [missingFlag]: current[missingFlag] && isMissing,
      outcome: null,
    }));
  }

  return (
    <div className="login-shell" data-theme={isDark ? 'dark' : 'light'}>
      <header className="login-topbar">
        <div className="login-brand">
          <span className="brand-mark"><Icon name="lock" /></span>
          <span>Login prototype</span>
        </div>
        <button
          className="theme-control"
          type="button"
          aria-pressed={isDark}
          aria-label={themeLabel}
          title={themeLabel}
          onClick={() => setIsDark((currentTheme) => !currentTheme)}
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
        </button>
      </header>

      <p className="welcome-banner">WELCOME TO CDW</p>

      <main className="login-sheet">
        <Cover />
        <section className="sign-in-panel" aria-labelledby={headingId}>
          <div className="sign-in-content">
            <p className="eyebrow">Demo access</p>
            <h1 id={headingId}>Sign in</h1>
            <p className="sign-in-description">Use the shared demo credentials below.</p>

            <form className="sign-in-form" noValidate autoComplete="off" onSubmit={handleSubmit}>
              <div className="sign-in-field">
                <label htmlFor={emailId}>Email</label>
                <input
                  id={emailId}
                  ref={emailRef}
                  type="email"
                  placeholder="name@example.test"
                  spellCheck={false}
                  autoCapitalize="off"
                  aria-invalid={emailMissing || undefined}
                  aria-describedby={emailMissing ? emailErrorId : undefined}
                  onChange={(event) => clearFeedbackOnEdit(
                    'emailMissing', isEmailMissing(event.currentTarget.value),
                  )}
                  required
                />
                {emailMissing && (
                  <p id={emailErrorId} className="sign-in-error">{emailRequiredMessage}</p>
                )}
              </div>
              <div className="sign-in-field">
                <label htmlFor={passwordId}>Password</label>
                <input
                  id={passwordId}
                  ref={passwordRef}
                  type="password"
                  aria-invalid={passwordMissing || undefined}
                  aria-describedby={passwordMissing ? passwordErrorId : undefined}
                  onChange={(event) => clearFeedbackOnEdit(
                    'passwordMissing', event.currentTarget.value === '',
                  )}
                  required
                />
                {passwordMissing && (
                  <p id={passwordErrorId} className="sign-in-error">{passwordRequiredMessage}</p>
                )}
              </div>
              <button className="sign-in-submit" type="submit">
                Sign in <Icon name="arrow" />
              </button>
              <div className="sign-in-announcement" aria-live="polite" aria-atomic="true">
                {requiredAnnouncement}
              </div>
            </form>
            <div className="sign-in-feedback" role="status" aria-atomic="true">
              {feedback && (
                <p className={`sign-in-notice sign-in-notice--${outcome}`}>
                  <Icon name={feedback.icon} />
                  <span>{feedback.text}</span>
                </p>
              )}
            </div>
            <CredentialCard />
          </div>
        </section>
      </main>

      <footer className="login-footer">
        <Icon name="shield" />
        <p>Prototype only. Entered credentials are not sent or stored.</p>
      </footer>
    </div>
  );
}

export default LoginPage;
