from pathlib import Path
import re,sys,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
assert 'rc12preview_astralys_alpha5_v1' in s and 'RC12.3 · TEST' in s
def replace(a,b):
    global s
    assert s.count(a)==1, 'Fusion UI anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
replace('''<button class="primary" onclick="confirmInvocation91()">Valider ${forced?'la fusion':'l’invocation'}</button></div>''',
'''${forced?'<div class="fusion-actions123"><button type="button" class="fusion-cancel123" onclick="closeModal()">Annuler la fusion</button><button type="button" class="primary" onclick="confirmInvocation91()">Valider la fusion</button></div>':'<button class="primary" onclick="confirmInvocation91()">Valider l’invocation</button>'}</div>''')
replace('''${options}<button onclick="closeModal()">Annuler</button>`);if(c.type==='monster')refreshInvocation91();''',
'''${options}${c.type==='monster'&&fused8(calc)?'':'<button onclick="closeModal()">Annuler</button>'}`);if(c.type==='monster')refreshInvocation91();''')
css='''<style id="rc123-fusion-actions">
.modal .inv91 .fusion-actions123{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%;margin-top:5px}
.modal .inv91 .fusion-actions123 button{width:100%;min-width:0;min-height:48px;box-sizing:border-box;padding:10px 5px;line-height:1.2;white-space:normal;overflow-wrap:normal;font-size:clamp(12px,3.8vw,16px);margin:0}
.modal .inv91 .fusion-actions123 .fusion-cancel123{background:linear-gradient(145deg,#41272d,#231c28);border-color:#a66a69;color:#f5c2be}
.modal .inv91 .fusion-actions123 .primary{color:#211709}
</style>'''
replace('</head>',css+'</head>')
replace('RC12.3 · TEST','RC12.3 · TEST R2')
s=s.replace('V11.0 RC12.3 TEST','V11.0 RC12.3 TEST R2')
assert w.count('v11-rc12-rules-preview-4')==1
w=w.replace('v11-rc12-rules-preview-4','v11-rc12-rules-preview-5')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    a=s.index('function invocationHTML91(');b=s.index('function refreshInvocation91(',a)
    t=d/'fusion.cjs';t.write_text("""const assert=require('node:assert/strict');let invocation91;const astralMemoHTML=()=>'';\n"""+s[a:b]+"""
const c={stars:[0,1]};
let h=invocationHTML91(c,'mon',0,true);
assert.equal((h.match(/Annuler la fusion/g)||[]).length,1);
assert.equal((h.match(/Valider la fusion/g)||[]).length,1);
assert.ok(h.indexOf('Annuler la fusion')<h.indexOf('Valider la fusion'));
assert.ok(h.includes('fusion-actions123'));assert.ok(h.includes('onclick="closeModal()"'));assert.ok(h.includes('onclick="confirmInvocation91()"'));
assert.equal(invocation91.hidden,false);
h=invocationHTML91(c,'mon',0,false);
assert.ok(h.includes('Valider l’invocation'));assert.ok(!h.includes('fusion-actions123'));assert.equal(invocation91.hidden,true);
console.log('Fusion dialog: left cancel, right confirm; original handlers and direct placement preserved.');
""");subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print('RC12.3 TEST R2: two separate horizontal fusion actions.')
