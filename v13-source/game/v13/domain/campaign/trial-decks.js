/* V14: deterministic loan decks and opponents; no ownership changes. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysTrialDecks=api;})(globalThis,function(){
"use strict";
function build({mission,catalog,limit,validate,seed=1,enemy=false}){
 let x=seed>>>0;
 const rand=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x%n;};
 const pool=catalog.filter(c=>c&&typeof c.id==="string"&&!c.exclusive&&limit(c.id)>0&&c.type!=="relic");
 const deck=[];
 function add(candidates,n){
   for(let i=0;i<n;i++){
     const available=candidates.filter(c=>deck.filter(id=>id===c.id).length<limit(c.id)&&validate([...deck,c.id]));
     if(!available.length)throw Error("Pool d’épreuve insuffisant");
     deck.push(available[rand(available.length)].id);
   }
 }
 const loan=mission.loan||{};
 let monsters=pool.filter(c=>c.type==="monster"&&(enemy?c.tier>=Math.max(0,Math.min(3,mission.aiLevel-2))&&c.tier<=Math.min(4,mission.aiLevel):(!loan.maxAtk||c.atk<=loan.maxAtk)&&(!loan.minDef||c.def>=loan.minDef)));
 if(!monsters.length)throw Error("Aucun monstre admissible");
 const terrain=enemy?mission.terrain:loan.terrain;
 const tc=pool.find(c=>c.id===terrain&&c.effect==="terrain");
 const favored=enemy?monsters.filter(c=>c.f===mission.family):tc?monsters.filter(c=>tc.good.includes(c.f)):monsters;
 // Theme the deck without relying on enough cards of one family.
 for(let i=0;i<22;i++){
   const eligible=favored.filter(c=>deck.filter(id=>id===c.id).length<limit(c.id)&&validate([...deck,c.id]));
   add(eligible.length?eligible:monsters,1);
 }
 add(monsters,12);
 if(tc)add([tc],1);
 if(!enemy&&loan.healing)add(pool.filter(c=>c.type==="magic"&&["heal","heal2"].includes(c.effect)),3);
 if(!enemy&&loan.pacts)add(pool.filter(c=>c.type==="pact"&&["K06","K08","K09","K11","K17"].includes(c.id)),5);
 else add(pool.filter(c=>c.type==="pact"),3);
 const supports=pool.filter(c=>["magic","trap"].includes(c.type));
 add(supports,50-deck.length);
 if(deck.length!==50||!validate(deck))throw Error("Deck d’épreuve invalide");
 return deck;
}
return Object.freeze({build});
});
