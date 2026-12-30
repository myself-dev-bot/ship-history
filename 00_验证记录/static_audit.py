
# -*- coding: utf-8 -*-
import json, re, csv
from pathlib import Path
from html.parser import HTMLParser
from PIL import Image

BASE=Path("/app/working/workspaces/default/舰船发展史/网站")
issues=[]
class P(HTMLParser):
    def __init__(self):
        super().__init__(); self.title=""; self.in_title=False; self.meta={}; self.h1=0; self.ids=[]; self.imgs=[]; self.links=[]; self.text=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.in_title=True
        if tag=="meta" and a.get("name"): self.meta[a["name"]]=a.get("content","")
        if tag=="h1": self.h1+=1
        if "id" in a: self.ids.append(a["id"])
        if tag=="img": self.imgs.append(a)
        if tag=="a" and "href" in a: self.links.append(a["href"])
    def handle_endtag(self,tag):
        if tag=="title": self.in_title=False
    def handle_data(self,d):
        if self.in_title: self.title+=d
        if d.strip(): self.text.append(d.strip())

pages=sorted(BASE.rglob("*.html"))
for p in pages:
    rel=str(p.relative_to(BASE))
    html=p.read_text(errors="ignore")
    par=P(); par.feed(html)
    if not par.title.strip(): issues.append((rel,"no title"))
    if not par.meta.get("description"): issues.append((rel,"no meta description"))
    if par.h1!=1: issues.append((rel,f"h1={par.h1}"))
    dup=[x for x in set(par.ids) if par.ids.count(x)>1]
    if dup: issues.append((rel,"duplicate ids: "+",".join(dup[:5])))
    for im in par.imgs:
        if not im.get("alt"): issues.append((rel,"img no alt: "+im.get("src","")))
    textlen=len(" ".join(par.text))
    if textlen<200: issues.append((rel,f"text too short: {textlen}"))
    # internal links
    for u in par.links:
        if u.startswith(("http://","https://","#","mailto:","javascript:")): continue
        target=(p.parent/u.split("#")[0]).resolve()
        if not target.exists(): issues.append((rel,"broken link: "+u))

# type page structure
for d in sorted((BASE/"types").iterdir()):
    if not d.is_dir(): continue
    idx=d/"index.html"; gal=d/"gallery.html"
    if not idx.exists() or not gal.exists(): issues.append((d.name,"missing index/gallery")); continue
    h=idx.read_text()
    if h.count("<h2>")<4: issues.append((d.name,f"h2 count {h.count('<h2>')}"))
    if "class-table" not in h: issues.append((d.name,"no class table"))
    if h.count("<tr>")<4: issues.append((d.name,f"class rows {h.count('<tr>')}"))
    if "pros-cons" not in h: issues.append((d.name,"no pros/cons"))
    if "gallery.html" not in h: issues.append((d.name,"no gallery link"))
    if "来源与口径" not in h: issues.append((d.name,"no sources"))

# navy structure
for d in sorted((BASE/"navies").iterdir()):
    if not d.is_dir(): continue
    idx=d/"index.html"
    if not idx.exists(): issues.append((d.name,"missing navy index")); continue
    h=idx.read_text()
    tc=h.count('class="t"')
    if tc<6: issues.append((d.name,f"timeline {tc}"))
    if "重点舰种" not in h: issues.append((d.name,"no key types"))
    if "代表舰名" not in h: issues.append((d.name,"no signature"))

# data
ships=json.loads((BASE/"assets/data/ships.json").read_text())
if len(ships)!=65: issues.append(("ships.json",f"count {len(ships)}"))
ids=[s["id"] for s in ships]
if len(ids)!=len(set(ids)): issues.append(("ships.json","duplicate ids"))
req=["id","name","en","country","type","type_slug","year","disp","length","beam","speed","arm","vls","crew","note","confidence","url"]
for s in ships:
    for k in req:
        if k not in s: issues.append(("ships.json",f"{s.get('id')} missing {k}"))
    if not (BASE/s["url"]).exists(): issues.append(("ships.json",f"{s['id']} bad url {s['url']}"))
with (BASE/"assets/data/ships.csv").open(encoding="utf-8-sig") as f:
    rows=list(csv.reader(f))
if len(rows)-1!=len(ships): issues.append(("ships.csv",f"rows {len(rows)-1} vs {len(ships)}"))

# image dimensions
for p in sorted((BASE/"assets/images").rglob("*.jpg")):
    try:
        im=Image.open(p); w,h=im.size
        if w<600 or h<300: issues.append((str(p.relative_to(BASE)),f"small {w}x{h}"))
    except Exception as e: issues.append((str(p.relative_to(BASE)),"unreadable"))

print("pages",len(pages),"issues",len(issues))
for x in issues[:120]: print(x)
