/* V13.2 baseline: actual campaign start, player actions, AI, turn transitions and rewards.
 * A synthetic policy is not a human player. No live saves, no engine edits.
 */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output,repeatArg="2",offsetArg="0"]=process.argv.slice(2);
const variant="reward-aware";
const repeat=Number(repeatArg),offset=Number(offsetArg);
assert.ok(Number.isInteger(repeat)&&repeat>0&&Number.isInteger(offset)&&offset>=0);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=[...modules.slice(0,modules.indexOf("core.js")+1),"domain/campaign/trial-runtime.js"].map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
let seed=1;const math=Object.create(Math);
math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const reseed=n=>{seed=n>>>0;};
const test=String.raw`
render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};globalThis.v14TrialResult=()=>{};
const profiles=[
 {name:"Victoire",fusion:true,defense:true,prior:35,blind:1700,pacts:true},
 {name:"Maîtrise",fusion:true,defense:true,prior:35,blind:1700,pacts:true}
];
const ordinary=new Set(C11.cards.map(c=>c.id));
const tactical=()=>true,expert=()=>true;
const mastery=p=>p.name==="Maîtrise";
function goals(m){return new Set(m.goals.slice(1).map(g=>g.metric));}
function incomplete(metric){
 const m=AstralysTrials.missions[game.trialV14.id-1],stats=AstralysTrialRuntime.stats();
 return m.goals.slice(1).some(g=>g.metric===metric&&g.op===">="&&stats[metric]<g.value);
}
function adaptDeck(deck,m){
 const wanted=goals(m);
 function add(id,replace){
  const n=deck.filter(x=>x===id).length;
  if(n>=limitRC2(id))return false;
  const i=deck.findIndex(x=>x!==id&&replace(cards[x]));
  if(i<0)return false;const d=deck.slice();d[i]=id;
  if(!deckValid10(d))return false;deck[i]=id;return true;
 }
 const needHeal=wanted.has("healing")||wanted.has("hp");
 const needPact=wanted.has("pacts");
 const needTerrain=wanted.has("terrains");
 const needEquip=wanted.has("equips")||wanted.has("maxAttack");
 const needDefense=wanted.has("defenseWins");
 const support=c=>["magic","trap"].includes(c.type)&&!["heal","heal2","terrain","equip"].includes(c.effect);
 if(needPact){
   const desired=["K06","K08","K09","K11","K17"];
   for(const id of desired){
     if(deck.includes(id))continue;
     if(!add(id,c=>c.type==="pact"&&!desired.includes(c.id))&&!add(id,support))add(id,c=>c.type==="monster"&&c.tier<=2);
   }
 }
 if(needHeal){const pool=C11.cards.filter(c=>["heal","heal2"].includes(c.effect)).sort((a,b)=>(b.value||0)-(a.value||0));for(const c of pool.slice(0,3))for(let i=0;i<2;i++)add(c.id,support);}
 if(needTerrain){for(const c of C11.cards.filter(c=>c.effect==="terrain"))add(c.id,support);}
 if(needEquip){const families=deck.filter(id=>cards[id].type==="monster").map(id=>cards[id].f);const pool=C11.cards.filter(c=>c.effect==="equip").sort((a,b)=>families.filter(f=>b.f.includes(f)).length-families.filter(f=>a.f.includes(f)).length);for(const c of pool.slice(0,4))add(c.id,support);}
 if(needDefense){const pool=C11.cards.filter(c=>c.type==="monster"&&!c.exclusive).sort((a,b)=>b.def-a.def);for(const c of pool.slice(0,10))add(c.id,x=>x.type==="monster"&&x.def<c.def-700);}
 return deck;
}
function playerDeckAudit(n,profile,trial){
 const deck=starter().slice();
 if(!n||!profile.prior)return deck;
 const priorId=celOrder[n-1],source=A11.deckFor(priorId,C11,rand(2147483647),deck);
 const candidates=source.filter(id=>ordinary.has(id)&&!relicIds11.includes(id)&&!crownIds7.includes(id));
 const pool=shuffle(candidates);
 let changes=0;
 for(const id of pool){
   if(changes>=profile.prior)break;
   const incoming=cards[id];
   const options=deck.map((old,i)=>({old,i,c:cards[old]})).filter(x=>x.old!==id&&x.c.type===incoming.type);
   if(!options.length)continue;
   options.sort((a,b)=>(a.c.atk||0)+(a.c.def||0)-(b.c.atk||0)-(b.c.def||0));
   for(const option of options){
     if(incoming.type==="monster"&&(incoming.atk+incoming.def)<=(option.c.atk+option.c.def))continue;
     const next=deck.slice();next[option.i]=id;
     if(!deckValid10(next)||next.filter(x=>x===id).length>limitRC2(id))continue;
     deck[option.i]=id;changes++;break;
   }
 }
 return deck;
}
function setupAudit(m,profile){
 game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
 pr12State().stage=12;save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
 celState().completed=[27,28,29,30,31,32,33,34];celState().final=true;
 save.deck=playerDeckAudit(35,profile);
 if(mastery(profile)&&m.deck==="own")adaptDeck(save.deck,m);
 for(const id of save.deck)save.c11.economy.owned[id]=Math.max(save.c11.economy.owned[id]||0,save.deck.filter(x=>x===id).length);
 sync11();
 // Use earned signatures, except on fusion-focused objectives where material diversity matters.
 if(m.deck==="own"&&!(mastery(profile)&&m.category==="Alchimie")){
   for(const id of celState().completed){
     const sig=celById.get(id)?.signature;
     if(!sig||save.owned[sig]!==1||save.deck.includes(sig))continue;
     const c=cards[sig],weakest=save.deck.map((id,i)=>({id,i,c:cards[id]})).filter(x=>x.c.type==="monster"&&!celestialIds.has(x.id)).sort((a,b)=>(a.c.atk+a.c.def)-(b.c.atk+b.c.def)||a.i-b.i)[0];
     if(weakest&&c.atk+c.def>weakest.c.atk+weakest.c.def){const next=save.deck.slice();next[weakest.i]=sig;if(legalDeck11(next))save.deck=next;}
   }
 }
 assert.ok(legalDeck11(save.deck));assert.ok(validSaveB1(save));
 persist();
 assert.ok(AstralysTrialRuntime.start(m.id),"trial start rejected");
 assert.equal(game.trialV14.id,m.id);
}
function playerAction(profile){
 if(game.over)return;
 busy=false;
 let p=game.p,o=game.e;
 if(game.final11&&!game.crown11){
   // Use only the actual player-facing search, assembly and activation actions.
   relicSearch11();
   for(let guard=0;guard<8;guard++){
     const idx=p.hand.findIndex(id=>relicIds11.includes(id)&&!(game.altar11&R11.maskForId(id)));
     if(idx<0)break;
     const len=p.hand.length;relicFuse11(idx);if(p.hand.length===len)break;
   }
   if(game.altar11===255)relicActivate11();
 }
 let usedPact=false;
 if(mastery(profile)&&incomplete("pacts")){
   for(const id of ["K08","K09","K11","K06","K17","K02","K03","K01","K20","K04","K10"]){
     if(!p.hand.includes(id)||!pactPossible10("p",id))continue;
     if(id==="K06"&&p.hp>5500||id==="K01"||id==="K10"||id==="K04")continue;
     const targets=pactTargets10("p",id).sort((a,b)=>effective((id==="K20"?o:p).mon[b]).atk-effective((id==="K20"?o:p).mon[a]).atk);
     if(applyPact10("p",id,targets[0]??null,targets[1]??null)){usedPact=true;break;}
   }
 }
 if(profile.pacts&&!usedPact)aiPact10("p");
 // Keep the baseline deck policy unchanged so paired seeds compare tactics.
 // Sacrifices use the exact game validation and cost, never add extra actions.
 if(tactical(profile)&&!game.over&&ritualAllowed("p")){
   if(mastery(profile)&&(incomplete("rituals")||incomplete("distinctRituals"))){
     const src=ritualSources("p");
     for(const k of ["breath","heal","vital","echo","revive","knowledge","rebirth"]){
       if(!ritualPossible("p",k)||game.trialV14.ritualKinds.includes(k)&&incomplete("distinctRituals"))continue;
       const target=k==="vital"?p.mon.findIndex(Boolean):k==="revive"?graveTargets("p")[0]:k==="knowledge"?0:null;
       if(applyRitual("p",k,src.slice(0,RITUALS[k].cost),target,k==="vital"?100:0,"def"))break;
     }
   }
   const own=p.mon.filter(Boolean),opp=o.mon.filter(Boolean);
   if(p.hp<1800&&ritualPossible("p","breath"))applyRitual("p","breath",[]);
   else if(own.length<=1&&ritualPossible("p","rebirth")&&p.grave.filter(id=>cards[id]?.type==="monster").length>=3)applyRitual("p","rebirth",[]);
   else if(p.hp<=5000&&own.length>=2){
     const weak=ritualSources("p").sort((a,b)=>effective(p.mon[a]).atk-effective(p.mon[b]).atk)[0];
     if(weak!==undefined&&effective(p.mon[weak]).atk<=1100&&ritualPossible("p","heal"))applyRitual("p","heal",[weak]);
   }
 }
 if(game.over)return;
 if(canPlay()){
   let best=null;
   const threat=Math.max(0,...o.mon.filter(m=>m&&!m.hidden&&m.mode==="atk").map(m=>effective(m).atk));
   const candidates=p.hand.map((_,i)=>[i]);
   // Expert/intermediate policy has access to the rules of ordinary pair
   // fusions; this is a synthetic knowledge-rich benchmark, not a novice.
   if(profile.fusion)for(let a=0;a<p.hand.length;a++)for(let b=0;b<p.hand.length;b++)if(a!==b){
     candidates.push([a,b]);
     if(expert(profile))for(let c=0;c<p.hand.length;c++)if(c!==a&&c!==b)candidates.push([a,b,c]);
   }
   function chooseStar(c){
     if(!tactical(profile))return c.stars[0];
     const visible=o.mon.filter(m=>m&&!m.hidden);
     return c.stars.slice().sort((a,b)=>visible.reduce((sum,m)=>sum+(beats(b,m.star)?1:0)-(beats(a,m.star)?1:0)+(beats(m.star,a)?1:0)-(beats(m.star,b)?1:0),0))[0];
   }
   function scoreMonster(calc,indices,i,old){
     const c=cards[calc.result.id];if(!c||c.type!=="monster"||!(ordinary.has(c.id)||variant==="reward-aware"&&celestialIds.has(c.id)&&save.owned[c.id]===1))return;
     const power=effective(calc.result),star=chooseStar(c);
     const mode=profile.defense&&(power.atk<threat&&power.def>=power.atk||mastery(profile)&&incomplete("defenseWins")&&power.def>=Math.max(1400,threat))?"def":"atk";
     const powerScore=(mode==="atk"?power.atk:power.def*.9)+Math.min(power.atk,power.def)*.12;
     const oldValue=old?Math.max(effective(old).atk,effective(old).def*.9)+Math.min(effective(old).atk,effective(old).def)*.12:0;
     const gain=powerScore-oldValue;
     if(old&&gain<300)return;
     // Compare material gains, account for the occupied slot's value.
     let score=(old?gain:powerScore)+100-indices.length*100+(old?200:0);
     if(mastery(profile)){const f=calc.steps.filter(s=>s.kind==="fusion");if(incomplete("fusions")||incomplete("distinctFusions")||incomplete("maxChain"))score+=f.length*600;if(incomplete("equips"))score+=calc.steps.filter(s=>s.kind==="equip").length*700;if(incomplete("defenseWins")&&mode==="def")score+=power.def*.35;}
     if(!best||score>best.score)best={indices,zone:"mon",i,mode,star,score};
   }
   for(const indices of candidates){
     const ids=indices.map(i=>p.hand[i]);
     if(ids.some(id=>isPact10(id)||relicIds11.includes(id)))continue;
     const calc=sequence(ids,null,false),c=cards[calc.result.id];
     // Field fusions may work even when the same cards alone do not.
     if(tactical(profile))for(let i=0;i<5;i++){
       const old=p.mon[i];if(!old||locked10(old))continue;
       const field=sequence(ids,old,false);
       if(!field.steps.length||field.steps.some(s=>s.kind==="fail")||!field.steps.some(s=>s.kind==="fusion"||s.kind==="equip"))continue;
       scoreMonster(field,indices,i,old);
     }
     if(!c||calc.steps.some(s=>s.kind==="fail")||!(ordinary.has(c.id)||variant==="reward-aware"&&celestialIds.has(c.id)&&save.owned[c.id]===1))continue;
     if(c.type==="monster"){
       for(let i=0;i<5;i++){
         if(p.mon[i])continue;
         scoreMonster(calc,indices,i,null);
       }
     }else{
       if(tactical(profile)&&c.effect==="equip"){
         for(let i=0;i<5;i++){
           const m=p.mon[i];if(!m||!c.f?.includes(cards[m.id].f))continue;
           const score=(c.a||0)+.7*(c.d||0)+(effective(m).atk<threat&&effective(m).atk+(c.a||0)>threat?1700:0)+(mastery(profile)&&incomplete("equips")?2200:0);
           if(!best||score>best.score)best={indices,zone:"mon",i,mode:"equip",star:0,score};
         }
         continue;
       }
       const i=p.sup.indexOf(null);if(i<0||c.effect==="equip"||c.type==="relic")continue;
       let score=0,mode=c.type==="trap"?"set":"cast";
       if(c.type==="trap"&&!p.sup.some(id=>id&&cards[id].type==="trap"))score=p.mon.some(Boolean)?1900:500;
       if(["heal","heal2"].includes(c.effect)&&p.hp<6500)score=1700;
       if(["burn","burn2"].includes(c.effect))score=o.hp<=(c.value||700)?12000:600;
       if(c.effect==="destroy"&&o.mon.some(m=>m&&!m.hidden&&effective(m).atk>=2000))score=2700;
       if(c.effect==="wipe"&&o.mon.filter(Boolean).length>p.mon.filter(Boolean).length+1)score=3500;
       if(c.effect==="terrain"&&terrainAdvantage(c.id,"p")>300)score=2000;
       if(mastery(profile)&&["heal","heal2"].includes(c.effect)&&p.hp<7000&&incomplete("healing"))score+=2200;
       if(mastery(profile)&&c.effect==="terrain"&&incomplete("terrains")&&!game.trialV14.terrainKinds.includes(c.id))score+=2300;
       if(score&&(!best||score>best.score))best={indices,zone:"sup",i,mode,star:0,score};
     }
   }
   if(best){
     selected=best.indices;fieldTarget="placing";
     if(slotKind8(best.zone,best.i)){if(best.mode==="equip")commitEquip8(best.i);else commit(best.zone,best.i,best.star,best.mode,best.mode==="def"&&best.indices.length===1||best.mode==="set");}
     selected=[];fieldTarget=null;attackFrom=null;
   }
   if(canPlay()){
     // Existing discard action is the only fallback; no free draw or free pose.
     const keepPact=mastery(profile)&&incomplete("pacts");const i=p.hand.findIndex(id=>!relicIds11.includes(id)&&(!keepPact||!isPact10(id)));
     if(i>=0)discardPose25("p",i);else game.played=true;
   }
 }
 if(game.over)return;
 for(let i=0;i<5&&!game.over;i++){
   const m=p.mon[i];if(!m||m.used||locked10(m))continue;
   const enemies=o.mon.map((v,j)=>({v,j})).filter(x=>x.v);
   const atk=effective(m).atk;
   const known=enemies.filter(x=>!x.v.hidden).map(x=>({...x,power:(x.v.mode==="atk"?effective(x.v).atk:effective(x.v).def)+combatStars94("p",m,x.v).bonusD-combatStars94("p",m,x.v).bonusA})).filter(x=>atk>x.power).sort((a,b)=>b.power-a.power);
   const blind=enemies.find(x=>x.v.hidden);
   const target=!enemies.length?null:known.length?known[0].j:blind&&atk>=profile.blind?blind.j:undefined;
   if(mastery(profile)&&incomplete("defenseWins")&&m.mode==="def"&&game.turn<24&&p.hp>=500)continue;
   // A mastery player may choose not to finish immediately; no free actions/draws.
   const needsTime=["pacts","terrains","defenseWins","healing","distinctFusions","maxChain","rituals","distinctRituals"].some(incomplete);
   const timed=AstralysTrials.missions[game.trialV14.id-1].goals.some(x=>x.metric==="turns");
   if(mastery(profile)&&!timed&&needsTime&&target===null&&atk>=o.hp&&p.hp>=1000&&game.turn<23&&p.deck.length>=6&&p.mon.filter(Boolean).length>=2)continue;
   if(target===undefined){if(tactical(profile)&&m.mode==="atk"&&enemies.some(x=>!x.v.hidden&&x.v.mode==="atk"&&effective(x.v).atk>atk)){attackFrom=i;fieldTarget=null;changeModeCore();attackFrom=null;}continue;}
   attackFrom=i;fieldTarget=null;
   if(m.mode!=="atk")changeModeCore();
   if(m.mode==="atk"&&canAttack92())battle("p",i,target);
   attackFrom=null;
 }
}
function oneAudit(m,profile,trial){
 reseed((0x9e3779b9^(m.id*100003+trial*65537+profiles.indexOf(profile)*31337))>>>0);
 setupAudit(m,profile);
 let steps=0;
 while(!game.over&&steps++<240){
   if(game.side==="p")playerAction(profile);
   else{busy=true;aiTurn();}
   if(game.over)break;
   const next=transition10();
   if(game.over)break;
   if(next==="p"){busy=false;draw("p");}
 }
 const result=game.over?(game.won?"win":"loss"):"timeout",t=game.trialV14;
 if(game.over)assert.ok(t.settlement?.saved,"trial settlement failed "+t.settlement?.error);
 const stats=t.settlement?.metrics||AstralysTrialRuntime.stats();
 const mask=t.settlement?.result?.mask||0;
 return {result,stats,mask};
}
const rows=[];
for(const m of AstralysTrials.missions)for(const p of profiles){
 const row={id:m.id,name:m.name,category:m.category,profile:p.name,wins:0,losses:0,timeouts:0,mastered:0,goal2:0,goal3:0,turns:0,metrics:{},maxima:{}};
 for(let t=0;t<repeat;t++){
   let r;try{r=oneAudit(m,p,offset+t);}catch(e){throw Error("Trial "+m.id+" / "+p.name+" / "+(offset+t)+": "+e.stack);}
   row[r.result==="win"?"wins":r.result==="loss"?"losses":"timeouts"]++;
   row.mastered+=Number(r.mask===7);row.goal2+=Number(!!(r.mask&2));row.goal3+=Number(!!(r.mask&4));row.turns+=r.stats.turns;
   for(const [k,v] of Object.entries(r.stats)){if(typeof v!=="number")continue;row.metrics[k]=(row.metrics[k]||0)+v;row.maxima[k]=Math.max(row.maxima[k]||0,v);}
 }
 rows.push(row);
}
return {rows,repeat,offset,scope:"actual trial runtime, real combat actions and mastery settlement; synthetic post-campaign ownership and two heuristic policies; not measured human win rates"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert","Math","reseed","repeat","offset","variant",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert,math,reseed,repeat,offset,variant);
const total=report.rows.reduce((a,r)=>a+r.wins+r.losses+r.timeouts,0);
assert.equal(total,30*2*repeat);
fs.writeFileSync(output,JSON.stringify({...report,total},null,2)+"\n");
for(const r of report.rows)console.log("TRIAL "+JSON.stringify({id:r.id,name:r.name,profile:r.profile,attempts:repeat,wins:r.wins,mastered:r.mastered,goal2:r.goal2,goal3:r.goal3,timeouts:r.timeouts}));
console.log("PASS V14 trial simulations: "+total+" actual trial duels.");
