/* V13.2 baseline: actual campaign start, player actions, AI, turn transitions and rewards.
 * A synthetic policy is not a human player. No live saves, no engine edits.
 */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output,repeatArg="2",offsetArg="784",variant="reward-aware",calibration="none"]=process.argv.slice(2);
assert.ok(["none","base","boss-0","boss-2","boss-strong","master-relief"].includes(calibration));
assert.ok(["control","reward-aware"].includes(variant));
const repeat=Number(repeatArg),offset=Number(offsetArg);
assert.ok(Number.isInteger(repeat)&&repeat>0&&Number.isInteger(offset)&&offset>=0);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=modules.slice(0,modules.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
let seed=1;const math=Object.create(Math);
math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const reseed=n=>{seed=n>>>0;};
const test=String.raw`
render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};persist=()=>{};
const profiles=[
 {name:"Découverte",fusion:false,defense:false,prior:0,blind:2300,pacts:false},
 {name:"Intermédiaire",fusion:true,defense:true,prior:18,blind:2000,pacts:true},
 {name:"Expérimenté",fusion:true,defense:true,prior:35,blind:1700,pacts:true}
];
const ordinary=new Set(C11.cards.map(c=>c.id));
const targets=new Set(calibration==="none"?[27,28,29,30,31,32,33,34,26]:[26,28,30,32,34]);
if(calibration!=="none"&&calibration!=="base"){
 const original=AstralysEnemyBalance;
 globalThis.AstralysEnemyBalance=Object.freeze({...original,adjust(id,deck,catalog,lookup,protectedIds,limit,validate,options={}){
   if(id===26&&calibration.startsWith("boss-")){
     if(calibration==="boss-0"||calibration==="boss-2")return original.adjust(id,deck,catalog,lookup,protectedIds,limit,validate,{count:calibration==="boss-0"?0:2});
     // Harder than the historical enemy deck, while retaining every support
     // and pact, signature, family and all original monster characteristics.
     const next=deck.slice(),protectedSet=new Set(protectedIds);
     const low=next.map((id,i)=>({id,i,c:lookup(id)}))
       .filter(x=>x.c.type==="monster"&&!protectedSet.has(x.id)&&x.c.tier<4)
       .sort((a,b)=>(a.c.atk+a.c.def)-(b.c.atk+b.c.def)||a.i-b.i);
     let changed=0;
     for(const x of low){
       if(changed>=4)break;
       const pool=catalog.filter(c=>c.type==="monster"&&c.tier===4&&c.f===x.c.f&&!protectedSet.has(c.id)&&
         next.filter(id=>id===c.id).length<limit(c.id)&&c.atk+c.def>x.c.atk+x.c.def)
         .sort((a,b)=>(b.atk+b.def)-(a.atk+a.def)||a.id.localeCompare(b.id));
       if(pool.length){next[x.i]=pool[0].id;changed++;}
     }
     assert.equal(next.length,50);assert.ok(validate(next));
     assert.ok(next.every(id=>next.filter(x=>x===id).length<=limit(id)));
     return next;
   }
   if(calibration==="master-relief"&&[28,30,32,34].includes(id)){
     // Stronger relief while retaining signatures and the original non-monsters.
     return original.adjust(id,deck,catalog,lookup,protectedIds,limit,validate,{count:20,tier:2});
   }
   return original.adjust(id,deck,catalog,lookup,protectedIds,limit,validate,options);
 }});
}
const tactical=p=>p.name!=="Découverte";
const expert=p=>p.name==="Expérimenté";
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
function setupAudit(n,profile){
 save=fresh();sync11();save.sound=false;fxSpeed=0;
 pr12State().stage=12;
 const done=celOrder.slice(0,n);
 save.c11.completed=done.filter(id=>id<27);
 save.c11.fragments=n>=24?255:(1<<Math.floor(n/3))-1;
 celState().completed=done.filter(id=>id>=27);celState().final=false;
 save.deck=playerDeckAudit(n,profile);
 for(const id of save.deck)save.c11.economy.owned[id]=Math.max(save.c11.economy.owned[id]||0,save.deck.filter(x=>x===id).length);
 sync11();
 if(variant==="reward-aware"){
   // Only the guaranteed unique signatures actually unlocked by this campaign
   // state; never grant a future signature or any undiscovered special card.
   for(const id of celState().completed){
     const sig=celById.get(id)?.signature;
     if(!sig||save.owned[sig]!==1||save.deck.includes(sig))continue;
     const c=cards[sig];
     const candidates=save.deck.map((id,i)=>({id,i,c:cards[id]}))
       .filter(x=>x.c.type==="monster"&&!celestialIds.has(x.id))
       .sort((a,b)=>(a.c.atk+a.c.def)-(b.c.atk+b.c.def)||a.i-b.i);
     const weakest=candidates[0];
     if(weakest&&c.atk+c.def>weakest.c.atk+weakest.c.def){
       const next=save.deck.slice();next[weakest.i]=sig;
       if(legalDeck11(next))save.deck=next;
     }
   }
 }
 assert.equal(save.deck.length,50);assert.ok(legalDeck11(save.deck),"invalid synthetic deck");assert.ok(validSaveB1(save),"invalid synthetic state");
 game=null;start(celOrder[n],false);
 assert.ok(game&&game.d11.id===celOrder[n],"campaign start rejected");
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
 if(profile.pacts)aiPact10("p");
 // Keep the baseline deck policy unchanged so paired seeds compare tactics.
 // Sacrifices use the exact game validation and cost, never add extra actions.
 if(tactical(profile)&&!game.over&&ritualAllowed("p")){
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
     const mode=profile.defense&&power.atk<threat&&power.def>=power.atk?"def":"atk";
     const powerScore=(mode==="atk"?power.atk:power.def*.9)+Math.min(power.atk,power.def)*.12;
     const oldValue=old?Math.max(effective(old).atk,effective(old).def*.9)+Math.min(effective(old).atk,effective(old).def)*.12:0;
     const gain=powerScore-oldValue;
     if(old&&gain<300)return;
     // Compare material gains, account for the occupied slot's value.
     const score=(old?gain:powerScore)+100-indices.length*100+(old?200:0);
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
           const score=(c.a||0)+.7*(c.d||0)+(effective(m).atk<threat&&effective(m).atk+(c.a||0)>threat?1700:0);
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
     const i=p.hand.findIndex(id=>!relicIds11.includes(id));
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
   if(target===undefined){if(tactical(profile)&&m.mode==="atk"&&enemies.some(x=>!x.v.hidden&&x.v.mode==="atk"&&effective(x.v).atk>atk)){attackFrom=i;fieldTarget=null;changeModeCore();attackFrom=null;}continue;}
   attackFrom=i;fieldTarget=null;
   if(m.mode!=="atk")changeModeCore();
   if(m.mode==="atk"&&canAttack92())battle("p",i,target);
   attackFrom=null;
 }
}
function oneAudit(n,profile,trial){
 reseed((0x9e3779b9^(n*100003+trial*65537+profiles.indexOf(profile)*31337))>>>0);
 setupAudit(n,profile);
 const signatures=game.p.deck.concat(game.p.hand).filter(id=>celestialIds.has(id)).length;
 let steps=0;
 while(!game.over&&steps++<240){
   if(game.side==="p")playerAction(profile);
   else{busy=true;aiTurn();}
   if(game.over)break;
   const next=transition10();
   if(game.over)break;
   if(next==="p"){busy=false;draw("p");}
 }
 const result=game.over?(game.won?"win":"loss"):"timeout";
 return {result,turns:game.turn,playerHp:game.p.hp,enemyHp:game.e.hp,fusions:game.fusions||0,attacks:game.attacks||0,crown:!!game.crown11,signatures};
}
const rows=[];
for(let n=0;n<celOrder.length;n++){
 const id=celOrder[n],d=celById.get(id)||A11.duels[id];
 if(!targets.has(id)||(calibration.startsWith("boss-")&&id!==26)||(calibration==="master-relief"&&id===26))continue;
 for(const p of profiles.filter(p=>p.name!=="Découverte")){
   const row={id,name:d.name,position:n+1,profile:p.name,wins:0,losses:0,timeouts:0,turns:0,playerHp:0,enemyHp:0,fusions:0,attacks:0,crownActivations:0,signatures:0};
   for(let t=0;t<repeat;t++){
     let r;
     try{r=oneAudit(n,p,offset+t);}catch(e){throw Error("Duel "+id+" / "+p.name+" / "+(offset+t)+": "+e.stack);}
     row[r.result==="win"?"wins":r.result==="loss"?"losses":"timeouts"]++;
     for(const k of ["turns","playerHp","enemyHp","fusions","attacks"])row[k]+=r[k];
     row.crownActivations+=+r.crown;row.signatures+=r.signatures;
   }
   rows.push(row);
 }
}
return {rows,repeat,offset,variant,calibration,profiles:profiles.map(p=>({name:p.name,priorDeckReplacements:p.prior,pairFusionKnowledge:p.fusion,usesPacts:p.pacts,fieldFusion:tactical(p),rituals:tactical(p),tripleFusion:expert(p)})),scope:"actual campaign rules and AI; controlled comparison of ordinary synthetic deck proxies with inclusion of already earned signatures; no full sequential campaign simulation; not measured human win rates"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert","Math","reseed","repeat","offset","variant","calibration",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert,math,reseed,repeat,offset,variant,calibration);
const total=report.rows.reduce((a,r)=>a+r.wins+r.losses+r.timeouts,0);
assert.equal(total,(calibration==="none"?9:calibration.startsWith("boss-")?1:calibration==="master-relief"?4:5)*2*repeat);
fs.writeFileSync(output,JSON.stringify({...report,total},null,2)+"\n");
for(const r of report.rows)console.log("PROGRESSION "+JSON.stringify({variant,calibration,id:r.id,name:r.name,profile:r.profile,attempts:repeat,wins:r.wins,losses:r.losses,timeouts:r.timeouts,winRate:Math.round(r.wins/repeat*10000)/100,meanSignatures:Math.round(r.signatures/repeat*100)/100,crownRate:Math.round(r.crownActivations/repeat*10000)/100}));
console.log("PASS progression-aware batch: "+total+" duels; test runtime only.");
