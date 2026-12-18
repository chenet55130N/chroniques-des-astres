/* Tournois astraux: existing free-duel engine, rewards and checkpoint, with an independent bracket. */
(function(){
"use strict";
const D=AstralysTournament,field="tournamentV1",key="v13phase1_astralys_alpha5_v1";
const guarded=()=>pendingMigrationB1||!!(game&&!game.over);
const clean=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ledger=()=>save[field]===undefined?D.initial():D.valid(save[field])?save[field]:null;
const defeated=()=>state11().completed.filter(id=>A11.canPlay(state11(),id,true));
const duel=id=>A11.duels.find(d=>d.id===id);
const name=id=>id==="player"?"Toi":id===null?"À déterminer":duel(id)?.name||"Adversaire";
const button=(label,action,cls="",disabled=false)=>'<button type="button" class="'+cls+'" '+(disabled?'disabled ':'')+'onclick="'+action+'">'+clean(label)+'</button>';
const stat=(n,l)=>'<div><b>'+clean(n)+'</b><small>'+clean(l)+'</small></div>';
const panel=(html,cls="")=>'<section class="ast-tour-panel '+cls+'">'+html+'</section>';
let cat="init",slot=-1,view="tour",pending=null;
const oldValid=validSaveB1;
validSaveB1=function(s){return oldValid(s)&&(s[field]===undefined||D.valid(s[field])&&(!s[field].active||s[field].active.deck.every(id=>Object.hasOwn(cards,id)))&&(s[field].active?.status!=="running"||s[field].active.deck.every(id=>s[field].active.deck.filter(x=>x===id).length<=(s.owned[id]||0))));};
function write(next){
 if(guarded()||!D.valid(next))return false;
 const old=save[field];save[field]=next;
 try{persist();const raw=JSON.parse(localStorage.getItem(key)||"null");if(!raw||JSON.stringify(raw[field])!==JSON.stringify(next))throw Error("Écriture non confirmée");return true;}
 catch(e){if(old===undefined)delete save[field];else save[field]=old;console.warn("Tournoi astral : écriture non confirmée",e);return false;}
}
const oldCampaign=campaign;
campaign=function(...args){
 const html=oldCampaign.apply(this,args);if(screen!=="free")return html;
 const s=ledger(),t=s?.active;
 return '<section class="panel ast-tour-entry"><div><span class="ast-tour-cup" aria-hidden="true">🏆</span><h2>Tournois astraux</h2><p>'+ (t?.status==="running"?clean(D.category(t.category).name)+" · "+clean(D.rounds[t.round]):"8 participants · 3 duels · Élimination directe")+'</p></div>'+button(t?.status==="running"?"Reprendre le tournoi":"Accéder aux tournois","openV19Tournament()","primary")+'</section>'+html;
};
function decks(){
 const b=v131DeckManager.sync(save.decksV13,save.deck,save.owned);
 return b.slots.map((d,i)=>d&&legalDeck11(d.cards)?{...d,i}:null).filter(Boolean);
}
function composition(d){
 const types=[["monster","Monstres","#a788d6"],["magic","Magies","#78b6e0"],["equip","Équipements","#e8c67d"],["trap","Pièges","#d28ba5"],["field","Terrains","#75b89c"],["other","Autres","#c7b9cc"]];
 const kind=id=>{const c=cards[id];return c.effect==="terrain"?"field":c.type==="monster"?"monster":c.type==="equip"||c.type==="equipment"?"equip":c.type==="trap"?"trap":c.type==="magic"||c.type==="spell"?"magic":"other";};
 const counts=types.map(([type,l,color])=>[d.cards.filter(id=>kind(id)===type).length,l,color]).filter(x=>x[0]);
 return '<div class="ast-tour-deckbar">'+counts.map(([n,l,color])=>'<i style="background:'+color+';width:'+n*2+'%"></i>').join("")+'</div><div class="ast-tour-legend">'+counts.map(([n,l,color])=>'<span><i style="background:'+color+'"></i>'+n+' '+l+'</span>').join("")+'</div>';
}
function lobby(s){
 const beaten=defeated(),ds=decks();if(!ds.some(d=>d.i===slot))slot=ds.find(d=>d.i===save.decksV13?.active)?.i??ds[0]?.i??-1;
 const d=ds.find(d=>d.i===slot),c=D.category(cat),ready=D.available(cat,beaten)===7;
 return panel('<div class="ast-tour-cup">🏆</div><h2>Tournois astraux</h2><p>Remporte trois duels consécutifs pour devenir champion.</p><div class="ast-tour-tags"><span>8 participants</span><span>Élimination directe</span><span>Inscription gratuite</span></div>',"ast-tour-hero")+
 panel('<h3>Choisir un tournoi</h3>'+D.categories.map(x=>{const n=D.available(x.id,beaten);return '<button class="ast-tour-mode '+(x.id===cat?"chosen":"")+'" aria-pressed="'+(x.id===cat)+'" onclick="v19TournamentCategory(\''+x.id+'\')"><span class="ast-tour-medal">'+x.icon+'</span><span><b>'+x.name+'</b><small>'+x.tier+' · '+n+'/7 adversaires vaincus</small></span><span>'+ (n===7?'✓':'🔒')+'</span></button>';}).join(""))+
 panel('<h3>Ton deck</h3>'+(d?'<label for="ast-tour-deck">Deck inscrit au tournoi</label><select id="ast-tour-deck" onchange="v19TournamentDeck(this.value)">'+ds.map(x=>'<option value="'+x.i+'" '+(slot===x.i?"selected":"")+'>'+clean(x.name)+' · 50 cartes</option>').join("")+'</select>'+composition(d)+'<p class="muted">Deck verrouillé dès l’inscription. PV et cartes réinitialisés à chaque duel.</p>':'<p>Aucun deck légal de 50 cartes. Prépare un deck avant de t’inscrire.</p>'+button("Mes decks","closeModal();openV131Decks()")))+
 panel('<h3>'+c.name+'</h3>'+(!ready?'<p>Débloque ce tournoi en remportant les sept rencontres concernées en campagne.</p>':'')+button("S’inscrire au tournoi","v19TournamentConfirm()","primary",!ready||!d));
}
function bracket(t){
 const line=(m,id)=>'<div class="ast-tour-line '+(id==="player"?"mine ":"")+(m.winner===id&&id!==null?"winner":m.winner!==null?"loser":"")+'"><span>'+clean(name(id))+'</span><span>'+(m.winner===id&&id!==null?"✓":id==="player"?"✦":"")+'</span></div>';
 return panel('<h3>Tableau des rencontres</h3><div class="ast-tour-bracket">'+t.rounds.map((ms,r)=>'<div><h4>'+["Quarts","Demies","Finale"][r]+'</h4><div class="ast-tour-matches">'+ms.map(m=>'<div class="ast-tour-match '+(t.status==="running"&&r===t.round&&(m.a==="player"||m.b==="player")?"next":"")+'">'+line(m,m.a)+line(m,m.b)+'</div>').join("")+'</div></div>').join("")+'</div><p class="muted">Les autres rencontres sont simulées. ✓ : qualifié ou vainqueur.</p>');
}
function active(t){
 const c=D.category(t.category),d=duel(D.opponent(t));
 return panel('<h2>'+c.name+'</h2><p class="ast-tour-round">'+D.rounds[t.round]+'</p><div class="ast-tour-vs"><div><span class="ast-tour-avatar">✦</span><b>Toi</b><small>'+clean(t.deckName)+'</small></div><strong>VS</strong><div>'+portrait11(d)+'<b>'+clean(d.name)+'</b><small>'+clean(d.style)+'</small></div></div><progress max="3" value="'+t.wins+'"></progress><p>'+t.wins+' / 3 victoires</p><div class="ast-tour-stats">'+stat(t.wins,"Victoires")+stat(t.wins,"Cartes gagnées")+stat("50/50","Deck verrouillé")+'</div>'+button("Entrer dans l’arène","v19TournamentStart()","primary"),"ast-tour-hero")+bracket(t)+panel('<h3>🔒 Deck inscrit</h3><p>'+clean(t.deckName)+' · 50 cartes</p>'+button("Abandonner le tournoi","v19TournamentAbandon(false)","danger"));
}
function finished(t){
 const c=D.category(t.category),win=t.status==="champion";
 return panel('<div class="ast-tour-cup">'+(win?c.icon:"⚔")+'</div><h2>'+(win?"Champion astral !":t.status==="abandoned"?"Tournoi abandonné":"Tournoi terminé")+'</h2><p>'+c.name+'</p><p>'+(win?"Tu as remporté les trois duels.":t.status==="eliminated"?"Élimination en "+D.rounds[t.round].toLowerCase()+".":"Tu as quitté le tournoi.")+'</p><div class="ast-tour-stats">'+stat(t.wins+"/3","Victoires")+stat(t.wins,"Cartes gagnées")+stat(win?1:0,"Trophée obtenu")+'</div>'+(win?'<p>🏆 Trophée et titre : Champion des '+c.short+'</p>':t.champion!==null?'<p>Vainqueur : '+clean(name(t.champion))+'</p>':'')+button("Nouveau tournoi","v19TournamentDismiss()","primary"),"ast-tour-hero")+bracket(t);
}
function history(s){return panel('<h2>Palmarès</h2><div class="ast-tour-stats">'+D.categories.map(c=>stat(c.icon+" "+s.titles[c.id],c.short)).join("")+'</div><p>Les titres et trophées sont honorifiques, sans avantage en combat.</p>')+panel('<h3>Derniers tournois</h3>'+(s.history.length?s.history.map(h=>'<div class="ast-tour-history"><div><b>'+D.category(h.category).name+'</b><small>'+clean(h.deckName)+' · '+h.wins+'/3 victoires · '+new Date(h.ended).toLocaleDateString("fr-FR")+'</small></div><strong>'+(h.status==="champion"?"Champion":h.status==="abandoned"?"Abandonné":"Éliminé")+'</strong></div>').join(""):'<p>Aucun tournoi terminé.</p>'));}
function rules(){return panel('<h2>Règlement</h2><ul><li>8 participants, toi et 7 adversaires déjà vaincus en campagne.</li><li>Quarts, demi-finale et finale. Une défaite entraîne l’élimination.</li><li>Le même deck de 50 cartes est conservé pendant les trois rencontres.</li><li>À chaque duel : 8 000 PV, decks complets et mélangés.</li><li>Les autres résultats sont simulés de manière reproductible.</li><li>Une carte par victoire et les récompenses normales du duel libre. Titre et trophée pour le champion.</li><li>Aucune modification de la progression narrative ou du niveau des adversaires.</li><li>Tu peux fermer le jeu et reprendre ton tournoi ou ton duel sauvegardé.</li></ul>');}
function open(next="tour",message=""){
 if(guarded())return false;
 const s=ledger();if(!s){showModal('<h2>Tournois indisponibles</h2><p>La sauvegarde du tournoi est incohérente. Aucune donnée n’a été effacée.</p>'+button("Fermer","closeModal()"));return false;}
 view=["tour","history","rules"].includes(next)?next:"tour";
 showModal('<div class="ast-tour"><nav class="ast-tour-tabs">'+[["tour","Tournois"],["history","Palmarès"],["rules","Règles"]].map(([v,l])=>button(l,"openV19Tournament(\'"+v+"\')",view===v?"primary":"")).join("")+'</nav>'+(message?'<p role="status">'+clean(message)+'</p>':'')+(view==="history"?history(s):view==="rules"?rules():!s.active?lobby(s):s.active.status==="running"?active(s.active):finished(s.active))+button("Retour au duel libre","closeModal();go(\'free\')")+'</div>');
 return true;
}
function confirm(){
 if(guarded()||!ledger()||ledger().active||D.available(cat,defeated())!==7)return false;
 const d=decks().find(d=>d.i===slot);if(!d)return false;
 showModal('<h2>Confirmer l’inscription</h2><p>'+D.category(cat).name+'</p><p>Deck : <b>'+clean(d.name)+'</b> · 50 cartes. Il sera verrouillé pendant le tournoi.</p><p>Gratuit · 8 participants · 3 duels maximum.</p>'+button("S’inscrire","v19TournamentRegister()","primary")+button("Annuler","openV19Tournament()"));return true;
}
function register(){
 if(guarded()||!ledger()||ledger().active)return false;
 const d=decks().find(d=>d.i===slot);if(!d)return false;
 const s=D.clone(ledger()),seed=crypto.getRandomValues(new Uint32Array(1))[0];
 if(!D.register(s,cat,d.cards,d.name,seed,defeated())||!write(s))return open("tour","Inscription non enregistrée.");
 return open();
}
function startRound(){
 const t=ledger()?.active;if(guarded()||!t||t.status!=="running")return false;
 const mark=D.tag(t),d=duel(mark.opponent);
 if(!d||!A11.canPlay(state11(),d.id,true)||!legalDeck11(t.deck))return open("tour","Le deck inscrit ou cet adversaire n’est plus disponible. Vérifie ta sauvegarde.");
 closeModal();
 begin11(d,t.deck.slice(),A11.deckFor(d.id,C11,rand(2147483647),t.deck),true);
 game[field]=mark;
 render();return true;
}
function abandonTour(confirmed){
 const s=ledger();if(guarded()||s?.active?.status!=="running")return false;
 if(!confirmed){showModal('<h2>Abandonner le tournoi ?</h2><p>Les récompenses déjà obtenues restent dans ta collection. Le tournoi sera terminé.</p>'+button("Abandonner","v19TournamentAbandon(true)","danger")+button("Annuler","openV19Tournament()"));return true;}
 const next=D.clone(s);if(!D.abandon(next)||!write(next))return open("tour","Abandon non enregistré.");return open();
}
function dismiss(){const s=ledger();if(guarded()||!s)return false;const next=D.clone(s);return D.dismiss(next)&&write(next)?open():false;}
// Commit bracket progress in the exact canonical save write that awards the duel.
const oldPersist=persist;
persist=function(...args){
 if(pending&&!pending.settled&&pending.g===game&&game.over){
  const won=!!game.won,s=ledger();
  if(save.wins===pending.wins+(won?1:0)&&save.losses===pending.losses+(won?0:1)&&s&&D.matches(s.active,game[field])){
   const next=D.clone(s);if(D.result(next,game[field],won)){save[field]=next;pending.settled=true;}
  }
 }
 return oldPersist.apply(this,args);
};
function finishWrap(fn){return function(...args){
 const g=game,s=ledger();
 if(pending||!g||g.over||!D.matches(s?.active,g[field])||!g.free||g.d11?.id!==g[field].opponent)return fn.apply(this,args);
 pending={g,wins:save.wins,losses:save.losses,settled:false};
 try{
  const result=fn.apply(this,args);
  if(pending.settled&&g.over){
   const b=[...document.querySelectorAll("#overlay .modal button.primary")].find(x=>x.textContent.trim()==="Continuer");
   if(b){const note=document.createElement("p");note.className="ast-tour-result";const t=ledger().active;note.textContent=t.status==="champion"?"🏆 Champion astral !":t.status==="eliminated"?"Tournoi terminé · élimination":"Qualifié pour la "+D.rounds[t.round].toLowerCase();b.before(note);b.setAttribute("onclick","closeModal();go('free');openV19Tournament()");}
  }
  return result;
 }finally{pending=null;}
};}
finish=finishWrap(finish);result11=finishWrap(result11);
Object.assign(globalThis,{openV19Tournament:open,v19TournamentCategory:id=>{if(D.category(id)&&!ledger()?.active){cat=id;return open();}},v19TournamentDeck:i=>{if(!ledger()?.active){slot=Number(i);return open();}},v19TournamentConfirm:confirm,v19TournamentRegister:register,v19TournamentStart:startRound,v19TournamentAbandon:abandonTour,v19TournamentDismiss:dismiss});
})();
