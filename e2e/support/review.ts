import { readFileSync } from 'node:fs';

type Proof = { status: 'pass' | 'fail' | 'pending'; artifact: string };
type DependencyProof = {
  inventory: string;
  scan: Proof & { scanner: string; inventory: string; unresolvedHigh: number; unresolvedCritical: number };
  sbom: Proof & { tool: string; format: string; inventory: string };
};

export type ReviewEvidence = {
  hosting?: {
    confirmedBy: string;
    pageUrl: string;
    assets: { url: string; contentType: string }[];
    alternates: { pageUrl: string; assetUrls: string[] }[];
    deniedRedirectUrls: string[];
    reviewerState: string;
    nonmemberState: string;
    identity: { url: string; subjectPath: string[]; groupsPath: string[]; reviewerGroup: string };
    missingAssetUrl: string;
    routeInventory: { artifact: string; routes: { method: string; path: string; purpose: string; acceptsDemoCredentials: boolean }[] };
  };
  timing?: {
    designatedBy: string; browserVersion: string; platform: string; architecture: string;
    device: string; viewport: { width: number; height: number }; deviceScaleFactor: number;
    runnerDesignation: string;
  };
  release?: {
    candidate: string;
    reviewingBeforeSharing: boolean;
    productOwnerApproval?: string;
    manual?: Record<string, Proof>;
    logic?: Record<string, Proof>;
    verification?: Record<string, Proof>;
    securityApproval?: { scanner: string; sbomTool: string; sbomFormat: string; artifact: string };
    dependencies?: { frontend: DependencyProof; backend: DependencyProof };
  };
};

export function reviewEvidence(): ReviewEvidence {
  const file = process.env.LOGIN_REVIEW_EVIDENCE;
  return file ? JSON.parse(readFileSync(file, 'utf8')) : {};
}
