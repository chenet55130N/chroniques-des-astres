/* V13.1: only public card fields and already-discovered recipes supplied by adapter. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysDeckAnalyzer=api;})(globalThis,function(){
 "use strict";
 const mean=xs=>xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):0;
 const choose=(n,k)=>{if(k<0||k>n)return 0;let x=1;for(let i=1;i<=k;i++)x=x*(n-i+1)/i;return x;};
 const pct=p=>Math.round(p*1000)/10;
 function opening(n,k){
   if(!n)return {draw:0,zero:0,one:0,twoPlus:0,atLeastOne:0};
   const draw=Math.min(5,n),den=choose(n,draw);
   const p0=choose(n-k,draw)/den,p1=k*choose(n-k,draw-1)/den;
   return {draw,zero:pct(p0),one:pct(p1),twoPlus:pct(Math.max(0,1-p0-p1)),atLeastOne:pct(1-p0)};
 }
 function terrainProfile(terrain,monsters){
   let positive=0,negative=0,neutral=0,atk=0,def=0;
   for(const c of monsters){
     if(terrain.good?.includes(c.familyId)){positive++;atk+=terrain.a||0;def+=terrain.d||0;}
     else if(terrain.bad?.includes(c.familyId)){negative++;atk-=terrain.pa||0;def-=terrain.pd||0;}
     else neutral++;
   }
   return {positive,negative,neutral,avgAtk:monsters.length?Math.round(atk/monsters.length):0,avgDef:monsters.length?Math.round(def/monsters.length):0};
 }
 // Advice is descriptive and scoped to the currently owned catalogue.
 // Do not call fusion engine, read unknown recipes, or simulate victory.
 function suggest(deck,catalog,owned,validate){
   const out=[],seen=new Set(),counts=new Map();
   for(const id of deck)counts.set(id,(counts.get(id)||0)+1);
   const available=Object.keys(owned).filter(id=>owned[id]>(counts.get(id)||0)&&catalog[id]);
   const options=[...new Set(deck)];
   const targets=[
     {label:"Attaque",score:c=>c?.type==="monster"&&Number.isFinite(c.atk)?c.atk:0},
     {label:"Défense",score:c=>c?.type==="monster"&&Number.isFinite(c.def)?c.def:0},
     {label:"Régularité du tirage",score:c=>c?.type==="monster"?1:0}
   ];
   for(const goal of targets){
     let best=null;
     for(const incoming of available){
       for(const outgoing of options){
         if(incoming===outgoing||seen.has(outgoing+"|"+incoming))continue;
         const a=catalog[incoming],b=catalog[outgoing];
         // Do not recommend removing support cards for raw power.
         if(goal.label!=="Régularité du tirage"&&(a.type!=="monster"||b?.type!=="monster"))continue;
         const delta=goal.score(a)-goal.score(b);
         if(delta<=0||best&&delta<=best.gain)continue;
         const next=deck.slice();next[next.indexOf(outgoing)]=incoming;
         if(!validate(next))continue;
         best={goal:goal.label,outgoing,incoming,remove:b?.name,add:a.name,gain:delta};
       }
     }
     if(best){seen.add(best.outgoing+"|"+best.incoming);out.push(best);}
   }
   return out;
 }
 function analyze(deck,catalog,knownRecipes,isLegal,options={}){
   const counts=new Map();
   for(const id of deck)counts.set(id,(counts.get(id)||0)+1);
   const selected=deck.map(id=>catalog[id]).filter(Boolean);
   const monsters=selected.filter(c=>c.type==="monster");
   const stats=key=>monsters.map(c=>c[key]).filter(Number.isFinite);
   const types={},families={},stars={};
   for(const c of selected){
     const t=c.type==="monster"?"Monstre":c.type==="pact"?"Pacte":c.type==="relic"?"Relique":c.type==="trap"?"Piège":c.effect==="equip"?"Équipement":c.effect==="terrain"?"Terrain":"Magie";
     types[t]=(types[t]||0)+1;
     if(c.type==="monster"){
       const f=String(c.family??"?");families[f]=(families[f]||0)+1;
       for(const a of c.stars||[])stars[a]=(stars[a]||0)+1;
     }
   }
   const recipes=[],seen=new Set();
   for(const [key,result] of knownRecipes){
     const pair=key.split("|");
     if(pair.length!==2||!catalog[result]||!pair.every(id=>catalog[id]&&counts.has(id)))continue;
     if(pair[0]===pair[1]&&counts.get(pair[0])<2)continue;
     const canonical=pair.slice().sort().join("|");
     if(seen.has(canonical))continue;seen.add(canonical);
     recipes.push({ingredients:pair.map(id=>catalog[id].name),result:catalog[result].name});
   }
   const draw=opening(deck.length,monsters.length),probability=draw.atLeastOne;
   const terrains=[...counts].filter(([id])=>catalog[id]?.effect==="terrain").map(([id,copies])=>({name:catalog[id].name,copies,...terrainProfile(catalog[id],monsters)}));
   const distinct=counts.size,diversity=Object.keys(families).length;
   const pactCount=selected.filter(c=>c.type==="pact").length;
   const equipment=selected.filter(c=>c.effect==="equip").length;
   const suggestions=typeof options.validate==="function"?suggest(deck,catalog,options.owned||{},options.validate):[];
   const sacrificeCosts=(options.rituals||[]).filter(r=>r.cost>0).map(r=>({name:r.label,cost:r.cost,minimumCards:monsters.length>=r.cost}));
   const advice=[];
   if(deck.length!==50)advice.push("Compléter le deck à 50 cartes avant de combattre.");
   if(!isLegal)advice.push("Vérifier la collection et les limites de composition.");
   if(deck.length&&monsters.length/deck.length<.4)advice.push("Peu de monstres : envisager davantage de cartes de combat.");
   if(!recipes.length)advice.push("Aucune recette connue réalisable avec ce deck.");
   if(monsters.length&&mean(stats("def"))<mean(stats("atk"))*.65)advice.push("Défense moyenne sensiblement inférieure à l’attaque : vérifier la protection.");
   return {count:deck.length,legal:!!isLegal&&deck.length===50,monsters:monsters.length,avgAtk:mean(stats("atk")),avgDef:mean(stats("def")),types,families,stars,openingMonsterProbability:probability,draw,terrains,distinct,diversity,pactCount,equipment,sacrificeCosts,suggestions,recipes,advice};
 }
 const profiles=Object.freeze({atk:"ATQ maximale",def:"DEF maximale",fusion:"Fusions maximales",balanced:"Équilibre ATQ / DEF",versatile:"Polyvalent",astral:"Astral",element:"Élémentaire",survival:"Survie",custom:"Personnalisé",terrain:"Optimisé pour un terrain"});
 function unlock(bosses,stats,completed,terrain){
   const pair=bosses.filter(b=>b.terrain===terrain);
   const wins=pair.reduce((n,b)=>n+Math.max(completed.includes(b.id)?1:0,Number(stats[b.id]?.wins)||0),0);
   const losses=pair.reduce((n,b)=>n+(Number(stats[b.id]?.losses)||0),0);
   return {wins,losses,unlocked:pair.length===2&&(wins>=1||losses>=10)};
 }
 const kind=c=>c.type==="monster"?"monster":c.type==="pact"?"pact":c.type==="relic"?"relic":c.type==="trap"?"trap":c.effect==="equip"?"equip":c.effect==="terrain"?"terrain":"magic";
 const presets=Object.freeze({balanced:[50,80,60,40],atk:[90,95,40,25],def:[10,95,40,65],fusion:[50,40,100,30],survival:[25,60,30,100],custom:[50,80,60,40],versatile:[50,70,65,75],astral:[55,75,70,45],element:[50,75,75,50],terrain:[50,80,60,40]});
 function generate({catalog,owned,limit,validate,recipes=[],profile="balanced",terrainId=null,minimum=null,family=null,required=[],excluded=[],attackWeight=.5,priorities=null,seed=[],variant=0}){
   const custom=Array.isArray(priorities)&&priorities.length===4&&priorities.every(x=>Number.isFinite(x)&&x>=0&&x<=100);
   const [orientation,power,fusion,support]=(custom?priorities:presets[profile]||presets.balanced).map(x=>x/100);
   if(!Object.hasOwn(profiles,profile))throw Error("Profil inconnu.");
   const terrain=catalog[terrainId],hasTerrain=profile==="terrain"||(custom&&!!terrainId);
   if(hasTerrain&&(!terrain||terrain.effect!=="terrain"))throw Error("Terrain invalide.");
   const pool=Object.keys(owned).filter(id=>catalog[id]&&owned[id]>0&&limit(id)>0&&!excluded.includes(kind(catalog[id]))).sort(),poolSet=new Set(pool);
   const cap=id=>Math.min(owned[id]||0,limit(id)||0),counts=new Map(),deck=[],preferred=new Set(seed),adj=new Map();
   for(const [key,result] of recipes){
     const pair=key.split("|");if(pair.length!==2||!catalog[result]||!pair.every(id=>poolSet.has(id)))continue;
     const [a,b]=pair;if(!adj.has(a))adj.set(a,new Set());adj.get(a).add(b);
     if(!adj.has(b))adj.set(b,new Set());adj.get(b).add(a);
   }
   const can=id=>poolSet.has(id)&&(counts.get(id)||0)<cap(id)&&deck.length<50&&validate([...deck,id]);
   const add=id=>{deck.push(id);counts.set(id,(counts.get(id)||0)+1);};
   for(const id of required){if(!can(id))throw Error("Carte imposée incompatible avec le stock ou les exclusions.");add(id);}
   const typeCount=t=>deck.filter(id=>kind(catalog[id])===t).length;
   const fit=(c,t)=>t?.good?.includes(c.familyId)?1:t?.bad?.includes(c.familyId)?-1:0;
   const noise=id=>{let n=variant*7919;for(const x of id)n=(Math.imul(n,31)+x.charCodeAt(0))|0;return ((n>>>0)%997)/997;};
   function score(id,m){
     const c=catalog[id],k=kind(c),a=c.atk||0,d=c.def||0;
     const links=[...(adj.get(id)||[])].filter(x=>x===id?(counts.get(x)||0)>=1:counts.has(x)).length;
     const newLinks=(counts.get(id)||0)===0?links:(counts.get(id)||0)===1&&adj.get(id)?.has(id)?1:0;
     const potential=adj.get(id)?.size||0;
     const familyCount=m.filter(x=>x.familyId===c.familyId).length;
     if(k==="monster"){
       let s=(a+d)/2-Math.abs(a-d)*.10;
       if(profile==="atk")s=a+d*.02;
       else if(profile==="def")s=d+a*.02;
       else if(profile==="fusion")s=600*newLinks+45*potential+(a+d)*.12-100*(counts.get(id)||0);
       else if(profile==="astral"){const distinct=new Set(m.flatMap(x=>x.stars||[]));s=(a+d)*.35+220*(c.stars||[]).filter(x=>!distinct.has(x)).length;}
       else if(profile==="element")s+=familyCount*45+newLinks*60;
       else if(profile==="survival")s=d*.75+a*.25;
       else if(profile==="custom")s=a*attackWeight+d*(1-attackWeight);
       if(custom){
         const raw=a*orientation+d*(1-orientation);
         s=raw*(.05+power*.95)+fusion*(newLinks*1300+potential*400-120*(counts.get(id)||0));
         if(profile==="astral"){const distinct=new Set(m.flatMap(x=>x.stars||[]));s+=180*(c.stars||[]).filter(x=>!distinct.has(x)).length;}
         if(profile==="element")s+=familyCount*45;
       }
       if(hasTerrain)s=custom?s+fit(c,terrain)*1700:(a+d)/2+fit(c,terrain)*1700+newLinks*50;
       if(family!==null&&String(c.familyId)===String(family))s+=600;
       return s+(preferred.has(id)?35:0)+noise(id)*(variant?120:0);
     }
     let s=200+noise(id)*(variant?100:0)+newLinks*(custom?fusion*1000:profile==="fusion"?600:20);
     if(k==="equip")s+=m.filter(x=>Array.isArray(c.f)&&c.f.includes(x.familyId)).length*35+(c.a||0)*.15+(c.d||0)*.15;
     if(k==="terrain")s+=hasTerrain?(id===terrainId?2500:-2500):m.reduce((v,x)=>v+fit(x,c)*35,0);
     if(k==="magic")s+=["heal","heal2","destroy","wipe"].includes(c.effect)?160:75;
     if(k==="trap")s+=110;if(k==="relic")s+=90;if(k==="pact")s+=50;
     if(profile==="survival"&&(k==="trap"||["heal","heal2"].includes(c.effect)))s+=300;
     if(custom)s+=support*(k==="trap"?350:k==="magic"?260:k==="equip"?180:80);
     return s-(counts.get(id)||0)*80+(preferred.has(id)?35:0);
   }
   function pick(predicate){
     const m=deck.map(id=>catalog[id]).filter(c=>c.type==="monster");
     const ranked=pool.filter(id=>predicate(catalog[id],id)&&(counts.get(id)||0)<cap(id)).map(id=>[id,score(id,m)]).sort((a,b)=>b[1]-a[1]);
     const best=ranked.find(([id])=>can(id));if(!best)return false;add(best[0]);return true;
   }
   const desired=custom?Math.max(24,Math.min(41,Math.round(34+4*(power-.5)+4*(fusion-.5)-15*(support-.4)))):({atk:36,def:34,fusion:40,balanced:32,versatile:28,astral:34,element:34,survival:32,custom:32,terrain:34}[profile]);
   const target=minimum===null?desired:Math.max(desired,Math.max(0,Math.min(50,Math.trunc(minimum))));
   while(deck.length<50&&typeCount("monster")<target&&pick(c=>kind(c)==="monster")){}
   if(minimum!==null&&typeCount("monster")<minimum)throw Error("Pas assez de monstres possédés pour ce minimum.");
   if(hasTerrain&&!excluded.includes("terrain"))while(deck.length<50&&(counts.get(terrainId)||0)<2&&pick((c,id)=>id===terrainId)){}
   const quotas=custom?{magic:Math.round(2+5*support),trap:Math.round(1+5*support),equip:Math.round(2+2*support),terrain:hasTerrain?2:1,pact:1,relic:1}:profile==="survival"?{magic:7,trap:6,equip:2,terrain:1,pact:1,relic:1}:{magic:4,trap:3,equip:3,terrain:2,pact:2,relic:1};
   for(const [t,n] of Object.entries(quotas))while(deck.length<50&&typeCount(t)<n&&pick(c=>kind(c)===t&&(!hasTerrain||t!=="terrain"||c===terrain))){}
   if(custom&&support>=.5)while(deck.length<50&&pick(c=>kind(c)!=="monster"&&(!hasTerrain||kind(c)!=="terrain"||c===terrain))){}
   while(deck.length<50&&pick(c=>!hasTerrain||kind(c)!=="terrain"||c===terrain)){}
   while(deck.length<50&&pick(()=>true)){}
   if(deck.length!==50||!validate(deck))throw Error("Impossible de composer 50 cartes valides avec ces critères et ta collection.");
   return deck;
 }
 // V4: quotas are actual slots, not relative weights. No silent substitution.
 const quotaPresets=Object.freeze({atk:[50,0,0,"none"],def:[0,50,0,"none"],offensive:[40,0,10,"none"],defensive:[0,40,10,"none"],balanced:[20,20,10,"none"],versatile:[15,15,20,"none"],fusion:[20,20,10,"max"],survival:[5,25,20,"balanced"],terrain:[20,20,10,"none"],custom:[20,20,10,"none"]});
 function generateQuota({catalog,owned,limit,validate,recipes=[],quotas=[20,20,10],fusionMode="none",terrainId=null,minimum=null,family=null,required=[],excluded=[],variant=0}){
   if(!Array.isArray(quotas)||quotas.length!==3||quotas.some(n=>!Number.isInteger(n)||n<0)||quotas.reduce((a,b)=>a+b,0)!==50)throw Error("La composition doit totaliser exactement 50 cartes.");
   if(!["none","balanced","max"].includes(fusionMode))throw Error("Mode de fusion invalide.");
   const [A,D,S]=quotas,M=A+D,terrain=terrainId?catalog[terrainId]:null;
   if(terrainId&&(!terrain||terrain.effect!=="terrain"))throw Error("Terrain invalide.");
   if(minimum!==null&&minimum>M)throw Error("Le minimum de monstres dépasse les "+M+" places demandées.");
   const pool=Object.keys(owned).filter(id=>catalog[id]&&owned[id]>0&&limit(id)>0&&!excluded.includes(kind(catalog[id]))).sort();
   const cap=id=>Math.max(0,Math.floor(Math.min(owned[id]||0,limit(id)||0)));
   const must=new Map();for(const id of required)must.set(id,(must.get(id)||0)+1);
   if([...must].some(([id,n])=>!pool.includes(id)||n>cap(id))||!validate(required))throw Error("Cartes imposées incompatibles avec la collection ou les exclusions.");
   const monsters=pool.filter(id=>kind(catalog[id])==="monster"),supports=pool.filter(id=>kind(catalog[id])!=="monster");
   const available=monsters.reduce((n,id)=>n+cap(id),0);
   if(available<M)throw Error("Composition impossible : "+M+" monstres demandés, "+available+" exemplaires admissibles disponibles. Réduis le quota ATQ/DEF.");
   const forcedM=required.filter(id=>kind(catalog[id])==="monster").length,forcedS=required.length-forcedM;
   if(forcedM>M||forcedS>S)throw Error("Les cartes imposées dépassent le quota de leur catégorie.");
   const adj=new Map();for(const [key,result] of recipes){const p=key.split("|");if(p.length!==2||!catalog[result]||!p.every(id=>pool.includes(id)))continue;for(const [x,y] of [p,[p[1],p[0]]]){if(!adj.has(x))adj.set(x,new Set());adj.get(x).add(y);}}
   const fit=c=>terrain?.good?.includes(c.familyId)?[terrain.a||0,terrain.d||0]:terrain?.bad?.includes(c.familyId)?[-(terrain.pa||0),-(terrain.pd||0)]:[0,0];
   const raw=(id,slot)=>{const c=catalog[id],bonus=fit(c);return (slot===0?(c.atk||0):(c.def||0))+bonus[slot]+(family!==null&&String(c.familyId)===String(family)?600:0);};
   const noise=id=>{let n=variant*7919;for(const ch of id)n=(Math.imul(n,31)+ch.charCodeAt(0))|0;return ((n>>>0)%997)/997;};
   // Exact joint assignment for raw power: each legal copy can occupy ATQ or DEF once.
   // Dynamic programming also gives an exact maximum for pure ATQ/DEF.
   const copies=monsters.flatMap(id=>Array.from({length:cap(id)},(_,i)=>({id,forced:i<(must.get(id)||0)})));
   if(variant)copies.sort((a,b)=>noise(a.id)-noise(b.id));
   const width=D+1,size=(A+1)*width;
   let scores=new Float64Array(size);scores.fill(-Infinity);scores[0]=0;
   const trace=[];
   for(const {id,forced} of copies){
     const next=forced?new Float64Array(size).fill(-Infinity):scores.slice(),choice=new Uint8Array(size);
     const potential=adj.get(id)?.size||0,extra=fusionMode==="max"?potential*250:fusionMode==="balanced"?potential*35:0;
     for(let x=0;x<=A;x++)for(let y=0;y<=D;y++){
       const k=x*width+y,v=scores[k];if(v===-Infinity)continue;
       if(x<A){const t=k+width,z=v+raw(id,0)+extra;if(z>next[t]){next[t]=z;choice[t]=1;}}
       if(y<D){const t=k+1,z=v+raw(id,1)+extra;if(z>next[t]){next[t]=z;choice[t]=2;}}
     }
     trace.push(choice);scores=next;
   }
   let x=A,y=D;const selected=[];
   if(scores[x*width+y]===-Infinity)throw Error("Impossible de respecter les quotas et les cartes imposées.");
   for(let i=copies.length-1;i>=0;i--){const choice=trace[i][x*width+y];if(choice){selected.push({id:copies[i].id,slot:choice-1});if(choice===1)x--;else y--;}}
   // Improve actual distinct known recipes by quota-preserving substitutions.
   const tally=()=>{const m=new Map();for(const e of selected)m.set(e.id,(m.get(e.id)||0)+1);return m;};
   const recipeCount=counts=>{let n=0;for(const [a,bs] of adj)if(counts.has(a))for(const b of bs)if(a<=b&&counts.has(b)&&(a!==b||counts.get(a)>1))n++;return n;};
   if(fusionMode!=="none"){
     for(let round=0;round<12;round++){
       const counts=tally(),before=recipeCount(counts);let best=null;
       for(let i=0;i<selected.length;i++){
         const {id:out,slot}=selected[i];if(counts.get(out)<=(must.get(out)||0))continue;
         for(const id of monsters){if(id===out||(counts.get(id)||0)>=cap(id))continue;
           const tmp=new Map(counts);if(tmp.get(out)===1)tmp.delete(out);else tmp.set(out,tmp.get(out)-1);tmp.set(id,(tmp.get(id)||0)+1);
           const delta=recipeCount(tmp)-before,power=raw(id,slot)-raw(out,slot),gain=power+delta*(fusionMode==="max"?3000:350);
           if(delta>0&&gain>0&&(!best||gain>best.gain))best={i,id,gain};
         }
       }
       if(!best)break;selected[best.i].id=best.id;
     }
   }
   const deck=selected.map(e=>e.id),slots=selected.map(e=>e.slot===0?"atk":"def");
   const addSupport=id=>{deck.push(id);slots.push("support");};
   for(const id of required)if(kind(catalog[id])!=="monster")addSupport(id);
   const count=id=>deck.filter(x=>x===id).length;
   const can=id=>deck.length<50&&count(id)<cap(id)&&validate([...deck,id]);
   if(terrainId&&S>0&&supports.includes(terrainId)&&!count(terrainId)&&can(terrainId))addSupport(terrainId);
   const m=selected.map(e=>catalog[e.id]);
   function supportScore(id){
     const c=catalog[id],k=kind(c),n=count(id);let score=100-n*120;
     if(k==="equip")score+=m.filter(x=>Array.isArray(c.f)&&c.f.includes(x.familyId)).length*35+(c.a||0)*.15+(c.d||0)*.15;
     if(k==="terrain")score+=terrainId?(id===terrainId?1200:-1500):m.reduce((v,x)=>v+(c.good?.includes(x.familyId)?30:c.bad?.includes(x.familyId)?-30:0),0);
     if(k==="magic")score+=["heal","heal2","destroy","wipe"].includes(c.effect)?160:75;
     if(k==="trap")score+=110;if(k==="relic")score+=90;if(k==="pact")score+=50;
     score+=([...adj.get(id)||[]].filter(x=>count(x)>0).length)*(fusionMode==="max"?300:fusionMode==="balanced"?50:0);
     return score+(variant?noise(id)*30:0);
   }
   while(deck.length<50){
     const best=supports.filter(can).sort((a,b)=>supportScore(b)-supportScore(a)||a.localeCompare(b))[0];
     if(!best)throw Error("Composition impossible : "+S+" soutiens demandés, seulement "+(deck.length-M)+" admissibles. Réduis le quota soutien.");
     addSupport(best);
   }
   if(!validate(deck))throw Error("Composition incompatible avec les règles du jeu.");
   return {cards:deck,slots};
 }
 return Object.freeze({analyze,opening,terrainProfile,suggest,generate,generateQuota,quotaPresets,unlock,profiles,kind,presets});
});
