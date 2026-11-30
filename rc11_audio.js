
/* RC11 — audio V3 original, no generated arcade tones. */
const audio11Files=['01_pioche','02_pose','03_invocation','04_attaque','05_magie','06_blocage','07_destruction','08_piege','09_fusion','10_sacrifice','11_pacte','12_fragment','13_degats','14_feu','15_glace','16_foudre','17_tenebres','18_victoire','19_defaite','20_accueil','21_duel','22_critique','23_neantor'];
const audio11Prefs={music:35,effects:75,dynamic:true};
function audio11Clamp(x,d){return Number.isFinite(Number(x))?Math.max(0,Math.min(100,Number(x))):d}
try{const p=JSON.parse(localStorage.getItem('astralys_audio_rc11')||'{}');audio11Prefs.music=audio11Clamp(p.music??35,35);audio11Prefs.effects=audio11Clamp(p.effects??75,75);audio11Prefs.dynamic=p.dynamic!==false}catch(e){}
let audio11Ctx=null,audio11FxGain=null,audio11MusicGain=null,audio11Music=null,audio11Target=0,audio11Token=0,audio11BattleDepth=0,audio11Pending=null;
const audio11Buffers=new Map(),audio11Voices=new Set();
function audio11Enabled(){return !!save.sound&&!(typeof document!=='undefined'&&document.hidden)}
function audio11Load(n){
 if(!audio11Ctx||!audio11Files[n-1])return Promise.resolve(null);
 if(!audio11Buffers.has(n)){
  const ctx=audio11Ctx;
  const p=fetch('./audio_rc11/'+audio11Files[n-1]+'.mp3').then(r=>{if(!r.ok)throw Error('audio '+r.status);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{audio11Buffers.delete(n);return null});
  audio11Buffers.set(n,p);
 }
 return audio11Buffers.get(n);
}
function audio11Volumes(){
 if(!audio11Ctx)return;
 const t=audio11Ctx.currentTime;
 audio11FxGain.gain.setTargetAtTime(audio11Enabled()?audio11Prefs.effects/100:0,t,.03);
 audio11MusicGain.gain.setTargetAtTime(audio11Enabled()?audio11Prefs.music/100:0,t,.1);
}
function audio11StopVoices(){for(const v of audio11Voices){try{v.stop()}catch(e){}}audio11Voices.clear()}
function audio11Cue(n,delay=0,level=1){
 if(!audio11Ctx||!audio11Enabled()||!audio11Prefs.effects)return;
 const ctx=audio11Ctx,g=game,s=screen,t=ctx.currentTime;
 audio11Load(n).then(buffer=>{
  if(!buffer||ctx!==audio11Ctx||!audio11Enabled()||g!==game||s!==screen||ctx.state!=='running')return;
  try{
   if(audio11Voices.size>=12){const old=audio11Voices.values().next().value;try{old.stop()}catch(e){}audio11Voices.delete(old)}
   const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;gain.gain.value=level;src.connect(gain);gain.connect(audio11FxGain);audio11Voices.add(src);
   src.onended=()=>{audio11Voices.delete(src);src.disconnect();gain.disconnect()};
   src.start(Math.max(ctx.currentTime,t+delay));
  }catch(e){}
 });
}
function audio11Fade(m){if(!m||!audio11Ctx)return;try{const t=audio11Ctx.currentTime;m.gain.gain.cancelScheduledValues(t);m.gain.gain.setValueAtTime(m.gain.gain.value,t);m.gain.gain.linearRampToValueAtTime(0,t+.55);m.src.stop(t+.6)}catch(e){}}
function audio11MusicChoice(){
 if(!audio11Enabled()||!audio11Prefs.music)return 0;
 if(screen!=='duel'||!game)return 20;
 if(game.over)return 0;
 if(!audio11Prefs.dynamic)return 21;
 if(game.final11||game.d11?.final)return 23;
 if(Math.min(game.p.hp,game.e.hp)<=2000)return 22;
 return 21;
}
function audio11Sync(){
 if(!audio11Ctx)return;
 audio11Volumes();
 const want=audio11MusicChoice();
 if(want===audio11Target)return;
 audio11Target=want;const token=++audio11Token;
 if(!want){audio11Fade(audio11Music);audio11Music=null;if(!audio11Enabled())audio11StopVoices();return}
 audio11Load(want).then(buffer=>{
  if(token!==audio11Token||want!==audio11MusicChoice())return;
  if(!buffer||audio11Ctx.state!=='running'){audio11Target=0;return}
  try{
   const ctx=audio11Ctx,t=ctx.currentTime,src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=buffer;src.loop=true;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.65);
   src.connect(gain);gain.connect(audio11MusicGain);src.onended=()=>{src.disconnect();gain.disconnect()};
   src.start();audio11Fade(audio11Music);audio11Music={src,gain};
  }catch(e){audio11Target=0}
 });
}
function audio11Unlock(){
 if(!audio11Enabled())return;
 try{
  if(!audio11Ctx){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   audio11Ctx=new C();audio11FxGain=audio11Ctx.createGain();audio11MusicGain=audio11Ctx.createGain();audio11FxGain.connect(audio11Ctx.destination);audio11MusicGain.connect(audio11Ctx.destination);
   audio11Volumes();
   for(let i=1;i<=19;i++)audio11Load(i);
  }
  Promise.resolve(audio11Ctx.resume()).then(audio11Sync).catch(()=>{});
  audio11Sync();
 }catch(e){}
}
function audio11Element(c){
 if(!c)return 0;
 const n=String(c.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/\b(feu|flamme[s]?|brasier|incendie|infernal)\b/.test(n))return 14;
 if(/\b(glace|givre|gel|glacial|cryo|neige)\b/.test(n))return 15;
 if(/\b(foudre|eclair[s]?|tonnerre|orage|electrique)\b/.test(n))return 16;
 if(/\b(tenebres|ombre[s]?|obscurite|neant)\b/.test(n))return 17;
 return 0;
}
function audio11Plan(e){
 const card=cards[e.id],isRelic=!!e.id&&String(e.id).startsWith('R_');
 switch(e.kind){
 case 'hidden':return [[2,0,1]];
 case 'summon':return [[2,0,.8],[3,.12,.9]];
 case 'fusion':return [[e.steps?.some(x=>x.kind==='fusion')?9:e.steps?.some(x=>x.kind==='fail')?6:9,0,1]];
 case 'ritual':return [[10,0,1]];
 case 'trap26':return [[isRelic?12:8,0,1]];
 case 'terrain':case 'magic':return [[isRelic?12:card?.type==='pact'?11:audio11Element(card)||5,0,1]];
 case 'effectsB2':return [[5,0,.55]];
 case 'battle':{
  if(e.trapped)return [[8,0,1]];
  const defended=e.stance==='DEF'&&e.b&&!e.removedDefender;
  let a=[[defended?6:audio11Element(cards[e.a])||4,.08,1]];
  if(e.removed)a.push([7,.28,.8]);
  if(e.lost1>0||e.lost2>0)a.push([13,.42,.8]);
  return a;
 }
 default:return [];
 }
}
function audio11Event(e){
 const scale=fxSpeed>1?1/fxSpeed:1;
 for(const [n,d,v] of audio11Plan(e))audio11Cue(n,d*scale,v);
}
function audio11FlushResult(){
 if(!audio11Pending)return;
 const p=audio11Pending;
 if(p.g!==game||screen!=='duel'){audio11Pending=null;return}
 if(fxSpeed&&(cinemaRunning||cinemaScheduled||cinemaQueue.length))return;
 audio11Pending=null;audio11Cue(p.n,.12);
}
sound=function(freq){
 // Numeric legacy calls are silent except result fanfares; animation events own their sounds.
 if(freq===850||freq===160){audio11Pending={g:game,n:freq===850?18:19};audio11Sync();setTimeout(audio11FlushResult,500)}
};
const audio11EnqueueOld=enqueue;
enqueue=function(e){if(!fxSpeed&&game)audio11Event(e);return audio11EnqueueOld(e)};
const audio11DrawOld=draw;
draw=function(side){
 const g=game,before=g?.[side]?.hand?.length??0;
 const v=audio11DrawOld(side);
 if(g===game){const count=Math.max(0,(g?.[side]?.hand?.length??0)-before);for(let i=0;i<Math.min(count,5);i++)audio11Cue(1,i*.14,.75)}
 return v;
};
const audio11BattleOld=battle;
battle=function(...args){audio11BattleDepth++;try{return audio11BattleOld.apply(this,args)}finally{audio11BattleDepth--}};
const audio11DamageOld=damage;
damage=function(side,n){
 const g=game,before=g?.[side]?.hp;
 const v=audio11DamageOld(side,n);
 if(!audio11BattleDepth&&g===game&&Number.isFinite(before)&&g[side].hp<before)audio11Cue(13,0,.8);
 return v;
};
const audio11DestroyOld=destroy;
destroy=function(side,i){
 const g=game,m=g?.[side]?.mon?.[i];
 const v=audio11DestroyOld(side,i);
 if(!audio11BattleDepth&&m&&g===game&&!g[side].mon[i])audio11Cue(7,0,.8);
 return v;
};
const audio11RenderOld=render;
render=function(...args){const v=audio11RenderOld.apply(this,args);audio11Sync();return v};
function audio11Set(k,v){
 if(k==='dynamic')audio11Prefs.dynamic=!!v;else if(k==='music'||k==='effects')audio11Prefs[k]=audio11Clamp(v,0);
 try{localStorage.setItem('astralys_audio_rc11',JSON.stringify(audio11Prefs))}catch(e){}
 audio11Unlock();audio11Sync();
}
function audioSettings11(){
 showModal('<h2>Ambiance sonore</h2><p>Les bruitages originaux V3, sans souffle artificiel.</p>'+
 '<label style="display:block;margin:16px 0">Musique <input type="range" min="0" max="100" step="5" value="'+audio11Prefs.music+'" oninput="audio11Set(\'music\',this.value);this.nextElementSibling.textContent=this.value+\'%\'"> <span>'+audio11Prefs.music+'%</span></label>'+
 '<label style="display:block;margin:16px 0">Bruitages <input type="range" min="0" max="100" step="5" value="'+audio11Prefs.effects+'" oninput="audio11Set(\'effects\',this.value);this.nextElementSibling.textContent=this.value+\'%\'"> <span>'+audio11Prefs.effects+'%</span></label>'+
 '<label style="display:block;margin:16px 0"><input type="checkbox" '+(audio11Prefs.dynamic?'checked':'')+' onchange="audio11Set(\'dynamic\',this.checked)"> Musique dynamique</label>'+
 '<p class="muted">Le bouton Son coupe toute la bande sonore. La lecture démarre au premier toucher.</p><button onclick="audio11Cue(9)">Tester la fusion</button> <button onclick="closeModal()">Fermer</button>');
}
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('pointerdown',audio11Unlock,{capture:true,passive:true});
 document.addEventListener('touchend',audio11Unlock,{capture:true,passive:true});
 document.addEventListener('keydown',audio11Unlock,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{audio11Sync();if(document.hidden)audio11StopVoices();else audio11Unlock()});
}
