'use strict';

const $ = id => document.getElementById(id);
const officialOrigin = 'https://chenet55130n.github.io';
const hostedArbiter = 'https://astralys-arbitre-duels.amiableflame4.chatgpt.site';
const apiBase = new URL(document.querySelector('meta[name="astralys-duel-api"]').content ||
  (location.origin === officialOrigin ? hostedArbiter : location.origin));
const storageKey = 'astralys.friendly-duel.v1.' + apiBase.origin;
const codePattern = /^[A-HJ-NP-Z2-9]{7}$/;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const randomKey = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2,'0')).join('');
const imageTag = (card, cls = '') => {
  if (!card?.art) return '';
  const src = card.art.startsWith('data:image/') ? card.art : new URL(card.art, new URL('../',document.baseURI)).href;
  return `<img class="${cls}" src="${esc(src)}" alt="">`;
};
const button = (label, action, attrs = '') => `<button type="button" data-do="${action}" ${attrs}>${esc(label)}</button>`;

let session = null, room = null, selected = [], attacker = null, deck = null;
let working = false, polling = false, promptRevision = 0, pendingAction = null;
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
  pendingAction = null; selected = []; attacker = null; room = null; closeDialog(); storeSession(null); paint();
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
  if (!room || room.revision !== next.revision) {
    closeDialog(); selected = []; attacker = null;
  }
  room = next; paint();
}
async function recover(silent = false) {
  if (!session || polling || working) return;
  if (!session.code) return launch(session.intent, true);
  const identity = session; polling = true;
  try {
    const next = await request('/' + session.code + (room ? '?after=' + room.revision : ''));
    if (identity === session) { if (next) accept(next); if (!silent || $('feedback').dataset.network === 'yes') feedback(); $('feedback').dataset.network = ''; }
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
    if (!retry) storeSession({ token: randomKey(32), intent, invite:intent === 'join' ? code : '', deck:$('deck').value === 'mine' ? deck : null });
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
  } finally { working = false; if (identity === session) { paint(); await recover(true); } }
}
function typeName(c) { return ({monster:'Monstre',trap:'Piège',magic:'Magie'})[c.type] || c.type; }
function details(c) {
  return imageTag(c,'cardPortrait') + `<h2>${esc(c.name)}</h2><p class="metrics">${c.type === 'monster' ? 'ATK ' + c.atk + ' · DEF ' + c.def : typeName(c)}</p>` +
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
    const card = plan.card;
    let controls = '';
    if (!plan.equip && zone === 'mon') {
      controls = '<label>Posture<select id="mode"><option value="atk">Attaque</option><option value="def">Défense</option></select></label>' +
        '<label>Étoile<select id="star">' + card.stars.map(s => `<option value="${s.index}">${esc(s.name)}</option>`).join('') + '</select></label>' +
        `<label><input type="checkbox" id="hiddenCard" ${plan.fusion ? 'disabled' : 'checked'}>Face cachée</label>`;
    } else if (!plan.equip) {
      controls = '<label>Pose<select id="mode">' + (card.type === 'trap' || !plan.fusion ? '<option value="set">Poser sur le terrain</option>' : '') +
        (card.type === 'magic' ? '<option value="cast">Activer maintenant</option>' : '') + '</select></label>';
      if (card.effect === 'equip') controls += targetSelect(room.board);
    }
    const label = plan.equip ? 'Équiper' : plan.fusion ? 'Valider la fusion' : 'Valider la pose';
    dialog(details(card) + controls + (plan.discarded.length ? '<p>Au cimetière · ' + esc(plan.discarded.join(', ')) + '</p>' : '') +
      button(label,'confirmPlace','class="gold dialogFoot"'));
    const control = $('choiceBody').querySelector('[data-do="confirmPlace"]');
    control.onclick = () => {
      if (room.revision !== revision) return closeDialog();
      const target = $('equipmentTarget')?.value;
      move({kind:'place',indices,zone,slot:index,mode:$('mode')?.value || 'cast',
        star:Number($('star')?.value || 0),hidden:!!$('hiddenCard')?.checked,target:target ? Number(target) : null});
    };
  } catch (e) { feedback(e.message); }
  finally { working = false; }
}
function score(label, s) {
  return `<div class="score"><strong>${label} · <b>${s.hp} PV</b></strong><small>Pioche ${s.deckCount} · Main ${s.handCount} · Cimetière ${s.graveCount}</small></div>`;
}
function row(side, zone, cards) {
  const s = side === 'mine' ? 'Moi' : 'Adversaire', label = zone === 'mon' ? 'Monstre' : 'Soutien';
  return `<div class="zone" aria-label="${s} · ${label}">` + cards.map((m,i) => {
    const c = m?.card, target = !!m && side === 'opponent' && zone === 'mon' && attacker !== null;
    let caption = c ? c.name : m ? 'Face cachée' : label + ' ' + (i+1);
    let visual = c && zone === 'mon' ? imageTag(c) : '';
    let stat = m && zone === 'mon' ? `<strong>${m.mode === 'atk' ? 'ATK' : 'DEF'} ${c ? (m.mode === 'atk' ? m.atk : m.def) : ''}${m.hidden && c ? ' · caché' : ''}</strong>` : '';
    return `<button type="button" data-field="${side}/${zone}/${i}" aria-label="${s} · ${label} ${i+1} · ${esc(caption)}" class="slot ${zone === 'mon'?'unit':'support'} ${m?.hidden?'hiddenCard':''} ${target?'target':''}">${visual}<span>${esc(caption)}</span>${stat}</button>`;
  }).join('') + '</div>';
}
function paint() {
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
      button('Annuler le duel','forfeit','class="quiet"') + '</div></div>'; return;
  }
  if (room.phase === 'closed') { area.innerHTML = '<div class="panel waiting"><h1>Duel annulé</h1>' + button('Retour aux duels','forget') + '</div>'; return; }
  const b = room.board, can = b.myTurn && !b.over;
  const hand = b.mine.hand.map((c,i) => {
    const order = selected.indexOf(i);
    return `<button type="button" data-hand="${i}" aria-pressed="${order>=0}" class="${order>=0?'selected':''}">${imageTag(c)}${order>=0 ? (order+1)+'. ' : ''}${esc(c.name)}</button>`;
  }).join('');
  const hint = attacker !== null ? 'Choisis ta cible.' : selected.length ? 'Touche une case de ton terrain pour poser ou fusionner.' :
    can && !b.played ? 'Choisis une ou plusieurs cartes, dans l’ordre de fusion.' : can ? 'Choisis un monstre pour attaquer ou termine ton tour.' : '';
  const controls = [];
  if (can) {
    if (attacker !== null && !b.opponent.monsters.some(Boolean)) controls.push(button('Attaquer les PV','direct','class="gold"'));
    if (!b.played && selected.length === 1) controls.push(button('Défausser','discard'));
    if (!b.played) controls.push(button('Passer la pose','skip'));
    else controls.push(button('Fin du tour','end','class="gold"'));
  }
  area.innerHTML = '<article class="panel">' + `<div class="tableHead"><h1>Duel ${room.code}</h1>` +
    (b.over ? '' : '<details class="tableMenu"><summary>Partie</summary><div>' + button('Abandonner','forfeit') + '</div></details>') + '</div>' +
    (b.over ? `<div class="final"><h2>${b.won?'Victoire !':'Défaite'}</h2><p>${esc(b.reason)}</p>${button('Retour aux duels','forget')}</div>` : '') +
    score('Adversaire',b.opponent) + row('opponent','sup',b.opponent.supports) + row('opponent','mon',b.opponent.monsters) +
    `<div class="phase"><strong>Tour ${b.turn} · ${b.over?'Terminé':can?'À toi de jouer':'Tour adverse'}</strong><span>${esc(b.terrain || 'Sanctuaire des astres')}</span></div>` +
    row('mine','mon',b.mine.monsters) + row('mine','sup',b.mine.supports) + score('Toi',b.mine) +
    '<div class="handLine"><strong>Ta main</strong><small>' + (selected.length ? selected.length+' sélectionnée(s)' : '') + '</small></div><div class="hand">' + hand +
    '</div><p class="hint">' + esc(hint) + '</p><div class="actions">' + controls.join('') + '</div><p class="last" aria-live="polite">' + esc(b.lastEvent) + '</p></article>';
}
function onSlot(path) {
  const [side,zone,index] = path.split('/'), i = Number(index), b = room.board;
  const field = b[side][zone === 'mon'?'monsters':'supports'][i], mine = side === 'mine';
  if (!b.over && b.myTurn && mine && selected.length && !b.played) return placement(zone,i);
  if (!mine && zone === 'mon' && field && attacker !== null)
    return move({kind:'attack',slot:attacker,target:i});
  if (!field) return;
  if (!field.card) return dialog('<h2>Carte face cachée</h2><p>Son identité sera dévoilée en duel.</p>');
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
  dialog(details(field.card) + '<div class="actions" data-index="' + i + '">' + controls + '</div>');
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
  if (!btn || working) return;
  if (btn.dataset.hand !== undefined && room?.board) {
    const b = room.board, i = Number(btn.dataset.hand);
    if (!b.myTurn || b.played || b.over) return dialog(details(b.mine.hand[i]));
    attacker = null;
    if (selected.includes(i)) selected = selected.filter(x => x !== i); else selected.push(i);
    paint(); feedback(); return;
  }
  if (btn.dataset.field) return onSlot(btn.dataset.field);
  const op = btn.dataset.do, b = room?.board;
  const i = Number(btn.closest('[data-index]')?.dataset.index);
  if (['stance','activate','aim','confirmForfeit'].includes(op) && promptRevision !== room?.revision) return closeDialog();
  switch (op) {
    case 'retry': return recover();
    case 'forget': resetSession(); location.hash = ''; feedback(); return;
    case 'invite': return invite();
    case 'forfeit': return dialog('<h2>' + (b?'Abandonner ce duel ?':'Annuler ce duel ?') + '</h2>' +
      (b?'<p>La victoire ira à ton adversaire.</p>':'') + button('Confirmer','confirmForfeit','class="gold"'));
    case 'confirmForfeit': return move({kind:'forfeit'});
    case 'skip': case 'end': return move({kind:op});
    case 'discard': return move({kind:'discard',index:selected[0]});
    case 'direct': return move({kind:'attack',slot:attacker,target:null});
    case 'stance': return move({kind:'stance',slot:i});
    case 'activate': { const n = $('equipmentTarget')?.value; return move({kind:'activate',slot:i,target:n?Number(n):null}); }
    case 'aim': closeDialog(); attacker=i; selected=[]; paint(); return;
  }
});
$('closeChoice').onclick = closeDialog;
$('create').onclick = () => launch('create');
$('joinForm').onsubmit = e => { e.preventDefault(); launch('join'); };
$('code').oninput = () => { $('code').value = $('code').value.toUpperCase(); };
$('code').value = codePattern.test(location.hash.slice(1).toUpperCase()) ? location.hash.slice(1).toUpperCase() : '';
try {
  deck = JSON.parse(sessionStorage.getItem('astralys.duel.active-deck') || 'null');
  $('deck').options[1].disabled = !Array.isArray(deck) || deck.length !== 50;
  session = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (session && (!/^[a-f0-9]{64}$/.test(session.token || '') || !(codePattern.test(session.code || '') || ['create','join'].includes(session.intent)))) storeSession(null);
} catch { feedback('Le stockage de ce navigateur est indisponible.'); session = null; }
paint();
if (session) recover();
setInterval(() => { if (room && !['ended','closed'].includes(room.phase) && visible()) recover(true); }, 1750);
document.addEventListener('visibilitychange', () => { if (visible()) recover(); });
window.addEventListener('online', () => recover());
