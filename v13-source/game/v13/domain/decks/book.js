/* V13.1: deck book domain, independent of DOM, persistence and combat. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysDeckBook=api;})(globalThis,function(){
 "use strict";
 const MAX=5,SIZE=50,NAME=40;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
 const title=x=>typeof x==="string"?x.trim().slice(0,NAME):"";
 function create(rules){
  const validCards=(deck,owned)=>{
   if(!owned||typeof owned!=="object"||Array.isArray(owned)||!Array.isArray(deck)||deck.length>SIZE||!Array.from(deck).every(id=>typeof id==="string"&&rules.exists(id))||!rules.combination(deck))return false;
   const counts=new Map();
   for(const id of deck){const n=(counts.get(id)||0)+1;counts.set(id,n);if(n>Math.min(rules.limit(id),owned[id]||0))return false;}
   return true;
  };
  function valid(book,owned,activeDeck){
   return !!book&&book.version===1&&Number.isInteger(book.active)&&Array.isArray(book.slots)&&book.slots.length===MAX&&
     book.active>=0&&book.active<MAX&&!!book.slots[book.active]&&
     Array.from(book.slots).every(s=>s===null||!!s&&typeof s==="object"&&typeof s.name==="string"&&s.name===title(s.name)&&!!s.name&&validCards(s.cards,owned))&&
     equal(book.slots[book.active].cards,activeDeck);
  }
  function initial(deck){return {version:1,active:0,slots:[{name:"Deck principal",cards:deck.slice()},null,null,null,null]};}
  function sync(book,deck,owned){
   if(book===undefined){if(!validCards(deck,owned))throw Error("Deck initial invalide");return initial(deck);}
   if(!book||typeof book!=="object")throw Error("Registre invalide");
   const next=clone(book);
   if(!Array.isArray(next.slots)||!next.slots[next.active])throw Error("Registre invalide");
   next.slots[next.active].cards=deck.slice();
   if(!valid(next,owned,deck))throw Error("Deck ou registre invalide");
   return next;
  }
  function apply(book,deck,owned,action){
   const b=sync(book,deck,owned),slot=action.slot;
   const index=Number.isInteger(slot)&&slot>=0&&slot<MAX;
   const need=()=>{if(!index||!b.slots[slot])throw Error("Emplacement inexistant");};
   const free=()=>{const i=b.slots.indexOf(null);if(i<0)throw Error("Les cinq emplacements sont occupés");return i;};
   switch(action.type){
    case "create":{const i=free(),name=title(action.name)||"Deck "+(i+1);b.slots[i]={name,cards:[]};break;}
    case "duplicate":{need();const i=free();b.slots[i]={name:title(action.name)||title(b.slots[slot].name+" (copie)"),cards:b.slots[slot].cards.slice()};break;}
    case "rename":need();if(!title(action.name))throw Error("Nom obligatoire");b.slots[slot].name=title(action.name);break;
    case "activate":need();b.active=slot;break;
    case "edit":{if(!validCards(action.cards,owned))throw Error("Composition invalide");b.slots[b.active].cards=action.cards.slice();break;}
    case "delete":need();if(slot===b.active)throw Error("Active un autre deck avant de supprimer celui-ci");b.slots[slot]=null;break;
    case "import":{const i=free(),data=action.data;if(!data||data.format!=="astralys-deck-v1"||!title(data.name)||!validCards(data.cards,owned))throw Error("Deck importé incompatible avec ta collection ou les règles");b.slots[i]={name:title(data.name),cards:data.cards.slice()};break;}
    default:throw Error("Action inconnue");
   }
   const nextDeck=b.slots[b.active].cards.slice();
   if(!valid(b,owned,nextDeck))throw Error("Registre invalide");
   return {book:b,deck:nextDeck};
  }
  function exportDeck(book,slot){const s=book.slots[slot];if(!s)throw Error("Emplacement inexistant");return {format:"astralys-deck-v1",name:s.name,cards:s.cards.slice()};}
  return Object.freeze({initial,sync,valid,validCards,apply,exportDeck,MAX,SIZE});
 }
 return Object.freeze({create,MAX,SIZE});
});
