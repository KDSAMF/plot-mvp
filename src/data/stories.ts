import type { Story } from '../types';

export const stories: Story[] = [
  {
    id: 'venus',
    title: 'The Last Train to Venus',
    logline: 'A missing train. A familiar voice. One way home.',
    description: 'At a station that appears only during eclipses, you meet a cartographer who claims she once knew you on another planet. The last train is boarding, and your name is already on the passenger list.',
    genre: 'Sci-fi',
    image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1400&q=85',
    character: {
      name: 'Mara Voss',
      role: 'Rogue cartographer',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80',
    },
    opening: {
      narration: '23:47 · Meridian Station. The departure board flickers: VENUS — BOARDING NOW.',
      message: 'You can see it too. Tell me I’m not losing my mind.',
      node: 'platform',
    },
    nodes: {
      platform: {
        choices: [
          {
            label: 'Follow the signal',
            keywords: ['follow', 'signal', 'run', 'train'],
            reply: 'Mara breaks into a run. “Then stay close. The train is waking up.”',
            narration: 'A hidden door slides open beneath the departure board. Cold air carries the sound of an engine.',
            next: 'carriage',
          },
          {
            label: 'Ask what she knows',
            keywords: ['ask', 'know', 'wait', 'talk'],
            reply: '“I know you left me there once.” Mara’s voice softens. “This time, ask me before you choose.”',
            next: 'truth',
          },
        ],
        fallback: {
          label: 'Continue',
          keywords: [],
          reply: 'Mara listens without interrupting. “Whatever brought you here, it knew you would find me. Now we move.”',
          next: 'carriage',
        },
      },
      carriage: {
        choices: [
          {
            label: 'Open the sealed door',
            keywords: ['open', 'door', 'enter'],
            reply: 'Beyond the door, a thousand sleeping passengers turn toward you. Mara reaches for your hand. “Still think we arrived alone?”',
            next: 'ending-open',
          },
          {
            label: 'Destroy Mara’s map',
            keywords: ['destroy', 'map', 'burn'],
            reply: 'The map burns blue. Every window becomes a mirror, and in each reflection you are wearing the conductor’s uniform.',
            next: 'ending-map',
          },
        ],
        fallback: {
          label: 'Continue',
          keywords: [],
          reply: 'Mara nods slowly. “Then we do it together.” The sealed door opens at your touch.',
          next: 'ending-open',
        },
      },
      truth: {
        choices: [
          {
            label: 'Trust Mara',
            keywords: ['trust', 'believe', 'stay'],
            reply: 'She exhales. “Then remember this: Venus was never the destination. It was where we hid the sky.” The station folds into starlight.',
            next: 'ending-trust',
          },
          {
            label: 'Alert the conductor',
            keywords: ['alert', 'conductor', 'report'],
            reply: 'The conductor arrives wearing your face. “Thank you,” it says. “We have been looking for both of you.”',
            next: 'ending-conductor',
          },
        ],
        fallback: {
          label: 'Continue',
          keywords: [],
          reply: '“That is enough for now.” Mara offers her hand, and this time you take it.',
          next: 'ending-trust',
        },
      },
      'ending-open': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-open' } },
      'ending-map': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-map' } },
      'ending-trust': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-trust' } },
      'ending-conductor': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-conductor' } },
    },
  },
  {
    id: 'hollow-crown',
    title: 'Heirs of the Hollow Crown',
    logline: 'The exiled prince needs your help to steal back a throne.',
    description: 'On the night of the coronation, an exiled prince pulls you into a hidden passage. He does not want a rescue. He wants an accomplice.',
    genre: 'Fantasy',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=85',
    character: {
      name: 'Prince Elian',
      role: 'The crown’s exiled heir',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    },
    opening: {
      narration: 'The coronation bells begin. Behind the tapestry, someone catches your wrist.',
      message: 'Whatever they told you about me, I need you to forget it for exactly one hour.',
      node: 'passage',
    },
    nodes: {
      passage: {
        choices: [
          { label: 'Help him steal the crown', keywords: ['help', 'steal', 'crown'], reply: 'Elian smiles for the first time. “Good. I was hoping you would be trouble.” Ahead, the crown waits beneath a spell only you can break.', next: 'vault' },
          { label: 'Demand the truth first', keywords: ['truth', 'demand', 'why'], reply: '“The crown eats its wearer’s memories.” His smile vanishes. “My brother does not know. Will you still help me reach it?”', next: 'vault' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'Elian considers your words. “Fair enough. Stay close, and judge me after we survive the vault.”', next: 'vault' },
      },
      vault: {
        choices: [
          { label: 'Break the spell', keywords: ['break', 'spell', 'magic'], reply: 'The spell shatters. Every forgotten memory in the kingdom returns at once, and the people outside begin chanting Elian’s name.', next: 'ending-free' },
          { label: 'Wear the crown yourself', keywords: ['wear', 'myself', 'take'], reply: 'Gold closes around your temples. Elian calls your name, but you can already feel his face slipping from your memory.', next: 'ending-crown' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'Elian trusts your plan. You strike the spell together, and the vault erupts in white light.', next: 'ending-free' },
      },
      'ending-free': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-free' } },
      'ending-crown': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-crown' } },
    },
  },
  {
    id: 'room-314',
    title: 'Midnight at Room 314',
    logline: 'The hotel denies the room exists. Your key says otherwise.',
    description: 'A journalist with nowhere left to hide hands you a cassette tape. At midnight, Room 314 appears on the hotel register—with your name inside it.',
    genre: 'Mystery',
    image: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1000&q=85',
    character: {
      name: 'June Park',
      role: 'Investigative journalist',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80',
    },
    opening: {
      narration: '00:00 · Hotel Bellwether. The elevator opens on a third floor with no room 313.',
      message: 'If anyone asks, we never met. If you find the tape, do the opposite of everything I just said.',
      node: 'hallway',
    },
    nodes: {
      hallway: {
        choices: [
          { label: 'Take the cassette', keywords: ['take', 'cassette', 'tape'], reply: 'The tape is warm. Your own voice whispers from it: “June is not the one you should be afraid of.” Room 314 clicks open.', next: 'room' },
          { label: 'Ask June who is coming', keywords: ['ask', 'who', 'coming'], reply: 'June looks past you. “The version of us that checked in yesterday.” The elevator numbers begin counting down.', next: 'room' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'June presses the cassette into your palm. “Keep talking. It helps me know you are still you.”', next: 'room' },
      },
      room: {
        choices: [
          { label: 'Play the tape', keywords: ['play', 'tape', 'listen'], reply: 'The recording predicts every word you say—until you hear June scream. You now have thirty seconds to stop what happens next.', next: 'ending-tape' },
          { label: 'Lock the door', keywords: ['lock', 'door', 'hide'], reply: 'The lock turns from the other side. June goes pale. “We are not locking anyone out. We just locked ourselves in.”', next: 'ending-lock' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'June follows your lead. The tape begins to play, although neither of you touched the recorder.', next: 'ending-tape' },
      },
      'ending-tape': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-tape' } },
      'ending-lock': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-lock' } },
    },
  },
  {
    id: 'convenient-stranger',
    title: 'The Duke’s Convenient Stranger',
    logline: 'One fake courtship. Two very real secrets.',
    description: 'To avoid an arranged engagement, the city’s most guarded duke asks you to pretend you are already in love. His rival seems to know it is an act.',
    genre: 'Romance',
    image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=85',
    character: {
      name: 'Adrian Vale',
      role: 'A duke avoiding an engagement',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
    },
    opening: {
      narration: 'The Winter Ball · One dance before the engagement announcement.',
      message: 'You look like you need an escape too. Shall we give them something worth talking about?',
      node: 'ballroom',
    },
    nodes: {
      ballroom: {
        choices: [
          { label: 'Take his hand and dance', keywords: ['hand', 'dance', 'yes'], reply: 'Adrian draws you into the waltz. “That was convincing.” His thumb brushes your glove. “Almost too convincing.”', next: 'balcony' },
          { label: 'Negotiate your price', keywords: ['price', 'negotiate', 'money'], reply: 'He laughs, genuinely surprised. “Honest and expensive. I like you already. Name your terms on the balcony.”', next: 'balcony' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'Adrian listens, then offers his arm. “A better answer than I expected. Come—we have an audience.”', next: 'balcony' },
      },
      balcony: {
        choices: [
          { label: 'Admit you want a real date', keywords: ['real', 'date', 'admit'], reply: 'The performance leaves his face. “Good,” he says quietly. “Because I was dreading the moment this became pretend again.”', next: 'ending-real' },
          { label: 'Kiss him for the cameras', keywords: ['kiss', 'camera', 'pretend'], reply: 'The cameras flash. Adrian pulls back only far enough to whisper, “For the record, that part was not in our agreement.”', next: 'ending-kiss' },
        ],
        fallback: { label: 'Continue', keywords: [], reply: 'Adrian’s guarded expression softens. “Then no more scripts. Just tell me what you want.”', next: 'ending-real' },
      },
      'ending-real': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-real' } },
      'ending-kiss': { choices: [], fallback: { label: 'Continue', keywords: [], reply: 'Scene complete.', next: 'ending-kiss' } },
    },
  },
];
