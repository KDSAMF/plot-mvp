export type Genre = 'Sci-fi' | 'Romance' | 'Mystery' | 'Fantasy' | 'Thriller';

export interface Character {
  name: string;
  role: string;
  avatar: string;
}

export interface StoryChoice {
  label: string;
  keywords: string[];
  reply: string;
  narration?: string;
  next: string;
}

export interface StoryNode {
  choices: StoryChoice[];
  fallback: StoryChoice;
}

export interface Story {
  id: string;
  title: string;
  logline: string;
  description: string;
  genre: Genre;
  image: string;
  character: Character;
  opening: {
    narration: string;
    message: string;
    node: string;
  };
  nodes: Record<string, StoryNode>;
}

export interface Message {
  id: string;
  sender: 'narrator' | 'character' | 'user';
  text: string;
}

export interface StorySession {
  storyId: string;
  nodeId: string;
  messages: Message[];
  choices: string[];
  step: number;
  complete: boolean;
}
