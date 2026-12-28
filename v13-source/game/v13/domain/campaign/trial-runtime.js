/* V14: bridge real combat actions to the isolated mastery record. */
(function(){
"use strict";
const api=AstralysTrials,storageKey="v13phase1_astralys_alpha5_v1",field="astralTrialsV14";
const contexts=new WeakMap();
const current=()=>game?.trialV14||null;
const mission=id=>Number.isInteger(id)?api.missions[id-1]:null;
const unlocked=()=>!pendingMigrationB1&&pr12State().stage===12&&celState().final&&E11.done(state11());
function tracker(m){
 return {id:m.id,deck:m.deck,metrics:{fusions:0,distinctFusions:0,maxChain:0,destroyedByAttack:0,directAttacks:0,maxAttack:0,defenseWins:0,healing:0,equips:0,terrainTurns:0,terrains:0,astralWins:0,rituals:0,distinctRituals:0,pacts:0},recipes:[],ritualKinds:[],terrainKinds:[],countedTurns:[],settlement:null};
}
function add(t,k,n=1){t.metrics[k]+=n;}
function unique(t,items,k,v){if(!t[items].includes(v))t[items].push(v);t.metrics[k]=t[items].length;}
function countTurn(g){const t=g.trialV14,m=mission(t.id);if(!m.terrain||g.side!=="p"||g.terrain!==m.terrain||t.countedTurns.includes(g.turn))return;t.countedTurns.push(g.turn);add(t,"terrainTurns");}
function stats(g=game){const t=g?.trialV14;if(!t)return null;return {...t.metrics,hp:g.p.hp,turns:g.turn,won:Number(!!g.won)};}
function start(id){
 const m=mission(id);if(!m||!unlocked()||game&&!game.over||current()?.settlement&&!current().settlement.saved)return false;
 try{
  if(m.deck==="own"&&!legalDeck11(save.deck))throw Error("Sélectionne un deck valide de 50 cartes.");
  const config={mission:m,catalog:C11.cards,limit:limitRC2,validate:deckValid10,seed:rand(2147483647)};
  const deck=m.deck==="loan"?AstralysTrialDecks.build({...config,enemy:false}):save.deck.slice();
  const enemy=AstralysTrialDecks.build({...config,seed:rand(2147483647),enemy:true});
  closeModal();
  begin11({id:"trial-"+m.id,name:m.name,title:"Épreuve astrale",aiLevel:m.aiLevel,endgamePower:m.balance.power,terrain:m.terrain,trialV14:tracker(m)},deck,enemy,true,{mode:"trial",id:m.id});
  game.p.hp=m.playerHP;game.e.hp=m.enemyHP;
  countTurn(game);render();return true;
 }catch(e){showModal('<h2>Épreuve indisponible</h2><p>'+esc(e.message)+'</p><button onclick="openV14Trials()">Retour</button>');return false;}
}
const oldSeq=sequence;
sequence=function(ids,initial=null,track=false){
 const r=oldSeq(ids,initial,track),t=current();
 if(t&&track&&game.side==="p"&&!game.over){
  const successful=r.steps.filter(x=>x.kind==="fusion");
  add(t,"fusions",successful.length);
  t.metrics.maxChain=Math.max(t.metrics.maxChain,successful.length);
  for(const x of successful)unique(t,"recipes","distinctFusions",key(x.a,x.b));
  add(t,"equips",r.steps.filter(x=>x.kind==="equip").length);
 }
 return r;
};
const oldTrap=trap;
trap=function(s,i){const c=contexts.get(game);if(c)c.inTrap=true;try{const r=oldTrap(s,i);if(c)c.trapped=!!r;return r;}finally{if(c)c.inTrap=false;}};
function resolveBattle(g,c,ok){
 if(!ok||c.counted||c.trapped||c.inTrap)return;
 c.counted=true;const t=g.trialV14;
 if(c.s==="p"){
  t.metrics.maxAttack=Math.max(t.metrics.maxAttack,c.ap);
  if(c.j===null&&g.e.hp<c.hpE)add(t,"directAttacks");
  if(c.d&&!g.e.mon[c.j]){add(t,"destroyedByAttack");if(c.bonusA)add(t,"astralWins");}
 }else if(c.d?.mode==="def"&&g.p.mon[c.j]===c.d&&g.e.hp<c.hpE)add(t,"defenseWins");
}
const oldBattle=battle;
battle=function(s,i,j=null){
 const g=game,t=current(),a=g?.[s].mon[i];
 if(!t||!a)return oldBattle(s,i,j);
 const d=j===null?null:g[other(s)].mon[j],{attacker,bonusA}=combatPower(s,a,d);
 const c={s,j,d,ap:attacker.atk,bonusA,hpE:g.e.hp,counted:false,trapped:false,inTrap:false};
 contexts.set(g,c);
 try{const r=oldBattle(s,i,j);resolveBattle(g,c,r);return r;}finally{contexts.delete(g);}
};
const oldCast=cast;
cast=function(s,id,target=null){
 const g=game,t=current(),before=g?.p.hp,terrainBlocked=g?.domain10?.owner===s,m=target===null?null:g?.p.mon[target],equipCount=m?.equips?.length||0;
 const r=oldCast(s,id,target);
 if(t&&g===game&&s==="p"){
  if(g.p.hp>before)add(t,"healing",g.p.hp-before);
  if(cards[id]?.effect==="terrain"&&g.terrain===id&&g.terrainOwner==="p"&&!terrainBlocked)unique(t,"terrainKinds","terrains",id);
  if(m&&g.p.mon[target]===m&&(m.equips?.length||0)>equipCount)add(t,"equips",(m.equips?.length||0)-equipCount);
 }
 return r;
};
const oldRitual=applyRitual;
applyRitual=function(s,k,...args){
 const g=game,t=current(),hp=g?.p.hp,r=oldRitual(s,k,...args);
 if(t&&g===game&&s==="p"&&r){add(t,"rituals");unique(t,"ritualKinds","distinctRituals",k);if(g.p.hp>hp)add(t,"healing",g.p.hp-hp);if(k==="domain"&&g.terrain)unique(t,"terrainKinds","terrains",g.terrain);}
 return r;
};
const oldPact=applyPact10;
applyPact10=function(s,...args){const g=game,t=current(),hp=g?.p.hp,r=oldPact(s,...args);if(t&&g===game&&s==="p"&&r){add(t,"pacts");if(g.p.hp>hp)add(t,"healing",g.p.hp-hp);}return r;};
const oldDamage=damage;
damage=function(s,n){const g=game,t=current(),before=g?.p.hp,r=oldDamage(s,n);if(t&&g===game&&g.p.hp>before)add(t,"healing",g.p.hp-before);return r;};
const oldTurn=transition10;
transition10=function(...args){const g=game,r=oldTurn.apply(this,args);if(g===game&&g.trialV14&&!g.over)countTurn(g);return r;};
function settle(g){
 const t=g.trialV14,z=t.settlement;
 if(!z||z.saved)return false;
 const old=save;
 try{
  const result=api.record(save[field],t.id,g.won,z.metrics),next=JSON.parse(JSON.stringify(save));
  next[field]=result.state;next.stars+=result.stars;next.c11.stars+=result.stars;
  if(g.won)next.fusionTrialsV134=AstralysFusionLab.credit(next.fusionTrialsV134);
  if(!validSaveB1(next))throw Error("Sauvegarde invalide.");
  save=next;persist();
  const raw=localStorage.getItem(storageKey);
  if(raw!==JSON.stringify(save)||!validSaveB1(JSON.parse(raw||"null")))throw Error("Écriture non confirmée.");
  z.saved=true;z.result=result;z.error="";return true;
 }catch(e){save=old;z.error="Enregistrement impossible. Réessaie avant de quitter.";return false;}
}
function finish(winner,why){
 const g=game,t=current();if(!t||g.over)return;
 const c=contexts.get(g);if(c)resolveBattle(g,c,true);
 g.over=true;g.won=winner==="p";busy=false;
 t.settlement={why:String(why||""),metrics:stats(g),saved:false,result:null,error:""};
 settle(g);log(g.won?"Victoire dans l’épreuve":"Défaite dans l’épreuve");sound(g.won?850:160);render();globalThis.v14TrialResult();
}
function retry(){if(!game?.over||!current()?.settlement)return false;const ok=settle(game);globalThis.v14TrialResult();return ok;}
const oldGo=go,oldAbandon=abandon;
go=function(...args){if(current()?.settlement&&!current().settlement.saved){globalThis.v14TrialResult();return false;}return oldGo.apply(this,args);};
abandon=function(s){if(!current())return oldAbandon(s);if(!game.over)result11("e","Abandon");if(!current()?.settlement?.saved)return false;game=null;busy=false;skipCinematics();closeModal();screen=s;render();return true;};
globalThis.AstralysTrialRuntime=Object.freeze({unlocked,start,stats,finish,retry});
})();
