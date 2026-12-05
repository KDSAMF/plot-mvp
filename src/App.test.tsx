import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const validVenusSession = {
  storyId: 'venus',
  nodeId: 'platform',
  messages: [
    { id: 'm0', sender: 'narrator', text: 'Meridian Station.' },
    { id: 'm1', sender: 'character', text: 'You can see it too.' },
  ],
  choices: ['Follow the signal'],
  step: 0,
  complete: false,
};

const validHollowSession = {
  ...validVenusSession,
  storyId: 'hollow-crown',
  nodeId: 'passage',
  choices: ['Help him steal the crown'],
};

describe('PLOT. core story flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      configured: false,
      provider: 'openai-compatible',
      model: 'demo',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('moves from discovery to a story preview and plays a branching choice', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'You are the next chapter.' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));

    expect(screen.getByRole('heading', { name: 'The Last Train to Venus' })).toBeInTheDocument();
    expect(screen.getByText('Mara Voss')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start story' }));

    expect(screen.getByText('You can see it too. Tell me I’m not losing my mind.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));

    expect(screen.getByText('Mara breaks into a run. “Then stay close. The train is waking up.”')).toBeInTheDocument();
  });

  it('continues in memory without claiming progress was saved when storage writes fail', async () => {
    const setItemMock = vi.fn(() => {
      throw new DOMException('Storage access denied', 'SecurityError');
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => null),
      setItem: setItemMock,
    });
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));

    expect(screen.getByText('Mara breaks into a run. “Then stay close. The train is waking up.”')).toBeInTheDocument();
    expect(setItemMock).toHaveBeenCalled();
    expect(screen.getByText('Browser storage is unavailable. Progress lasts for this visit only.')).toBeInTheDocument();
    expect(screen.queryByText(/Your progress is saved locally/i)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your reply' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    expect(screen.getByText('Browser storage is unavailable. Progress lasts for this visit only.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Library' }));
    expect(screen.getByRole('button', { name: 'Continue The Last Train to Venus' })).toBeInTheDocument();
    expect(screen.getByText('Browser storage is unavailable. Progress lasts for this visit only.')).toBeInTheDocument();
    expect(screen.queryByText(/Saved locally on this device/i)).not.toBeInTheDocument();
  });

  it('finds stories by title', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox', { name: 'Search stories' }), 'Midnight');

    expect(screen.getByRole('button', { name: 'Open Midnight at Room 314' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open The Last Train to Venus' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open Heirs of the Hollow Crown' })).not.toBeInTheDocument();
  });

  it('filters the catalog by genre', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Fantasy' }));

    expect(screen.getByRole('button', { name: 'Open Heirs of the Hollow Crown' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open The Last Train to Venus' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open Midnight at Room 314' })).not.toBeInTheDocument();
  });

  it.each([
    ['null', 'null'],
    ['corrupt JSON', '{not-json'],
  ])('starts with no saved sessions when storage contains %s', async (_label, storedValue) => {
    const user = userEvent.setup();
    localStorage.setItem('plot.sessions.v1', storedValue);
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Library' }));

    expect(screen.getByRole('heading', { name: 'Your next chapter is waiting.' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue / })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('plot.sessions.v1')!)).toEqual({});
  });

  it.each([
    ['a null session', null],
    ['an invalid story ID', { ...validVenusSession, storyId: 'unknown' }],
    ['an invalid node ID', { ...validVenusSession, nodeId: 'constructor' }],
    ['invalid messages', { ...validVenusSession, messages: [{ id: 'm0', sender: 'character', text: null }] }],
    ['invalid choices', { ...validVenusSession, choices: ['Follow the signal', 42] }],
    ['an invalid step', { ...validVenusSession, step: -1 }],
    ['an invalid complete flag', { ...validVenusSession, complete: 'false' }],
  ])('discards %s without discarding other valid sessions', async (_label, invalidSession) => {
    const user = userEvent.setup();
    localStorage.setItem('plot.sessions.v1', JSON.stringify({
      venus: invalidSession,
      'hollow-crown': validHollowSession,
    }));
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Library' }));

    expect(screen.getByRole('button', { name: 'Continue Heirs of the Hollow Crown' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue The Last Train to Venus' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('plot.sessions.v1')!)).toEqual({
      'hollow-crown': validHollowSession,
    });
  });

  it('restores saved progress from the Library after a reload', async () => {
    const user = userEvent.setup();
    const firstVisit = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));
    expect(localStorage.getItem('plot.sessions.v1')).toContain('venus');
    firstVisit.unmount();

    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Library' }));
    await user.click(screen.getByRole('button', { name: 'Continue The Last Train to Venus' }));

    expect(screen.getByText('Mara breaks into a run. “Then stay close. The train is waking up.”')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the sealed door' })).toBeInTheDocument();
  });

  it('uses live AI replies when the server is configured', async () => {
    const user = userEvent.setup();
    const generatedReply = 'Mara’s expression changes. “That is exactly what you said before we disappeared.”';
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (input === '/api/health') {
        return Promise.resolve(new Response(JSON.stringify({ configured: true, model: 'test-model' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      return Promise.resolve(new Response(JSON.stringify({ mode: 'ai', reply: generatedReply }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    expect(await screen.findByText('AI connected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));

    expect(await screen.findByText(generatedReply)).toBeInTheDocument();
    expect(screen.queryByText('Mara breaks into a run. “Then stay close. The train is waking up.”')).not.toBeInTheDocument();
    expect(localStorage.getItem('plot.sessions.v1')).toContain('before we disappeared');
    expect(fetchMock).toHaveBeenCalledWith('/api/chat', expect.objectContaining({ method: 'POST' }));
  });

  it('keeps AI turns independent when navigating between stories', async () => {
    const user = userEvent.setup();
    const replyResolvers = new Map<string, (response: Response) => void>();
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (input === '/api/health') {
        return Promise.resolve(new Response(JSON.stringify({ configured: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      const storyId = JSON.parse(String(init?.body)).storyId as string;
      return new Promise<Response>((resolve) => { replyResolvers.set(storyId, resolve); });
    }));
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    expect(await screen.findByText('AI connected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));
    await waitFor(() => expect(replyResolvers.has('venus')).toBe(true));

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Open Heirs of the Hollow Crown' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    await user.click(screen.getByRole('button', { name: 'Help him steal the crown' }));
    await waitFor(() => expect(replyResolvers.has('hollow-crown')).toBe(true));

    await act(async () => {
      replyResolvers.get('hollow-crown')!(new Response(JSON.stringify({
        mode: 'ai', reply: 'Elian accepts your help without clearing Venus.',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });
    expect(await screen.findByText('Elian accepts your help without clearing Venus.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your reply' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Library' }));
    await user.click(screen.getByRole('button', { name: 'Continue The Last Train to Venus' }));
    expect(screen.getByText('Thinking about your reply…')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your reply' })).toBeDisabled();

    await act(async () => {
      replyResolvers.get('venus')!(new Response(JSON.stringify({
        mode: 'ai', reply: 'Mara answers after the other story completes.',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });
    expect(await screen.findByText('Mara answers after the other story completes.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your reply' })).toBeEnabled();
  });

  it('keeps mixed AI outcomes and fallback notices scoped to their stories', async () => {
    const user = userEvent.setup();
    const replyRequests = new Map<string, {
      resolve: (response: Response) => void;
      reject: (reason: Error) => void;
    }>();
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (input === '/api/health') {
        return Promise.resolve(new Response(JSON.stringify({ configured: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      const storyId = JSON.parse(String(init?.body)).storyId as string;
      return new Promise<Response>((resolve, reject) => {
        replyRequests.set(storyId, { resolve, reject });
      });
    }));
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    expect(await screen.findByText('AI connected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));
    await waitFor(() => expect(replyRequests.has('venus')).toBe(true));

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Open Heirs of the Hollow Crown' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    await user.click(screen.getByRole('button', { name: 'Help him steal the crown' }));
    await waitFor(() => expect(replyRequests.has('hollow-crown')).toBe(true));

    const venusRequest = replyRequests.get('venus')!;
    await act(async () => {
      venusRequest.reject(new Error('Provider unavailable'));
    });
    replyRequests.delete('venus');

    expect(screen.getByText('AI connected')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Thinking about your reply…')).toBeInTheDocument();

    const hollowReply = 'Elian’s AI reply arrives after Venus fails.';
    await act(async () => {
      replyRequests.get('hollow-crown')!.resolve(new Response(JSON.stringify({
        mode: 'ai', reply: hollowReply,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });

    expect(await screen.findByText(hollowReply)).toBeInTheDocument();
    expect(screen.getByText('AI connected')).toBeInTheDocument();
    expect(screen.getByText('AI-generated replies · Your choices still shape the scene')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Library' }));
    await user.click(screen.getByRole('button', { name: 'Continue The Last Train to Venus' }));

    const venusFallback = 'Mara breaks into a run. “Then stay close. The train is waking up.”';
    expect(screen.getByText(venusFallback)).toBeInTheDocument();
    expect(screen.getByText('Scripted demo')).toBeInTheDocument();
    expect(screen.getByText('Scripted demo responses · Your progress is saved locally')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('AI unavailable. This reply used the scripted story engine.');

    await user.click(screen.getByRole('button', { name: 'Open the sealed door' }));
    await waitFor(() => expect(replyRequests.has('venus')).toBe(true));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Library' }));
    await user.click(screen.getByRole('button', { name: 'Continue Heirs of the Hollow Crown' }));

    expect(screen.getByText(hollowReply)).toBeInTheDocument();
    expect(screen.getByText('AI connected')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    const nextVenusReply = 'Mara’s next reply is AI generated.';
    await act(async () => {
      replyRequests.get('venus')!.resolve(new Response(JSON.stringify({
        mode: 'ai', reply: nextVenusReply,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });

    expect(screen.getByText(hollowReply)).toBeInTheDocument();
    expect(screen.getByText('AI connected')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to story details' }));
    await user.click(screen.getByRole('button', { name: 'Back to discover' }));
    await user.click(screen.getByRole('button', { name: 'Library' }));
    await user.click(screen.getByRole('button', { name: 'Continue The Last Train to Venus' }));

    expect(screen.getByText(venusFallback)).toBeInTheDocument();
    expect(screen.getByText(nextVenusReply)).toBeInTheDocument();
    expect(screen.getByText('AI connected')).toBeInTheDocument();
    expect(screen.getByText('AI-generated replies · Your choices still shape the scene')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('falls back to scripted replies when the AI provider fails', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      if (input === '/api/health') {
        return Promise.resolve(new Response(JSON.stringify({ configured: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      return Promise.resolve(new Response(JSON.stringify({ error: { message: 'Provider unavailable' } }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }));
    }));
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open The Last Train to Venus' }));
    await user.click(screen.getByRole('button', { name: 'Start story' }));
    expect(await screen.findByText('AI connected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Follow the signal' }));

    expect(await screen.findByText('Mara breaks into a run. “Then stay close. The train is waking up.”')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('AI unavailable. This reply used the scripted story engine.');
    expect(screen.getByText('Scripted demo')).toBeInTheDocument();
  });
});
