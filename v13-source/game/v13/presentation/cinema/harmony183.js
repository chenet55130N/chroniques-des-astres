/* V18.3 — shared HD sanctuary for combat, effects and transitions.
   Consumes public resolved events only. No game-state mutations. */
const AstralysHarmony183=(()=>{
 const backdrop='<div class="c18stage h18backdrop" aria-hidden="true"><div class="c18background"></div><div class="c18portrait"></div><div class="c18shade"></div><canvas class="c18back" aria-hidden="true"></canvas><canvas class="c18front" aria-hidden="true"></canvas><div class="c18phase" hidden></div></div>';
 let raf=0;
 const nameOf=id=>cards[id]?.name||'Carte';
 const card=id=>fxCard(cards[id]?id:null);
 const sig=(icon,label)=>'<div class="h18sig"><span>'+esc(String(icon||'✦'))+'</span><strong>'+esc(label)+'</strong></div>';
 const effect=(kind,title,sub,body,phase,dur)=>({title,sub,body:backdrop+'<div class="h18effect '+kind+'"><div class="h18aura" aria-hidden="true"></div><div class="h18ray" aria-hidden="true"></div><div class="h18ring" aria-hidden="true"></div><div class="h18object">'+body+'</div><div class="h18phase">'+esc(phase)+'</div></div>',dur,cl:'h18 h18effectscreen '+kind});
 function scene(e){
  const step=e.kind==='fusion'?e.steps?.[0]:null;
  if(e.kind==='equip15'||step&&['equip','equipReverse'].includes(step.kind)){
   const id=step?(step.reverse||step.kind==='equipReverse'?step.a:step.b):e.id,target=step?step.out:e.target,c=cards[id];
   if(!c||!cards[target])return null;
   const atk=e.atk??c.a??0,def=e.def??c.d??0;
   return effect('equip','ÉQUIPEMENT COMPATIBLE',nameOf(target)+' · '+(atk>=0?'+':'')+atk+' ATK · '+(def>=0?'+':'')+def+' DEF','<div class="h18equip">'+card(target)+'<b>＋</b>'+card(id)+'</div>','L’équipement renforce la créature',3000);
  }
  if(e.kind==='ritual'){
   const ids=(Array.isArray(e.ids)?e.ids:[]).filter(id=>cards[id]),offering=ids.length?'<div class="h18offerings">'+ids.slice(0,5).map(card).join('')+(ids.length>5?'<b>+'+(ids.length-5)+'</b>':'')+'</div>':'';
   const label=e.icon==='♥'?'CONVERSION VITALE':'SACRIFICE ASTRAL';
   const object=offering+(e.recovered?card(e.recovered):sig(e.icon,label));
   return effect(e.recovered?'recovery':ids.length?'offering':'vital','SACRIFICE ASTRAL',String(e.result||'Rituel accompli'),object,e.recovered?'Carte récupérée':ids.length?'Énergie des offrandes':'Transfert de l’énergie astrale',ids.length||e.recovered?3200:3000);
  }
  if(e.kind==='magic'||e.kind==='effectsB2'||e.kind==='trap26'){
   const trap=e.kind==='trap26',buff=e.kind==='effectsB2',title=trap?'PIÈGE RÉVÉLÉ':buff?'EFFETS ACTIFS':'SORT ACTIVÉ',kind=trap?'trap':buff?'buff':'spell';
   return effect(kind,title,nameOf(e.id)+(e.result?' · '+String(e.result):''),cards[e.id]?card(e.id):sig(trap?'◇':'✧',title),trap?'Le piège interrompt le combat':buff?'Bonus et effets avant le choc':'Énergie du sort',trap?3000:buff?2500:2600);
  }
  if(e.kind==='hidden')return effect('hidden','CARTE FACE CACHÉE',e.mode==='def'?'Posture défensive':'Pose secrète',card(null),'Identité de la carte dissimulée',2100);
  if(e.kind==='stance')return effect('stance'+(e.mode==='atk'?' h18stance-atk':''),'CHANGEMENT DE POSTURE',nameOf(e.id)+' · '+(e.mode==='def'?'Défense':'Attaque'),card(e.id),'Nouvelle posture',1600);
  if(e.kind==='terrain'){
   const terrain=cards[e.id],visual=typeof arenaPath114==='function'&&arenaIds114.includes(e.id)?'<div class="h18terraincard"><img src="'+esc(arenaPath114(e.id))+'" alt=""><strong>'+esc(nameOf(e.id))+'</strong></div>':terrain?card(e.id):sig('✧','ÉNERGIE DU TERRAIN');
   return effect('terrain','MÉTAMORPHOSE DU TERRAIN',nameOf(e.id)+(terrain?.desc?' · '+terrain.desc:''),visual,'Transition vers le nouveau terrain',2600);
  }
  // Existing battle bodies keep the proven scratch overlay and timing.
  return null;
 }
 function preview(e,dur){
  const role=s=>s==='p'?'Ton jeu':name('e'),target=e.side==='e'?'p':'e';
  const unit=(id,side,label,power,stat)=>'<div class="h18preunit"><div class="h18role">'+esc(role(side))+' · '+label+'</div>'+(id?card(id):'<div class="h18pv"><span>✦</span><strong>POINTS DE VIE</strong></div>')+'<div class="h18power">'+(id?stat+' '+esc(String(power)):'Attaque directe')+'</div></div>';
  return '<div class="cine-screen h18 h18pre" style="--rate:1;--duration:'+dur+'ms"><div class="cine-vignette"></div><div class="cine-top"><span>ASTRALYS</span><button onclick="skipCinematics()">Passer ▸▸</button></div><div class="cine-title">PRÉPARATION DU COMBAT</div>'+backdrop+'<div class="h18pregrid">'+unit(e.a,e.side,'Attaquant',e.ap,'ATK')+'<b class="h18vs">VS</b>'+unit(e.b&&cards[e.b]?e.b:null,target,'Cible',e.dp,e.stance==='DEF'?'DEF':'ATK')+'</div><div class="cine-sub">'+(e.b?'Le choc astral va commencer':'Les points de vie sont exposés')+'</div><div class="cine-progress"></div></div>';
 }
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;}
 function start(screen,dur,event){
  stop();const root=screen?.querySelector('.h18backdrop');if(!root||reducedArena114())return;
  const started=performance.now();let last=-Infinity;
  function tick(now){if(!screen.isConnected||cinemaCurrent!==event||event.g!==game){stop();return;}
   // Cap background rendering to 30 FPS; native foreground animations stay synchronized with audio.
   if(now-last>=33&&root.clientWidth&&root.clientHeight){last=now;Celestial18.draw(root,Math.min(1,(now-started)/dur));}
   if(now-started<dur)raf=requestAnimationFrame(tick);else raf=0;
  }
  raf=requestAnimationFrame(tick);
 }
 return Object.freeze({backdrop,scene,preview,start,stop});
})();
