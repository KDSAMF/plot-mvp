import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { JSDOM } from 'jsdom';
import { afterEach } from 'vitest';

if (typeof window !== 'undefined') {
  afterEach(cleanup);

  // Node 26's experimental localStorage leaks an undefined property into
  // Vitest's jsdom global. Use a fresh jsdom Storage instance for tests.
  const storageDom = new JSDOM('', { url: 'http://localhost' });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storageDom.window.localStorage,
  });
}
