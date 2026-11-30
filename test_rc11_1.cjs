const fs=require('fs'),assert=require('node:assert/strict');const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];assert(!src.includes('directTurn8'));assert(src.includes('return canAttack92()&&game.turn!==3&&!game.e.mon.some(Boolean);'));assert(src.includes("m.mode='atk';battle('e',i,null);if(game.over)return;if(!m.used&&m.double10===game.turn)i--;continue;"));let nodes={};let stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});let doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []}};const tests=String.raw`
render=()=>{};persist=()=>{};showModal=()=>{};closeModal=()=>{};sound=()=>{};enqueue=()=>{};

function setup(s='p'){save=fresh();sync11();save.sound=false;fxSpeed=0;start('mirror',true);game.turn=5;game.side=s;game.played=true;game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);game.p.hp=8000;game.e.hp=8000;game.metrics11={};busy=false;}
let m=all.filter(c=>c.type==='monster'&&c.atk>0);let n=0;
for(let side of ['p','e'])for(let c of m){
 setup(side);let p=game[side],o=game[other(side)];
 p.mon[0]=unit10(c.id,c.stars[0],'atk');p.mon[1]=unit10(c.id,c.stars[0],'atk');
 let d0=effective(p.mon[0]).atk,d1=effective(p.mon[1]).atk;
 o.hp=Math.max(8000,d0+d1+1000);let hp=o.hp;
 assert.equal(battle(side,0,null),true);assert.equal(o.hp,hp-d0);
 assert.equal(battle(side,0,null),false);assert.equal(o.hp,hp-d0);
 assert.equal(battle(side,1,null),true);assert.equal(o.hp,hp-d0-d1);
 assert.equal(battle(side,1,null),false);assert.equal(o.hp,hp-d0-d1);n++;
}
for(let side of ['p','e']){
 setup(side);let p=game[side],o=game[other(side)];
 let c=m.find(c=>c.atk>=500&&c.atk<=1000);
 for(let i=0;i<5;i++)p.mon[i]=unit10(c.id,c.stars[0],'atk');
 let hp=o.hp=20000;
 for(let i=0;i<5;i++){hp-=effective(p.mon[i]).atk;assert.equal(battle(side,i,null),true);assert.equal(o.hp,hp);}
 for(let i=0;i<5;i++)assert.equal(battle(side,i,null),false);
 setup(side);p=game[side];o=game[other(side)];
 p.mon[0]=unit10(c.id,c.stars[0],'atk');o.mon[0]=unit10(c.id,c.stars[0],'def');
 assert.equal(battle(side,0,null),false);assert.equal(p.mon[0].used,false);assert.equal(o.hp,8000);
 setup(side);p=game[side];o=game[other(side)];p.mon[0]=unit10(c.id,c.stars[0],'atk');p.mon[1]=unit10(c.id,c.stars[0],'atk');
 let t=all.find(c=>c.type==='trap'&&c.effect!=='trapDestroy');o.sup[0]=t.id;
 assert.equal(battle(side,0,null),true);assert.equal(o.hp,8000);
 let dmg=effective(p.mon[1]).atk;assert.equal(battle(side,1,null),true);assert.equal(o.hp,8000-dmg);
}
setup('p');game.turn=3;game.p.mon[0]=unit10(m[0].id,m[0].stars[0],'atk');assert.equal(battle('p',0,null),false);
setup('p');game.turn=1;game.p.mon[0]=unit10(m[0].id,m[0].stars[0],'atk');assert.equal(battle('p',0,null),false);
assert.equal(all.length,527);assert.equal(fusionStats7.after,74958);assert.equal(audio11Files.length,23);
console.log('RC11.1 : '+n+' scénarios de deux attaques directes à 100 %, refus de réutiliser un monstre, cinq attaques, pièges, terrain occupé et restrictions initiales : OK');
`;new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\n'+tests)(doc,{},{getItem:()=>null,setItem(){}},()=>0,()=>{},{},undefined,assert);
