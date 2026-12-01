# Login Playwright evidence

Run from this folder with `npm ci`, `npx playwright install chromium`, then `npm test`.
The harness starts the project's built React preview on FastAPI; Node.js must satisfy
the frontend's Vite dependency, and Python 3 must provide `venv`. The preview build
and Python environment live under `.tmp/`. The app does not need a database; each
submission uses the approved fixture through the visible form.

FAC-008 through FAC-010 need external prerequisites. Set `LOGIN_REVIEW_EVIDENCE`
to a path to the real candidate's JSON manifest. The fields are defined in
`support/review.ts`. Do not commit the manifest or gateway storage-state files;
they belong in restricted locations. Missing prerequisites yield skipped tests,
not passing evidence.

- **Hosting:** Supply the owner-confirmed HTTPS URL and complete deployed asset
  inventory with media types, missing-file URL, and deployed route inventory.
  `alternates` lists owner-confirmed alternate page URLs and the corresponding
  asset URLs in the same order as `assets`; use an empty array only when the owner
  confirms there are none. List approved identity challenge and denial redirect URLs
  in `deniedRedirectUrls` (matched by origin and path). Supply real cookie-backed
  reviewer and nonmember Playwright storage states. The confirmed HTTPS identity
  probe must return a JSON subject and a groups array for an authenticated account;
  provide their key paths (arrays of keys) and the approved reviewer group name.
- **Timing:** Supply the review lead's Chromium version, operating system platform,
  architecture, device, viewport, scale factor and runner designation. Set
  `LOGIN_TIMING_RUNNER` on that actual runner to the designation. The test records
  the capture-phase submit timestamp and Chromium Element Timing render timestamps
  for the rendered feedback text, then attaches the six measurements (no input
  values). If the device or browser cannot produce a render timestamp, do not use a
  DOM-update time as proof of paint; repeat with a suitable recording setup.
- **Release:** Supply real candidate evidence with nonempty artifact references,
  not example results. Manual result keys are `success`, `incorrect-credentials`
  and `missing-fields`; logic result keys are the six submission IDs; verification
  keys are `hosted-access`, `privacy` and `feedback-timing`. Record the selected
  security tools and exact frontend and deployed backend inventories. The scan and
  SBOM summaries must refer to those same inventories. The tests verify the recorded
  verdicts; they do not perform a walkthrough, scan dependencies or generate an SBOM.

Default Playwright artifacts can contain the public demo values. Keep the harness
artifacts restricted; do not include raw input-bearing artifacts in shared review evidence.
