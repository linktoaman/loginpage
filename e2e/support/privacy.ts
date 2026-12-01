import type { BrowserContext, Page, Request } from '@playwright/test';

export async function observeStorage(page: Page) {
  await page.addInitScript(() => {
    const writes: [string, unknown[]][] = [];
    const record = (kind: string, args: unknown[]) => {
      try { writes.push([kind, structuredClone(args)]); } catch { writes.push([kind, []]); }
    };
    const watch = (target: object, method: string, kind: string) => {
      const original = Reflect.get(target, method);
      if (typeof original === 'function') {
        Object.defineProperty(target, method, { configurable: true, writable: true, value: function (...args: unknown[]) {
          const result = Reflect.apply(original, this, args);
          record(kind, args);
          return result;
        } });
      }
    };
    for (const method of ['add', 'put', 'delete', 'clear']) watch(IDBObjectStore.prototype, method, 'IndexedDB');
    watch(IDBCursor.prototype, 'update', 'IndexedDB');
    watch(IDBCursor.prototype, 'delete', 'IndexedDB');
    const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    if (descriptor?.set) {
      const original = descriptor.set;
      Object.defineProperty(Document.prototype, 'cookie', { ...descriptor, set(value: string) {
        original.call(this, value);
        record('cookie', [value]);
      } });
    }
    if ('cookieStore' in window) {
      const prototype = Object.getPrototypeOf(Reflect.get(window, 'cookieStore'));
      watch(prototype, 'set', 'cookie');
      watch(prototype, 'delete', 'cookie');
    }
    Object.defineProperty(window, '__e2eStorageWrites', { value: writes });
  });
  const session = await page.context().newCDPSession(page);
  const storageEvents: unknown[] = [];
  for (const event of ['domStorageItemAdded', 'domStorageItemUpdated', 'domStorageItemRemoved', 'domStorageItemsCleared'] as const) {
    session.on(`DOMStorage.${event}`, change => storageEvents.push(change));
  }
  await session.send('DOMStorage.enable');
  return { storageEvents };
}

export async function storageSnapshot(page: Page) {
  return {
    cookies: (await page.context().cookies()).sort((left, right) => left.name.localeCompare(right.name)),
    ...(await page.evaluate(async () => ({
      local: { ...localStorage },
      session: { ...sessionStorage },
      databases: (await indexedDB.databases()).sort((left, right) => (left.name ?? '').localeCompare(right.name ?? '')),
    }))),
  };
}

export function observeTraffic(context: BrowserContext, page: Page) {
  const requests: Request[] = [];
  const frames: (string | Buffer)[] = [];
  context.on('request', request => requests.push(request));
  page.on('websocket', socket => {
    frames.push(socket.url());
    socket.on('framesent', frame => frames.push(frame.payload));
  });
  return { requests, frames };
}

export function carriesValue(data: string | Buffer, values: string[]) {
  const text = data.toString();
  return values.some(value => {
    const encoded = encodeURIComponent(value);
    const formEncoded = new URLSearchParams({ value }).toString().slice('value='.length);
    return [value, encoded, formEncoded, Buffer.from(value).toString('base64'), Buffer.from(value).toString('base64url')]
      .some(candidate => text.includes(candidate) || text.includes(candidate.replace(/%[0-9A-F]{2}/g, match => match.toLowerCase())));
  });
}
