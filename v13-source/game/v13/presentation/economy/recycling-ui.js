/* V13.4: transactional market recycling, using the active save and all five decks. */
(function(){
"use strict";
const api=AstralysRecycling,key="v13phase1_astralys_alpha5_v1",lockField="recyclingLocksV134";
let pending=null,working=false,selection=Object.create(null),page=0,search="";
const guarded=()=>pendingMigrationB1||!!(game&&!game.over);
const ordinary=new Set(C11.cards.map(c=>c.id));
const protectedId=id=>cards[id]?.eventCard||!ordinary.has(id)||limitRC2(id)<=1||cards[id]?.type==="relic"||relicIds11.includes(id)||crownIds7.includes(id)||celestialIds.has(id)||id===PR12_ID;
const oldValid=validSaveB1;
validSaveB1=function(s){try{return oldValid(s)&&(s[lockField]===undefined||Array.isArray(s[lockField])&&new Set(s[lockField]).size===s[lockField].length&&s[lockField].every(id=>ordinary.has(id)&&s.owned[id]>0&&!protectedId(id)));}catch(_){return false;}};
function input(){
 const b=v131DeckManager.sync(save.decksV13,save.deck,save.owned);
 return {owned:save.owned,decks:[...b.slots.filter(Boolean).map(s=>s.cards),...(save.tournamentV1?.active?.status==="running"?[save.tournamentV1.active.deck]:[])],catalog:Object.entries(save.owned).filter(([id,n])=>n>0&&cards[id]).map(([id])=>({id,rarity:cards[id].rarity,protected:protectedId(id)})),locks:save[lockField]||[]};
}
function write(next){
 if(guarded()||!validSaveB1(next))throw Error("Transaction non autorisée");
 const old=save;
 save=next;
 try{
   persist();
   const raw=localStorage.getItem(key);
   if(raw!==JSON.stringify(save)||!validSaveB1(JSON.parse(raw||"null")))throw Error("Écriture non confirmée");
 }catch(e){save=old;throw Error("Enregistrement impossible. Aucune carte recyclée.");}
}
function tabs(){return '<div class="pack124tabs"><button onclick="openMarket11()">Achat individuel</button><button onclick="openPacks124()">Pochettes mystères</button><button class="primary" onclick="openV134Recycling()">Recyclage</button></div>';}
const oldTabs=pack124Tabs;
pack124Tabs=function(active){return oldTabs(active).replace('</div>','<button onclick="openV134Recycling()">Recyclage</button></div>');};
function items(){return Object.entries(selection).filter(([,qty])=>qty>0).map(([id,qty])=>({id,qty}));}
function open(message=""){
 pending=null;
 if(guarded()){showModal('<h2>Recyclage indisponible</h2><p>Termine le duel ou la migration avant de recycler.</p><button onclick="closeModal()">Fermer</button>');return false;}
 try{
 const data=input(),rows=api.inventory(data);
 const map=new Map(rows.map(r=>[r.id,r]));
 for(const id of Object.keys(selection)){const max=map.get(id)?.available||0;selection[id]=Math.min(max,selection[id]);if(!selection[id])delete selection[id];}
 const visible=rows.filter(r=>r.stock>1&&cards[r.id].name.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))).sort((a,b)=>Number(b.available>0)-Number(a.available>0)||cards[a.id].name.localeCompare(cards[b.id].name,"fr"));
 const pages=Math.max(1,Math.ceil(visible.length/20));page=Math.max(0,Math.min(page,pages-1));
 const selected=items(),receipt=selected.length?api.quote(data,selected):{quantity:0,stars:0};
 const html=visible.slice(page*20,page*20+20).map(r=>'<article class="v134-recycle-row">'+cardHTML(cards[r.id])+'<div><strong>'+esc(cards[r.id].name)+'</strong><small>Possédées : '+r.stock+' · À conserver : '+r.keep+'</small><small>'+r.available+' recyclable(s) · '+r.rate+' étoile(s) par carte</small>'+
 (r.reason?'<small>'+esc(r.reason)+'</small>':'')+(!protectedId(r.id)?'<button onclick="v134RecycleLock(\''+esc(r.id)+'\')">'+(data.locks.includes(r.id)?"Déverrouiller":"Verrouiller")+'</button>':'')+
 '<label>Quantité <input aria-label="Quantité '+esc(cards[r.id].name)+'" type="number" min="0" max="'+r.available+'" value="'+(selection[r.id]||0)+'" '+(!r.available?'disabled':'')+' onchange="v134RecycleQty(\''+esc(r.id)+'\',this.value)"></label></div></article>').join("");
 showModal('<section class="v134-recycle"><h2>Recyclage des doublons</h2>'+tabs()+'<p>Solde : <strong>'+save.stars+' étoiles</strong></p><p>Les cartes uniques, le dernier exemplaire et les exemplaires requis par tes decks et ton tournoi en cours sont protégés.</p>'+
 (message?'<p role="status">'+esc(message)+'</p>':'')+'<input aria-label="Rechercher un doublon" placeholder="Rechercher une carte" value="'+esc(search)+'" onchange="v134RecycleSearch(this.value)">'+
 '<div class="choices"><button onclick="v134RecycleAll()">Sélectionner tous les doublons recyclables</button><button onclick="v134RecycleClear()">Tout désélectionner</button></div>'+
 '<div class="v134-recycle-list">'+(html||'<p>Aucun doublon correspondant.</p>')+'</div><div class="choices"><button '+(page===0?'disabled':'')+' onclick="v134RecyclePage(-1)">Précédent</button><small>'+ (page+1)+' / '+pages+'</small><button '+(page+1>=pages?'disabled':'')+' onclick="v134RecyclePage(1)">Suivant</button></div>'+
 '<div class="v134-recycle-total"><strong>'+receipt.quantity+' carte(s) · +'+receipt.stars+' étoiles</strong><button class="primary" '+(!receipt.quantity?'disabled':'')+' onclick="v134RecycleReview()">Vérifier et recycler</button></div><button onclick="closeModal()">Fermer</button></section>');
 return true;
 }catch(e){showModal('<h2>Recyclage indisponible</h2><p>'+esc(e.message)+'</p><button onclick="closeModal()">Fermer</button>');return false;}
}
function qty(id,n){if(guarded())return false;const r=api.inventory(input()).find(r=>r.id===id);n=Number(n);if(!r||!Number.isSafeInteger(n)||n<0||n>r.available)return open("Quantité non autorisée.");if(n)selection[id]=n;else delete selection[id];return open();}
function all(){if(guarded())return false;selection=Object.create(null);for(const r of api.inventory(input()))if(r.available)selection[r.id]=r.available;return open();}
function clear(){selection=Object.create(null);return open();}
function lock(id){
 if(guarded()||protectedId(id)||!save.owned[id])return false;
 try{const next=JSON.parse(JSON.stringify(save)),set=new Set(next[lockField]||[]);if(set.has(id))set.delete(id);else set.add(id);next[lockField]=[...set];write(next);return open();}catch(e){return open(e.message);}
}
function review(){
 if(guarded()||working)return false;
 try{const receipt=api.quote(input(),items());pending={receipt,snapshot:JSON.stringify(save)};
 showModal('<h2>Confirmer le recyclage</h2><p>'+receipt.quantity+' carte(s) seront retirées définitivement de la collection en échange de <strong>'+receipt.stars+' étoiles</strong>.</p><div class="v134-recycle-list">'+receipt.selection.map(r=>'<p>'+esc(cards[r.id].name)+' × '+r.qty+' · +'+r.qty*r.rate+' étoiles</p>').join("")+'</div><div class="choices"><button onclick="openV134Recycling()">Annuler</button><button class="danger" onclick="v134RecycleConfirm()">Confirmer le recyclage</button></div>');return true;
 }catch(e){return open(e.message);}
}
function confirm(){
 if(guarded()||working||!pending||!modalOpen)return false;
 const p=pending;pending=null;working=true;
 try{
 if(JSON.stringify(save)!==p.snapshot)throw Error("La collection a changé. Vérifie la sélection.");
 const result=api.apply(input(),p.receipt.selection,save.stars),next=JSON.parse(JSON.stringify(save));
 next.owned=result.owned;next.stars=result.balance;next.c11.stars=result.balance;
 for(const {id,qty} of result.selection){if((next.c11.economy.owned[id]||0)!==save.owned[id])throw Error("Inventaire incohérent");next.c11.economy.owned[id]-=qty;}
 E11.sync(next.c11,C11);
 write(next);selection=Object.create(null);render();open(result.quantity+" carte(s) recyclée(s) · +"+result.stars+" étoiles");return true;
 }catch(e){open(e.message);return false;}finally{working=false;}
}
const oldClose=closeModal;closeModal=function(...args){pending=null;return oldClose.apply(this,args);};
const oldShow=showModal;showModal=function(...args){pending=null;return oldShow.apply(this,args);};
// showModal invalidates old confirmations, so issue token after rendering.
const reviewBase=review;
function reviewSafe(){const before=JSON.stringify(save),ok=reviewBase();if(ok){try{pending={receipt:api.quote(input(),items()),snapshot:before};}catch(_){pending=null;return false;}}return ok;}
Object.assign(globalThis,{openV134Recycling:open,v134RecycleQty:qty,v134RecycleAll:all,v134RecycleClear:clear,v134RecycleLock:lock,v134RecycleReview:reviewSafe,v134RecycleConfirm:confirm,v134RecycleSearch:v=>{search=String(v).slice(0,100);page=0;return open();},v134RecyclePage:d=>{page+=d;return open();},v134RecycleInventory:()=>api.inventory(input())});
})();
