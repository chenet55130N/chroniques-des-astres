/* Astralys: ordered 2–5-card laboratory. Real hand-placement engine, no card consumption. */
(function(){
"use strict";
const api=AstralysFusionLab,chainField="fusionLabChainsV1",storageKey="v13phase1_astralys_alpha5_v1";
const allowed=id=>Object.hasOwn(cards,id)&&!["relic","pact"].includes(cards[id].type)&&id!=="CEL_X01"&&limitRC2(id)>0;
const publicResult=id=>Object.hasOwn(cards,id)&&cards[id].type!=="relic";
const blocked=()=>pendingMigrationB1||!!(game&&!game.over);
let size=2,selected=Array(5).fill(""),filters=Array(5).fill(""),result=null,working=false;
const picks=()=>selected.slice(0,size);
let activePicker=-1,pickerType="all";
const quantityAvailable=(slot,id)=>Math.max(0,(save.owned[id]||0)-picks().filter((x,i)=>i!==slot&&x===id).length);
const pickerTypes=[["all","Tous les types"],["monster","Monstres"],["magic","Magies"],["trap","Pièges"],["equip","Équipements"],["terrain","Terrains"]];
function galleryCards(slot){
 const query=normalize(filters[slot].trim());
 return Object.keys(save.owned).filter(id=>save.owned[id]>0&&allowed(id)&&(pickerType==="all"||typeOf(cards[id])===pickerType)&&(!query||normalize(cards[id].name).includes(query))).sort((a,b)=>cards[a].name.localeCompare(cards[b].name,"fr"));
}
function visualCard(id){return cardHTML(cards[id]).replace('<img class="art"','<img loading="lazy" decoding="async" class="art"');}
function galleryHTML(slot,list=galleryCards(slot)){
 return list.length?list.map(id=>{
  const available=quantityAvailable(slot,id),current=selected[slot]===id;
  return '<button type="button" class="lab-gallery-card'+(current?' lab-gallery-picked':'')+'" data-lab-id="'+esc(id)+'" aria-label="'+esc(cards[id].name+' · '+available+' disponible(s)')+'" aria-pressed="'+current+'" '+(!available?'disabled':'')+' onclick="v134LabSelect('+slot+',this.dataset.labId)">'+visualCard(id)+'<span class="lab-gallery-stock">'+(current?'✓ Sélectionnée · ':'')+available+' / '+save.owned[id]+' dispo.</span></button>';
 }).join(""):'<p class="muted lab-gallery-empty">Aucune carte ne correspond à ces filtres.</p>';
}
function picker(slot){
 if(blocked()||!Number.isInteger(slot)||slot<0||slot>=size)return false;
 activePicker=slot;pickerType="all";filters[slot]="";
 const list=galleryCards(slot);
 showModal('<section class="v134-lab-picker"><div class="lab-gallery-head"><button type="button" onclick="v134LabPickerBack()">← Retour au laboratoire</button><h2>Choisir la carte '+(slot+1)+'</h2><p>Touche une miniature pour la sélectionner. Seules les cartes de ta collection sont affichées.</p><div class="lab-gallery-filters"><input aria-label="Rechercher une carte" placeholder="Rechercher par nom (facultatif)" value="" oninput="v134LabPickerFilter(this.value)"><select aria-label="Filtrer les cartes par type" onchange="v134LabPickerType(this.value)">'+pickerTypes.map(([k,label])=>'<option value="'+k+'">'+label+'</option>').join("")+'</select></div><div class="lab-gallery-count" id="labGalleryCount" role="status">'+list.length+' carte(s) distincte(s)</div></div><div class="lab-gallery-grid" id="labGalleryGrid">'+galleryHTML(slot,list)+'</div><button type="button" onclick="v134LabPickerBack()">Retour au laboratoire</button></section>');
 return true;
}
function pickerRefresh(){
 if(activePicker<0||!document.querySelector(".v134-lab-picker"))return false;
 const list=galleryCards(activePicker),grid=document.getElementById("labGalleryGrid"),count=document.getElementById("labGalleryCount");
 if(!grid||!count)return false;
 grid.innerHTML=galleryHTML(activePicker,list);count.textContent=list.length+" carte(s) distincte(s)";return true;
}
function pickerFilter(value){if(activePicker<0)return false;filters[activePicker]=String(value).slice(0,100);return pickerRefresh();}
function pickerSetType(value){if(activePicker<0||!pickerTypes.some(([k])=>k===value))return false;pickerType=value;return pickerRefresh();}
function known(){return Object.fromEntries(activeRecipes123());}
// Same exception as the real hand invocation, otherwise the canonical placement
// function preserves monster order and applies compatible equipment at the end.
function simulate(ids){
 if(celExact(ids))return {result:{id:celUnique.id,equips:[]},steps:[{kind:"special",out:celUnique.id,materials:ids.slice()}],discarded:[]};
 return playerPlacement141(ids,null,false);
}
const credits=()=>api.project(save,fusionOnlineWins()).balance;
function input(s=save){return {balance:api.project(s,fusionOnlineWins()).balance,owned:s.owned,allowed,known:known(),chains:s[chainField]||{},specialKnown:!!s.celestial?.seen,simulate,publicResult};}
function selectionStatus(){
 if(picks().some(id=>!id))return {complete:false,ready:false};
 try{const r=api.analyze(input(),picks());return {complete:true,ready:r.cost<=credits(),known:r.known};}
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
 '<h3>Étapes de la combinaison</h3><ol class="lab-steps">'+steps+'</ol><p>'+ (r.cost?'1 crédit utilisé.':'Recette connue · aucun crédit utilisé.')+'</p>'+
 (r.found?'<p class="lab-success">Les recettes réussies sont enregistrées dans le grimoire.</p>':'')+'<small>Simulation sans terrain ni adversaire. Les effets des magies et pièges ne sont pas activés.</small></div>';
}
function open(message=""){
 activePicker=-1;
 if(blocked()){showModal('<h2>Laboratoire indisponible</h2><p>Termine le duel ou la migration avant d’expérimenter.</p><button onclick="closeModal()">Fermer</button>');return false;}
 try{
 for(let i=0;i<size;i++)if(!allowed(selected[i])||!save.owned[selected[i]])selected[i]="";
 const state=selectionStatus();
 const slots=picks().map((id,i)=>'<article class="v134-lab-slot" data-lab-selected="'+esc(id)+'"><div class="lab-slot-top"><h3>Carte '+(i+1)+'</h3><div class="lab-order"><button type="button" aria-label="Monter carte '+(i+1)+'" '+(i===0?'disabled':'')+' onclick="v134LabMove('+i+',-1)">↑</button><button type="button" aria-label="Descendre carte '+(i+1)+'" '+(i===size-1?'disabled':'')+' onclick="v134LabMove('+i+',1)">↓</button></div></div><button type="button" class="lab-slot-picker" data-lab-pick="'+i+'" aria-label="'+esc((id?'Modifier':'Choisir')+' la carte '+(i+1)+(id?' · '+cards[id].name:''))+'" onclick="v134LabPicker('+i+')">'+(id?visualCard(id)+'<span>Modifier la carte</span>':'<span class="lab-placeholder"><strong>+</strong><span>Choisir une carte</span></span>')+'</button>'+(id?'<button type="button" class="lab-slot-remove" aria-label="Retirer carte '+(i+1)+'" onclick="v134LabSelect('+i+',&quot;&quot;)">Retirer</button>':'')+'</article>').join("");
 showModal('<section class="v134-lab"><h2>Laboratoire de fusion</h2><div class="lab-credit-count"><strong>'+credits().toLocaleString("fr-FR")+'</strong><span>Crédits de fusion disponibles</span></div><p>+'+api.WIN+' crédits par victoire, sans plafond. Une combinaison inconnue coûte 1 crédit, même si elle échoue. Les recettes connues sont gratuites. Aucun exemplaire ni étoile n’est consommé.</p>'+
 '<div class="lab-size" role="group" aria-label="Nombre de cartes">'+[2,3,4,5].map(k=>'<button type="button" aria-pressed="'+(k===size)+'" class="'+(k===size?'active':'')+'" onclick="v134LabSize('+k+')">'+k+' cartes</button>').join('')+'</div>'+
 '<p>Ordre de sélection modifiable. Comme en duel, les équipements compatibles sont associés après les monstres.</p>'+
 (message?'<p role="status">'+esc(message)+'</p>':'')+'<div class="v134-lab-slots">'+slots+'</div>'+
 '<p>'+esc(state.error||(!state.complete?"Sélectionne "+size+" exemplaires de ta collection.":state.known?"Recette connue · essai gratuit.":state.ready?"Combinaison inconnue · 1 crédit.":"Plus de crédits : remporte un duel pour en gagner."))+'</p>'+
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
 const old=save,next=JSON.parse(JSON.stringify(save));api.debit(next,fusionOnlineWins(),report.cost);
 next.discovered??={};
 for(const [k,id] of report.discovered){const [a,b]=k.split("|");rememberFusionPair(next,a,b,id);}
 if(report.special){next.celestial??={completed:[],stats:{},final:false,seen:false};next.celestial.seen=true;}
 if(report.recordChain)rememberFusionChain(next,report.special?report.ids.slice().sort():report.ids,report.result);
 if(!validSaveB1(next))throw Error("Sauvegarde invalide.");
 save=next;
 try{persist();const raw=localStorage.getItem(storageKey);if(raw!==JSON.stringify(save)||!validSaveB1(JSON.parse(raw||"null")))throw Error("Écriture non confirmée");}
 catch(e){save=old;throw Error("Enregistrement impossible. Tes cartes restent intactes.");}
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
 const fields=p.fusionAtlasFieldV1,dates=p.fusionAtlasDatesV1;
 const obj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
 return (chains===undefined||obj(chains)&&Object.entries(chains).every(([k,x])=>chainShape(x,k)))&&
 (fields===undefined||obj(fields)&&Object.entries(fields).every(([k,x])=>x&&Array.isArray(x.ids)&&celExact(x.ids)&&x.result==="CEL_X01"&&k===JSON.stringify(x.ids)))&&
 (dates===undefined||obj(dates)&&Object.values(dates).every(n=>Number.isSafeInteger(n)&&n>=0));
};
const atlas={query:"",type:"all",size:"all",owned:false,sort:"name",expanded:new Set()};
const fieldName="fusionAtlasFieldV1",datesName="fusionAtlasDatesV1";
const dateOf=k=>Number.isSafeInteger(save[datesName]?.[k])&&save[datesName][k]>0?save[datesName][k]:0;
function atlasEntries(){
 const rows=[];
 const add=(k,ids,res,steps,field=false,replayable=true)=>{
  const key=k.startsWith("chain:")&&celExact(ids)?"chain:"+JSON.stringify(ids.slice().sort()):k;
  if(rows.some(r=>r.key===key))return;
  rows.push({key,ids:ids.slice(),result:res,steps,date:dateOf(k)||dateOf(key),field,ready:!field&&replayable&&api.ownedEnough(save.owned,ids,allowed)});
 };
 for(const [k,id] of activeRecipes123()){
  const ids=k.split("|"),calc=sequence(ids,null,false);
  if(calc.result.id===id)add("pair:"+k,ids,id,calc.steps,false,simulate(ids).result.id===id);
 }
 for(const [k,x] of Object.entries(save[chainField]||{})){
  if(!chainShape(x,k))continue;
  try{const c=simulate(x.ids);if(c.result.id===x.result&&c.steps.findLastIndex(t=>t.kind==="fusion"||t.kind==="special")>c.steps.findLastIndex(t=>t.kind==="fail"))add("chain:"+k,x.ids,x.result,c.steps);}catch{}
 }
 for(const [k,x] of Object.entries(save[fieldName]||{})){
  if(!x||!Array.isArray(x.ids)||!celExact(x.ids)||x.result!=="CEL_X01"||k!==JSON.stringify(x.ids)||!save.celestial?.seen)continue;
  const [a,b,c,d]=x.ids;
  add("field:"+k,x.ids,x.result,[{a,b,out:"CEL_X02",kind:"fusion"},{a:c,b:d,out:"CEL_X02",kind:"fusion"},{a:"CEL_X02",b:"CEL_X02",out:"CEL_X01",kind:"fusion"}],true);
 }
 return rows;
}
const typeOf=c=>c.effect==="equip"||c.effect==="equipShield"?"equip":c.effect==="terrain"?"terrain":c.type;
const normalize=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr");
const nameMatch=(id,q)=>normalize(cards[id]?.name).includes(q);
function atlasModel(){
 const entries=atlasEntries(),groups=api.groupAtlas(entries,save.celestial?.seen?["CEL_X01"]:[]);
 const q=normalize(atlas.query.trim());
 const filtered=groups.filter(g=>atlas.type==="all"||typeOf(cards[g.id])===atlas.type).map(g=>{
  const resultMatches=!q||nameMatch(g.id,q);
  const recipes=g.recipes.filter(r=>(atlas.size==="all"||r.ids.length===Number(atlas.size))&&(!atlas.owned||r.ready)&&(resultMatches||r.ids.some(id=>nameMatch(id,q))||r.steps.some(t=>nameMatch(t.out,q))));
  return {...g,visible:recipes,match:recipes.length>0||!g.recipes.length&&resultMatches&&atlas.size==="all"&&!atlas.owned};
 }).filter(g=>g.match);
 const power=(id,k)=>Number(cards[id][k])||0;
 filtered.sort((a,b)=>(atlas.sort==="atk"?power(b.id,"atk")-power(a.id,"atk"):atlas.sort==="def"?power(b.id,"def")-power(a.id,"def"):atlas.sort==="recent"?b.latest-a.latest:0)||cards[a.id].name.localeCompare(cards[b.id].name,"fr"));
 return {entries,groups,filtered};
}
function atlasRecipe(r){
 const step=r.steps.map((t,i)=>{
  const ingredients=t.kind==="special"?t.materials:[t.a,t.b];
  const label=t.kind==="fail"?"Remplacement":t.kind==="equip"||t.kind==="equipReverse"?"Équipement":t.kind==="special"?"Fusion spéciale":"Fusion";
  return '<li><small>Étape '+(i+1)+' · '+label+'</small><div class="atlas-step-flow"><div class="atlas-step-ingredients">'+ingredients.map(id=>recipeCardThumbnail(id)).join('<span>+</span>')+'</div><span>→</span>'+recipeCardThumbnail(t.out,true)+'</div></li>';
 }).join("");
 const date=r.date?new Date(r.date).toLocaleDateString("fr-FR"):"";
 return '<article class="atlas-recipe"><div class="atlas-recipe-head"><b>'+r.ids.length+' cartes'+(r.field?' · Fusion sur le terrain':'')+'</b><small class="'+(r.ready?'lab-success':'muted')+'">'+(r.field?"À réaliser en duel":r.ready?"Réalisable":"Exemplaires manquants")+'</small></div><div class="atlas-original">'+r.ids.map(id=>recipeCardThumbnail(id)).join('')+'</div><ol class="atlas-tree">'+step+'</ol>'+
 (date?'<small>Découverte le '+date+'</small>':'')+(r.field?'':'<button class="primary" '+(!r.ready?'disabled':'')+' data-atlas-replay="'+esc(r.key)+'" onclick="atlasReplay(this.dataset.atlasReplay)">Reproduire au laboratoire</button>')+'</article>';
}
function atlasResults(m=atlasModel()){
 return m.filtered.length?m.filtered.map(g=>{
  const c=cards[g.id],expanded=atlas.expanded.has(g.id),n=g.recipes.length;
  const stats=c.type==="monster"?'<div class="atlas-stats"><span>ATQ <b>'+(g.id==="CEL_X01"?"∞":c.atk.toLocaleString("fr-FR"))+'</b></span><span>DEF <b>'+(g.id==="CEL_X01"?"∞":c.def.toLocaleString("fr-FR"))+'</b></span></div>':('<small>'+esc(c.desc||"")+'</small>');
  return '<article class="atlas-result '+(c.fusionOnly?'atlas-exclusive':'')+'"><div class="atlas-result-top">'+recipeCardThumbnail(g.id,true)+'<div class="atlas-summary"><h3>'+title(g.id)+'</h3><small>'+esc(c.rarity||"")+(c.fusionOnly?' · Fusion exclusive':'')+'</small>'+stats+'<small>'+n+' recette'+(n===1?'':'s')+' découverte'+(n===1?'':'s')+(g.visible.length!==n?' · '+g.visible.length+' affichée(s)':'')+'</small><button aria-expanded="'+expanded+'" data-atlas-result="'+esc(g.id)+'" onclick="atlasToggle(this.dataset.atlasResult)">'+(expanded?'Masquer les recettes':'Voir les recettes')+'</button></div></div>'+
  (expanded?'<div class="atlas-recipes">'+(g.visible.length?g.visible.map(atlasRecipe).join(""):'<p class="muted">Carte déjà découverte, mais aucune recette enregistrée.</p>')+'</div>':'')+'</article>';
 }).join(""):'<p class="muted">Aucune fusion découverte ne correspond à ces filtres.</p>';
}
const oldCodex=codex;
codex=function(...args){
 if(pendingMigrationB1)return oldCodex.apply(this,args);
 const m=atlasModel();
 const options=(xs,value)=>xs.map(([v,t])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+t+'</option>').join("");
 return '<section class="panel astral-atlas"><div class="atlas-heading"><h2>✦ Atlas des fusions astrales</h2><button class="primary" onclick="openV134Lab()">Laboratoire · '+credits().toLocaleString("fr-FR")+' crédits</button></div><div class="atlas-counts"><div><strong>'+m.groups.length+'</strong><small>Cartes découvertes</small></div><div><strong>'+m.entries.length+'</strong><small>Recettes découvertes</small></div></div><div class="atlas-filters"><input aria-label="Rechercher une fusion ou un ingrédient" placeholder="Rechercher carte ou ingrédient" value="'+esc(atlas.query)+'" oninput="atlasFilter(&quot;query&quot;,this.value)"><div class="atlas-selects"><select aria-label="Type de carte" onchange="atlasFilter(&quot;type&quot;,this.value)">'+options([["all","Tous les types"],["monster","Monstres"],["magic","Magies"],["trap","Pièges"],["equip","Équipements"],["terrain","Terrains"]],atlas.type)+'</select><select aria-label="Nombre d’ingrédients" onchange="atlasFilter(&quot;size&quot;,this.value)">'+options([["all","Toutes tailles"],...([2,3,4,5].map(n=>[String(n),n+" cartes"]))],atlas.size)+'</select><select aria-label="Trier les fusions" onchange="atlasFilter(&quot;sort&quot;,this.value)">'+options([["name","Nom A–Z"],["atk","ATQ décroissante"],["def","DEF décroissante"],["recent","Dernières découvertes"]],atlas.sort)+'</select></div><label class="atlas-owned"><input type="checkbox" '+(atlas.owned?'checked':'')+' onchange="atlasFilter(&quot;owned&quot;,this.checked)"> Réalisables avec ma collection</label></div><div id="atlasResults" class="atlas-results">'+atlasResults(m)+'</div><details><summary>Indices anciens</summary><p>Les dragons réagissent à la foudre. Le feu transforme la roche. Les guerriers peuvent s’allier aux bêtes. Essaie aussi des créatures de même famille.</p></details></section>';
};
function atlasRefresh(){const el=document.getElementById("atlasResults");if(el)el.innerHTML=atlasResults();}
function atlasReplay(k){const r=atlasEntries().find(x=>x.key===k);if(!r?.ready||blocked())return false;size=r.ids.length;selected=[...r.ids,...Array(5-r.ids.length).fill("")];filters=Array(5).fill("");result=null;return open();}
Object.assign(globalThis,{atlasReplay,atlasToggle:id=>{if(atlas.expanded.has(id))atlas.expanded.delete(id);else atlas.expanded.add(id);atlasRefresh();},atlasFilter:(k,v)=>{if(k==="query")atlas.query=String(v).slice(0,100);else if(k==="owned")atlas.owned=!!v;else if(k==="type"&&["all","monster","magic","trap","equip","terrain"].includes(v)||k==="size"&&["all","2","3","4","5"].includes(v)||k==="sort"&&["name","atk","def","recent"].includes(v))atlas[k]=v;atlasRefresh();}});
function start(){size=2;selected=Array(5).fill("");filters=Array(5).fill("");result=null;return open();}
Object.assign(globalThis,{openV134Lab:start,v134LabSelect:select,v134LabSize:changeSize,v134LabMove:move,v134LabPicker:picker,v134LabPickerBack:()=>open(),v134LabPickerFilter:pickerFilter,v134LabPickerType:pickerSetType,v134LabTry:run});
})();
