from pathlib import Path
import hashlib, json, re, subprocess, sys
root=Path(sys.argv[1])
source=Path(__file__).with_name("astralys-icon-v1.webp")
assert hashlib.sha256(source.read_bytes()).hexdigest()=="016ff68a4983b9ba4353ba32c3b5f7f7bff007aa2661e27523c1c073dfdc4a2d"
assert root.name=="astralys-beta" and (root/"manifest.webmanifest").is_file()
def make(name, size, mask=False):
    target=root/name
    args=["convert",str(source),"-filter","Lanczos","-resize",f"{int(size*.68) if mask else size}x{int(size*.68) if mask else size}!"]
    if mask:
        args+=["-background","#100b29","-gravity","center","-extent",f"{size}x{size}"]
    subprocess.run(args+["-strip","PNG24:"+str(target)],check=True)
    assert subprocess.check_output(["identify","-format","%wx%h",str(target)],text=True)==f"{size}x{size}"
for size in (32,180,192,512):
    make(f"astralys-icon-v2-{size}.png",size)
make("astralys-icon-v2-maskable.png",512,True)
manifest=root/"manifest.webmanifest"
data=json.loads(manifest.read_text())
# Keep id, scope and start_url unchanged to preserve installed-app identity.
data["name"]="Astralys : La Couronne brisée"
data["short_name"]="Astralys"
data["icons"]=[
    {"src":f"astralys-icon-v2-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":"any"} for n in (192,512)
]+[{"src":"astralys-icon-v2-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]
manifest_text=json.dumps(data,ensure_ascii=False,indent=2)+"\n"
manifest.write_text(manifest_text)
manifest_name="manifest-astralys-icon2.webmanifest"
(root/manifest_name).write_text(manifest_text)
for entry in data["icons"]:
    assert (root/entry["src"]).is_file()
p=root/"index.html";s=p.read_text()
head,sep,body=s.partition("</head>")
assert sep
def remove_icon(m):
    tag=m.group()
    rel=re.search(r"""\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""",tag,re.I)
    values=next((x for x in rel.groups() if x is not None),"").lower().split() if rel else []
    return "" if "manifest" in values or "icon" in values or any(x.startswith("apple-touch-icon") or x=="mask-icon" for x in values) else tag
head=re.sub(r"<link\b[^>]*>",remove_icon,head,flags=re.I)
head+='\n<link rel="manifest" href="manifest-astralys-icon2.webmanifest">\n<link rel="icon" type="image/png" sizes="32x32" href="astralys-icon-v2-32.png">\n<link rel="apple-touch-icon" sizes="180x180" href="astralys-icon-v2-180.png">\n'
p.write_text(head+sep+body)
sw=root/"sw.js";s=sw.read_text()
assert "v11-rc10" in s and "v11-rc10-icon1" not in s
s=s.replace("v11-rc10","v11-rc10-icon2")
# Add the versioned manifest and icons to the existing precache list if present.
extra=[manifest_name]+[f"astralys-icon-v2-{n}.png" for n in (32,180,192,512)]+["astralys-icon-v2-maskable.png"]
pattern=r"""(?P<q>['"])(?P<path>(?:\./)?manifest\.webmanifest)(?P=q)(?=\s*[,\]])"""
def add_precache(m):
    q=m.group("q"); prefix="./" if m.group("path").startswith("./") else ""
    return m.group(0)+", "+", ".join(q+prefix+x+q for x in extra)
s=re.sub(pattern,add_precache,s,count=1)
sw.write_text(s)
assert (root/manifest_name).read_text()==manifest.read_text()
assert p.read_text().count('href="'+manifest_name+'"')==1
print("Astralys : icones officielles v2, manifeste versionne et cache mis a jour.")
