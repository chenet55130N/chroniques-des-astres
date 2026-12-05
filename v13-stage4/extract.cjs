/* V13 phase 1: extract only unique top-level classic function declarations.
 * AST boundaries prevent cutting through strings, templates or nested functions.
 * No function body is rewritten. No balancing, no new rules.
 */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const crypto=require("node:crypto"),acorn=require("acorn");
const dir=process.argv[2],corePath=path.join(dir,"core.js");
const source=fs.readFileSync(corePath,"utf8");
const ast=acorn.parse(source,{ecmaVersion:"latest",sourceType:"script"});
const groups={
 "combat-rules.js":["battleCore","canAttack92","directReady92","canFight"],
 "pack-economy.js":["pack124FusionOutputs","pack124Pools","pack124Ready","pack124Pick","pack124Draw","pack124Random","pack124Transaction"],
 "quest-rewards.js":["availableQuestRewards125","questRewardButton125","claimAll125"],
 "cinema-render.js":["choc125Body","choc125Preview"]
};
const digest=s=>crypto.createHash("sha256").update(s).digest("hex");
const selected=[],report={};
for(const [file,names] of Object.entries(groups)){
 const nodes=names.map(name=>{
  const found=ast.body.filter(n=>n.type==="FunctionDeclaration"&&n.id?.name===name);
  assert.equal(found.length,1,"Expected unique top-level declaration: "+name);
  return found[0];
 });
 const lines=nodes.map(n=>source.slice(n.start,n.end));
 const content=lines.join("\n\n")+"\n";
 fs.writeFileSync(path.join(dir,file),content);
 const parsed=acorn.parse(content,{ecmaVersion:"latest",sourceType:"script"});
 assert.deepEqual(parsed.body.map(n=>n.id.name),names);
 report[file]=names.map((name,i)=>({name,sha256:digest(lines[i]),bytes:Buffer.byteLength(lines[i])}));
 selected.push(...nodes);
}
let remainder=source;
for(const n of selected.sort((a,b)=>b.start-a.start)){
 remainder=remainder.slice(0,n.start)+"\n"+remainder.slice(n.end);
}
const newAst=acorn.parse(remainder,{ecmaVersion:"latest",sourceType:"script"});
assert.equal(newAst.body.length,ast.body.length-selected.length);
fs.writeFileSync(corePath,remainder);
fs.writeFileSync(path.join(dir,"extraction-report.json"),JSON.stringify(report,null,2)+"\n");
console.log("PASS AST extraction: "+selected.length+" declarations preserved byte for byte.");
