const { expect, test } = require('@jest/globals');
const { flushSync } = require('react-dom');

/** FEAT-001 TASK-001 AC-001: The React entry mounts the sign-in preview. */
test('mounts the sign-in heading into the preview root', () => {
  const { document } = globalThis;
  const container = document.createElement('div');
  container.id = 'root';
  document.body.append(container);

  flushSync(() => {
    require('./main.jsx');
  });

  expect(container.querySelector('main h1')?.textContent).toBe('Sign in');
});
