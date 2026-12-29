/* V14: Astral trials. Declarative missions, independent mastery, no campaign mutations. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysTrials=api;})(globalThis,function(){
"use strict";
const categories=["Puissance","Résistance","Alchimie","Royaumes","Sacrifice","Néant"];
const rewards=Object.freeze([5,10,15]); // ordinary stars, once per mastered objective
const goal=(metric,op,value,label)=>({metric,op,value,label});
const g=(metric,value,label)=>goal(metric,">=",value,label);
const l=(metric,value,label)=>goal(metric,"<=",value,label);
const eq=(metric,value,label)=>goal(metric,"=",value,label);
// 'turns' is the engine's turn count (both sides). All extra objectives require victory.
const rows=[
 ["La force des faibles","loan",{maxAtk:1800},8000,8000,null,0,2,g("fusions",3,"Réussir 3 fusions"),l("turns",8,"Gagner en 8 tours ou moins")],
 ["Assaut fulgurant","own",{},8000,8000,null,3,4,l("turns",12,"Gagner en 12 tours ou moins"),l("turns",6,"Gagner en 6 tours ou moins")],
 ["Le briseur de lignes","own",{},8000,8000,null,7,4,g("destroyedByAttack",3,"Détruire 3 monstres adverses en attaquant"),g("destroyedByAttack",5,"En détruire 5")],
 ["Les lames du zénith","own",{},8000,8000,null,0,4,g("directAttacks",2,"Porter 2 attaques directes"),g("directAttacks",4,"Porter 4 attaques directes")],
 ["Le choc des titans","own",{},8000,8000,null,10,5,g("maxAttack",3500,"Attaquer avec au moins 3 500 ATK"),g("maxAttack",4000,"Attaquer avec au moins 4 000 ATK")],
 ["Rempart astral","loan",{minDef:1400},8000,8000,null,3,3,g("defenseWins",1,"Repousser une attaque en défense"),g("defenseWins",2,"Repousser 2 attaques en défense")],
 ["Le souffle de vie","loan",{healing:true},4000,8000,null,4,3,g("healing",1500,"Récupérer 1 500 PV"),g("healing",3000,"Récupérer 3 000 PV")],
 ["Le gardien immuable","own",{},8000,8000,null,7,4,g("hp",6000,"Terminer avec au moins 6 000 PV"),eq("hp",8000,"Terminer avec 8 000 PV")],
 ["Dernière lumière","own",{},2000,8000,null,9,4,g("hp",2000,"Terminer avec au moins 2 000 PV"),g("healing",2000,"Récupérer 2 000 PV")],
 ["L’ultime résistance","own",{},1000,8000,null,10,5,g("defenseWins",1,"Repousser une attaque en défense"),g("healing",2000,"Récupérer 2 000 PV")],
 ["L’apprenti alchimiste","loan",{maxAtk:2200},8000,8000,null,2,3,g("fusions",2,"Réaliser 2 fusions"),g("fusions",4,"Réaliser 4 fusions")],
 ["L’union des essences","own",{},8000,8000,null,4,4,g("distinctFusions",2,"Réaliser 2 recettes différentes"),g("distinctFusions",3,"Réaliser 3 recettes différentes")],
 ["La chaîne des astres","own",{},8000,8000,null,5,4,g("maxChain",2,"Enchaîner 2 fusions dans une action"),g("maxChain",3,"Enchaîner 3 fusions dans une action")],
 ["Le maître des combinaisons","own",{},8000,8000,null,8,4,g("equips",2,"Appliquer 2 équipements"),g("fusions",5,"Réaliser 5 fusions")],
 ["Le grand alchimiste","own",{},8000,8000,null,9,5,g("distinctFusions",5,"Réaliser 5 recettes différentes"),g("distinctFusions",7,"Réaliser 7 recettes différentes")],
 ["La vie renaissante","loan",{terrain:"T0"},8000,8000,"T0",4,3,g("terrainTurns",3,"Jouer 3 tours sur le domaine initial"),g("terrainTurns",5,"Jouer 5 tours sur le domaine initial")],
 ["L’enclume solaire","loan",{terrain:"T1"},8000,8000,"T1",5,4,g("terrainTurns",3,"Jouer 3 tours sur le domaine initial"),g("fusions",3,"Réaliser 3 fusions")],
 ["Les marées éternelles","loan",{terrain:"T2"},8000,8000,"T2",6,4,g("terrainTurns",4,"Jouer 4 tours sur le domaine initial"),g("hp",5000,"Terminer avec au moins 5 000 PV")],
 ["La voûte étoilée","loan",{terrain:"T3"},8000,8000,"T3",11,4,g("terrainTurns",4,"Jouer 4 tours sur le domaine initial"),g("astralWins",2,"Remporter 2 combats avec avantage astral")],
 ["La conquête des royaumes","own",{},8000,8000,"T0",9,5,g("terrains",2,"Activer 2 terrains différents"),g("terrains",3,"Activer 3 terrains différents")],
 ["L’offrande du novice","loan",{healing:true},6000,8000,null,2,2,g("rituals",1,"Effectuer 1 sacrifice"),g("rituals",3,"Effectuer 3 sacrifices")],
 ["Le prix du pouvoir","loan",{pacts:true},8000,8000,null,3,4,g("pacts",1,"Activer 1 Pacte"),g("pacts",3,"Activer 3 Pactes")],
 ["Le serment des astres","own",{},8000,8000,null,5,4,g("distinctRituals",2,"Effectuer 2 sacrifices différents"),g("distinctRituals",4,"Effectuer 4 sacrifices différents")],
 ["Les deux voies","own",{},8000,8000,null,8,4,g("rituals",3,"Effectuer 3 sacrifices"),g("pacts",2,"Activer 2 Pactes")],
 ["Le dernier souffle","own",{},2000,8000,null,10,5,g("distinctRituals",3,"Effectuer 3 sacrifices différents"),g("pacts",2,"Activer 2 Pactes")],
 ["Au seuil du Néant","own",{},8000,8000,"T4",9,5,g("hp",5000,"Terminer avec au moins 5 000 PV"),l("turns",14,"Gagner en 14 tours ou moins")],
 ["Le crépuscule des âmes","own",{},5000,8000,"T4",8,5,g("fusions",4,"Réaliser 4 fusions"),g("destroyedByAttack",4,"Détruire 4 monstres en attaquant")],
 ["La nuit sans fin","own",{},3000,8000,"T4",10,6,g("defenseWins",2,"Repousser 2 attaques en défense"),g("hp",3500,"Terminer avec au moins 3 500 PV")],
 ["L’éclipse souveraine","own",{},8000,8000,"T4",11,7,g("distinctFusions",4,"Réaliser 4 recettes différentes"),g("astralWins",3,"Remporter 3 combats avec avantage astral")],
 ["Au-delà du Néant","own",{},4000,8000,"T4",0,7,g("hp",3500,"Terminer avec au moins 3 500 PV"),l("turns",10,"Gagner en 10 tours ou moins")]
];
// Endgame progression: deck tier is a target average, distinct from AI search depth.
const curve=Object.freeze([.20,.45,.65,.90,1.10,1.25,1.40,1.55,1.65,1.75,1.85,1.95,2.05,2.15,2.25,2.35,2.45,2.55,2.65,2.75,2.85,2.95,3.05,3.15,3.25,3.40,3.55,3.70,3.85,4.00]);
function profile(power,aiLevel,enemyHP){
 return Object.freeze({power,aiLevel,enemyHP,pacts:Math.min(5,Math.floor(power*1.35)),control:Math.round(Math.max(0,power-0.8)*3)});
}
function trialProfile(i){
 const level=i<4?0:i<9?1:i<16?2:i<23?3:4;
 return profile(curve[i],level,i<2?5000:i<4?6000:i<7?7000:8000);
}
// Two separate, bounded axes: legal card quality and tactical competence.
const towerStages=Object.freeze([
 [4,0,"Instinctif"],[10,1,"Apprenti"],[20,2,"Combattant"],[35,3,"Stratège"],
 [50,4,"Tacticien"],[75,5,"Expert"],[100,6,"Maître stratège"],[Infinity,7,"Grand maître"]
]);
function interpolateTower(floor,anchors){
 for(let i=1;i<anchors.length;i++)if(floor<=anchors[i][0]){
  const [a,x]=anchors[i-1],[b,y]=anchors[i];return x+(y-x)*(floor-a)/(b-a);
 }
 return anchors[anchors.length-1][1];
}
function towerProfile(id){
 if(!Number.isSafeInteger(id)||id<1)throw Error("Étage invalide");
 const [,,label]=towerStages.find(t=>id<=t[0]),level=towerStages.find(t=>id<=t[0])[1];
 const power=interpolateTower(id,[[1,.25],[5,.65],[10,1.24],[25,2.50],[50,3.25],[75,3.70],[100,4]]);
 const skill=interpolateTower(id,[[1,0],[10,.18],[25,.40],[50,.62],[100,.85],[250,1]]);
 const rankBias=interpolateTower(id,[[1,0],[50,0],[100,.30],[250,1]]);
 return Object.freeze({...profile(power,level,Math.min(8000,5000+(id-1)*350)),
  towerSkill:skill,towerLabel:label,rankBias,mistake:Math.max(0,.60*(1-skill/.62))});
}
function postProfile(mode,id){
 if(mode==="primordial"&&Number.isInteger(id)&&id>=0&&id<12){
  return profile(.65+id*.25,Math.min(4,Math.floor(id/3)),Math.min(8000,5500+id*500));
 }
 if(mode==="expert"&&Number.isInteger(id)&&id>=0&&id<8){
  return profile(1.05+id*.39,Math.min(4,1+Math.floor(id/2)),Math.min(8000,6500+id*500));
 }
 if(mode==="tower"&&Number.isSafeInteger(id)&&id>=1){
  return towerProfile(id);
 }
 throw Error("Épreuve invalide");
}
const missions=Object.freeze(rows.map((r,i)=>{
 const [name,deck,loan,originalPlayerHP,,terrain,family,,a,b]=r;
 const balance=trialProfile(i);
 // Gradually introduce endurance handicaps rather than sudden early walls.
 const hardship={6:6000,8:6500,9:6000,20:6000,23:6000,24:3500,25:4500,26:4000,27:3000,28:3500,29:2000};
 const playerHP=hardship[i]??Math.max(originalPlayerHP,i<10?7000:i<20?6500:5000);
 return Object.freeze({id:i+1,category:categories[Math.floor(i/5)],name,deck,loan:Object.freeze(loan),playerHP,enemyHP:balance.enemyHP,terrain,family,aiLevel:balance.aiLevel,balance,goals:Object.freeze([Object.freeze({metric:"won",op:"=",value:1,label:"Remporter le duel"}),Object.freeze(a),Object.freeze(b)])});
}));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const empty=()=>({version:1,records:{}});
function valid(s){
 return !!s&&s.version===1&&s.records&&typeof s.records==="object"&&!Array.isArray(s.records)&&Object.entries(s.records).every(([k,r])=>/^(?:[1-9]|[12]\d|30)$/.test(k)&&r&&nat(r.attempts)&&nat(r.wins)&&r.wins<=r.attempts&&Number.isInteger(r.mask)&&r.mask>=0&&r.mask<=7&&(!r.mask||r.wins>0&&(r.mask&1)===1)&&((r.wins===0)===(r.mask===0)));
}
function state(s){if(s===undefined)return empty();if(!valid(s))throw Error("Progression des épreuves invalide");return JSON.parse(JSON.stringify(s));}
function evaluate(id,won,metrics){
 const m=missions[id-1];if(!Number.isInteger(id)||!m||typeof won!=="boolean")throw Error("Épreuve invalide");
 if(!won)return 0;
 let mask=1;
 for(let i=1;i<3;i++){const {metric,op,value}=m.goals[i],n=metrics[metric];if(!Number.isFinite(n)||n<0)continue;if(op===">="?n>=value:op==="<="?n<=value:n===value)mask|=1<<i;}
 return mask;
}
function record(s,id,won,metrics){
 const next=state(s),mask=evaluate(id,won,metrics),r=next.records[id]||{attempts:0,wins:0,mask:0};
 const newMask=mask&~r.mask;
 let stars=0;for(let i=0;i<3;i++)if(newMask&(1<<i))stars+=rewards[i];
 next.records[id]={attempts:r.attempts+1,wins:r.wins+Number(won),mask:r.mask|mask};
 if(!valid(next))throw Error("Résultat invalide");
 return {state:next,mask,newMask,stars};
}
const pop=n=>((n&1)?1:0)+((n&2)?1:0)+((n&4)?1:0);
function summary(s){const values=Object.values(state(s).records);return {completed:values.filter(r=>r.mask&1).length,mastery:values.reduce((n,r)=>n+pop(r.mask),0),total:90};}
return Object.freeze({categories:Object.freeze(categories),missions,rewards,postProfile,towerProfile,valid,state,evaluate,record,summary});
});
