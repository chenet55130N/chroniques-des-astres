/* Astralys — approved V4 home, title cover and icon navigation.
 * Presentation only. All starts, claims, unlocks, saves and card inspections
 * delegate to the existing authoritative game handlers. */
(function(){
"use strict";
if(!document.body?.insertAdjacentHTML)return;
const previousHome=home,previousNav=ui12Nav,previousRender=render,previousModal=showModal;
const icons={"share":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"m8.6 10.5 6.8-4m-6.8 7 6.8 4\"/></svg>","home":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z\"/></svg>","map":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15\"/><circle cx=\"15\" cy=\"10\" r=\"1.5\"/></svg>","swords":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m3 3 5.2 1.4 11 11-2.8 2.8-11-11L3 3Zm18 0-5.2 1.4-3 3M8.8 12.2l-4 4 2.8 2.8 4-4M14 20l5-5m-2.5 2.5 3.5 3.5M4 15l5 5m-2.5-2.5L3 21\"/></svg>","collection":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"7\" y=\"3\" width=\"13\" height=\"17\" rx=\"2\"/><path d=\"M4 7H3v14a1 1 0 0 0 1 1h12M13.5 7l1.5 3.5 3.5 1-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1z\"/></svg>","menu":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/></svg>","deck":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5\"/><path d=\"m10 8 2-1 2 1-2 1z\"/></svg>","fusion":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 5c0 3 1 5 4 7l3 2 3-2c3-2 4-4 4-7M3 8l2-3 3 2m8 0 3-2 2 3M12 14v7m-3-3 3 3 3-3\"/><circle cx=\"12\" cy=\"5\" r=\"2\"/></svg>","market":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 4h3l3 12h10l2-9H8M10 11h10\"/><circle cx=\"10\" cy=\"20\" r=\"1\"/><circle cx=\"18\" cy=\"20\" r=\"1\"/></svg>","book":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 6C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2zm0 0v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1\"/></svg>","quest":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 3h12v18l-6-3-6 3z\"/><path d=\"m9 10 2 2 4-5\"/></svg>","lab":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9 3h6m-5 0v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1L14 10V3M7 15h10\"/><circle cx=\"11\" cy=\"17.5\" r=\".6\"/><path d=\"m16 6 1-2m2 5 2-1\"/></svg>","sanctuary":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m3 9 9-6 9 6zM5 11h14M5 20h14M3 22h18M7 11v9m5-9v9m5-9v9\"/><path d=\"m12 5 1 1-1 1-1-1z\"/></svg>","trophy":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 3h10v7a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4M12 15v5m-4 1h8\"/></svg>","star":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z\"/></svg>","settings":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m9 3-1 3-3 1v3l-2 2 2 2v3l3 1 1 3h6l1-3 3-1v-3l2-2-2-2V7l-3-1-1-3z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>","backup":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 3h14l3 3v15H3V3zM7 3v7h10V3M7 21v-7h10v7\"/><path d=\"M14 6h1\"/></svg>","help":"<svg class=\"nav-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9 9a3 3 0 0 1 6 0c0 2-3 2.5-3 5m0 3h.01\"/></svg>"};
const icon=k=>icons[k]||icons.star;
const fmt=n=>Number(n||0).toLocaleString("fr-FR");
const usable=()=>!pendingMigrationB1&&screen!=="duel"&&!(game&&!game.over);
const completedPrologue=()=>pr12State().stage===12;
const btn=(label,key,action,extra="")=>`<button type="button" class="${extra}" onclick="${action}">${icon(key)}<span>${esc(label)}</span></button>`;
const navAction=(label,key,fn,cls="")=>btn(label,key,"ui12CloseMenu();"+fn,"astral-menu-tile "+cls);
const section=(label,items)=>`<section class="astral-menu-group"><h3>${esc(label)}</h3><div class="astral-menu-grid">${items}</div></section>`;
function nav(){
 if(!usable())return previousNav();
 const tab=(id,label,key)=>btn(label,key,`ui12CloseMenu();go('${id}')`,screen===id?"active":"").replace('<button type="button"','<button type="button"'+(screen===id?' aria-current="page"':""));
 const play=navAction("Campagne","map","go('campaign')")+navAction("Duel libre","swords","go('free')")+navAction("Quêtes & défis","quest","openQuests11()")+
  (completedPrologue()?navAction("Sanctuaire d’Orévan","sanctuary","pr12Sanctuary()"):"")+
  (E11.done(state11())?navAction("Après la campagne","trophy","openPost11()"):"")+
  (celState().final&&E11.done(state11())?navAction("Épreuves astrales","star","openV14Trials()"):"");
 const resources=navAction("Mon deck","deck","openV131Decks()")+navAction("Collection","collection","go('collection')")+navAction("Catalogue","book","go('catalogue')")+navAction("Fusions","fusion","go('codex')")+navAction("Laboratoire de fusion","lab","openV134Lab()")+navAction("Marché","market","openMarket11()")+navAction("Événements astraux","star","openAstralEvents()");
 const settings=navAction("Règles","help","go('guide')")+navAction(save.sound?"Son : activé":"Son : désactivé","settings","save.sound=!save.sound;persist();render()")+navAction("Ambiance audio","settings","audioSettings11()")+navAction("Effets visuels","star","visualSettings()")+navAction("Prévisualisation des attaques","swords","openV133PreviewSettings()");
 const storage=navAction("Sauvegardes automatiques","backup","openV13Backups()")+navAction("Exporter la sauvegarde","backup","exportSave()")+navAction("Importer une sauvegarde","backup","document.getElementById('ui12Import').click()")+navAction("Réinitialiser la progression","settings","resetAsk()","danger ui12danger");
 return tab("home","Accueil","home")+tab("campaign","Campagne","map")+tab("free","Duel libre","swords")+tab("collection","Collection","collection")+
  `<details id="ui12menu" class="ui12menu"><summary aria-label="Menu" title="Plus de fonctions">${icon('menu')}<span>Menu</span></summary><div class="ui12drop astral-menu-sheet"><div class="astral-menu-heading"><h2>Menu</h2><button type="button" aria-label="Fermer le menu" onclick="ui12CloseMenu()">✕</button></div>${section("Découvrir & partager",navAction("Partager Astralys","share","openAstralShare()"))}${section("Jouer",play)}${section("Cartes & ressources",resources)}${section("Paramètres",settings)}${section("Sauvegardes",storage)}${completedPrologue()?"":section("Prologue",navAction("Ignorer le prologue","help","pr12SkipAsk()"))}</div></details><input id="ui12Import" type="file" accept="application/json,.json" hidden onchange="if(this.files[0])importSave(this.files[0])">`;
}
function bar(n,total,label){
 n=Math.max(0,Math.min(total,n));
 return `<progress class="astral-progress" value="${n}" max="${Math.max(1,total)}" aria-label="${esc(label)}"></progress>`;
}
function recent(){
 const entries=Object.entries(save.acquiredRC2||{}).filter(([id,time])=>cards[id]&&stockRC2(id)>0&&Number.isFinite(time)&&time>0).sort((a,b)=>b[1]-a[1]);
 if(!entries.length)return {label:"Dernière carte",html:'<small>Les prochaines cartes obtenues apparaîtront ici.</small>'};
 const [id,time]=entries[0],ties=entries.filter(x=>x[1]===time).length,c=cards[id];
 // Legacy starter sets and simultaneous acquisitions can share a timestamp.
 // Never invent an ordering between equal timestamps.
 if(ties>1&&ties===entries.length)return {label:"Dernière carte",html:'<small>Les prochaines acquisitions seront affichées ici.</small>'};
 return {label:ties===1?"Dernière carte":"Carte récente",html:`<button class="astral-recent" type="button" onclick="inspect('${esc(id)}')"><img src="${esc(art(c))}" alt=""><span><strong>${esc(c.name)}</strong><small>${esc(c.rarity||typeRC2(c))}</small><small class="astral-link">Examiner ›</small></span></button>`};
}
function quests(s){
 const model=qd19Model(s),rows=[...model.quest,...model.challenge],ready=rows.filter(q=>q.status==="ready");
 const near=rows.filter(q=>q.status==="active"&&q.target>0&&q.value>0).sort((a,b)=>b.value/b.target-a.value/a.target||a.id-b.id)[0];
 return `<section class="panel astral-quests"><div class="astral-section-title"><h2>Quêtes &amp; défis</h2><button class="astral-link" onclick="openQuests11()">Tout voir ›</button></div>${ready.length?`<div class="astral-reward"><div class="astral-reward-icon">${icon('star')}</div><div><strong>${ready.length} récompense${ready.length>1?'s':''} à récupérer</strong><small>+ ${fmt(ready.reduce((a,q)=>a+q.stars,0))} étoiles</small></div><button class="astral-claim" onclick="qd19ClaimAll()">Récupérer</button></div>`:""}${near?`<div class="astral-near"><div><strong>${esc(near.name)}</strong><small>${fmt(near.value)} / ${fmt(near.target)}</small></div>${bar(near.value,near.target,near.name)}<small>${esc(qd19Objective(near).left)}</small></div>`:ready.length?"":'<small>Aucune récompense à récupérer. Consulte tes objectifs en cours.</small>'}</section>`;
}
function challenge(s){
 if(!completedPrologue())return pr12Panel();
 const next=celNext(s),count=celOrder.filter(id=>celWon(id,s)).length;
 const chapter=next?celChapter(next.id):2;
 const ids=celOrder.filter(id=>celChapter(id)===chapter),won=ids.filter(id=>celWon(id,s)).length;
 if(!next)return `<section class="panel astral-challenge astral-complete"><div class="astral-challenge-copy"><p class="eyebrow">Campagne terminée</p><h2>Couronne réunie</h2><p>Une légende s’achève. La tienne demeure.</p></div><div class="astral-challenge-bottom"><small>${count}/${celOrder.length} adversaires</small>${bar(count,celOrder.length,"Campagne")}<button class="primary astral-royal" onclick="${celState().final&&E11.done(s)?"openV14Trials()":"go('free')"}">${celState().final&&E11.done(s)?"Épreuves astrales":"Duel libre"}</button><button class="astral-link" onclick="go('campaign')">Revoir la campagne ›</button></div></section>`;
 const available=A11.canPlay(s,next.id,false);
 return `<section class="panel astral-challenge" data-home-next="${next.id}">${portrait11(next)}<div class="astral-challenge-copy"><p class="eyebrow">Chapitre ${['I','II','III'][chapter]} · Prochain duel</p><h2>${esc(next.name)}</h2><p>${esc(next.title||"")}</p><small>${esc(next.style||"")}</small></div><div class="astral-challenge-bottom"><small>${won} / ${ids.length} adversaires · ${count} / ${celOrder.length} au total</small>${bar(won,ids.length,"Progression du chapitre")}<button class="primary astral-royal" onclick="astralHomeFight()" ${available?"":"disabled"}>Défier ${esc(next.name)}</button><button class="astral-link" onclick="go('campaign')">Voir la carte de campagne ›</button></div></section>`;
}
function fight(){
 if(!usable()||!completedPrologue())return;
 const s=state11(),n=celNext(s);
 if(!n||!A11.canPlay(s,n.id,false))return;
 // Use the canonical route action, including final deck preparation.
 go("campaign");
 if(screen==="campaign"&&!modalOpen)v134RouteFight(n.id);
}
function story(s){
 const n=celNext(s),count=R11.fragments.filter(f=>s.fragments&f.bit).length;
 const bits=R11.fragments.map(f=>`<span class="${s.fragments&f.bit?'found':''}" aria-label="${esc(f.name)} : ${s.fragments&f.bit?'obtenu':'à obtenir'}">${s.fragments&f.bit?'◆':'◇'}</span>`).join("");
 return `<details class="panel astral-story ui12progress"><summary>La Couronne brisée · ${count}/8 fragments</summary><div class="astral-fragments">${bits}</div>${count===8&&(!n||celChapter(n.id)>=1)?`<p>${celSeals().length}/4 sceaux d’union</p>${celSealsHTML()}`:""}<button class="astral-link" onclick="go('campaign')">Voir ma progression ›</button></details>`;
}
function dashboard(){
 if(pendingMigrationB1)return previousHome();
 const s=state11(),col=totalsRC2(),last=recent(),total=all.length,pct=total?Math.round(col.owned/total*100):0;
 return `<div class="astral-dashboard"><div class="astral-main-action">${challenge(s)}</div>${eventBanner()}<section class="astral-shortcuts"><h2>Préparer ton jeu</h2><div class="astral-quick">${btn("Mon deck","deck","openV131Decks()")}${btn("Fusions","fusion","go('codex')")}${btn("Marché","market","openMarket11()")}${btn("Catalogue","book","go('catalogue')")}</div></section>${completedPrologue()?quests(s):""}<section class="astral-cards"><div class="panel"><h3>Ma collection</h3><div class="astral-count">${fmt(col.owned)} <small>cartes différentes</small></div>${bar(col.owned,total,"Collection")}<small>${pct} % du catalogue</small><button class="astral-link" onclick="go('collection')">Explorer ›</button></div><div class="panel"><h3>${last.label}</h3>${last.html}</div></section>${completedPrologue()?story(s):""}<p class="astral-stats ui12stats">${save.wins} victoires · ${save.losses} défaites · ${save.stars} étoiles</p></div>`;
}
function updateHeader(){
 const header=document.querySelector("body>header"),enabled=usable();
 document.body.classList.toggle("astral-nav",enabled);
 document.body.classList.toggle("astral-home-bg",enabled&&screen==="home");
 let currency=document.getElementById("astral-header-stars");
 if(enabled&&header){
  if(!currency){currency=document.createElement("button");currency.id="astral-header-stars";currency.type="button";currency.className="astral-currency";currency.onclick=()=>openMarket11();currency.setAttribute("aria-label","Étoiles — ouvrir le marché");header.appendChild(currency);}
  currency.innerHTML=icon("star")+"<strong>"+fmt(save.stars)+"</strong>";currency.hidden=false;
 }else if(currency)currency.hidden=true;
}
function coverOff(){
 const c=document.getElementById("astral-home-cover");if(!c||c.hidden)return;
 c.hidden=true;document.body.classList.remove("astral-cover-open");
 for(const node of document.querySelectorAll("body>header,body>#app,body>footer"))node.inert=false;
}
function coverOn(){
 // The checkpoint listener executes first. A resumed duel or recovery dialog
 // must never be covered, paused or restarted by the title screen.
 if(!usable()||screen!=="home"||modalOpen)return;
 const c=document.getElementById("astral-home-cover");
 if(!c)return;
 c.hidden=false;document.body.classList.add("astral-cover-open");
 for(const node of document.querySelectorAll("body>header,body>#app,body>footer"))node.inert=true;
 c.querySelector("button")?.focus({preventScroll:true});
}
document.body.insertAdjacentHTML("beforeend",`<section id="astral-home-cover" class="astral-cover" aria-label="Écran d’ouverture d’Astralys" hidden><div class="astral-cover-panel"><div class="astral-cover-art" role="img" aria-label="Couronne astrale"></div><div class="astral-cover-copy"><h1>ASTRALYS</h1><p class="astral-cover-sub">La Couronne Brisée</p><p class="astral-cover-tagline">Poursuis ta quête à travers les royaumes célestes.</p><button class="primary astral-royal" onclick="astralEnterHome()">Entrer dans l’aventure</button></div></div><p class="astral-cover-footer">Jeu original indépendant · Jouable hors connexion</p></section>`);
Object.assign(globalThis,{astralHomeFight:fight,astralEnterHome:()=>{coverOff();window.scrollTo(0,0);document.querySelector("#nav>button.active")?.focus({preventScroll:true});}});
home=function(){try{return dashboard();}catch(e){console.warn("Accueil Astralys : affichage de secours",e);return previousHome();}};
ui12Nav=function(){try{return nav();}catch(e){console.warn("Menu Astralys : affichage de secours",e);return previousNav();}};
render=function(...args){
 if(screen!=="home"||pendingMigrationB1||modalOpen)coverOff();
 const result=previousRender.apply(this,args);updateHeader();return result;
};
showModal=function(...args){coverOff();return previousModal.apply(this,args);};
render();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",coverOn,{once:true});else coverOn();
})();
