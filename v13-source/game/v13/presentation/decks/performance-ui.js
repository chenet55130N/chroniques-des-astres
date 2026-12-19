/* Observes accepted player actions and reads real card data. No gameplay mutations
   except attaching optional analytics metadata to the existing resumable checkpoint. */
(function(){
 "use strict";
 const A=AstralysDeckPerformance,B=AstralysDeckAnalyzer;
 const KEY="v13phase1_astralys_alpha5_v1:deck-performance-v1",PROGRESS="v13phase1_astralys_alpha5_v1",FIELD="deckAnalyticsV1";
 let unavailable=false,serial=0,depth=0,pending=null;
 const read=()=>{try{return A.normalize(JSON.parse(localStorage.getItem(KEY)||"[]"));}catch(_){unavailable=true;return [];}};
 const write=(row)=>{try{const next=A.append(read(),row);localStorage.setItem(KEY,JSON.stringify(next));unavailable=false;}catch(_){unavailable=true;}};
 const eligible=g=>g&&!g.pr12&&!g.trialV14&&!g.post11&&!g.final11;
 const session=g=>eligible(g)&&A.validSession(g[FIELD])?g[FIELD]:null;
 const bump=(s,id,k,n=1)=>A.bump(s,id,k,n);
 const attempt=fn=>{try{return fn();}catch(e){console.warn("Astralys: mesure du deck indisponible",e);}};
 const token=()=>globalThis.crypto?.randomUUID?.()||("deck-"+Date.now()+"-"+Math.round(globalThis.performance?.now?.()||0)+"-"+(++serial));
 const whyCode=why=>/abandon/i.test(String(why))?"abandon":/deck|pioche/i.test(String(why))?"deck":/points de vie|PV/i.test(String(why))?"pv":"other";
 const snapshot=g=>({p:g.p.hp,e:g.e.hp,units:g.e.mon.slice(),hand:g.p.hand.slice(),deck:g.p.deck.slice()});
 const measure=(s,id,g,b)=>{if(!s||!b)return;bump(s,id,"damage",Math.max(0,b.e-g.e.hp));bump(s,id,"heal",Math.max(0,g.p.hp-b.p));bump(s,id,"eliminated",b.units.filter((m,i)=>m&&!g.e.mon[i]).length);};
 function flush(){
   if(depth||!pending)return;
   const {g,why}=pending;pending=null;
   attempt(()=>{
     const s=session(g);if(!s||!g.over)return;
     // Only consider a settled result whose canonical progress was persisted.
     const durable=JSON.parse(localStorage.getItem(PROGRESS)||"null");
     if(!durable||durable.wins!==save.wins||durable.losses!==save.losses)return;
     const row=A.result(s,!!g.won,g.turn,whyCode(why),Date.now());if(row)write(row);
   });
 }
 function wrap(fn,before,after){return function(...args){
   const g=game,s=session(g);let b,result;depth++;
   try{if(s&&before)b=attempt(()=>before(g,s,args));result=fn.apply(this,args);if(s&&after)attempt(()=>after(g,s,args,b,result));return result;}
   finally{depth--;flush();}
 };}
 const begin=begin11;
 begin11=function(d,deck,enemy,free,post=null){
   const previous=game,r=begin.apply(this,arguments),g=game;
   attempt(()=>{
     if(g===previous||!eligible(g)||g.over||!A.validDeck(deck)||!A.validDeck(save.deck)||A.fingerprint(deck)!==A.fingerprint(save.deck))return;
     if(!A.validDeck([...g.p.deck,...g.p.hand])||A.fingerprint([...g.p.deck,...g.p.hand])!==A.fingerprint(deck))return;
     const registry=book();
     const s=A.create(token(),deck,free?"free":"campaign",d.id,Date.now(),registry.active,registry.slots[registry.active].name);
     if(s){g[FIELD]=s;for(const id of g.p.hand)bump(s,id,"draw");}
   });
   return r;
 };
 draw=wrap(draw,(g,s,args)=>args[0]==="p"?g.p.deck.slice():null,(g,s,args,b)=>{if(b)for(const id of A.removed(b,g.p.deck))bump(s,id,"draw");});
 // Hand removals on successful placement include ingredients and incompatible cards
 // committed to a combination. A manual discard is deliberately not a use.
 const handBefore=g=>g.p.hand.slice(),handAfter=(g,s,args,b)=>{if(b)for(const id of A.removed(b,g.p.hand))bump(s,id,"use");};
 commitCore=wrap(commitCore,handBefore,handAfter);
 AstralysFieldFusion.commit=wrap(AstralysFieldFusion.commit,handBefore,handAfter);
 AstralysFieldFusion.place=wrap(AstralysFieldFusion.place,handBefore,handAfter);
 commitEquip8=wrap(commitEquip8,handBefore,handAfter);
 recordSteps=wrap(recordSteps,null,(g,s,args)=>{if(args[0]===g.p&&Array.isArray(args[1]))for(const x of args[1])if(x.kind==="fusion"){bump(s,x.a,"fusion");bump(s,x.b,"fusion");}});
 cast=wrap(cast,(g,s,args)=>args[0]==="p"?snapshot(g):null,(g,s,args,b)=>{if(b)measure(s,args[1],g,b);});
 applyPact10=wrap(applyPact10,(g,s,args)=>args[0]==="p"?snapshot(g):null,(g,s,args,b,ok)=>{if(b&&ok){handAfter(g,s,args,b.hand);measure(s,args[1],g,b);}});
 // Capture resolved attacks, and credit an actual responding trap only when removed
 // from the player support row. No simulated outcomes or guessed damage.
 battle=wrap(battle,(g,s,args)=>({snap:snapshot(g),attacker:g.p.mon[args[1]]?.id,defender:g.p.mon[args[2]]?.id,sup:g.p.sup.slice()}),(g,s,args,b,ok)=>{
   if(!b||!ok)return;
   if(args[0]==="p"){measure(s,b.attacker,g,b.snap);return;}
   const prior=b.sup.filter(Boolean),after=g.p.sup.filter(Boolean),used=A.removed(prior,after).find(id=>cards[id]?.type==="trap");
   if(used)measure(s,used,g,b.snap);
   else if(b.defender)measure(s,b.defender,g,b.snap);
 });
 function finishing(fn){return function(w,why){
   const g=game,s=session(g),over=g?.over;depth++;
   try{const r=fn.apply(this,arguments);if(s&&g===game&&!over&&g.over&&!pending)pending={g,why};return r;}
   finally{depth--;flush();}
 };}
 finish=finishing(finish);result11=finishing(result11);
 // UI uses the canonical registry and original checked replacement transaction.
 const escHtml=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=x=>Number(x).toLocaleString("fr-FR"),pc=x=>x===null?"—":fmt(x)+" %";
 const pct=(n,d)=>d?Math.round(n/d*100):0;
 const book=()=>v131DeckManager.sync(save.decksV13,save.deck,save.owned);
 const cat=()=>Object.fromEntries(Object.entries(cards).map(([id,c])=>[id,{...c,familyId:c.f,family:FAMILIES[c.f]?.[0]}]));
 const report=(d,c=cat())=>B.analyze(d,c,activeRecipes123(),v131DeckManager.validCards(d,save.owned));
 const can=()=>!pendingMigrationB1&&!(game&&!game.over);
 const kind=c=>c.type==="monster"?"Monstre":c.type==="pact"?"Pacte":c.type==="relic"?"Relique":c.type==="trap"?"Piège":c.effect==="equip"?"Équipement":c.effect==="terrain"?"Terrain":"Magie";
 const palette=["#d9b66d","#659bdc","#b481d5","#67bca4","#83ad6b","#d68a74","#c6b6ed"],types=["Monstre","Magie","Équipement","Piège","Terrain","Pacte","Relique"];
 let slot=0,tab="composition",mode="all",recent=0,opp="all",sort="use",type="all",preview=null;
 const state=()=>book().slots[slot],btn=(text,action,cls="")=>'<button type="button" class="'+cls+'" onclick="'+action+'">'+escHtml(text)+'</button>';
 const stat=(l,v,d="",cls="")=>'<div class="dpa-stat"><small>'+escHtml(l)+'</small><b class="'+cls+'">'+escHtml(v)+'</b><small>'+escHtml(d)+'</small></div>';
 const panel=(name,body)=>'<section class="dpa-panel"><h3>'+escHtml(name)+'</h3>'+body+'</section>';
 const note=t=>'<p class="dpa-note">'+escHtml(t)+'</p>';
 function opts(items,selected){return items.map(([id,n])=>'<option value="'+escHtml(id)+'" '+(String(id)===String(selected)?"selected":"")+'>'+escHtml(n)+'</option>').join("");}
 const select=(label,id,items,onchange,selected)=>'<label>'+escHtml(label)+'<select id="'+id+'" onchange="'+onchange+'">'+opts(items,selected)+'</select></label>';
 const rowsFor=(d,filtered=false)=>A.filter(read(),d,filtered?{mode,recent,opponent:opp}:{});
 function terrains(d,c){
   const mon=d.map(id=>c[id]).filter(x=>x?.type==="monster"),ts=Object.values(c).filter(x=>x.effect==="terrain"&&Array.isArray(x.good)&&Array.isArray(x.bad));
   const found=new Set();return ts.filter(t=>{if(found.has(t.name))return false;found.add(t.name);return true;}).map(t=>({...B.terrainProfile(t,mon),name:t.name})).concat([{name:"Neutre",positive:0,negative:0,neutral:mon.length,avgAtk:0,avgDef:0}]);
 }
 function equipment(d,c){const monsters=d.map(id=>c[id]).filter(x=>x?.type==="monster");return [...new Set(d)].filter(id=>c[id]?.effect==="equip").map(id=>({id,name:c[id].name,copies:d.filter(x=>x===id).length,fit:monsters.filter(m=>Array.isArray(c[id].f)&&c[id].f.includes(m.familyId)).length,n:monsters.length}));}
 function bars(t,n){return '<div class="dpa-track"><i style="width:'+pct(t.positive,n)+'%;background:#75c095"></i><i style="width:'+pct(t.neutral,n)+'%;background:#8c879f"></i><i style="width:'+pct(t.negative,n)+'%;background:#d9818b"></i></div>';}
 function composition(d,c,r){
   let pos=0,grad=types.map((t,i)=>{const end=pos+(r.types[t]||0)/(r.count||1)*100,p=palette[i]+" "+pos+"% "+end+"%";pos=end;return p;}).join(",");
   const legend=types.map((t,i)=>'<div class="dpa-line"><span><i class="dpa-dot" style="background:'+palette[i]+'"></i>'+t+'</span><b>'+(r.types[t]||0)+'</b></div>').join("");
   const terrainRows=terrains(d,c).map(t=>'<div class="dpa-row"><div class="dpa-line"><b>'+escHtml(t.name)+'</b><span class="'+(t.avgAtk>0?"dpa-good":t.avgAtk<0?"dpa-bad":"")+'">'+(t.avgAtk>0?"+":"")+t.avgAtk+' ATQ / '+(t.avgDef>0?"+":"")+t.avgDef+' DEF</span></div>'+bars(t,r.monsters)+'<small>'+t.positive+' favorisés · '+t.neutral+' neutres · '+t.negative+' pénalisés</small></div>').join("");
   const equipRows=equipment(d,c).map(t=>'<div class="dpa-row"><div class="dpa-line"><b>'+escHtml(t.name)+' ×'+t.copies+'</b><span>'+t.fit+'/'+t.n+' · '+pct(t.fit,t.n)+' %</span></div><div class="dpa-track"><i style="width:'+pct(t.fit,t.n)+'%;background:#e8bc78"></i></div></div>').join("");
   const recipes=r.recipes.map(x=>'<li>'+x.ingredients.map(escHtml).join(" + ")+' → '+escHtml(x.result)+'</li>').join("");
   return panel("Répartition des cartes",'<div class="dpa-donut-layout"><div class="dpa-donut" style="background:'+(r.count?"conic-gradient("+grad+")":"#40394f")+'"><div><b>'+r.count+'</b><small>cartes</small></div></div><div class="dpa-legend">'+legend+'</div></div>')+
   panel("Main initiale",'<div class="dpa-line"><span>Aucun monstre</span><b class="dpa-bad">'+r.draw.zero+' %</b></div><div class="dpa-line"><span>1 monstre</span><b>'+r.draw.one+' %</b></div><div class="dpa-line"><span>2 monstres ou plus</span><b class="dpa-good">'+r.draw.twoPlus+' %</b></div>'+note("Probabilités exactes sans remise sur "+r.draw.draw+" cartes."))
   +panel("Affinités des terrains",terrainRows+note("Bonus moyen théorique sur tes monstres : hors effets actifs et composition adverse."))
   +panel("Compatibilité des équipements",equipRows||note("Aucun équipement dans ce deck."))
   +panel("Potentiel de fusion",'<p><b>'+r.recipes.length+'</b> recettes connues réalisables.</p>'+(recipes?'<details><summary>Voir les recettes connues</summary><ul>'+recipes+'</ul></details>':"")+note("Seules les recettes déjà découvertes sont comptabilisées."))
   +panel("Polyvalence",'<p>'+r.distinct+' références · '+r.diversity+' familles · '+r.pactCount+' pactes</p><p>'+Object.entries(r.families).map(([k,v])=>escHtml(k)+": "+v).join(" · ")+'</p>');
 }
 function oppName(id){return /^[0-9]+$/.test(id)&&typeof C11!=="undefined"?((celById.get(Number(id))||A11.duels[Number(id)])?.name||("Adversaire "+(Number(id)+1))):id;}
 function performance(d,c){
   const allRows=rowsFor(d),rows=rowsFor(d,true),s=A.summary(rows,d),options=[["all","Tous les adversaires"],...[...new Set(allRows.map(r=>r.opponent))].map(id=>[id,oppName(id)])];
   const filters='<div class="dpa-filters">'+select("Mode","dpaMode",[["all","Tous les modes"],["campaign","Campagne"],["free","Duel libre"]],"dpaFilter()",mode)+select("Période","dpaRecent",[[0,"Tous les duels"],[10,"10 derniers"],[30,"30 derniers"]],"dpaFilter()",recent)+select("Adversaire","dpaOpponent",options,"dpaFilter()",opp)+'</div>';
   const result=s.total?'<div class="dpa-stats">'+stat("Taux de victoire",pc(s.rate),s.wins+" V · "+s.losses+" D","dpa-good")+stat("Durée moyenne",fmt(s.avgTurns)+" tours",s.total+" duels")+'</div><div class="dpa-resultmarks">'+rows.slice(-20).map(r=>'<span class="'+(r.won?"won":"lost")+'" title="'+escHtml(r.won?"Victoire":"Défaite")+'">'+(r.won?"V":"D")+'</span>').join("")+'</div>':note("Aucun duel enregistré pour cette composition et ces filtres.");
   const cardFilter='<div class="dpa-filters">'+select("Trier par","dpaSort",[["use","Utilisations"],["draw","Pioches"],["damage","PV infligés"],["fusion","Fusions"],["eliminated","Éliminations"],["heal","Soins"]],"dpaFilter()",sort)+select("Type","dpaType",[["all","Toutes les cartes"],...types.map(t=>[t,t])],"dpaFilter()",type)+'</div>';
   const labels={use:"engagées",draw:"pioches",damage:"PV",fusion:"fusions",eliminated:"éliminations",heal:"PV soignés"};
   const cardRows=Object.entries(s.cards).filter(([id])=>c[id]&&(type==="all"||kind(c[id])===type)).sort((a,b)=>b[1][sort]-a[1][sort]||c[a[0]].name.localeCompare(c[b[0]].name,"fr")).map(([id,v])=>'<button class="dpa-cardrow" onclick="dpaCard('+JSON.stringify(id).replace(/"/g,"&quot;")+')"><img src="'+escHtml(art(cards[id]))+'" alt="" loading="lazy"><span><b>'+escHtml(c[id].name)+'</b><small>'+kind(c[id])+' · '+d.filter(x=>x===id).length+' exemplaire(s)</small></span><strong>'+fmt(v[sort])+'<small>'+labels[sort]+' ›</small></strong></button>').join("");
   const name=state()?.name;const versions=A.revisions(read().filter(x=>x.slot===slot&&x.label===name)).slice(-12);
   const active=A.fingerprint(d),own=A.summary(allRows,d);
   const revs=versions.map((v,i)=>'<div class="dpa-row"><div class="dpa-line"><b>Composition '+(i+1)+(A.fingerprint(v.deck)===active?" · actuelle":"")+'</b><b>'+pc(v.rate)+'</b></div><div class="dpa-track"><i style="width:'+(v.rate||0)+'%;background:#e8bc78"></i></div><small>'+v.wins+' / '+v.total+' duels · '+new Date(v.first).toLocaleDateString("fr-FR")+'</small></div>').join("");
   return panel("Résultats en combat",filters+result+note("Résultats mesurés depuis cette mise à jour. Une composition différente est analysée séparément."))+
   panel("Performances des cartes",s.total?cardFilter+'<div class="dpa-cardlist">'+cardRows+'</div>'+note("Utilisations = exemplaires engagés en pose, combinaison ou pacte ; une défausse seule ne compte pas. PV et éliminations attribués aux actions observées de la carte."):note("Les statistiques individuelles apparaîtront après le premier duel terminé."))+
   panel("Évolution des compositions",(revs||note("Aucun historique de composition."))+(own.total?"":'<div class="dpa-line"><b>Composition actuelle</b><span>—</span></div>')+note("12 dernières compositions jouées sous ce nom et cet emplacement, toutes périodes. Un changement de nom conserve les statistiques par composition, mais ouvre une nouvelle série de comparaison.")+btn("Comparer deux decks","dpaCompare()","dpa-wide"))+
   panel("Causes des défaites",s.total?Object.entries({pv:"Points de vie épuisés",deck:"Deck épuisé",abandon:"Abandon",other:"Autre"}).map(([k,n])=>'<div class="dpa-line"><span>'+n+'</span><b>'+s.reasons[k]+'</b></div>').join(""):note("Aucune donnée."));
 }
 function proposal(d,c,r){
   const current=equipment(d,c),count=id=>d.filter(x=>x===id).length,mon=d.map(id=>c[id]).filter(x=>x?.type==="monster");
   let best=null;for(const out of current)for(const id of Object.keys(save.owned)){
     const inCard=c[id];if(id===out.id||!inCard||inCard.effect!=="equip"||save.owned[id]<=count(id)||!Array.isArray(inCard.f))continue;
     // Avoid suggesting lower raw bonuses or losing a known fusion.
     const old=c[out.id];if((inCard.a||0)<(old.a||0)||(inCard.d||0)<(old.d||0))continue;
     const fit=mon.filter(m=>inCard.f.includes(m.familyId)).length,gain=fit-out.fit;if(gain<=0||best&&gain<=best.gain)continue;
     const next=d.slice();next[next.indexOf(out.id)]=id;
     if(!v131DeckManager.validCards(next,save.owned))continue;
     const q=report(next,c);if(q.recipes.length<r.recipes.length)continue;
     const names=new Set(q.recipes.map(x=>JSON.stringify(x)));if(r.recipes.some(x=>!names.has(JSON.stringify(x))))continue;
     best={out:out.id,in:id,fitOld:out.fit,fitNew:fit,gain,next,oldFingerprint:A.fingerprint(d)};
   }
   return best;
 }
 function advice(d,c,r){
   const ts=terrains(d,c).sort((a,b)=>(b.avgAtk+b.avgDef)-(a.avgAtk+a.avgDef));
   const good=ts[0],poor=ts[ts.length-1],s=proposal(d,c,r);
   preview=s;
   const diagnostic='<p><b class="dpa-good">Tirage :</b> '+r.draw.twoPlus+' % de chances de piocher au moins deux monstres.</p><p><b>Équilibre :</b> '+(r.avgAtk>r.avgDef*1.25?"DEF à surveiller.":"ATQ et DEF à comparer selon ta stratégie.")+'</p>'+(r.monsters?'<p><b>Terrain favorable :</b> '+escHtml(good.name)+' · '+good.positive+' favorisés.</p><p><b>Vigilance :</b> '+escHtml(poor.name)+' · '+poor.negative+' pénalisés.</p>':"");
   const swap=s?'<div class="dpa-swap"><div><small>Retirer 1 exemplaire</small><b>'+escHtml(c[s.out].name)+'</b><small>'+s.fitOld+' monstres compatibles</small></div><div><small>Ajouter 1 exemplaire</small><b>'+escHtml(c[s.in].name)+'</b><small>'+s.fitNew+' monstres compatibles</small></div></div><p class="dpa-good">+'+s.gain+' monstres compatibles, sans réduction des bonus de base ni perte de recette connue.</p>'+btn("Prévisualiser le remplacement","dpaPreview()","primary dpa-wide"):note("Aucun remplacement d’équipement plus compatible sans perte de bonus ou de recette connue n’a été trouvé.");
   const oldSuggestions=B.analyze(d,c,activeRecipes123(),v131DeckManager.validCards(d,save.owned),{owned:save.owned,validate:next=>v131DeckManager.validCards(next,save.owned)}).suggestions;
   return panel("Diagnostic stratégique",diagnostic)+panel("Remplacement suggéré",swap+note("Une carte possédée et disponible seulement. Aucune modification sans confirmation."))+panel("Autres pistes",oldSuggestions.map(x=>'<p><b>'+escHtml(x.goal)+'</b> : '+escHtml(x.remove)+' → '+escHtml(x.add)+' (+ '+x.gain+')</p>').join("")+note("Pistes de puissance brute : à vérifier avec les effets, équipements et recettes connues."))+panel("Cartes à préserver",note("Une carte faible seule peut être un ingrédient précieux. Consulte ses participations aux fusions avant de la retirer.")+btn("Voir les statistiques de fusion","dpaTab('performance','fusion')","dpa-wide"))+panel("Comparaison",btn("Comparer deux decks","dpaCompare()","dpa-wide"));
 }
 function open(index=slot,reset=false){
   if(!can())return;try{
     if(reset||slot!==index){tab="composition";mode=opp=type="all";recent=0;sort="use";}
     slot=index;const b=book(),d=b.slots[slot];if(!d)return openV131Decks();
     const c=cat(),r=report(d.cards,c),s=A.summary(rowsFor(d.cards),d.cards);
     const tabs=[["composition","◉ Composition"],["performance","▥ Performances"],["advice","✦ Conseils"]].map(([k,n])=>btn(n,"dpaTab('"+k+"')",tab===k?"active":"")).join("");
     const body=tab==="composition"?composition(d.cards,c,r):tab==="performance"?performance(d.cards,c):advice(d.cards,c,r);
     showModal('<div class="dpa"><div class="dpa-title"><h2>Analyse du deck</h2><small>'+d.cards.length+'/50 cartes · '+(r.legal?"Prêt à jouer":"Incomplet ou invalide")+'</small></div><div class="dpa-panel dpa-deck">'+select("Deck à analyser","dpaDeck",b.slots.flatMap((x,i)=>x?[[i,x.name]]:[]),"dpaOpen(Number(this.value),true)",slot)+'</div><div class="dpa-stats">'+stat("Taux de victoire",pc(s.rate),s.total?s.wins+" V · "+s.losses+" D":"Aucun duel","dpa-good")+stat("ATQ moyenne",fmt(r.avgAtk),"Valeur de base")+stat("DEF moyenne",fmt(r.avgDef),"Valeur de base","dpa-blue")+stat("Fusions connues",r.recipes.length,"Recettes réalisables","dpa-violet")+'</div><div class="dpa-tabs">'+tabs+'</div>'+body+note("Statistiques locales indépendantes des exports de sauvegarde : "+A.MAX+" derniers duels solo admissibles sur cet appareil. Decks de prêt, combats spéciaux, multijoueur et duels antérieurs à la mise à jour non inclus. Aucun changement de difficulté.")+(unavailable?note("Stockage des statistiques indisponible sur cet appareil."):"")+btn("Retour aux decks","openV131Decks()","dpa-wide")+'</div>');
   }catch(e){console.warn("Astralys: analyse avancée",e);legacy(index);}
 }
 const legacy=globalThis.v131Analyze;
 function filter(){if(!can())return;const el=id=>document.getElementById(id)?.value;mode=el("dpaMode")||mode;recent=Number(el("dpaRecent")??recent);opp=el("dpaOpponent")||opp;sort=el("dpaSort")||sort;type=el("dpaType")||type;open();}
 function tabTo(t,k){if(!["composition","performance","advice"].includes(t))return;tab=t;if(k){sort=k;type="all";}open();}
 function cardDetail(id){
   if(!can())return;const d=state()?.cards;if(!d?.includes(id)||!cards[id])return;
   const c=cards[id],s=A.summary(rowsFor(d,true),d).cards[id];if(!s)return;
   showModal('<div class="dpa"><h2>Détail de la carte</h2><div class="dpa-detail">'+cardHTML(c)+'<strong>'+escHtml(c.name)+'</strong></div><div class="dpa-stats">'+stat("Pioches",fmt(s.draw))+stat("Utilisations",fmt(s.use),"Cartes engagées")+stat("Dégâts attribués",fmt(s.damage),"PV")+stat("Éliminations",fmt(s.eliminated))+stat("Fusions",fmt(s.fusion),"Participations","dpa-violet")+stat("Duels gagnés avec utilisation",fmt(s.winUses))+stat("Soins attribués",fmt(s.heal),"PV")+'</div>'+note("Les résultats sont filtrés comme l’onglet Performances. Les effets indirects ne sont pas redistribués aux ingrédients de fusion.")+btn("Retour aux performances","dpaTab('performance')","primary dpa-wide")+'</div>');
 }
 function compare(index){
   if(!can())return;const b=book(),a=b.slots[slot],o=b.slots.flatMap((x,i)=>x&&i!==slot?[[i,x.name]]:[]);
   if(!o.length){showModal('<div class="dpa"><h2>Comparer deux decks</h2>'+note("Crée un second deck pour le comparer.")+btn("Retour","dpaOpen()","dpa-wide")+'</div>');return;}
   if(!o.some(x=>x[0]===index))index=o[0][0];const z=b.slots[index],c=cat(),ar=report(a.cards,c),zr=report(z.cards,c),as=A.summary(rowsFor(a.cards),a.cards),zs=A.summary(rowsFor(z.cards),z.cards);
   const rows=[["Monstres",ar.monsters,zr.monsters],["ATQ moyenne",ar.avgAtk,zr.avgAtk],["DEF moyenne",ar.avgDef,zr.avgDef],["Fusions connues",ar.recipes.length,zr.recipes.length],["Duels",as.total,zs.total],["Victoire",pc(as.rate),pc(zs.rate)]];
   showModal('<div class="dpa"><h2>Comparer deux decks</h2>'+select("Comparer avec","dpaCompare",o,"dpaCompare(Number(this.value))",index)+'<div class="dpa-compare"><span></span><b>'+escHtml(a.name)+'</b><b>'+escHtml(z.name)+'</b>'+rows.map(r=>r.map(x=>'<span>'+escHtml(x)+'</span>').join("")).join("")+'</div>'+note("Toutes périodes et tous modes. Les taux décrivent les duels enregistrés, pas une prédiction.")+btn("Retour","dpaOpen()","dpa-wide")+'</div>');
 }
 function previewSwap(){
   if(!can())return;const d=state()?.cards,c=cat(),s=d&&proposal(d,c,report(d,c));if(!s)return open();preview=s;
   const a=report(d,c),z=report(s.next,c),b=book(),active=b.active===slot;
   showModal('<div class="dpa"><h2>Prévisualiser le remplacement</h2><div class="dpa-swap"><div><small>Retirer</small><b>'+escHtml(c[s.out].name)+'</b></div><div><small>Ajouter</small><b>'+escHtml(c[s.in].name)+'</b></div></div><div class="dpa-stats">'+stat("Compatibilité avant",pct(s.fitOld,a.monsters)+" %")+stat("Après",pct(s.fitNew,z.monsters)+" %","","dpa-good")+stat("ATQ moyenne",fmt(z.avgAtk))+stat("DEF moyenne",fmt(z.avgDef))+'</div>'+note("Les performances de l’ancienne composition seront conservées. Tu pourras restaurer cette composition depuis un deck dupliqué.")+(active?btn("Confirmer le remplacement","dpaApply()","primary dpa-wide"):note("Active ce deck depuis Mes decks pour appliquer la modification."))+btn("Annuler","dpaOpen()","dpa-wide")+'</div>');
 }
 function applySwap(){
   if(!can()||!preview)return;const b=book(),d=b.slots[slot]?.cards,c=cat();if(!d||b.active!==slot||A.fingerprint(d)!==preview.oldFingerprint)return open();
   const s=proposal(d,c,report(d,c));if(!s||s.out!==preview.out||s.in!==preview.in)return open();
   if(replaceRC2(s.out,s.in)){preview=null;open(slot,true);}else open();
 }
 Object.assign(globalThis,{v131Analyze:i=>open(i,true),dpaOpen:open,dpaTab:tabTo,dpaFilter:filter,dpaCard:cardDetail,dpaCompare:compare,dpaPreview:previewSwap,dpaApply:applySwap});
})();
