import type { Message } from '../types';

interface AIChatRequest {
  storyId: string;
  messages: Message[];
  input: string;
}

interface AIChatResponse {
  reply?: unknown;
  error?: { message?: unknown };
}

export async function fetchAIStatus(): Promise<boolean> {
  try {
    const response = await fetch('/api/health', { cache: 'no-store' });
    if (!response.ok) return false;
    const data = await response.json() as { configured?: unknown };
    return data.configured === true;
  } catch {
    return false;
  }
}

export async function requestAIReply({ storyId, messages, input }: AIChatRequest): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      storyId,
      messages: messages.slice(-12).map(({ sender, text }) => ({ sender, text })),
      input,
    }),
  });
  const data = await response.json().catch(() => ({})) as AIChatResponse;
  if (!response.ok) {
    throw new Error(typeof data.error?.message === 'string' ? data.error.message : 'Unable to generate an AI reply.');
  }
  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('AI returned an empty reply.');
  }
  return data.reply.trim();
}
