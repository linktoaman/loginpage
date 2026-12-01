import { expect, test, type APIRequestContext } from '@playwright/test';
import { reviewEvidence } from '../../support/review';

const metadata = { tag: ['@FEAT-001', '@FAC-008'] };
type Hosting = NonNullable<ReturnType<typeof reviewEvidence>['hosting']>;
const loginUrl = (host: Hosting) => new URL(host.pageUrl);

async function verifyGatewayIdentity(client: APIRequestContext, host: Hosting, reviewer: boolean) {
  const identity = new URL(host.identity.url, host.pageUrl);
  expect(identity.protocol).toBe('https:');
  const response = await client.get(identity.href, { maxRedirects: 0 });
  expect(response.ok(), 'Gateway confirms a live company session').toBe(true);
  const profile = await response.json();
  const atPath = (path: string[]) => path.reduce((value, key) => value?.[key], profile);
  expect(Boolean(atPath(host.identity.subjectPath)), 'Authenticated identity is present').toBe(true);
  const groups = atPath(host.identity.groupsPath);
  expect(Array.isArray(groups), 'Gateway reports company groups').toBe(true);
  expect(groups.includes(host.identity.reviewerGroup), 'Approved reviewer group membership').toBe(reviewer);
}

test('An authorized reviewer can load the hosted preview', metadata, async ({ playwright, page }) => {
  let host: Hosting;
  let reviewer: APIRequestContext;
  let response: Awaited<ReturnType<APIRequestContext['get']>>;
  let missing: typeof response;

  await test.step('Given the hosted review URL and asset paths have been confirmed by the hosting owner', async () => {
    const provided = reviewEvidence().hosting;
    test.skip(!provided?.confirmedBy || !provided.pageUrl || !provided.assets?.length, 'Hosting-owner-confirmed HTTPS URL and asset inventory are required.');
    host = provided!;
  });
  await test.step('And a company account is signed in through the gateway and belongs to the approved reviewer group', async () => {
    test.skip(!host.reviewerState || !host.identity, 'Real reviewer gateway storage state and an identity probe are required.');
    reviewer = await playwright.request.newContext({ storageState: host.reviewerState });
    await verifyGatewayIdentity(reviewer, host, true);
  });
  try {
    await test.step('When the reviewer opens the hosted login page over HTTPS', async () => {
      expect(loginUrl(host).protocol).toBe('https:');
      response = await reviewer.get(host.pageUrl, { maxRedirects: 0 });
    });
    await test.step('Then the page returns HTML successfully and every referenced asset loads with its appropriate content type', async () => {
      expect(response.ok()).toBe(true);
      expect(response.headers()['content-type']).toMatch(/^text\/html\b/i);
      const html = await response.text();
      const references = await page.evaluate(markup => {
        const template = document.createElement('template');
        template.innerHTML = markup;
        const selectors = 'script[src], img[src], source[src], video[poster], audio[src], link[rel~="stylesheet"][href], link[rel~="icon"][href], link[rel~="preload"][href], link[rel~="modulepreload"][href], link[rel~="manifest"][href]';
        return [...template.content.querySelectorAll(selectors)].map(element =>
          element.getAttribute('src') ?? element.getAttribute('href') ?? element.getAttribute('poster')!);
      }, html);
      const inventory = new Set(host.assets.map(asset => new URL(asset.url, host.pageUrl).href));
      for (const reference of references.filter(value => !value.startsWith('data:'))) {
        expect(inventory.has(new URL(reference, response.url()).href), 'Referenced build asset is in the confirmed inventory').toBe(true);
      }
      for (const asset of host.assets) {
        const url = new URL(asset.url, host.pageUrl);
        expect(url.protocol).toBe('https:');
        const resource = await reviewer.get(url.href, { maxRedirects: 0 });
        expect(resource.ok(), `Asset ${url.pathname}`).toBe(true);
        expect(resource.headers()['content-type']?.split(';')[0].trim().toLowerCase(), url.pathname).toBe(asset.contentType.toLowerCase());
      }
    });
    await test.step('When the reviewer requests a missing static file', async () => {
      test.skip(!host.missingAssetUrl, 'Hosting-owner-confirmed missing asset URL is required.');
      missing = await reviewer.get(new URL(host.missingAssetUrl, host.pageUrl).href, { maxRedirects: 0 });
    });
    await test.step('Then the hosted site responds with 404 rather than the login page', async () => {
      expect(missing.status()).toBe(404);
      expect((await missing.text()) === (await response.text()), 'Missing asset is not the login document').toBe(false);
    });
    await test.step('And the deployed route inventory shows no demo sign-in submission endpoint', async () => {
      test.skip(!host.routeInventory?.artifact || !host.routeInventory.routes?.length, 'Deployed route inventory is required.');
      expect(host.routeInventory.routes.some(route => route.purpose === 'demo-sign-in' || route.acceptsDemoCredentials)).toBe(false);
    });
  } finally {
    await reviewer.dispose();
  }
});

for (const signedIn of [false, true]) {
  const title = signedIn ? 'A signed-in nonmember cannot load the page or its assets' : 'A signed-out visitor cannot load the page or its assets';
  test(title, metadata, async ({ playwright }) => {
    let host: Hosting;
    let visitor: APIRequestContext;
    const responses: { url: URL; status: number; location?: string }[] = [];
    await test.step('Given the hosting owner has confirmed the gateway and any alternate origins', async () => {
      const provided = reviewEvidence().hosting;
      test.skip(!provided?.confirmedBy || !provided.pageUrl || !provided.assets?.length || !Array.isArray(provided.alternates), 'Confirmed gateway and alternate-origin coverage are required.');
      host = provided!;
    });
    const identityStep = signedIn ? 'And the visitor is signed in to company identity but does not belong to the approved reviewer group' : 'And the visitor is signed out of company identity';
    await test.step(identityStep, async () => {
      test.skip(signedIn && (!host.nonmemberState || !host.identity), 'Real nonmember gateway storage state and an identity probe are required.');
      visitor = await playwright.request.newContext(signedIn ? { storageState: host.nonmemberState } : {});
      if (signedIn) await verifyGatewayIdentity(visitor, host, false);
    });
    try {
      await test.step('When the visitor requests the page and its assets through the gateway and at any alternate origin', async () => {
        const gatewayPaths = [host.pageUrl, ...host.assets.map(asset => asset.url)];
        const urls = gatewayPaths.map(path => new URL(path, host.pageUrl));
        for (const alternate of host.alternates) {
          expect(alternate.assetUrls, 'Every asset has an alternate-origin URL').toHaveLength(host.assets.length);
          urls.push(new URL(alternate.pageUrl), ...alternate.assetUrls.map(path => new URL(path, alternate.pageUrl)));
        }
        for (const url of urls) {
          try {
            const response = await visitor.get(url.href, { maxRedirects: 0, timeout: 8000 });
            responses.push({ url, status: response.status(), location: response.headers().location });
          } catch (error) {
            if (url.origin === loginUrl(host).origin || !/ECONNREFUSED|ENETUNREACH|EHOSTUNREACH/.test(String(error))) throw error;
            responses.push({ url, status: 0 });
          }
        }
      });
      await test.step('Then neither the page nor any asset is served to the visitor', async () => {
        expect(responses.length).toBeGreaterThan(1);
        for (const response of responses) {
          const redirect = response.location && new URL(response.location, response.url);
          const denied = [0, 401, 403, 404, 410].includes(response.status)
            || ([301, 302, 303, 307, 308].includes(response.status) && !!redirect
              && host.deniedRedirectUrls.some(allowed => {
                const target = new URL(allowed, host.pageUrl);
                return redirect.origin === target.origin && redirect.pathname === target.pathname;
              }));
          expect(denied, `${response.url.origin}${response.url.pathname} returned ${response.status}`).toBe(true);
        }
      });
    } finally {
      await visitor.dispose();
    }
  });
}
