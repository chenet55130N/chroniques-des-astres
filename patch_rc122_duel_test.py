from pathlib import Path
import re,sys,tempfile,subprocess
root=Path(sys.argv[1])
p=root/'index.html'; sw=root/'sw.js'
s=p.read_text(); w=sw.read_text()
assert 'rc12preview_astralys_alpha5_v1' in s and 'RC12.1 · TEST M1' in s
assert 'rc122-duel-controls' not in s and s.count('</head>')==1 and s.count('</body>')==1
assert all(x in s for x in ('function ownMon(','function enemyMon(','function canChange92(','function changeMode(','function slotKind8(','const pr12Mode=changeModeCore','function ui12Nav('))
css=r'''<style id="rc122-duel-controls">
.ui122gestures .hand .card[onclick],.ui122gestures .slot[data-side="p"][data-zone="mon"].occupied{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ui122gestures .slots.p.mon{touch-action:none}
.ui122bar{display:none}.ui122notice{position:absolute;z-index:45;bottom:18%;left:50%;transform:translateX(-50%);background:#161528ee;color:#fff0d0;border:1px solid #d5b16a;border-radius:8px;padding:8px 12px;font:600 13px/1.3 system-ui;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px #000a}
.ui122rotating,.ui122dragtarget{outline:2px solid #f5d485!important;outline-offset:-2px;box-shadow:inset 0 0 16px #f8d68299!important}
@media (orientation:portrait) and (max-width:900px){
body.in-arena .stage3.ui122compact{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:56px minmax(0,1fr) clamp(100px,25dvh,230px) auto;min-height:0;gap:4px;padding:4px 5px max(5px,env(safe-area-inset-bottom))}
body.in-arena .stage3.ui122compact .hud3.mine{grid-column:1/7;grid-row:1}body.in-arena .stage3.ui122compact .hud3.foe{grid-column:7/13;grid-row:1}
body.in-arena .stage3.ui122compact .boardzone3{grid-column:1/-1;grid-row:2;min-height:0}
body.in-arena .stage3.ui122compact .hand3{grid-column:1/-1;grid-row:3;min-height:0;padding:0 2px}
body.in-arena .stage3.ui122compact .command3,body.in-arena .stage3.ui122compact .tools3{display:none!important}
.ui122compact .ui122bar{display:grid;grid-column:1/-1;grid-row:4;gap:4px;min-width:0;z-index:15;align-self:stretch}
.ui122context{display:flex;align-items:center;gap:4px;min-height:27px;background:#141829eb;border:1px solid #a68e60;border-radius:7px;padding:2px 6px}
.ui122context span{flex:1;min-width:0;font:500 11px/1.2 system-ui;color:#f1dfbf}
.ui122context button{font:600 11px/1.1 system-ui;padding:5px 7px;min-height:29px;white-space:nowrap}
.ui122actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,1.3fr);gap:4px}
.ui122actions button{min-width:0;min-height:44px;padding:5px 2px;font:bold clamp(11px,3.3vw,15px)/1.1 Georgia,serif;white-space:normal}
body.pr12-session.in-arena .stage3.pr12compact.ui122compact{grid-template-rows:48px auto minmax(0,1fr) clamp(85px,19dvh,155px) auto}
body.pr12-session.in-arena .stage3.pr12compact.ui122compact .boardzone3{grid-row:3}
body.pr12-session.in-arena .stage3.pr12compact.ui122compact .hand3{grid-row:4}
body.pr12-session.in-arena .stage3.pr12compact.ui122compact .ui122bar{grid-row:5}
@media(max-height:570px){body.in-arena .stage3.ui122compact{grid-template-rows:43px minmax(0,1fr) clamp(75px,23dvh,115px) auto}.ui122actions button{min-height:35px}.ui122context{min-height:22px}.ui122context button{min-height:25px}body.pr12-session.in-arena .stage3.pr12compact.ui122compact{grid-template-rows:42px auto minmax(0,1fr) clamp(70px,17dvh,105px) auto}}
}
</style>'''
js=r'''/* RC12.2 test only: presentation and gestures delegate to existing legal-action handlers. */
(()=>{
'use strict';
const KEY='rc12preview_astralys_controls_v122';
let mode='hybrid';
try{const saved=localStorage.getItem(KEY);if(['classic','hybrid','touch'].includes(saved))mode=saved;}catch(_){}
const mq=window.matchMedia('(orientation:portrait) and (max-width:900px)');
const $id=id=>document.getElementById(id);
const modes={classic:'Classique',hybrid:'Hybride',touch:'Tactile'};
const active=()=>screen==='duel'&&game&&!game.over&&!busy&&game.side==='p'&&!modalOpen&&!cinemaRunning&&!cinemaScheduled;
function notify(msg){const stage=document.querySelector('.stage3');if(!stage)return;stage.querySelector('.ui122notice')?.remove();const el=document.createElement('div');el.className='ui122notice';el.setAttribute('role','status');el.textContent=msg;stage.append(el);setTimeout(()=>el.remove(),1400);}
const ROTATION_THRESHOLD=45;
function rotationAngle(a,b,c,d){
 const x=b.x-a.x,y=b.y-a.y,u=d.x-c.x,v=d.y-c.y;
 return Math.abs(Math.atan2(x*v-y*u,x*u+y*v)*180/Math.PI);
}
function rotation(a,b,c,d){
 const x=b.x-a.x,y=b.y-a.y,u=d.x-c.x,v=d.y-c.y;
 const len=Math.hypot(x,y),end=Math.hypot(u,v);
 if(len<18||end<18||end/len<.65||end/len>1.55)return false;
 const shift=Math.hypot((c.x+d.x-a.x-b.x)/2,(c.y+d.y-a.y-b.y)/2);
 const angle=rotationAngle(a,b,c,d);
 return angle+1e-8>=ROTATION_THRESHOLD&&shift<=65;
}
function makeButton(label,fn,cls='',disabled=false){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.disabled=disabled;b.addEventListener('click',fn);return b;
}
function runOriginal(button){if(button&&!button.disabled)button.click();}
function sources(stage){if(!stage)return null;const c=stage.querySelector('.command3'),t=stage.querySelector('.tools3');if(!c||!t)return null;return {c,t,cmd:[...c.querySelectorAll(':scope > button')],tools:[...t.querySelectorAll(':scope > button')]};}
function settings(){
 showModal('<h2>Commandes de duel</h2><p>Choisis ton mode de contrôle. Les règles ne changent pas.</p><div id="ui122choices" class="choices"></div><p><strong>Rotation à deux doigts :</strong> pose deux doigts sur ton monstre, pivote de 45° à 90°, puis relâche (un léger dépassement est accepté) pour changer sa posture. Un pincement seul ne change rien.</p><p><strong>Autres gestes :</strong> maintenir une carte pour ses détails ; glisser une carte de ta main vers une case ; glisser un monstre en attaque vers un monstre adverse. Les fusions et sacrifices conservent leurs validations.</p><button onclick="closeModal()">Fermer</button>');
 const holder=$id('ui122choices');for(const k of Object.keys(modes))holder.append(makeButton(modes[k],()=>{mode=k;try{localStorage.setItem(KEY,k)}catch(_){}closeModal();render();notify('Commandes : '+modes[k]);},k===mode?'primary':''));
}
function openMenu(){
 const src=sources(document.querySelector('.stage3'));if(!src)return;
 showModal('<h2>Menu du duel</h2><div id="ui122menulist" class="choices"></div><button onclick="closeModal()">Retour au duel</button>');
 const box=$id('ui122menulist');
 const add=(label,b)=>box.append(makeButton(label,()=>{closeModal();runOriginal(b);},'',!b||b.disabled));
 add('Détails de la carte',src.cmd[2]);add('Attaque / défense',src.cmd[1]);add('Annuler la sélection',src.cmd[0]);add('Passer la pose',src.cmd[3]);add('Sacrifice astral',src.tools[1]);add('Mémo astral',src.tools[2]);add('Effets visuels',src.tools[3]);add('Audio',src.tools[4]);
 box.append(makeButton('Commandes : '+modes[mode],settings));
 box.append(makeButton('Quitter le duel',()=>{closeModal();go('home');},'danger'));
}
function sync(){
 const stage=document.querySelector('.stage3');if(!stage)return;
 const src=sources(stage);if(!src||src.cmd.length!==4||src.tools.length!==6)return;
 stage.classList.toggle('ui122gestures',mode!=='classic');
 const compact=mq.matches&&mode!=='classic';
 stage.classList.toggle('ui122compact',compact);
 stage.querySelector('.ui122bar')?.remove();
 // All original controls remain in the DOM, and original handlers still validate game rules.
 src.tools[5].onclick=openMenu;
 if(!compact)return;
 const bar=document.createElement('div');bar.className='ui122bar';
 const context=document.createElement('div');context.className='ui122context';
 const m=attackFrom!==null?game?.p.mon[attackFrom]:null;
 const hint=document.createElement('span');hint.textContent=selected.length?selected.length+' carte(s) · Choisis une case':m?'Posture : '+(m.mode==='atk'?'attaque':'défense'):game?.played?'Choisis un monstre':'Pose directe · Choisis une carte';
 context.append(hint);
 if(!src.cmd[0].disabled)context.append(makeButton('Annuler',()=>runOriginal(src.cmd[0])));
 if(!src.cmd[1].disabled)context.append(makeButton(m?.mode==='atk'?'Défense':'Attaque',()=>runOriginal(src.cmd[1])));
 const actions=document.createElement('div');actions.className='ui122actions';
 actions.append(makeButton('Détails',()=>runOriginal(src.cmd[2]),'',src.cmd[2].disabled),makeButton('Sacrifice',()=>runOriginal(src.tools[1]),'ritual-btn',src.tools[1].disabled),makeButton('Menu',openMenu));
 const pass=!src.cmd[3].disabled;
 actions.append(makeButton(pass?'Passer la pose':'Fin du tour',()=>runOriginal(pass?src.cmd[3]:src.tools[0]),'primary',!pass&&src.tools[0].disabled));
 bar.append(context,actions);stage.append(bar);
}
const oldRender=render;render=function(...args){const result=oldRender.apply(this,args);sync();return result;};
const orient=()=>{if(screen==='duel'&&game&&!modalOpen)render();};mq.addEventListener?.('change',orient);
let session=null,blockedUntil=0,holdTimer=null;
const point=t=>({x:t.clientX,y:t.clientY});
const findTouch=(list,id)=>Array.from(list).find(t=>t.identifier===id);
const clearHold=()=>{clearTimeout(holdTimer);holdTimer=null;};
function clearMark(){document.querySelectorAll('.ui122rotating,.ui122dragtarget').forEach(el=>el.classList.remove('ui122rotating','ui122dragtarget'));document.querySelector('.ui122angle')?.remove();}
function rotationFeedback(s){const stage=document.querySelector('.stage3');if(!stage)return;let el=stage.querySelector('.ui122angle');if(!el){el=document.createElement('div');el.className='ui122notice ui122angle';stage.append(el);}const angle=Math.round(rotationAngle(s.a,s.b,s.c,s.d));const ready=rotation(s.a,s.b,s.c,s.d);el.textContent=ready?'Rotation '+angle+'° · Relâche pour valider':'Rotation '+angle+'° / 45°';}
function stop(){clearHold();clearMark();session=null;}
function consume(e){if(e.cancelable)e.preventDefault();blockedUntil=Date.now()+550;}
function locate(t){
 const el=t.target.closest?.('.stage3.ui122gestures .hand .card[onclick],.stage3.ui122gestures .slot[data-side="p"][data-zone="mon"].occupied');
 if(!el)return null;
 if(el.matches('.hand .card')){const match=el.getAttribute('onclick')?.match(/^selectHand\((\d+)\)$/);if(match){let i=Number(match[1]);return{kind:'hand',i,id:game.p.hand[i],el};}}
 else{let i=Number(el.dataset.slot),monster=game.p.mon[i];if(monster)return{kind:'mon',i,id:monster.id,monster,el};}
 return null;
}
function same(s){return active()&&game===s.game&&game.turn===s.turn&&(s.kind==='hand'?game.p.hand[s.i]===s.id:game.p.mon[s.i]===s.monster);}
function stanceAllowed(s){return same(s)&&s.kind==='mon'&&canChange92()&&!s.monster.used;}
function start(e){
 if(mode==='classic'||!active())return;
 if(e.touches.length===1){const t=e.touches[0],source=locate(t);if(!source)return;
   stop();session={...source,game,turn:game.turn,first:t.identifier,start:point(t),last:point(t),drag:false,multi:false};
   const s=session;holdTimer=setTimeout(()=>{if(session!==s||s.drag||s.multi||!same(s))return;blockedUntil=Date.now()+800;stop();inspect(s.id);},600);return;
 }
 // Android can report both contacts in a single touchstart.
 if(!session&&e.touches.length===2){
   const touches=Array.from(e.touches),hits=touches.map(t=>({t,source:locate(t)})).filter(x=>x.source?.kind==='mon');
   if(!hits.length||hits.length===2&&hits[0].source.i!==hits[1].source.i)return;
   const {t,source}=hits[0];
   session={...source,game,turn:game.turn,first:t.identifier,start:point(t),last:point(t),drag:false,multi:false};
 }
 if(!session)return;clearHold();
 const s=session;s.multi=true;consume(e);
 if(e.touches.length!==2||s.kind!=='mon'||!stanceAllowed(s)){s.invalid=true;notify('Posture indisponible');return;}
 const a=findTouch(e.touches,s.first),b=Array.from(e.touches).find(t=>t.identifier!==s.first);
 if(!a||!b){s.invalid=true;return;}
 const rect=s.el.getBoundingClientRect();
 const near=b.clientX>=rect.left-55&&b.clientX<=rect.right+55&&b.clientY>=rect.top-55&&b.clientY<=rect.bottom+55;
 if(!near||Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)>145||Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)<18){s.invalid=true;return;}
 clearMark();s.drag=false;s.second=b.identifier;s.a=point(a);s.b=point(b);s.c=s.a;s.d=s.b;rotationFeedback(s);
}
function move(e){
 const s=session;if(!s)return;
 if(!same(s)){stop();return;}
 if(s.multi){consume(e);if(e.touches.length!==2||s.invalid){s.invalid=true;return;}const a=findTouch(e.touches,s.first),b=findTouch(e.touches,s.second);if(!a||!b){s.invalid=true;return;}s.c=point(a);s.d=point(b);s.el.classList.toggle('ui122rotating',rotation(s.a,s.b,s.c,s.d));rotationFeedback(s);return;}
 const t=findTouch(e.touches,s.first);if(!t)return;s.last=point(t);
 if(Math.hypot(s.last.x-s.start.x,s.last.y-s.start.y)>13){s.drag=true;clearHold();consume(e);clearMark();const target=document.elementFromPoint(s.last.x,s.last.y)?.closest('.slot[data-side][data-zone]');if(target)target.classList.add('ui122dragtarget');}
}
function end(e){
 const s=session;if(!s)return;clearHold();
 if(s.multi){consume(e);
 const a=findTouch(e.changedTouches,s.first),b=findTouch(e.changedTouches,s.second);
 if(a)s.c=point(a);if(b)s.d=point(b);
 const ok=!s.invalid&&s.a&&s.b&&s.c&&s.d&&rotation(s.a,s.b,s.c,s.d)&&stanceAllowed(s);
 stop();
 if(ok){ownMon(s.i);if(active()&&attackFrom===s.i&&canChange92()&&!game.p.mon[s.i]?.used){changeMode();notify(game.p.mon[s.i]?.mode==='def'?'Position défense':'Position attaque');}}
 else notify('Rotation annulée · 45° minimum');
 return;
 }
 if(!s.drag){stop();return;}
 consume(e);const t=findTouch(e.changedTouches,s.first);const last=t?point(t):s.last;const target=document.elementFromPoint(last.x,last.y)?.closest('.slot[data-side][data-zone]');const valid=same(s);stop();
 if(!valid||!target)return;const side=target.dataset.side,zone=target.dataset.zone,i=Number(target.dataset.slot);
 if(s.kind==='hand'&&side==='p'&&canPlay()&&['mon','sup'].includes(zone)){
   if(!selected.includes(s.i))selectHand(s.i);
   if(active()&&selected.includes(s.i)&&fieldTarget==='placing'&&slotKind8(zone,i))pickSlot(zone,i);
   else notify('Choisis une case compatible');
 }else if(s.kind==='mon'&&side==='e'&&zone==='mon'&&game.e.mon[i]&&canFight()&&fieldTarget!=='placing'&&!s.monster.used&&s.monster.mode==='atk'){
   ownMon(s.i);if(active()&&attackFrom===s.i&&canAttack92())enemyMon(i);else notify('Attaque indisponible');
 }
}
document.addEventListener('touchstart',start,{passive:false});
document.addEventListener('touchmove',move,{passive:false});
document.addEventListener('touchend',end,{passive:false});
document.addEventListener('touchcancel',e=>{if(session){consume(e);stop();}},{passive:false});
document.addEventListener('click',e=>{if(Date.now()<blockedUntil&&e.target.closest?.('.stage3 .hand,.stage3 .slots')){e.preventDefault();e.stopImmediatePropagation();}},true);
sync();
})();'''
s=s.replace('</head>',css+'</head>',1).replace('</body>','<script id="rc122-gesture-test">'+js+'</script></body>',1)
s=s.replace('RC12.1 · TEST M1','RC12.2 · TEST R3').replace('V11.0 RC12.1','V11.0 RC12.2 TEST R3')
assert w.count('v11-rc12-m1-preview-2')==1
w=w.replace('v11-rc12-m1-preview-2','v11-rc12-gestures-preview-3')
with tempfile.TemporaryDirectory() as d:
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=Path(d)/f'{i}.js'; f.write_text(script); subprocess.run(['node','--check',str(f)],check=True)
    # Exercise exact rotation classifier independently from the DOM.
    start=js.index('const ROTATION_THRESHOLD=');end=js.index('function makeButton(',start)
    check=Path(d)/'rotation.cjs'
    check.write_text(js[start:end]+"""
const a={x:0,y:0},b={x:40,y:0};
const assert=require('node:assert/strict');
assert.equal(rotation(a,b,{x:20,y:-20},{x:20,y:20}),true);
assert.equal(rotation(a,b,{x:20,y:20},{x:20,y:-20}),true);
function at(deg){let t=deg*Math.PI/180;return [{x:20-20*Math.cos(t),y:-20*Math.sin(t)},{x:20+20*Math.cos(t),y:20*Math.sin(t)}];}
for(const angle of [0,15,35,44,-44])assert.equal(rotation(a,b,...at(angle)),false,'Refuse '+angle);
for(const angle of [45,46,60,75,90,100,-45,-60,-90])assert.equal(rotation(a,b,...at(angle)),true,'Accept '+angle);
assert.equal(rotation(a,b,{x:-5,y:0},{x:45,y:0}),false);
assert.equal(rotation(a,b,{x:0,y:0},{x:5,y:0}),false);
assert.equal(rotation(a,b,{x:100,y:80},{x:100,y:120}),false);
console.log('Rotation threshold 45 degrees: 45 to 90 and overshoot accepted in both directions; small angles, pinch and translation rejected.');
""")
    subprocess.run(['node',str(check)],check=True)
p.write_text(s);sw.write_text(w)
print('RC12.2 TEST: compact duel controls and optional gestures, isolated storage; existing action handlers unchanged.')
