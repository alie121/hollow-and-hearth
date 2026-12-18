import { beginGame, enemyIntent, finishRound, newGame, resolveRound } from './game.js';
import { renderResult, renderTable, renderTitle, showRules } from './render.js';

const screen = document.querySelector('#screen');
let state = newGame();
let audioContext = null;

function draw() {
  if (state.phase === 'title') renderTitle(screen, start);
  else if (state.phase === 'playing') renderTable(screen, state, { play, rules: showRules, intent: enemyIntent(state) });
  else renderResult(screen, state, start);
  document.querySelector('#sound-label').textContent = state.sound ? 'SOUND ON' : 'SOUND OFF';
  document.querySelector('#sound-toggle').setAttribute('aria-pressed',String(state.sound));
}
function tone(frequency, duration = .12, type = 'sine', volume = .035) {
  if (!state.sound) return;
  try { audioContext ??= new AudioContext(); const osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type=type;osc.frequency.value=frequency;gain.gain.setValueAtTime(volume,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);
  } catch { /* Audio is optional; the game runs without it. */ }
}
function start() {
  state = beginGame({ ...state, seed:Date.now() ^ Math.floor(Math.random()*0xffffffff) });
  tone(392,.18,'triangle'); draw();
}
function play(id) {
  const next=resolveRound(state,id); if(next===state)return;
  state=next; draw(); tone(180,.2,'triangle',.05);
  window.setTimeout(()=>{state=finishRound(state);tone(state.phase==='win'?660:state.phase==='loss'?140:440,.22,'sine');draw();},800);
}
document.querySelector('#sound-toggle').addEventListener('click',()=>{state={...state,sound:!state.sound};if(state.sound)tone(523);draw();});
document.addEventListener('keydown',event=>{
  if(state.phase==='title'&&(event.key==='Enter'||event.key===' ')){event.preventDefault();start();return;}
  if(state.phase==='playing'&&/^[1-5]$/.test(event.key)){const card=state.hand[Number(event.key)-1];if(card)play(card.id);}
});
draw();
