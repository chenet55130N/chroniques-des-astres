/* Read-only ordered fusion experimentation and bounded attempt balance. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysFusionLab=api;})(globalThis,function(){
"use strict";
const CAP=30,WIN=10;
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=CAP;
const balance=n=>{if(n===undefined)return 0;if(!valid(n))throw Error("Solde d’essais invalide");return n;};
function credit(n){return Math.min(CAP,balance(n)+WIN);}
function trial(input,a,b){
 const n=balance(input.balance);
 if(typeof a!=="string"||typeof b!=="string"||!input.allowed(a)||!input.allowed(b)||!(input.owned[a]>0)||!(input.owned[b]>0)||a===b&&input.owned[a]<2)throw Error("Deux exemplaires compatibles doivent être possédés.");
 const key=[a,b].sort().join("|");
 const known=Object.hasOwn(input.known,key);
 if(!known&&!n)throw Error("Aucun essai inconnu disponible.");
 const r=input.resolve(a,b);
 if(!r||!["fusion","equip","equipReverse","fail"].includes(r.kind))throw Error("Résultat indisponible.");
 const kind=r.kind==="fusion"&&input.publicResult(r.id)?"fusion":r.kind==="equip"||r.kind==="equipReverse"?"equipment":"incompatible";
 if(known&&(kind!=="fusion"||r.id!==input.known[key]))throw Error("Recette inactive.");
 return Object.freeze({kind,result:kind==="fusion"?r.id:null,known,cost:known?0:1,balance:n-(known?0:1)});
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
 const chainKey=JSON.stringify(ids);
 const known=found>0&&((lastFusion>lastFail&&input.chains?.[chainKey]?.result===calc.result.id)||
  (lastFail<0&&!calc.discarded?.length&&discovered.every(([k,out])=>input.known[k]===out)&&(!special||input.specialKnown===true)));
 return {kind:found?"fusion":steps.some(x=>x.kind==="equip"||x.kind==="equipReverse")?"equipment":"incompatible",
  ids:ids.slice(),result:calc.result.id,equips:(calc.result.equips||[]).slice(),steps,discarded:(calc.discarded||[]).slice(),
  discovered,special,found,chainKey,recordChain:ids.length>=3&&lastFusion>lastFail,known,cost:known?0:1};
}
function trialSequence(input,ids){
 const n=balance(input.balance),report=analyze(input,ids);
 if(report.cost>n)throw Error("Aucun essai inconnu disponible.");
 return {...report,balance:n-report.cost};
}
return Object.freeze({CAP,WIN,valid,balance,credit,trial,analyze,trialSequence});
});
