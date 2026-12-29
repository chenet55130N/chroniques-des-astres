/* Ordered fusion experimentation with uncapped, victory-earned credits. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysFusionLab=api;})(globalThis,function(){
"use strict";
const WIN=5,field="fusionCreditsV2";
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const n=x=>nat(x)?x:0;
const modes=["regular","astral","exam","online"];
function validCredit(x){return !!x&&x.version===2&&nat(x.balance)&&modes.every(k=>nat(x[k]));}
function examWins(p){return nat(p?.fusionExamWins)?p.fusionExamWins:(p&&!p.legacy&&!p.skipped&&p.stage>=11&&n(p.attempts)>n(p.losses)?1:0);}
function counters(p,online=0){return {regular:n(p.wins),astral:Object.values(p.astralTrialsV14?.records||{}).reduce((a,r)=>a+n(r?.wins),0),exam:examWins(p.prologue12),online:n(online)};}
function project(p,online=0){
 const counts=counters(p,online),previous=p[field];
 if(validCredit(previous)){
  const next={...previous};for(const k of modes){const delta=Math.max(0,counts[k]-previous[k]);next.balance+=WIN*delta;next[k]=Math.max(previous[k],counts[k]);}return next;
 }
 // One-time retroactive compensation: old capped balances did not preserve the number of used or lost credits.
 return {version:2,balance:Math.max(n(p.fusionTrialsV134),WIN*modes.reduce((a,k)=>a+counts[k],0)),...counts};
}
function sync(p,online=0){p[field]=project(p,online);delete p.fusionTrialsV134;return p[field];}
function debit(p,online,cost){const state=project(p,online);if(!nat(cost)||state.balance<cost)throw Error("Aucun crédit disponible. Remporte un duel pour gagner "+WIN+" crédits.");state.balance-=cost;p[field]=state;delete p.fusionTrialsV134;return state.balance;}
function trial(input,a,b){
 if(typeof a!=="string"||typeof b!=="string"||!input.allowed(a)||!input.allowed(b)||!(input.owned[a]>0)||!(input.owned[b]>0)||a===b&&input.owned[a]<2)throw Error("Deux exemplaires compatibles doivent être possédés.");
 const key=[a,b].sort().join("|");
 const known=Object.hasOwn(input.known,key);
 const r=input.resolve(a,b);
 if(!r||!["fusion","equip","equipReverse","fail"].includes(r.kind))throw Error("Résultat indisponible.");
 const kind=r.kind==="fusion"&&input.publicResult(r.id)?"fusion":r.kind==="equip"||r.kind==="equipReverse"?"equipment":"incompatible";
 if(known&&(kind!=="fusion"||r.id!==input.known[key]))throw Error("Recette inactive.");
 const cost=known?0:1;if(cost>n(input.balance))throw Error("Aucun crédit disponible.");return Object.freeze({kind,result:kind==="fusion"?r.id:null,known,cost,balance:n(input.balance)-cost});
}
// Exact placement simulation is injected by the game. This layer never mutates
// the collection, the duel or the recipe book.
function analyze(input,ids){
 if(!Array.isArray(ids)||ids.length<2||ids.length>5)throw Error("Choisis de deux à cinq cartes.");
 const count=Object.create(null);
 for(const id of ids){
  if(typeof id!=="string"||!input.allowed(id))throw Error("Carte incompatible avec le laboratoire.");
  count[id]=(count[id]||0)+1;
  if(count[id]>input.owned[id]||!(input.owned[id]>0))throw Error("Exemplaires insuffisants.");
 }
 const calc=input.simulate(ids.slice());
 if(!calc?.result?.id||!Array.isArray(calc.steps)||!input.publicResult(calc.result.id))throw Error("Résultat indisponible.");
 const steps=calc.steps.map(x=>({...x,materials:x.materials?.slice(),kept:x.kept?.slice(),detached:x.detached?.slice()}));
 if(steps.some(x=>!input.publicResult(x.out)||!["fusion","special","equip","equipReverse","fail"].includes(x.kind)))throw Error("Résultat indisponible.");
 const discovered=steps.filter(x=>x.kind==="fusion").map(x=>[[x.a,x.b].sort().join("|"),x.out]);
 const special=steps.some(x=>x.kind==="special");
 const found=discovered.length+(special?1:0);
 const lastFail=steps.findLastIndex(x=>x.kind==="fail"),lastFusion=steps.findLastIndex(x=>x.kind==="fusion"||x.kind==="special");
 const chainKey=JSON.stringify(special?ids.slice().sort():ids);
 const known=found>0&&((lastFusion>lastFail&&input.chains?.[chainKey]?.result===calc.result.id)||
  (!special&&lastFail<0&&!calc.discarded?.length&&discovered.every(([k,out])=>input.known[k]===out)));
 return {kind:found?"fusion":steps.some(x=>x.kind==="equip"||x.kind==="equipReverse")?"equipment":"incompatible",
  ids:ids.slice(),result:calc.result.id,equips:(calc.result.equips||[]).slice(),steps,discarded:(calc.discarded||[]).slice(),
  discovered,special,found,chainKey,recordChain:ids.length>=3&&lastFusion>lastFail,known,cost:known?0:1};
}
function trialSequence(input,ids){
 const r=analyze(input,ids),balance=n(input.balance);if(r.cost>balance)throw Error("Aucun crédit disponible. Remporte un duel pour gagner "+WIN+" crédits.");return {...r,balance:balance-r.cost};
}
// Group only recorded, currently valid recipes, never enumerate undiscovered combinations.
function groupAtlas(entries,seenIds=[]){
 const map=new Map();
 for(const id of seenIds)if(typeof id==="string")map.set(id,{id,recipes:[]});
 for(const r of entries){if(!map.has(r.result))map.set(r.result,{id:r.result,recipes:[]});const group=map.get(r.result);if(!group.recipes.some(x=>x.key===r.key))group.recipes.push(r);}
 return [...map.values()].map(g=>({...g,latest:Math.max(0,...g.recipes.map(r=>r.date||0))}));
}
function ownedEnough(owned,ids,allowed=()=>true){
 const count=Object.create(null);return ids.every(id=>allowed(id)&&((count[id]=(count[id]||0)+1)<=Number(owned[id]||0)));
}
return Object.freeze({WIN,field,validCredit,examWins,counters,project,sync,debit,trial,analyze,trialSequence,groupAtlas,ownedEnough});
});
