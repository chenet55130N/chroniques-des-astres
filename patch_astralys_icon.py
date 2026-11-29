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
    make(f"astralys-icon-v1-{size}.png",size)
make("astralys-icon-v1-maskable.png",512,True)
manifest=root/"manifest.webmanifest"
data=json.loads(manifest.read_text())
data["icons"]=[
    {"src":f"astralys-icon-v1-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":"any"} for n in (192,512)
]+[{"src":"astralys-icon-v1-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
p=root/"index.html";s=p.read_text()
head,sep,body=s.partition("</head>")
assert sep
def remove_icon(m):
    tag=m.group()
    rel=re.search(r"""\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""",tag,re.I)
    values=next((x for x in rel.groups() if x is not None),"").lower().split() if rel else []
    return "" if "icon" in values or any(x.startswith("apple-touch-icon") or x=="mask-icon" for x in values) else tag
head=re.sub(r"<link\b[^>]*>",remove_icon,head,flags=re.I)
head+='\n<link rel="icon" type="image/png" sizes="32x32" href="astralys-icon-v1-32.png">\n<link rel="apple-touch-icon" sizes="180x180" href="astralys-icon-v1-180.png">\n'
p.write_text(head+sep+body)
sw=root/"sw.js";s=sw.read_text()
assert "v11-rc10" in s and "v11-rc10-icon1" not in s
sw.write_text(s.replace("v11-rc10","v11-rc10-icon1"))
print("Astralys : icones officielles v1, manifeste et cache mis a jour.")
