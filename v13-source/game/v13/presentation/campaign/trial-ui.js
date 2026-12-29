/* V14: trial menu, objectives, results. All actions use the trial runtime. */
(function(){
"use strict";
const api=AstralysTrials,rt=AstralysTrialRuntime,field="astralTrialsV14";
let category="all";
const saved=()=>api.state(save[field]);
const status=(mask,i)=>!!(mask&(1<<i));
const stars=mask=>[0,1,2].map(i=>'<span class="'+(status(mask,i)?"earned":"empty")+'" aria-label="'+(status(mask,i)?"Objectif acquis":"Objectif à réaliser")+'">★</span>').join("");
const actual=(g,n)=>g.op===">="?n>=g.value:g.op==="<="?n<=g.value:n===g.value;
const blocked=()=>game&&!game.over;

const familyArt=["art/5c16b1645ebd6e33363f1124.webp", "art/d7e38509f481f48da4aa03b9.webp", "art/ed92ff2be93a3fd2551bbd6f.webp", "art/c7040e4de92cec328a635392.webp", "art/c581dcb291f7aabd1f423122.webp", "art/9330002a3d170ee8bf5a6c0b.webp", "art/cb9ef2e782ad43b66a865e21.webp", "art/7a011968f8009cd6421153ed.webp", "art/90fcce68f67e7ca960482fcf.webp", "art/6791cc843eb6ed641cf8d118.webp", "art/4b4d1b126c32e1e7c6b95c80.webp", "art/7e7ff17a6225075d6f6836ff.webp"];
const guardianArt=[{"name": "Néra", "title": "La Gardienne de l’Aube", "portrait": "assets/nera.jpg"}, {"name": "Tarek", "title": "Le Marchand des Mirages", "portrait": "assets/tarek.jpg"}, {"name": "Sélène", "title": "L’Oracle lunaire", "portrait": "assets/selene.jpg"}, {"name": "Kaor", "title": "Le Forgeron des Titans", "portrait": "assets/kaor.jpg"}, {"name": "Isara", "title": "La Souveraine des Abysses", "portrait": "assets/isara.jpg"}, {"name": "Mordren", "title": "Le Seigneur des Ombres", "portrait": "assets/mordren.jpg"}, {"name": "Azrak", "title": "Le Maître du Tonnerre", "portrait": "assets/azrak.jpg"}, {"name": "Vael", "title": "Le Gardien du Firmament", "portrait": "assets/vael.jpg"}];
const sectionArt=[0,7,9,6,8,11];
const css=`<style>
.post-map{color:#f3ebdc;display:grid;gap:10px;min-width:0;text-align:left}
.post-map button{min-width:0;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box}
.post-map h2,.post-map h3{margin:0;color:#f4d396;font-family:Georgia,serif}
.post-map .post-hero{min-height:133px;border:1px solid #a68a54;border-radius:14px;padding:17px 15px;display:grid;align-content:center;gap:7px;background:linear-gradient(90deg,#0b1023ee,#0b1023ac 60%,#0b102326),var(--post-art) center 38%/cover}
.post-map .post-hero h2{font-size:clamp(23px,5vw,29px);line-height:1.08;text-shadow:0 2px 6px #000}
.post-map .post-hero p{margin:0;color:#e3e7ed;font-size:13px;max-width:250px}
.post-map .post-modes{display:grid;gap:9px}
.post-map .post-mode{display:grid;gap:5px;text-align:left;min-height:106px;align-content:center;position:relative;padding:11px 33px 11px 13px;border:1px solid #806c48;border-radius:12px;background:linear-gradient(90deg,#141c30 0%,#141c30f5 45%,#141c3080 72%,#141c3022),var(--post-art) right center/auto 145% no-repeat;background-color:#172338}
.post-map .post-mode b{font:700 19px Georgia,serif;color:#f2d394}
.post-map .post-mode span{font-size:12px;color:#e1e7f2}
.post-map .post-mode small{color:#b7c4d8;font-size:11px}
.post-map .post-mode:after{content:"›";position:absolute;right:9px;top:44%;font-size:25px;color:#f9dca4}
.post-map progress{width:100%;height:7px;accent-color:#e4c17e}
.post-map .post-mode progress{width:68%}
.post-map .post-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.post-map .post-stat{background:#1b263b;border:1px solid #536078;border-radius:9px;padding:8px 4px;text-align:center;min-width:0}
.post-map .post-stat b{display:block;color:#f0d093;font:700 22px Georgia,serif;overflow-wrap:anywhere}
.post-map .post-stat small{display:block;color:#bdc9df;font-size:11px;margin-top:3px}
.post-map .post-group{border:1px solid #46536b;border-radius:10px;background:linear-gradient(135deg,#1d293f,#131c2d);padding:7px}
.post-map .post-group-head{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:6px;color:#dfc89f}
.post-map .post-group-head strong{display:flex;align-items:center;gap:6px;font:700 15px Georgia,serif}
.post-map .post-group-head img{width:25px;height:25px;object-fit:cover;border-radius:50%;border:1px solid #b69965}
.post-map .post-nodes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.post-map .post-node{display:grid;justify-items:center;align-content:center;gap:3px;min-height:49px;padding:3px 0;background:#17233a;border:1px solid #59647a;border-radius:7px}
.post-map .post-node b{font:700 18px Georgia,serif;color:#c5ccdc}
.post-map .post-node.won{border-color:#aa9459;background:#302d2b}
.post-map .post-node.perfect{background:#554529;border-color:#dbb971}
.post-map .post-node.next{border:2px solid #f3cd83;box-shadow:0 0 9px #dfb46b44}
.post-map .post-node .v14-mastery{font-size:clamp(9px,2.4vw,14px);white-space:nowrap;letter-spacing:0;display:block}
.post-map .v14-mastery .empty{color:#7a849a}
.post-map .v14-mastery .earned{color:#f2ca78}
.post-map .post-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.post-map .post-gallery.guards{grid-template-columns:repeat(2,minmax(0,1fr))}
.post-map .post-tile{min-width:0;text-align:left;display:block;padding:0;overflow:hidden;position:relative;border:1px solid #586276;border-radius:10px;background:#182339}
.post-map .post-tile img{width:100%;aspect-ratio:1/1;display:block;object-fit:cover;object-position:center 25%}
.post-map .post-tile b{display:block;padding:7px 5px 3px;color:#f2d69f;font:700 14px Georgia,serif}
.post-map .post-tile small{display:block;padding:0 5px 7px;font-size:10px;line-height:1.3;color:#b9c9de}
.post-map .post-tile .post-mark{position:absolute;right:4px;top:4px;border:1px solid #8390a3;border-radius:10px;background:#111d31e9;padding:3px 5px;font-size:10px;color:#c6d1de}
.post-map .post-tile.done{border-color:#b4a05f}
.post-map .post-tile.done .post-mark{color:#c6f5d5;border-color:#87b99a;background:#163929ee}
.post-map .post-tile.next{border:2px solid #f1c778}
.post-map .post-tower{position:relative;overflow:hidden;border:1px solid #8e7754;border-radius:13px;padding:12px 4px;background:linear-gradient(90deg,#070e23e9,#111a339c,#080e21e9),var(--post-art) center/cover}
.post-map .post-tower:before{content:"";position:absolute;inset:0 15%;background:linear-gradient(90deg,#b99b6833,#293d59b0,#15233bb5,#293d59b0,#b99b6833);clip-path:polygon(24% 0,76% 0,100% 100%,0 100%);pointer-events:none}
.post-map .post-floor-row{position:relative;display:grid;grid-template-columns:52px minmax(0,1fr) 52px;align-items:center;gap:3px;margin:4px 0}
.post-map .post-floor{width:var(--floor-width);max-width:100%;margin:auto;border:1px solid #65718a;border-radius:6px;background:linear-gradient(90deg,#24344d,#34435e,#24344d);color:#c4d0e0;min-height:34px;padding:6px 2px;display:grid;place-items:center;text-align:center;font-size:12px;font-weight:700;overflow-wrap:anywhere}
.post-map .post-floor.done{background:linear-gradient(90deg,#1b383b,#344c49,#1b383b);border-color:#779f8b;color:#d4ecd8}
.post-map .post-floor.checkpoint{border-color:#d4ae69}
.post-map .post-floor.current{min-height:44px;background:linear-gradient(90deg,#64451f,#b38a47,#64451f);border:2px solid #ffde98;color:#fff4d8}
.post-map .post-floor-row small{color:#e0be82;text-align:center;font-size:9px}
.post-map .post-tower-note{position:relative;text-align:center;color:#c4d1e6;font-size:11px;margin:6px 0}
.post-map .post-nav{display:flex;flex-wrap:wrap;gap:5px}
.post-map .post-nav button{flex:1 1 77px;font-size:11px;min-height:44px;padding:5px;border-color:#827047}
.post-map .post-legend{text-align:center;font-size:11px;color:#c0c9d8;line-height:1.4;margin:0}
.post-map .post-detail-art{max-height:230px;width:100%;object-fit:contain;background:#11192b;border-radius:10px}
</style>`;
const img=p=>'./'+p;
const art=p=>'--post-art:url('+img(p)+')';
const hero=(title,desc,p)=>'<div class="post-hero" style="'+art(p)+'"><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div>';
const stat=(v,label)=>'<div class="post-stat"><b>'+esc(String(v))+'</b><small>'+esc(label)+'</small></div>';
const stats=(a,b)=>'<div class="post-stats">'+stat(...a)+stat(...b)+'</div>';
const percentage=(n,max)=>Math.round(n/max*100)+' %';
const nav=v=>'<div class="post-nav">'+[['home','Parcours'],['trials','Astrales'],['prim','Primordiales'],['guards','Gardiens'],['tower','Tour']].filter(([k])=>k!=='trials'||rt.unlocked()).map(([k,label])=>'<button class="'+(k===v?'primary':'')+'" onclick="openV14PostView(\''+k+'\')">'+label+'</button>').join('')+'</div><button onclick="closeModal()">Fermer</button>';
function map(v,body){showModal(css+'<section class="post-map">'+body+nav(v)+'</section>');return true;}
function unlockedPost(){return !blocked()&&!pendingMigrationB1&&E11.done(state11());}
const mode=(key,title,desc,sub,path,n,max)=>'<button class="post-mode" style="'+art(path)+'" onclick="openV14PostView(\''+key+'\')"><b>'+esc(title)+'</b><span>'+esc(desc)+'</span>'+(max?'<progress max="'+max+'" value="'+n+'"></progress>':'')+'<small>'+esc(sub)+'</small></button>';
function overview(){
 if(!unlockedPost())return false;
 const e=state11().economy,t=api.summary(saved());
 return map('home',hero('Après Néantor','La Couronne est réunie. Poursuis ton aventure astrale.','assets/astralis-9.webp')+'<div class="post-modes">'+
 (rt.unlocked()?mode('trials','Épreuves astrales',t.completed+' / 30 épreuves remportées',t.mastery+' / 90 objectifs maîtrisés','assets/card-back-astral.webp',t.completed,30):'')+
 mode('prim','Épreuves primordiales',e.primordials.length+' / 12 adversaires vaincus','Maîtrise des familles de monstres',familyArt[0],e.primordials.length,12)+
 mode('guards','Gardiens experts',e.experts.length+' / 8 gardiens vaincus','Affronte les huit Gardiens',guardianArt[2].portrait,e.experts.length,8)+
 mode('tower','Tour de l’Infini','Record : étage '+e.towerRecord,'Prochain combat : étage '+(e.tower+1)+' · Palier '+Math.floor(e.towerRecord/5)*5,'arenas114-real/T3.webp')+'</div>');
}
function gallery(guard){
 if(!unlockedPost())return false;
 const e=state11().economy,won=guard?e.experts:e.primordials,items=guard?guardianArt:E11.families.map((name,i)=>({name,portrait:familyArt[i]}));
 const next=items.findIndex((_,i)=>!won.includes(i));
 return map(guard?'guards':'prim',hero(guard?'Gardiens experts':'Épreuves primordiales',guard?'Retrouve les huit Gardiens dans des duels renforcés.':'Affronte les douze familles de monstres.',guard?guardianArt[5].portrait:familyArt[0])+stats([won.length+' / '+items.length,guard?'Gardiens vaincus':'Familles vaincues'],[percentage(won.length,items.length),'Progression'])+
 '<div class="post-gallery '+(guard?'guards':'')+'">'+items.map((item,i)=>'<button class="post-tile '+(won.includes(i)?'done':i===next?'next':'')+'" onclick="openV14PostDetail(\''+(guard?'expert':'primordial')+'\','+i+')"><img src="'+img(item.portrait)+'" alt=""><span class="post-mark">'+(won.includes(i)?'✓ Vaincu':i===next?'À défier':'À vaincre')+'</span><b>'+esc(item.name)+'</b>'+(guard?'<small>'+esc(item.title)+'</small>':'')+'</button>').join('')+'</div>');
}
function postDetail(mode,id){
 if(!unlockedPost()||!Number.isInteger(id)||!['expert','primordial'].includes(mode))return false;
 const guard=mode==='expert',item=guard?guardianArt[id]:E11.families[id]&&{name:E11.families[id],portrait:familyArt[id]};
 if(!item)return false;
 return map(guard?'guards':'prim','<img class="post-detail-art" src="'+img(item.portrait)+'" alt=""><h2>'+esc(item.name)+'</h2><p>'+esc(guard?item.title:'Épreuve de la famille '+item.name)+'</p><button class="primary" onclick="startPost11(\''+mode+'\','+id+')">Défier</button>');
}
function tower(){
 if(!unlockedPost())return false;
 const e=state11().economy,record=e.towerRecord,current=e.tower+1,checkpoint=Math.floor(record/5)*5;
 const lo=Math.max(1,current-5),hi=Math.min(Number.MAX_SAFE_INTEGER,lo+9);
 const tiers=[[10,'Sanctuaire astral','T3'],[25,'Citadelle céleste','T4'],[50,'Ruines cosmiques','T0'],[100,'Royaume des étoiles','T2'],[250,'Dimension du néant','T1'],[Infinity,'Au-delà de l’univers','T4']];
 const tier=tiers.find(t=>current<=t[0]),background='arenas114-real/'+tier[2]+'.webp',profile=api.towerProfile(current);
 const rows=Array.from({length:hi-lo+1},(_,i)=>hi-i).map((f,i)=>{
 const done=f<=e.tower,prior=f<=record&&!done,active=f===current;
 const classes=(done?' done':'')+(f%5===0?' checkpoint':'')+(active?' current':'');
 const label=(done?'✓ ':prior?'↻ ':'')+'Étage '+f;
 return '<div class="post-floor-row"><small>'+(active?'PROCHAIN':f===checkpoint?'PALIER':'')+'</small>'+(active?'<button class="post-floor'+classes+'" style="--floor-width:100%" onclick="startPost11(\'tower\','+current+')">'+label+'</button>':'<div class="post-floor'+classes+'" style="--floor-width:'+Math.min(100,77+i*3)+'%">'+label+'</div>')+'<small>'+(f===record?'RECORD':prior?'À refaire':f>current?'À venir':'')+'</small></div>';
 }).join('');
 return map('tower',hero('Tour de l’Infini',tier[1]+' · IA : '+profile.towerLabel+' · Niveau '+profile.aiLevel+'/7',background)+stats([record,'Record personnel'],[checkpoint,'Palier sauvegardé'])+'<div class="post-tower" style="'+art(background)+'"><div class="post-tower-note">▲ Les étages supérieurs ▲</div>'+rows+'<div class="post-tower-note">'+(lo>1?'▼ Étages précédents · 1 à '+(lo-1):'◇ Entrée de la Tour ◇')+'</div></div><button class="primary" onclick="startPost11(\'tower\','+current+')">Défier l’étage '+current+'</button><p class="post-legend">En cas de défaite, reprise après le dernier palier de 5 étages. Le record reste conservé.</p>');
}
function view(v){switch(v){case 'home':return overview();case 'trials':return open();case 'prim':return gallery(false);case 'guards':return gallery(true);case 'tower':return tower();default:return false;}}
function open(){
 if(blocked()||!rt.unlocked())return false;
 const s=saved(),summary=api.summary(s),next=api.missions.find(m=>!(s.records[m.id]?.mask&1))?.id;
 const groups=api.categories.map((c,i)=>{
 const missions=api.missions.filter(m=>m.category===c);
 const count=missions.filter(m=>s.records[m.id]?.mask&1).length;
 return '<section class="post-group"><div class="post-group-head"><strong><img src="'+img(familyArt[sectionArt[i]])+'" alt="">'+esc(c)+'</strong><small>'+count+' / '+missions.length+'</small></div><div class="post-nodes">'+missions.map(m=>{
 const mask=s.records[m.id]?.mask||0;
 return '<button class="post-node '+(mask?'won ':'')+(mask===7?'perfect ':'')+(next===m.id?'next':'')+'" title="'+esc(m.name)+'" aria-label="Épreuve '+m.id+' : '+esc(m.name)+'" onclick="v14TrialDetail('+m.id+')"><b>'+String(m.id).padStart(2,'0')+'</b><span class="v14-mastery">'+stars(mask)+'</span></button>';
 }).join('')+'</div></section>';
 }).join('');
 return map('trials',hero('Épreuves astrales','30 combats · 90 objectifs à maîtriser','arenas114-real/neutral.webp')+stats([summary.completed+' / 30','Épreuves remportées'],[summary.mastery+' / 90','Objectifs maîtrisés'])+groups+'<p class="post-legend">★ Objectif acquis · Bordure dorée : prochaine épreuve. Chaque objectif récompense une seule fois.</p>');
}
function detail(id){
 if(blocked()||!rt.unlocked()||!Number.isInteger(id)||!api.missions[id-1])return false;
 const m=api.missions[id-1],r=saved().records[id]||{mask:0,wins:0,attempts:0};
 const loan=m.deck==="loan"?"Deck de prêt (50 cartes)":'Ton deck actif (50 cartes)';
 const constraints=[m.loan.maxAtk?"ATK de base ≤ "+m.loan.maxAtk:null,m.loan.minDef?"DEF de base ≥ "+m.loan.minDef:null,m.loan.healing?"Magies de soin incluses":null,m.loan.pacts?"5 Pactes différents inclus":null,m.terrain?"Terrain initial : "+cards[m.terrain].name:null].filter(Boolean).join(" · ");
 showModal('<section class="v14-trials"><small>Épreuve '+m.id+' · '+esc(m.category)+'</small><h2>'+esc(m.name)+'</h2><p>'+loan+'</p><p>'+esc(constraints)+'</p><p>PV initiaux : '+m.playerHP+' / '+m.enemyHP+' · Niveau adverse '+m.aiLevel+'</p><p>'+r.wins+' victoire(s) / '+r.attempts+' tentative(s)</p><div class="v14-trial-goals">'+m.goals.map((g,i)=>'<div><span class="v14-mastery">'+'<span class="'+(status(r.mask,i)?"earned":"empty")+'">★</span></span><strong>'+esc(g.label)+'</strong><small>'+(status(r.mask,i)?"Récompense acquise":"+"+api.rewards[i]+" étoiles")+'</small></div>').join("")+'</div><button class="primary" onclick="v14StartTrial('+id+')">Commencer l’épreuve</button><button onclick="openV14Trials()">Retour aux épreuves</button></section>');
 return true;
}
function goals(){
 if(!game?.trialV14||game.over||busy||cinemaRunning||cinemaScheduled)return false;
 const m=api.missions[game.trialV14.id-1],stats=rt.stats();
 showModal('<section class="v14-trials"><h2>Objectifs de l’épreuve</h2><p>'+esc(m.name)+'</p><div class="v14-trial-goals">'+m.goals.map((g,i)=>{
  const n=stats[g.metric]??0,ok=i!==0&&actual(g,n);
  return '<div><strong>'+esc(g.label)+'</strong><small>'+(i===0?"Victoire requise":(ok?"Seuil atteint":"En cours")+' · '+n+' / '+g.value)+'</small></div>';
 }).join("")+'</div><p>Les objectifs supplémentaires sont validés uniquement en cas de victoire.</p><button onclick="closeModal()">Reprendre le duel</button></section>');
 return true;
}
function result(){
 const g=game,t=g?.trialV14,z=t?.settlement;
 if(!z)return false;
 const m=api.missions[t.id-1],mask=api.evaluate(t.id,g.won,z.metrics),newMask=z.result?.newMask||0;
 showModal('<section class="v14-trials"><h2>'+(g.won?'Victoire !':'Défaite')+'</h2><p>'+esc(m.name)+' · '+esc(z.why)+' · '+g.turn+' tours</p><div class="v14-trial-goals">'+m.goals.map((goal,i)=>'<div><strong>'+esc(goal.label)+'</strong><small>'+(status(mask,i)?"Réussi":"Non réalisé")+(status(newMask,i)?" · +"+api.rewards[i]+" étoiles":"")+'</small></div>').join("")+'</div>'+
 (z.saved?'<p role="status">+'+z.result.stars+' étoiles ordinaires'+(g.won?' · crédit du laboratoire selon le plafond':'')+'</p><div class="choices"><button onclick="v14StartTrial('+t.id+')">Rejouer</button><button class="primary" onclick="closeModal();go(\'home\');openV14Trials()">Retour aux épreuves</button></div>':'<p role="alert">'+esc(z.error)+'</p><button class="primary" onclick="v14TrialRetry()">Réessayer l’enregistrement</button>')+'</section>');
 return true;
}
const oldDuel=duelHTML;
duelHTML=function(...args){
 const h=oldDuel.apply(this,args);
 return game?.trialV14?h.replace('<div class="tools3">','<div class="tools3"><button onclick="openV14Goals()" '+(game.over||busy||cinemaRunning||cinemaScheduled?"disabled":"")+'>Objectifs</button>'):h;
};
openPost11=overview;
Object.assign(globalThis,{openV14PostView:view,openV14PostDetail:postDetail,openV14Trials:open,v14TrialCategory:c=>{if(c!=="all"&&!api.categories.includes(c))return false;category=c;return open();},v14TrialDetail:detail,v14StartTrial:rt.start,openV14Goals:goals,v14TrialResult:result,v14TrialRetry:rt.retry});
})();
