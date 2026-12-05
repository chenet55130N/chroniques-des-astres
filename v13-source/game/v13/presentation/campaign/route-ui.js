/* V13.4: interactive map, no independent unlock or launch path. */
(function(){
"use strict";
const api=AstralysCampaignRoute,key="v13phase1_astralys_campaign_view_v134";
let view="map";try{if(localStorage.getItem(key)==="list")view="list";}catch(_){}
const headings=["I — Les Hérétiques de la Couronne","II — Les Souverains célestes","III — Le Règne du Néant"];
const realmNames=["Domaine de la Vie","Domaine de la Forge","Domaine des Océans","Domaine des Cieux"];
const safe=()=>!pendingMigrationB1&&pr12State().stage===12&&!(game&&!game.over);
const route=()=>{const s=state11();return api.project({won:id=>celWon(id,s),canPlay:id=>A11.canPlay(s,id,false)});};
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
 const r=route().regions.find(x=>x.key===regionKey);if(!r||!r.stages.length)return false;
 const rows=r.stages.map(stage=>{
  if(!stage.available)return '<div class="v134-route-stage locked" data-route-stage="'+stage.id+'"><strong>Étape '+stage.position+'</strong><small>À débloquer · détails voilés</small></div>';
  const d=celById.get(stage.id)||A11.duels[stage.id];
  return '<div class="v134-route-stage current" data-route-stage="'+stage.id+'">'+portrait11(d)+'<strong>'+esc(d.name)+'</strong><small>'+esc(d.title)+'</small><button class="primary" data-route-fight="'+stage.id+'" onclick="v134RouteFight('+stage.id+')">Affronter</button></div>';
 }).join("");
 showModal('<section class="v134-route-detail"><h2>'+esc(label(r))+'</h2><p>'+esc(subtitle(r))+' · '+r.done+'/'+r.total+' étapes franchies</p><div class="v134-route-stages">'+rows+'</div><button onclick="closeModal()">Retour à la carte</button></section>');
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
const oldCampaign=campaign;
campaign=function(){
 if(screen!=="campaign"||!safe())return oldCampaign();
 const p=route();
 const toggle='<section class="panel v134-route-switch"><h2>Parcours de campagne</h2><div class="choices"><button aria-pressed="'+(view==="map")+'" class="'+(view==="map"?"primary":"")+'" onclick="v134RouteView(\'map\')">Carte interactive</button><button aria-pressed="'+(view==="list")+'" class="'+(view==="list"?"primary":"")+'" onclick="v134RouteView(\'list\')">Liste classique</button></div></section>';
 if(view==="list")return toggle+oldCampaign();
 const chapters=headings.map((title,i)=>{
   const rs=p.regions.filter(r=>r.chapter===i),left=rs.reduce((n,r)=>n+r.stages.length,0);
   if(!left)return '<section class="panel v134-route-complete"><h3>Chapitre '+title+'</h3><small>Chapitre terminé</small></section>';
   const map=i===0?'<div class="v134-world-map"><img src="./assets/carte-monde.svg" alt="Carte des huit régions d’Astralys">'+rs.map(pin).join("")+'</div>':'';
   return '<section class="panel v134-route-chapter"><h3>Chapitre '+title+'</h3><small>'+left+' étape(s) restante(s)</small>'+map+'<div class="v134-route-regions">'+rs.map(tile).join("")+'</div></section>';
 }).join("");
 return '<div class="stack v134-route">'+toggle+'<section class="panel"><h2>La Couronne brisée</h2><p>'+p.completed+' / '+p.total+' duels · '+state11().fragments.toString(2).replace(/0/g,"").length+'/8 fragments · '+celSeals().length+'/4 sceaux</p><progress max="35" value="'+p.completed+'"></progress>'+celSealsHTML()+
 (p.next!==null?'<button class="primary" data-route-next="'+p.next+'" '+(!A11.canPlay(state11(),p.next,false)?'disabled ':'')+'onclick="v134RouteFight('+p.next+')">Affronter le prochain adversaire</button>':'<h3>Campagne terminée</h3><p>Les adversaires vaincus restent disponibles en duel libre.</p><button onclick="go(\'free\')">Duel libre</button>')+
 '<button onclick="pr12Sanctuary()">Sanctuaire d’Orévan</button></section>'+chapters+'<small>Les lieux franchis restent repérés sur la carte. Les adversaires vaincus ne sont plus affichés ni accessibles depuis la campagne.</small></div>';
};
Object.assign(globalThis,{v134RouteRegion:region,v134RouteFight:fight,v134RouteView:setView,v134RouteProjection:route});
})();
