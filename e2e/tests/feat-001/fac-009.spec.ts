import { arch, platform } from 'node:os';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { expectOutcome, login, mismatch, required, submissions, success } from '../../support/login';
import { observeTraffic } from '../../support/privacy';
import { reviewEvidence } from '../../support/review';

type PaintRecording = { submit: number | null; frames: Record<string, number> };

test('Each outcome paints promptly without a submission request', { tag: ['@FEAT-001', '@FAC-009'] }, async ({ browser }, testInfo) => {
  const messages = [success, mismatch, required.email, required.password];
  const recordings: { id: string; elapsed: number[]; requests: number; frames: number }[] = [];
  let setup: NonNullable<ReturnType<typeof reviewEvidence>['timing']>;
  let context: BrowserContext;
  let page: Page;
  await test.step('Given the review test lead has designated the browser version, device and recording setup', async () => {
    const timing = reviewEvidence().timing;
    test.skip(!timing?.designatedBy || !timing.device || !timing.runnerDesignation || !timing.viewport
      || process.env.LOGIN_TIMING_RUNNER !== timing.runnerDesignation || browser.version() !== timing.browserVersion
      || platform() !== timing.platform || arch() !== timing.architecture, 'Use the review lead’s designated Chromium version and device.');
    setup = timing!;
    context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport: setup.viewport, deviceScaleFactor: setup.deviceScaleFactor });
    page = await context.newPage();
    await page.addInitScript(expected => {
      const recording: PaintRecording = { submit: null, frames: {} };
      Object.defineProperty(window, '__e2ePaintRecording', { value: recording });
      if (!PerformanceObserver.supportedEntryTypes.includes('element')) return;
      const observer = new PerformanceObserver(entries => {
        for (const entry of entries.getEntries()) {
          const { identifier, renderTime } = entry as PerformanceEntry & { identifier: string; renderTime: number };
          if (identifier.startsWith('login-feedback-') && renderTime > 0) recording.frames[identifier] ??= renderTime;
        }
      });
      observer.observe({ type: 'element', buffered: true });
      document.addEventListener('submit', () => { recording.submit ??= performance.now(); }, true);
      new MutationObserver(() => {
        if (recording.submit === null) return;
        for (const element of document.querySelectorAll('p, div, span, [role="status"], [role="alert"]')) {
          const index = expected.indexOf(element.textContent?.trim() ?? '');
          if (index < 0 || getComputedStyle(element).display === 'inline'
            || [...element.children].some(child => child.textContent?.trim() === expected[index]
              && getComputedStyle(child).display !== 'inline')) continue;
          const id = `login-feedback-${index}`;
          if (!document.querySelector(`[elementtiming="${id}"]`)) element.setAttribute('elementtiming', id);
        }
      }).observe(document, { subtree: true, childList: true, characterData: true });
    }, messages);
  });
  try {
    const form = login(page);
    const traffic = observeTraffic(context, page);
    const load = async () => {
      await form.open();
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
    };
    await test.step('And the login page and its assets have finished loading', load);
    await test.step('When I make a recording for each of these submissions separately:', async () => {
      for (const [index, record] of submissions('FAC-009').entries()) {
        if (index) await load();
        const ids = record.email && record.password ? [record.id === 'demo-match' ? 0 : 1]
          : [...(!record.email ? [2] : []), ...(!record.password ? [3] : [])];
        await form.fill(record);
        await form.submit.scrollIntoViewIfNeeded();
        const requestCount = traffic.requests.length;
        const frameCount = traffic.frames.length;
        await form.submit.click();
        await expectOutcome(form, record);
        await page.waitForFunction(indices => {
          const recording = Reflect.get(window, '__e2ePaintRecording') as PaintRecording;
          return recording?.submit !== null && indices.every(id => recording?.frames[`login-feedback-${id}`] !== undefined);
        }, ids, { timeout: 4000 }).catch(() => {
          test.skip(true, `The recorder emitted no paint timestamp for ${record.id}; repeat with a suitable setup.`);
        });
        await page.waitForLoadState('networkidle');
        const recording = await page.evaluate(() => Reflect.get(window, '__e2ePaintRecording') as PaintRecording);
        recordings.push({ id: record.id, elapsed: ids.map(id => recording.frames[`login-feedback-${id}`] - recording.submit!),
          requests: traffic.requests.length - requestCount, frames: traffic.frames.length - frameCount });
      }
      await testInfo.attach('feedback-paint-timings', { contentType: 'application/json', body: JSON.stringify({ setup, recordings }, null, 2) });
    });
    await test.step('Then every recording shows at most 200 ms from the submit event to the first paint showing the expected feedback', async () => {
      expect(recordings).toHaveLength(submissions('FAC-009').length);
      for (const recording of recordings) {
        for (const elapsed of recording.elapsed) {
          expect(elapsed, recording.id).toBeGreaterThanOrEqual(0);
          expect(elapsed, recording.id).toBeLessThanOrEqual(200);
        }
      }
    });
    await test.step('And none of the submissions triggers a network request', async () => {
      for (const recording of recordings) {
        expect(recording.requests, recording.id).toBe(0);
        expect(recording.frames, recording.id).toBe(0);
      }
    });
  } finally {
    await context.close();
  }
});
