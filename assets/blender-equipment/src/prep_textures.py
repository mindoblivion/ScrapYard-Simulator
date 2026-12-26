"""Derive mobile 512px PBR sets from CC0 Poly Haven 1K sources.
Paint variants: desaturated rusty_painted_metal luminance x paint colour,
with original rust patches composited back where saturation is high.
MR pack: G=roughness (source), B=metalness constant, R=255 (AO unused)."""
from PIL import Image, ImageEnhance, ImageFilter
import os
ROOT=os.path.expanduser("~/workspace/scrapyard-hardening-2026-12-26/laneD")
SRC=f"{ROOT}/textures"; OUT=f"{ROOT}/textures/mobile512"; os.makedirs(OUT,exist_ok=True)
S=512
def load(p): return Image.open(p).convert("RGB").resize((S,S),Image.LANCZOS)
def save(im,p,q=84): im.save(p,quality=q,optimize=True)
def mr(src,metal):
    r=Image.open(f"{SRC}/{src}/rough.jpg").convert("L").resize((S,S),Image.LANCZOS)
    return Image.merge("RGB",(Image.new("L",(S,S),255),r,Image.new("L",(S,S),metal)))
def emit(name,diff,src,metal):
    d=f"{OUT}/{name}"; os.makedirs(d,exist_ok=True)
    save(diff,f"{d}/diffuse.jpg"); save(load(f"{SRC}/{src}/nor_gl.jpg").resize((256,256),Image.LANCZOS),f"{d}/normal.jpg",88)
    save(mr(src,metal).resize((256,256),Image.LANCZOS),f"{d}/metalrough.jpg",88)
# straight sets
emit("rust",load(f"{SRC}/rusty_metal_02/diffuse.jpg"),"rusty_metal_02",140)
emit("diamond",load(f"{SRC}/metal_plate/diffuse.jpg"),"metal_plate",200)
emit("concrete",load(f"{SRC}/concrete_floor_worn_001/diffuse.jpg"),"concrete_floor_worn_001",0)
emit("rubber",load(f"{SRC}/rubber_tiles/diffuse.jpg"),"rubber_tiles",0)
emit("corrugated",load(f"{SRC}/corrugated_iron_02/diffuse.jpg"),"corrugated_iron_02",160)
# tinted paint from rusty_painted_metal
orig=load(f"{SRC}/rusty_painted_metal/diffuse.jpg")
gray=orig.convert("L").filter(ImageFilter.GaussianBlur(4.0))
# rust mask: red channel strongly above blue
r,g,b=orig.split()
import PIL.ImageChops as C
mask=C.subtract(r,b).point(lambda v: max(0,min(255,(v-28)*4)))
paints={"paint_yellow":(0.98,0.70,0.07),"paint_orange":(0.95,0.40,0.05),
"paint_blue":(0.07,0.29,0.74),"paint_grey":(0.52,0.58,0.64),
"paint_green":(0.09,0.44,0.24),"paint_white":(0.87,0.89,0.90),
"paint_red":(0.70,0.09,0.06)}
for name,(cr,cg,cb) in paints.items():
    # paint colour modulated by source luminance (0.62..1.12), streaks softened
    tinted=Image.merge("RGB",tuple(gray.point(lambda v,c=c: max(0,min(255,int(255*c*(0.76+0.34*v/255))))) for c in (cr,cg,cb)))
    rusty=Image.blend(tinted,orig,0.38)
    out=Image.composite(rusty,tinted,mask)
    emit(name,out,"rusty_painted_metal",90)
for root,_,fs in os.walk(OUT):
    for f in sorted(fs): print(os.path.relpath(os.path.join(root,f),OUT),os.path.getsize(os.path.join(root,f)))
