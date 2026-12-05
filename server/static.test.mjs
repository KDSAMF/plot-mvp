// @vitest-environment node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { createReadStreamMock } = vi.hoisted(() => ({ createReadStreamMock: vi.fn() }));

vi.mock('node:fs', async (importOriginal) => ({
  ...await importOriginal(),
  createReadStream: createReadStreamMock,
}));

const { createApp } = await import('./index.mjs');

let server;
let baseUrl;
let distPath;

beforeEach(async () => {
  distPath = await mkdtemp(join(tmpdir(), 'plot-static-'));
  await writeFile(join(distPath, 'scene.txt'), 'A complete scene.');
  server = createApp({ env: {}, distPath });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await rm(distPath, { recursive: true, force: true });
  createReadStreamMock.mockReset();
});

describe('static file streaming', () => {
  it('returns a controlled 500 when reading a file fails after stat', async () => {
    createReadStreamMock.mockImplementation(() => new Readable({
      read() {
        this.destroy(new Error('Simulated file read failure'));
      },
    }));

    const response = await fetch(`${baseUrl}/scene.txt`, { signal: AbortSignal.timeout(1_000) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { code: 'STATIC_READ_FAILED', message: 'Unable to read the requested file.' },
    });
  });
});
