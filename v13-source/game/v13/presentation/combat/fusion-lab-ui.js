/* V13.4: owned cards only. No undiscovered recipe enumeration, no duel state changes. */
(function(){
"use strict";
const api=AstralysFusionLab,field="fusionTrialsV134",storageKey="v13phase1_astralys_alpha5_v1";
const ordinary=new Set(C11.cards.map(c=>c.id));
const allowed=id=>Object.hasOwn(cards,id)&&cards[id].type!=="relic"&&(ordinary.has(id)||save.owned[id]>0&&limitRC2(id)>0);
const blocked=()=>pendingMigrationB1||!!(game&&!game.over);
let selected=["",""],filters=["",""],result=null,working=false;
function choices(slot){
 const query=filters[slot].trim().toLocaleLowerCase("fr");
 const other=selected[1-slot];
 const list=Object.keys(save.owned).filter(id=>save.owned[id]>0&&allowed(id)&&(!query||cards[id].name.toLocaleLowerCase("fr").includes(query)||id===selected[slot]))
  .sort((a,b)=>cards[a].name.localeCompare(cards[b].name,"fr"));
 return '<option value="">Choisir une carte</option>'+list.map(id=>'<option value="'+esc(id)+'" '+(id===selected[slot]?'selected ':'')+(id===other&&save.owned[id]<2?'disabled':'')+'>'+esc(cards[id].name)+' · '+save.owned[id]+' possédée(s)</option>').join("");
}
function known(){return Object.fromEntries(activeRecipes123());}
function selectionStatus(){
 const [a,b]=selected,n=api.balance(save[field]),k=[a,b].sort().join("|");
 const complete=!!a&&!!b&&allowed(a)&&allowed(b)&&save.owned[a]>0&&save.owned[b]>0&&(a!==b||save.owned[a]>=2);
 const free=complete&&Object.hasOwn(known(),k);
 return {complete,free,ready:complete&&(free||n>0)};
}
function open(message=""){
 if(blocked()){showModal('<h2>Laboratoire indisponible</h2><p>Termine le duel ou la migration avant d’expérimenter.</p><button onclick="closeModal()">Fermer</button>');return false;}
 try{
 const n=api.balance(save[field]);for(let i=0;i<2;i++)if(!allowed(selected[i])||!save.owned[selected[i]])selected[i]="";
 const state=selectionStatus();
 const slots=[0,1].map(i=>'<article class="v134-lab-slot"><h3>Carte '+(i+1)+'</h3><input aria-label="Rechercher carte '+(i+1)+'" placeholder="Filtrer par nom" value="'+esc(filters[i])+'" onchange="v134LabFilter('+i+',this.value)"><select aria-label="Carte '+(i+1)+'" onchange="v134LabSelect('+i+',this.value)">'+choices(i)+'</select>'+(selected[i]?cardHTML(cards[selected[i]]):'<p class="muted">Aucune carte sélectionnée.</p>')+'</article>').join("");
 const output=result?'<div class="v134-lab-result"><h3>Résultat de l’essai</h3>'+(result.kind==="fusion"?'<p>'+ (result.known?"Recette déjà découverte":"Fusion compatible")+'</p>'+cardHTML(cards[result.result]):result.kind==="equipment"?'<p>Équipement compatible. Ce n’est pas une fusion.</p>':'<p>Ces cartes ne produisent pas de fusion.</p>')+'<p>'+ (result.cost?"1 essai inconnu utilisé.":"Aucun essai utilisé.")+'</p></div>':"";
 showModal('<section class="v134-lab"><h2>Laboratoire de fusion</h2><p>Essais inconnus disponibles : <strong>'+n+' / 30</strong></p><div class="v134-lab-meter" role="progressbar" aria-valuenow="'+n+'" aria-valuemax="30"><span style="width:'+(n/30*100)+'%"></span></div>'+
 '<p>Chaque victoire enregistrée rapporte 10 essais, jusqu’à 30. Les recettes découvertes en duel sont gratuites. Aucun exemplaire n’est consommé.</p>'+
 (message?'<p role="status">'+esc(message)+'</p>':'')+'<div class="v134-lab-slots">'+slots+'</div>'+
 '<p>'+(!state.complete?"Sélectionne deux exemplaires de ta collection.":state.free?"Recette connue · essai gratuit.":"Recette inconnue · coût : 1 essai.")+'</p>'+
 '<button class="primary" '+(!state.ready?'disabled':'')+' onclick="v134LabTry()">Tester la combinaison</button>'+output+
 '<small>Les résultats du laboratoire ne donnent ni carte, ni étoile, ni entrée dans le grimoire. Réalise la fusion en duel pour la découvrir officiellement.</small><button onclick="closeModal()">Fermer</button></section>');
 return true;
 }catch(e){showModal('<h2>Laboratoire indisponible</h2><p>'+esc(e.message)+'</p><button onclick="closeModal()">Fermer</button>');return false;}
}
function select(i,id){if(blocked()||![0,1].includes(i))return false;if(id&&(!allowed(id)||!save.owned[id]))return false;selected[i]=id;result=null;return open();}
function run(){
 if(blocked()||working||!modalOpen||!document.querySelector(".v134-lab"))return false;
 working=true;
 try{
 const [a,b]=selected;
 const report=api.trial({balance:save[field],owned:save.owned,allowed,known:known(),resolve:fusePair,publicResult:id=>ordinary.has(id)&&cards[id]?.type!=="relic"},a,b);
 if(report.cost){
   const old=save,next=JSON.parse(JSON.stringify(save));next[field]=report.balance;
   if(!validSaveB1(next))throw Error("Sauvegarde invalide.");
   save=next;
   try{persist();const raw=localStorage.getItem(storageKey);if(raw!==JSON.stringify(save)||!validSaveB1(JSON.parse(raw||"null")))throw Error("Écriture non confirmée");}
   catch(e){save=old;throw Error("Enregistrement impossible. Aucun essai utilisé.");}
 }
 result=report;open();return true;
 }catch(e){result=null;open(e.message);return false;}finally{working=false;}
}
const oldCodex=codex;
codex=function(...args){const h=oldCodex.apply(this,args);if(pendingMigrationB1)return h;return '<section class="panel"><h2>Laboratoire de fusion</h2><p>'+api.balance(save[field])+' / 30 essais inconnus disponibles.</p><button class="primary" onclick="openV134Lab()">Expérimenter</button></section>'+h;};
function start(){selected=["",""];filters=["",""];result=null;return open();}
Object.assign(globalThis,{openV134Lab:start,v134LabSelect:select,v134LabFilter:(i,v)=>{if(![0,1].includes(i))return false;filters[i]=String(v).slice(0,100);return open();},v134LabTry:run});
})();
