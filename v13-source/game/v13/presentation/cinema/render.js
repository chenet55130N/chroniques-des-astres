/* V14.3: resolved clash only; no rule, save or deck mutations. */
function scratchLoser143(e){
 if(e?.kind!=='battle'||e.trapped||!e.b||!cards[e.b]||!cards[e.a]||!Number.isFinite(e.ap)||!Number.isFinite(e.dp)||e.ap===e.dp)return null;
 // Portraits are attacker (left), defender (right), for both players.
 if(e.removedAttacker&&e.removedDefender)return null;
 if(e.removedAttacker===true)return 'left';
 if(e.removedDefender===true)return 'right';
 return e.ap<e.dp?'left':'right';
}
function scratchOverlay143(){
 const paths=[['M40 204 Q92 134 216 27','M35 210 Q94 135 220 23 Q153 110 35 210Z'],['M72 235 Q133 152 249 54','M68 240 Q138 149 254 50 Q178 142 68 240Z'],['M111 252 Q170 173 279 87','M106 256 Q173 170 283 82 Q218 172 106 256Z']];
 const sparks=[[77,-67],[-70,-39],[61,48],[-38,62],[93,8],[-87,19],[24,-91],[-19,88],[52,-24],[-48,31]];
 return '<div class="scratch-overlay" aria-hidden="true"><svg viewBox="0 0 300 260" preserveAspectRatio="xMidYMid meet">'+paths.map(([halo,core],i)=>'<g class="scratch-mark mark'+(i+1)+'"><path class="scratch-halo" d="'+halo+'"/><path class="scratch-core" d="'+core+'"/></g>').join('')+'</svg><div class="scratch-sparks">'+sparks.map(([x,y],i)=>'<i style="--dx:'+x+'px;--dy:'+y+'px;--ang:'+(i*29)+'deg;--delay:'+((i%3)*.02)+'"></i>').join('')+'</div></div>';
}
/* Same procedural lacération sound as the approved studio; shared game audio bus. */
const ScratchAudio143=(()=>{
 let ctxCache=null,buffer=null;const timers=new Set(),active=new Set();
 function stop(){for(const t of timers)clearTimeout(t);timers.clear();for(const source of active){try{source.stop();}catch{}}active.clear();}
 function prepare(ctx){
  if(ctxCache===ctx&&buffer)return buffer;
  ctxCache=ctx;const sr=ctx.sampleRate,n=Math.ceil(sr*.125);buffer=ctx.createBuffer(1,n,sr);const data=buffer.getChannelData(0);
  let seed=81423,low=0,slow=0,prev=0;const reson=[0,0,0],old=[0,0,0],freq=[1350,2470,3900],r=[.94,.91,.86];
  for(let i=0;i<n;i++){const t=i/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const w=seed/2147483648-1;low+=.21*(w-low);slow+=.018*(w-slow);const rough=low-slow;
   const tooth=.24+.76*Math.pow(Math.abs(Math.sin(2*Math.PI*92*t+1.3*Math.sin(2*Math.PI*39*t))),.7);
   const env=Math.min(1,t/.002)*Math.exp(-t/.033)*Math.min(1,(.125-t)/.018);
   const impulse=(rough*.8+(w-prev)*.14)*tooth*env;prev=w;let ring=0;
   for(let j=0;j<3;j++){const v=2*r[j]*Math.cos(2*Math.PI*freq[j]/sr)*reson[j]-r[j]*r[j]*old[j]+impulse*.12;old[j]=reson[j];reson[j]=v;ring+=v;}
   data[i]=Math.tanh(2.2*(impulse+ring*.43))*.7;
  }return buffer;
 }
 function hit(claw,side,speed,e){
  if(cinemaCurrent!==e||e.g!==game||screen!=='duel'||!fxSpeed||!audio11Enabled()||!audio11Prefs.effects||!audio11Ctx||audio11Ctx.state!=='running')return;
  try{const ctx=audio11Ctx,src=ctx.createBufferSource(),g=ctx.createGain();let pan=null;src.buffer=prepare(ctx);src.playbackRate.value=[1,.94,1.07][claw]*Math.max(.5,Math.min(2,speed));g.gain.value=.64*[.9,.76,.82][claw];src.connect(g);
   if(ctx.createStereoPanner){pan=ctx.createStereoPanner();pan.pan.value=side==='left'?-.32:.32;g.connect(pan);pan.connect(audio11FxGain);}else g.connect(audio11FxGain);
   active.add(src);audio11Voices.add(src);src.onended=()=>{active.delete(src);audio11Voices.delete(src);src.disconnect();g.disconnect();if(pan)pan.disconnect();};src.start();
  }catch{}
 }
 function schedule(e,dur,speed){stop();const side=scratchLoser143(e);if(!side||!fxSpeed||!audio11Enabled()||!audio11Prefs.effects)return;
  [.43,.465,.50].forEach((ratio,i)=>{const t=setTimeout(()=>{timers.delete(t);hit(i,side,speed,e);},dur*ratio/speed);timers.add(t);});
 }
 return Object.freeze({schedule,stop});
})();

function choc125Body(e){
 const hasTarget=!!(e.b&&cards[e.b]),attacker=cards[e.a];
 const enemy=e.side==='e',opponent=enemy?'p':'e';
 const loser=scratchLoser143(e),portrait=(side,art)=>'<div class="choc125portrait '+side+(loser===side?' scratched':'')+'">'+art+(loser===side?scratchOverlay143():'')+'</div>';
 const role=(side)=>side==='p'?'Ton jeu':name('e');
 const badge=(id,label,power,kind,side,cls)=>'<div class="choc125rail '+cls+'"><div class="choc125thumb">'+(id?fxImage(id):'<span aria-hidden="true">✦</span>')+'</div><div class="choc125label"><small>'+esc(role(side))+' · '+label+'</small><strong>'+esc(id&&cards[id]?cards[id].name:e.target||role(side))+'</strong></div><div class="choc125stat"><small>'+kind+'</small><b>'+esc(String(power))+'</b></div></div>';
 const attack=badge(e.a,'Attaquant',e.ap,'ATK',e.side,'attack');
 const guard=badge(hasTarget?e.b:null,hasTarget?'Cible':'Attaque directe',hasTarget?e.dp:'PV',hasTarget?(e.stance==='DEF'?'DEF':'ATK'):'CIBLE',opponent,'guard');
 return '<section class="choc125scene'+(hasTarget?'':' direct')+'">'+(enemy?attack:guard)+'<div class="choc125stage"><div class="choc125stars" aria-hidden="true"></div>'+portrait('left',fxImage(e.a))+portrait('right',hasTarget?fxImage(e.b):'<div class="choc125direct"><i></i><b>✧</b><span>POINTS DE VIE</span></div>')+'<div class="choc125energy" aria-hidden="true"><i></i><i></i><i></i><span>✦</span></div><div class="choc125beam" aria-hidden="true"></div><div class="choc125vs">'+(hasTarget?'CHOC ASTRAL':'ATTAQUE DIRECTE')+'</div></div>'+(enemy?guard:attack)+'</section>';
}

function combatPreviewStats(power, compared) {
 return ['atk','def'].map(stat=>{
  const text=stat.toUpperCase()+' '+esc(power[stat]>=100000000?'∞':String(power[stat]));
  return stat===compared?'<b>'+text+'</b>':text;
 }).join(' · ');
}

function choc125Preview(e){
 const hasTarget=!!(e.b&&cards[e.b]),enemy=e.side==='e',opponent=enemy?'p':'e';
 const role=side=>side==='p'?'Ton jeu':name('e');
 const frame=(id,side,label,power,stat,stats)=>'<div class="choc125preunit '+(label==='Attaquant'?'attacker':'defender')+'"><div class="choc125prerole">'+esc(role(side))+' · '+label+'</div><div class="choc125precard">'+(id?fxCard(id):'<div class="choc125prepv"><span aria-hidden="true">✦</span><strong>POINTS DE VIE</strong></div>')+'</div><div class="choc125prepower">'+(id?(stats?combatPreviewStats(stats,stat.toLowerCase()):stat+' <b>'+esc(String(power))+'</b>'):'Attaque directe')+'</div></div>';
 const a=frame(e.a,e.side,'Attaquant',e.ap,'ATK',e.attackerPower),b=frame(hasTarget?e.b:null,opponent,'Cible',e.dp,e.stance==='DEF'?'DEF':'ATK',e.defenderPower);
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
   if(fail)return {title:'FUSION INCOMPATIBLE — CIMETIÈRE',sub:names(rejected)+' → cimetière · Carte conservée : '+names([f.out]),body:stage('p15grave p15fail',rejects(rejected)),dur:3000};
   const body=stage('p15combine '+(fail?'p15fail':equip?'p15equip':'p15fusion')+(rejected.length?' p15hasreject':''),
     '<div class="p15sources">'+card(f.a,'p15left')+card(f.b,'p15right')+'</div><div class="p15energy" aria-hidden="true"><i></i><i></i><b>'+(fail?'×':equip?'＋':'✦')+'</b></div>'+card(f.out,'p15result')+
     rejects(rejected));
   return {title:fail?'FUSION INCOMPATIBLE':equip?'ÉQUIPEMENT COMPATIBLE':'FUSION RÉUSSIE',sub:(e.number||1)+' / '+(e.total||1)+' · '+(fail?'Carte restante : ': '')+(cards[f.out]?.name||'Carte')+(rejected.length?' · '+rejected.length+' carte(s) au cimetière':''),body,dur:rejected.length?3200:equip?1800:3000};
 }
 if(e.kind==='grave15'&&e.ids?.length){
   const ids=e.ids.slice();
   return {title:e.reason==='equipment'?'ÉQUIPEMENT INCOMPATIBLE':'CIMETIÈRE ASTRAL',sub:names(ids)+' → cimetière',body:stage('p15grave',rejects(ids)),dur:3000};
 }
 if(e.kind==='equip15'){
   const body=stage('p15combine p15equip','<div class="p15sources">'+card(e.target,'p15left')+card(e.id,'p15right')+'</div><div class="p15energy" aria-hidden="true"><i></i><i></i><b>＋</b></div>'+card(e.target,'p15result'));
   return {title:'ÉQUIPEMENT COMPATIBLE',sub:names([e.id])+' équipe '+names([e.target]),body,dur:1800};
 }
 if(e.kind==='ritual'){
   const ids=Array.isArray(e.ids)?e.ids:[];
   // A ritual can consume cards, PV or simply change a unit. Do not infer grave movements from ritual sources.
   const offerings=ids.length?'<div class="p15sources" style="display:flex;justify-content:center;gap:3%;inset:5% 2% auto">'+ids.slice(0,3).map((id,i)=>card(id,i===0?'p15left':i===2?'p15right':'')).join('')+(ids.length>3?'<span style="color:#ffe8b5;font-weight:bold">+'+(ids.length-3)+'</span>':'')+'</div>':'';
   const reward=e.recovered?card(e.recovered,'p15result'):'<div class="p15result" style="display:grid;place-items:center;font-size:clamp(44px,17cqw,100px);color:#fff0bf;text-shadow:0 0 24px #d4a0ff" aria-hidden="true">'+esc(String(e.icon||'✦'))+'</div>';
   return {title:'SACRIFICE ASTRAL',sub:String(e.result||'Rituel accompli'),body:stage('p15ritual',offerings+'<div class="p15energy" aria-hidden="true"><i></i><i></i><b>✦</b></div>'+reward),dur:2800};
 }
 if(e.kind==='magic'||e.kind==='effectsB2'){
   const effect=e.kind==='effectsB2';
   return {title:effect?'EFFETS ACTIFS':'SORT ACTIVÉ',sub:names([e.id])+(e.result?' · '+String(e.result):''),body:stage('p15summon p15spell','<div class="p15energy" aria-hidden="true"><i></i><i></i><b>✧</b></div>'+card(e.id,'p15result')),dur:effect?2300:1900};
 }
 if(e.kind==='summon'||e.kind==='hidden'){
   return {title:e.kind==='hidden'?'CARTE FACE CACHÉE':e.mode==='def'?'GARDE DÉFENSIVE':'INVOCATION ASTRALE',sub:e.kind==='hidden'?'Pose secrète':names([e.id])+(e.mode==='def'?' · Défense':' · Attaque'),body:stage('p15summon',card(e.kind==='hidden'?null:e.id,'p15result')),dur:e.kind==='hidden'?1350:2100};
 }
 return null;
}
