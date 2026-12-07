const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const root=path.resolve("v13-source/game"),out=process.argv[2];fs.mkdirSync(path.dirname(out),{recursive:true});
const mime={".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".gif":"image/gif",".woff":"font/woff",".woff2":"font/woff2"};
function embed(raw){if(!raw||raw.startsWith("data:")||raw.startsWith("#"))return raw;const u=new URL(raw,"http://127.0.0.1:8765/");if(u.hostname!=="127.0.0.1")return "";const p=path.resolve(root,"."+decodeURIComponent(u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return "";return "data:"+(mime[path.extname(p).toLowerCase()]||"application/octet-stream")+";base64,"+fs.readFileSync(p).toString("base64");}
(async()=>{
const browser=await chromium.launch({headless:true});
try{
const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:"block"});await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof premiumCinema15==="function");
const payload=await p.evaluate(()=>{
closeModal();save=fresh();sync11();save.sound=false;fxSpeed=0;begin11(A11.duels[0],starter(),starter(),true);
const mons=C11.cards.filter(c=>c.type==="monster"),gear=C11.cards.filter(c=>c.effect==="equip");let pair,fail;
for(const a of mons){for(const b of mons){const r=fusePair(a.id,b.id);if(!fail&&r.kind==="fail")fail={a:a.id,b:b.id,out:b.id,kind:"fail"};if(!pair&&r.kind==="fusion"&&cards[r.id].type==="monster"){const yes=gear.find(e=>e.f.includes(cards[r.id].f)),no=gear.find(e=>!e.f.includes(cards[r.id].f));if(yes&&no)pair={a:a.id,b:b.id,out:r.id,yes:yes.id,no:no.id,kind:"fusion"};}if(pair&&fail)break;}if(pair&&fail)break;}
if(!pair||!fail)throw Error("No suitable pair");
const scene=(label,desc,e)=>{const v=premiumCinema15(e);if(!v)throw Error(e.kind);return {label,desc,kind:e.kind,cl:e.kind+(e.kind==="fusion"?" "+e.steps[0].kind:"")+" premium15",...v}};
const summon=scene("Invocation normale","Apparition de la créature dans le sanctuaire.",{kind:"summon",id:pair.out,mode:"atk",side:"p"});
const hidden=scene("Pose face cachée","Le visuel et le nom restent secrets.",{kind:"hidden",id:null,mode:"def",side:"p"});
const fusion=scene("Fusion réussie","Les cartes convergent puis révèlent le nouveau monstre.",{kind:"fusion",steps:[pair],number:1,total:1,side:"p"});
const failed=scene("Fusion incompatible","La carte rejetée est aspirée au cimetière.",{kind:"fusion",steps:[fail],number:1,total:1,side:"p"});
const gearOK=scene("Équipement compatible","L'équipement renforce la créature.",{kind:"equip15",id:pair.yes,target:pair.out,atk:cards[pair.yes].a||0,def:cards[pair.yes].d||0,side:"p"});
const gearNO=scene("Équipement incompatible","La carte rejoint le vortex funéraire.",{kind:"grave15",ids:[pair.no],reason:"equipment",side:"p"});
const ritual=scene("Sacrifice astral","Les offrandes libèrent l'énergie du rituel.",{kind:"ritual",ids:[pair.a,pair.b],recovered:pair.out,icon:"✦",result:"Carte récupérée : "+cards[pair.out].name,side:"p"});
const spell=scene("Sort activé","Manifestation d'un pacte astral.",{kind:"magic",id:"K06",side:"p"});
const effect=scene("Effet actif","Présentation du bonus avant le choc.",{kind:"effectsB2",id:pair.out,result:"Bonus et effets avant le choc",side:"p"});
const guard=scene("Invocation en défense","Invocation en posture défensive.",{kind:"summon",id:pair.out,mode:"def",side:"p"});
const battle={kind:"battle",side:"p",a:pair.out,b:pair.b,ap:cards[pair.out].atk,dp:cards[pair.b].atk,stance:"ATK",target:cards[pair.b].name,result:"Choc des créatures"};
const clash={label:"Choc astral",desc:"Animation de combat distincte de l'invocation.",kind:"battle",cl:"battle choc125",title:"CHOC ASTRAL",sub:battle.result,body:choc125Body(battle),dur:2300};
const scenes=[summon,fusion,failed,gearOK,gearNO,ritual,spell,effect,hidden,guard,clash];
return {scenes,css:[...document.querySelectorAll("style")].map(s=>s.textContent).join("\n")};
});
let css=payload.css.replace(/url\((["']?)([^"')]+)\1\)/g,(m,q,u)=>{if(u.startsWith("data:")||u.startsWith("#"))return m;if(/sanctuaire|68f2faa3a13306b79aa3ca72|back|card/i.test(u)){const x=embed(u);return x?'url("'+x+'")':"none";}return "none";});
for(const s of payload.scenes)s.body=s.body.replace(/\bsrc="([^"]+)"/g,(m,u)=>{const x=embed(u);if(!x)throw Error("Missing art "+u);return 'src="'+x+'"';});
const data=JSON.stringify(payload.scenes).replace(/</g,"\\u003c");
const custom=fs.readFileSync("v15-showcase/ui.html","utf8");
const html=custom.replace("/*__GAME_CSS__*/",()=>css).replace("/*__SCENES__*/",()=>data);
fs.writeFileSync(out,html);
const t=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});const errors=[];t.on("pageerror",e=>errors.push(String(e)));await t.goto("file://"+path.resolve(out));await t.waitForFunction(()=>document.querySelectorAll("#gallery button").length===11);
for(let i=0;i<11;i++){await t.locator("#gallery button").nth(i).click();await t.waitForSelector("#theatre .cine-screen");await t.evaluate(()=>{window.demoPause();window.demoSeek(.75)});assert.equal(await t.locator("#theatre .cine-screen").count(),1);assert.ok(await t.evaluate(()=>[...document.querySelectorAll("#theatre img")].every(i=>i.complete&&i.naturalWidth>0)));await t.locator("#home").click();}
assert.deepEqual(errors,[]);console.log("PASS standalone offline showcase: 11 scenes, embedded card artwork, mobile playback and no page errors.",fs.statSync(out).size);
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});