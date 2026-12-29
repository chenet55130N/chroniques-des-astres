/* V13.2: isolated economy transactions using actual game functions. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output]=process.argv.slice(2);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=modules.slice(0,modules.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const test=String.raw`return Object.values(cards).map(c=>({id:c.id,name:c.name,type:c.type,src:art(c)}));`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("Cards: "+report.length);
