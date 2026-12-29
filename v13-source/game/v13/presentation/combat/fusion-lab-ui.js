/* Astralys: ordered 2–5-card laboratory. Real hand-placement engine, no card consumption. */
(function(){
"use strict";
const api=AstralysFusionLab,field="fusionTrialsV134",chainField="fusionLabChainsV1",storageKey="v13phase1_astralys_alpha5_v1";
const allowed=id=>Object.hasOwn(cards,id)&&!["relic","pact"].includes(cards[id].type)&&id!=="CEL_X01"&&limitRC2(id)>0;
const publicResult=id=>Object.hasOwn(cards,id)&&cards[id].type!=="relic";
const blocked=()=>pendingMigrationB1||!!(game&&!game.over);
let size=2,selected=Array(5).fill(""),filters=Array(5).fill(""),result=null,working=false;
const picks=()=>selected.slice(0,size);
function choices(slot){
 const query=filters[slot].trim().toLocaleLowerCase("fr");
 const count=id=>picks().filter((x,i)=>i!==slot&&x===id).length;
 const list=Object.keys(save.owned).filter(id=>save.owned[id]>0&&allowed(id)&&(!query||cards[id].name.toLocaleLowerCase("fr").includes(query)||id===selected[slot]))
  .sort((a,b)=>cards[a].name.localeCompare(cards[b].name,"fr"));
 return '<option value="">Choisir une carte</option>'+list.map(id=>'<option value="'+esc(id)+'" '+(id===selected[slot]?'selected ':'')+(count(id)>=save.owned[id]&&id!==selected[slot]?'disabled':'')+'>'+esc(cards[id].name)+' · '+save.owned[id]+' possédée(s)</option>').join("");
}
function known(){return Object.fromEntries(activeRecipes123());}
// Same exception as the real hand invocation, otherwise the canonical placement
// function preserves monster order and applies compatible equipment at the end.
function simulate(ids){
 if(celExact(ids))return {result:{id:celUnique.id,equips:[]},steps:[{kind:"special",out:celUnique.id,materials:ids.slice()}],discarded:[]};
 return playerPlacement141(ids,null,false);
}
function input(s=save){return {balance:s[field],owned:s.owned,allowed,known:known(),chains:s[chainField]||{},specialKnown:!!s.celestial?.seen,simulate,publicResult};}
function selectionStatus(){
 if(picks().some(id=>!id))return {complete:false,ready:false};
 try{const r=api.analyze(input(),picks());return {complete:true,ready:r.cost<=api.balance(save[field]),free:!r.cost};}
 catch(e){return {complete:false,ready:false,error:e.message};}
}
const title=id=>esc(cards[id]?.name||id);
function miniature(id){return '<div class="lab-mini"><img src="'+esc(art(cards[id]))+'" alt=""><small>'+title(id)+'</small></div>';}
function reportHTML(r){
 const final=cards[r.result],powers=final.type==="monster"&&r.result!=="CEL_X01"?{atk:Math.max(0,final.atk+r.equips.reduce((a,id)=>a+cards[id].a,0)),def:Math.max(0,final.def+r.equips.reduce((a,id)=>a+cards[id].d,0))}:{};
 const steps=r.steps.map((x,i)=>{
  const left=x.kind==="special"?x.materials.map(miniature).join(""):miniature(x.a)+miniature(x.b);
  const label={special:"Fusion spéciale",fusion:"Fusion réussie",equip:"Équipement associé",equipReverse:"Équipement associé",fail:"Incompatible · carte précédente rejetée"}[x.kind];
  const rejected=[...(x.kind==="fail"?(x.materials||[x.a]):[]),...(x.detached||[])];
  return '<li class="lab-step lab-'+x.kind+'"><b>Étape '+(i+1)+' · '+label+'</b><div class="lab-step-cards"><div class="lab-ingredients">'+left+'</div><span class="lab-arrow" aria-hidden="true">→</span>'+miniature(x.out)+'</div>'+(rejected.length?'<p class="lab-rejected">Cimetière en duel : '+rejected.map(title).join(' · ')+'</p>':'')+(x.kept?.length?'<p>Équipements conservés : '+x.kept.map(title).join(' · ')+'</p>':'')+'</li>';
 }).join("");
 return '<div class="v134-lab-result"><h3>Résultat final</h3>'+cardHTML(final,powers)+'<p>'+ (r.found?r.found+' fusion(s) réussie(s) dans la séquence.':r.kind==="equipment"?"Équipement compatible, sans fusion.":"Aucune fusion réussie ; la dernière carte subsiste.")+'</p>'+
 (r.equips.length?'<p>Équipements associés : '+r.equips.map(title).join(' · ')+'</p>':'')+
 (r.discarded.length?'<p class="lab-rejected">Équipements incompatibles rejetés : '+r.discarded.map(title).join(' · ')+'</p>':'')+
 '<h3>Étapes de la combinaison</h3><ol class="lab-steps">'+steps+'</ol><p>'+ (r.cost?"1 essai inconnu utilisé.":"Aucun essai utilisé.")+'</p>'+
 (r.found?'<p class="lab-success">Les recettes réussies sont enregistrées dans le grimoire.</p>':'')+'<small>Simulation sans terrain ni adversaire. Les effets des magies et pièges ne sont pas activés.</small></div>';
}
function open(message=""){
 if(blocked()){showModal('<h2>Laboratoire indisponible</h2><p>Termine le duel ou la migration avant d’expérimenter.</p><button onclick="closeModal()">Fermer</button>');return false;}
 try{
 const n=api.balance(save[field]);for(let i=0;i<size;i++)if(!allowed(selected[i])||!save.owned[selected[i]])selected[i]="";
 const state=selectionStatus();
 const slots=picks().map((id,i)=>'<article class="v134-lab-slot"><div class="lab-slot-top"><h3>Carte '+(i+1)+'</h3><div class="lab-order"><button type="button" aria-label="Monter carte '+(i+1)+'" '+(i===0?'disabled':'')+' onclick="v134LabMove('+i+',-1)">↑</button><button type="button" aria-label="Descendre carte '+(i+1)+'" '+(i===size-1?'disabled':'')+' onclick="v134LabMove('+i+',1)">↓</button></div></div><input aria-label="Rechercher carte '+(i+1)+'" placeholder="Filtrer par nom" value="'+esc(filters[i])+'" onchange="v134LabFilter('+i+',this.value)"><select aria-label="Carte '+(i+1)+'" onchange="v134LabSelect('+i+',this.value)">'+choices(i)+'</select>'+(id?cardHTML(cards[id]):'<p class="muted">Aucune carte sélectionnée.</p>')+'</article>').join("");
 showModal('<section class="v134-lab"><h2>Laboratoire de fusion</h2><p>Essais inconnus disponibles : <strong>'+n+' / 30</strong></p><div class="v134-lab-meter" role="progressbar" aria-valuenow="'+n+'" aria-valuemax="30"><span style="width:'+(n/30*100)+'%"></span></div>'+
 '<p>Chaque victoire enregistrée rapporte 10 essais, jusqu’à 30. Une combinaison inconnue coûte 1 essai, quel que soit le nombre de cartes. Aucun exemplaire n’est consommé.</p>'+
 '<div class="lab-size" role="group" aria-label="Nombre de cartes">'+[2,3,4,5].map(k=>'<button type="button" aria-pressed="'+(k===size)+'" class="'+(k===size?'active':'')+'" onclick="v134LabSize('+k+')">'+k+' cartes</button>').join('')+'</div>'+
 '<p>Ordre de sélection modifiable. Comme en duel, les équipements compatibles sont associés après les monstres.</p>'+
 (message?'<p role="status">'+esc(message)+'</p>':'')+'<div class="v134-lab-slots">'+slots+'</div>'+
 '<p>'+esc(state.error||(!state.complete?"Sélectionne "+size+" exemplaires de ta collection.":state.free?"Recette connue · essai gratuit.":"Combinaison inconnue · coût : 1 essai."))+'</p>'+
 '<button class="primary" '+(!state.ready?'disabled':'')+' onclick="v134LabTry()">Tester la combinaison</button>'+(result?reportHTML(result):'')+
 '<small>Les résultats ne donnent ni carte ni étoile. Seules les recettes réellement réussies sont ajoutées au grimoire. Les pactes et les fragments narratifs se jouent uniquement en duel.</small><button onclick="closeModal()">Fermer</button></section>');
 return true;
 }catch(e){showModal('<h2>Laboratoire indisponible</h2><p>'+esc(e.message)+'</p><button onclick="closeModal()">Fermer</button>');return false;}
}
function select(i,id){if(blocked()||!Number.isInteger(i)||i<0||i>=size)return false;if(id&&(!allowed(id)||picks().filter((x,j)=>j!==i&&x===id).length>=save.owned[id]||!save.owned[id]))return false;selected[i]=id;result=null;return open();}
function changeSize(n){if(blocked()||![2,3,4,5].includes(n))return false;if(n<size)for(let i=n;i<5;i++){selected[i]="";filters[i]="";}size=n;result=null;return open();}
function move(i,d){const j=i+d;if(blocked()||!Number.isInteger(i)||![-1,1].includes(d)||i<0||i>=size||j<0||j>=size)return false;[selected[i],selected[j]]=[selected[j],selected[i]];[filters[i],filters[j]]=[filters[j],filters[i]];result=null;return open();}
function run(){
 if(blocked()||working||!modalOpen||!document.querySelector(".v134-lab"))return false;
 working=true;
 try{
 const report=api.trialSequence(input(),picks());
 const old=save,next=JSON.parse(JSON.stringify(save));next[field]=report.balance;
 next.discovered??={};
 for(const [k,id] of report.discovered)next.discovered[k]=id;
 if(report.special){next.celestial??={completed:[],stats:{},final:false,seen:false};next.celestial.seen=true;}
 if(report.recordChain){next[chainField]??={};next[chainField][report.chainKey]={ids:report.ids,result:report.result};}
 if(!validSaveB1(next))throw Error("Sauvegarde invalide.");
 save=next;
 try{persist();const raw=localStorage.getItem(storageKey);if(raw!==JSON.stringify(save)||!validSaveB1(JSON.parse(raw||"null")))throw Error("Écriture non confirmée");}
 catch(e){save=old;throw Error("Enregistrement impossible. Aucun essai utilisé.");}
 if(report.special)celRefreshDiscovery();
 result=report;render();open();return true;
 }catch(e){result=null;open(e.message);return false;}finally{working=false;}
}
function chainShape(x,k){
 return !!x&&typeof x==="object"&&!Array.isArray(x)&&Array.isArray(x.ids)&&x.ids.length>=3&&x.ids.length<=5&&x.ids.every(id=>typeof id==="string"&&allowed(id))&&typeof x.result==="string"&&publicResult(x.result)&&k===JSON.stringify(x.ids);
}
const oldValidSave=validSaveB1;
validSaveB1=function(p){
 if(!oldValidSave(p))return false;
 const chains=p[chainField];
 return chains===undefined||!!chains&&typeof chains==="object"&&!Array.isArray(chains)&&Object.entries(chains).every(([k,x])=>chainShape(x,k));
};
function chainsHTML(){
 const rows=Object.entries(save[chainField]||{}).filter(([k,x])=>{if(!chainShape(x,k))return false;try{const calc=simulate(x.ids);return calc.result.id===x.result&&calc.steps.findLastIndex(t=>t.kind==="fusion"||t.kind==="special")>calc.steps.findLastIndex(t=>t.kind==="fail");}catch{return false;}}).map(([,x])=>x);
 return rows.length?'<section class="panel lab-chain-book"><h3>Fusions en chaîne découvertes ('+rows.length+')</h3>'+rows.map(x=>'<div class="lab-chain-row"><div class="lab-ingredients">'+x.ids.map(id=>recipeCardThumbnail(id)).join('')+'</div><span aria-hidden="true">→</span>'+recipeCardThumbnail(x.result,true)+'</div>').join('')+'</section>':'';
}
const oldCodex=codex;
codex=function(...args){const h=oldCodex.apply(this,args);if(pendingMigrationB1)return h;return '<section class="panel"><h2>Laboratoire de fusion</h2><p>'+api.balance(save[field])+' / 30 essais inconnus disponibles · 2 à 5 cartes</p><button class="primary" onclick="openV134Lab()">Expérimenter</button></section>'+chainsHTML()+h;};
function start(){size=2;selected=Array(5).fill("");filters=Array(5).fill("");result=null;return open();}
Object.assign(globalThis,{openV134Lab:start,v134LabSelect:select,v134LabSize:changeSize,v134LabMove:move,v134LabFilter:(i,v)=>{if(!Number.isInteger(i)||i<0||i>=size)return false;filters[i]=String(v).slice(0,100);return open();},v134LabTry:run});
})();
