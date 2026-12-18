export const SUITS = [
  { key: 'green', name: 'Root', icon: '❋', color: 'green', flavor: 'tend' },
  { key: 'red', name: 'Ember', icon: '✳', color: 'red', flavor: 'burn' },
  { key: 'blue', name: 'Gale', icon: '⌁', color: 'blue', flavor: 'drift' },
  { key: 'gold', name: 'Gild', icon: '✦', color: 'gold', flavor: 'glint' }
];

const glyphs = ['◈','⌘','⌖','♜','⟡','⌂','⌬','⟢','⟁','⌇','⬡','◉'];
const names = ['Wayfinder','Hearthling','Mothkeeper','Bellsmith','Raincaller','Foxglove','Stargazer','Mosswitch','Glasswright','Larkspur','Dawnkeeper','Nightjar'];
const abilities = [
  { name:'Kindle', text:'Deal 2 extra damage if your suit counters theirs.' },
  { name:'Mend', text:'Restore 2 warmth when you win a clash.' },
  { name:'Echo', text:'Repeat your last suit bonus.' },
  { name:'Bargain', text:'Spend 1 warmth for +3 strength.' },
  { name:'Stillness', text:'Take 1 less damage this round.' },
  { name:'Flare', text:'Deal 1 damage even when you lose.' },
  { name:'Gather', text:'Gain 1 warmth on a tie.' },
  { name:'Veil', text:'Hide your strength until the reveal.' },
  { name:'Tether', text:'If you win, steal 1 warmth.' },
  { name:'Bloom', text:'If you win, draw a card.' },
  { name:'Reroute', text:'The next suit in the cycle is strong.' },
  { name:'Anchor', text:'Your strength cannot be lowered.' }
];

export function makeDeck(seed = Date.now()) {
  let state = seed >>> 0;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const deck = [];
  for (let rank = 1; rank <= 12; rank++) {
    for (let suit = 0; suit < SUITS.length; suit++) {
      const idx = (rank * 7 + suit * 3) % 12;
      deck.push({
        id: `${rank}-${suit}`, rank, suit,
        suitName: SUITS[suit].name, icon: SUITS[suit].icon, color: SUITS[suit].color,
        name: names[idx], ability: abilities[idx], glyph: glyphs[idx],
        base: rank + 1
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function getCardStrength(card, state, playedSuit) {
  let value = card.base;
  const relation = (playedSuit - card.suit + 4) % 4;
  if (relation === 1) value += 2;
  if (card.ability.name === 'Bargain' && state.playerLife > 1) value += 3;
  if (state.streak > 0 && state.lastPlayerSuit === card.suit) value += Math.min(2, state.streak);
  return value;
}

export function canPlay(card, state) {
  return state.round < 8 && !state.busy && state.phase === 'playing' && state.hand.some(c => c.id === card.id);
}
