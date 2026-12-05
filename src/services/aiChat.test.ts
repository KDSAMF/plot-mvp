import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAIStatus, requestAIReply } from './aiChat';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchAIStatus', () => {
  it('detects a configured server without reading any credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      configured: true,
      provider: 'openai-compatible',
      model: 'test-model',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchAIStatus()).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/health', { cache: 'no-store' });
  });

  it('uses demo mode when the API is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network unavailable')));
    await expect(fetchAIStatus()).resolves.toBe(false);
  });
});

describe('requestAIReply', () => {
  it('posts bounded story context and returns the generated reply', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      mode: 'ai',
      reply: '  Mara points toward the engine. “That is where your name is waiting.”  ',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    const reply = await requestAIReply({
      storyId: 'venus',
      messages: [{ id: 'm0', sender: 'character', text: 'You can see it too.' }],
      input: 'Where is my name?',
    });

    expect(reply).toBe('Mara points toward the engine. “That is where your name is waiting.”');
    expect(fetchMock).toHaveBeenCalledWith('/api/chat', expect.objectContaining({ method: 'POST' }));
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({
      storyId: 'venus',
      messages: [{ sender: 'character', text: 'You can see it too.' }],
      input: 'Where is my name?',
    });
  });

  it('surfaces a useful server error for fallback handling', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { message: 'AI provider unavailable.' },
    }), { status: 503, headers: { 'Content-Type': 'application/json' } })));

    await expect(requestAIReply({ storyId: 'venus', messages: [], input: 'Hello' }))
      .rejects.toThrow('AI provider unavailable.');
  });
});
