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
 return Object.freeze({analyze,opening,terrainProfile,suggest});
});
