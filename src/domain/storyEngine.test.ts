import { describe, expect, it } from 'vitest';
import type { Story } from '../types';
import { createSession, playTurn } from './storyEngine';

const story: Story = {
  id: 'venus',
  title: 'The Last Train to Venus',
  logline: 'A missing train. A familiar voice. One way home.',
  description: 'A science-fiction mystery.',
  genre: 'Sci-fi',
  image: '/venus.jpg',
  character: { name: 'Mara Voss', role: 'Rogue cartographer', avatar: '/mara.jpg' },
  opening: {
    narration: 'The departure board flickers: VENUS — BOARDING NOW.',
    message: 'You can see it too. Tell me I am not losing my mind.',
    node: 'platform',
  },
  nodes: {
    platform: {
      choices: [
        {
          label: 'Follow the signal',
          keywords: ['follow', 'signal'],
          reply: 'Mara breaks into a run. “Then stay close.”',
          next: 'tunnel',
        },
      ],
      fallback: {
        label: 'Keep talking',
        keywords: [],
        reply: 'Mara studies you. “We can talk while we walk.”',
        next: 'tunnel',
      },
    },
    tunnel: {
      choices: [],
      fallback: {
        label: 'Continue',
        keywords: [],
        reply: 'The tunnel goes quiet.',
        next: 'tunnel',
      },
    },
  },
};

describe('createSession', () => {
  it('opens a story with narration, a character message, and the first choices', () => {
    const session = createSession(story);

    expect(session.storyId).toBe('venus');
    expect(session.nodeId).toBe('platform');
    expect(session.messages).toEqual([
      { id: 'm0', sender: 'narrator', text: story.opening.narration },
      { id: 'm1', sender: 'character', text: story.opening.message },
    ]);
    expect(session.choices).toEqual(['Follow the signal']);
    expect(session.step).toBe(0);
    expect(session.complete).toBe(false);
  });
});

describe('playTurn', () => {
  it('applies a choice, records both messages, and advances the branch', () => {
    const session = createSession(story);
    const next = playTurn(session, story, 'follow the signal');

    expect(next.messages.slice(-2)).toEqual([
      { id: 'm2', sender: 'user', text: 'Follow the signal' },
      { id: 'm3', sender: 'character', text: 'Mara breaks into a run. “Then stay close.”' },
    ]);
    expect(next.nodeId).toBe('tunnel');
    expect(next.choices).toEqual([]);
    expect(next.step).toBe(1);
    expect(next.complete).toBe(true);
    expect(session.messages).toHaveLength(2);
  });

  it('matches free text to a choice without rewriting what the player said', () => {
    const session = createSession(story);
    const next = playTurn(session, story, 'I will follow you');

    expect(next.messages.at(-2)).toEqual({ id: 'm2', sender: 'user', text: 'I will follow you' });
    expect(next.messages.at(-1)?.text).toBe('Mara breaks into a run. “Then stay close.”');
  });

  it('uses an AI reply while preserving the selected story branch', () => {
    const session = createSession(story);
    const next = playTurn(session, story, 'Follow the signal', 'Mara grabs your hand as the rails ignite beneath you.');

    expect(next.messages.at(-1)).toEqual({
      id: 'm3',
      sender: 'character',
      text: 'Mara grabs your hand as the rails ignite beneath you.',
    });
    expect(next.nodeId).toBe('tunnel');
    expect(next.complete).toBe(true);
  });
});
