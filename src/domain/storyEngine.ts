import type { Message, Story, StoryChoice, StorySession } from '../types';

export function createSession(story: Story): StorySession {
  return {
    storyId: story.id,
    nodeId: story.opening.node,
    messages: [
      { id: 'm0', sender: 'narrator', text: story.opening.narration },
      { id: 'm1', sender: 'character', text: story.opening.message },
    ],
    choices: story.nodes[story.opening.node].choices.map((choice) => choice.label),
    step: 0,
    complete: false,
  };
}

export function playTurn(session: StorySession, story: Story, input: string, aiReply?: string): StorySession {
  const text = input.trim();
  if (!text || session.complete) return session;

  const node = story.nodes[session.nodeId];
  const normalized = text.toLowerCase();
  const exactChoice = node.choices.find((item) => item.label.toLowerCase() === normalized);
  const choice = exactChoice ?? node.choices.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword.toLowerCase())),
  ) ?? node.fallback;
  const messages: Message[] = [
    ...session.messages,
    { id: `m${session.messages.length}`, sender: 'user', text: exactChoice ? exactChoice.label : text },
  ];

  if (choice.narration) {
    messages.push({ id: `m${messages.length}`, sender: 'narrator', text: choice.narration });
  }
  messages.push({ id: `m${messages.length}`, sender: 'character', text: aiReply?.trim() || choice.reply });

  const nextNode = story.nodes[choice.next];
  return {
    storyId: session.storyId,
    nodeId: choice.next,
    messages,
    choices: nextNode.choices.map((item: StoryChoice) => item.label),
    step: session.step + 1,
    complete: nextNode.choices.length === 0,
  };
}
