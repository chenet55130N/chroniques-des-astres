/* V13.2: campaign-only enemy composition; no catalogue mutation. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysEnemyBalance=api;})(globalThis,function(){
 "use strict";
 // Calibrated against the reward-aware policy; preserve all boss powers.
 const settings=Object.freeze({21:6,25:3,26:-4,28:20,30:20,32:20,34:20});
 const masterIds=new Set([28,30,32,34]);
 function adjust(id,deck,catalog,lookup,protectedIds,limit,validate,options={}){
   const signedCount=options.count??settings[id]??0, strengthen=signedCount<0;
   const count=Math.abs(signedCount),tier=options.tier??(strengthen?4:masterIds.has(id)?2:3);
   const next=deck.slice();
   if(!count)return next;
   const protectedSet=new Set(protectedIds);
   const candidates=next.map((id,i)=>({id,i,c:lookup(id)}))
     .filter(x=>x.c?.type==="monster"&&!protectedSet.has(x.id)&&(strengthen?x.c.tier<4:x.c.tier>=4))
     .sort((a,b)=>(strengthen?1:-1)*((a.c.atk+a.c.def)-(b.c.atk+b.c.def))||a.i-b.i);
   let changed=0;
   for(const x of candidates){
     if(changed>=count)break;
     const pool=catalog.filter(c=>c.type==="monster"&&!protectedSet.has(c.id)&&c.f===x.c.f&&c.tier===tier&&
       next.filter(id=>id===c.id).length<limit(c.id)&&(strengthen?c.atk+c.def>x.c.atk+x.c.def:c.atk+c.def<x.c.atk+x.c.def))
       .sort((a,b)=>(b.atk+b.def)-(a.atk+a.def)||a.id.localeCompare(b.id));
     if(pool.length){next[x.i]=pool[0].id;changed++;}
   }
   if(next.length!==50||!validate(next)||!next.every(id=>lookup(id)&&next.filter(x=>x===id).length<=limit(id)))throw Error("Invalid enemy balance");
   if(deck.filter(id=>lookup(id).type!=="monster").join("|")!==next.filter(id=>lookup(id).type!=="monster").join("|"))throw Error("Support deck altered");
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
