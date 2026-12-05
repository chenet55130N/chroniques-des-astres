/* V13.4. Pure recycling policy; input is the collection, all decks and public catalogue. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysRecycling=api;})(globalThis,function(){
"use strict";
const rates=Object.freeze({"Commune":1,"Peu commune":2,"Rare":4,"Épique":8,"Légendaire":15});
const nat=x=>Number.isSafeInteger(x)&&x>=0;
function inventory({owned,decks,catalog,locks=[]}){
 if(!owned||!Array.isArray(decks)||!Array.isArray(catalog)||!Array.isArray(locks))throw Error("Inventaire invalide");
 const reserved=new Map();
 for(const deck of decks){if(!Array.isArray(deck))throw Error("Deck invalide");const counts=new Map();for(const id of deck)counts.set(id,(counts.get(id)||0)+1);for(const [id,n] of counts)reserved.set(id,Math.max(n,reserved.get(id)||0));}
 const locked=new Set(locks);
 return catalog.filter(c=>nat(owned[c.id])&&owned[c.id]>0).map(c=>{
   const stock=owned[c.id],keep=Math.max(1,reserved.get(c.id)||0),rate=rates[c.rarity]||0;
   const reason=c.protected||!rate?"Carte protégée":locked.has(c.id)?"Verrouillée":stock<=keep?(keep>1?"Réservée aux decks":"Dernier exemplaire"):"";
   return Object.freeze({id:c.id,stock,keep,rate,available:reason?0:Math.max(0,stock-keep),reason});
 });
}
function quote(input,items){
 if(!Array.isArray(items)||!items.length)throw Error("Sélection vide");
 const rows=new Map(inventory(input).map(r=>[r.id,r])),seen=new Set();let stars=0,quantity=0;
 const selection=items.map(({id,qty})=>{
   const r=rows.get(id);
   if(seen.has(id)||!r||!nat(qty)||qty<1||qty>r.available)throw Error("Quantité non autorisée");
   seen.add(id);stars+=qty*r.rate;quantity+=qty;
   return {id,qty,rate:r.rate};
 });
 if(!nat(stars)||!nat(quantity))throw Error("Total hors limites");
 return {selection,stars,quantity};
}
function apply(input,items,balance){
 const receipt=quote(input,items);if(!nat(balance)||!nat(balance+receipt.stars))throw Error("Solde hors limites");
 const owned={...input.owned};
 for(const {id,qty} of receipt.selection)owned[id]-=qty;
 return {...receipt,owned,balance:balance+receipt.stars};
}
return Object.freeze({rates,inventory,quote,apply});
});
