/* V13.1 integration: existing deck remains the engine's active deck. */
(function(){
 "use strict";
 const manager=AstralysDeckBook.create({exists:id=>Object.hasOwn(cards,id),combination:deckValid10,limit:limitRC2});
 const field="decksV13",key="v13phase1_astralys_alpha5_v1";
 const guarded=()=>pendingMigrationB1||!!(game&&!game.over);
 const oldValid=validSaveB1;
 validSaveB1=function(value){try{return !!oldValid(value)&&(value[field]===undefined||manager.valid(value[field],value.owned,value.deck));}catch(_){return false;}};
 function book(){return manager.sync(save[field],save.deck,save.owned);}
 const oldPersist=persist;
 persist=function(...args){
   if(!pendingMigrationB1){
     try{save[field]=book();}
     catch(e){console.warn("V13.1: invalid deck register; persistence suspended",e);return;}
   }
   return oldPersist.apply(this,args);
 };
 const oldImport=importSave;
 let importing=false;
 importSave=async function(file){
   if(!file)return;
   if(guarded()||importing){showModal("<h2>Import indisponible</h2><p>Termine le duel ou la migration avant d’importer.</p><button onclick='closeModal()'>Fermer</button>");return;}
   importing=true;
   let previous,previousPending;
   try{
     const raw=await file.text();
     if(guarded())throw Error("Un duel ou une migration a commencé.");
     if(!validSaveB1(JSON.parse(raw)))throw Error("Sauvegarde invalide.");
     previous=save;previousPending=pendingMigrationB1;
     await oldImport({text:async()=>raw});
     if(save===previous||pendingMigrationB1)return;
     const stored=localStorage.getItem(key);
     if(!validSaveB1(JSON.parse(stored||"null"))||stored!==JSON.stringify(save)){
       save=previous;pendingMigrationB1=previousPending;render();
       throw Error("Écriture non confirmée. La progression précédente est conservée.");
     }
   }catch(e){showModal("<h2>Import refusé</h2><p>"+clean(e.message)+"</p><button onclick='closeModal()'>Fermer</button>");}
   finally{importing=false;}
 };
 const clean=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 function open(message=""){
   if(guarded()){showModal("<h2>Mes decks</h2><p>Gestion indisponible pendant un duel ou une migration.</p><button onclick='closeModal()'>Fermer</button>");return;}
   let b;
   try{b=book();}catch(e){showModal("<h2>Registre de decks incohérent</h2><p>Les données n’ont pas été modifiées. Utilise une sauvegarde valide.</p><button onclick='closeModal()'>Fermer</button>");return;}
   const occupied=b.slots.filter(Boolean).length;
   const rows=b.slots.map((slot,i)=>slot?
    '<article class="v131-deck-row"><strong>'+clean(slot.name)+'</strong><small>'+slot.cards.length+'/50 cartes · '+(slot.cards.length===50&&manager.validCards(slot.cards,save.owned)?"Prêt à jouer":"Incomplet ou invalide")+(b.active===i?" · ACTIF":"")+'</small>'+
    '<div class="v131-deck-actions">'+(b.active===i?'<button onclick="closeModal();go(\'collection\');setViewRC2(\'deck\')">Modifier</button>':'<button onclick="v131DeckAction(\'activate\','+i+')">Activer</button>')+
    '<button onclick="v131Analyze('+i+')">Analyser</button><button onclick="v131AutoOpen('+i+')">Optimiser</button><button onclick="v131DeckAction(\'rename\','+i+')">Renommer</button><button '+(occupied===5?'disabled ':'')+'onclick="v131DeckAction(\'duplicate\','+i+')">Dupliquer</button><button onclick="v131ExportDeck('+i+')">Exporter</button><button '+(b.active===i?'disabled ':'')+'onclick="v131DeckAction(\'delete\','+i+')">Supprimer</button></div></article>':
    '<article class="v131-deck-row"><small>Emplacement '+(i+1)+' disponible</small></article>').join("");
   showModal('<div class="v131-decks"><h2>Mes decks · '+occupied+'/5</h2><p>Un seul deck actif. Les exemplaires peuvent être réutilisés dans les autres decks.</p>'+
    (message?'<p role="status">'+clean(message)+'</p>':'')+rows+
    '<div class="v131-deck-actions"><button '+(occupied===5?'disabled ':'')+'onclick="v131DeckAction(\'create\')">Nouveau deck</button><button class="primary" onclick="v131AutoOpen()">Création automatique</button><button onclick="v131Compare()">Comparer deux decks</button><button '+(occupied===5?'disabled ':'')+'onclick="document.getElementById(\'v131-deck-import\').click()">Importer un deck</button><button onclick="closeModal()">Fermer</button></div>'+
    '<input id="v131-deck-import" type="file" accept=".json,application/json" hidden onchange="v131ImportDeck(this.files[0])"></div>');
 }
 function commit(action){
   if(guarded())throw Error("Gestion indisponible pendant un duel ou une migration");
   const next=manager.apply(save[field],save.deck,save.owned,action),previous=save[field],oldDeck=save.deck;
   save[field]=next.book;save.deck=next.deck;
   try{
     persist();
     const saved=JSON.parse(localStorage.getItem(key)||"null");
     if(!validSaveB1(saved)||JSON.stringify(saved[field])!==JSON.stringify(next.book)||JSON.stringify(saved.deck)!==JSON.stringify(next.deck))throw Error("Écriture non confirmée");
   }catch(e){save[field]=previous;save.deck=oldDeck;throw Error("Enregistrement impossible sur cet appareil.");}
   render();
 }
 // Collection editing uses the same checked transaction as slot changes.
 function edit(next){
   if(guarded()||!manager.validCards(next,save.owned))return false;
   try{commit({type:"edit",cards:next});return true;}
   catch(e){showModal("<h2>Modification non enregistrée</h2><p>"+clean(e.message)+"</p><button onclick='closeModal()'>Fermer</button>");return false;}
 }
 changeDeck=function(id,delta){
   if(guarded()||!Object.hasOwn(cards,id)||!Number.isFinite(delta)||delta===0)return false;
   const next=save.deck.slice();
   if(delta>0)next.push(id);else {const i=next.indexOf(id);if(i<0)return false;next.splice(i,1);}
   return edit(next);
 };
 replaceRC2=function(out,id){
   if(guarded())return false;
   const next=swapCandidateRC2(out,id);
   if(!next||!edit(next))return false;
   closeModal();render();return true;
 };
 function action(type,slot){
   try{
     if(guarded())throw Error("Termine le duel avant de gérer tes decks.");
     let name;
     if(type==="rename"||type==="create"||type==="duplicate"){
       const b=book();
       const def=type==="rename"?b.slots[slot].name:type==="duplicate"?b.slots[slot].name+" (copie)":"Nouveau deck";
       name=window.prompt("Nom du deck (40 caractères maximum)",def);
       if(name===null)return;
     }
     if(type==="delete"&&!window.confirm("Supprimer définitivement ce deck enregistré ? Les cartes resteront dans la collection."))return;
     commit({type,slot,name});open();
   }catch(e){open(e.message);}
 }
 function exportDeck(slot){
   if(guarded())return;
   try{
     const data=manager.exportDeck(book(),slot),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");
     a.href=URL.createObjectURL(blob);a.download="Astralys-deck-"+(slot+1)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   }catch(e){open("Export impossible.");}
 }
 async function importDeck(file){
   if(!file||guarded())return;
   try{if(file.size>100000)throw Error("Fichier trop volumineux");const data=JSON.parse(await file.text());commit({type:"import",data});open("Deck importé.");}catch(e){open("Import refusé : "+e.message);}
 }
 const auto=AstralysDeckAnalyzer,terrainIds=["T0","T1","T2","T3"];
 const typeLabels={monster:"Monstres",magic:"Magies",trap:"Pièges",equip:"Équipements",terrain:"Terrains",pact:"Pactes",relic:"Reliques"};
 let draft=null,settings=null;
 function catalogue(){return Object.fromEntries(Object.entries(cards).map(([id,c])=>[id,{...c,familyId:c.f,family:FAMILIES[c.f]?.[0]}]));}
 function status(id){const c=celState();return auto.unlock(celBosses,c.stats,c.completed,id);}
 function reportFor(deck,cat=catalogue()){return auto.analyze(deck,cat,activeRecipes123(),manager.validCards(deck,save.owned));}
 function graph(r,terrain=null){
   const palette=["#d9b66d","#659bdc","#b481d5","#67bca4","#83ad6b","#d68a74","#c6b6ed"],types=["Monstre","Magie","Piège","Équipement","Terrain","Pacte","Relique"];
   let pos=0;const sectors=types.map((t,i)=>{const end=pos+(r.types[t]||0)/(r.count||1)*100,part=palette[i]+" "+pos+"% "+end+"%";pos=end;return part;}).join(",");
   const legend=types.map((t,i)=>'<div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:'+palette[i]+'"></span><span style="flex:1">'+t+'</span><b>'+(r.types[t]||0)+'</b></div>').join("");
   const stat=(label,value,color,max)=>'<div style="margin:7px 0"><div style="display:flex;justify-content:space-between"><span>'+label+'</span><b>'+value+'</b></div><div style="height:8px;background:#39354a;border-radius:9px"><div style="height:100%;width:'+Math.min(100,value/max*100)+'%;background:'+color+';border-radius:9px"></div></div></div>';
   const max=Math.max(3500,r.avgAtk,r.avgDef);
   const t=terrain?'<p><b>'+clean(terrain.name)+'</b> · '+terrain.positive+' favorisés / '+terrain.neutral+' neutres / '+terrain.negative+' pénalisés</p><p>ATQ '+(terrain.avgAtk>=0?"+":"")+terrain.avgAtk+' · DEF '+(terrain.avgDef>=0?"+":"")+terrain.avgDef+' en moyenne par monstre (effet de base).</p>':"";
   return '<section class="v131-deck-row"><h3>Composition du deck</h3><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div role="img" aria-label="Répartition des '+r.count+' cartes" style="width:clamp(92px,28vw,150px);aspect-ratio:1;border-radius:50%;background:conic-gradient('+sectors+');display:grid;place-items:center"><div style="width:65%;aspect-ratio:1;border-radius:50%;background:#151525;display:grid;place-content:center;text-align:center"><b style="font-size:23px">'+r.count+'</b><small>cartes</small></div></div><div style="flex:1;min-width:125px;font-size:13px">'+legend+'</div></div>'+stat("ATQ moyenne",r.avgAtk,"#e89977",max)+stat("DEF moyenne",r.avgDef,"#8bbaf0",max)+'<p><b>'+r.recipes.length+'</b> fusions connues réalisables · '+r.openingMonsterProbability+' % de chances de tirer au moins un monstre en main initiale.</p>'+t+'</section>';
 }
 function autoOpen(seedSlot=null){
   if(guarded())return;
   const b=book(),seed=Number.isInteger(seedSlot)&&b.slots[seedSlot]?b.slots[seedSlot]:null;
   draft=null;settings={profile:"balanced",terrainId:"",minimum:"",family:"",required:[],excluded:[],quotas:[20,20,10],fusionMode:"none",seed:seed?seed.cards.slice():[],variant:0,seedName:seed?.name||""};autoForm();
 }
 function autoForm(message=""){
   if(guarded()||!settings)return;
   const opts=Object.entries({balanced:"Équilibré",atk:"ATQ maximale",def:"DEF maximale",offensive:"Offensif",defensive:"Défensif",fusion:"Fusions maximales",survival:"Survie et contrôle",versatile:"Polyvalent",terrain:"Optimisé pour un terrain",custom:"Personnalisé"}).map(([k,v])=>'<option value="'+k+'" '+(settings.profile===k?"selected":"")+'>'+clean(v)+'</option>').join("");
   const terrains=terrainIds.map(id=>{const s=status(id);return '<option value="'+id+'" '+(!s.unlocked?"disabled ":"")+(settings.terrainId===id?"selected":"")+'>'+clean(cards[id].name)+' — '+(s.unlocked?"Débloqué":"Verrouillé : "+s.losses+"/10 défaites")+'</option>';}).join("");
   const progress=terrainIds.map(id=>{const s=status(id);return '<div style="margin:5px 0"><b>'+clean(cards[id].name)+'</b><small style="display:block">'+(s.unlocked?"Débloqué":Math.min(10,s.losses)+"/10 défaites ou 1 victoire")+'</small><progress style="width:100%" max="10" value="'+(s.unlocked?10:Math.min(10,s.losses))+'"></progress></div>';}).join("");
   const ownedIds=Object.keys(save.owned).filter(id=>save.owned[id]>0&&cards[id]).sort((a,b)=>cards[a].name.localeCompare(cards[b].name,"fr"));
   const req=ownedIds.map(id=>'<option value="'+clean(id)+'" '+(settings.required.includes(id)?"selected":"")+'>'+clean(cards[id].name)+'</option>').join("");
   const families=FAMILIES.map((f,i)=>'<option value="'+i+'" '+(String(settings.family)===String(i)?"selected":"")+'>'+clean(f[0])+'</option>').join("");
   const excludes=Object.entries(typeLabels).map(([k,v])=>'<label style="display:inline-block;margin:4px 8px 4px 0"><input type="checkbox" name="autoExclude" value="'+k+'" '+(settings.excluded.includes(k)?"checked":"")+'> '+v+'</label>').join("");
   const labels=["Attaque","Défense","Soutien stratégique"],colors=["#e9a079","#91baf0","#7fc6a2"],descs=["Monstres sélectionnés pour leur ATQ élevée.","Monstres sélectionnés pour leur DEF élevée.","Magies, pièges, équipements et autres soutiens."];
   const sliders=labels.map((n,i)=>'<section style="margin:10px 0"><label for="forgeSlider'+i+'" style="display:flex;justify-content:space-between"><b>'+n+'</b><strong id="forgeValue'+i+'" style="color:'+colors[i]+'">'+(settings.quotas[i]*2)+' %</strong></label><input id="forgeSlider'+i+'" aria-label="'+n+'" type="range" min="0" max="50" step="1" value="'+settings.quotas[i]+'" style="width:100%;height:28px;accent-color:'+colors[i]+';touch-action:pan-y" oninput="v131ForgeSlider('+i+',this.value)"><small><b id="forgeCount'+i+'">'+settings.quotas[i]+' cartes</b> · '+descs[i]+'</small></section>').join("");
   const fusion=["none","balanced","max"].map((k,i)=>'<label style="display:block;margin:8px 0"><input type="radio" name="forgeFusion" value="'+k+'" '+(settings.fusionMode===k?"checked":"")+' onchange="v131ForgeFusion(this.value)"> '+["Puissance maximale","Compromis puissance / fusions","Maximum de fusions connues"][i]+'</label>').join("");
   const presets=Object.entries({atk:"ATQ maximale",def:"DEF maximale",offensive:"Offensif",defensive:"Défensif",balanced:"Équilibré",versatile:"Polyvalent"}).map(([k,n])=>'<button type="button" onclick="v131ForgeQuick(\''+k+'\')">'+n+'</button>').join("");
   showModal('<div class="v131-decks" id="forgeDecks"><h2>Forge des decks V4</h2><p>50 cartes · Ta collection'+(settings.seedName?' · Optimiser '+clean(settings.seedName):'')+'</p>'+(message?'<p role="alert">'+clean(message)+'</p>':'')+'<section class="v131-deck-row"><b>Composition réelle du deck</b><small>Les pourcentages correspondent au nombre de cartes sur 50 : 80 % = 40 cartes. ATQ + DEF + soutien = 100 %. Une carte occupe une seule place, même si elle est forte en ATQ et DEF.</small></section><label>Stratégie prédéfinie <select id="autoProfile" style="width:100%" onchange="v131AutoChange()">'+opts+'</select></label>'+sliders+'<section class="v131-deck-row"><h3>Composition recherchée</h3><div id="forgeQuotaGraph" style="display:flex;align-items:center;gap:12px">'+quotaGraph(settings.quotas)+'</div><small>50/50 cartes · 100 %</small></section><div class="v131-deck-actions">'+presets+'</div><section class="v131-deck-row"><h3>Optimisation complémentaire</h3>'+fusion+'<small>La puissance maximale ne sacrifie aucune statistique pour les fusions. Les autres modes favorisent les recettes déjà découvertes.</small></section><section class="v131-deck-row"><label>Terrain de prédilection <select id="autoTerrain" style="width:100%" onchange="v131ForgeTerrain()"><option value="">Aucun terrain spécifique</option>'+terrains+'</select></label><small>Déblocage : 1 victoire ou 10 défaites cumulées contre l’apprenti et le maître. Les bonus et malus du terrain choisi sont pris en compte ; une carte Terrain nécessite une place de soutien.</small><details><summary>Progression des déblocages</summary>'+progress+'</details></section><details><summary>Paramètres avancés</summary><label>Minimum de monstres <input id="autoMinimum" type="number" min="0" max="50" value="'+clean(settings.minimum)+'"></label><label>Famille privilégiée <select id="autoFamily"><option value="">Toutes</option>'+families+'</select></label><label>Cartes imposées (1 exemplaire par sélection) <select id="autoRequired" multiple size="5" style="width:100%">'+req+'</select></label><div>Exclure : '+excludes+'</div></details><section class="v131-deck-row"><small>Stratégie recherchée</small><strong id="forgeSummary">'+clean(forgeSummary())+'</strong></section><button class="primary" onclick="v131AutoGenerate()">Générer mon deck</button><button onclick="v131ForgeReset()">Réinitialiser</button><button onclick="openV131Decks()">Retour</button></div>');
 }
 function quotaGraph(q){
   const a=q[0]*2,b=(q[0]+q[1])*2,cs=["#e9a079","#91baf0","#7fc6a2"];
   return '<div role="img" aria-label="Composition : '+q.join(" / ")+'" style="width:clamp(85px,27vw,140px);aspect-ratio:1;border-radius:50%;background:conic-gradient('+cs[0]+' 0% '+a+'%,'+cs[1]+' '+a+'% '+b+'%,'+cs[2]+' '+b+'% 100%);display:grid;place-items:center"><div style="width:65%;aspect-ratio:1;border-radius:50%;background:#151525;display:grid;place-content:center;text-align:center"><b>50</b><small>cartes</small></div></div><div style="flex:1;min-width:0">'+["Attaque","Défense","Soutien"].map((n,i)=>'<div style="display:flex;justify-content:space-between;gap:6px;color:'+cs[i]+'"><span>'+n+'</span><b>'+q[i]+'</b></div>').join("")+'</div>';
 }
 function forgeSummary(){
   const [a,d,s]=settings.quotas;
   return (a>d?"Deck offensif":d>a?"Deck défensif":"Deck équilibré")+" · "+a+" ATQ / "+d+" DEF / "+s+" soutien"+(settings.terrainId?" · "+cards[settings.terrainId]?.name:"");
 }
 function forgeSlider(i,value){
   if(guarded()||!settings||!Number.isInteger(i)||i<0||i>2)return;
   const n=Math.max(0,Math.min(50,Math.round(Number(value))));if(!Number.isFinite(n))return;
   const q=settings.quotas;
   if(i===0){q[0]=n;q[2]=Math.min(q[2],50-n);q[1]=50-q[0]-q[2];}
   else if(i===1){q[1]=n;q[2]=Math.min(q[2],50-n);q[0]=50-q[1]-q[2];}
   else{q[2]=n;q[0]=Math.min(q[0],50-n);q[1]=50-q[0]-q[2];}
   settings.profile="custom";const el=id=>document.getElementById(id);el("autoProfile").value="custom";
   for(let j=0;j<3;j++){el("forgeSlider"+j).value=q[j];el("forgeValue"+j).textContent=(q[j]*2)+" %";el("forgeCount"+j).textContent=q[j]+" cartes";}
   el("forgeQuotaGraph").innerHTML=quotaGraph(q);el("forgeSummary").textContent=forgeSummary();
 }
 function forgeFusion(value){if(guarded()||!settings||!["none","balanced","max"].includes(value))return;settings.fusionMode=value;settings.profile="custom";document.getElementById("autoProfile").value="custom";}
 function forgeQuick(profile){if(guarded()||!settings||!auto.quotaPresets[profile])return;readSettings();settings.profile=profile;const p=auto.quotaPresets[profile];settings.quotas=p.slice(0,3);settings.fusionMode=p[3];autoForm();}
 function forgePreset(){if(guarded()||!settings)return;const profile=document.getElementById("autoProfile").value;if(profile==="custom"){readSettings();return;}forgeQuick(profile);}
 function forgeTerrain(){
   if(guarded()||!settings)return;
   const id=document.getElementById("autoTerrain").value;
   if(id&&(!terrainIds.includes(id)||!status(id).unlocked)){document.getElementById("autoTerrain").value="";settings.terrainId="";}else settings.terrainId=id;
   document.getElementById("forgeSummary").textContent=forgeSummary();
 }
 function forgeReset(){
   if(guarded()||!settings)return;
   readSettings();settings.profile="balanced";settings.quotas=[20,20,10];settings.fusionMode="none";settings.terrainId="";autoForm();

 }
 function readSettings(){
   if(!settings)return;const el=id=>document.getElementById(id);
   if(el("autoProfile"))settings.profile=el("autoProfile").value;
   if(el("autoTerrain"))settings.terrainId=el("autoTerrain").value;
   if(el("autoMinimum"))settings.minimum=el("autoMinimum").value;
   if(el("autoFamily"))settings.family=el("autoFamily").value;
   if(el("autoRequired"))settings.required=Array.from(el("autoRequired").selectedOptions).map(x=>x.value);
   settings.excluded=Array.from(document.querySelectorAll('input[name="autoExclude"]:checked')).map(x=>x.value);
   const mode=document.querySelector('input[name="forgeFusion"]:checked');if(mode)settings.fusionMode=mode.value;
 }
 function autoGenerate(regenerate=false){
   if(guarded()||!settings)return;
   try{
     if(!regenerate){readSettings();settings.variant=0;}else settings.variant++;
     if(settings.profile==="terrain"&&!settings.terrainId)throw Error("Choisis un terrain débloqué.");
     if(settings.terrainId&&(!terrainIds.includes(settings.terrainId)||!status(settings.terrainId).unlocked))throw Error("Ce terrain n’est pas débloqué.");
     if(settings.minimum!==""&&(!Number.isInteger(Number(settings.minimum))||Number(settings.minimum)<0||Number(settings.minimum)>50))throw Error("Minimum de monstres : entier entre 0 et 50.");
     const cat=catalogue(),result=auto.generateQuota({catalog:cat,owned:save.owned,limit:limitRC2,validate:next=>manager.validCards(next,save.owned),recipes:activeRecipes123(),...settings,minimum:settings.minimum===""?null:Number(settings.minimum),family:settings.family===""?null:settings.family});
     draft={cards:result.cards,slots:result.slots,name:settings.terrainId?"Deck · "+cards[settings.terrainId].name:"Deck · "+(auto.profiles[settings.profile]||forgeSummary().split(" · ")[0])};preview();
   }catch(e){draft=null;autoForm(e.message);}
 }
 const forgeStyle=document.createElement("style");forgeStyle.textContent=".forgeCardGrid .card{width:100%;max-width:none;min-width:0;margin:0;box-sizing:border-box}.forgeCardGrid .cardname{white-space:normal;overflow-wrap:anywhere;font-size:clamp(10px,2.7vw,13px)}.forgeCardGrid .numbers{font-size:clamp(9px,2.3vw,12px);white-space:normal}.forgeCardGrid .kind{overflow-wrap:anywhere}.forgeCardGrid .art{width:100%;object-fit:cover}";document.head.appendChild(forgeStyle);
 const forgeGridStyle="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr));gap:9px;margin:9px 0;align-items:start";
 function forgeTile(id,n,replacement){
   const c=cards[id];if(!c)return "";
   const safe=clean(id),action=replacement?"v131ForgeChoose":"v131ForgeInspect";
   return '<article data-forge-card="'+safe+'" style="min-width:0;display:grid;gap:4px;padding:4px;border:1px solid #756344;border-radius:8px;background:#151525"><button type="button" aria-label="'+clean((replacement?"Choisir ":"Agrandir ")+c.name)+'" onclick="'+action+'(\''+safe+'\')" style="width:100%;min-width:0;display:block;padding:0;border:0;background:none;box-shadow:none;text-align:center">'+cardHTML(c)+'</button><small style="text-align:center;display:block;color:#ffdf9a">'+(replacement?"En réserve : "+n:"×"+n+" dans le deck")+'</small>'+(replacement?'':'<button type="button" aria-label="'+clean("Remplacer "+c.name)+'" onclick="v131AutoSwap(\''+safe+'\')" style="font-size:12px;padding:7px 2px;min-height:38px">Remplacer</button>')+'</article>';
 }
 let forgeSwapState=null,forgeScroll=0;
 function rememberDraft(){
   const name=document.getElementById("autoName");
   if(name&&draft&&name.value.trim())draft.name=name.value.trim().slice(0,40);
   forgeScroll=document.querySelector("#overlay .modal")?.scrollTop||0;
 }
 function returnPreview(){
   preview();
   const modal=document.querySelector("#overlay .modal");
   if(modal)modal.scrollTop=forgeScroll;
 }
 function forgeInspect(id){
   if(guarded()||!draft||!draft.cards.includes(id)||!cards[id])return;
   rememberDraft();
   const c=cards[id];
   showModal('<div class="v131-decks"><h2>'+clean(c.name)+'</h2><div style="width:min(100%,210px);margin:auto">'+cardHTML(c)+'</div><div class="details">'+describe(id)+'</div><button onclick="v131AutoSwap(\''+clean(id)+'\')">Remplacer cette carte</button><button onclick="v131ForgeReturn()">Retour au deck</button></div>');
 }
 function forgeReplacementPage(page=0){
   if(guarded()||!draft||!forgeSwapState)return;
   const {out,opts}=forgeSwapState,c=cards[out],size=18,pages=Math.max(1,Math.ceil(opts.length/size));page=Math.max(0,Math.min(pages-1,page));forgeSwapState.page=page;
   const list=opts.slice(page*size,(page+1)*size).map(id=>forgeTile(id,Math.max(0,(save.owned[id]||0)-draft.cards.filter(x=>x===id).length),true)).join("");
   showModal('<div class="v131-decks"><h2>Remplacer '+clean(c.name)+'</h2><div style="width:min(100%,150px);margin:auto">'+cardHTML(c)+'</div><h3>Cartes compatibles</h3><small>'+opts.length+' choix · Appuie sur une carte pour voir sa fiche avant confirmation.</small><div style="display:flex;align-items:center;justify-content:space-between;gap:5px"><button '+(page===0?'disabled ':'')+'onclick="v131ForgePage('+(page-1)+')">Précédent</button><small>'+(page+1)+'/'+pages+'</small><button '+(page+1>=pages?'disabled ':'')+'onclick="v131ForgePage('+(page+1)+')">Suivant</button></div><div class="forgeCardGrid" style="'+forgeGridStyle+'">'+list+'</div>'+(!opts.length?'<p>Aucun remplacement compatible.</p>':'')+'<button onclick="v131ForgeReturn()">Retour au deck</button></div>');
 }
 function forgeChoose(id){
   if(guarded()||!draft||!forgeSwapState?.opts.includes(id)||!cards[id])return;
   const out=forgeSwapState.out,c=cards[id];
   showModal('<div class="v131-decks"><h2>'+clean(c.name)+'</h2><div style="width:min(100%,210px);margin:auto">'+cardHTML(c)+'</div><div class="details">'+describe(id)+'</div><p>Remplacer '+clean(cards[out].name)+' par cette carte ?</p><button class="primary" onclick="v131AutoApplySwap(\''+clean(out)+'\',\''+clean(id)+'\')">Confirmer le remplacement</button><button onclick="v131ForgePage('+forgeSwapState.page+')">Retour aux cartes compatibles</button></div>');
 }
 function preview(message=""){
   if(guarded()||!draft)return;
   const cat=catalogue(),r=reportFor(draft.cards,cat),terrain=settings.terrainId?{name:cat[settings.terrainId].name,...auto.terrainProfile(cat[settings.terrainId],draft.cards.map(id=>cat[id]).filter(c=>c.type==="monster"))}:null;
   const counts=new Map();for(const id of draft.cards)counts.set(id,(counts.get(id)||0)+1);
   const list=[...counts].sort((a,b)=>Object.keys(typeLabels).indexOf(auto.kind(cards[a[0]]))-Object.keys(typeLabels).indexOf(auto.kind(cards[b[0]]))||cards[a[0]].name.localeCompare(cards[b[0]].name,"fr")).map(([id,n])=>forgeTile(id,n,false)).join("");
   const full=book().slots.every(Boolean);
   showModal('<div class="v131-decks"><h2>'+clean(draft.name)+'</h2><p>'+r.count+'/50 cartes · '+(r.legal?"Prêt à jouer":"Invalide")+'</p>'+(message?'<p role="status">'+clean(message)+'</p>':'')+graph(r,terrain)+'<section class="v131-deck-row"><h3>Répartition des places</h3><div style="display:flex;gap:10px;align-items:center">'+quotaGraph(settings.quotas)+'</div><small>ATQ et DEF désignent le critère de sélection, pas une famille de cartes.'+(settings.terrainId&&!draft.cards.includes(settings.terrainId)?" Terrain choisi non présent dans le deck : optimisation de ses affinités uniquement.":"")+'</small></section><section><h3>Cartes du deck · '+r.count+'/50</h3><small>Appuie sur une carte pour l’agrandir. Les exemplaires identiques sont regroupés.</small><div class="forgeCardGrid" style="'+forgeGridStyle+'">'+list+'</div></section><label>Nom du deck <input id="autoName" maxlength="40" value="'+clean(draft.name)+'"></label>'+(full?'<p>Les 5 emplacements sont occupés. Libère un emplacement pour enregistrer.</p>':'')+'<button class="primary" '+(full||!r.legal?"disabled ":"")+'onclick="v131AutoSave()">Enregistrer le nouveau deck</button><button onclick="v131AutoGenerate(true)">Régénérer</button><button onclick="v131AutoForm()">Modifier les critères</button><button onclick="openV131Decks()">Annuler</button></div>');
 }
 function swap(out){
   if(guarded()||!draft||!draft.cards.includes(out))return;
   const current=draft.cards.slice(),i=current.indexOf(out);
   if(settings.required.includes(out)&&current.filter(x=>x===out).length===1){preview("Cette carte est imposée par tes critères.");return;}
   const cat=catalogue(),opts=Object.keys(save.owned).filter(id=>id!==out&&cat[id]&&(cat[id].type==="monster")===(cat[out].type==="monster")&&!settings.excluded.includes(auto.kind(cat[id]))&&manager.validCards(current.map((x,j)=>j===i?id:x),save.owned)).sort((a,b)=>cards[a].name.localeCompare(cards[b].name,"fr"));
   if(document.getElementById("autoName"))rememberDraft();
   forgeSwapState={out,opts,page:0};forgeReplacementPage(0);
 }
 function applySwap(out,chosen){
   if(guarded()||!draft)return;
   const id=chosen,i=draft.cards.indexOf(out);
   if(!forgeSwapState||forgeSwapState.out!==out||!forgeSwapState.opts.includes(id))return;
   if(i<0||!id||!cards[id])return preview("Remplacement impossible.");
   if(settings.required.includes(out)&&draft.cards.filter(x=>x===out).length===1)return preview("Carte imposée.");
   const next=draft.cards.slice();next[i]=id;
   if((cards[id].type==="monster")!==(cards[out].type==="monster")||!manager.validCards(next,save.owned)||next.filter(x=>cards[x].type==="monster").length<Number(settings.minimum||0)||settings.excluded.includes(auto.kind(cards[id])))return preview("Remplacement incompatible.");
   draft.cards=next;forgeSwapState=null;returnPreview();
 }
 function autoSave(){
   if(guarded()||!draft||!settings)return;
   try{
     if(settings.terrainId&&!status(settings.terrainId).unlocked)throw Error("Terrain verrouillé.");
     if(draft.cards.length!==50||!manager.validCards(draft.cards,save.owned))throw Error("Deck invalide.");
     const name=document.getElementById("autoName")?.value.trim()||draft.name;
     commit({type:"import",data:{format:"astralys-deck-v1",name,cards:draft.cards}});draft=null;settings=null;open("Nouveau deck enregistré. Le deck actif reste inchangé.");
   }catch(e){preview(e.message);}
 }
 function compare(){
   if(guarded())return;
   const b=book(),slots=b.slots.map((x,i)=>x?'<option value="'+i+'">'+clean(x.name)+'</option>':"").join("");
   if(b.slots.filter(Boolean).length<2){open("Crée au moins deux decks pour les comparer.");return;}
   showModal('<div class="v131-decks"><h2>Comparer deux decks</h2><label>Deck A <select id="compareA">'+slots+'</select></label><label>Deck B <select id="compareB">'+slots+'</select></label><button onclick="v131CompareShow()">Comparer</button><button onclick="openV131Decks()">Retour</button></div>');
   document.getElementById("compareB").selectedIndex=1;
 }
 function compareShow(){
   if(guarded())return;
   const b=book(),a=b.slots[Number(document.getElementById("compareA")?.value)],z=b.slots[Number(document.getElementById("compareB")?.value)];if(!a||!z)return compare();
   showModal('<div class="v131-decks"><h2>Comparaison des decks</h2><h3>'+clean(a.name)+'</h3>'+graph(reportFor(a.cards))+'<h3>'+clean(z.name)+'</h3>'+graph(reportFor(z.cards))+'<button onclick="v131Compare()">Autre comparaison</button><button onclick="openV131Decks()">Retour</button></div>');
 }
 Object.assign(globalThis,{v131AutoOpen:autoOpen,v131AutoForm:()=>autoForm(),v131AutoChange:forgePreset,v131ForgeQuick:forgeQuick,v131ForgeFusion:forgeFusion,v131ForgeSlider:forgeSlider,v131ForgeTerrain:forgeTerrain,v131ForgeReset:forgeReset,v131AutoGenerate:autoGenerate,v131AutoPreview:preview,v131AutoSwap:swap,v131ForgeInspect:forgeInspect,v131ForgeReturn:returnPreview,v131ForgeChoose:forgeChoose,v131ForgePage:forgeReplacementPage,v131AutoApplySwap:applySwap,v131AutoSave:autoSave,v131Compare:compare,v131CompareShow:compareShow,v131TerrainUnlock:status});
 function analyze(slot){
   if(guarded())return;
   try{
     const d=book().slots[slot];if(!d)throw Error("Deck introuvable");
     const publicCatalog=Object.create(null);
     function add(id){const c=cards[id];if(c)publicCatalog[id]={name:c.name,type:c.type,effect:c.effect,atk:c.atk,def:c.def,stars:c.stars,family:FAMILIES[c.f]?.[0],familyId:c.f,good:c.good,bad:c.bad,a:c.a,d:c.d,pa:c.pa,pd:c.pd};}
     for(const id of d.cards)add(id);
     for(const [id,count] of Object.entries(save.owned))if(count>0)add(id);
     const recipes=activeRecipes123().filter(([k])=>k.split("|").every(id=>d.cards.includes(id)));
     for(const [,id] of recipes)add(id);
     const report=AstralysDeckAnalyzer.analyze(d.cards,publicCatalog,recipes,manager.validCards(d.cards,save.owned),{owned:save.owned,validate:next=>manager.validCards(next,save.owned),rituals:Object.values({...RITUALS,...NEW_RITUALS10})});
     const list=obj=>Object.entries(obj).map(([k,v])=>'<li>'+clean(k)+' : '+v+'</li>').join("");
     showModal('<div class="v131-decks"><h2>Analyse · '+clean(d.name)+'</h2><p>'+report.count+'/50 cartes · '+(report.legal?"Prêt à jouer":"Incomplet ou invalide")+'</p>'+
      graph(report)+'<div class="v131-deck-row"><strong>Monstres : '+report.monsters+'</strong><p>ATK moyenne : '+report.avgAtk+' · DEF moyenne : '+report.avgDef+'</p><p>Probabilité d’au moins un monstre dans les cinq premières cartes : '+report.openingMonsterProbability+' %</p></div>'+
      '<h3>Régularité des tirages</h3><p>Sur '+report.draw.draw+' cartes : aucun monstre '+report.draw.zero+' % · un monstre '+report.draw.one+' % · au moins deux '+report.draw.twoPlus+' %.</p><small>Probabilités exactes sans remise, arrondies. Ne prédit pas les cartes en jeu.</small>'+
      '<h3>Composition et polyvalence</h3><p>'+report.distinct+' références distinctes · '+report.diversity+' familles · '+report.pactCount+'/5 Pactes · '+report.equipment+' équipements.</p><ul>'+list(report.types)+'</ul><h3>Familles</h3><ul>'+list(report.families)+'</ul>'+
      '<h3>Affinités des terrains du deck</h3>'+(report.terrains.map(t=>'<div class="v131-deck-row"><strong>'+clean(t.name)+' · '+t.copies+' exemplaire(s)</strong><small>Favorisés : '+t.positive+' · pénalisés : '+t.negative+' · neutres : '+t.neutral+'</small><small>Bonus moyen théorique sur tes monstres : ATK '+t.avgAtk+' / DEF '+t.avgDef+'</small></div>').join("")||'<p>Aucune carte Terrain.</p>')+
      '<small>Effets de base sur les deux camps ; sans tenir compte des autres effets ni de la composition adverse.</small>'+
      '<h3>Sacrifices</h3><p>Probabilité d’au moins deux monstres en main initiale : '+report.draw.twoPlus+' %. Les sacrifices dépendent ensuite des monstres admissibles sur le terrain.</p><ul>'+report.sacrificeCosts.map(r=>'<li>'+clean(r.name)+' : '+r.cost+' monstre(s) · '+(r.minimumCards?'effectif du deck suffisant':'effectif du deck insuffisant')+'</li>').join("")+'</ul>'+
      '<h3>Remplacements possibles</h3>'+(report.suggestions.map(r=>'<div class="v131-deck-row"><strong>'+clean(r.goal)+'</strong><p>Retirer '+clean(r.remove)+' → ajouter '+clean(r.add)+'</p><small>Gain brut : +'+r.gain+(r.goal==="Régularité du tirage"?' monstre':' sur la caractéristique de base')+'</small></div>').join("")||'<p>Aucun remplacement simple trouvé pour ces critères.</p>')+'<small>Cartes possédées seulement. Suggestions indépendantes, non cumulatives, sans modification automatique ni garantie de victoire ; vérifier les effets et recettes connues avant tout remplacement.</small>'+
      '<h3>Recettes connues réalisables : '+report.recipes.length+'</h3><ul>'+report.recipes.map(r=>'<li>'+r.ingredients.map(clean).join(" + ")+' → '+clean(r.result)+'</li>').join("")+'</ul>'+
      '<h3>Conseils</h3><ul>'+report.advice.map(t=>'<li>'+clean(t)+'</li>').join("")+'</ul><p><small>Indicateurs descriptifs, pas une prédiction de victoire.</small></p><button onclick="openV131Decks()">Retour aux decks</button></div>');
   }catch(e){open("Analyse indisponible.");}
 }
 const oldCollection=collection;
 collection=function(...args){
   const h=oldCollection.apply(this,args);
   if(pendingMigrationB1)return h;
   let name="Registre à vérifier";
   try{name=book().slots[book().active].name;}catch(_){}
   return '<section class="panel v131-deck-toolbar"><strong>Deck actif : '+clean(name)+'</strong><button onclick="openV131Decks()">Mes decks (5)</button></section>'+h;
 };
 Object.assign(globalThis,{openV131Decks:open,v131DeckAction:action,v131ExportDeck:exportDeck,v131ImportDeck:importDeck,v131Analyze:analyze,v131DeckManager:manager});
 if(!pendingMigrationB1){
   try{save[field]=book();persist();render();}catch(e){console.warn("V13.1: deck migration requires recovery",e);}
 }
})();
