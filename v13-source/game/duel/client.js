'use strict';

const $ = id => document.getElementById(id);
const apiBase = new URL(document.querySelector('meta[name="astralys-duel-api"]').content||location.origin);
const storageKey = 'astralys.friendly-duel.v1.' + apiBase.origin;
const codePattern = /^[A-HJ-NP-Z2-9]{7}$/;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const randomKey = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2,'0')).join('');
const imageTag = (card, cls = '') => {
  if (!card) return '';
  const art = {"EQ20":"./art/equipment-eq20.webp","EQ21":"./art/equipment-eq21.webp","EQ22":"./art/equipment-eq22.webp","EQ23":"./art/equipment-eq23.webp","EQ24":"./art/equipment-eq24.webp","EQ25":"./art/equipment-eq25.webp","EQ26":"./art/equipment-eq26.webp","EQ27":"./art/equipment-eq27.webp","EQ28":"./art/equipment-eq28.webp","EQ29":"./art/equipment-eq29.webp","EQ30":"./art/equipment-eq30.webp"}[card.id] || card.art;
  if (!art) return '';
  const src = art.startsWith('data:image/') ? art : new URL(art, new URL('../',document.baseURI)).href;
  return `<img class="${cls}" src="${esc(src)}" alt="">`;
};
const button = (label, action, attrs = '') => `<button type="button" data-do="${action}" ${attrs}>${esc(label)}</button>`;

let session = null, room = null, selected = [], attacker = null, deck = null;
let placementZones=null, selectionEpoch=0;
let working = false, polling = false, promptRevision = 0, pendingAction = null, damage = null, damageTimer = 0;
function feedback(message = '') { $('feedback').textContent = message; $('feedback').hidden = !message; }
function dialogError(message = '') { $('choiceError').textContent = message; $('choiceError').hidden = !message; }
function closeDialog() { if ($('choice').open) $('choice').close(); dialogError(); }
function dialog(html) {
  closeDialog();
  $('choiceBody').innerHTML = html; promptRevision = room?.revision || 0; $('choice').showModal();
}
function storeSession(value) {
  if (value) localStorage.setItem(storageKey,JSON.stringify(value)); else localStorage.removeItem(storageKey);
  session = value;
}
function resetSession() {
  placementZones=null;selectionEpoch++;
  AstralysDuelEffects.reset();
  pendingAction = null; selected = []; attacker = null; room = null; damage = null; clearTimeout(damageTimer); closeDialog(); storeSession(null); paint();
}
function visible() { return !document.hidden; }

async function request(path, method = 'GET', body) {
  const identity = session;
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 9000);
  try {
    const headers = {Authorization: 'Bearer ' + identity.token};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(new URL('/api/duels' + path, apiBase), {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal:abort.signal, cache:'no-store',
      credentials:'omit', referrerPolicy:'no-referrer'
    });
    if (response.status === 204) return null;
    const parsed = await response.json().catch(() => null);
    if (!response.ok || !parsed || !response.headers.get('content-type')?.includes('application/json')) {
      const error = new Error(parsed?.error || 'L’arbitre du duel est indisponible.');
      error.status = response.status;
      throw error;
    }
    return parsed;
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Connexion interrompue. Le dernier coup validé est conservé.');
    throw e;
  } finally { clearTimeout(timer); }
}
function accept(next) {
  if (!next || !session || room && (room.code !== next.code || room.revision > next.revision)) return;
  if (next.phase==='closed' && next.closure==='rematch-declined') {
    resetSession(); location.hash=''; feedback('La salle a été fermée.'); return;
  }
  const freshRound=!!room && (room.round||1)!==(next.round||1);
  if (freshRound) { AstralysDuelEffects.reset(); pendingAction=null; }
  if (!room || room.revision !== next.revision) {
    closeDialog(); selected = []; attacker = null; placementZones=null;selectionEpoch++;
    clearTimeout(damageTimer);
    const mine = !freshRound && next.board && room?.board ? next.board.mine.hp-room.board.mine.hp : 0;
    const foe = !freshRound && next.board && room?.board ? next.board.opponent.hp-room.board.opponent.hp : 0;
    damage = mine<0 || foe<0 ? {mine:mine<0?mine:0,foe:foe<0?foe:0} : null;
    if (damage) damageTimer=setTimeout(() => {
      damage=null;
      document.querySelectorAll('.duel-damage').forEach(el => el.remove());
      document.querySelectorAll('.duel-hud.has-hit').forEach(el => el.classList.remove('has-hit'));
    },720);
  }
  const powerState=AstralysDuelPower.observe(next,session.powerState);
  if(powerState&&JSON.stringify(powerState)!==JSON.stringify(session.powerState)){
    session.powerState=powerState;
    try { localStorage.setItem(storageKey,JSON.stringify(session)); } catch {}
  }
  if(next.phase==='ended' && next.board?.over===true && typeof next.board.won==='boolean' && codePattern.test(next.code) && Number.isSafeInteger(next.round||1) && (next.round||1)>0){
    try {
      const key='astralys.profile.online-results-v1',raw=JSON.parse(localStorage.getItem(key)||'{}');
      const ledger=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
      const id=next.code+':'+(next.round||1);
      if(!Object.hasOwn(ledger,id)){ledger[id]={won:next.board.won};localStorage.setItem(key,JSON.stringify(ledger));}
    } catch {}
  }
  room = next; paint();
  if(next.board)AstralysDuelEffects.accept(next.board.cueTrail);
}
async function recover(silent = false) {
  if (!session || polling || working) return;
  if (!session.code) return launch(session.intent, true);
  const identity = session; polling = true;
  try {
    const next = await request('/' + session.code + (room ? '?after=' + room.revision : ''));
    if (identity === session) {
      if (next) accept(next);
      if (identity === session && (!silent || $('feedback').dataset.network === 'yes')) feedback();
      $('feedback').dataset.network = '';
    }
  } catch (e) {
    if (identity !== session) return;
    if ([401,403,404].includes(e.status)) { resetSession(); feedback(e.message); }
    else { $('feedback').dataset.network = 'yes'; feedback(e.message); }
  } finally { polling = false; }
}
async function launch(intent, retry = false) {
  if (working) return;
  let code = retry ? session.invite : $('code').value.trim().toUpperCase();
  if (intent === 'join' && !codePattern.test(code)) { feedback('Saisis les sept caractères du code.'); return; }
  working = true; feedback('Connexion à la table…');
  try {
    if (!retry) {
      deck=AstralysOnlineDeck.forMatch();
      storeSession({token:randomKey(32),intent,invite:intent==='join'?code:'',deck:deck.cards});
    }
    paint();
    const next = await request(intent === 'create' ? '' : '/' + code + '/join','POST',{deck:session.deck});
    storeSession({token:session.token,code:next.code});
    accept(next); feedback();
  } catch (e) {
    if (e.status >= 400 && e.status < 500 && e.status !== 429) { if (session) resetSession(); }
    feedback(e.message);
  } finally { working = false; paint(); }
}
async function move(action) {
  if (working || !room) return;
  const identity = session, revision = room.revision;
  const signature = JSON.stringify(action);
  if (!pendingAction || pendingAction.revision !== revision || pendingAction.signature !== signature)
    pendingAction = { id:randomKey(16),revision,signature,action };
  const payload = pendingAction;
  working = true; dialogError(); feedback();
  try {
    const next = await request('/' + room.code + '/actions','POST',payload);
    if (identity === session) { pendingAction = null; closeDialog(); accept(next); }
  } catch (e) {
    if ($('choice').open) dialogError(e.message); else feedback(e.message);
    if (e.status === 409) { closeDialog(); feedback(e.message); }
  } finally { working = false; paint(); if (identity === session) await recover(true); }
}
async function voteRematch(acceptVote) {
  if (working || room?.phase!=='ended' || !room.rematch) return;
  const identity=session, {code,round,rematch}=room;
  working=true; feedback(); paint();
  try {
    const payload={round,accept:acceptVote};
    if (acceptVote && rematch.needsDeck) payload.deck=AstralysOnlineDeck.forMatch().cards;
    const next=await request('/'+code+'/rematch','POST',payload);
    if (identity===session) accept(next);
  } catch (e) {
    if (identity===session) feedback(e.message);
  } finally {
    working=false;
    paint();
    if (identity===session) await recover(true);
  }
}
function typeName(c) { return ({monster:'Monstre',trap:'Piège',magic:'Magie'})[c.type] || c.type; }
function details(c, power = c) {
  const stats=c.type!=='monster'?typeName(c):power?'ATK '+esc(power.atk)+' · DEF '+esc(power.def):'ATK et DEF confirmées à la pose';
  return imageTag(c,'cardPortrait') + `<h2>${esc(c.name)}</h2><p class="metrics">${stats}</p>` +
    (c.description ? `<p>${esc(c.description)}</p>` : '');
}
function targetSelect(board) {
  return '<label>Cible de l’équipement<select id="equipmentTarget"><option value="">Choisir un monstre</option>' +
    board.mine.monsters.map((m,i) => m ? `<option value="${i}">${i+1} · ${esc(m.card.name)}</option>` : '').join('') + '</select></label>';
}
async function placement(zone, index) {
  if (working) return;
  const revision = room.revision, indices = selected.slice();
  working = true;
  try {
    const plan = await request('/' + room.code + '/preview','POST',{revision,action:{zone,slot:index,indices}});
    if (!room || revision !== room.revision) return;
    const card=plan.card;
    if(plan.equip){
      working=false;
      return await move({kind:'place',indices,zone,slot:index,mode:'cast',star:0,hidden:false,target:index});
    }
    const validEquip=room.board.mine.monsters.map((m,i)=>m?['<option value="'+i+'">'+esc(m.card?.name||'Monstre '+(i+1))+'</option>']:[]).flat().join('');
    const equipTarget=card.effect==='equip'&&!plan.equip?'<label>Cible de l’équipement<select id="equipmentTarget"><option value="">Choisir</option>'+validEquip+'</select></label>':'';
    const fusionMarkup=plan.steps?.length?'<div class="duel-recipe">'+[plan.steps[0].a,plan.steps[0].b,card].map(c=>imageTag(c)).join('<b>✦</b>')+'</div>':'';
    const note=plan.discarded?.length?'<p class="metrics">Au cimetière : '+esc(plan.discarded.join(', '))+'</p>':'';
    const invoke=zone==='mon'&&!plan.equip;
    const choices=invoke?'<div class="inv91"><div class="choice91"><span>1. Astre</span><button type="button" id="invStar91"></button></div>'+
      '<div class="hint91" id="invHint91"></div><div class="choice91"><span>2. Visibilité</span><button type="button" id="invHidden91"></button></div>'+
      '<div class="choice91"><span>3. Position</span><button type="button" id="invMode91"></button></div></div>':plan.equip||card.type==='trap'||plan.fusion?'':
      '<div class="duel-pose-options"><button id="supportSet" type="button">Poser cachée</button><button id="supportCast" type="button">Activer maintenant</button></div>';
    const heading=plan.fusion?'Fusion réussie':card.name;
    const power=invoke?AstralysDuelPower.placement(plan,room.board,session.powerState,room.board.mine.monsters[index]):null;
    dialog('<h2>'+esc(heading)+'</h2>'+fusionMarkup+details(card,power).replace(/<h2>[^<]*<\/h2>/,'')+note+choices+equipTarget+
      '<div class="fusion-actions123"><button type="button" id="cancelPose91">'+(plan.fusion?'Annuler la fusion':'Annuler')+'</button>'+
      '<button class="gold" type="button" id="confirmPlace">'+(plan.fusion?'Valider la fusion':plan.equip?'Équiper':card.type==='trap'?'Poser le piège':'Valider la pose')+'</button></div>');
    let starIdx=0,mode=invoke?'atk':plan.equip?'cast':card.type==='trap'?'set':plan.fusion?'cast':'set';
    let hidden=invoke?!plan.fusion:mode==='set';
    const stars=plan.stars||card.stars||[];
    function refresh(){
      if(invoke){
        const star=stars[starIdx]||{};
        $('invStar91').textContent=(star.label||star.name||'✦')+' ↻';
        $('invHint91').textContent=(star.dominates?'Domine '+star.dominates+' · Faible face à '+star.weakness:'');
        $('invHidden91').textContent=plan.fusion?'Visible · verrouillé':(hidden?'Caché':'Visible')+' ↻';
        $('invHidden91').disabled=plan.fusion;
        $('invMode91').textContent=(mode==='atk'?'⚔ Attaque':'⛨ Défense')+' ↻';
      }else if($('supportSet')){
        $('supportSet').setAttribute('aria-pressed',mode==='set');
        $('supportCast').setAttribute('aria-pressed',mode==='cast');
      }
    }
    if(invoke){
      $('invStar91').onclick=()=>{starIdx=(starIdx+1)%Math.max(1,stars.length);refresh();};
      $('invHidden91').onclick=()=>{if(!plan.fusion)hidden=!hidden;refresh();};
      $('invMode91').onclick=()=>{mode=mode==='atk'?'def':'atk';refresh();};
    }else if($('supportSet')){
      $('supportSet').onclick=()=>{mode='set';hidden=true;refresh();};
      $('supportCast').onclick=()=>{mode='cast';hidden=false;refresh();};
    }
    refresh();
    $('cancelPose91').onclick=closeDialog;
    $('confirmPlace').onclick=()=>{
      if(!room||revision!==room.revision||!$('choice').open)return;
      const target=$('equipmentTarget')?.value;
      move({kind:'place',indices,zone,slot:index,mode,star:stars[starIdx]?.index||0,hidden,target:target?Number(target):null});
    };
  } catch (e) { feedback(e.message); }
  finally { working = false; }
}
function openRelic(index){
  const b=room.board, card=b.mine.hand[index], option=b.options?.relics?.find(x=>x.index===index);
  if(!card)return;
  const choices=(option?.choices||[]).map(([a,b,label])=>'<button type="button" class="relicChoice" data-a="'+a+'" data-b="'+b+'">'+esc(label)+'</button>').join('');
  const pool=b.options?.resonance||[];
  const more=pool.length>=2?'<details><summary>Tenter une fusion prématurée</summary><p>Cette tentative a des conséquences : les fragments ne sont plus utilisables pour ce duel.</p>'+
    pool.map(c=>'<label class="duel-offering"><input type="checkbox" name="resonance" value="'+esc(c.id)+'">'+esc(c.name)+'</label>').join('')+'<button id="resonanceConfirm" type="button">Tenter la résonance</button></details>':'';
  dialog(details(card)+(choices||'<p>Pouvoir indisponible.</p>')+more);
  for(const button of $('choiceBody').querySelectorAll('.relicChoice'))button.onclick=()=>move({kind:'relic',index,target:Number(button.dataset.a),source:Number(button.dataset.b)});
  if($('resonanceConfirm'))$('resonanceConfirm').onclick=()=>move({kind:'resonance',ids:Array.from($('choiceBody').querySelectorAll('[name=resonance]:checked'),x=>x.value)});
}
function openPact(index){
  const b=room.board, choice=b.options?.pacts?.find(x=>x.index===index), card=b.mine.hand[index];
  if(!card)return;
  const opts=(choice?.targets||[]).map(i=>'<option value="'+i+'">'+esc((choice.opponent?b.opponent:b.mine).monsters[i]?.card?.name||'Monstre '+(i+1))+'</option>').join('');
  const target=(id,label)=>'<label>'+label+'<select id="'+id+'"><option value="">Choisir</option>'+opts+'</select></label>';
  dialog(details(card)+(choice?.allowed?(opts?target('pactTarget',choice.opponent?'Monstre adverse':'Monstre cible'):'')+
    (choice.recipient?target('pactRecipient','Monstre bénéficiaire')+'<label>Caractéristique<select id="pactStat"><option value="atk">ATK</option><option value="def">DEF</option></select></label>':'')+
    '<button id="confirmPact" type="button" class="gold">Activer le pacte</button>':'<p>Ce pacte ne peut pas être activé maintenant.</p>'));
  const read=id=>$(id)&&$(id).value!==''?Number($(id).value):null;
  if($('confirmPact'))$('confirmPact').onclick=()=>move({kind:'pact',index,target:read('pactTarget'),recipient:read('pactRecipient'),stat:$('pactStat')?.value||'atk'});
}
function openRitual(id){
  const b=room.board, all=b.options?.rituals||[], ritual=all.find(x=>x.id===id);
  if(!ritual){
    dialog('<h2>✦ Sacrifice astral</h2>'+(all.length?'<div class="ritualChoices">'+all.map(r=>'<button type="button" data-ritual="'+esc(r.id)+'"><b>'+esc(r.label)+'</b><small>'+esc(r.description)+'</small></button>').join('')+'</div>':'<p>Aucun sacrifice possible pour le moment.</p>'));
    return;
  }
  const opts=(ids,fn)=>ids.map(i=>'<option value="'+i+'">'+esc(fn(i))+'</option>').join('');
  const mon=i=>b.mine.monsters[i]?.card?.name||'Monstre '+(i+1);
  const targetSet=id==='revive'?ritual.grave?.map((_,i)=>i)||[]:id==='vital'?ritual.targets:[];
  const authored=ritual.choices?.map(c=>'<option value="'+esc(c.value)+'">'+esc(c.label)+'</option>').join('');
  dialog('<h2>'+esc(ritual.label)+'</h2><p>'+esc(ritual.description)+'</p>'+
    (ritual.cost?'<p>Choisis '+ritual.cost+' offrande(s).</p>'+ritual.sources.map(i=>'<label class="duel-offering"><input type="checkbox" name="offering" value="'+i+'">'+esc(mon(i))+'</label>').join(''):'')+
    ((targetSet.length||authored)?'<label>Cible<select id="ritualTarget"><option value="">Choisir</option>'+(authored||opts(targetSet,i=>id==='revive'?ritual.grave[i].name:mon(i)))+'</select></label>':'')+
    (id==='vital'?'<label>PV à convertir<input id="ritualAmount" type="number" min="1" max="'+ritual.max+'" value="'+Math.min(500,ritual.max)+'"></label><label>Caractéristique<select id="ritualStat"><option value="atk">ATK</option><option value="def">DEF</option></select></label>':'')+
    '<button id="confirmRitual" type="button" class="gold">Confirmer le sacrifice</button>');
  $('confirmRitual').onclick=()=>{
    const sources=Array.from($('choiceBody').querySelectorAll('[name=offering]:checked'),x=>Number(x.value));
    if(sources.length!==ritual.cost){dialogError('Choisis exactement '+ritual.cost+' offrande(s).');return;}
    const target=$('ritualTarget')?.value;
    if($('ritualTarget')&&!target){dialogError('Choisis la cible.');return;}
    move({kind:'ritual',ritual:id,sources,target:target?(['knowledge','domain'].includes(id)?target:Number(target)):null,amount:Number($('ritualAmount')?.value||0),stat:$('ritualStat')?.value||'atk'});
  };
}
function paint() {
  document.body.classList.toggle('duel-live',!!room?.board);
  $('lobby').hidden = !!room;
  $('room').hidden = !room;
  $('create').disabled = !!session || working;
  $('joinForm').querySelector('button').disabled = !!session || working;
  if (!room) {
    let retry = $('retry');
    if (!retry && session && !working) {
      retry = document.createElement('div'); retry.id = 'retry'; retry.className = 'actions';
      retry.innerHTML = button('Reprendre la connexion','retry') + button('Annuler','forget');
      $('lobby').append(retry);
    } else if (retry && (!session || working)) retry.remove();
    return;
  }
  const area = $('room');
  if (room.phase === 'waiting') {
    area.innerHTML = '<div class="panel waiting"><h1>En attente de ton adversaire</h1><p>Partage ce code avec le deuxième joueur.</p>' +
      `<strong class="inviteCode">${room.code}</strong>` + '<div class="actions">' + button('Partager l’invitation','invite','class="gold"') +
      '<button type="button" data-duel-guide class="quiet">Comment jouer ?</button>'+button('Annuler le duel','forfeit','class="quiet"') + '</div></div>'; return;
  }
  if (room.phase === 'closed') { area.innerHTML = '<div class="panel waiting"><h1>Duel annulé</h1>' + button('Retour aux duels','forget') + '</div>'; return; }
  const openMenu=!!area.querySelector('.duel-menu[open]');
  area.innerHTML=AstralysDuelView.render({room,selected,attacker,damage,placementZones,powerState:session.powerState,esc,imageTag,button});
  if (openMenu) area.querySelector('.duel-menu')?.setAttribute('open','');
  if (room.phase==='ended' && room.rematch) {
    const result=area.querySelector('.duel-result .panel');
    const back=result?.querySelector('[data-do="forget"]');
    if (back) {
      const disabled=working?' disabled':'';
      back.outerHTML=room.rematch.accepted
        ? '<p role="status">Revanche acceptée. En attente de ton adversaire…</p>'+
          button('Quitter la salle','rematchNo','class="quiet"'+disabled)
        : '<p>Refaire une partie avec ton adversaire ?</p><div class="actions">'+
          button('Oui, rejouer','rematchYes','class="gold"'+disabled)+
          button('Non, quitter','rematchNo','class="quiet"'+disabled)+'</div>';
    }
  }
}
function onSlot(path) {
  const [side,zone,index] = path.split('/'), i = Number(index), b = room.board;
  const field = b[side][zone === 'mon'?'monsters':'supports'][i], mine = side === 'mine';
  if (!b.over && b.myTurn && mine && selected.length && !b.played) {
    if(placementZones&&!placementZones[zone]?.[i])return feedback('Choisis une zone lumineuse compatible.');
    return placement(zone,i);
  }
  const ready=attacker!==null&&b.myTurn&&b.played&&b.turn>1&&b.mine.monsters[attacker]?.mode==='atk'&&!b.mine.monsters[attacker]?.used;
  if (!mine && zone === 'mon' && field && ready)
    return move({kind:'attack',slot:attacker,target:i});
  if (!field) return;
  if(mine&&zone==='mon'&&b.myTurn&&!b.over&&!field.used){
    attacker=i;selected=[];placementZones=null;selectionEpoch++;paint();feedback();return;
  }
  if (!field.card || (!mine && field.hidden)) return dialog('<h2>Carte face cachée</h2><p>Son identité sera dévoilée en duel.</p>');
  let controls = '';
  if (mine && b.myTurn && !b.over) {
    if (zone === 'mon' && !field.used) {
      controls += button('Changer de posture','stance');
      if (b.played && b.turn > 1 && field.mode === 'atk') controls += button('Attaquer','aim','class="gold"');
    } else if (zone === 'sup' && b.played && field.card.type === 'magic') {
      if (field.card.effect === 'equip') controls += targetSelect(b);
      controls += button('Activer ce soutien','activate','class="gold"');
    }
  }
  dialog(details(field.card, field) + '<div class="actions" data-index="' + i + '">' + controls + '</div>');
}
async function invite() {
  const url = new URL(location.href); url.hash = room.code;
  const message = 'Rejoins mon duel Astralys avec le code ' + room.code + '.';
  try {
    if (navigator.share) await navigator.share({title:'Duel Astralys',text:message,url:url.href});
    else if (navigator.clipboard) { await navigator.clipboard.writeText(message+' '+url.href); feedback('Invitation copiée.'); }
    else dialog('<h2>Invitation</h2><p class="wrap">' + esc(message) + '</p><input aria-label="Lien d’invitation" readonly value="' + esc(url.href) + '">');
  } catch (e) { if (e.name !== 'AbortError') feedback('Tu peux communiquer le code ' + room.code + '.'); }
}
document.addEventListener('click', event => {
  const btn = event.target.closest('button');
  if (!btn || working || !document.getElementById('cinema').hidden) return;
  if(btn.dataset.ritual)return openRitual(btn.dataset.ritual);
  if(btn.dataset.discardIndex!==undefined)return move({kind:'discard',index:Number(btn.dataset.discardIndex)});
  if (btn.dataset.hand !== undefined && room?.board) {
    const b = room.board, i = Number(btn.dataset.hand);
    if(b.mine.hand[i]?.type==='relic')return openRelic(i);
    if(b.mine.hand[i]?.type==='pact')return openPact(i);
    if (!b.myTurn || b.played || b.over) return dialog(details(b.mine.hand[i],AstralysDuelPower.inHand(b.mine.hand[i],b,session.powerState)));
    attacker = null;
    if (selected.includes(i)) selected = selected.filter(x => x !== i); else selected.push(i);
    placementZones=null;const seq=++selectionEpoch;
    paint(); feedback();
    if(selected.length){
      const revision=room.revision;
      request('/'+room.code+'/preview','POST',{revision,action:{kind:'zones',indices:selected.slice()}})
        .then(info=>{if(seq===selectionEpoch&&revision===room?.revision&&!working){placementZones=info.zones;paint();}})
        .catch(()=>{});
    }
    return;
  }
  if (btn.dataset.field) return onSlot(btn.dataset.field);
  const op = btn.dataset.do, b = room?.board;
  const i = Number(btn.closest('[data-index]')?.dataset.index);
  if (['stance','activate','aim','confirmForfeit'].includes(op) && promptRevision !== room?.revision) return closeDialog();
  switch (op) {
    case 'retry': return recover();
    case 'forget': resetSession(); location.hash = ''; feedback(); return;
    case 'rematchYes': return voteRematch(true);
    case 'rematchNo': return voteRematch(false);
    case 'invite': return invite();
    case 'forfeit': return dialog('<h2>' + (b?'Abandonner ce duel ?':'Annuler ce duel ?') + '</h2>' +
      (b?'<p>La victoire ira à ton adversaire.</p>':'') + button('Confirmer','confirmForfeit','class="gold"'));
    case 'confirmForfeit': return move({kind:'forfeit'});
    case 'end': return move({kind:op});
    case 'ritualMenu': return openRitual();
    case 'forcedDiscard': return dialog('<h2>Aucune pose possible</h2><p>Choisis une carte à envoyer au cimetière.</p>'+
      b.mine.hand.map((c,index)=>'<button type="button" data-discard-index="'+index+'">'+esc(c.name)+'</button>').join(''));
    case 'effects': feedback(AstralysDuelEffects.toggle()?'Cinématiques activées.':'Cinématiques désactivées.'); return;
    case 'discard': return move({kind:'discard',index:selected[0]});
    case 'selectedStance': return attacker===null?undefined:move({kind:'stance',slot:attacker});
    case 'selectedDetails': return attacker!==null&&b.mine.monsters[attacker]?.card?dialog(details(b.mine.monsters[attacker].card,b.mine.monsters[attacker])):undefined;
    case 'cancelChoice': selected=[]; attacker=null;placementZones=null;selectionEpoch++; closeDialog(); paint(); feedback(); return;
    case 'direct': return move({kind:'attack',slot:attacker,target:null});
    case 'stance': return move({kind:'stance',slot:i});
    case 'activate': { const n = $('equipmentTarget')?.value; return move({kind:'activate',slot:i,target:n?Number(n):null}); }
    case 'aim': closeDialog(); attacker=i; selected=[]; paint(); feedback(); return;
  }
});
$('closeChoice').onclick = closeDialog;
$('create').onclick = () => launch('create');
$('joinForm').onsubmit = e => { e.preventDefault(); launch('join'); };
$('code').oninput = () => { $('code').value = $('code').value.toUpperCase(); };
$('code').value = codePattern.test(location.hash.slice(1).toUpperCase()) ? location.hash.slice(1).toUpperCase() : '';
try {
  deck=AstralysOnlineDeck.active();
  $('deckStatus').textContent=deck.cards?'Ton deck actif · 50 cartes':'Deck de base aléatoire · fourni automatiquement';
  session = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (session && (!/^[a-f0-9]{64}$/.test(session.token || '') || !(codePattern.test(session.code || '') || ['create','join'].includes(session.intent)))) storeSession(null);
} catch { feedback('Le stockage de ce navigateur est indisponible.'); session = null; }
AstralysDuelTouch.bind({
  root:$('room'),
  key:()=>room?.revision,
  canRotate:(slot)=>!!room?.board?.myTurn&&!room.board.over&&!working&&!$('choice').open&&$('cinema').hidden&&
    !!room.board.mine.monsters[slot]&&!room.board.mine.monsters[slot].used,
  rotate:(slot)=>move({kind:'stance',slot}),
  canDrag:(index)=>!!room?.board?.myTurn&&!room.board.over&&!room.board.played&&!working&&!$('choice').open&&$('cinema').hidden&&
    !!room.board.mine.hand[index]&&!['pact','relic'].includes(room.board.mine.hand[index].type),
  drop:(index,path)=>{
    attacker=null;placementZones=null;selectionEpoch++;
    if(!selected.includes(index))selected.push(index);
    return onSlot(path);
  }
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js',{scope:'../'}).catch(()=>{});
paint();
if (session) recover();
setInterval(() => { if (room && room.phase!=='closed' && (room.phase!=='ended'||room.rematch) && visible()) recover(true); }, 1750);
document.addEventListener('visibilitychange', () => { if (visible()) recover(); });
window.addEventListener('online', () => recover());
