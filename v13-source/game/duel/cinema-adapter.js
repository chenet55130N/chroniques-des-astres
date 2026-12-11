/* Private adapter contract: only resolved/referee-redacted snapshots reach this renderer. */
const cards=Object.create(null), game={online:true};
const cinemaTiming133=AstralysCinemaTiming.create();
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const media=x=>x?.art?.startsWith('data:image/')?x.art:new URL(x.art,new URL('../',document.baseURI)).href;
const fxImage=id=>id&&cards[id]?'<img class="cine-art" src="'+esc(media(cards[id]))+'" alt="'+esc(cards[id].name)+'">':'<div class="cine-back back"><span>✦</span></div>';
const fxCard=id=>id&&cards[id]?'<div class="cine-card">'+fxImage(id)+'<strong>'+esc(cards[id].name)+'</strong>'+
  (cinemaCurrent?.power?.id===id?'<small>ATK '+esc(cinemaCurrent.power.atk)+' · DEF '+esc(cinemaCurrent.power.def)+'</small>':'')+'</div>':'<div class="cine-card">'+fxImage(null)+'<strong>Carte face cachée</strong></div>';
const name=s=>s==='p'?'Ton jeu':'Adversaire', reducedArena114=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const arenaIds114=['T0','T1','T2','T3','T4'], arenaPath114=id=>new URL('../arenas114-real/'+id+'.webp',document.baseURI).href;
let cinemaCurrent=null,timer=0,serial=null,fxSpeed=1;
const screen='duel', queue=[], audio11Prefs={effects:true},audio11Voices=new Set();
let audio11Ctx=null,audio11FxGain=null,enabled=false,sfx=null;
const audio11Enabled=()=>enabled;
const tracks={summon:'03_invocation',hidden:'02_pose',battle:'04_attaque',magic:'05_magie',
  terrain:'05_magie',trap26:'08_piege',effectsB2:'06_blocage',fusion:'09_fusion',
  ritual:'10_sacrifice',equip15:'05_magie',grave15:'07_destruction',stance:'02_pose'};
function audio(e){
  if(!enabled)return;
  const file=tracks[e.kind];if(!file)return;
  try{sfx?.pause();sfx=new Audio(new URL('../audio_rc11/'+file+'.mp3',document.baseURI).href);sfx.volume=.45;sfx.play().catch(()=>{});}catch{}
}
function unlock(){
  if(enabled)return;
  try{
    audio11Ctx??=new AudioContext();audio11FxGain??=audio11Ctx.createGain();
    audio11FxGain.gain.value=.45;audio11FxGain.connect(audio11Ctx.destination);
    audio11Ctx.resume().catch(()=>{});
  }catch{}
  enabled=true;
}
function stopFrame(){clearTimeout(timer);AstralysHarmony183.stop();AstralysCelestial18.stop();ScratchAudio143.stop();sfx?.pause();}
function skip(){stopFrame();queue.length=0;cinemaCurrent=null;const root=document.getElementById('cinema');root.hidden=true;root.replaceChildren();}
function reset(){skip();serial=null;}
function renderFrame(root,e,{title,sub,body,dur,cl,speed=1,celestial=null}){
  ({title,sub}=AstralysHarmony183.concise(e,title,sub));
  root.hidden=false;
  root.innerHTML='<div class="cine-screen '+cl+'" style="--rate:'+(1/speed)+';--duration:'+((celestial?.baseDur||dur)/speed)+'ms"><div class="cine-top"><span>ASTRALYS</span><button type="button" data-skip-cine>Passer ▸▸</button></div><div class="cine-title">'+esc(title)+'</div>'+body+'<div class="cine-sub">'+esc(sub||'')+'</div><div class="cine-progress"></div></div>';
  if(celestial)AstralysCelestial18.start(root.firstElementChild,celestial,speed,e);
  else AstralysHarmony183.start(root.firstElementChild,dur/speed,e);
}
function advance(){
  stopFrame();
  const root=document.getElementById('cinema'), e=queue.shift();
  if(!e){skip();return;}
  cinemaCurrent=e;e.g=game;
  const speed=e.side==='e'&&e.kind==='fusion'?.6:1;
  if(e.kind==='battle'&&!e.trapped&&cards[e.a]){
    const impact=()=>{
      if(cinemaCurrent!==e)return;
      stopFrame();
      const dur=scratchLoser143(e)?2900:2300;
      renderFrame(root,e,{title:e.b?'CHOC ASTRAL':'ATTAQUE DIRECTE',sub:e.result,
        body:AstralysHarmony183.backdrop+choc125Body(e),dur,cl:'h18 h18combat battle choc125'+(scratchLoser143(e)?' scratch-demo':'')});
      audio(e);ScratchAudio143.schedule(e,dur,1);timer=setTimeout(advance,dur);
    };
    const plan=cinemaTiming133.plan(game,1,e,reducedArena114());
    const pre=plan.prelude||1500;
    root.hidden=false;root.innerHTML=AstralysHarmony183.preview(e,pre).replace('onclick="skipCinematics()"','data-skip-cine');
    AstralysHarmony183.start(root.firstElementChild,pre,e);
    timer=setTimeout(impact,pre);return;
  }
  const celestial=!reducedArena114()?AstralysCelestial18.scene(e):null;
  const scene=celestial||AstralysHarmony183.scene(e)||premiumCinema15(e);
  if(!scene){advance();return;}
  renderFrame(root,e,{...scene,cl:scene.cl||'h18 h18fallback premium15',speed,celestial});audio(e);
  timer=setTimeout(advance,AstralysHarmony183.hasDetails(e)?Math.min(4000,scene.dur/speed):scene.dur/speed);
}
function accept(trail){
  const n=trail?.at(-1)?.n||0;
  if(serial===null){serial=n;return;}
  const recent=(trail||[]).filter(x=>x.n>serial);
  serial=Math.max(serial,n);
  if(!fxSpeed||reducedArena114())return;
  if(recent.length)for(const {cues} of recent.slice(-2))for(const e of cues){
    for(const c of e.cards||[])cards[c.id]=c;
    if(e.kind!=='effectsB2'&&queue.length<8)queue.push(e);
  }
  if(queue.length&&!cinemaCurrent)advance();
}
function toggle(){fxSpeed=fxSpeed?0:1;if(!fxSpeed)skip();return !!fxSpeed;}
document.addEventListener('pointerdown',unlock,{once:true});
document.addEventListener('click',e=>{if(e.target.closest('#cinema button')){e.stopPropagation();skip();}});
return {accept,reset,toggle};
