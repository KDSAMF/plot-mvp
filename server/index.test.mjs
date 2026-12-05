// @vitest-environment node
import { connect } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './index.mjs';

const openServers = [];

afterEach(async () => {
  await Promise.all(openServers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))));
});

async function startServer(options) {
  const server = createApp(options);
  openServers.push(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return `http://127.0.0.1:${address.port}`;
}

function sendRawRequest(baseUrl, target) {
  return new Promise((resolve, reject) => {
    const socket = connect(Number(new URL(baseUrl).port), '127.0.0.1', () => {
      socket.end(`GET ${target} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`);
    });
    let response = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk) => { response += chunk; });
    socket.on('end', () => resolve(response));
    socket.on('error', reject);
    socket.setTimeout(2_000, () => socket.destroy(new Error('Timed out waiting for a response.')));
  });
}

const env = {
  AI_API_KEY: 'test-secret',
  AI_BASE_URL: 'https://ai.example/v1',
  AI_MODEL: 'test-story-model',
};

describe('AI API', () => {
  it('returns 400 for a malformed absolute-form request target without stopping the server', async () => {
    const baseUrl = await startServer({ env, fetchImpl: vi.fn() });

    const rawResponse = await sendRawRequest(baseUrl, 'http://[::1/');

    expect(rawResponse).toMatch(/^HTTP\/1\.1 400 /);
    expect(rawResponse).toContain('Invalid URL.');
    expect((await fetch(`${baseUrl}/api/health`)).status).toBe(200);
  });

  it('forwards chat to the configured OpenAI-compatible provider without exposing the key', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'Mara looks toward the dark carriage. “We find out together.”' } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const baseUrl = await startServer({ env, fetchImpl });
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storyId: 'venus',
        messages: [{ sender: 'character', text: 'You can see it too.' }],
        input: 'What is behind the door?',
      }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      mode: 'ai',
      reply: 'Mara looks toward the dark carriage. “We find out together.”',
    });
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, request] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://ai.example/v1/chat/completions');
    expect(request.headers.Authorization).toBe('Bearer test-secret');
    const providerBody = JSON.parse(request.body);
    expect(providerBody.model).toBe('test-story-model');
    expect(providerBody.messages[0].role).toBe('system');
    expect(providerBody.messages[0].content).toContain('Mara Voss');
    expect(providerBody.messages.at(-1)).toEqual({ role: 'user', content: 'What is behind the door?' });
    expect(response.headers.get('x-api-key')).toBeNull();
  });

  it('reports configuration without exposing credentials', async () => {
    const baseUrl = await startServer({ env, fetchImpl: vi.fn() });
    const response = await fetch(`${baseUrl}/api/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      configured: true,
      model: 'test-story-model',
      provider: 'openai-compatible',
    });
  });

  it('returns 503 in demo mode instead of calling a provider', async () => {
    const fetchImpl = vi.fn();
    const baseUrl = await startServer({ env: {}, fetchImpl });
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyId: 'venus', messages: [], input: 'Hello' }),
    });

    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe('AI_NOT_CONFIGURED');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rejects unknown stories before calling the provider', async () => {
    const fetchImpl = vi.fn();
    const baseUrl = await startServer({ env, fetchImpl });
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyId: 'unknown', messages: [], input: 'Hello' }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_REQUEST');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    ['constructor', 'constructor'],
    ['toString', 'toString'],
    ['__proto__', '__proto__'],
    ['a coercible array', ['venus']],
    ['a non-string object', { toString: null }],
    ['a number', 0],
  ])('rejects %s as a storyId before calling the provider', async (_label, storyId) => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'This provider must not be reached.' } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const baseUrl = await startServer({ env, fetchImpl });

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyId, messages: [], input: 'Hello' }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_REQUEST');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('serves the production frontend and API from the same server', async () => {
    const baseUrl = await startServer({ env: {}, fetchImpl: vi.fn() });
    const pageResponse = await fetch(`${baseUrl}/`);
    const page = await pageResponse.text();

    expect(pageResponse.status).toBe(200);
    expect(pageResponse.headers.get('content-type')).toContain('text/html');
    expect(page).toContain('<div id="root"></div>');
    expect((await (await fetch(`${baseUrl}/api/health`)).json()).configured).toBe(false);
  });
});
