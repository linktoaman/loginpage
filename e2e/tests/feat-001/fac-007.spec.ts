import { expect, test } from '@playwright/test';
import { expectOutcome, login, submissions } from '../../support/login';
import { carriesValue, observeStorage, observeTraffic, storageSnapshot } from '../../support/privacy';

test.use({ launchOptions: {
  args: ['--disable-features=AutofillServerCommunication,AutofillEnableAccountWalletStorage,PasswordManagerOnboarding'],
} });

test('Submitting the form does not transmit or persist entered values', { tag: ['@FEAT-001', '@FAC-007'] }, async ({ page, context }) => {
  const form = login(page);
  const cases = submissions('FAC-007');
  const values = [...new Set(cases.flatMap(record => [record.email, record.password]).filter(Boolean))];
  const traffic = observeTraffic(context, page);
  const initialStorage = await observeStorage(page);
  let baseline: Awaited<ReturnType<typeof storageSnapshot>>;
  let requestStart: number;
  let frameStart: number;
  let storageStart: number;
  const observations = [];

  await test.step('Given the login page and its assets have finished loading with browser autofill off', async () => {
    await form.open();
    await page.waitForLoadState('networkidle');
    await expect(form.email).toHaveValue('');
    await expect(form.password).toHaveValue('');
  });
  await test.step('And I have recorded the network and storage baseline, distinguishing any gateway sign-in state', async () => {
    baseline = await storageSnapshot(page);
    requestStart = traffic.requests.length;
    frameStart = traffic.frames.length;
    storageStart = initialStorage.storageEvents.length;
  });
  await test.step('When I enter and submit each of these combinations separately and reload after each result:', async () => {
    for (const record of cases) {
      await form.fill(record);
      const beforeSubmit = traffic.requests.length;
      const beforeFrames = traffic.frames.length;
      await form.submit.click();
      await expectOutcome(form, record);
      await page.waitForLoadState('networkidle');
      const afterResult = await storageSnapshot(page);
      const writes = await page.evaluate(() => Reflect.get(window, '__e2eStorageWrites') as unknown[]);
      const submitRequests = traffic.requests.length - beforeSubmit;
      const submitFrames = traffic.frames.length - beforeFrames;
      await page.reload();
      await page.waitForLoadState('networkidle');
      await expect(form.submit).toBeVisible();
      observations.push({ id: record.id, afterResult, writes, submitRequests, submitFrames,
        afterReload: await storageSnapshot(page),
        reloadWrites: await page.evaluate(() => Reflect.get(window, '__e2eStorageWrites') as unknown[]),
        email: await form.email.inputValue(), password: await form.password.inputValue(),
        feedback: await form.status.innerText(),
        errors: await form.error('email').count() + await form.error('password').count(),
      });
    }
  });
  await test.step('Then no submission triggers a network request', async () => {
    for (const observation of observations) {
      expect(observation.submitRequests, observation.id).toBe(0);
      expect(observation.submitFrames, observation.id).toBe(0);
    }
  });
  const checkOutbound = async () => {
    for (const request of traffic.requests.slice(requestStart)) {
      const outbound = [request.url(), JSON.stringify(await request.allHeaders()), request.postDataBuffer() ?? ''];
      expect(outbound.some(part => carriesValue(part, values)), `values in outbound ${request.method()} ${request.resourceType()}`).toBe(false);
    }
    expect(traffic.frames.slice(frameStart).some(frame => carriesValue(frame, values)), 'values in outbound WebSocket traffic').toBe(false);
  };
  await test.step('And no outbound browser request carries a value from the form during entry, submission or reload', checkOutbound);
  await test.step('And any preconfigured demo credentials in static files received on reload are not counted as data sent by the browser', async () => {
    expect(traffic.requests.slice(requestStart).filter(request => request.isNavigationRequest() && request.resourceType() === 'document').length)
      .toBe(cases.length);
    await checkOutbound();
  });
  await test.step('And the app writes no entered values to cookies, local storage, session storage or IndexedDB', async () => {
    expect(initialStorage.storageEvents.slice(storageStart), 'Web Storage mutations').toHaveLength(0);
    for (const observation of observations) {
      expect(observation.writes.length + observation.reloadWrites.length, `${observation.id}: cookie or IndexedDB writes`).toBe(0);
      expect(observation.afterResult, observation.id).toEqual(baseline);
      expect(observation.afterReload, observation.id).toEqual(baseline);
    }
  });
  await test.step('And the app creates no demo session', async () => {
    for (const observation of observations) {
      expect(observation.submitRequests, `${observation.id}: demo session exchange`).toBe(0);
      expect(observation.afterResult.cookies, observation.id).toEqual(baseline.cookies);
      expect(observation.afterReload.cookies, observation.id).toEqual(baseline.cookies);
    }
  });
  await test.step('And the app restores neither entered values nor feedback after each reload', async () => {
    for (const observation of observations) {
      expect(Boolean(observation.email || observation.password), `${observation.id}: restored field values`).toBe(false);
      expect(observation.feedback, observation.id).toBe('');
      expect(observation.errors, observation.id).toBe(0);
    }
  });
});
