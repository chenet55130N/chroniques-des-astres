const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
let nodes={},store={};const stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
let ctx=vm.createContext({console,document:{body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []}},window:{},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},setTimeout:f=>0,clearTimeout(){},navigator:{},Math});
const run=s=>vm.runInContext(s,ctx);run(src);
let groups=0;function test(n,f){f();groups++;console.log('OK '+n)}
function reset(){run("save.sound=false;fxSpeed=0;start('mirror',true);game.turn=5;game.side='p';busy=false;game.played=false;game.p.hand=[];game.p.grave=[];game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);game.p.hp=8000;game.e.hp=8000;")}

test('Accueil : illustration officielle et suivi des 8 fragments',()=>{run("save=fresh();sync11();state11().fragments=3");let h=run("home()");assert(h.includes('src="./assets/astralis-9.webp"'));assert(h.includes('2/8 fragments récupérés'));assert(h.includes('Couronne à reconstituer'));assert.equal((h.match(/class="found"/g)||[]).length,2);assert(!h.includes('src="./assets/couronne-2.svg"'))});
test('Tarek : niveau 2 et copie utile uniquement',()=>{reset();assert.equal(run("A11.duels.find(d=>d.id===5).aiLevel"),2);run('game.e.mon[0]=unit10("M0_0",0,"atk");game.e.mon[0].hidden=false;game.e.mon[0].used=false;game.p.mon[0]=unit10("M0_4",0,"atk");game.p.mon[0].hidden=false');assert(run('scoreRelic5("e","R_MIRAGES",0,5)>0'));run('game.e.mon[0].used=true');assert.equal(run('scoreRelic5("e","R_MIRAGES",0,5)'),-1)});
test('Azrak : temporiser, puis exploiter la Tempête',()=>{reset();run('game.p.mon[0]=unit10("M0_4",0,"atk");game.p.mon[0].hidden=false');assert.equal(run('scoreRelic5("e","R_TEMPETE",-1,-1)'),-1);run('game.e.mon[0]=unit10("M0_0",0,"atk");game.e.mon[0].used=false;game.p.mon[1]=unit10("M0_4",0,"atk");game.p.mon[1].hidden=false');assert(run('scoreRelic5("e","R_TEMPETE",-1,-1)>0'))});
test('Vael : conserver Éternité tant que le danger est faible',()=>{reset();assert.equal(run('scoreRelic5("e","R_ETERNITE",-1,-1)'),-1);run('game.e.hp=2000');assert(run('scoreRelic5("e","R_ETERNITE",-1,-1)>0'))});
test('Miroir et deck de 50 préservés',()=>{reset();run("start('mirror',true)");assert(run('JSON.stringify([...game.e.deck].sort())===JSON.stringify([...save.deck].sort())'))});
console.log(groups+' groupes RC6 réussis');
