const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=process.argv[2],ai=require(path.resolve(root,"v13/domain/ai/personalities.js"));
assert.equal(Object.keys(ai.profiles).length,8);
assert.equal(ai.assignments.length,35);assert.equal(new Set(ai.assignments).size,8);
assert.equal(ai.profile("mirror"),null);assert.equal(ai.profile(35),null);
const x={atk:2500,def:1800,fusions:1,count:2,vacant:true,favored:true};
assert.equal(ai.monster(null,x),0);assert.equal(ai.support(null,"trap","destroy"),0);assert.equal(ai.threshold(null,2000),2000);
assert.ok(ai.monster(ai.profiles.alchemist,{...x,fusions:2})>ai.monster(ai.profiles.alchemist,x));
assert.ok(ai.monster(ai.profiles.summoner,x)>ai.monster(ai.profiles.summoner,{...x,vacant:false}));
assert.ok(ai.monster(ai.profiles.sovereign,x)>ai.monster(ai.profiles.sovereign,{...x,favored:false}));
assert.ok(ai.threshold(ai.profiles.protector,2000)>ai.threshold(ai.profiles.berserker,2000));
assert.ok(ai.support(ai.profiles.manipulator,"trap","trapBurn")>ai.support(ai.profiles.berserker,"trap","trapBurn"));
const t={mode:"atk",power:1000},u={mode:"def",power:2000};
assert.ok(ai.target(ai.profiles.destroyer,t,u,3000,1500)<0);
assert.ok(ai.target(null,t,u,3000,1500)>0);
for(let id=0;id<35;id++){
 const p=ai.profile(id);assert.ok(Object.isFrozen(p));assert.ok(Number.isFinite(ai.monster(p,x)));
 const score=ai.monster(p,x);
 // No hidden identity, hand or deck is accepted or consulted by the scoring policy.
 assert.equal(ai.monster(p,{...x,hiddenOpponentCard:"A",opponentHand:["A"]}),score);
 assert.equal(ai.monster(p,{...x,hiddenOpponentCard:"B",opponentHand:["B"]}),score);
}
const core=fs.readFileSync(path.join(root,"v13/core.js"),"utf8");
assert.ok(core.includes("game.pr12||game.post11?null:AstralysPersonalities.profile(game.d11?.id)"));
assert.ok(core.includes("targets.filter(x=>!x.v.hidden)"));
console.log("PASS personalities: 8 profiles, 35 assigned opponents, bounded scoring, visible-target priority, unchanged mirror/tutorial fallback.");
