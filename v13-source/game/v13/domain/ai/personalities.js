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
   destroyer:{name:"Destructeur",atk:.12,def:0,fusion:80,material:0,occupy:20,terrain:100,blind:-150,target:"lethal",support:{destroy:700,wipe:750,burn:300,burn2:300}},
 };
 // Fixed assignments, chosen for variety and celestial domain themes.
 const assignments=["summoner","protector","alchemist","berserker","manipulator","tactician","sovereign","protector","alchemist","berserker","destroyer","tactician","summoner","protector","manipulator","alchemist","manipulator","destroyer","summoner","berserker","destroyer","tactician","alchemist","sovereign","manipulator","destroyer","destroyer","summoner","protector","berserker","sovereign","protector","manipulator","tactician","sovereign"];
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
 return Object.freeze({profiles,assignments,profile,monster,support,threshold,target});
});
