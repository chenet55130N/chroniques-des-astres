/* V13.4: interactive map, no independent unlock or launch path. */
(function(){
"use strict";
const api=AstralysCampaignRoute,key="v13phase1_astralys_campaign_view_v134";
let view="map";try{if(localStorage.getItem(key)==="list")view="list";}catch(_){}
const headings=["I — Les Hérétiques de la Couronne","II — Les Souverains célestes","III — Le Règne du Néant"];
const realmNames=["Domaine de la Vie","Domaine de la Forge","Domaine des Océans","Domaine des Cieux"];
const safe=()=>!pendingMigrationB1&&pr12State().stage===12&&!(game&&!game.over);
const route=()=>{const s=state11();return api.project({won:id=>celWon(id,s),canPlay:id=>A11.canPlay(s,id,false)});};
// Display only the reached chapters and the immediate next opponent; the full route remains internal.
const reachedChapter=p=>p.next===null?2:celChapter(p.next);
const showSeals=()=>state11().fragments===255&&reachedChapter(route())>=1;
const visibleStages=(r,p)=>r.stages.filter(stage=>stage.id===p.next&&stage.available);
const oldCampaignIds=campaignIds125;
campaignIds125=function(s,free,chapter){if(free)return oldCampaignIds(s,true,chapter);const next=celNext(s);return next&&celChapter(next.id)===chapter?[next.id]:[];};
const label=r=>r.chapter===0?A11.chapters[r.index].place:r.chapter===1?realmNames[r.index]:"Nécropole lunaire";
const subtitle=r=>r.chapter===0?A11.chapters[r.index].title:r.chapter===1?"Souverains célestes":"Le dernier royaume";
const stateLabel=r=>r.status==="complete"?"Traversée":r.status==="current"?"Étape actuelle":"À venir";
function pin(r){
 const name=label(r),place=A11.chapters[r.index].pos;
 return '<button class="v134-route-pin '+r.status+'" style="left:'+place[0]+'%;top:'+place[1]+'%" aria-label="'+esc(name+' · '+stateLabel(r))+'" '+(!r.stages.length?'disabled ':'')+'onclick="v134RouteRegion(\''+r.key+'\')">'+(r.status==="complete"?"✓":r.index+1)+'</button>';
}
function tile(r){
 return '<button class="v134-route-region '+r.status+'" data-route-region="'+r.key+'" '+(!r.stages.length?'disabled ':'')+'onclick="v134RouteRegion(\''+r.key+'\')"><strong>'+esc(label(r))+'</strong><small>'+esc(stateLabel(r))+' · '+r.done+'/'+r.total+'</small></button>';
}
function region(regionKey){
 if(!safe()||screen!=="campaign")return false;
 const p=route(),r=p.regions.find(x=>x.key===regionKey);if(!r||!visibleStages(r,p).length)return false;
 const rows=visibleStages(r,p).map(stage=>{
  const d=celById.get(stage.id)||A11.duels[stage.id];
  return '<div class="v134-route-stage current" data-route-stage="'+stage.id+'">'+portrait11(d)+'<strong>'+esc(d.name)+'</strong><small>'+esc(d.title)+'</small><button class="primary" data-route-fight="'+stage.id+'" onclick="v134RouteFight('+stage.id+')">Affronter</button></div>';
 }).join("");
 showModal('<section class="v134-route-detail"><h2>'+esc(label(r))+'</h2><p>'+esc(subtitle(r))+'</p><div class="v134-route-stages">'+rows+'</div><button onclick="closeModal()">Retour à la carte</button></section>');
 return true;
}
function fight(id){
 if(!safe()||screen!=="campaign"||!Number.isInteger(id)||celWon(id,state11())||!A11.canPlay(state11(),id,false)||route().next!==id)return false;
 closeModal();dialogue11(id,false);return true;
}
function setView(v){
 if(!safe()||screen!=="campaign"||!["map","list"].includes(v))return false;
 view=v;try{localStorage.setItem(key,v);}catch(_){}render();return true;
}
// The campaign mask is the sole source of truth; never infer possession from the deck.
function fragmentsHTML(){
 const mask=state11().fragments;
 const shortName=f=>f.name.replace(/^Fragment (?:de l’|de la |du |des )?/,"").replace(/^lunaire$/,"Lune");
 const count=R11.fragments.filter(f=>!!(mask&f.bit)).length;
 const tiles=R11.fragments.map(f=>{
  const acquired=!!(mask&f.bit),c=cards[f.id];
  return '<button type="button" class="v134-fragment '+(acquired?'acquired':'missing')+'" data-campaign-fragment="'+esc(f.id)+'" data-acquired="'+acquired+'" aria-label="'+esc(f.name+' — '+(acquired?'Obtenu':'À obtenir'))+'" onclick="v134FragmentDetail(\''+esc(f.id)+'\')" style="min-width:0;padding:4px 2px;display:grid;grid-template-rows:auto auto auto;gap:3px;align-content:start;justify-items:center;border:1px solid '+(acquired?f.color:'#585866')+';background:'+(acquired?'radial-gradient(ellipse at 50% 20%,'+f.color+'26,#171a2a 78%)':'#151824')+';border-radius:8px;box-shadow:'+(acquired?'0 0 7px '+f.color+'35':'none')+'"><img src="'+esc(art(c))+'" alt="" style="width:100%;aspect-ratio:1;object-fit:contain;filter:'+(acquired?'none':'grayscale(1) brightness(.53)')+';border-radius:5px"><strong style="font-size:clamp(10px,2.7vw,13px);line-height:1.15;overflow-wrap:anywhere;color:'+(acquired?'#f6dfad':'#b0aebb')+'">'+esc(shortName(f))+'</strong><small style="font-size:10px;line-height:1.15;color:'+(acquired?'#b9e8b8':'#aaa8b6')+'">'+(acquired?'✓ Obtenu':'À obtenir')+'</small></button>';
 }).join("");
 return '<section aria-label="Fragments de la Couronne" style="margin:12px 0 16px"><div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px"><h3 style="margin:0;font-size:1.05rem">Fragments de la Couronne</h3><small>'+count+'/8</small></div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">'+tiles+'</div></section>';
}
function fragmentDetail(id){
 if(!safe()||screen!=="campaign")return false;
 const f=R11.fragments.find(x=>x.id===id);if(!f)return false;
 const acquired=!!(state11().fragments&f.bit),c=cards[id];
 showModal('<section style="text-align:center"><h2>'+esc(f.name)+'</h2><img src="'+esc(art(c))+'" alt="'+esc(f.name)+'" style="width:min(65%,220px);max-height:35vh;object-fit:contain;'+(acquired?'':'filter:grayscale(1) brightness(.65)')+'"><p><b>'+(acquired?'✓ Fragment obtenu':'Fragment à obtenir')+'</b></p>'+(acquired?'<p>'+esc(c.desc.replace(/\\s*Réglages expérimentaux RC4\\./g,""))+'</p>':'<p>Poursuis le chapitre I pour obtenir ce fragment.</p>')+'<button onclick="closeModal()">Retour à la campagne</button></section>');
 return true;
}
const oldSealsHTML=celSealsHTML;
celSealsHTML=function(...args){
 const seals=oldSealsHTML.apply(this,args);
 return screen==="campaign"?fragmentsHTML()+(showSeals()?'<h3 style="margin:4px 0 8px;font-size:1.05rem">Sceaux d’union astrale</h3>'+seals:""):seals;
};
globalThis.v134FragmentDetail=fragmentDetail;
const oldStatus=celStatus;
function progressText(){const count=R11.fragments.filter(f=>!!(state11().fragments&f.bit)).length;return count+"/8 fragments"+(showSeals()?" · "+celSeals().length+"/4 sceaux":"");}
celStatus=function(){if(screen!=="campaign")return oldStatus();const n=celNext(state11());return '<section class="panel"><h2>La Couronne brisée</h2><p>'+progressText()+'</p>'+celSealsHTML()+(showSeals()&&celUnion()?'<p>Couronne réunifiée</p>':"")+(n?'<h3>Prochain adversaire : '+esc(n.name)+'</h3><button class="primary" onclick="dialogue11(\''+n.id+'\',false)">Affronter</button>':'<h3>Campagne terminée</h3>')+'</section>';};
const oldCampaign=campaign;
campaign=function(){
 if(screen!=="campaign"||!safe())return oldCampaign();
 const p=route();
 const toggle='<section class="panel v134-route-switch"><h2>Parcours de campagne</h2><div class="choices"><button aria-pressed="'+(view==="map")+'" class="'+(view==="map"?"primary":"")+'" onclick="v134RouteView(\'map\')">Carte interactive</button><button aria-pressed="'+(view==="list")+'" class="'+(view==="list"?"primary":"")+'" onclick="v134RouteView(\'list\')">Liste classique</button></div></section>';
 if(view==="list")return toggle+oldCampaign();
 const chapters=headings.map((title,i)=>{
   if(i>reachedChapter(p))return "";
   const all=p.regions.filter(r=>r.chapter===i),left=all.reduce((n,r)=>n+r.stages.length,0);
   const rs=all.filter(r=>r.status==="complete"||visibleStages(r,p).length);
   if(!left)return '<section class="panel v134-route-complete"><h3>Chapitre '+title+'</h3><small>Chapitre terminé</small></section>';
   const map=i===0?'<div class="v134-world-map"><img src="./assets/carte-monde.svg" alt="Carte des huit régions d’Astralys">'+rs.map(pin).join("")+'</div>':'';
   return '<section class="panel v134-route-chapter"><h3>Chapitre '+title+'</h3>'+map+'<div class="v134-route-regions">'+rs.map(tile).join("")+'</div></section>';
 }).join("");
 return '<div class="stack v134-route">'+toggle+'<section class="panel"><h2>La Couronne brisée</h2><p>'+progressText()+'</p>'+celSealsHTML()+
 (p.next!==null?'<div class="v134-route-stage current" data-campaign-next="'+p.next+'">'+portrait11(celNext(state11()))+'<strong>Prochain adversaire : '+esc(celNext(state11()).name)+'</strong></div><button class="primary" data-route-next="'+p.next+'" '+(!A11.canPlay(state11(),p.next,false)?'disabled ':'')+'onclick="v134RouteFight('+p.next+')">Affronter le prochain adversaire</button>':'<h3>Campagne terminée</h3><p>Les adversaires vaincus restent disponibles en duel libre.</p><button onclick="go(\'free\')">Duel libre</button>')+
 '<button onclick="pr12Sanctuary()">Sanctuaire d’Orévan</button></section>'+chapters+'<small>Les lieux franchis restent repérés sur la carte. Les adversaires vaincus ne sont plus affichés ni accessibles depuis la campagne.</small></div>';
};
Object.assign(globalThis,{v134RouteRegion:region,v134RouteFight:fight,v134RouteView:setView,v134RouteProjection:route});
})();
