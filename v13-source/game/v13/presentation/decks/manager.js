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
    '<button onclick="v131Analyze('+i+')">Analyser</button><button onclick="v131DeckAction(\'rename\','+i+')">Renommer</button><button '+(occupied===5?'disabled ':'')+'onclick="v131DeckAction(\'duplicate\','+i+')">Dupliquer</button><button onclick="v131ExportDeck('+i+')">Exporter</button><button '+(b.active===i?'disabled ':'')+'onclick="v131DeckAction(\'delete\','+i+')">Supprimer</button></div></article>':
    '<article class="v131-deck-row"><small>Emplacement '+(i+1)+' disponible</small></article>').join("");
   showModal('<div class="v131-decks"><h2>Mes decks · '+occupied+'/5</h2><p>Un seul deck actif. Les exemplaires peuvent être réutilisés dans les autres decks.</p>'+
    (message?'<p role="status">'+clean(message)+'</p>':'')+rows+
    '<div class="v131-deck-actions"><button '+(occupied===5?'disabled ':'')+'onclick="v131DeckAction(\'create\')">Nouveau deck</button><button '+(occupied===5?'disabled ':'')+'onclick="document.getElementById(\'v131-deck-import\').click()">Importer un deck</button><button onclick="closeModal()">Fermer</button></div>'+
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
      '<div class="v131-deck-row"><strong>Monstres : '+report.monsters+'</strong><p>ATK moyenne : '+report.avgAtk+' · DEF moyenne : '+report.avgDef+'</p><p>Probabilité d’au moins un monstre dans les cinq premières cartes : '+report.openingMonsterProbability+' %</p></div>'+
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
