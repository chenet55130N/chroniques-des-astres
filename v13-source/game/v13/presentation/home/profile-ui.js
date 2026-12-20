/* Profil astral : présentation et rattachement au règlement canonique. */
(function(){
"use strict";
const D=AstralysProfile,field="astralProfileV1",key="v13phase1_astralys_alpha5_v1:deck-performance-v1";
const labels={campaign:"Campagne",free:"Duel libre",tournament:"Tournois",other:"Autres défis solo"};
let pending=null;
const read=()=>D.normalize(save[field]);
const safeRead=k=>{try{return JSON.parse(localStorage.getItem(k)||"null");}catch{return null;}};
const fmt=n=>n.toLocaleString("fr-FR");
const stat=(label,value)=>'<div class="asp-stat"><small>'+esc(label)+'</small><b>'+esc(String(value))+'</b></div>';
const button=(text,action,klass="")=>'<button type="button" class="'+klass+'" onclick="'+action+'">'+esc(text)+'</button>';
function portrait(p){
 const index=Object.keys(D.avatars).indexOf(p.avatar);
 const position=(index%3)*50+"% "+Math.floor(index/3)*25+"%";
 return '<span class="asp-portrait asp-border-'+esc(p.frame)+'" role="img" aria-label="'+esc(D.avatars[p.avatar])+'" style="background-image:url(./assets/profile-portraits.webp);background-size:300% 500%;background-position:'+position+'"></span>';
}
function overview(p){
 const s=state11(),m=s.metrics||{},b=D.battles(p,save),t=save.tournamentV1;
 const trophies=AstralysTournament.valid(t)?Object.values(t.titles).reduce((a,v)=>a+v,0):0;
 const owned=all.filter(c=>stockRC2(c.id)>0);
 const score={wins:b.wins,fusions:m.fusions||0,collection:all.length?owned.length*100/all.length:0,best:p.best,perfect:p.perfection,trophies,final:!!celState().final};
 return {b,t:AstralysTournament.valid(t)?t:null,score,owned,online:D.online(safeRead(D.onlineKey))};
}
function activeTitle(p,x){return D.titles.find(t=>t[0]===p.title&&t[3](x))?.[1]||"Aucun titre affiché";}
function entry(){
 const p=read();
 return '<button type="button" class="asp-entry panel" onclick="openAstralProfile()" aria-label="Ouvrir mon profil astral">'+portrait(p)+'<span><small>PROFIL ASTRAL</small><strong>'+esc(p.alias||"Mon profil")+'</strong><span>Identité, records et distinctions</span></span><b aria-hidden="true">›</b></button>';
}
const homeBefore=home;
home=function(...args){
 const h=homeBefore.apply(this,args);
 return pendingMigrationB1?h:h.replace('<div class="astral-dashboard">','<div class="astral-dashboard">'+entry());
};
function option(id,label,selected){return '<option value="'+esc(id)+'"'+(selected===id?' selected':'')+'>'+esc(label)+'</option>';}
function editable(p,x){
 return '<form id="asp-edit" class="asp-edit"><label>Pseudonyme<input name="alias" maxlength="24" autocomplete="off" placeholder="Sans pseudonyme" value="'+esc(p.alias)+'"></label>'+
 '<fieldset><legend>Avatar</legend><div class="asp-avatars">'+Object.entries(D.avatars).map(([id,label])=>'<label><input type="radio" name="avatar" value="'+id+'"'+(id===p.avatar?' checked':'')+'>'+portrait({...p,avatar:id})+'<span>'+esc(label)+'</span></label>').join("")+'</div></fieldset>'+
 '<label>Titre affiché<select name="title">'+option("","Aucun titre",p.title)+D.titles.filter(t=>t[3](x)).map(t=>option(t[0],t[1],p.title)).join("")+'</select></label>'+
 '<label>Cadre<select name="frame">'+D.unlockedFrames(x).map(k=>option(k,D.frames[k],p.frame)).join("")+'</select></label><small>Argent : 10 victoires · Or : 100 · Astral : campagne terminée</small>'+
 '<div class="choices"><button type="submit" class="primary">Enregistrer le profil</button>'+button("Annuler","openAstralProfile()")+'</div></form>';
}
function favorite(){
 const rows=AstralysDeckPerformance.normalize(safeRead(key)),used=new Map();
 for(const row of rows)for(const [id,s] of Object.entries(row.stats))if(cards[id]&&s.use>0)used.set(id,(used.get(id)||0)+s.use);
 const order=[...used].sort((a,b)=>b[1]-a[1]||cards[a[0]].name.localeCompare(cards[b[0]].name,"fr"));
 const card=order[0],monster=order.find(([id])=>cards[id].type==="monster");
 const show=x=>x?'<div class="asp-favorite"><img src="'+esc(art(cards[x[0]]))+'" alt=""><div><b>'+esc(cards[x[0]].name)+'</b><small>'+fmt(x[1])+' utilisations observées</small></div></div>':"<p>Pas encore de données mesurées.</p>";
 return '<div class="asp-grid"><div><h4>Carte la plus jouée</h4>'+show(card)+'</div><div><h4>Monstre le plus joué</h4>'+show(monster)+'</div></div>';
}
const detail=(heading,html)=>'<details class="asp-panel"><summary>'+esc(heading)+'</summary>'+html+'</details>';
function open(edit=false){
 if(pendingMigrationB1||screen!=="home"||game&&!game.over)return;
 const p=read(),{b,t,score:x,owned,online}=overview(p),r=D.rank(b.wins),played=b.wins+b.losses,onlinePlayed=online.wins+online.losses;
 const percent=played?Math.round(b.wins*100/played)+" %":"—";
 const modes=D.modes.map(k=>stat(labels[k],p.modes[k].wins+" V / "+p.modes[k].losses+" D")).join("")+stat("Multijoueur observé",onlinePlayed?online.wins+" V / "+online.losses+" D":"—");
 const grouped=(f)=>Object.entries(owned.reduce((a,c)=>{const k=f(c);if(k)a[k]=(a[k]||0)+1;return a;},Object.create(null))).map(([k,v])=>stat(k,fmt(v))).join("");
 const rows=t?.history||[],active=t?.active?.status==="running"?1:0,recentFinals=rows.filter(q=>q.wins>=2).length,finished=rows.filter(q=>q.status!=="abandoned");
 showModal('<div class="asp"><div class="asp-top">'+portrait(p)+'<div><small>PROFIL ASTRAL</small><h2>'+esc(p.alias||"Ton profil")+'</h2><p>'+esc(r.label)+' · '+esc(activeTitle(p,x))+'</p></div></div>'+
 (edit?editable(p,x):'<div class="asp-rank">'+(r.next?'<progress aria-label="Progression du rang" max="'+(r.next[1]-r.min)+'" value="'+(b.wins-r.min)+'"></progress><small>Prochain rang : '+esc(r.next[0])+' · '+fmt(r.next[1]-b.wins)+' victoire(s)</small>':'<small>Rang maximal atteint</small>')+'</div>'+
 '<div class="asp-grid">'+stat("Victoires solo",fmt(b.wins))+stat("Défaites solo",fmt(b.losses))+stat("Réussite solo",percent)+stat("Trophées",fmt(x.trophies))+'</div>'+
 button("Personnaliser","openAstralProfile(true)","primary")+
 detail("Titres et distinctions",'<ul class="asp-titles">'+D.titles.map(([id,label,rule,ok])=>'<li><b>'+(ok(x)?"✦ ":"○ ")+esc(label)+'</b><small>'+esc(rule)+(ok(x)?" · débloqué":"")+'</small></li>').join("")+'</ul>')+
 detail("Combats et records",'<p>La répartition suit les duels enregistrés depuis cette mise à jour. Les résultats plus anciens restent dans le total solo.</p><div class="asp-grid">'+modes+stat("Historique solo non ventilé",b.olderWins+" V / "+b.olderLosses+" D")+stat("Série actuelle",p.lastTotal===played?fmt(p.current):"—")+stat("Meilleure série mesurée",p.lastTotal!==null?fmt(p.best):"—")+'</div>')+
 detail("Stratégie",'<div class="asp-grid">'+stat("Fusions enregistrées",fmt(x.fusions))+stat("PV retirés sur les duels observés",p.trackedDamage?fmt(p.damage):"—")+'</div>'+favorite()+'<small>Cartes les plus jouées selon les duels mesurés dans l’analyse de deck.</small>')+
 detail("Collection",'<div class="asp-grid">'+stat("Cartes distinctes",owned.length+" / "+all.length)+stat("Recettes découvertes",Object.keys(save.discovered||{}).length)+'</div><h4>Raretés</h4><div class="asp-grid">'+grouped(c=>c.rarity)+'</div><h4>Familles de monstres</h4><div class="asp-grid">'+grouped(c=>c.type==="monster"&&FAMILIES[c.f]?.[0])+'</div>')+
 detail("Palmarès des tournois",'<div class="asp-grid">'+stat("Titres remportés",fmt(x.trophies))+stat("Inscriptions",t?fmt(t.nextId-1):"0")+stat("Tournoi en cours",active?"Oui":"Non")+stat("Finales dans l’historique",fmt(recentFinals))+stat("Tournois remportés, historique",finished.length?Math.round(100*finished.filter(q=>q.status==="champion").length/finished.length)+" %":"—")+'</div><small>Les finales et le taux concernent les tournois conservés dans l’historique (100 maximum).</small>')+
 button("Retour à l’accueil","closeModal()"))+'</div>');
 const form=document.querySelector("#asp-edit");
 if(form)form.addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(form),current=read(),state=overview(current).score;
  const avatar=f.get("avatar"),frame=f.get("frame"),title=f.get("title");
  current.alias=D.alias(f.get("alias"));
  if(Object.hasOwn(D.avatars,avatar))current.avatar=avatar;
  if(D.unlockedFrames(state).includes(frame))current.frame=frame;
  if(title===""||D.titles.some(t=>t[0]===title&&t[3](state)))current.title=title;
  save[field]=current;persist();render();open();
 });
}
const persistBefore=persist;
persist=function(...args){
 if(pending&&!pending.done&&game===pending.g&&game.over){
  const won=!!game.won;
  if(save.wins===pending.wins+(won?1:0)&&save.losses===pending.losses+(won?0:1)){
   const mode=game.tournamentV1?"tournament":game.post11?"other":game.free?"free":"campaign";
   const report=game.duelReportV1,valid=AstralysDuelReport.valid(report),last=valid&&report.points.at(-1);
   const damage=valid?report.lostE+Math.max(0,last[2]-game.e.hp):null;
   const perfect=valid&&report.lostP+Math.max(0,last[1]-game.p.hp)===0;
   save[field]=D.record(read(),{mode,won,total:save.wins+save.losses,damage,perfect});pending.done=true;
  }
 }
 return persistBefore.apply(this,args);
};
function settle(fn){return function(...args){
 const g=game;if(pending||!g||g.over||g.pr12||g.trialV14||!g.d11)return fn.apply(this,args);
 pending={g,wins:save.wins,losses:save.losses,done:false};
 try{return fn.apply(this,args);}finally{pending=null;}
};}
finish=settle(finish);result11=settle(result11);
globalThis.openAstralProfile=open;
render();
})();