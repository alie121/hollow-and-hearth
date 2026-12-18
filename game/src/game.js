import { makeDeck, SUITS } from './cards.js';

export const MAX_LIFE = 18;
const enemyNames = ['The Keeper of Ash','Mara, the Last Bell','The Quiet Collector','Old Rowan'];
const relics = [
  { icon:'♧', title:'Moss in the Hem', desc:'First win each duel heals 1.' },
  { icon:'✧', title:'A Match Kept Dry', desc:'Ember cards carry a little more heat.' },
  { icon:'⌁', title:'The Wind’s Receipt', desc:'A repeated suit gathers momentum.' }
];

export function newGame(seed = Date.now()) {
  const deck = makeDeck(seed);
  return {
    seed,
    round: 0,
    phase: 'title',
    playerLife: MAX_LIFE,
    enemyLife: MAX_LIFE,
    deck,
    hand: [],
    enemyHand: [],
    spentPlayer: [],
    spentEnemy: [],
    log: [],
    score: { wins: 0, losses: 0, ties: 0 },
    streak: 0,
    lastPlayerSuit: null,
    playerPlayedThisDuel: false,
    busy: false,
    sound: false,
    enemyName: enemyNames[Math.floor((seed >>> 4) % enemyNames.length)],
    relic: relics[seed % relics.length],
    lastResult: null
  };
}

export function beginGame(state) {
  const next = { ...state, phase: 'playing', round: 0, playerLife: MAX_LIFE, enemyLife: MAX_LIFE,
    deck: makeDeck(state.seed), hand: [], enemyHand: [], spentPlayer: [], spentEnemy: [],
    score: { wins: 0, losses: 0, ties: 0 }, streak: 0, lastPlayerSuit: null,
    playerPlayedThisDuel: false, lastResult: null, log: [] };
  deal(next);
  return next;
}

export function deal(state) {
  while (state.hand.length < 5 && state.deck.length) state.hand.push(state.deck.pop());
  while (state.enemyHand.length < 4 && state.deck.length) state.enemyHand.push(state.deck.pop());
}

export function suitEdge(a, b) {
  // Four seasons turn like a wheel: Root over Gild, Gild over Gale, Gale over Ember, Ember over Root.
  return (a - b + 4) % 4 === 1;
}

export function enemyIntent(state) {
  if (!state.enemyHand.length) return 'No cards left';
  const danger = state.enemyLife <= 7;
  const candidates = state.enemyHand.map(card => {
    const beat = state.hand.some(player => suitEdge(player.suit, card.suit));
    return { card, score: card.base + (beat ? -3 : 1) + (danger && card.rank >= 8 ? 2 : 0) + (card.suit === (state.lastPlayerSuit ?? -1) ? 1 : 0) };
  });
  candidates.sort((a,b) => a.score - b.score || a.card.rank - b.card.rank);
  return `${SUITS[candidates[0].card.suit].name} / ${danger ? 'guarded' : 'testing'}`;
}

export function chooseEnemyCard(state) {
  const sorted = state.enemyHand.slice().sort((a,b) => {
    const aCanBeCountered = state.hand.some(c => suitEdge(c.suit,a.suit)) ? 1 : 0;
    const bCanBeCountered = state.hand.some(c => suitEdge(c.suit,b.suit)) ? 1 : 0;
    const aValue = a.base + (state.enemyLife < 8 ? 1 : 0) - aCanBeCountered * 2;
    const bValue = b.base + (state.enemyLife < 8 ? 1 : 0) - bCanBeCountered * 2;
    return aValue - bValue || a.rank-b.rank;
  });
  return sorted[0];
}

export function resolveRound(state, playerCardId) {
  const playerCard = state.hand.find(card => card.id === playerCardId);
  if (!playerCard || state.busy || state.phase !== 'playing') return state;
  const enemyCard = chooseEnemyCard(state);
  if (!enemyCard) return { ...state, phase:'loss', busy:false };

  const playerStrength = playerCard.base + (suitEdge(playerCard.suit, enemyCard.suit) ? 2 : 0)
    + (state.streak && state.lastPlayerSuit === playerCard.suit ? Math.min(2, state.streak) : 0)
    + (playerCard.ability.name === 'Bargain' && state.playerLife > 1 ? 3 : 0);
  const enemyStrength = enemyCard.base + (suitEdge(enemyCard.suit, playerCard.suit) ? 2 : 0)
    + (state.enemyLife < 8 && enemyCard.rank >= 9 ? 2 : 0);
  let playerLife = state.playerLife;
  let enemyLife = state.enemyLife;
  let result = 'tie';
  let message = '';

  if (playerStrength > enemyStrength) {
    result = 'win';
    let damage = 2 + Math.floor((playerStrength - enemyStrength) / 5);
    if (playerCard.ability.name === 'Kindle' && suitEdge(playerCard.suit, enemyCard.suit)) damage += 2;
    enemyLife = Math.max(0, enemyLife - damage);
    if (playerCard.ability.name === 'Mend' || playerCard.ability.name === 'Bloom') playerLife = Math.min(MAX_LIFE, playerLife + 2);
    if (playerCard.ability.name === 'Tether') playerLife = Math.min(MAX_LIFE, playerLife + 1);
    if (!state.playerPlayedThisDuel && state.relic.title === 'Moss in the Hem') playerLife = Math.min(MAX_LIFE, playerLife + 1);
    message = `You take ${damage} warmth from the Keeper.`;
  } else if (playerStrength < enemyStrength) {
    result = 'loss';
    const blocked = playerCard.ability.name === 'Stillness' ? 1 : 0;
    const damage = Math.max(1, 2 + Math.floor((enemyStrength - playerStrength) / 5) - blocked);
    playerLife = Math.max(0, playerLife - damage);
    if (playerCard.ability.name === 'Flare') enemyLife = Math.max(0, enemyLife - 1);
    message = `The Keeper takes ${damage} warmth from you.`;
  } else {
    playerLife = Math.max(0, playerLife - 1);
    enemyLife = Math.max(0, enemyLife - 1);
    message = 'A hard tie. Both fires gutter.';
  }

  const next = { ...state, playerLife, enemyLife, round:state.round + 1,
    hand:state.hand.filter(c => c.id !== playerCard.id), enemyHand:state.enemyHand.filter(c => c.id !== enemyCard.id),
    spentPlayer:[...state.spentPlayer,playerCard], spentEnemy:[...state.spentEnemy,enemyCard],
    score:{ ...state.score, wins:state.score.wins + (result==='win' ? 1 : 0), losses:state.score.losses + (result==='loss' ? 1 : 0), ties:state.score.ties + (result==='tie' ? 1 : 0) },
    streak:result==='win' ? state.streak + 1 : 0,
    lastPlayerSuit:playerCard.suit, playerPlayedThisDuel:true,
    busy:true, lastResult:{ result, playerCard, enemyCard, playerStrength, enemyStrength, message },
    log:[{ result, text:message },...state.log].slice(0,3) };
  return next;
}

export function finishRound(state) {
  if (!state.busy) return state;
  if (state.enemyLife <= 0) return { ...state, phase:'win', busy:false };
  if (state.playerLife <= 0) return { ...state, phase:'loss', busy:false };
  if (state.round >= 8 || (!state.hand.length && !state.deck.length)) {
    if (state.playerLife > state.enemyLife) return { ...state, phase:'win', busy:false };
    if (state.playerLife < state.enemyLife) return { ...state, phase:'loss', busy:false };
    return { ...state, phase:'win', busy:false };
  }
  const next = { ...state, busy:false, lastResult:null };
  deal(next);
  return next;
}
