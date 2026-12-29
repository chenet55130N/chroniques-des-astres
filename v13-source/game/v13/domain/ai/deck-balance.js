/* V13.2: campaign-only enemy composition; no catalogue mutation. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysEnemyBalance=api;})(globalThis,function(){
 "use strict";
 const settings=Object.freeze({21:6,22:18,24:-1,25:2,26:-3,28:20,30:32,32:20,34:27});
 const tierTwoRelief=new Set([22,28,30,32,34]);
 const controlCards=new Map([[24,["P2","X0"]],[25,["P2","X0"]]]);
 const reliefCards=new Map([[22,1],[30,2],[34,1]]);
 const exchangeOrder=["burn","burn2","trapBurn","heal","heal2","equip"];
 const controlPower={judgmentTrap:4000,trapDestroy:3200,destroy:3000,wipe:2800};
 // Shift the average base ATK/DEF of eligible monsters within their family.
 const powerOffsets=Object.freeze({
   // Les Hérétiques de la Couronne
   // Lior keeps the tier-0 monsters drawn by his original beginner deck.
   1:1405,2:1025,3:1140,4:1500,5:690,
   6:635,7:680,8:975,9:388,10:143,11:275,
   12:177,13:224,14:470,15:-125,16:-72,17:-163,
   18:75,19:55,20:164,21:-322,22:60,23:-260,
   // Les Souverains célestes
   27:74,28:-120,29:-80,30:-30,31:287,32:78,33:215,34:380,
   // Le Règne du Néant
   24:485,25:280,26:270,
 });
 const monstersByCatalog=new WeakMap();
 const power=c=>(c.atk+c.def)/2;

 function monsterFamilies(catalog){
   if(monstersByCatalog.has(catalog))return monstersByCatalog.get(catalog);
   const families=new Map();
   for(const c of catalog){
     if(c.type!=="monster"||c.exclusive)continue;
     if(!families.has(c.f))families.set(c.f,[]);
     families.get(c.f).push(c);
   }
   monstersByCatalog.set(catalog,families);
   return families;
 }

 function adjustPower(id,deck,catalog,lookup,protectedSet,limit,offset){
   if(!offset)return;
   const families=monsterFamilies(catalog),counts=new Map();
   const slots=[];
   for(const [i,key] of deck.entries()){
     counts.set(key,(counts.get(key)||0)+1);
     const c=lookup(key);
     if(c.type==="monster"&&!protectedSet.has(key))slots.push({i,c});
   }
   const direction=Math.sign(offset),maxTier=id<9?3:4;
   slots.sort((a,b)=>direction*(power(b.c)-power(a.c))||a.i-b.i);
   for(const {i,c} of slots){
     const before=power(c),desired=before+offset;
     const posture=c.atk-c.def;
     let best=c,distance=Math.abs(offset);
     for(const candidate of families.get(c.f)||[]){
       const value=power(candidate);
       if(candidate.tier>maxTier||protectedSet.has(candidate.id)||(value-before)*direction<=0
         ||(counts.get(candidate.id)||0)>=limit(candidate.id))continue;
       const nextDistance=Math.abs(value-desired)+Math.abs(candidate.atk-candidate.def-posture)*.12;
       if(nextDistance<distance){best=candidate;distance=nextDistance;}
     }
     if(best===c)continue;
     deck[i]=best.id;
     counts.set(c.id,counts.get(c.id)-1);
     counts.set(best.id,(counts.get(best.id)||0)+1);
   }
 }

 function adjustSupport(id,deck,lookup,protectedSet,limit){
   const incoming=controlCards.get(id);
   if(incoming){
     for(const card of incoming){
       if(deck.includes(card))continue;
       const slots=exchangeOrder.map(effect=>deck.findIndex(key=>!protectedSet.has(key)&&lookup(key).effect===effect));
       const slot=slots.find(i=>i>=0);
       if(slot!==undefined)deck[slot]=card;
     }
   }
   const relief=reliefCards.get(id);
   if(!relief)return;

   const score=c=>controlPower[c.effect]??(c.effect==="equip"?2*c.a+c.d:0);
   const strongest=deck.map((key,i)=>({key,i,score:score(lookup(key))}))
     .filter(x=>x.score>0&&!protectedSet.has(x.key))
     .sort((a,b)=>b.score-a.score||a.i-b.i)
     .slice(0,relief);
   for(const {i} of strongest){
     const replacement=["X1","NH2","X2"].find(key=>deck.filter(x=>x===key).length<limit(key));
     if(replacement)deck[i]=replacement;
   }
 }

 function adjust(id,deck,catalog,lookup,protectedIds,limit,validate,options={}){
   const signedCount=options.count??settings[id]??0, strengthen=signedCount<0;
   const count=Math.abs(signedCount),tier=options.tier??(strengthen?4:tierTwoRelief.has(id)?2:3);
   const offset=options.power??powerOffsets[id]??0;
   const next=deck.slice();
   if(!count&&!offset&&!controlCards.has(id)&&!reliefCards.has(id))return next;
   const protectedSet=new Set(protectedIds);
   const candidates=next.map((id,i)=>({id,i,c:lookup(id)}))
     .filter(x=>x.c?.type==="monster"&&!protectedSet.has(x.id)&&(strengthen?x.c.tier<4:x.c.tier>=4))
     .sort((a,b)=>(strengthen?1:-1)*((a.c.atk+a.c.def)-(b.c.atk+b.c.def))||a.i-b.i);
   let changed=0;
   for(const x of candidates){
     if(changed>=count)break;
     const pool=catalog.filter(c=>c.type==="monster"&&!c.eventCard&&!protectedSet.has(c.id)&&c.f===x.c.f&&c.tier===tier&&
       next.filter(id=>id===c.id).length<limit(c.id)&&(strengthen?c.atk+c.def>x.c.atk+x.c.def:c.atk+c.def<x.c.atk+x.c.def))
       .sort((a,b)=>(b.atk+b.def)-(a.atk+a.def)||a.id.localeCompare(b.id));
     if(pool.length){next[x.i]=pool[0].id;changed++;}
   }
   adjustPower(id,next,catalog,lookup,protectedSet,limit,offset);
   adjustSupport(id,next,lookup,protectedSet,limit);
   if(next.length!==50||!validate(next)||!next.every(id=>lookup(id)&&next.filter(x=>x===id).length<=limit(id)))throw Error("Invalid enemy balance");
   if(deck.filter(id=>lookup(id).type!=="monster").length!==next.filter(id=>lookup(id).type!=="monster").length)throw Error("Support count changed");
   for(const id of protectedSet)if(deck.filter(x=>x===id).length!==next.filter(x=>x===id).length)throw Error("Protected card altered");
   return next;
 }
 return Object.freeze({settings,adjust});
});

/* Shared starter generator: solo and online loan decks. Preserve starter tier/role quotas and compare total base ATK/DEF. */
const AstralysStarterDeck=(function starterFactory(){
 const stats=id=>{const [f,j]=id.slice(1).split("_").map(Number);if(id[0]==="M")return [[650,1100][j]+((f*73+j*41)%5-2)*50,Math.max(300,[700,1050][j]+((f*31+j*67)%7-3)*100)];const t=Math.floor(j/4);return [[550,1000][t]+((f*11+j*7)%7)*50+(j%4===0?-150:j%4===3?150:0),[650,1050][t]+((f*7+j*11)%9)*50+(j%4===0?250:j%4===3?-200:0)];};
 const baseline=[];for(let f=0;f<12;f++){baseline.push("M"+f+"_0","M"+f+"_1");if(f<8)baseline.push("M"+f+"_0");}baseline.push("N0_0","N1_1","N2_2","N3_3","N4_4","N5_0","N6_1","N7_2");
 const total=ids=>ids.reduce((sum,id)=>{const [a,d]=stats(id);return [sum[0]+a,sum[1]+d];},[0,0]);const target=total(baseline),families=Array.from({length:12},(_,i)=>i);
 const mix=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};const pick=(a,r)=>a[Math.floor(r()*a.length)];
 function generate(random=Math.random){
   let best=null,score=Infinity;
   for(let i=0;i<96;i++){
     const extra=mix(families,random).slice(0,8),newLow=mix(families,random).slice(0,7),high=pick(families,random),monsters=[];
     for(const f of families){monsters.push("M"+f+"_0","M"+f+"_1");if(extra.includes(f))monsters.push("M"+f+"_0");if(newLow.includes(f))monsters.push("N"+f+"_"+pick([0,1,2,3],random));if(f===high)monsters.push("N"+f+"_"+pick([4,5,6,7],random));}
     const [a,d]=total(monsters),distance=Math.max(Math.abs(a/target[0]-1),Math.abs(d/target[1]-1));
     if(distance<score){best=monsters;score=distance;}if(distance<=.025)break;
   }
   const heal=pick([["P0","NH1"],["NH0","NH2"]],random),burn=pick(["P1","NB1","NB2"],random),equipments=mix(["E0","E1","E2","E3","E4"],random).slice(0,3),specific=pick(families,random);
   return mix([...best,...heal,burn,...equipments,"NE"+specific,"T"+pick([0,1,2,3,4],random),"X0","X1"],random);
 }
 return Object.freeze({generate,target:Object.freeze(target.slice()),stats});
})();
