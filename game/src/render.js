const $ = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function renderTitle(root, start) {
  root.replaceChildren();
  const layout = $('div','title-layout');
  const copy = $('div','title-copy');
  copy.append($('div','eyebrow','A SOLO CARD DUEL · 8 ROUNDS'));
  const title = $('h1');
  title.append(document.createTextNode('Hollow '));
  const em = $('em'); em.textContent = '&'; title.append(em, document.createTextNode(' Hearth'));
  copy.append(title);
  copy.append($('p','lede','The forest is going quiet. A keeper of old embers has challenged you for the last flame.'));
  copy.append($('p','story','Four suits turn in a wheel. Read the Keeper’s intent, play the card that answers it, and keep enough warmth to see the morning.'));
  const row = $('div','cta-row');
  const button = $('button','button','Begin the duel');
  button.addEventListener('click', start);
  row.append(button,$('span','helper','8 CLASHES · ONE LAST LIGHT'));
  copy.append(row);
  const art = $('div','title-art');
  art.append($('div','halo'),$('span','sigil s1','✦'),$('span','sigil s2','❋'),$('span','sigil s3','⌁'));
  const spread = $('div','card-spread');
  for (const [letter, cls, icon, name] of [['B','a','✳','EMBER'],['G','b','⌁','GALE'],['R','c','❋','ROOT']]) {
    const card = $('div',`art-card ${cls}`);
    card.append($('small','',name),$('b','',icon),$('i','',`The ${name.toLowerCase()} suit`));
    spread.append(card);
  }
  art.append(spread);
  layout.append(copy,art);
  root.append(layout);
}

function lifePanel(label, life, max, right = false) {
  const block = $('div',`life-block${right?' right':''}`);
  block.append($('div','life-meta',label),$('div','life-num',String(life)));
  const meter = $('div','life-meter');
  const fill = $('span'); fill.style.width = `${Math.max(0,life/max*100)}%`; meter.append(fill);
  block.append(meter);
  return block;
}

function cardFace(card, index, play, disabled = false) {
  const button = $('button',`card ${card.color}${disabled?' disabled':''}`);
  button.type = 'button'; button.style.setProperty('--i',index); button.setAttribute('aria-label',`${card.suitName} ${card.rank}, ${card.name}, ${card.ability.name}: ${card.ability.text}`);
  const corner = $('span','corner',`${card.rank}`);
  const cost = $('span','cost',String(card.rank <= 4 ? 1 : card.rank <= 8 ? 2 : 3));
  button.append(corner,cost,$('span','big-suit',card.icon),$('span','card-name',card.name.toUpperCase()),$('span','card-ability',card.ability.name));
  const bottom = $('span','corner bottom',`${card.rank} · ${card.icon}`); button.append(bottom);
  if (!disabled) button.addEventListener('click',play);
  return button;
}

function playedCard(card, strength, side) {
  const node = $('div',`played ${side} ${card.color}`);
  node.append($('span','pval',String(strength)),$('span','psuit',card.icon),$('span','pname',card.name.toUpperCase()));
  return node;
}

export function renderTable(root, state, handlers) {
  root.replaceChildren();
  const wrap = $('div','table-wrap');
  const table = $('section','table');
  const head = $('div','table-head');
  head.append($('div','round-label',`CLASH ${String(Math.max(1,state.round)).padStart(2,'0')} / 08`));
  const pips = $('div','round-pips');
  for (let i=0;i<8;i++) { const pip=$('span',`pip${i<state.round?' done':''}`); pips.append(pip); }
  head.append(pips,$('div','table-title','The last fire of Bramblewood'));
  table.append(head);

  const opponent = $('div','opponent');
  opponent.append($('div','avatar','♜'));
  const identity = $('div'); identity.append($('div','who',state.enemyName),$('div','subtitle','Keeper of the old hearth'));
  opponent.append(identity);
  const intent = $('div','intent'); intent.append(document.createTextNode('INTENT  ')); const b=$('b');b.textContent=handlers.intent;intent.append(b);opponent.append(intent);
  table.append(opponent);

  const backs = $('div','enemy-row');
  const visible = Math.max(0,Math.min(3,state.enemyHand.length));
  for(let i=0;i<visible;i++) backs.append($('div','back-card','✳'));
  for(let i=0;i<state.spentEnemy.length;i++) {
    const c=state.spentEnemy[state.spentEnemy.length-1-i];
    const face=$('div',`enemy-card ${c.color}`);face.append($('span','val',String(c.rank)),$('span','suit',c.icon),$('small','',c.name.toUpperCase()));backs.append(face);
  }
  if (!backs.children.length) backs.append($('span','subtitle','The Keeper has no cards left.'));
  table.append(backs,$('div','divider'));

  const center=$('div','center-stage');
  center.append(lifePanel('YOUR WARMTH',state.playerLife,18),$('div','clash'),lifePanel('KEEPER’S WARMTH',state.enemyLife,18,true));
  const clash=center.children[1];
  if(state.lastResult){
    clash.append(playedCard(state.lastResult.enemyCard,state.lastResult.enemyStrength,'enemy'),playedCard(state.lastResult.playerCard,state.lastResult.playerStrength,'player'));
    const label=state.lastResult.result==='win'?'YOU WIN THIS CLASH':state.lastResult.result==='loss'?'THE KEEPER WINS':'A SHARED TIE';
    center.append($('div','last-result',label));
  } else clash.append($('div','empty-seal','PLAY A CARD\nTO REVEAL THE CLASH'));
  table.append(center,$('div','divider'));

  const player=$('div','player-strip'); player.append($('div','avatar','✧'));
  const yourself=$('div');yourself.append($('div','who','You, the last wayfinder'),$('div','subtitle',`${state.hand.length} cards in hand · ${state.deck.length} unseen in the wood`));player.append(yourself);
  table.append(player);
  const hand=$('div','your-hand');
  state.hand.forEach((card,i)=>hand.append(cardFace(card,i,()=>handlers.play(card.id),state.busy)));
  table.append(hand,$('div','turn-note',state.busy?'THE CLASH SETTLES…':state.hand.length?document.createTextNode('CHOOSE YOUR CARD · SUIT BEATS TURN CLOCKWISE'):document.createTextNode('NO CARDS REMAIN')));
  wrap.append(table);

  const aside=$('aside','table-aside');
  const score=$('section','sidepanel');score.append($('h3','','This duel'));
  for(const [label,value] of [['Clashes won',state.score.wins],['Clashes lost',state.score.losses],['Ties',state.score.ties],['Winning streak',state.streak]]){
    const line=$('div','score-line');line.append($('span','',label),$('strong','',String(value)));score.append(line);
  }
  aside.append(score);
  const relic=$('section','sidepanel');relic.append($('h3','','Keepsake'));
  const r=$('div','relic');r.append($('div','relic-icon',state.relic.icon));const rt=$('div');rt.append($('div','relic-title',state.relic.title),$('div','relic-desc',state.relic.desc));r.append(rt);relic.append(r);aside.append(relic);
  const journal=$('section','sidepanel');journal.append($('h3','','By the fire'));
  const log=$('div','log');
  if(!state.log.length) log.append($('p','','The Keeper watches your hand.'));
  else state.log.forEach(item=>{const p=$('p',item.result==='win'?'good':item.result==='loss'?'bad':'',`› ${item.text}`);log.append(p);});
  journal.append(log);aside.append(journal);
  const action=$('div','side-action');const button=$('button','button secondary',state.busy?'Settling…':'How to play');button.disabled=state.busy;button.addEventListener('click',handlers.rules);action.append(button);aside.append(action);
  wrap.append(aside);root.append(wrap);
}

export function renderResult(root, state, restart) {
  root.replaceChildren();
  const won=state.phase==='win';
  const box=$('section',`result-card ${won?'win':'loss'}`);
  box.append($('div','result-icon',won?'✦':'⌁'),$('div','eyebrow',won?'THE FIRE IS YOURS':'THE FLAME GOES QUIET'),$('h2','',won?'Morning, at last.':'Not this winter.'));
  const text=won?'The Keeper lowers their lantern. You carried the last warmth through eight clashes, and Bramblewood will see another spring.':'The Keeper takes the last flame. The wood remembers your courage; another hand may yet read the suits more wisely.';
  box.append($('p','',text));
  const stats=$('div','result-stats');
  for(const [label,value] of [['CLASHES WON',state.score.wins],['CLASHES LOST',state.score.losses],['WARMTH LEFT',state.playerLife]]){const item=$('div');item.append($('strong','',String(value)),document.createTextNode(label));stats.append(item);}
  box.append(stats);
  const button=$('button','button',won?'Play another duel':'Try the duel again');button.addEventListener('click',restart);box.append(button);
  root.append(box);
}

export function showRules() {
  return window.confirm('HOW TO PLAY\n\nPlay one card each clash. Suits turn clockwise: Root beats Gild, Gild beats Gale, Gale beats Ember, Ember beats Root. The higher strength wins and deals 2 warmth; a larger gap adds damage.\n\nRead the Keeper’s intent to see the suit they plan to play. Keep your warmth above zero and theirs at zero—or finish eight clashes with more warmth. Card names carry small abilities; repeated wins build a streak when you stay in the same suit.\n\nClick a card or press 1–5.');
}
