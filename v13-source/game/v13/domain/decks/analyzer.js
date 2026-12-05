/* V13.1: only public card fields and already-discovered recipes supplied by adapter. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysDeckAnalyzer=api;})(globalThis,function(){
 "use strict";
 const mean=xs=>xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):0;
 const chooseRatio=(n,k,draw)=>{let p=1;for(let i=0;i<draw;i++){if(n-i<=0)return 0;p*=Math.max(0,n-k-i)/(n-i);}return p;};
 function analyze(deck,catalog,knownRecipes,isLegal){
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
   const probability=deck.length?Math.round((1-chooseRatio(deck.length,monsters.length,Math.min(5,deck.length)))*1000)/10:0;
   const advice=[];
   if(deck.length!==50)advice.push("Compléter le deck à 50 cartes avant de combattre.");
   if(!isLegal)advice.push("Vérifier la collection et les limites de composition.");
   if(deck.length&&monsters.length/deck.length<.4)advice.push("Peu de monstres : envisager davantage de cartes de combat.");
   if(!recipes.length)advice.push("Aucune recette connue réalisable avec ce deck.");
   if(monsters.length&&mean(stats("def"))<mean(stats("atk"))*.65)advice.push("Défense moyenne sensiblement inférieure à l’attaque : vérifier la protection.");
   return {count:deck.length,legal:!!isLegal&&deck.length===50,monsters:monsters.length,avgAtk:mean(stats("atk")),avgDef:mean(stats("def")),types,families,stars,openingMonsterProbability:probability,recipes,advice};
 }
 return Object.freeze({analyze});
});
