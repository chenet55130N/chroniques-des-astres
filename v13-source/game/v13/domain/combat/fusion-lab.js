/* V13.4: read-only two-card experimentation and bounded attempt balance. */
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
return Object.freeze({CAP,WIN,valid,balance,credit,trial});
});
