/* V14: deterministic loan decks and opponents; no ownership changes. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysTrialDecks=api;})(globalThis,function(){
"use strict";
function build({mission,catalog,limit,validate,seed=1,enemy=false}){
 let x=seed>>>0;
 const rand=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n);};
 const pool=catalog.filter(c=>c&&typeof c.id==="string"&&!c.exclusive&&limit(c.id)>0&&c.type!=="relic");
 const deck=[];
 function add(candidates,n,cap=Infinity){
   for(let i=0;i<n;i++){
     const available=candidates.filter(c=>deck.filter(id=>id===c.id).length<Math.min(cap,limit(c.id))&&validate([...deck,c.id]));
     if(!available.length)throw Error("Pool d’épreuve insuffisant");
     deck.push(available[rand(available.length)].id);
   }
 }
 const loan=mission.loan||{};
 if(enemy&&mission.balance){
  const b=mission.balance,lo=Math.floor(b.power),hi=Math.min(4,lo+1),higher=Math.round((b.power-lo)*34);
  const all=pool.filter(c=>c.type==="monster"&&!c.exclusive&&Number.isFinite(c.tier));
  // Distribute higher-tier cards across the themed and varied portions.
  for(let i=0;i<34;i++){
   const tier=Math.floor((i+1)*higher/34)>Math.floor(i*higher/34)?hi:lo;
   const tierPool=all.filter(c=>c.tier===tier);
   const eligible=tierPool;
   const thematic=eligible.filter(c=>c.f===mission.family&&deck.filter(id=>id===c.id).length<Math.min(3,limit(c.id)));
   let candidates=i<22&&thematic.length?thematic:eligible;
   // At the high end, favor the strongest half of each tier; retain variety and legal copies.
   if(b.power>2){
    const ranked=candidates.filter(c=>deck.filter(id=>id===c.id).length<Math.min(3,limit(c.id))).sort((a,b)=>(b.atk+b.def)-(a.atk+a.def)||a.id.localeCompare(b.id));
    // Higher tower floors keep the same legal tiers but select stronger cards within them.
    const fraction=Math.max(.12,1-(b.power-2)*.28-(b.rankBias||0)*.32);
    const n=Math.max(1,Math.ceil(ranked.length*fraction));
    if(ranked.length)candidates=ranked.slice(0,n);
   }
   add(candidates,1,3);
  }
  const tc=pool.find(c=>c.id===mission.terrain&&c.effect==="terrain");
  if(tc)add([tc],1,1);
  const pactPool=pool.filter(c=>c.type==="pact");
  // Late tower decks prioritize useful, complementary Pacts, not illegal copies.
  const favoredPacts=pactPool.filter(c=>["K02","K06","K08","K09","K11","K17"].includes(c.id));
  const preferred=b.rankBias?Math.min(b.pacts,favoredPacts.length,Math.floor(b.rankBias*b.pacts)):0;
  if(preferred)add(favoredPacts,preferred,1);
  add(pactPool,b.pacts-preferred,1);
  const support=pool.filter(c=>["magic","trap"].includes(c.type));
  const strong=support.filter(c=>["destroy","wipe","trapDestroy","judgmentTrap","heal2"].includes(c.effect)||c.type==="trap"||(c.effect==="equip"&&(c.a||0)+(c.d||0)>1000));
  const dangerous=strong.filter(c=>["destroy","trapDestroy","judgmentTrap","wipe"].includes(c.effect));
  if(b.power>=2.6)add(dangerous,Math.min(50-deck.length,Math.floor((b.power-2.4)*3)),3);
  const gentle=support.filter(c=>["burn","equip","heal"].includes(c.effect)&&(c.a||0)+(c.d||0)<=1000);
  add(strong,Math.min(b.control,50-deck.length),3);
  add(gentle.length?gentle:support,50-deck.length,3);
  if(deck.length!==50||!validate(deck))throw Error("Deck d’épreuve invalide");
  return deck;
 }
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
 if(!enemy&&loan.pacts)add(pool.filter(c=>c.type==="pact"&&["K06","K08","K09","K11","K17"].includes(c.id)),5,1);
 else add(pool.filter(c=>c.type==="pact"),3,1);
 const supports=pool.filter(c=>["magic","trap"].includes(c.type));
 add(supports,50-deck.length);
 if(deck.length!==50||!validate(deck))throw Error("Deck d’épreuve invalide");
 return deck;
}
return Object.freeze({build});
});
