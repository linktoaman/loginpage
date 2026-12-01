# Architecture Requirements Document (ARD)

## Document Metadata

- **Product/Application:** Login Page Prototype
- **Document ID:** ARD-LOGIN
- **Version:** TBD (ARC-OQ-001)
- **Status:** Draft
- **Architecture Owner:** TBD (ARC-OQ-001)
- **Contributors:** TBD (ARC-OQ-001)
- **Last Updated:** TBD (ARC-OQ-001)
- **Reference PRD:** `PRD.md` (PRD-LOGIN)

---

## 1. Architecture Summary

FastAPI serves one React login page at a team-managed HTTPS review URL. The hosting gateway requires company sign-in and limits access to an internal reviewer group. That gateway sign-in is separate from the login being reviewed: React compares inputs with the displayed demo credentials entirely in the browser, shows feedback on the same page, and creates no authenticated session. The prototype has no login API, database, or post-login destination. FEAT-001 is the only feature and maps to one specification: `specs/FEAT-001-login.spec.md`.

## 2. Architecture Drivers

- PRD-FR-001 — Show one login form with required email and password fields, a sign-in control, and one visible shared demo credential pair.
- PRD-FR-002 — Show success, incorrect-credentials feedback, or required-field feedback on the same page.
- PRD-NFR-001 — Never transmit or persist values entered into the demo form.
- CON-001 — Deliver one login feature with one specification.
- CON-002 — Simulate login entirely in the browser.
- CON-003 — Share once ready for review; no fixed deadline.

## 3. Architecture Principles

1. Keep real reviewer access control separate from simulated sign-in.
2. Keep demo input handling local to the page and avoid adding a backend or data store for it.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.

## 4. System Context

### 4.1 Actors

- **Internal reviewer (PERSONA-001):** Signs in through the company gateway, then uses the displayed demo credentials to walk through the prototype.
- **Team hosting operator:** Manages the review URL, gateway access, and FastAPI deployment on the team's existing platform.

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Hosting access gateway | Protects the page and its assets and permits only members of the internal reviewer group | HTTPS browser entry point and request forwarding to FastAPI | Team's managed hosting operator; named owner TBD (ARC-OQ-002) |
| EXT-002 | Company identity service | Supplies company sign-in and group membership to the gateway | Existing gateway identity integration; provider and protocol TBD (ARC-OQ-002) | Company identity administrator; named owner TBD (ARC-OQ-002) |

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React | Use the repository-supported React stack | Renders the prototype and evaluates demo inputs locally. |
| Backend | FastAPI | Use the repository-supported FastAPI stack | Serves the React build; exposes no login API. |
| Data | Static demo pair in the React build; transient browser state | No database, persistent browser storage, or application session | The walkthrough needs one known pair and does not need account records. |
| Hosting | Team's existing managed Python hosting platform | Team-managed HTTPS review URL behind the company sign-in gateway; platform and URL TBD (ARC-OQ-002) | Reuses the team's hosting and reviewer access controls. |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — React Login Page

- **Responsibility:** Display the form and demo pair, check submitted values, and show only the current outcome without navigation.
- **Inputs:** Embedded demo pair, browser input values, and a submit action.
- **Outputs:** A success message, an incorrect-credentials message, or required-field feedback for each missing input.
- **Dependencies:** React and initial delivery by COMP-002; no runtime service dependency for submission.
- **Repository Area:** TBD (ARC-OQ-003).

#### COMP-002 — FastAPI Static Host

- **Responsibility:** Serve the built page and its static assets; do not receive or process form submissions.
- **Inputs:** Page and asset requests admitted by EXT-001; the React build artifact.
- **Outputs:** HTML and referenced static assets, or an HTTP error for missing files.
- **Dependencies:** React build artifact and the managed Python hosting platform behind EXT-001.
- **Repository Area:** TBD (ARC-OQ-003).

### 6.2 Data Flow

1. The reviewer opens the HTTPS review URL. EXT-001 uses EXT-002 for company sign-in and checks reviewer-group membership before forwarding page and asset requests to COMP-002.
2. COMP-002 returns the React page and assets. COMP-001 displays the form and the shared demo-only pair.
3. On submission, COMP-001 handles missing inputs first. When both are present, it compares them with the displayed pair. Matching values show success without a redirect; nonmatching values show incorrect-credentials feedback. Both failure outcomes replace any previous success message.
4. Each submission stays in browser memory. It sends no request, writes no entered values to storage, and creates no authenticated session.

## 7. Architecture Decisions

### ARD-DEC-001 — Simulate Login in React

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-NFR-001

**Decision**

Use one React page with one displayed demo-only credential pair. Compare form input locally and render all three outcomes on the same page. Keep entered values transient; do not create a post-login destination or a session.

**Rationale**

Reviewers need to assess sign-in interactions, not authenticate to the prototype through the demo form.

**Consequences**

- The demo pair is visible and must not be treated as a secret or reused for real access.
- The prototype cannot validate production identity behavior or real account credentials.

**Alternatives Considered**

- A demo authentication service was not selected because the approved flow requires browser-only checks without sending entered credentials.
- A separate success screen was not selected because reviewers want feedback on the same page.

### ARD-DEC-002 — Serve the Prototype Through a Company-Gated HTTPS URL

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-NFR-001

**Decision**

Deploy FastAPI to the team's existing managed Python platform. Serve the React build through the hosting gateway at a team-managed HTTPS URL. Require company sign-in and internal reviewer group membership for the page and assets. FastAPI exposes no login API.

**Rationale**

The gateway controls access to the review artifact without giving the simulated form any role in authentication or authorization.

**Consequences**

- Review access depends on the hosting platform, gateway, and company identity service.
- The demo login still runs locally after the page and its assets load.

**Alternatives Considered**

- Local per-reviewer hosting was not selected; the team chose a shared HTTPS review URL.
- Network-only access was not selected; the team chose company identity and reviewer-group authorization.

### ARD-DEC-003 — Gate Sharing on Behavior, Privacy, Performance, and Dependencies

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-NFR-001

**Decision**

Require scenario-based automated login tests, a manual walkthrough, hosted delivery and access verification, the agreed performance and privacy checks, dependency scans, and an SBOM. No repository-wide coverage percentage or separate build/lint gate is required. No project-specific provisioning, rollback, or operational visibility requirements apply.

**Rationale**

The checks establish that reviewers can reach the prototype and assess the agreed login states while keeping the review process proportionate to a single page.

**Consequences**

- The React build is a deployment input, not an additional standalone build gate.
- The team needs a designated review browser to verify the timing target (ARC-OQ-004).

**Alternatives Considered**

- Manual testing alone was not selected because each login outcome and missing-field combination must have automated coverage.
- A Critical-only security gate was not selected because both High and Critical findings must block sharing.

## 8. API and Integration Architecture

### ARD-API-001 — Static Page and Asset Delivery

- **Type:** File over HTTPS
- **Operation/Topic:** `GET` for the review entry URL and the static asset URLs referenced by its HTML. Exact URL and route paths are TBD (ARC-OQ-002, ARC-OQ-003).
- **Provider:** COMP-002 through EXT-001.
- **Consumers:** Internal reviewers' browsers running COMP-001.
- **Authentication:** Company sign-in and reviewer-group authorization at EXT-001; demo inputs play no part.
- **Versioning:** Page and assets travel together as a React build artifact. No application API versioning applies.

**Request/Input Contract**

Page and asset requests fetch files without a request body. The application does not place form values in URLs, headers, or request bodies. There is no credential submission endpoint.

**Response/Output Contract**

Authorized page requests return HTML, and authorized asset requests return the referenced build files with suitable content types. No request returns a demo authentication token or session.

**Error Handling**

The gateway applies its existing sign-in or denial behavior when access is not established. Missing static files return HTTP 404. Static `GET` requests are idempotent. The prototype implements no application retry policy or simulated service-error state.

## 9. Data Architecture

### DATA-001 — Shared Demo Credential Pair

- **Purpose:** Give reviewers a visible, known match for the success scenario.
- **System of Record:** The configured demo pair in the React build source; exact values TBD (ARC-OQ-005).
- **Classification:** Internal (assumption); intentionally visible to reviewers and not a real secret.
- **Retention:** Included in the source and delivered build; no separate runtime store or project-specific retention period.
- **Key Relationships:** COMP-001 displays and compares this pair; neither EXT-001 nor EXT-002 uses it.

### DATA-002 — Entered Form Values

- **Purpose:** Evaluate the current demo form submission locally.
- **System of Record:** None; values are transient in the active page.
- **Classification:** Restricted handling (assumption), since someone could type real credentials despite the prototype's purpose.
- **Retention:** In memory only while handling and displaying the active form. The application does not transmit, persist, or recover the values after the page is closed or reloaded.
- **Key Relationships:** COMP-001 compares the values with DATA-001; no server component or external system receives them.

### DATA-003 — Company Identity and Reviewer Membership

- **Purpose:** Admit only authorized internal reviewers to the hosted prototype.
- **System of Record:** EXT-002; EXT-001 enforces access using the existing identity integration.
- **Classification:** Internal (assumption), subject to the company's existing identity classification policy.
- **Retention:** Governed by the existing identity and gateway policies; no application copy or new retention requirement.
- **Key Relationships:** Used by EXT-001 to authorize access; not used by COMP-001 to check demo inputs.

### Data Migration

- **Required:** No.
- **Approach:** Not applicable. The prototype has no application accounts, sessions, or stored form records.

## 10. Security Architecture

### ARD-SEC-001 — Keep Demo Inputs in the Browser

- **Related Requirements:** PRD-NFR-001

The implementation must:

- Evaluate submissions locally and keep entered email and password values transient.

The implementation must not:

- Transmit demo form values, including through native form submission, URLs, logs, analytics, or error reporting.
- Persist entered values in cookies, local storage, session storage, IndexedDB, or any application data store.
- Use demo input or demo success to grant access, set authentication cookies, or issue tokens.

### ARD-SEC-002 — Enforce Reviewer Access at the Gateway

- **Related Requirements:** PRD-FR-001, PRD-NFR-001

The implementation must:

- Serve the hosted page and assets over the team-managed HTTPS review URL, with company sign-in and reviewer-group authorization enforced by EXT-001.
- Prevent alternate origin access from bypassing the gateway restriction. The platform-specific enforcement mechanism is TBD (ARC-OQ-002).

The implementation must not:

- Place real identity credentials or gateway secrets in the React build or use the shared demo pair for actual access control.

### ARD-SEC-003 — Review Dependency Findings Before Sharing

- **Related Requirements:** PRD-NFR-001

The implementation must:

- Scan React and FastAPI dependency sets, generate an SBOM for both, and block sharing if the scans report High or Critical findings.

The implementation must not:

- Treat SBOM generation as a substitute for dependency scanning or share with unresolved blocking findings.

### Security Controls

- **Authentication:** Existing company sign-in at the gateway; demo sign-in is a browser simulation.
- **Authorization:** Internal reviewer group at the gateway, covering both the page and its assets.
- **Secrets Management:** No prototype authentication secrets. Any credentials required by the existing gateway or identity integration remain platform-managed and outside the frontend bundle.
- **Encryption:** HTTPS for reviewer-facing traffic. The application does not persist entered credentials, so no application at-rest credential encryption control applies. Existing platform policies govern platform-managed data.
- **Audit Logging:** No project-specific audit logging requirement. The application does not record form inputs or demo submission events in audit logs.
- **Dependency/CVE Scanning:** Scan frontend and backend dependencies before sharing; High and Critical findings block sharing (ARD-SEC-003).
- **SBOM:** Required for the frontend and backend dependency sets. Tool and format are TBD (ARC-OQ-006).

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Hosted Page Delivery

- **Target:** The designated internal reviewer can load the page and all referenced assets from the HTTPS review URL.
- **Validation Method:** Sign in as an authorized reviewer, open the hosted URL, and verify that the form renders and its assets load without errors.

### ARD-OPS-002 — Local Login Feedback

- **Target:** All three agreed login outcomes work without a submission-triggered server request. Each result appears within 200 ms of submission on the designated review browser.
- **Validation Method:** After loading the page, use the browser network panel and a browser performance recording during the manual walkthrough. For each outcome, verify no submission-triggered request and measure from the submit event to the first paint showing the corresponding feedback. Browser and test setup are TBD (ARC-OQ-004).

### ARD-OPS-003 — Scalability Scope

- **Target:** No separate throughput, concurrency, or uptime target was agreed for this internal prototype.
- **Validation Method:** Not applicable; the release checks are limited to the hosted delivery and interaction targets above.

## 12. Observability

- **Logging:** No project-specific application or gateway logging requirement (ARD-DEC-003).
- **Metrics:** No runtime metrics requirement. The 200 ms feedback target is checked before sharing, not monitored in production.
- **Tracing:** Not required.
- **Alerting:** Not required.
- **Sensitive Data Restrictions:** Do not log, trace, or collect entered form values. Platform logs, if present, cannot receive demo submissions because the form sends no requests (ARD-SEC-001).

## 13. Deployment Architecture

- **Environments:** Hosted internal review target on the team's managed Python platform. No additional environment or provisioning standard is required (ARD-DEC-003).
- **Deployment Model:** FastAPI serves the React build behind the team-managed HTTPS gateway (ARD-DEC-002).
- **Configuration Management:** Review URL and group settings belong to the hosting gateway; the demo pair belongs to the React build. No separate project configuration management process is required.
- **Rollback:** No project-specific rollback requirement (ARD-DEC-003).
- **Infrastructure as Code:** Not required (ARD-DEC-003).

## 14. Testing Architecture

Required test levels:

- **Unit tests:** Automated browser-side logic tests cover the matching pair, a nonmatching email with the demo password, a nonmatching password with the demo email, and all missing-field combinations: email only missing, password only missing, and both missing.
- **Integration tests:** Verify that the gateway routes authorized page and asset requests to FastAPI and that unauthorized reviewers cannot access those files, including through any exposed origin route.
- **Contract tests:** Verify ARD-API-001 through the hosted delivery checks: expected HTML and asset responses, missing-file handling, and no demo submission API. No separate automated contract suite is required.
- **End-to-end tests:** Manually verify that the visible demo pair can be submitted, that all three outcomes show the right feedback on the same page, and that an unsuccessful submission clears prior success feedback. All three agreed outcomes must pass before sharing.
- **Security tests:** Inspect the browser network panel and storage for all scenarios. Confirm no entered value is transmitted or written to cookies, local storage, session storage, or IndexedDB. Verify reviewer-group enforcement, scan both dependency sets, and confirm the SBOM is available.
- **Performance tests:** Record each outcome on the designated browser and verify ARD-OPS-002, including the 200 ms limit and absence of a submission-triggered request.

Minimum quality expectations:

- **Coverage Threshold:** Automated coverage of every agreed outcome and each missing-field combination. No repository-wide percentage threshold.
- **Blocking Security Severity:** High and Critical dependency findings. Generate the frontend and backend SBOM before sharing.
- **Required Build/Lint Checks:** No separate build or lint checks are required as release gates. The deployed page and its assets still have to pass the hosted delivery check.

## 15. Architecture Constraints

- ARC-CON-001 — Use React for the frontend and FastAPI for serving the frontend build, as specified in Section 5.
- ARC-CON-002 — Deliver only FEAT-001, Login, with one specification. Exclude production authentication, real accounts, registration, password recovery, post-login destinations, and simulated service errors (CON-001).
- ARC-CON-003 — Do not send or persist entered form values or add a login API, datastore, or application authentication session (CON-002, PRD-NFR-001).
- ARC-CON-004 — Host on the team's existing managed Python platform and restrict the team-managed HTTPS review URL to the internal reviewer group via company sign-in.
- ARC-CON-005 — Share when the agreed checks pass; there is no fixed deadline (CON-003).
- ARC-CON-006 — Scan both dependency sets, block High and Critical findings, and generate an SBOM before sharing.

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | Reviewers could mistake simulated sign-in for production authentication. | The demo pair or success message could be misinterpreted as granting access. | Label the shared pair as demo-only, identify the artifact as a prototype in the handoff, and keep gateway authentication independent. |
| ARC-RISK-002 | A public origin route could bypass the gateway. | People outside the reviewer group could see the prototype. | Check page, asset, and alternate origin access before sharing (ARD-SEC-002). |
| ARC-RISK-003 | Browser or device differences can affect the 200 ms result. | A timing result may not be reproducible without a documented test setup. | Designate the browser and record the device and measurement setup used for the walkthrough (ARC-OQ-004). |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | What are the ARD version, last-updated date, architecture owner, contributors, and named approvers? Approval dates will be recorded on decision. | Solution Architect | Open | TBD |
| ARC-OQ-002 | What are the specific platform, review URL, gateway owner, identity service owner and protocol, reviewer group, and origin restriction mechanism? | Hosting Platform Owner | Open | TBD; resolve before hosted access verification |
| ARC-OQ-003 | Which repository paths contain the React and FastAPI components, and what URL paths will serve the page and assets? | Engineering Lead | Open | TBD; resolve during implementation |
| ARC-OQ-004 | Which browser version and device will be used to validate the 200 ms target? | Review Test Lead | Open | TBD; resolve before the performance walkthrough |
| ARC-OQ-005 | What exact demo-only email and password pair will the page display? | Product Owner | Open | TBD; resolve before the walkthrough (PRD assumption ASM-001) |
| ARC-OQ-006 | Which dependency scanner and SBOM tool and format will the team use? | Security Reviewer | Open | TBD; resolve before dependency verification |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 | COMP-001, COMP-002 | ARD-DEC-001, ARD-DEC-002, ARD-DEC-003 | ARD-API-001 | ARD-SEC-001, ARD-SEC-002, ARD-SEC-003 |

## 19. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Solution Architect | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Security Reviewer | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Engineering Lead | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |