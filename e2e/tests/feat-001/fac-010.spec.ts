import { expect, test } from '@playwright/test';
import { reviewEvidence } from '../../support/review';

const metadata = { tag: ['@FEAT-001', '@FAC-010'] };
type Release = NonNullable<ReturnType<typeof reviewEvidence>['release']>;

test('Release evidence confirms the walkthrough and behavioral checks before sharing', metadata, async () => {
  let release: Release;
  await test.step('Given the product owner has confirmed the demo credentials for the walkthrough', async () => {
    const evidence = reviewEvidence().release;
    test.skip(!evidence?.productOwnerApproval, 'Product Owner confirmation for this release candidate is required.');
    release = evidence!;
  });
  await test.step('And the release candidate is being reviewed before internal sharing', async () => {
    test.skip(!release.candidate || !release.reviewingBeforeSharing, 'A release candidate under pre-sharing review is required.');
  });
  await test.step('When the review team checks the walkthrough results and verification evidence for that candidate', async () => {
    test.skip(!release.manual || !release.logic || !release.verification, 'The candidate walkthrough and verification records are required.');
  });
  await test.step('Then the manual walkthrough records 3 of 3 outcomes passing: success, incorrect credentials and missing fields', async () => {
    expect(Object.keys(release.manual!).sort()).toEqual(['incorrect-credentials', 'missing-fields', 'success']);
    for (const [name, proof] of Object.entries(release.manual!)) {
      expect(proof.status, name).toBe('pass');
      expect(proof.artifact.trim(), name).not.toBe('');
    }
  });
  await test.step('And passing automated logic tests cover success, both mismatch directions and all three missing-field combinations', async () => {
    for (const id of ['demo-match', 'wrong-email', 'wrong-password', 'email-missing', 'password-missing', 'both-missing']) {
      expect(release.logic![id], id).toEqual(expect.objectContaining({ status: 'pass', artifact: expect.stringMatching(/\S/) }));
    }
  });
  await test.step('And the hosted access, privacy and feedback timing checks are recorded as passing', async () => {
    for (const id of ['hosted-access', 'privacy', 'feedback-timing']) {
      expect(release.verification![id], id).toEqual(expect.objectContaining({ status: 'pass', artifact: expect.stringMatching(/\S/) }));
    }
  });
});

test('Release evidence confirms dependency scans and the SBOM before sharing', metadata, async () => {
  let release: Release;
  await test.step('Given the security reviewer has selected the dependency scanner and SBOM tooling and format', async () => {
    const evidence = reviewEvidence().release;
    test.skip(!evidence?.securityApproval?.artifact || !evidence.securityApproval.scanner
      || !evidence.securityApproval.sbomTool || !evidence.securityApproval.sbomFormat, 'The Security Reviewer’s recorded tool selection is required.');
    release = evidence!;
  });
  await test.step('And the frontend and backend dependency inventories are confirmed for the release candidate', async () => {
    test.skip(!release.candidate || !release.dependencies?.frontend?.inventory || !release.dependencies?.backend?.inventory,
      'Confirmed candidate frontend and deployed backend dependency inventories are required.');
  });
  await test.step("When the security reviewer checks the candidate's scan and SBOM evidence", async () => {
    test.skip(!Object.values(release.dependencies!).every(set => set.scan?.artifact && set.sbom?.artifact), 'Scan and SBOM reports for both dependency sets are required.');
  });
  await test.step('Then completed dependency scans cover both dependency sets with no unresolved High or Critical findings', async () => {
    for (const [name, set] of Object.entries(release.dependencies!)) {
      expect(set.scan, name).toEqual(expect.objectContaining({ status: 'pass', scanner: release.securityApproval!.scanner,
        inventory: set.inventory, unresolvedHigh: 0, unresolvedCritical: 0 }));
    }
  });
  await test.step('And the software bill of materials represents both dependency sets', async () => {
    for (const [name, set] of Object.entries(release.dependencies!)) {
      expect(set.sbom, name).toEqual(expect.objectContaining({ status: 'pass', tool: release.securityApproval!.sbomTool,
        format: release.securityApproval!.sbomFormat, inventory: set.inventory }));
    }
  });
});
