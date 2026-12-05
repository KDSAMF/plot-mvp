import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, BookOpen, Check, ChevronRight, Compass, LibraryBig, RotateCcw, Search } from 'lucide-react';
import { stories } from './data/stories';
import { createSession, playTurn } from './domain/storyEngine';
import { fetchAIStatus, requestAIReply } from './services/aiChat';
import type { Story, StorySession } from './types';
import './styles.css';

type View =
  | { name: 'discover' }
  | { name: 'library' }
  | { name: 'details'; storyId: string }
  | { name: 'chat'; storyId: string };

const STORAGE_KEY = 'plot.sessions.v1';
const STORAGE_UNAVAILABLE_NOTE = 'Browser storage is unavailable. Progress lasts for this visit only.';

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isMessage(value: unknown): boolean {
  return isObject(value)
    && typeof value.id === 'string'
    && typeof value.sender === 'string'
    && ['narrator', 'character', 'user'].includes(value.sender)
    && typeof value.text === 'string';
}

function isStorySession(value: unknown, storyId: string): value is StorySession {
  if (!isObject(value) || value.storyId !== storyId) return false;
  const story = stories.find((item) => item.id === storyId);
  return Boolean(story)
    && typeof value.nodeId === 'string'
    && Object.hasOwn(story!.nodes, value.nodeId)
    && Array.isArray(value.messages)
    && value.messages.every(isMessage)
    && Array.isArray(value.choices)
    && value.choices.every((choice) => typeof choice === 'string')
    && typeof value.step === 'number'
    && Number.isInteger(value.step)
    && value.step >= 0
    && typeof value.complete === 'boolean';
}

function loadSavedSessions(): Record<string, StorySession> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : {};
    if (!isObject(parsed)) return {};
    const validSessions: Record<string, StorySession> = {};
    for (const [storyId, session] of Object.entries(parsed)) {
      if (isStorySession(session, storyId)) validSessions[storyId] = session;
    }
    return validSessions;
  } catch {
    return {};
  }
}

function Brand() {
  return <div className="brand" aria-label="PLOT.">PLOT<span>.</span></div>;
}

function BottomNav({ active, onDiscover, onLibrary }: {
  active: 'discover' | 'library';
  onDiscover: () => void;
  onLibrary: () => void;
}) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button className={active === 'discover' ? 'active' : ''} onClick={onDiscover} aria-label="Discover">
        <Compass size={20} /><span>Discover</span>
      </button>
      <button className={active === 'library' ? 'active' : ''} onClick={onLibrary} aria-label="Library">
        <LibraryBig size={20} /><span>Library</span>
      </button>
    </nav>
  );
}

function Discover({ onOpen, onLibrary, storageAvailable }: {
  onOpen: (story: Story) => void;
  onLibrary: () => void;
  storageAvailable: boolean;
}) {
  const [featured, ...otherStories] = stories;
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = Boolean(normalizedQuery) || genre !== 'All';
  const matchingStories = stories.filter((story) =>
    (genre === 'All' || story.genre === genre)
      && `${story.title} ${story.logline} ${story.character.name}`.toLowerCase().includes(normalizedQuery),
  );
  const cardStories = isFiltering ? matchingStories : otherStories;

  return (
    <main className="discover-shell">
      <header className="topbar">
        <Brand />
        <span className="demo-badge"><span /> Local story demo</span>
      </header>

      <section className="discover-content">
        <div className="intro">
          <p className="eyebrow">Stories that answer back</p>
          <h1>You are the next chapter.</h1>
          <p className="intro-copy">Step into a world. Meet its characters. Change what happens next.</p>
        </div>

        <label className="search-bar">
          <Search size={19} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stories or characters"
            aria-label="Search stories"
          />
        </label>
        <div className="genre-filters" aria-label="Filter by genre">
          {['All', 'Sci-fi', 'Fantasy', 'Mystery', 'Romance'].map((item) => (
            <button key={item} className={genre === item ? 'active' : ''} aria-pressed={genre === item} onClick={() => setGenre(item)}>{item}</button>
          ))}
        </div>

        {!isFiltering && <button className="featured-story" onClick={() => onOpen(featured)} aria-label={`Open ${featured.title}`}>
          <img src={featured.image} alt="Earth seen from orbit" />
          <span className="featured-shade" />
          <span className="featured-topline">
            <span className="featured-label">Featured original</span>
            <span className="round-arrow"><ChevronRight size={20} /></span>
          </span>
          <span className="featured-copy">
            <span className="genre-label">{featured.genre} · Interactive</span>
            <strong>{featured.title}</strong>
            <span>{featured.logline}</span>
            <span className="featured-cta"><BookOpen size={17} /> Enter this world</span>
          </span>
        </button>}

        <div className="section-heading">
          <h2>{normalizedQuery ? 'Search results' : isFiltering ? genre : 'Find your world'}</h2>
          <span>{isFiltering ? `${cardStories.length} matches` : `${stories.length} original stories`}</span>
        </div>
        <div className="story-grid">
          {cardStories.map((story) => (
            <button className="story-card" key={story.id} onClick={() => onOpen(story)} aria-label={`Open ${story.title}`}>
              <span className="story-art">
                <img src={story.image} alt="" loading="lazy" />
                <span className="story-genre">{story.genre}</span>
              </span>
              <span className="story-card-copy">
                <strong>{story.title}</strong>
                <span>{story.logline}</span>
                <span className="story-byline"><img src={story.character.avatar} alt="" /> with {story.character.name}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="local-note"><Check size={15} /> {storageAvailable ? 'No sign-up. Demo progress saves in this browser.' : STORAGE_UNAVAILABLE_NOTE}</p>
      </section>
      <BottomNav active="discover" onDiscover={() => { setQuery(''); setGenre('All'); }} onLibrary={onLibrary} />
    </main>
  );
}

function Library({ sessions, onDiscover, onContinue, storageAvailable }: {
  sessions: Record<string, StorySession>;
  onDiscover: () => void;
  onContinue: (story: Story) => void;
  storageAvailable: boolean;
}) {
  const startedStories = stories.filter((story) => sessions[story.id]);

  return (
    <main className="library-shell">
      <header className="topbar"><Brand /><span className="demo-badge"><span /> Local story demo</span></header>
      <section className="library-content">
        <p className="eyebrow">Your collection</p>
        <h1>Pick up where you left off.</h1>
        {startedStories.length === 0 ? (
          <div className="empty-library">
            <BookOpen size={28} />
            <h2>Your next chapter is waiting.</h2>
            <p>{storageAvailable
              ? 'Start any story and it will appear here. Demo messages and choices stay on this device.'
              : 'Start any story and it will appear here for this visit. Browser storage is unavailable.'}</p>
            <button className="primary-button" onClick={onDiscover}>Explore stories <ChevronRight size={18} /></button>
          </div>
        ) : (
          <div className="continue-list">
            {startedStories.map((story) => {
              const session = sessions[story.id];
              return (
                <button key={story.id} className="continue-card" onClick={() => onContinue(story)} aria-label={`Continue ${story.title}`}>
                  <img src={story.image} alt="" />
                  <span className="continue-copy">
                    <span className="genre-label">{story.genre} · {session.complete ? 'Scene complete' : 'In progress'}</span>
                    <strong>{story.title}</strong>
                    <span>with {story.character.name}</span>
                    <span className="library-progress"><i><b style={{ width: `${Math.min(100, (session.step / 2) * 100)}%` }} /></i>{session.step} of 2 choices</span>
                  </span>
                  <span className="continue-arrow"><ChevronRight size={20} /></span>
                </button>
              );
            })}
          </div>
        )}
        <p className="local-note"><Check size={15} /> {storageAvailable ? 'Saved locally on this device.' : STORAGE_UNAVAILABLE_NOTE}</p>
      </section>
      <BottomNav active="library" onDiscover={onDiscover} onLibrary={() => {}} />
    </main>
  );
}

function StoryDetails({ story, hasProgress, onBack, onStart }: {
  story: Story;
  hasProgress: boolean;
  onBack: () => void;
  onStart: () => void;
}) {
  return (
    <main className="details-shell">
      <section className="details-visual">
        <img src={story.image} alt="" />
        <span className="details-shade" />
        <button className="icon-button back-floating" onClick={onBack} aria-label="Back to discover"><ArrowLeft /></button>
        <span className="details-genre">{story.genre} · PLOT. Original</span>
      </section>
      <section className="details-content">
        <p className="eyebrow">An interactive story</p>
        <h1>{story.title}</h1>
        <p className="details-logline">{story.logline}</p>
        <p className="details-description">{story.description}</p>

        <div className="cast-block">
          <p className="eyebrow">Your scene partner</p>
          <div className="cast-member">
            <img src={story.character.avatar} alt={story.character.name} />
            <div><strong>{story.character.name}</strong><span>{story.character.role}</span></div>
            <span className="online-dot" title="Ready to chat" />
          </div>
        </div>

        <div className="how-it-works">
          <span>01</span><p><strong>Choose or write freely.</strong> Your replies guide the scene.</p>
          <span>02</span><p><strong>Reach a different ending.</strong> Replay to take another path.</p>
        </div>

        <button className="primary-button" onClick={onStart}>
          {hasProgress ? 'Continue story' : 'Start story'} <ChevronRight size={19} />
        </button>
        <p className="button-note">Demo story engine · no AI account required</p>
      </section>
    </main>
  );
}

function StoryChat({ story, session, aiEnabled, pending, notice, storageAvailable, onBack, onTurn, onRestart }: {
  story: Story;
  session: StorySession;
  aiEnabled: boolean;
  pending: boolean;
  notice: string | null;
  storageAvailable: boolean;
  onBack: () => void;
  onTurn: (text: string) => void;
  onRestart: () => void;
}) {
  const [draft, setDraft] = useState('');
  const messageList = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messageList.current) messageList.current.scrollTop = messageList.current.scrollHeight;
  }, [session.messages.length]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim() || pending) return;
    onTurn(draft);
    setDraft('');
  }

  return (
    <main className="chat-shell">
      <header className="chat-header">
        <button className="icon-button" onClick={onBack} aria-label="Back to story details"><ArrowLeft /></button>
        <img className="chat-avatar" src={story.character.avatar} alt="" />
        <div className="chat-person">
          <strong>{story.character.name}</strong>
          <span className={aiEnabled ? 'ai-status' : ''}><i /> {aiEnabled ? 'AI connected' : 'Scripted demo'}</span>
        </div>
        <button className="icon-button" onClick={onRestart} aria-label="Restart story" disabled={pending}><RotateCcw size={19} /></button>
      </header>
      <div className="scene-meter"><span style={{ width: `${Math.min(100, (session.step / 2) * 100)}%` }} /></div>

      <div className="message-list" ref={messageList}>
        <div className="scene-label"><span /> Scene one <span /></div>
        {session.messages.map((message) => {
          if (message.sender === 'narrator') {
            return <p className="narration" key={message.id}>{message.text}</p>;
          }
          return (
            <div className={`message-row ${message.sender}`} key={message.id}>
              {message.sender === 'character' && <img src={story.character.avatar} alt="" />}
              <div>
                {message.sender === 'character' && <span className="message-author">{story.character.name}</span>}
                <p>{message.text}</p>
              </div>
            </div>
          );
        })}
        {pending && (
          <div className="message-row character thinking-row">
            <img src={story.character.avatar} alt="" />
            <div><span className="message-author">{story.character.name}</span><p>Thinking about your reply…</p></div>
          </div>
        )}
        {session.complete && (
          <div className="ending-card">
            <span className="eyebrow">Scene complete</span>
            <h2>You changed this story.</h2>
            <p>Try another choice to discover a different path.</p>
            <button onClick={onRestart}><RotateCcw size={16} /> Replay scene</button>
          </div>
        )}
      </div>

      <div className="chat-controls">
        {!session.complete && session.choices.length > 0 && (
          <div className="choice-area">
            <span className="choice-label">Shape what happens next</span>
            <div className="choices">
              {session.choices.map((choice) => <button key={choice} disabled={pending} onClick={() => onTurn(choice)}>{choice}</button>)}
            </div>
          </div>
        )}
        {!session.complete && (
          <form className="message-form" onSubmit={submit}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Or write your own reply…"
              aria-label="Your reply"
              maxLength={300}
              disabled={pending}
            />
            <button type="submit" aria-label="Send message" disabled={pending || !draft.trim()}><ArrowUp size={20} /></button>
          </form>
        )}
        {notice && <p className="ai-notice" role="status">{notice}</p>}
        <span className="engine-note">{!storageAvailable
          ? STORAGE_UNAVAILABLE_NOTE
          : aiEnabled ? 'AI-generated replies · Your choices still shape the scene' : 'Scripted demo responses · Your progress is saved locally'}</span>
      </div>
    </main>
  );
}

export default function App() {
  const [view, setView] = useState<View>({ name: 'discover' });
  const [sessions, setSessions] = useState<Record<string, StorySession>>(loadSavedSessions);

  const [aiConfigured, setAiConfigured] = useState(false);
  const [pendingStoryIds, setPendingStoryIds] = useState<Set<string>>(() => new Set());
  const [storyAIStates, setStoryAIStates] = useState<Record<string, {
    aiEnabled?: boolean;
    notice: string | null;
  }>>({});
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [sessions]);

  useEffect(() => {
    let active = true;
    void fetchAIStatus().then((configured) => {
      if (active) setAiConfigured(configured);
    });
    return () => { active = false; };
  }, []);

  if (view.name === 'discover') {
    return <Discover
      onOpen={(story) => setView({ name: 'details', storyId: story.id })}
      onLibrary={() => setView({ name: 'library' })}
      storageAvailable={storageAvailable}
    />;
  }

  if (view.name === 'library') {
    return (
      <Library
        sessions={sessions}
        storageAvailable={storageAvailable}
        onDiscover={() => setView({ name: 'discover' })}
        onContinue={(story) => setView({ name: 'chat', storyId: story.id })}
      />
    );
  }

  const story = stories.find((item) => item.id === view.storyId) ?? stories[0];
  if (view.name === 'details') {
    return (
      <StoryDetails
        story={story}
        hasProgress={Boolean(sessions[story.id])}
        onBack={() => setView({ name: 'discover' })}
        onStart={() => {
          setSessions((current) => current[story.id] ? current : { ...current, [story.id]: createSession(story) });
          setView({ name: 'chat', storyId: story.id });
        }}
      />
    );
  }

  const session = sessions[story.id] ?? createSession(story);
  return (
    <StoryChat
      story={story}
      session={session}
      aiEnabled={storyAIStates[story.id]?.aiEnabled ?? aiConfigured}
      pending={pendingStoryIds.has(story.id)}
      notice={storyAIStates[story.id]?.notice ?? null}
      storageAvailable={storageAvailable}
      onBack={() => setView({ name: 'details', storyId: story.id })}
      onTurn={(text) => {
        const startingSession = sessions[story.id] ?? createSession(story);
        if (pendingStoryIds.has(story.id)) return;
        setStoryAIStates((current) => ({
          ...current,
          [story.id]: { ...(current[story.id] ?? {}), notice: null },
        }));
        if (!aiConfigured) {
          setSessions((current) => ({
            ...current,
            [story.id]: playTurn(current[story.id] ?? startingSession, story, text),
          }));
          return;
        }
        setPendingStoryIds((current) => {
          const next = new Set(current);
          next.add(story.id);
          return next;
        });
        void (async () => {
          try {
            const reply = await requestAIReply({ storyId: story.id, messages: startingSession.messages, input: text });
            setStoryAIStates((current) => ({
              ...current,
              [story.id]: { aiEnabled: true, notice: null },
            }));
            setSessions((current) => ({
              ...current,
              [story.id]: playTurn(current[story.id] ?? startingSession, story, text, reply),
            }));
          } catch {
            setStoryAIStates((current) => ({
              ...current,
              [story.id]: {
                aiEnabled: false,
                notice: 'AI unavailable. This reply used the scripted story engine.',
              },
            }));
            setSessions((current) => ({
              ...current,
              [story.id]: playTurn(current[story.id] ?? startingSession, story, text),
            }));
          } finally {
            setPendingStoryIds((current) => {
              const next = new Set(current);
              next.delete(story.id);
              return next;
            });
          }
        })();
      }}
      onRestart={() => setSessions((current) => ({ ...current, [story.id]: createSession(story) }))}
    />
  );
}
