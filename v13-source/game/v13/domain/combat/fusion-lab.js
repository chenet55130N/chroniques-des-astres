/* Unlimited read-only ordered fusion experimentation. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysFusionLab=api;})(globalThis,function(){
"use strict";
function trial(input,a,b){
 if(typeof a!=="string"||typeof b!=="string"||!input.allowed(a)||!input.allowed(b)||!(input.owned[a]>0)||!(input.owned[b]>0)||a===b&&input.owned[a]<2)throw Error("Deux exemplaires compatibles doivent être possédés.");
 const key=[a,b].sort().join("|");
 const known=Object.hasOwn(input.known,key);
 const r=input.resolve(a,b);
 if(!r||!["fusion","equip","equipReverse","fail"].includes(r.kind))throw Error("Résultat indisponible.");
 const kind=r.kind==="fusion"&&input.publicResult(r.id)?"fusion":r.kind==="equip"||r.kind==="equipReverse"?"equipment":"incompatible";
 if(known&&(kind!=="fusion"||r.id!==input.known[key]))throw Error("Recette inactive.");
 return Object.freeze({kind,result:kind==="fusion"?r.id:null,known});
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
  discovered,special,found,chainKey,recordChain:ids.length>=3&&lastFusion>lastFail,known};
}
function trialSequence(input,ids){
 return analyze(input,ids);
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
return Object.freeze({trial,analyze,trialSequence,groupAtlas,ownedEnough});
});
