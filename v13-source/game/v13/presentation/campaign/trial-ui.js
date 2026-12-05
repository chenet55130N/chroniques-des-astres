/* V14: trial menu, objectives, results. All actions use the trial runtime. */
(function(){
"use strict";
const api=AstralysTrials,rt=AstralysTrialRuntime,field="astralTrialsV14";
let category="all";
const saved=()=>api.state(save[field]);
const status=(mask,i)=>!!(mask&(1<<i));
const stars=mask=>[0,1,2].map(i=>'<span class="'+(status(mask,i)?"earned":"empty")+'" aria-label="'+(status(mask,i)?"Objectif acquis":"Objectif à réaliser")+'">★</span>').join("");
const actual=(g,n)=>g.op===">="?n>=g.value:g.op==="<="?n<=g.value:n===g.value;
const blocked=()=>game&&!game.over;
function open(){
 if(blocked()||!rt.unlocked())return false;
 const s=saved(),summary=api.summary(s);
 const filters=["all",...api.categories].map(c=>'<button class="'+(c===category?"primary":"")+'" onclick="v14TrialCategory(\''+esc(c)+'\')">'+(c==="all"?"Toutes":esc(c))+'</button>').join("");
 const groups=api.categories.filter(c=>category==="all"||c===category).map(c=>'<section class="v14-trial-group"><h3>'+esc(c)+'</h3>'+api.missions.filter(m=>m.category===c).map(m=>{
  const r=s.records[m.id]||{mask:0};
  return '<button class="v14-trial-row" onclick="v14TrialDetail('+m.id+')"><small>Épreuve '+String(m.id).padStart(2,"0")+'</small><strong>'+esc(m.name)+'</strong><span class="v14-mastery">'+stars(r.mask)+'</span></button>';
 }).join("")+'</section>').join("");
 showModal('<section class="v14-trials"><h2>Épreuves astrales</h2><p>'+summary.completed+'/30 épreuves remportées · '+summary.mastery+'/90 étoiles de maîtrise</p><progress max="90" value="'+summary.mastery+'"></progress><p>Rejoue librement chaque épreuve. Les étoiles ordinaires sont versées une seule fois par objectif.</p><div class="v14-trial-filters">'+filters+'</div><div class="v14-trial-list">'+groups+'</div><button onclick="closeModal()">Fermer</button></section>');
 return true;
}
function detail(id){
 if(blocked()||!rt.unlocked()||!Number.isInteger(id)||!api.missions[id-1])return false;
 const m=api.missions[id-1],r=saved().records[id]||{mask:0,wins:0,attempts:0};
 const loan=m.deck==="loan"?"Deck de prêt (50 cartes)":'Ton deck actif (50 cartes)';
 const constraints=[m.loan.maxAtk?"ATK de base ≤ "+m.loan.maxAtk:null,m.loan.minDef?"DEF de base ≥ "+m.loan.minDef:null,m.loan.healing?"Magies de soin incluses":null,m.loan.pacts?"5 Pactes différents inclus":null,m.terrain?"Terrain initial : "+cards[m.terrain].name:null].filter(Boolean).join(" · ");
 showModal('<section class="v14-trials"><small>Épreuve '+m.id+' · '+esc(m.category)+'</small><h2>'+esc(m.name)+'</h2><p>'+loan+'</p><p>'+esc(constraints)+'</p><p>PV initiaux : '+m.playerHP+' / '+m.enemyHP+' · Niveau adverse '+m.aiLevel+'</p><p>'+r.wins+' victoire(s) / '+r.attempts+' tentative(s)</p><div class="v14-trial-goals">'+m.goals.map((g,i)=>'<div><span class="v14-mastery">'+'<span class="'+(status(r.mask,i)?"earned":"empty")+'">★</span></span><strong>'+esc(g.label)+'</strong><small>'+(status(r.mask,i)?"Récompense acquise":"+"+api.rewards[i]+" étoiles")+'</small></div>').join("")+'</div><button class="primary" onclick="v14StartTrial('+id+')">Commencer l’épreuve</button><button onclick="openV14Trials()">Retour aux épreuves</button></section>');
 return true;
}
function goals(){
 if(!game?.trialV14||game.over||busy||cinemaRunning||cinemaScheduled)return false;
 const m=api.missions[game.trialV14.id-1],stats=rt.stats();
 showModal('<section class="v14-trials"><h2>Objectifs de l’épreuve</h2><p>'+esc(m.name)+'</p><div class="v14-trial-goals">'+m.goals.map((g,i)=>{
  const n=stats[g.metric]??0,ok=i!==0&&actual(g,n);
  return '<div><strong>'+esc(g.label)+'</strong><small>'+(i===0?"Victoire requise":(ok?"Seuil atteint":"En cours")+' · '+n+' / '+g.value)+'</small></div>';
 }).join("")+'</div><p>Les objectifs supplémentaires sont validés uniquement en cas de victoire.</p><button onclick="closeModal()">Reprendre le duel</button></section>');
 return true;
}
function result(){
 const g=game,t=g?.trialV14,z=t?.settlement;
 if(!z)return false;
 const m=api.missions[t.id-1],mask=api.evaluate(t.id,g.won,z.metrics),newMask=z.result?.newMask||0;
 showModal('<section class="v14-trials"><h2>'+(g.won?'Victoire !':'Défaite')+'</h2><p>'+esc(m.name)+' · '+esc(z.why)+' · '+g.turn+' tours</p><div class="v14-trial-goals">'+m.goals.map((goal,i)=>'<div><strong>'+esc(goal.label)+'</strong><small>'+(status(mask,i)?"Réussi":"Non réalisé")+(status(newMask,i)?" · +"+api.rewards[i]+" étoiles":"")+'</small></div>').join("")+'</div>'+
 (z.saved?'<p role="status">+'+z.result.stars+' étoiles ordinaires'+(g.won?' · crédit du laboratoire selon le plafond':'')+'</p><div class="choices"><button onclick="v14StartTrial('+t.id+')">Rejouer</button><button class="primary" onclick="closeModal();go(\'home\');openV14Trials()">Retour aux épreuves</button></div>':'<p role="alert">'+esc(z.error)+'</p><button class="primary" onclick="v14TrialRetry()">Réessayer l’enregistrement</button>')+'</section>');
 return true;
}
const oldDuel=duelHTML;
duelHTML=function(...args){
 const h=oldDuel.apply(this,args);
 return game?.trialV14?h.replace('<div class="tools3">','<div class="tools3"><button onclick="openV14Goals()" '+(game.over||busy||cinemaRunning||cinemaScheduled?"disabled":"")+'>Objectifs</button>'):h;
};
const oldPost=openPost11;
openPost11=function(...args){
 const r=oldPost.apply(this,args);
 if(!blocked()&&rt.unlocked()){
  const modal=document.querySelector("#overlay .modal");
  if(modal&&!modal.querySelector("[data-v14-trials]")){
   const b=document.createElement("button");b.type="button";b.className="primary";b.dataset.v14Trials="true";b.textContent="Épreuves astrales — 30 défis";b.onclick=open;modal.prepend(b);
  }
 }
 return r;
};
Object.assign(globalThis,{openV14Trials:open,v14TrialCategory:c=>{if(c!=="all"&&!api.categories.includes(c))return false;category=c;return open();},v14TrialDetail:detail,v14StartTrial:rt.start,openV14Goals:goals,v14TrialResult:result,v14TrialRetry:rt.retry});
})();
