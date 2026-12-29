/* V13.2: bounded tactical preferences; no access to the board or hidden cards.
 * All legality, combat, draws, powers, and rewards remain in the original engine.
 * The adaptive Mirror and the tutorial use the unchanged legacy policy.
 */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysPersonalities=api;})(globalThis,function(){
 "use strict";
 const profiles={
   berserker:{name:"Berserker",atk:.16,def:-.08,fusion:0,material:0,occupy:60,terrain:60,blind:-300,target:"damage",support:{burn:600,burn2:600,heal:-150,heal2:-150}},
   protector:{name:"Protecteur",atk:-.05,def:.20,fusion:0,material:20,occupy:60,terrain:60,blind:400,target:"threat",support:{heal:650,heal2:650,trap:300}},
   alchemist:{name:"Alchimiste",atk:0,def:.03,fusion:240,material:-35,occupy:0,terrain:60,blind:0,target:"threat",support:{equip:180}},
   manipulator:{name:"Manipulateur",atk:0,def:.08,fusion:60,material:15,occupy:0,terrain:80,blind:150,target:"damage",support:{trap:650,destroy:450,wipe:300}},
   summoner:{name:"Invocateur",atk:.03,def:.03,fusion:-30,material:120,occupy:300,terrain:40,blind:100,target:"threat",support:{heal:80}},
   sovereign:{name:"Souverain",atk:.03,def:.04,fusion:40,material:0,occupy:40,terrain:260,blind:50,target:"threat",support:{terrain:700,equip:180}},
   tactician:{name:"Tacticien",atk:.04,def:.04,fusion:60,material:60,occupy:100,terrain:80,blind:100,target:"lethal",support:{destroy:200,equip:200,heal:200,heal2:200}},
   artificer:{name:"Artificier",atk:.08,def:.04,fusion:30,material:65,occupy:60,terrain:60,blind:80,target:"threat",support:{equip:600}},
   enduring:{name:"Endurant",atk:.01,def:.14,fusion:40,material:135,occupy:50,terrain:65,blind:250,target:"threat",support:{heal:350,heal2:350,trap:160,equip:120}},
   destroyer:{name:"Destructeur",atk:.12,def:0,fusion:80,material:0,occupy:20,terrain:100,blind:-150,target:"lethal",support:{destroy:700,wipe:750,burn:300,burn2:300}},
 };
 // Fixed assignments, chosen for variety and celestial domain themes.
 const assignments=["summoner","protector","alchemist","berserker","manipulator","tactician","sovereign","protector","alchemist","artificer","destroyer","artificer","summoner","protector","enduring","alchemist","manipulator","enduring","summoner","berserker","destroyer","tactician","alchemist","sovereign","manipulator","destroyer","destroyer","summoner","protector","berserker","sovereign","protector","manipulator","tactician","sovereign"];
 for(const p of Object.values(profiles)){Object.freeze(p.support);Object.freeze(p);}
 Object.freeze(profiles);Object.freeze(assignments);
 function profile(id){return Number.isInteger(id)&&id>=0&&id<assignments.length?profiles[assignments[id]]:null;}
 function monster(p,x){if(!p)return 0;return p.atk*x.atk+p.def*x.def+p.fusion*x.fusions-p.material*Math.max(0,x.count-1)+p.occupy*Number(x.vacant)+p.terrain*Number(x.favored);}
 function support(p,type,effect){return p?(p.support[type==="trap"?"trap":effect]||0):0;}
 function threshold(p,base){return p?Math.max(1000,base+p.blind):base;}
 function target(p,x,y,atk,hp){
   if(!p)return y.power-x.power;
   const lethal=t=>t.mode==="atk"&&atk-t.power>=hp;
   if(p.target==="lethal")return Number(lethal(y))-Number(lethal(x))||y.power-x.power;
   if(p.target==="damage")return Number(lethal(y))-Number(lethal(x))||Number(y.mode==="atk")-Number(x.mode==="atk")||x.power-y.power;
   return y.power-x.power;
 }
 // Bounded lookahead over own remaining cards and public board only.
 const styles={Berserker:[.65,.15,.25,.6],Protecteur:[.15,.85,.55,.3],Alchimiste:[.9,.45,1,.4],Manipulateur:[.35,.65,.6,.5],Invocateur:[.35,.4,.7,.5],Souverain:[.5,.55,.6,.5],Tacticien:[.75,.8,.8,.8],Destructeur:[.65,.35,.4,.7],Artificier:[.5,.6,.85,1],Endurant:[.25,.8,1,.65]};
 function plan(p,x){
   if(!p||x.level<1)return 0;
   const [fusion,risk,reserve,equip]=styles[p.name]||[0,0,0,0];
   const depth=Math.min(1,Math.max(0,x.level)/4);
   const clip=(n,m)=>Math.max(-m,Math.min(m,Number.isFinite(n)?n:0));
   const safety=x.visibleThreat>0?(Math.max(x.atk,x.def)-x.visibleThreat):0;
   const penalty=x.fails*90;
   const scarcity=x.deckLeft<12?1.4:1;
   return depth*clip(fusion*clip(x.futureFusion,180)+risk*clip(safety*.12,150)+reserve*clip(x.reserveDelta*scarcity,150)+equip*clip(x.equips*100,200)-penalty,240);
 }
 function equipment(p,x){if(!p||p.name!=="Artificier")return 0;return Math.max(-180,Math.min(180,(x.crossesThreat?160:0)+(x.defensive?80:0)));}
 // A bounded public-board search. No opponent card IDs, hidden stats, hand or deck.
 // Evaluate each safe attack, then the best remaining response. On a clear field,
 // remaining attackers may attack directly, so ordering matters.
 function towerAttack(attackers,targets,hp,skill){
   if(skill<.62||!attackers.length||!targets.length)return null;
   let best=null;
   const safe=(a,t)=>Number.isFinite(a.edge[t.slot])&&a.edge[t.slot]>0;
   const hit=(a,t)=>t.mode==="atk"?a.edge[t.slot]:0;
   for(const a of attackers)for(const t of targets){
     if(t.hidden||!safe(a,t))continue;
     const damage=hit(a,t),rest=targets.filter(x=>x.slot!==t.slot);
     const others=attackers.filter(x=>x.slot!==a.slot);
     let future=0;
     if(!rest.length)future=others.reduce((sum,x)=>sum+x.atk,0);
     else for(const b of others)for(const u of rest)if(!u.hidden&&safe(b,u)){
       const direct=rest.length===1?others.filter(x=>x.slot!==b.slot).reduce((sum,x)=>sum+x.atk,0):0;
       future=Math.max(future,hit(b,u)+direct+450);
     }
     const score=(damage>=hp?1000000:0)+damage+(t.mode==="atk"?t.power*.28:t.power*.12)
       +skill*Math.min(18000,future)+(damage+future>=hp?2500:0)-a.atk*.08;
     if(!best||score>best.score)best={attacker:a.slot,target:t.slot,score};
   }
   return best;
 }
 return Object.freeze({profiles,assignments,profile,monster,support,threshold,target,plan,equipment,towerAttack});
});
