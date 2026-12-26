"""ScrapYard Lane D — original ultra-detailed equipment, procedural Blender.
Front = +Y in Blender (= -Z in exported glTF, matching existing forklift).
Origin: ground centre. Units: metres. Materials: CC0 Poly Haven PBR (see ledger).
Join strategy: one mesh per (subassembly group x material) -> named moving
parts (boom, magnet, ram, platen, carriage...) survive for later animation,
draw calls stay ~10-18/model."""
import bpy, math, os, random, sys
from mathutils import Vector, Euler
ROOT=os.path.expanduser("~/workspace/scrapyard-hardening-2026-12-26/laneD")
TEX=f"{ROOT}/textures/mobile512"
random.seed(42)
TIER=2; PAINT="paint_yellow"; MATS={}; PARTS=[]

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear(); PARTS.clear()
    bpy.context.scene.unit_settings.system='METRIC'

def tex_mat(name):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes["Principled BSDF"]
    def img(path,srgb=True):
        n=nt.nodes.new("ShaderNodeTexImage"); n.image=bpy.data.images.load(path)
        if not srgb: n.image.colorspace_settings.name='Non-Color'
        n.extension='REPEAT'; return n
    d=img(f"{TEX}/{name}/diffuse.jpg"); nt.links.new(d.outputs["Color"],bsdf.inputs["Base Color"])
    nm=img(f"{TEX}/{name}/normal.jpg",False)
    nmap=nt.nodes.new("ShaderNodeNormalMap"); nmap.inputs["Strength"].default_value=0.16 if name.startswith("paint_") else 0.45
    nt.links.new(nm.outputs["Color"],nmap.inputs["Color"]); nt.links.new(nmap.outputs["Normal"],bsdf.inputs["Normal"])
    mr=img(f"{TEX}/{name}/metalrough.jpg",False)
    sep=nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(mr.outputs["Color"],sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"],bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"],bsdf.inputs["Metallic"])
    MATS[name]=m; return m

def solid(name,color,metal=0.0,rough=0.5,alpha=1.0,emit=None,emit_s=0.0):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*color,1)
    b.inputs["Metallic"].default_value=metal; b.inputs["Roughness"].default_value=rough
    b.inputs["Alpha"].default_value=alpha
    if alpha<1:
        try: m.surface_render_method='BLENDED'
        except Exception: pass
    if emit:
        b.inputs["Emission Color"].default_value=(*emit,1); b.inputs["Emission Strength"].default_value=emit_s
    MATS[name]=m; return m

def M(name):
    if name=="PAINT": name=PAINT
    if os.path.isdir(f"{TEX}/{name}"): return tex_mat(name)
    return {
      "steel": lambda: solid("steel",(0.42,0.45,0.48),0.9,0.38),
      "darksteel": lambda: solid("darksteel",(0.16,0.17,0.19),0.85,0.45),
      "chrome": lambda: solid("chrome",(0.85,0.88,0.92),1.0,0.12),
      "black": lambda: solid("black",(0.03,0.03,0.035),0.2,0.8),
      "glass": lambda: solid("glass",(0.10,0.22,0.30),0.1,0.08,alpha=0.42),
      "copper": lambda: solid("copper",(0.72,0.33,0.14),1.0,0.30),
      "brass": lambda: solid("brass",(0.65,0.48,0.20),1.0,0.35),
      "white": lambda: solid("white",(0.9,0.9,0.88),0.0,0.5),
      "red": lambda: solid("red",(0.65,0.05,0.04),0.3,0.45),
      "amber": lambda: solid("amber",(0.9,0.45,0.05),0.0,0.3,emit=(1.0,0.45,0.05),emit_s=2.2),
      "lamp": lambda: solid("lamp",(1,0.95,0.8),0.0,0.3,emit=(1,0.92,0.7),emit_s=3.0),
      "molten": lambda: solid("molten",(0.85,0.22,0.01),0.0,0.4,emit=(1,0.26,0.01),emit_s=9.0),
      "led": lambda: solid("led",(0.05,0.9,0.25),0.0,0.4,emit=(0.05,1,0.3),emit_s=3.5),
      "screen": lambda: solid("screen",(0.02,0.05,0.08),0.4,0.15,emit=(0.05,0.25,0.35),emit_s=0.8),
      "seat": lambda: solid("seat",(0.05,0.05,0.07),0.0,0.9),
      "hazard_y": lambda: solid("hazard_y",(0.95,0.72,0.05),0.2,0.55),
    }[name]()

def reg(o,group,mat,uv="cube"):
    o.name=f"{group}__{len(PARTS)}"
    o.data.materials.append(M(mat)); o["group"]=group; o["mat"]=mat; o["uv"]=uv
    PARTS.append(o); return o

def box(group,loc,dims,mat="PAINT",rot=(0,0,0),bevel=0.018):
    bpy.ops.mesh.primitive_cube_add(location=loc,rotation=rot)
    o=bpy.context.object; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel>0 and min(dims)>0.055:
        mod=o.modifiers.new("bev","BEVEL"); mod.width=min(bevel,min(dims)*0.22); mod.segments=1
        mod.limit_method='ANGLE'
    return reg(o,group,mat)

def cyl(group,loc,r,depth,mat="steel",rot=(0,0,0),verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object
    for p in o.data.polygons: p.use_smooth=True
    return reg(o,group,mat,uv="prim")

def cone(group,loc,r1,r2,depth,mat="PAINT",rot=(0,0,0),verts=28):
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object
    for p in o.data.polygons: p.use_smooth=True
    return reg(o,group,mat,uv="prim")

def torus(group,loc,major,minor,mat="steel",rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,
        major_segments=20,minor_segments=6,location=loc,rotation=rot)
    o=bpy.context.object
    for p in o.data.polygons: p.use_smooth=True
    return reg(o,group,mat,uv="prim")

def ball(group,loc,scale,mat="rust"):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=loc,
        rotation=(random.uniform(0,3),random.uniform(0,3),random.uniform(0,3)))
    o=bpy.context.object; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for p in o.data.polygons: p.use_smooth=False
    return reg(o,group,mat,uv="prim")

def beam(group,p1,p2,w,h,mat="PAINT"):
    """Box beam between two points (length along local Y)."""
    p1,p2=Vector(p1),Vector(p2); d=p2-p1; L=d.length
    bpy.ops.mesh.primitive_cube_add(location=(p1+p2)/2)
    o=bpy.context.object; o.dimensions=(w,L,h)
    o.rotation_mode='QUATERNION'
    o.rotation_quaternion=Vector((0,1,0)).rotation_difference(d.normalized())
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new("bev","BEVEL"); mod.width=min(0.018,w*0.2,h*0.2); mod.segments=1; mod.limit_method='ANGLE'
    return reg(o,group,mat)

def rod(group,p1,p2,r,mat="steel",verts=18):
    p1,p2=Vector(p1),Vector(p2); d=p2-p1
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d.length,location=(p1+p2)/2)
    o=bpy.context.object; o.rotation_mode='QUATERNION'
    o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    for p in o.data.polygons: p.use_smooth=True
    return reg(o,group,mat,uv="prim")

def hydraulic(group,p1,p2,r=0.09,mat="PAINT"):
    p1,p2=Vector(p1),Vector(p2); mid=p1+(p2-p1)*0.55
    rod(group,p1,mid,r,mat,24)                       # barrel
    rod(group,mid,p2,r*0.55,"chrome",20)             # polished rod
    rod(group,p1-(p2-p1).normalized()*0.05,p1+(p2-p1).normalized()*0.08,r*1.18,"darksteel",24)
    ball(group,tuple(p1),(r*1.15,)*3,"darksteel"); ball(group,tuple(p2),(r*0.95,)*3,"darksteel")

def hose(group,points,r=0.028,mat="black"):
    cu=bpy.data.curves.new("hose","CURVE"); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=2
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(points)-1)
    for bp,p in zip(sp.bezier_points,points):
        bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'
    o=bpy.data.objects.new("hose",cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o=bpy.context.object; o.select_set(False)
    for p in o.data.polygons: p.use_smooth=True
    return reg(o,group,mat,uv="prim")

def wedge(group,loc,dims,mat="PAINT",rot=(0,0,0)):
    """Triangular prism: full height at -Y, sloping to 0 at +Y."""
    x,y,z=[d/2 for d in dims]
    verts=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z)]
    faces=[(0,1,2,3),(0,4,5,1),(4,3,2,5),(0,3,4),(1,5,2)]
    me=bpy.data.meshes.new("wedge"); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new("wedge",me); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=rot
    return reg(o,group,mat)

def bolts(group,center,radius,n,axis='z',r=0.028,mat="darksteel",plane_offset=0.0):
    for i in range(n):
        a=2*math.pi*i/n; c,s=math.cos(a)*radius,math.sin(a)*radius
        if axis=='z': loc=(center[0]+c,center[1]+s,center[2]); rot=(0,0,0)
        elif axis=='x': loc=(center[0],center[1]+c,center[2]+s); rot=(0,math.pi/2,0)
        else: loc=(center[0]+c,center[1],center[2]+s); rot=(math.pi/2,0,0)
        cyl(group,loc,r,0.05,mat,rot,verts=6)

def hazard(group,loc,length,axis='x',h=0.14):
    n=max(3,int(length/0.22)); step=length/n
    for i in range(n):
        off=-length/2+step*(i+0.5)
        p=list(loc); p[0 if axis=='x' else 1]+=off
        dims=(step*0.98,0.03,h) if axis=='x' else (0.03,step*0.98,h)
        box(group,tuple(p),dims,"hazard_y" if i%2==0 else "black",bevel=0.004)

def railing(group,p1,p2,h=0.95,mat="hazard_y"):
    p1,p2=Vector(p1),Vector(p2); L=(p2-p1).length; n=max(2,int(L/1.1)+1)
    for i in range(n):
        p=p1+(p2-p1)*(i/(n-1)); rod(group,tuple(p),tuple(p+Vector((0,0,h))),0.025,mat,10)
    rod(group,tuple(p1+Vector((0,0,h))),tuple(p2+Vector((0,0,h))),0.028,mat,10)
    rod(group,tuple(p1+Vector((0,0,h*0.55))),tuple(p2+Vector((0,0,h*0.55))),0.02,mat,10)

def ladder(group,loc,h,mat="darksteel",rot_z=0.0):
    dx,dy=math.cos(rot_z)*0.22,math.sin(rot_z)*0.22
    for s in (-1,1):
        rod(group,(loc[0]+dx*s,loc[1]+dy*s,0),(loc[0]+dx*s,loc[1]+dy*s,h),0.025,mat,10)
    z=0.28
    while z<h:
        rod(group,(loc[0]-dx,loc[1]-dy,z),(loc[0]+dx,loc[1]+dy,z),0.018,mat,8); z+=0.3

def grille(group,loc,w,h,axis='y',mat="darksteel"):
    n=max(4,int(h/0.09))
    for i in range(n):
        z=loc[2]-h/2+h*(i+0.5)/n
        dims=(w,0.025,0.035) if axis=='y' else (0.025,w,0.035)
        box(group,(loc[0],loc[1],z),dims,mat,bevel=0.003)

def beacon(group,loc):
    if TIER<2: return
    cyl(group,(loc[0],loc[1],loc[2]),0.055,0.05,"black",verts=16)
    cyl(group,(loc[0],loc[1],loc[2]+0.075),0.045,0.11,"amber",verts=16)

def gauge(group,loc,r=0.09,rot=(math.pi/2,0,0)):
    cyl(group,loc,r,0.045,"darksteel",rot,verts=24)
    f=Vector(loc)+Vector((0,0.026,0)) if rot==(math.pi/2,0,0) else Vector(loc)
    cyl(group,tuple(f),r*0.82,0.012,"white",rot,verts=24)
    box(group,(f[0]+r*0.25,f[1]+0.012,f[2]+r*0.25),(r*0.9,0.008,0.014),"red",rot=(0,0,0.7),bevel=0.002)

def control_pedestal(group,loc,rot_z=0.0):
    box(group,(loc[0],loc[1],0.55),(0.42,0.32,1.1),"paint_grey",rot=(0,0,rot_z))
    box(group,(loc[0],loc[1],1.16),(0.46,0.38,0.1),"darksteel",rot=(0.35,0,rot_z))
    for i,(dx,c) in enumerate([(-0.13,"red"),(0.0,"led"),(0.13,"hazard_y")]):
        cyl(group,(loc[0]+dx,loc[1]-0.05,1.23),0.032,0.035,c,rot=(0.35,0,0),verts=16)
    box(group,(loc[0],loc[1]+0.08,1.24),(0.24,0.14,0.02),"screen",rot=(0.35,0,0),bevel=0.004)

def wheel(group,loc,r,w,tire="rubber",hub="PAINT",treads=14):
    cyl(group,loc,r,w,tire,rot=(0,math.pi/2,0),verts=36)
    cyl(group,loc,r*0.52,w+0.03,hub,rot=(0,math.pi/2,0),verts=28)
    cyl(group,loc,r*0.20,w+0.07,"darksteel",rot=(0,math.pi/2,0),verts=20)
    for sx in (-1,1):
        bolts(group,(loc[0]+sx*(w/2+0.035),loc[1],loc[2]),r*0.36,6,axis='x',r=r*0.07)
    for i in range(treads):
        a=2*math.pi*i/treads
        y,z=loc[1]+math.cos(a)*(r+0.012),loc[2]+math.sin(a)*(r+0.012)
        box(group,(loc[0],y,z),(w*0.96,r*0.30,0.045),tire,rot=(-a,0,0),bevel=0.006)

def scrap_pile(group,center,spread,n=14,scale=0.16):
    for i in range(n):
        p=(center[0]+random.uniform(-spread,spread),center[1]+random.uniform(-spread,spread),
           center[2]+random.uniform(0,spread*0.45))
        s=scale*random.uniform(0.5,1.5)
        if i%3==0:
            box(group,p,(s*2.6,s*0.35,s*0.5),random.choice(["rust","steel","darksteel"]),
                rot=(random.uniform(0,3),random.uniform(0,3),random.uniform(0,3)),bevel=0.008)
        else:
            ball(group,p,(s,s*random.uniform(0.4,0.8),s*0.6),random.choice(["rust","rust","steel","darksteel"]))

def bale(group,loc,dims,mat="rust"):
    box(group,loc,dims,mat,bevel=0.05)
    for fx in (-0.32,0.0,0.32):
        box(group,(loc[0]+dims[0]*fx,loc[1],loc[2]),(0.035,dims[1]+0.03,dims[2]+0.03),"darksteel",bevel=0.004)
    scrap_pile(group,(loc[0],loc[1],loc[2]+dims[2]/2),dims[0]*0.32,7,0.09)

# ---------------------------------------------------------------- models
def magnet_crane():
    # crawler tracks
    for sx in (-1.05,1.05):
        box("tracks",(sx,0,0.42),(0.62,3.6,0.72),"darksteel",bevel=0.09)
        for i in range(15):
            y=-1.68+i*0.24
            box("tracks",(sx,y,0.80),(0.68,0.20,0.07),"steel",bevel=0.01)
            box("tracks",(sx,y,0.05),(0.68,0.20,0.07),"steel",bevel=0.01)
        for y in (-1.45,-0.75,0,0.75,1.45):
            cyl("tracks",(sx,y,0.42),0.24,0.50,"darksteel",rot=(0,math.pi/2,0),verts=24)
    box("chassis",(0,0,0.92),(2.5,2.9,0.28),"darksteel")
    cyl("slew",(0,-0.1,1.18),1.02,0.26,"steel",verts=40)
    bolts("slew",(0,-0.1,1.33),0.9,18,axis='z',r=0.035)
    # house / counterweight / engine deck
    box("house",(0,-0.75,1.95),(2.25,2.0,1.35),"PAINT",bevel=0.07)
    box("house",(0,-1.95,1.85),(2.3,0.55,1.5),"PAINT",bevel=0.16)      # counterweight
    box("house",(0,-2.24,1.85),(1.9,0.06,0.5),"darksteel")
    grille("house",(-1.14,-0.8,2.0),1.5,0.95,axis='x')
    grille("house",(1.14,-0.8,2.0),1.5,0.95,axis='x')
    box("house",(0,-0.75,2.68),(2.0,1.7,0.1),"darksteel")
    cyl("house",(0.75,-1.45,2.95),0.09,0.55,"darksteel",verts=18)      # exhaust
    cyl("house",(0.75,-1.45,3.25),0.12,0.08,"black",verts=18)
    cyl("house",(-0.8,-1.4,2.92),0.20,0.42,"paint_grey",verts=22)      # air filter
    beacon("house",(-0.95,-1.7,2.78))
    railing("house",(-1.05,0.05,2.72),(1.05,0.05,2.72),0.5)
    ladder("house",(-1.32,-0.4),1.05)
    # elevating cab on riser (sees into trucks/piles)
    box("cab",(-0.78,0.55,1.75),(0.5,0.5,0.95),"darksteel")
    hydraulic("cab",(-0.78,0.25,1.35),(-0.78,0.62,2.35),0.07)
    box("cab",(-0.78,0.62,2.85),(1.0,1.15,1.45),"PAINT",bevel=0.05)
    box("cab",(-0.78,1.16,3.02),(0.86,0.06,1.05),"glass",bevel=0.01)
    box("cab",(-1.30,0.62,3.02),(0.05,0.95,1.0),"glass",bevel=0.01)
    box("cab",(-0.26,0.62,3.02),(0.05,0.95,1.0),"glass",bevel=0.01)
    box("cab",(-0.78,0.62,3.62),(1.06,1.2,0.09),"darksteel")
    box("cab",(-0.78,0.45,2.45),(0.55,0.5,0.65),"seat")                # seat silhouette
    for sx in (-0.35,0.35):
        cyl("cab",(-0.78+sx,1.24,3.72),0.07,0.09,"lamp",rot=(math.pi/2,0,0),verts=16)
    # boom + stick (reach, not digging) with protected cylinders + hoses
    pivot=(0.35,0.35,2.15); elbow=(0.35,3.15,5.35); tip=(0.35,5.55,3.55)
    for sx in (0.08,0.62):
        beam("boom",(sx,0.35,2.15),(sx,3.15,5.35),0.20,0.52)
        beam("stick",(sx,3.15,5.35),(sx,5.55,3.55),0.16,0.36)
    box("boom",(0.35,1.75,3.85),(0.72,0.3,0.34),"PAINT",rot=(0.85,0,0))
    cyl("boom",pivot,0.21,0.85,"darksteel",rot=(0,math.pi/2,0),verts=24)
    cyl("stick",elbow,0.17,0.8,"darksteel",rot=(0,math.pi/2,0),verts=24)
    cyl("stick",tip,0.13,0.72,"darksteel",rot=(0,math.pi/2,0),verts=24)
    hydraulic("boom",(0.35,0.75,1.55),(0.35,2.15,4.15),0.13)
    hydraulic("stick",(0.35,2.55,5.75),(0.35,4.35,4.55),0.10)
    hose("boom",[(0.62,0.5,2.3),(0.68,1.8,4.0),(0.68,3.1,5.5),(0.62,4.6,4.5),(0.5,5.5,3.6)],0.032)
    hose("boom",[(0.08,0.5,2.3),(0.02,1.8,4.0),(0.02,3.1,5.5),(0.1,4.6,4.5),(0.22,5.5,3.6)],0.032)
    # electromagnet disc on chains, ferrous scrap clinging
    mag=(0.35,5.55,2.15)
    for dx,dy in ((-0.4,-0.4),(0.4,-0.4),(-0.4,0.4),(0.4,0.4)):
        rod("magnet",tip,(mag[0]+dx,mag[1]+dy,mag[2]+0.28),0.022,"darksteel",8)
        for t in (0.3,0.55,0.8):
            p=tuple(tip[i]+((mag[0]+dx,mag[1]+dy,mag[2]+0.28)[i]-tip[i])*t for i in range(3))
            torus("magnet",p,0.045,0.013,"steel",rot=(0.6,t*3,0))
    cyl("magnet",mag,0.78,0.34,"paint_red" if TIER>1 else "rust",verts=40)
    cyl("magnet",(mag[0],mag[1],mag[2]-0.20),0.70,0.08,"darksteel",verts=40)
    torus("magnet",(mag[0],mag[1],mag[2]+0.05),0.78,0.045,"darksteel")
    bolts("magnet",(mag[0],mag[1],mag[2]+0.19),0.62,12,axis='z',r=0.035)
    box("magnet",(mag[0],mag[1],mag[2]+0.30),(0.34,0.34,0.28),"darksteel")
    scrap_pile("magnet",(mag[0],mag[1],mag[2]-0.48),0.62,18,0.17)
    hazard("chassis",(0,1.48,0.92),2.4,axis='x')

def baler():
    # compression chamber, open-top charge box
    box("chamber",(0,0,0.85),(2.2,3.4,0.35),"darksteel")
    for sx in (-1.02,1.02):
        box("chamber",(sx,0,1.55),(0.18,3.4,1.75),"PAINT",bevel=0.03)
        for y in (-1.45,-0.5,0.5,1.45):
            box("chamber",(sx*1.13,y,1.55),(0.12,0.22,1.8),"PAINT")   # stiffeners
    box("chamber",(0,-1.62,1.55),(2.2,0.18,1.75),"PAINT")
    # flared hopper
    for sx in (-1,1):
        box("hopper",(sx*1.28,0.25,2.72),(0.08,2.6,0.95),"PAINT",rot=(0,sx*0.42,0))
    box("hopper",(0,-1.28,2.72),(2.5,0.08,0.95),"PAINT",rot=(-0.42,0,0))
    scrap_pile("hopper",(0,0.2,2.35),0.75,18,0.17)
    # ram plate + twin main cylinders (front)
    box("ram",(0,1.05,1.5),(1.85,0.28,1.6),"steel",bevel=0.03)
    for sx in (-0.62,0.62):
        hydraulic("ram",(sx,2.75,1.95),(sx,1.25,1.75),0.17)
        box("ram",(sx,2.85,1.0),(0.34,0.3,2.0),"PAINT")
    box("ram",(0,2.85,2.12),(1.9,0.32,0.3),"PAINT")
    # eject door open at rear + finished bale
    box("door",(-1.45,-1.85,1.45),(0.14,1.5,1.7),"PAINT",rot=(0,0,0.0))
    bale("bale",(0,-2.85,0.62),(1.5,1.1,1.05))
    # hydraulic power pack: tank, motor, pump, cooler fan, manifold, gauge
    box("powerpack",(2.05,-0.7,0.75),(1.15,1.9,1.5),"paint_grey",bevel=0.05)
    cyl("powerpack",(2.05,-1.25,1.78),0.34,0.85,"paint_blue",rot=(math.pi/2,0,0),verts=28)
    for i in range(7):
        torus("powerpack",(2.05,-1.55+i*0.1,1.78),0.355,0.018,"darksteel",rot=(0,0,0))
    box("powerpack",(2.05,-0.25,1.68),(0.8,0.7,0.36),"darksteel")
    cyl("powerpack",(2.66,-0.25,1.68),0.30,0.06,"black",rot=(0,math.pi/2,0),verts=28)
    for i in range(6):
        a=i*math.pi/3
        box("powerpack",(2.70,-0.25+math.cos(a)*0.16,1.68+math.sin(a)*0.16),(0.03,0.26,0.09),"steel",rot=(a,0,0),bevel=0.004)
    gauge("powerpack",(1.55,0.28,1.85),0.10)
    for i in range(4):
        cyl("powerpack",(1.75+i*0.2,0.30,1.45),0.035,0.16,"brass",verts=12)
    hose("powerpack",[(1.7,0.2,1.5),(1.45,1.2,1.9),(0.75,2.5,2.05)],0.04)
    hose("powerpack",[(1.9,0.2,1.5),(1.65,1.3,1.7),(0.9,2.6,1.85)],0.04)
    hose("powerpack",[(2.2,0.2,1.5),(1.8,1.0,1.2),(1.15,0.4,1.1)],0.033)
    beacon("powerpack",(2.50,-0.15,1.90))
    hazard("chamber",(0,1.73,0.55),2.1,axis='x')
    control_pedestal("controls",(1.85,1.95,0))
    railing("chamber",(-1.35,1.65,0.02),(-1.35,-1.65,0.02),0.95)

def shear():
    # guillotine / alligator shear: frame, angled blade, hold-down, feed table
    for sx in (-1.05,1.05):
        box("frame",(sx,-0.5,1.35),(0.34,1.5,2.7),"PAINT",bevel=0.05)
        box("frame",(sx,-0.5,0.14),(0.7,2.0,0.28),"darksteel")
    box("frame",(0,-0.5,2.82),(2.45,1.5,0.42),"PAINT",bevel=0.05)
    box("frame",(0,-1.18,1.5),(2.0,0.16,2.4),"PAINT")
    grille("frame",(0,-1.28,1.9),1.6,1.2,axis='y')
    # blade jaw (moving) angled, hardened edge
    box("blade",(0,-0.18,1.78),(1.78,0.30,1.05),"steel",rot=(0.16,0,0),bevel=0.02)
    box("blade",(0,-0.02,1.28),(1.78,0.14,0.22),"chrome",rot=(0.16,0,0),bevel=0.008)
    for sx in (-0.7,0.7):
        hydraulic("blade",(sx,-0.75,2.95),(sx,-0.30,2.05),0.13)
    # hold-down clamp + fixed lower blade
    box("clamp",(0,0.42,1.32),(1.8,0.34,0.30),"darksteel")
    for sx in (-0.75,0,0.75):
        cyl("clamp",(sx,0.42,1.05),0.07,0.34,"chrome",verts=16)
    box("frame",(0,0.12,0.86),(1.85,0.5,0.24),"steel")
    # feed roller table with I-beam stock
    box("table",(0,1.75,0.78),(1.9,2.6,0.16),"diamond")
    for sx in (-0.82,0.82):
        for y in (0.75,2.75):
            box("table",(sx,y,0.36),(0.14,0.14,0.72),"darksteel")
    for i in range(6):
        cyl("table",(0,0.85+i*0.42,0.92),0.075,1.7,"steel",rot=(0,math.pi/2,0),verts=20)
    # I-beam: flanges + web
    box("stock",(0,1.85,1.16),(0.34,2.9,0.05),"rust"); box("stock",(0,1.85,0.99),(0.34,2.9,0.05),"rust")
    box("stock",(0,1.85,1.075),(0.05,2.9,0.15),"rust")
    box("stock",(0.55,0.35,0.35),(0.3,0.9,0.28),"rust",rot=(0,0,0.5))
    scrap_pile("stock",(-0.75,-0.1,0.15),0.4,8,0.13)
    # guard mesh sides + power pack
    for sx in (-1.28,1.28):
        for i in range(5):
            rod("guard",(sx,0.05,0.35+i*0.32),(sx,0.95,0.35+i*0.32),0.012,"darksteel",6)
        for i in range(4):
            rod("guard",(sx,0.08+i*0.28,0.3),(sx,0.08+i*0.28,1.7),0.012,"darksteel",6)
    box("powerpack",(1.95,-1.15,0.65),(1.0,1.3,1.3),"paint_grey",bevel=0.05)
    cyl("powerpack",(1.95,-1.5,1.55),0.27,0.65,"paint_blue",rot=(math.pi/2,0,0),verts=24)
    gauge("powerpack",(1.55,-0.45,1.35),0.09)
    hose("powerpack",[(1.7,-0.6,1.25),(1.35,-0.5,2.2),(0.8,-0.7,2.85)],0.036)
    hose("powerpack",[(1.85,-0.6,1.25),(1.5,-0.35,2.0),(0.85,-0.45,2.8)],0.036)
    beacon("frame",(1.05,-0.5,3.18))
    hazard("table",(0,3.08,0.72),1.85,axis='x')
    control_pedestal("controls",(-1.85,0.9,0))

def shredder():
    # hammer-mill housing: big round chamber on legs, feed chute, motor
    cyl("mill",(0,0,2.05),1.28,1.7,"PAINT",rot=(0,math.pi/2,0),verts=44)
    for sx in (-0.88,0.88):
        cyl("mill",(sx,0,2.05),1.34,0.12,"PAINT",rot=(0,math.pi/2,0),verts=44)
        bolts("mill",(sx*1.06,0,2.05),1.12,16,axis='x',r=0.045)
        cyl("mill",(sx*1.10,0,2.05),0.30,0.22,"darksteel",rot=(0,math.pi/2,0),verts=28)
    for sx in (-0.75,0.75):
        for sy in (-0.8,0.8):
            box("mill",(sx,sy,0.55),(0.26,0.26,1.15),"darksteel")
    box("mill",(0,0,0.92),(1.8,1.9,0.24),"darksteel")
    # wear ribs around housing
    for i in range(12):
        a=i*math.pi/6
        if math.sin(a)<-0.55: continue
        box("mill",(0,math.cos(a)*1.30,2.05+math.sin(a)*1.30),(1.76,0.13,0.13),"PAINT",rot=(a,0,0),bevel=0.01)
    # inclined feed chute + hood with dust duct
    box("chute",(0,1.85,3.05),(1.55,2.1,0.14),"PAINT",rot=(-0.62,0,0))
    for sx in (-0.8,0.8):
        box("chute",(sx,1.85,3.25),(0.1,2.1,0.55),"PAINT",rot=(-0.62,0,0))
    box("chute",(0,0.95,3.62),(1.7,1.15,0.75),"PAINT",bevel=0.04)
    cyl("chute",(0,0.75,4.35),0.30,0.8,"paint_grey",verts=26)
    torus("chute",(0,0.75,4.72),0.30,0.035,"darksteel")
    scrap_pile("chute",(0,2.25,2.95),0.5,12,0.15)
    # drive motor + belt guard
    box("motor",(-2.05,-0.15,0.75),(1.15,1.7,1.25),"paint_blue",bevel=0.06)
    for i in range(8):
        box("motor",(-2.05,-0.82+i*0.19,0.75),(1.22,0.06,1.05),"paint_blue",bevel=0.005)
    cyl("motor",(-2.05,-1.18,0.85),0.34,0.28,"darksteel",rot=(math.pi/2,0,0),verts=26)
    box("motor",(-1.35,0,1.85),(0.55,0.95,1.7),"hazard_y",bevel=0.06)   # belt guard
    # discharge conveyor stub + magnetic drum separator housing
    box("discharge",(0,-1.95,0.95),(1.15,2.0,0.16),"rubber",rot=(0.18,0,0))
    for sx in (-0.62,0.62):
        box("discharge",(sx,-1.95,1.02),(0.08,2.0,0.3),"PAINT",rot=(0.18,0,0))
    cyl("discharge",(0,-2.85,1.12),0.34,1.25,"steel",rot=(0,math.pi/2,0),verts=30)
    box("discharge",(0,-2.85,1.62),(1.45,0.85,0.35),"PAINT",bevel=0.04)
    scrap_pile("discharge",(0,-3.25,0.22),0.55,16,0.12)
    # platform + stairs + rails
    box("platform",(1.65,0.4,2.15),(1.05,2.2,0.09),"diamond")
    for sy in (-0.55,1.35):
        box("platform",(2.05,sy,1.05),(0.12,0.12,2.1),"darksteel")
    railing("platform",(2.14,-0.65,2.2),(2.14,1.45,2.2),0.9)
    ladder("platform",(2.14,-0.95),2.15)
    beacon("chute",(0.78,0.95,4.12))
    hazard("mill",(0,1.02,0.55),1.75,axis='x')
    control_pedestal("controls",(1.95,2.15,0))

def forklift():
    # body + rounded counterweight
    box("body",(0,-0.25,0.78),(1.12,2.15,0.78),"PAINT",bevel=0.10)
    cyl("body",(0,-1.28,0.82),0.56,0.82,"PAINT",verts=32)
    box("body",(0,-1.80,0.82),(0.72,0.10,0.42),"darksteel")            # rear grille/tow
    cyl("body",(0,-1.86,0.45),0.07,0.16,"steel",rot=(math.pi/2,0,0),verts=14)
    for sx in (-0.58,0.58):
        box("body",(sx,-0.15,1.02),(0.06,1.25,0.34),"darksteel")       # side panels
        grille("body",(sx*1.02,-0.75,0.82),0.8,0.4,axis='x')
        box("body",(sx,0.55,0.42),(0.08,0.75,0.09),"diamond")          # step
    box("body",(0,0.18,1.22),(0.95,1.15,0.12),"PAINT",bevel=0.04)      # hood/seat base
    # wheels (front drive bigger)
    wheel("wheels",(-0.58,0.72,0.42),0.42,0.30)
    wheel("wheels",(0.58,0.72,0.42),0.42,0.30)
    wheel("wheels",(-0.52,-1.02,0.33),0.33,0.24,treads=16)
    wheel("wheels",(0.52,-1.02,0.33),0.33,0.24,treads=16)
    for sx in (-0.58,0.58):
        box("body",(sx,0.72,0.92),(0.34,1.0,0.09),"PAINT",bevel=0.03)   # fenders
    # overhead guard
    for sx in (-0.52,0.52):
        rod("guard",(sx,0.62,1.05),(sx,0.52,2.28),0.045,"darksteel",14)
        rod("guard",(sx,-1.02,1.05),(sx,-0.92,2.28),0.045,"darksteel",14)
    box("guard",(0,-0.2,2.32),(1.16,1.75,0.07),"darksteel")
    for i in range(6):
        box("guard",(-0.45+i*0.18,-0.2,2.37),(0.07,1.65,0.045),"darksteel",bevel=0.005)
    beacon("guard",(0.42,-0.95,2.42))
    # operator cell: seat, wheel, dash, levers
    box("cab",(0,-0.42,1.32),(0.56,0.52,0.14),"seat",bevel=0.05)
    box("cab",(0,-0.68,1.66),(0.54,0.13,0.58),"seat",rot=(-0.14,0,0),bevel=0.05)
    rod("cab",(0,0.28,1.25),(0,0.05,1.62),0.035,"darksteel",12)
    torus("cab",(0,0.02,1.66),0.19,0.025,"black",rot=(1.05,0,0))
    box("cab",(0,0.42,1.42),(0.72,0.18,0.30),"darksteel",rot=(0.3,0,0))
    box("cab",(0,0.34,1.56),(0.34,0.03,0.16),"screen",rot=(0.3,0,0),bevel=0.004)
    for i in range(3):
        rod("cab",(0.42,0.30-i*0.13,1.35),(0.46,0.26-i*0.13,1.62),0.014,"steel",8)
        ball("cab",(0.46,0.26-i*0.13,1.64),(0.032,)*3,"black")
    cyl("body",(0.44,-0.95,1.55),0.045,0.75,"darksteel",verts=14)      # exhaust
    cyl("body",(-0.44,-0.95,1.45),0.11,0.4,"paint_grey",verts=18)      # air filter
    # mast: outer/inner rails, chains, carriage, forks, tilt + lift cylinders
    for sx in (-0.46,0.46):
        box("mast",(sx,1.08,1.55),(0.13,0.16,2.95),"darksteel")
        box("mast",(sx*0.82,1.16,1.75),(0.10,0.12,2.75),"steel")
        hydraulic("mast",(sx,0.62,0.75),(sx,1.02,1.55),0.055)
        rod("mast",(sx*0.55,1.24,0.55),(sx*0.55,1.24,3.05),0.016,"black",6)  # chain
    box("mast",(0,1.08,3.06),(1.05,0.16,0.18),"darksteel")
    box("mast",(0,1.08,0.18),(1.05,0.16,0.24),"darksteel")
    cyl("mast",(0,1.02,1.85),0.075,2.5,"PAINT",verts=20)               # lift cylinder
    cyl("mast",(0,1.02,3.05),0.045,0.5,"chrome",verts=16)
    box("carriage",(0,1.26,0.72),(0.98,0.07,0.72),"steel")
    for i in range(4):
        box("carriage",(-0.36+i*0.24,1.31,0.72),(0.09,0.04,0.66),"darksteel",bevel=0.004)
    for sx in (-0.30,0.30):
        box("carriage",(sx,1.30,0.62),(0.13,0.06,0.95),"steel")        # fork vertical
        box("carriage",(sx,1.95,0.075),(0.13,1.35,0.045),"steel",bevel=0.008)
        wedge("carriage",(sx,2.72,0.055),(0.13,0.22,0.045),"steel",rot=(0,0,math.pi))
    for sx in (-0.40,0.40):
        cyl("mast",(sx,0.94,2.15),0.075,0.10,"lamp",rot=(math.pi/2,0,0),verts=18)
        box("mast",(sx,0.90,2.15),(0.19,0.06,0.19),"darksteel")
    hazard("body",(0,-1.84,1.18),0.8,axis='x',h=0.12)

def scale():
    # weighbridge deck on concrete aprons, ramps, display post, canopy
    box("deck",(0,0,0.16),(3.0,7.2,0.24),"diamond",bevel=0.02)
    for i in range(5):
        box("deck",(0,-2.88+i*1.44,0.295),(2.96,0.05,0.02),"darksteel",bevel=0.003)
    for sx in (-1.42,1.42):
        box("deck",(sx,0,0.30),(0.10,7.2,0.05),"hazard_y",bevel=0.005)
        bolts("deck",(sx,-3.3,0.30),0.001,1,axis='z',r=0.03)
    for sy in (-1,1):
        wedge("apron",(0,sy*4.25,0.14),(3.4,1.35,0.28),"concrete",rot=(0,0,0 if sy>0 else math.pi))
        box("apron",(0,sy*3.78,0.10),(3.4,0.35,0.20),"concrete")
    for sx in (-2.05,2.05):
        box("apron",(sx,0,0.07),(1.0,8.6,0.14),"concrete",bevel=0.02)
    # load-cell pits / junction box
    box("deck",(1.85,-3.2,0.32),(0.4,0.3,0.5),"paint_grey")
    hose("deck",[(1.7,-3.2,0.25),(1.45,-2.6,0.18),(1.45,-1.8,0.18)],0.025)
    # display post with LED digits (segment bars) + traffic light
    cyl("display",(2.35,3.1,1.35),0.07,2.7,"darksteel",verts=18)
    box("display",(2.35,3.1,2.85),(1.15,0.16,0.62),"black",bevel=0.03)
    box("display",(2.35,3.20,2.85),(1.02,0.03,0.48),"screen",bevel=0.005)
    for i,digit in enumerate("18420"):
        x=1.98+i*0.19
        for seg,(dx,dz,w,h) in enumerate([(0,0.16,0.11,0.025),(0,0,0.11,0.025),(0,-0.16,0.11,0.025),
                                          (-0.055,0.08,0.025,0.14),(0.055,0.08,0.025,0.14),
                                          (-0.055,-0.08,0.025,0.14),(0.055,-0.08,0.025,0.14)]):
            if (i+seg)%3!=0:
                box("display",(x-dx,3.225,2.85+dz),(w,0.012,h),"led",bevel=0.002)
    box("display",(2.35,3.1,2.28),(0.30,0.14,0.72),"black")
    cyl("display",(2.35,3.20,2.48),0.075,0.05,"red",rot=(math.pi/2,0,0),verts=18)
    cyl("display",(2.35,3.20,2.10),0.075,0.05,"led",rot=(math.pi/2,0,0),verts=18)
    # canopy over scale house end + small booth
    for sx in (-2.2,2.2):
        cyl("canopy",(sx,-3.4,1.7),0.09,3.4,"PAINT",verts=18)
    box("canopy",(0,-3.4,3.48),(5.0,1.9,0.12),"corrugated",bevel=0.02)
    box("canopy",(0,-3.4,3.36),(5.0,0.14,0.16),"PAINT")
    box("booth",(-2.75,-3.35,1.15),(1.35,1.5,2.3),"paint_white",bevel=0.04)
    box("booth",(-2.75,-2.58,1.55),(1.05,0.05,0.85),"glass",bevel=0.01)
    box("booth",(-2.06,-3.35,1.55),(0.05,1.1,0.85),"glass",bevel=0.01)
    box("booth",(-2.75,-3.35,2.38),(1.5,1.65,0.1),"darksteel")
    box("booth",(-2.75,-2.56,0.95),(1.1,0.18,0.06),"steel")            # counter shelf
    for sx,sy in ((-1.95,4.6),(1.95,4.6),(-1.95,-4.6),(1.95,-4.6)):
        cyl("bollards",(sx,sy,0.42),0.11,0.84,"hazard_y",verts=20)
        cyl("bollards",(sx,sy,0.68),0.115,0.16,"black",verts=20)

def furnace():
    # tilting induction furnace: trunnion frame, copper coil, crucible, ladle
    for sx in (-1.15,1.15):
        box("frame",(sx,0,0.95),(0.30,1.5,1.9),"PAINT",bevel=0.05)
        box("frame",(sx,0,0.12),(0.75,2.1,0.24),"darksteel")
        cyl("frame",(sx,0,1.95),0.24,0.34,"darksteel",rot=(0,math.pi/2,0),verts=26)
        bolts("frame",(sx*1.16,0,1.95),0.16,6,axis='x',r=0.032)
    box("frame",(0,-0.95,0.35),(2.6,0.25,0.5),"PAINT")
    # crucible body (tilt group) with refractory rim + molten bath + spout
    cyl("crucible",(0,0,1.72),0.88,1.55,"darksteel",verts=44)
    cyl("crucible",(0,0,2.52),0.92,0.14,"concrete",verts=44)
    cyl("crucible",(0,0,2.56),0.76,0.06,"molten",verts=40)
    for i in range(9):   # water-cooled copper coil turns
        torus("coil",(0,0,1.12+i*0.145),0.94,0.052,"copper")
    for sx in (-0.98,0.98):  # magnetic yoke bars clamping coil
        box("coil",(sx,0,1.72),(0.10,0.34,1.45),"darksteel")
    wedge("crucible",(0,1.02,2.42),(0.44,0.55,0.30),"concrete")
    box("crucible",(0,1.18,2.30),(0.30,0.35,0.08),"molten",rot=(0.5,0,0),bevel=0.01)
    # bus bars + water hoses to power cabinet
    for sx in (-0.28,0.28):
        beam("busbar",(sx,-0.85,1.35),(sx+1.55,-1.55,1.35),0.16,0.05,"copper")
    hose("busbar",[(0.9,-0.4,1.15),(1.6,-1.1,0.8),(2.15,-1.55,0.9)],0.045,"paint_blue")
    hose("busbar",[(-0.9,-0.4,1.15),(-1.6,-1.2,0.7),(-0.6,-1.9,0.6)],0.045,"paint_blue")
    hydraulic("tilt",(0.95,-0.95,0.45),(0.95,-0.55,1.75),0.11)
    # power / control cabinet with vents, meters, E-stop
    box("cabinet",(2.45,-1.55,1.05),(1.05,0.75,2.1),"paint_grey",bevel=0.05)
    grille("cabinet",(2.45,-1.15,0.75),0.8,0.9,axis='y')
    box("cabinet",(2.45,-1.15,1.72),(0.7,0.04,0.42),"screen",bevel=0.005)
    gauge("cabinet",(2.18,-1.13,1.32),0.075); gauge("cabinet",(2.72,-1.13,1.32),0.075)
    cyl("cabinet",(2.45,-1.13,1.05),0.055,0.05,"red",rot=(math.pi/2,0,0),verts=18)
    beacon("cabinet",(2.45,-1.55,2.22))
    # ladle on stand in pour position + ingot moulds
    cyl("ladle",(0,2.05,0.78),0.52,0.85,"rust",verts=36)
    cyl("ladle",(0,2.05,1.22),0.46,0.05,"molten",verts=32)
    torus("ladle",(0,2.05,1.18),0.52,0.035,"darksteel")
    for sx in (-0.62,0.62):
        box("ladle",(sx,2.05,0.35),(0.14,0.5,0.7),"darksteel")
    rod("ladle",(0.62,2.05,1.05),(1.25,2.05,1.45),0.03,"steel",10)
    for i in range(4):
        box("moulds",(-1.75+i*0.42,1.85,0.16),(0.34,0.85,0.22),"darksteel",bevel=0.02)
        box("moulds",(-1.75+i*0.42,1.85,0.29),(0.24,0.72,0.05),"brass" if i%2 else "copper",bevel=0.01)
    scrap_pile("charge",(-1.85,-0.55,0.25),0.5,12,0.14)
    hazard("frame",(0,0.82,0.30),2.2,axis='x')

def conveyor():
    # inclined troughed belt conveyor: truss, rollers, pulleys, drive, hopper
    a=math.radians(24); L=6.4
    dirv=Vector((0,math.cos(a),math.sin(a))); base=Vector((0,-2.7,0.85)); top=base+dirv*L
    mid=(base+top)/2
    box("belt",tuple(mid+Vector((0,0,0.10))),(0.95,L,0.07),"rubber",rot=(a,0,0),bevel=0.01)
    for i in range(13):  # chevron cleats
        p=base+dirv*(0.35+i*0.48)+Vector((0,0,0.16))
        box("belt",tuple(p),(0.85,0.09,0.05),"rubber",rot=(a,0,0),bevel=0.008)
    for sx in (-0.55,0.55):
        beam("truss",(sx,base.y,base.z-0.18),(sx,top.y,top.z-0.18),0.10,0.10,"PAINT")
        beam("truss",(sx,base.y,base.z-0.62),(sx,top.y,top.z-0.62),0.08,0.08,"PAINT")
        for i in range(8):
            p=base+dirv*(i*L/7)
            rod("truss",(sx,p.y,p.z-0.62),(sx,p.y,p.z-0.14),0.028,"PAINT",10)
            if i<7:
                q=base+dirv*((i+1)*L/7)
                rod("truss",(sx,p.y,p.z-0.62),(sx,q.y,q.z-0.14),0.022,"PAINT",8)
    for i in range(11):  # idler rollers (troughed: centre + angled wings)
        p=base+dirv*(0.3+i*0.58)
        cyl("rollers",tuple(p+Vector((0,0,0.02))),0.065,0.55,"steel",rot=(0,math.pi/2,0),verts=18)
        for sx in (-0.42,0.42):
            cyl("rollers",tuple(p+Vector((sx,0,0.10))),0.06,0.34,"steel",
                rot=(0,math.pi/2,0.5 if sx>0 else -0.5),verts=16)
    cyl("pulleys",tuple(base+Vector((0,-0.15,0.02))),0.24,1.05,"darksteel",rot=(0,math.pi/2,0),verts=30)
    cyl("pulleys",tuple(top+Vector((0,0.18,0.05))),0.27,1.05,"darksteel",rot=(0,math.pi/2,0),verts=30)
    for sx in (-0.58,0.58):
        bolts("pulleys",(sx,top.y+0.18,top.z+0.05),0.16,6,axis='x',r=0.03)
    # head chute + discharge pile, tail hopper
    box("chute",tuple(top+Vector((0,0.45,-0.35))),(1.0,0.7,0.85),"PAINT",bevel=0.04)
    scrap_pile("chute",(0,top.y+0.85,0.25),0.6,18,0.15)
    for sx in (-1,1):
        box("hopper",(sx*0.78,base.y-0.15,1.55),(0.07,1.25,0.85),"PAINT",rot=(0,sx*0.4,0))
    box("hopper",(0,base.y-0.78,1.55),(1.5,0.07,0.85),"PAINT",rot=(0.4,0,0))
    scrap_pile("hopper",(0,base.y-0.1,1.35),0.45,10,0.13)
    # support legs with cross bracing + wheels at tail
    for t,h in ((0.12,1.15),(0.55,2.35),(0.92,3.35)):
        p=base+dirv*(L*t)
        for sx in (-0.62,0.62):
            rod("legs",(sx,p.y,0.05),(sx,p.y,p.z-0.55),0.05,"PAINT",12)
        rod("legs",(-0.62,p.y,0.25),(0.62,p.y,p.z-0.75),0.028,"PAINT",10)
        rod("legs",(0.62,p.y,0.25),(-0.62,p.y,p.z-0.75),0.028,"PAINT",10)
        box("legs",(0,p.y,0.06),(1.55,0.34,0.10),"darksteel")
    wheel("legs",(-0.72,base.y-0.3,0.30),0.30,0.16,hub="PAINT",treads=14)
    wheel("legs",(0.72,base.y-0.3,0.30),0.30,0.16,hub="PAINT",treads=14)
    # drive motor + gearbox at head
    box("drive",(0.95,top.y,top.z-0.35),(0.62,0.85,0.62),"paint_blue",bevel=0.06)
    cyl("drive",(0.95,top.y-0.62,top.z-0.35),0.24,0.45,"paint_blue",rot=(math.pi/2,0,0),verts=24)
    box("drive",(-0.82,top.y+0.1,top.z-0.3),(0.4,0.6,0.55),"hazard_y",bevel=0.05)
    beacon("chute",(0.55,top.y+0.45,top.z+0.18))
    control_pedestal("controls",(1.35,base.y-0.6,0))

def wire_stripper():
    # bench-scale stripper line: cabinet, guide plate, rollers, blade, spools
    box("cabinet",(0,0,0.62),(1.7,0.95,1.24),"PAINT",bevel=0.05)
    box("cabinet",(0,0,1.28),(1.8,1.05,0.09),"diamond")
    grille("cabinet",(0,-0.49,0.62),1.3,0.8,axis='y')
    for sx in (-0.72,0.72):
        for sy in (-0.36,0.36):
            cyl("cabinet",(sx,sy,0.06),0.07,0.12,"black",verts=16)
    # feed guide plate with sized holes (dark inserts) + cable entering
    box("guide",(-0.62,0.18,1.62),(0.10,0.62,0.62),"steel",bevel=0.02)
    for i,(dy,dz,r) in enumerate([(-0.18,0.16,0.055),(0.02,0.16,0.04),(0.20,0.16,0.03),
                                   (-0.18,-0.10,0.045),(0.02,-0.10,0.032),(0.20,-0.10,0.024)]):
        cyl("guide",(-0.68,0.18+dy,1.62+dz),r,0.05,"black",rot=(0,math.pi/2,0),verts=18)
        torus("guide",(-0.69,0.18+dy,1.62+dz),r+0.012,0.010,"brass",rot=(0,math.pi/2,0))
    hose("cable",[(-2.05,0.35,0.75),(-1.55,0.28,1.25),(-1.05,0.16,1.62),(-0.68,0.0,1.78)],0.035,"red")
    hose("cable",[(-0.68,0.0,1.78),(-0.2,0.02,1.80),(0.35,0.05,1.78)],0.020,"copper")
    # knurled feed rollers + blade housing with guard
    for dz in (-0.13,0.13):
        cyl("rollers",(-0.18,0.02,1.78+dz),0.115,0.42,"steel",rot=(math.pi/2,0,0),verts=28)
        for i in range(9):
            torus("rollers",(-0.18,-0.16+i*0.045,1.78+dz),0.117,0.008,"darksteel",rot=(math.pi/2,0,0))
    box("blade",(0.22,0.02,1.78),(0.30,0.52,0.52),"darksteel",bevel=0.03)
    box("blade",(0.22,0.30,1.78),(0.34,0.04,0.56),"glass",bevel=0.008)  # guard window
    cyl("blade",(0.22,0.02,2.12),0.09,0.16,"red",verts=18)              # adjuster knob
    for i in range(8):
        a=i*math.pi/4
        ball("blade",(0.22+math.cos(a)*0.09,0.02+math.sin(a)*0.09,2.12),(0.028,)*3,"red")
    # motor + belt guard + controls
    cyl("motor",(0.62,-0.28,1.58),0.21,0.55,"paint_blue",rot=(0,math.pi/2,0),verts=26)
    for i in range(6):
        torus("motor",(0.42+i*0.08,-0.28,1.58),0.215,0.012,"darksteel",rot=(0,math.pi/2,0))
    box("motor",(0.62,0.28,1.55),(0.55,0.14,0.62),"paint_grey",bevel=0.04)
    box("controls",(-0.55,-0.42,1.45),(0.55,0.16,0.30),"darksteel",rot=(0.35,0,0))
    for i,c in enumerate(["red","led","hazard_y"]):
        cyl("controls",(-0.70+i*0.16,-0.50,1.52),0.032,0.04,c,rot=(1.2,0,0),verts=16)
    box("controls",(-0.55,-0.50,1.36),(0.30,0.02,0.10),"screen",rot=(0.35,0,0),bevel=0.003)
    # input spool (insulated cable) + output copper coil + bins
    for sx in (-0.42,0.42):
        cyl("spool",(-1.95+sx*0.0,0.95,0.55),0.55,0.07,"paint_grey",rot=(0,math.pi/2,0),verts=36)
    cyl("spool",(-1.95,0.95,0.55),0.20,0.85,"darksteel",rot=(0,math.pi/2,0),verts=24)
    # spool flanges offset along x
    PARTS[-3].location.x-=0.42; PARTS[-2].location.x+=0.42
    for i in range(7):
        torus("spool",(-2.28+i*0.11,0.95,0.55),0.40,0.045,"red",rot=(0,math.pi/2,0))
    for i in range(6):
        torus("copper",(1.55,0.55,0.07+i*0.07),0.34,0.032,"copper")
    box("bins",(1.45,-0.55,0.32),(0.85,0.7,0.64),"paint_blue",bevel=0.03)
    scrap_pile("bins",(1.45,-0.55,0.68),0.28,9,0.07)
    box("bins",(0.55,-1.05,0.28),(0.8,0.65,0.56),"paint_grey",bevel=0.03)
    for i in range(6):
        hose("bins",[(0.35,-1.2,0.6),(0.55,-1.0,0.78),(0.78,-1.18,0.6)],0.022,
             random.choice(["red","black","paint_blue"]))
    beacon("cabinet",(0.78,-0.4,1.42))

def vehicle_crusher():
    # pancake/baler crusher: chamber, guide posts, top platen, side wings
    box("chamber",(0,0,0.32),(3.1,5.6,0.42),"darksteel",bevel=0.03)
    for sx in (-1.48,1.48):
        box("chamber",(sx,0,1.05),(0.20,5.6,1.15),"PAINT",bevel=0.03)
        for y in (-2.4,-1.2,0,1.2,2.4):
            box("chamber",(sx*1.10,y,1.05),(0.14,0.26,1.2),"PAINT")
    box("chamber",(0,-2.72,1.05),(3.1,0.20,1.15),"PAINT")
    # flattened car slab inside (recognisable: cabin, wheels, panels)
    box("car",(0,0.15,0.78),(1.78,4.35,0.42),"paint_blue",bevel=0.14)
    box("car",(0,-0.25,1.06),(1.55,1.9,0.20),"paint_blue",bevel=0.09)
    box("car",(0,-0.25,1.13),(1.35,1.55,0.10),"glass",bevel=0.05)
    for sx in (-0.82,0.82):
        for sy in (-1.55,1.75):
            cyl("car",(sx,sy,0.72),0.34,0.20,"rubber",rot=(0,math.pi/2,0),verts=28)
            cyl("car",(sx*1.06,sy,0.72),0.16,0.22,"steel",rot=(0,math.pi/2,0),verts=20)
    box("car",(0,2.18,0.72),(1.6,0.25,0.3),"darksteel",bevel=0.06)
    scrap_pile("car",(0,0.9,1.05),0.6,8,0.11)
    # top platen (moving) part-way down + 4 guide posts with cylinders
    box("platen",(0,0,2.88),(2.95,5.3,0.38),"PAINT",bevel=0.05)
    box("platen",(0,0,2.63),(2.7,5.0,0.14),"steel")
    for i in range(6):
        box("platen",(0,-2.2+i*0.88,3.15),(2.95,0.20,0.18),"PAINT")
    for sx in (-1.62,1.62):
        for sy in (-2.45,2.45):
            cyl("posts",(sx,sy,1.85),0.17,3.7,"PAINT",verts=26)
            cyl("posts",(sx,sy,3.15),0.105,1.15,"chrome",verts=20)
            box("posts",(sx,sy,0.16),(0.62,0.62,0.32),"darksteel")
            bolts("posts",(sx,sy,0.34),0.22,4,axis='z',r=0.035)
    # open side wings / flaps with hinge cylinders
    for sx in (-1,1):
        box("wings",(sx*2.25,0,1.95),(1.35,4.6,0.14),"PAINT",rot=(0,sx*0.60,0),bevel=0.03)
        for y in (-1.8,0,1.8):
            cyl("wings",(sx*1.62,y,1.62),0.11,0.7,"darksteel",rot=(math.pi/2,0,0),verts=18)
            hydraulic("wings",(sx*1.75,y,0.55),(sx*2.35,y,1.95),0.075)
    # power pack + hoses + controls + outriggers
    box("powerpack",(2.65,-2.2,0.85),(1.25,1.9,1.7),"paint_grey",bevel=0.06)
    cyl("powerpack",(2.65,-2.75,1.98),0.36,0.9,"paint_blue",rot=(math.pi/2,0,0),verts=28)
    grille("powerpack",(3.29,-2.0,0.95),1.2,1.1,axis='x')
    gauge("powerpack",(2.25,-1.22,1.55),0.10)
    for i,sy in enumerate((-2.45,2.45)):
        hose("powerpack",[(2.4,-1.6,1.5),(2.15,sy*0.55,1.9),(1.68,sy,2.6)],0.042)
    beacon("powerpack",(3.05,-2.95,2.45))
    for sx in (-2.15,2.15):
        for sy in (-2.9,2.9):
            box("outriggers",(sx,sy,0.22),(0.85,0.22,0.20),"PAINT")
            cyl("outriggers",(sx*1.18,sy,0.28),0.09,0.56,"chrome",verts=16)
            cyl("outriggers",(sx*1.18,sy,0.05),0.26,0.09,"darksteel",verts=22)
    hazard("chamber",(0,2.84,0.55),2.9,axis='x')
    control_pedestal("controls",(-2.55,2.55,0))
    bale("bale",(-3.1,-2.3,0.55),(1.7,1.15,0.95))

# ---------------------------------------------------------------- pipeline
def finalize(name):
    # world-scale box UVs (texture repeats every 1.6 m) + apply bevels
    dg=bpy.context.evaluated_depsgraph_get()
    for o in PARTS:
        if o.modifiers:
            ev=o.evaluated_get(dg); new=bpy.data.meshes.new_from_object(ev)
            old=o.data; o.data=new; o.modifiers.clear()
            if old.users==0: bpy.data.meshes.remove(old)
        if o["uv"]=="cube":
            me=o.data
            if not me.uv_layers: me.uv_layers.new(name="UVMap")
            uv=me.uv_layers.active.data; mw=o.matrix_world
            for poly in me.polygons:
                n=(mw.to_3x3()@poly.normal); ax=max(range(3),key=lambda i:abs(n[i]))
                a,b=[i for i in range(3) if i!=ax]
                for li in poly.loop_indices:
                    v=mw@me.vertices[me.loops[li].vertex_index].co
                    uv[li].uv=(v[a]/1.0,v[b]/1.0)
    # join by group x material
    groups={}
    for o in PARTS: groups.setdefault((o["group"],o["mat"]),[]).append(o)
    joined=[]
    for (g,mat),objs in sorted(groups.items()):
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1: bpy.ops.object.join()
        o=bpy.context.object; o.name=f"{g}_{mat}"
        bpy.context.scene.cursor.location=(0,0,0)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR',center='MEDIAN')
        joined.append(o)
    if TIER>=99:  # (retired) floodlight pair
        xs=[(o.matrix_world@v.co) for o in joined for v in o.data.vertices]
        mx=max(v.x for v in xs); my=max(v.y for v in xs); mz=max(v.z for v in xs)
        PARTS.clear()
        for sx in (-mx*0.8,mx*0.8):
            rod("floodlights",(sx,my*0.55,0),(sx,my*0.55,mz*0.92),0.04,"darksteel",12)
            box("floodlights",(sx,my*0.55,mz*0.95),(0.34,0.12,0.22),"darksteel")
            box("floodlights",(sx,my*0.55+0.07,mz*0.95),(0.28,0.03,0.16),"lamp",bevel=0.004)
        extra=list(PARTS); PARTS.clear()
        # re-run join for extras only
        gg={}
        for o in extra: gg.setdefault((o["group"],o["mat"]),[]).append(o)
        for (g,mat),objs in gg.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs: o.select_set(True)
            bpy.context.view_layer.objects.active=objs[0]
            if len(objs)>1: bpy.ops.object.join()
            o=bpy.context.object; o.name=f"{g}_{mat}"
            bpy.context.scene.cursor.location=(0,0,0)
            bpy.ops.object.origin_set(type='ORIGIN_CURSOR',center='MEDIAN')
            joined.append(o)
    tris=0
    for o in joined:
        o.data.calc_loop_triangles(); tris+=len(o.data.loop_triangles)
    pts=[o.matrix_world@v.co for o in joined for v in o.data.vertices]
    dims=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
    center=[(max(p[i] for p in pts)+min(p[i] for p in pts))/2 for i in range(3)]
    return joined,{"tris":tris,"draw_calls":len(joined),
                   "dims_m":[round(d,2) for d in dims],"center":[round(c,2) for c in center],
                   "groups":sorted(set(o.name.rsplit('_',1)[0] for o in joined))}

def export_glb(joined,path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in joined: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,
        export_apply=True,export_yup=True,export_image_format='AUTO',
        export_meshopt_compression_enable=True)

CAM_DIR={}
def render(joined,path,stats,res=(960,720),cam_dir=(1.05,1.30,0.62)):
    sc=bpy.context.scene
    sc.render.engine='CYCLES'  # Eevee needs EGL (absent); Cycles CPU + denoise
    sc.cycles.samples=24; sc.cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.04
    sc.cycles.max_bounces=5; sc.cycles.transparent_max_bounces=4
    sc.render.resolution_x,sc.render.resolution_y=res
    sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    world=bpy.data.worlds.new("W"); sc.world=world; world.use_nodes=True
    bg=world.node_tree.nodes["Background"]
    bg.inputs[0].default_value=(0.42,0.55,0.70,1); bg.inputs[1].default_value=0.75
    # ground
    bpy.ops.mesh.primitive_circle_add(vertices=48,radius=max(stats["dims_m"])*1.45,
        fill_type='NGON',location=(stats["center"][0],stats["center"][1],-0.01))
    g=bpy.context.object; g.data.materials.append(tex_mat("concrete"))
    uv=g.data.uv_layers.active.data
    for loop in uv: loop.uv=(loop.uv[0]*7,loop.uv[1]*7)
    # sun + fill
    bpy.ops.object.light_add(type='SUN',location=(8,-6,12),rotation=(math.radians(52),0,math.radians(38)))
    sun=bpy.context.object; sun.data.energy=4.2; sun.data.angle=0.06
    bpy.ops.object.light_add(type='AREA',location=(-9,-4,7))
    fill=bpy.context.object; fill.data.energy=1400; fill.data.size=9
    fill.rotation_euler=(Vector((0,0,1))-fill.location).to_track_quat('-Z','Y').to_euler()
    # camera fit
    center=Vector(stats["center"]); radius=max(stats["dims_m"])*0.62+0.6
    direction=Vector(cam_dir).normalized()
    bpy.ops.object.camera_add(location=center+direction*radius*2.55)
    cam=bpy.context.object; cam.data.lens=52; sc.camera=cam
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=path
    bpy.ops.render.render(write_still=True)

MODELS={
 "magnet_crane":(magnet_crane,"paint_yellow"),
 "baler":(baler,"paint_orange"),
 "shear":(shear,"paint_blue"),
 "shredder":(shredder,"paint_green"),
 "forklift":(forklift,"paint_yellow"),
 "scale_weighbridge":(scale,"paint_blue"),
 "furnace_foundry":(furnace,"paint_red"),
 "conveyor":(conveyor,"paint_orange"),
 "wire_stripper":(wire_stripper,"paint_blue"),
 "vehicle_crusher":(vehicle_crusher,"paint_yellow"),
}
TIER_VARIANTS=["magnet_crane","baler","forklift","furnace_foundry"]
CAM_DIR.update({"magnet_crane":(-1.15,1.25,0.60),"scale_weighbridge":(1.25,0.85,0.62),
 "conveyor":(1.30,0.55,0.55),"vehicle_crusher":(1.15,1.05,0.66),"wire_stripper":(-0.90,1.30,0.72)})

def build_one(name,suffix,tier,paint,res=(960,720)):
    global TIER,PAINT
    reset(); TIER=tier; PAINT=paint
    MODELS[name][0]()
    joined,stats=finalize(name)
    glb=f"{ROOT}/models/{name}{suffix}.glb"; png=f"{ROOT}/renders/{name}{suffix}.png"
    export_glb(joined,glb); stats["glb_bytes"]=os.path.getsize(glb)
    render(joined,png,stats,res,CAM_DIR.get(name,(1.05,1.30,0.62)))
    stats["render"]=os.path.basename(png)
    print(f"LANED {name}{suffix} tris={stats['tris']} draws={stats['draw_calls']} "
          f"glb={stats['glb_bytes']} dims={stats['dims_m']}")
    return stats

if __name__=="__main__":
    import json
    only=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    os.makedirs(f"{ROOT}/models",exist_ok=True); os.makedirs(f"{ROOT}/renders",exist_ok=True)
    os.makedirs(f"{ROOT}/qa",exist_ok=True)
    all_stats={}
    sp=f"{ROOT}/qa/stats.json"
    if os.path.exists(sp): all_stats=json.load(open(sp))
    for name,(fn,paint) in MODELS.items():
        if only and name not in only: continue
        t3_paint={"magnet_crane":"paint_white","baler":"paint_grey",
                  "forklift":"paint_white","furnace_foundry":"paint_grey"}.get(name,paint)
        if os.environ.get("LANED_T3_ONLY"):
            if name in TIER_VARIANTS:
                all_stats[name+"_t3_industrial"]=build_one(name,"_t3_industrial",3,t3_paint,(640,480))
                json.dump(all_stats,open(sp,"w"),indent=1)
            continue
        all_stats[name]=build_one(name,"",2,paint)
        json.dump(all_stats,open(sp,"w"),indent=1)
        if name in TIER_VARIANTS and not os.environ.get("LANED_NO_VARIANTS"):
            all_stats[name+"_t1_rusty"]=build_one(name,"_t1_rusty",1,"rust",(640,480))
            all_stats[name+"_t3_industrial"]=build_one(name,"_t3_industrial",3,t3_paint,(640,480))
            json.dump(all_stats,open(sp,"w"),indent=1)
    print("LANED DONE",list(all_stats.keys()))
