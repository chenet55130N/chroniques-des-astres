function choc125Body(e){
 const hasTarget=!!(e.b&&cards[e.b]),attacker=cards[e.a];
 const enemy=e.side==='e',opponent=enemy?'p':'e';
 const role=(side)=>side==='p'?'Ton jeu':name('e');
 const badge=(id,label,power,kind,side,cls)=>'<div class="choc125rail '+cls+'"><div class="choc125thumb">'+(id?fxImage(id):'<span aria-hidden="true">✦</span>')+'</div><div class="choc125label"><small>'+esc(role(side))+' · '+label+'</small><strong>'+esc(id&&cards[id]?cards[id].name:e.target||role(side))+'</strong></div><div class="choc125stat"><small>'+kind+'</small><b>'+esc(String(power))+'</b></div></div>';
 const attack=badge(e.a,'Attaquant',e.ap,'ATK',e.side,'attack');
 const guard=badge(hasTarget?e.b:null,hasTarget?'Cible':'Attaque directe',hasTarget?e.dp:'PV',hasTarget?(e.stance==='DEF'?'DEF':'ATK'):'CIBLE',opponent,'guard');
 return '<section class="choc125scene'+(hasTarget?'':' direct')+'">'+(enemy?attack:guard)+'<div class="choc125stage"><div class="choc125stars" aria-hidden="true"></div><div class="choc125portrait left">'+fxImage(e.a)+'</div><div class="choc125portrait right">'+(hasTarget?fxImage(e.b):'<div class="choc125direct"><i></i><b>✧</b><span>POINTS DE VIE</span></div>')+'</div><div class="choc125energy" aria-hidden="true"><i></i><i></i><i></i><span>✦</span></div><div class="choc125beam" aria-hidden="true"></div><div class="choc125vs">'+(hasTarget?'CHOC ASTRAL':'ATTAQUE DIRECTE')+'</div></div>'+(enemy?guard:attack)+'</section>';
}

function choc125Preview(e){
 const hasTarget=!!(e.b&&cards[e.b]),enemy=e.side==='e',opponent=enemy?'p':'e';
 const role=side=>side==='p'?'Ton jeu':name('e');
 const frame=(id,side,label,power,stat)=>'<div class="choc125preunit '+(label==='Attaquant'?'attacker':'defender')+'"><div class="choc125prerole">'+esc(role(side))+' · '+label+'</div><div class="choc125precard">'+(id?cardHTML(cards[id]):'<div class="choc125prepv"><span aria-hidden="true">✦</span><strong>POINTS DE VIE</strong></div>')+'</div><div class="choc125prepower">'+(id?stat+' <b>'+esc(String(power))+'</b>':'Attaque directe')+'</div></div>';
 const a=frame(e.a,e.side,'Attaquant',e.ap,'ATK'),b=frame(hasTarget?e.b:null,opponent,'Cible',e.dp,e.stance==='DEF'?'DEF':'ATK');
 return '<div class="cine-screen choc125pre" style="--rate:1;--duration:2000ms"><div class="cine-vignette"></div><div class="cine-top"><span>ASTRALYS</span><button onclick="skipCinematics()">Passer ▸▸</button></div><div class="cine-title">PRÉPARATION DU COMBAT</div><div class="choc125pregrid">'+a+'<span class="choc125prevs">VS</span>'+b+'</div><div class="choc125prenote">Le choc astral va commencer</div><div class="cine-progress"></div></div>';
}

/* Premium invocation presentation. Consumes public, resolved events only. */
function premiumCinema15(e){
 const card=(id,cls='')=>'<div class="p15card '+cls+'">'+fxCard(cards[id]?id:null)+'</div>';
 const names=ids=>ids.map(id=>cards[id]?.name||'Carte face cachée').join(' · ');
 const altar='<div class="p15altar" aria-hidden="true"><i></i><i></i><i></i></div>';
 const portal='<div class="p15portal"><div class="p15hole" aria-hidden="true"><i></i><i></i></div><b>CIMETIÈRE</b></div>';
 const stage=(kind,contents)=>'<section class="p15stage '+kind+'">'+altar+contents+'</section>';
 const rejects=ids=>ids.length?'<div class="p15rejects">'+ids.slice(0,5).map((id,i)=>'<div class="p15reject" style="--i:'+i+'">'+card(id)+'</div>').join('')+portal+'<p>'+esc(names(ids))+' → cimetière</p></div>':'';
 if(e.kind==='fusion'&&e.steps?.length){
   const f=e.steps[0],equip=f.kind==='equip'||f.kind==='equipReverse',fail=f.kind==='fail';
   const rejected=fail?[f.a,...(f.detached||[])]:f.detached||[];
   const bonus=equip?cards[f.reverse||f.kind==='equipReverse'?f.a:f.b]:null;
   const body=stage('p15combine '+(fail?'p15fail':equip?'p15equip':'p15fusion')+(rejected.length?' p15hasreject':''),
     '<div class="p15sources">'+card(f.a,'p15left')+card(f.b,'p15right')+'</div><div class="p15energy" aria-hidden="true"><i></i><i></i><b>'+(fail?'×':equip?'＋':'✦')+'</b></div>'+card(f.out,'p15result')+
     (equip&&bonus?'<div class="p15bonus">+'+esc(String(bonus.a||0))+' ATK · +'+esc(String(bonus.d||0))+' DEF</div>':'')+rejects(rejected));
   return {title:fail?'FUSION INCOMPATIBLE':equip?'ÉQUIPEMENT COMPATIBLE':'FUSION RÉUSSIE',sub:(e.number||1)+' / '+(e.total||1)+' · '+(fail?'Carte restante : ': '')+(cards[f.out]?.name||'Carte')+(rejected.length?' · '+rejected.length+' carte(s) au cimetière':''),body,dur:rejected.length?3200:equip?1800:3000};
 }
 if(e.kind==='grave15'&&e.ids?.length){
   const ids=e.ids.slice();
   return {title:e.reason==='equipment'?'ÉQUIPEMENT INCOMPATIBLE':'CIMETIÈRE ASTRAL',sub:names(ids)+' → cimetière',body:stage('p15grave',rejects(ids)),dur:1100};
 }
 if(e.kind==='equip15'){
   const body=stage('p15combine p15equip','<div class="p15sources">'+card(e.target,'p15left')+card(e.id,'p15right')+'</div><div class="p15energy" aria-hidden="true"><i></i><i></i><b>＋</b></div>'+card(e.target,'p15result')+'<div class="p15bonus">+'+esc(String(e.atk))+' ATK · +'+esc(String(e.def))+' DEF</div>');
   return {title:'ÉQUIPEMENT COMPATIBLE',sub:names([e.id])+' équipe '+names([e.target]),body,dur:1800};
 }
 if(e.kind==='summon'||e.kind==='hidden'){
   return {title:e.kind==='hidden'?'CARTE FACE CACHÉE':e.mode==='def'?'GARDE DÉFENSIVE':'INVOCATION ASTRALE',sub:e.kind==='hidden'?'Pose secrète':names([e.id])+(e.mode==='def'?' · Défense':' · Attaque'),body:stage('p15summon',card(e.kind==='hidden'?null:e.id,'p15result')),dur:e.kind==='hidden'?1350:2100};
 }
 return null;
}
