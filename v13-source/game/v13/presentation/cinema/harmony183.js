/* V18.3 — shared HD sanctuary for combat, effects and transitions.
   Consumes public resolved events only. No game-state mutations. */
const AstralysHarmony183=(()=>{
 const backdrop='<div class="c18stage h18backdrop" aria-hidden="true"><div class="c18background"></div><div class="c18portrait"></div><div class="c18shade"></div><canvas class="c18back" aria-hidden="true"></canvas><canvas class="c18front" aria-hidden="true"></canvas><div class="c18phase" hidden></div></div>';
 let raf=0;
 const nameOf=id=>cards[id]?.name||'Carte';
 const card=id=>fxCard(cards[id]?id:null);
 const sig=(icon,label)=>'<div class="h18sig"><span>'+esc(String(icon||'✦'))+'</span><strong>'+esc(label)+'</strong></div>';
 const effect=(kind,title,sub,body,phase,dur)=>({title,sub,body:backdrop+'<div class="h18effect '+kind+'"><div class="h18aura" aria-hidden="true"></div><div class="h18ray" aria-hidden="true"></div><div class="h18ring" aria-hidden="true"></div><div class="h18object">'+body+'</div><div class="h18phase">'+esc(phase)+'</div></div>',dur,cl:'h18 h18effectscreen '+kind});
 // Crown sequences use only the committed event; no rule, save or UI mutation.
 function crownScene(e){
  const final=e.kind==='crownActivate',ids=e.ids||[],n=ids.length;
  if(final?n!==8:n<2||n>4)return null;
  const pieces=ids.map((id,i)=>{
   const x=final?[14,38,62,86][i%4]:((i+0.5)/n)*100,y=final?(i<4?25:75):50;
   return '<div class="crown-piece" style="--x:'+x+'%;--y:'+y+'%"><img src="'+esc(art(cards[id]))+'" alt="'+esc(nameOf(id))+'"></div>';
  }).join('');
  const seals=final?'<div class="crown-seals">'+['VIE','FORGE','OCEAN','CIEUX'].map((file,i)=>'<div><img src="./celestial/seals/'+file+'.webp" alt=""><span>'+['Vie','Forge','Océans','Cieux'][i]+'</span></div>').join('')+'</div>':'';
  const restored=final?'<img class="crown-relic" src="'+esc(art(cards.R_COURONNE))+'" alt="Couronne astrale restaurée">':'<div class="crown-merged"><div class="cine-back back" aria-label="Pré-fusion face cachée"></div><strong>'+n+' fragments réunis</strong></div>';
  const enemy=final?'<div class="crown-enemy"><img src="./assets/neantor.jpg" alt=""><div><strong>NÉANTOR</strong><div class="crown-hp" aria-label="Immortalité brisée, '+e.hp+' PV"><b class="crown-infinity">∞</b><b class="crown-mortal">'+Number(e.hp).toLocaleString('fr-FR')+' PV</b></div></div></div>':'';
  return {title:final?'LA COURONNE ASTRALE EST RESTAURÉE':'PRÉ-FUSION ASTRALE',sub:final?'Immortalité brisée · Néantor devient vulnérable':n+' fragments · Une carte face cachée',body:backdrop+'<section class="crown-scene '+(final?'crown-final':'crown-partial')+'" aria-label="'+(final?'Activation de la Couronne':'Pré-fusion de '+n+' fragments')+'">'+seals+'<div class="crown-orbit"><div class="crown-halo" aria-hidden="true"></div>'+pieces+'<div class="crown-flare" aria-hidden="true"></div>'+restored+'<div class="crown-wave" aria-hidden="true"></div></div>'+enemy+'</section>',dur:final?5600:2700,cl:'h18 crown-cinematic'};
 }
 function scene(e){
  if(e.kind==='crownPartial'||e.kind==='crownActivate')return crownScene(e);
  const step=e.kind==='fusion'?e.steps?.[0]:null;
  if(e.kind==='equip15'||step&&['equip','equipReverse'].includes(step.kind)){
   const id=step?(step.reverse||step.kind==='equipReverse'?step.a:step.b):e.id,target=step?step.out:e.target,c=cards[id];
   if(!c||!cards[target])return null;
   return effect('equip','ÉQUIPEMENT COMPATIBLE',nameOf(target),'<div class="h18equip">'+card(target)+'<b>＋</b>'+card(id)+'</div>','L’équipement renforce la créature',3000);
  }
  if(e.kind==='ritual'){
   const ids=(Array.isArray(e.ids)?e.ids:[]).filter(id=>cards[id]),offering=ids.length?'<div class="h18offerings">'+ids.slice(0,5).map(card).join('')+(ids.length>5?'<b>+'+(ids.length-5)+'</b>':'')+'</div>':'';
   const label=concise(e,e.icon==='♥'?'CONVERSION VITALE':'SACRIFICE ASTRAL','').title;
   const object=offering+(e.recovered?card(e.recovered):sig(e.icon,label));
   return effect(e.recovered?'recovery':ids.length?'offering':'vital',label,String(e.result||'Rituel accompli'),object,e.recovered?'Carte récupérée':ids.length?'Énergie des offrandes':'Transfert de l’énergie astrale',ids.length||e.recovered?3200:3000);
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
  const unit=(id,side,label,power,stat,stats)=>'<div class="h18preunit"><div class="h18role">'+esc(role(side))+' · '+label+'</div>'+(id?card(id):'<div class="h18pv"><span>✦</span><strong>POINTS DE VIE</strong></div>')+'<div class="h18power">'+(id?(stats?combatPreviewStats(stats,stat.toLowerCase()):stat+' '+esc(String(power))):'Attaque directe')+'</div></div>';
  return '<div class="cine-screen h18 h18pre" style="--rate:1;--duration:'+dur+'ms"><div class="cine-vignette"></div><div class="cine-top"><span>ASTRALYS</span><button onclick="skipCinematics()">Passer ▸▸</button></div><div class="cine-title">PRÉPARATION DU COMBAT</div>'+backdrop+'<div class="h18pregrid">'+unit(e.a,e.side,'Attaquant',e.ap,'ATK',e.attackerPower)+'<b class="h18vs">VS</b>'+unit(e.b&&cards[e.b]?e.b:null,target,'Cible',e.dp,e.stance==='DEF'?'DEF':'ATK',e.defenderPower)+'</div><div class="cine-sub">'+(e.b?'Le choc astral va commencer':'Les points de vie sont exposés')+'</div><div class="cine-progress"></div></div>';
 }

 const summary=function summary(e,title,sub,card={}){
 const ritual={vital:["Conversion vitale",""],heal:["Offrande vitale","1 monstre sacrifié"],echo:["Écho des âmes","1 monstre sacrifié · 1 carte en main"],revive:["Résurrection astrale","2 monstres sacrifiés · 1 carte en main"],adapt:["Adaptation astrale","Main défaussée · avantage astral 3 tours · adversaire +1 tour"],rage:["Rage collective","+1000 ATK ce tour · DEF à 0 définitivement"],breath:["Dernier souffle","Protection mortelle : survie à 100 PV · perte main et monstres"],rebirth:["Renaissance collective","3 monstres ressuscités en défense · ATK/DEF ÷2 définitivement · pas d’attaque ce tour"],knowledge:["Offrande du savoir","1 carte en main · 10 cartes au cimetière"],domain:["Domination territoriale","2 monstres sacrifiés · effets du terrain ×2 (3 tours)"],time:["Distorsion temporelle","Main défaussée · +1 tour · adversaire : 2 tours"],eclipse:["Éclipse totale","2 monstres sacrifiés · équipements, terrains et astres neutralisés (2 cycles)"],awakening:["Éveil primordial","2 monstres sacrifiés · monstre évolué · −500 ATK/DEF par tour"]};
 const effects={K01:"ATK ×2 ce tour · destruction en fin de tour",K02:"2 attaques ce tour · immobilisation 2 tours",K03:"Indestructible 3 tours adverses · ATK à 0 définitivement",K04:"ATK ou DEF transférée · donneur à 0",K06:"Jusqu’à +3000 PV · −500 PV pendant 8 tours",K08:"Dégâts infligés → PV · dégâts reçus ×2 (3 tours)",K09:"Dégâts de combat aux PV neutralisés",K10:"Monstres adverses détruits · 100 PV restants · main défaussée",K11:"1 pose supplémentaire · aucune pose au prochain tour",K17:"ATK/DEF inversées (2 camps, 3 tours)",K20:"ATK/DEF ÷2 définitivement : alliés et 1 adversaire",R_AUBE:"1 monstre ressuscité · ATK/DEF ÷2",R_MIRAGES:"ATK/DEF et astre copiés ce tour",R_LUNE:"Prochaine attaque adverse annulée",R_FORGE:"+1000 ATK/DEF ce tour",R_MAREES:"PV des deux joueurs égalisés",R_CREPU:"1 monstre adverse banni",R_TEMPETE:"Monstres adverses immobilisés · pièges neutralisés (1 tour)",R_ETERNITE:"Protection mortelle : survie à 1 PV"};
 const actor=e.side==="e"?"Adversaire":"Toi",other=e.side==="e"?"Toi":"Adversaire",join=(...x)=>x.filter(Boolean).join(" · ");
 const raw=String(e.result||"").replace(/Joueur actif\s*:/gi,actor+" :").replace(/Camp opposé\s*:/gi,other+" :").replace(/monstre\(s\) adverse\(s\) retiré\(s\)/g,"monstre(s) adverse(s) détruit(s)").replace(/monstre\(s\) allié\(s\) retiré\(s\)/g,"monstre(s) allié(s) détruit(s)").replace(/Aucun changement de PV ou de monstre sur le terrain/g,"Aucun changement sur le terrain ni aux PV");
 const short=s=>{s=String(s||"").trim();return s.split(/\s+/).filter(w=>w!=="·"&&w!==":").length<=15&&s.length<=125?s:"";};
 const result=short(raw);let t=title,s="";
 if(e.kind==="ritual"){const r=ritual[e.ritualKey]||Object.values(ritual).find(x=>x[0]===e.result);if(r){t=r[0].toUpperCase();s=r[1];if(e.ritualKey==="knowledge"&&Number.isInteger(e.deckDiscarded))s="1 carte en main · "+e.deckDiscarded+" cartes au cimetière";if(["domain","eclipse"].includes(e.ritualKey)&&Number.isInteger(e.ritualCost))s=s.replace("2 monstres sacrifiés",e.ritualCost===1?"1 monstre sacrifié":e.ritualCost+" monstres sacrifiés");if(e.ritualKey==="vital")s=short(raw.split(" : ")[0])||"PV convertis en ATK/DEF";if(e.ritualKey==="heal")s=join(s,result&&/PV/.test(result)?result:"PV restaurés");}else{t=e.icon==="♥"?"CONVERSION VITALE":title;s=result||(e.recovered?"1 carte récupérée en main":e.ids?.length?e.ids.length+" cartes offertes":"");}if(s)s=join(actor,s);}
 else if(e.kind==="battle"){const x=[];if(e.removedAttacker)x.push("Attaquant détruit");if(e.removedDefender)x.push("Défenseur détruit");if(e.lost1)x.push(actor+" −"+e.lost1+" PV");if(e.lost2)x.push(other+" −"+e.lost2+" PV");s=x.length?x.join(" · "):result||"Aucun PV perdu";}
 else if(e.kind==="terrain"){t=card.name||title;s="Familles favorisées : +500 ATK/DEF · défavorisées : −500 (2 camps)";}
 else if(e.kind==="equip15"||e.kind==="fusion"&&["equip","equipReverse"].includes(e.steps?.[0]?.kind)){s=Number.isFinite(card.a)&&Number.isFinite(card.d)?join(actor,"+"+card.a+" ATK / +"+card.d+" DEF"):"Équipement appliqué";}
 else if(e.kind==="magic"||e.kind==="trap26"){t=card.name||title;if(e.kind==="trap26")s=result||"Attaque annulée";else if(effects[e.id])s=effects[e.id];else if(result)s=result;else if(["heal","heal2"].includes(card.effect))s="PV restaurés";else if(["burn","burn2"].includes(card.effect))s="PV adverses réduits";else if(card.effect==="destroy")s="1 monstre adverse détruit";else if(card.effect==="wipe")s="Monstres des deux camps détruits";else if(card.effect==="equipShield")s="+500 DEF · une destruction annulée";if(s&&!s.includes("Toi")&&!s.includes("Adversaire"))s=join(actor,s);}
 else if(e.kind==="effectsB2"){const bonus=raw.match(/Avantage astral\s*:\s*[^·]+/i)?.[0]?.match(/\+\d+\s+(?:ATK|DEF)/i)?.[0];s=bonus?"Avantage astral : "+bonus:"";}
 else if(e.kind==="fusion"){const f=e.steps?.[0],n=(f?.detached?.length||0)+(f?.kind==="fail"?1:0);s=f?.kind==="fail"?n+" carte(s) au cimetière · 1 carte conservée":join("Fusion réussie",n?n+" carte(s) au cimetière":"");}
 else if(e.kind==="grave15")s=(e.ids?.length||0)+" carte(s) au cimetière";
 else if(e.kind==="summon")s=join(actor,e.mode==="def"?"Monstre invoqué en défense":"Monstre invoqué en attaque",e.c18Rejected?.length?e.c18Rejected.length+" carte(s) au cimetière":"");
 else if(e.kind==="hidden")s=join(actor,"Carte posée face cachée");
 else if(e.kind==="stance")s=join(actor,e.mode==="def"?"Passage en défense":"Passage en attaque");
 else s=short(sub);
 return {title:String(t||title),sub:s};
};
 function hasDetails(e){return ['magic','ritual','trap26','terrain','equip15'].includes(e.kind)||e.kind==='fusion'&&['equip','equipReverse'].includes(e.steps?.[0]?.kind);}
 function concise(e,title,sub){if(e.kind==='crownPartial'||e.kind==='crownActivate')return {title,sub};const f=e.steps?.[0],id=e.kind==='fusion'&&f?(f.reverse||f.kind==='equipReverse'?f.a:f.b):e.id;if(!hasDetails(e)&&e.kind!=='battle')return {title,sub:''};const result=summary(e,title,sub,cards[id]||{});if(e.kind==='ritual'&&e.ritualKey==='rebirth')result.sub=(e.side==='e'?'Adversaire':'Toi')+' : 3 monstres en défense · ATK/DEF ÷2 définitivement · sans attaque ce tour';return result;}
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
 return Object.freeze({backdrop,scene,preview,start,stop,concise,hasDetails});
})();
