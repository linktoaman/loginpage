# Login prototype: hosted review release checklist

**Sharing status: blocked.** Share only internally, with the reviewer group, after all gates
pass for the same candidate. Label the handoff **Login prototype** and state that demo
success neither signs anyone into the company nor grants reviewer access.

For each result, record the candidate commit/build ID, deployment ID, date, verifier and
restricted evidence location. Use **Pass** for observed passing results, **Fail** for observed
failures and **Pending** for missing decisions or checks not performed. Local smoke results
are not hosted evidence. Never record entered values, identity tokens or session contents.
See the [ARD](ard.md) and [PRD](prd.md) for the source criteria.

## 1. Confirm the review setup

| Decision | Owner | Record |
| --- | --- | --- |
| ARC-OQ-001: ARD metadata and named approvers | Solution Architect | Pending |
| ARC-OQ-002: managed Python platform, HTTPS review URL, reviewer group, gateway and identity owners/protocol, origin restriction mechanism and known origin routes | Hosting Platform Owner | Pending |
| ARC-OQ-003: repository paths and deployed page/asset paths | Engineering Lead | Local: `frontend/`, `backend/`, `/`, `/assets/*`; hosted confirmation pending |
| ARC-OQ-004: browser and exact version, device/OS and recording setup | Review Test Lead | Pending |
| ARC-OQ-005: confirm the displayed demo-only pair before the walkthrough | Product Owner | Pending; do not copy the pair into evidence |
| ARC-OQ-006: dependency scanner, SBOM tooling/format and severity mapping | Security Reviewer | Pending |

## 2. Run locally and package the candidate

From the repository root, install the locked frontend dependencies and start Vite:

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open the loopback URL printed by Vite. Stop it with Ctrl+C. For automated coverage and
packaging, run from `frontend/`:

```sh
npm test
npm run build
```

In a separate shell from the repository root, set up the backend, run its suite and start
FastAPI with the generated frontend build:

```sh
cd backend
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest
uvicorn api.main:app --host 127.0.0.1 --port 8000
```

For a local static smoke check, open `http://127.0.0.1:8000/` and use the HTML, asset and
missing-file checks in section 3 without the gateway steps. `GET /api/health` is preview
infrastructure only and returns `200` with `{"status":"ok"}`. Stop Uvicorn with Ctrl+C.
Build and startup are preparation, not a separate lint/build release gate.

Deploy via the team's existing managed Python platform process using the settings resolved
in section 1. Preserve the sibling layout in the deployment package: include `backend/api/`,
`backend/requirements.txt` and the entire `frontend/dist/` tree, including `index.html` and
`assets/`. Install from `backend/requirements.txt`; set the working directory to `backend/`
and the startup target to `uvicorn api.main:app` with platform-approved bind settings.
Route the confirmed page and asset paths through the team-managed HTTPS gateway. Keep
platform secrets out of the bundle. The gateway and company identity integration own sign-in
and reviewer-group denial; neither a public origin nor prototype-managed identity is a
substitute. Confirm origin restrictions with the Hosting Platform Owner before deployment.
Record the deployment ID and retain the resolved backend dependency inventory for that
deployment as described in section 6.

**Local evidence, December 1, 2026 (source `09077fd`):** Vite `GET /` returned `200`
`text/html`. `npm run build` succeeded. Uvicorn served `GET /` as `200` `text/html`,
`/assets/index-RZ9gqXD1.js` as `200` `text/javascript`, and
`/assets/index-Dx7qp_PK.css` as `200` `text/css`. The missing asset returned `404`;
`GET /api/health` returned `200` with the expected body. These were loopback HTTP checks.

## 3. Verify the hosted static and access contract

Use the deployed candidate and the confirmed URLs. In a fresh browser profile, open
DevTools Network before sign-in and disable its cache. Sign in through the gateway with a
company account in the reviewer group. Inventory every asset referenced or loaded by the
page, then use those exact URLs for the direct-asset checks. Use separate clean profiles
for the signed-out visitor and signed-in nonmember so neither inherits the member's cache
or session. Record each URL/path, access state, HTTP status, content type and whether the
response actually contained prototype bytes. A gateway sign-in page after a redirect is
not a successful prototype response.

| Check | Expected result | Hosted record |
| --- | --- | --- |
| Reviewer member: open the page and fetch all referenced/loaded assets | Page renders; HTML is `200` with `text/html`; each asset is `200` with the appropriate MIME type (e.g., JavaScript or `text/css`), not gateway HTML. | Pending |
| Reviewer member: `GET` a nonexistent file under the asset path | `404`, not a fallback page or a cached asset response. | Pending |
| Signed-out: request the page and each asset directly | Gateway sign-in or denial; no prototype HTML or asset bytes. | Pending |
| Signed-in nonmember: request the page and each asset directly | Gateway denies access; no prototype HTML or asset bytes. | Pending |
| Direct origin and any alternate exposed routes | With the Hosting Platform Owner, inventory service URLs, aliases and alternate routes, and confirm the configured restriction. From an approved client outside the gateway path, request the page and each asset at every applicable route. No direct prototype bytes; if redirected through the gateway, confirm it still denies unauthorized access. Record each route and observed result or owner evidence that no direct route exists. | Pending |
| No demo submission API | Review the candidate FastAPI routes and deployed route configuration for any demo submission or session endpoint. Confirm the submissions in sections 4–5 generate no requests. The preview health endpoint is not a submission API. | Pending |

The checked-in FastAPI app declares only page, asset and health routes by default. This
source observation does not verify deployed routes or gateway behavior.

## 4. Walk through all demo cases

Use the authorized hosted page and the confirmed displayed pair. For a mismatch, change
only the specified field to a synthetic value. Check the exact browser URL (path, query
and fragment) before and after every submit, including retries; it must never change.

| Case | Expected feedback | Result |
| --- | --- | --- |
| Both values from the displayed pair | Demo success | Pending |
| Wrong email, displayed password | Incorrect email or password; no success | Pending |
| Displayed email, wrong password | Incorrect email or password; no success | Pending |
| Blank email, displayed password | Email required only; no success | Pending |
| Displayed email, blank password | Password required only; no success | Pending |
| Both fields blank | Both required messages; no success | Pending |
| Establish success again, then submit a mismatch | Mismatch replaces success; no stale success | Pending |
| Establish success again, then submit with a missing field | Required feedback replaces success; no stale success | Pending |

**KPI-001:** Pending (baseline unknown per PRD OQ-001; target **3 of 3**). Count success,
mismatch and missing as three categories. Count each category only if all its case and
retry rows pass, including URL stability. Record the measured count here.

**Automated coverage:** Jest and pytest are **Pending** (not run in the builder). For the
release candidate, record commands, test counts, exit statuses and evidence locations for
both suites; both must pass. There is no coverage-percentage threshold.

## 5. Verify privacy and measure feedback

1. Use the designated browser/device. Record exact browser/OS versions, device, tool and
   recording settings, including throttling, and how paints were correlated with feedback.
   Disable extensions and autofill/password saving for the measurement profile.
2. Once the page and assets finish loading, record a baseline in the browser Network and
   Storage/Application panels. Preserve the network log across navigations; observe all
   request types. For every case and retry in section 4, verify **zero submit-triggered
   requests** and that no traffic while entering or submitting bears entered values (URL,
   headers, payload or frames). Inspect storage changes during each case and compare to the
   baseline: no application writes to cookies, local storage, session storage or IndexedDB.
   Distinguish existing gateway state from app state; do not record its contents.
3. Reload the page after the scenarios and verify both fields are empty and prior feedback
   is not restored. Deliberate reload traffic is not submission traffic. Record per-case
   observations and the reload verdict, not input values or raw storage dumps.
4. In the browser Performance panel, record each outcome on the loaded page. Locate the
   form `submit` event, not the preceding click, and the first painted frame showing the
   corresponding feedback. Correlate the feedback update with the trace's paint and frame
   timeline. Subtract the submit timestamp from the feedback paint timestamp; handler
   duration or DOM update time alone is not a paint measurement. If the feedback paint
   cannot be identified, leave the timing pending and repeat with a suitable setup. Disable
   screenshot/filmstrip capture if it could include entered values. Keep only sanitized
   trace excerpts or timestamp notes; never retain input-bearing screenshots, traces or HARs.

| Check | Passing condition | Evidence/result |
| --- | --- | --- |
| Privacy, every case and retry | Zero submission requests, no entered values in traffic, no app writes to the four storage types, no values restored on reload | Pending |
| Success paint | Submit to first success feedback paint ≤ 200 ms | Pending; no measurement |
| Mismatch paint | Submit to first incorrect-credentials feedback paint ≤ 200 ms | Pending; no measurement |
| Missing paint | Submit to first required-field feedback paint ≤ 200 ms | Pending; no measurement |

## 6. Scan dependencies and generate SBOMs

After the Security Reviewer selects tools, scan the exact candidate dependency sets. Use
the frontend lockfile resolution, including build/test and transitive dependencies, for both
the frontend scan and SBOM.

For the backend, obtain the installed package inventory from the managed platform for the
candidate deployment. Use the platform's inventory export or, with the Hosting Platform
Owner's approval, run `python -m pip list --format=json` using the deployed app's Python
environment. Keep the inventory, including exact versions of transitive packages, with the
deployment ID in the restricted evidence location. Use that inventory for both the scan
and SBOM. If either tool requires a separate environment, compare its input inventory with
the deployed inventory and record that the complete set of normalized package names and
exact versions matches, with no missing or extra packages. Installing from the same
`backend/requirements.txt` is not evidence of a match because it uses version ranges.
Leave the backend gate pending if the deployment inventory is unavailable or either tool's
input cannot be confirmed to match it.

An SBOM is not a vulnerability scan, and source-code scans are not dependency scans. Record
exact tool versions, commands, inputs, completion status, report formats, results and
restricted artifact locations for each stack. Record High and Critical counts, finding
dispositions and any reruns after remediation. Any unresolved High or Critical finding,
incomplete scan, or missing SBOM blocks sharing.

| Set | Candidate inventory evidence | Dependency scan: tool/version, format, result, artifact | SBOM: tool/version, format, coverage, artifact |
| --- | --- | --- | --- |
| Frontend | Pending; record candidate lockfile revision | Pending; no report | Pending; no SBOM |
| Backend | Pending; record deployment ID, inventory location and match evidence for both tools | Pending; no report | Pending; no SBOM |

Share only when hosted access and static checks pass, both automated suites pass, the
walkthrough records 3 of 3 with clean retries, privacy passes, each timing is within 200 ms,
and the dependency scans and SBOMs are complete with no unresolved High or Critical
findings. Record approval and internal handoff for the candidate with the named approvers.
