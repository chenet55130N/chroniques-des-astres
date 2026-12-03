from pathlib import Path
import re,sys,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
label='RC12.3 · OFFICIELLE' if official else 'RC12.3 · TEST R2'
new_label='RC12.3 · OFFICIELLE R2' if official else 'RC12.3 · TEST R3'
cache='v11-rc12-rules-official-5' if official else 'v11-rc12-rules-preview-5'
assert label in s and cache in w
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
def replace(a,b):
    global s
    assert s.count(a)==1,'Invocation anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
replace("${forced?'<div class=\"fusion-actions123\"><button type=\"button\" class=\"fusion-cancel123\" onclick=\"closeModal()\">Annuler la fusion</button><button type=\"button\" class=\"primary\" onclick=\"confirmInvocation91()\">Valider la fusion</button></div>':'<button class=\"primary\" onclick=\"confirmInvocation91()\">Valider l’invocation</button>'}</div>","<div class=\"fusion-actions123\"><button type=\"button\" class=\"fusion-cancel123\" onclick=\"closeModal()\">${forced?'Annuler la fusion':'Annuler'}</button><button type=\"button\" class=\"primary\" onclick=\"confirmInvocation91()\">Valider ${forced?'la fusion':'l’invocation'}</button></div></div>")
replace("${options}${c.type==='monster'&&fused8(calc)?'':'<button onclick=\"closeModal()\">Annuler</button>'}`);if(c.type==='monster')refreshInvocation91();","${options}${c.type==='monster'?'':'<button onclick=\"closeModal()\">Annuler</button>'}`);if(c.type==='monster')refreshInvocation91();")

replace(label,new_label)
w=w.replace(cache,cache[:-1]+'6')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    a=s.index('function invocationHTML91(');b=s.index('function refreshInvocation91(',a)
    t=d/'invocation.cjs'
    t.write_text("""const assert=require('node:assert/strict');let invocation91;const astralMemoHTML=()=>'';\n"""+s[a:b]+"""
for(const forced of [false,true]){
 const h=invocationHTML91({stars:[0,1]},'mon',0,forced);
 const cancel=forced?'Annuler la fusion':'Annuler';
 const confirm=forced?'Valider la fusion':'Valider l’invocation';
 assert.equal((h.match(/fusion-actions123/g)||[]).length,1);
 assert.equal((h.match(/onclick="closeModal\\(\\)"/g)||[]).length,1);
 assert.equal((h.match(/onclick="confirmInvocation91\\(\\)"/g)||[]).length,1);
 assert.ok(h.indexOf(cancel)<h.indexOf(confirm));
 assert.equal(invocation91.hidden,!forced);
}
console.log('Both monster invocation paths: horizontal cancel/confirm, unchanged visibility and actions.');
""")
    subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': invocation and fusion controls aligned; save namespaces unchanged.')
