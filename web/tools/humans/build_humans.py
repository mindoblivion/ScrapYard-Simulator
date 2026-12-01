"""Blender (headless) build of the ScrapYard Simulator human kit, v2.

blender -b --python build_humans.py -- <gender> <out_dir>

Imports the Quaternius Ultimate Modular Men/Women outfits (CC0) onto ONE
62-bone rig (both kits share it, heads sit at the same place), then builds a
part library where every option is a separate skinned mesh:

  Head_Base        face, eyes, brows of this body type
  Scalp            short hair shell (buzz when hair-coloured, bald when skin)
  Hair_<style>     hairstyles from BOTH kits (bald/buzz use the scalp only)
  Facial_<style>   stubble / mustache / goatee / short & full beard
                   (generated in Blender from this body's own face)
  Hat_<style>      hard hat, trucker cap, beanie, bandana, welding cap, cowboy
  Eyes_<style>     safety glasses, welding goggles pushed up
  Ear_Muffs, Belt_Tool, Vest_HiVis
  Body_/Legs_/Feet_<outfit>

Every part gets a decimated _lod1 copy for the low tier (tiny parts keep their
full mesh), all materials collapse into one 'Palette' material whose UVs point
at palette slots (web/src/scene/humans/palette.ts), clips as before.
"""
import bpy, bmesh, json, sys, math, os
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
GENDER, OUT = argv[0], argv[1]
ROOT = '/workspace/scrapyard/assets_src/'
OUTFITS = {
    'male': ['Worker', 'Casual_2', 'Casual_Hoodie', 'Farmer', 'Punk'],
    'female': ['Worker', 'Casual', 'Adventurer', 'Punk', 'Suit'],
}
KEEP_CLIPS = ['Idle', 'Idle_Neutral', 'Walk', 'Run', 'Interact', 'Wave']
LOD_RATIO = 0.52
LOD_MIN_TRIS = 160

# Palette slots (must match web/src/scene/humans/palette.ts)
SKIN, HAIR, SCALP, SHIRT, VEST, PANTS, SHOES, HEADWEAR, GLOVES = 0, 1, 2, 3, 4, 5, 6, 7, 8
TOP_ACC, SHOE_ACC, PANTS_ACC, SKIN_SHADE, BROWS, FACIAL, STUBBLE = 9, 10, 11, 12, 13, 14, 15
VEST_STRIPE, HEADWEAR_ACC, EYEWEAR_FRAME, LENS, EARMUFF, BELT, BELT_ACC = 16, 17, 18, 19, 20, 21, 22
FIXED_BASE = 32
HAND_BONES = ('Wrist', 'Index', 'Middle', 'Ring', 'Pinky', 'Thumb')


def lin2srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def hexcol(col):
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(255 * lin2srgb(x)))) for x in col[:3])


SRC_COLORS = {}
for _g, _outs in (('men', OUTFITS['male'] + ['Suit']), ('women', OUTFITS['female'])):
    for _o in _outs:
        _d = json.load(open(f'{ROOT}{_g}/{_o}.gltf'))
        for _m in _d['materials']:
            SRC_COLORS[(_g, _o, _m['name'])] = tuple(_m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [0.8, 0.8, 0.8, 1]))

fixed_colors = []


def fixed_slot(h):
    if not isinstance(h, str):
        h = hexcol(h)
    if h not in fixed_colors:
        fixed_colors.append(h)
    assert FIXED_BASE + fixed_colors.index(h) < 64
    return FIXED_BASE + fixed_colors.index(h)


SLOT_MATS = {}


def slot_mat(n):
    if n not in SLOT_MATS:
        SLOT_MATS[n] = bpy.data.materials.new('S%02d' % n)
    return SLOT_MATS[n]


def set_face_slots(obj, slots):
    """slots: list (per polygon) of palette slot numbers -> S## materials."""
    me = obj.data
    used = sorted(set(slots))
    me.materials.clear()
    for s in used:
        me.materials.append(slot_mat(s))
    idx = {s: i for i, s in enumerate(used)}
    for p, s in zip(me.polygons, slots):
        p.material_index = idx[s]


def face_slot(obj, poly):
    return int(obj.material_slots[poly.material_index].material.name[1:3])


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

master = None
heads = {}      # (gender, outfit) -> head object (any kit)
parts = []      # [obj, kind, outfit]
for g_name, gkey in (('male', 'men'), ('female', 'women')):
    for outfit in OUTFITS[g_name] + (['Suit'] if g_name == 'male' else []):
        own = g_name == GENDER
        before = set(bpy.data.objects)
        acts_before = set(bpy.data.actions)
        bpy.ops.import_scene.gltf(filepath=f'{ROOT}{gkey}/{outfit}.gltf')
        new = [o for o in bpy.data.objects if o not in before]
        arm = [o for o in new if o.type == 'ARMATURE'][0]
        if master is None and own:
            master = arm
            master.name = 'HumanRig'
            master.data.name = 'HumanRig'
        else:
            for a in set(bpy.data.actions) - acts_before:
                bpy.data.actions.remove(a)
        for o in new:
            if o.type != 'MESH':
                continue
            kind = o.name.split('_')[-1].split('.')[0]
            if kind == 'Pants':
                kind = 'Legs'
            keep = kind == 'Head' or (own and kind in ('Body', 'Legs', 'Feet') and outfit in OUTFITS[GENDER])
            if not keep:
                bpy.data.objects.remove(o)
                continue
            o['src'] = (gkey, outfit)
            if kind == 'Head':
                heads[(g_name, outfit)] = o
            else:
                o.name = f'{kind}_{outfit}'
                o.data.name = o.name
                parts.append([o, kind, outfit])
        if arm is not master:
            # keep the meshes, drop the duplicate armature after rebinding
            pass
    # (armatures are rebound after the master exists)

# master is imported first for the own gender only if own gender came first;
# make sure we have it, then rebind every mesh to it and drop other rigs
if master is None:
    raise SystemExit('no master rig')
for o in list(bpy.data.objects):
    if o.type == 'MESH':
        mw = o.matrix_world.copy()
        o.parent = master
        o.matrix_world = mw
        for m in o.modifiers:
            if m.type == 'ARMATURE':
                m.object = master
for o in list(bpy.data.objects):
    if o.type == 'ARMATURE' and o is not master:
        bpy.data.objects.remove(o)

master.data.pose_position = 'REST'
bpy.context.view_layer.update()


# --- helpers ------------------------------------------------------------------
def select_only(obj):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


def matname(obj, poly):
    return obj.material_slots[poly.material_index].material.name.split('.')[0]


def wco(obj, v):
    return obj.matrix_world @ v.co


def extract(obj, pred, newname, delete=True):
    """Copy (or move) the faces where pred(poly) is true into a new object."""
    dup = obj.copy()
    dup.data = obj.data.copy()
    bpy.context.collection.objects.link(dup)
    dup.name = newname
    dup.data.name = newname
    bm = bmesh.new()
    bm.from_mesh(dup.data)
    bm.faces.ensure_lookup_table()
    keep = [pred(p) for p in dup.data.polygons]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep[f.index]], context='FACES')
    bm.to_mesh(dup.data)
    bm.free()
    if delete:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        rm = [f for f in bm.faces if keep[f.index]]
        bmesh.ops.delete(bm, geom=rm, context='FACES')
        bm.to_mesh(obj.data)
        bm.free()
    return dup


def centroid(obj, poly):
    return obj.matrix_world @ poly.center


def bbox(objs_or_pts):
    pts = objs_or_pts
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def obj_pts(obj):
    return [wco(obj, v) for v in obj.data.vertices]


def is_brow(c):
    # eyebrows sit just above the eyes on the front of the face
    return c.y < -0.13 and 1.69 < c.z < 1.728


def offset_along_normals(obj, d):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * d
    bm.to_mesh(obj.data)
    bm.free()


def apply_mod(obj, mod):
    select_only(obj)
    bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def solidify(obj, t, offset=1.0):
    m = obj.modifiers.new('sol', 'SOLIDIFY')
    m.thickness = t
    m.offset = offset
    m.use_rim = True
    apply_mod(obj, m)


def rigid_part(name, bm, bone, slots):
    """bmesh (world coords) -> skinned object weighted 100% to one bone."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    obj.parent = master
    obj.matrix_world = Matrix.Identity(4)
    vg = obj.vertex_groups.new(name=bone)
    vg.add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = master
    set_face_slots(obj, slots(obj) if callable(slots) else [slots] * len(me.polygons))
    return obj


def ellipsoid_dome(bm, c, r, cut_front, cut_back, segs=20, rings=12):
    """Ellipsoid around c with radii r, cut by a plane through the given front/back heights."""
    res = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    vs = res['verts']
    bmesh.ops.scale(bm, vec=r, verts=vs)
    bmesh.ops.translate(bm, vec=c, verts=vs)
    p_front = Vector((0, c.y - r.y, cut_front))
    p_back = Vector((0, c.y + r.y, cut_back))
    t = (p_back - p_front).normalized()
    n = t.cross(Vector((1, 0, 0)))
    if n.z < 0:
        n = -n
    geom = list(set(vs) | set(e for v in vs for e in v.link_edges) | set(f for v in vs for f in v.link_faces))
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=p_front, plane_no=n, clear_inner=True)
    return set(f for f in bm.faces if f.index == -1 or True) - set()


def box(bm, center, size, rot=None):
    res = bmesh.ops.create_cube(bm, size=1.0)
    vs = res['verts']
    bmesh.ops.scale(bm, vec=size, verts=vs)
    if rot is not None:
        bmesh.ops.rotate(bm, cent=Vector((0, 0, 0)), matrix=rot, verts=vs)
    bmesh.ops.translate(bm, vec=center, verts=vs)
    return set(f for v in vs for f in v.link_faces)


def cylinder(bm, center, radius, depth, segs=12, rot=None, caps=True):
    res = bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    vs = res['verts']
    if rot is not None:
        bmesh.ops.rotate(bm, cent=Vector((0, 0, 0)), matrix=rot, verts=vs)
    bmesh.ops.translate(bm, vec=center, verts=vs)
    return set(f for v in vs for f in v.link_faces)


def ring(bm, center, rx, ry, height, segs=20):
    res = bmesh.ops.create_cone(bm, cap_ends=False, segments=segs, radius1=1.0, radius2=1.0, depth=height)
    vs = res['verts']
    for v in vs:
        v.co.x *= rx
        v.co.y *= ry
    bmesh.ops.translate(bm, vec=center, verts=vs)
    return set(f for v in vs for f in v.link_faces)


def tag_faces(bm, faces, slot, layer):
    for f in faces:
        f[layer] = slot


def bm_slots_fn(layer_name='slot'):
    def fn(obj):
        return [obj.data.attributes[layer_name].data[i].value for i in range(len(obj.data.polygons))]
    return fn


def new_bm():
    bm = bmesh.new()
    lay = bm.faces.layers.int.new('slot')
    return bm, lay


# --- base head, brows, scalp, hair library --------------------------------------
H = {k: v for k, v in heads.items()}
base_src = H[(GENDER, 'Worker' if GENDER == 'male' else 'Adventurer')]
# male Worker head: Skin + Eyebrows(buzz shell incl. brows) + Worker_Yellow(hat) + Moustache + Eye
# female Adventurer head: Skin + Hair_Brown(short shell incl. brows) + Brown(eyes)
shell_mat = 'Eyebrows' if GENDER == 'male' else 'Hair_Brown'
eye_mat = 'Eye' if GENDER == 'male' else 'Brown'
base = base_src
scalp = extract(base, lambda p: matname(base, p) == shell_mat and not is_brow(centroid(base, p)), 'Scalp')
set_face_slots(scalp, [SCALP] * len(scalp.data.polygons))
offset_along_normals(scalp, 0.0015)
parts.append([scalp, 'Scalp', 'Scalp'])
eye_fixed = fixed_slot(SRC_COLORS[('men', 'Worker', 'Eye')] if GENDER == 'male' else SRC_COLORS[('women', 'Adventurer', 'Brown')])
for p in list(base.data.polygons):
    pass
# hard hat of this body type (from its own Worker head)
own_worker_head = H[(GENDER, 'Worker')]
hat = extract(own_worker_head, lambda p: matname(own_worker_head, p) == 'Worker_Yellow', 'Hat_hard_hat', delete=False)
set_face_slots(hat, [HEADWEAR] * len(hat.data.polygons))
parts.append([hat, 'Hat', 'hard_hat'])
moustache_src = H[('male', 'Worker')]
must_pts = [wco(moustache_src, moustache_src.data.vertices[i]) for p in moustache_src.data.polygons if matname(moustache_src, p) == 'Moustache' for i in p.vertices]
must_raw = extract(moustache_src, lambda p: matname(moustache_src, p) == 'Moustache', 'must_raw', delete=False)
# remove everything that is not skin / eyes / brows from the base head (hard hat, moustache)
def base_keep(p):
    n = matname(base, p)
    return n in ('Skin', eye_mat) or (n == shell_mat and is_brow(centroid(base, p)))
_junk = extract(base, lambda p: not base_keep(p), 'junk')
bpy.data.objects.remove(_junk)
set_face_slots(base, [SKIN if matname(base, p) == 'Skin' else (eye_fixed if matname(base, p) == eye_mat else BROWS) for p in base.data.polygons])
base.name = 'Head_Base'
base.data.name = 'Head_Base'
parts.append([base, 'Head', 'Base'])


# landmarks of this body's head
skin_pts = [wco(base, base.data.vertices[i]) for p in base.data.polygons if face_slot(base, p) == SKIN for i in p.vertices]
eye_pts = [wco(base, base.data.vertices[i]) for p in base.data.polygons if face_slot(base, p) == eye_fixed for i in p.vertices]
EYE_Z = sum(p.z for p in eye_pts) / len(eye_pts)
front_pts = [p for p in skin_pts if p.y < -0.12]
CHIN_Z = min(p.z for p in front_pts)
smn, smx = bbox(obj_pts(scalp))
HC = Vector((0.0, (smn.y + smx.y) / 2, EYE_Z))
HR = Vector((max(abs(smn.x), smx.x), (smx.y - smn.y) / 2, smx.z - EYE_Z))
print('LANDMARKS', GENDER, 'eyeZ', round(EYE_Z, 4), 'chinZ', round(CHIN_Z, 4), 'HC', HC, 'HR', HR)

HAIR_SRC = {
    # style: (gender, outfit, material)
    'slick': ('male', 'Suit', 'Hair'),
    'curly': ('male', 'Casual_2', 'Hair'),
    'long': ('male', 'Casual_Hoodie', 'Hair'),
    'mohawk': ('male', 'Punk', 'Red'),
    'ponytail': ('female', 'Worker', 'DarkBrown'),
    'bob': ('female', 'Casual', 'Hair_Blond'),
}
for style, (g, o, m) in HAIR_SRC.items():
    src = H[(g, o)]
    def hair_face(p, src=src, m=m):
        c = centroid(src, p)
        # the punk kit's 'Red' also holds a chin beard: keep only real hair
        return matname(src, p) == m and not is_brow(c) and not (c.z < 1.665 and c.y < -0.1)
    hp = extract(src, hair_face, f'Hair_{style}', delete=False)
    set_face_slots(hp, [HAIR] * len(hp.data.polygons))
    parts.append([hp, 'Hair', style])

# cowboy hat (male Farmer head: Beige crown/brim + Red band)
farmer = H[('male', 'Farmer')]
cow = extract(farmer, lambda p: matname(farmer, p) in ('Beige', 'Red'), 'Hat_cowboy', delete=False)
set_face_slots(cow, [HEADWEAR if matname(farmer, p) == 'Beige' else HEADWEAR_ACC for p in farmer.data.polygons if matname(farmer, p) in ('Beige', 'Red')])
parts.append([cow, 'Hat', 'cowboy'])

# --- facial hair, generated from this body's own face ----------------------------
MALE_EYE_Z = 1.6965
MOUTH_Z = EYE_Z - (MALE_EYE_Z - min(p.z for p in must_pts))  # bottom of the moustache


def front_y_at(z, xw=0.03):
    pts = [p for p in skin_pts if abs(p.z - z) < 0.015 and abs(p.x) < xw]
    return min(p.y for p in pts)


def beard_region(p, top_drop=0.03):
    c = centroid(base, p)
    return (face_slot(base, p) == SKIN and c.z < EYE_Z - top_drop and c.z > CHIN_Z - 0.012
            and c.y < HC.y - 0.01)


def facial_from_region(name, pred, thickness, slot, push=None, subdiv=0):
    f = extract(base, pred, name, delete=False)
    if subdiv:
        select_only(f)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.subdivide(number_cuts=subdiv, smoothness=0.6)
        bpy.ops.object.mode_set(mode='OBJECT')
    offset_along_normals(f, 0.0012)
    if push:
        for v in f.data.vertices:
            v.co = push(v.co)
    if thickness:
        solidify(f, thickness, 1.0)
    set_face_slots(f, [slot] * len(f.data.polygons))
    return f


stub = facial_from_region('Facial_stubble', lambda p: beard_region(p, 0.06), 0, STUBBLE)
parts.append([stub, 'Facial', 'stubble'])
sb = facial_from_region('Facial_short_beard', lambda p: beard_region(p, 0.055), 0.008, FACIAL, subdiv=1)
parts.append([sb, 'Facial', 'short_beard'])


def full_push(co):
    w = co  # world == local for these (identity under master in rest)
    k = max(0.0, (CHIN_Z + 0.05) - w.z) / 0.05
    return Vector((w.x * (1 - 0.15 * k), w.y - 0.012 * k, w.z - 0.045 * k))


fb = facial_from_region('Facial_full_beard', lambda p: beard_region(p, 0.05), 0.012, FACIAL, push=full_push, subdiv=1)
parts.append([fb, 'Facial', 'full_beard'])

# mustache: the male Worker moustache, moved onto this face
dz = EYE_Z - MALE_EYE_Z
fy = front_y_at(MOUTH_Z + 0.01)
must = must_raw
must.name = "Facial_mustache"; must.data.name = "Facial_mustache"
mfy = min(p.y for p in must_pts)
for v in must.data.vertices:
    v.co.z += dz
    v.co.y += (fy - 0.006) - mfy
set_face_slots(must, [FACIAL] * len(must.data.polygons))
parts.append([must, 'Facial', 'mustache'])


def chin_region(p):
    c = centroid(base, p)
    return (face_slot(base, p) == SKIN and abs(c.x) < 0.036 and c.z < MOUTH_Z - 0.008
            and c.z > CHIN_Z - 0.01 and c.y < -0.11)


gt = facial_from_region('Facial_goatee_chin', chin_region, 0.01, FACIAL, subdiv=1)
gm = must.copy()
gm.data = must.data.copy()
bpy.context.collection.objects.link(gm)
select_only(gt)
gm.select_set(True)
bpy.ops.object.join()
gt.name = 'Facial_goatee'
gt.data.name = 'Facial_goatee'
parts.append([gt, 'Facial', 'goatee'])

# --- headwear ------------------------------------------------------------------
def head_dome(bm, scale, cut_front, cut_back):
    before = set(bm.faces)
    ellipsoid_dome(bm, HC + Vector((0, 0.005, 0)), Vector((HR.x * scale, HR.y * scale * 1.04, HR.z * scale)), cut_front, cut_back)
    return [f for f in bm.faces if f not in before]


def half_disc(bm, center, rx, ry, tilt_deg, segs=12):
    """Front half of an ellipse (towards -Y), tilted about X, as a fan."""
    rot = Matrix.Rotation(math.radians(tilt_deg), 3, 'X')
    c = bm.verts.new(center)
    pts = []
    for i in range(segs + 1):
        a = -math.pi / 2 + math.pi * i / segs
        p = Vector((rx * math.sin(a), -ry * math.cos(a), 0))
        pts.append(bm.verts.new(center + rot @ p))
    faces = set()
    for i in range(segs):
        faces.add(bm.faces.new((c, pts[i + 1], pts[i])))
    return faces


def arc_strip(bm, pt, a0, a1, segs, w0, w1):
    """Quad strip: pt(a, w) -> Vector for a in [a0,a1], w in {w0, w1}."""
    rows = []
    for i in range(segs + 1):
        a = a0 + (a1 - a0) * i / segs
        rows.append((bm.verts.new(pt(a, w0)), bm.verts.new(pt(a, w1))))
    faces = set()
    for i in range(segs):
        faces.add(bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1])))
    return faces


def finish(bm, lay, name, bone, kind, style):
    for f in bm.faces:
        if f[lay] == 0 and kind in ('Hat',):
            pass
    obj = rigid_part(name, bm, bone, bm_slots_layer(bm, lay))
    parts.append([obj, kind, style])
    return obj


def bm_slots_layer(bm, lay):
    vals = [f[lay] for f in bm.faces]
    return vals


def build(name, bone, kind, style, fn):
    bm, lay = new_bm()
    fn(bm, lay)
    slots = [f[lay] for f in bm.faces]
    obj = rigid_part(name, bm, bone, lambda o: slots)
    parts.append([obj, kind, style])
    return obj


FRONT_CUT = EYE_Z + 0.05
TOP_Z = HC.z + HR.z


def trucker(bm, lay):
    dome = head_dome(bm, 1.18, FRONT_CUT + 0.008, EYE_Z + 0.025)
    for f in dome:
        c = f.calc_center_median()
        f[lay] = HEADWEAR_ACC if c.y < HC.y - HR.y * 0.45 and c.z > FRONT_CUT + 0.012 else HEADWEAR
    tag_faces(bm, half_disc(bm, Vector((0, HC.y - HR.y * 1.02, FRONT_CUT + 0.006)), HR.x * 1.0, HR.y * 0.82, 6), HEADWEAR, lay)
    tag_faces(bm, cylinder(bm, Vector((0, HC.y + 0.004, TOP_Z + HR.z * 0.13)), 0.011, 0.008, 8), HEADWEAR, lay)


def beanie(bm, lay):
    dome = head_dome(bm, 1.17, EYE_Z + 0.042, EYE_Z + 0.03)
    for f in dome:
        f[lay] = HEADWEAR
    # rolled cuff
    tag_faces(bm, ring(bm, Vector((HC.x, HC.y, EYE_Z + 0.055)), HR.x * 1.2, HR.y * 1.17, 0.034), HEADWEAR_ACC, lay)
    # top
    tag_faces(bm, cylinder(bm, Vector((0, HC.y, TOP_Z + HR.z * 0.12)), 0.016, 0.012, 8), HEADWEAR_ACC, lay)


def bandana(bm, lay):
    dome = head_dome(bm, 1.15, EYE_Z + 0.05, EYE_Z - 0.03)
    for f in dome:
        f[lay] = HEADWEAR
    by = HC.y + HR.y * 1.08
    tag_faces(bm, box(bm, Vector((0, by + 0.005, EYE_Z - 0.02)), Vector((0.035, 0.022, 0.03))), HEADWEAR_ACC, lay)
    tag_faces(bm, box(bm, Vector((0.012, by + 0.012, EYE_Z - 0.065)), Vector((0.022, 0.006, 0.07)), Matrix.Rotation(0.25, 3, 'Y')), HEADWEAR_ACC, lay)
    tag_faces(bm, box(bm, Vector((-0.012, by + 0.012, EYE_Z - 0.06)), Vector((0.022, 0.006, 0.06)), Matrix.Rotation(-0.3, 3, 'Y')), HEADWEAR_ACC, lay)


def welding_cap(bm, lay):
    dome = head_dome(bm, 1.16, EYE_Z + 0.048, EYE_Z + 0.0)
    for f in dome:
        c = f.calc_center_median()
        # paneled print: alternate panels around the crown
        ang = math.atan2(c.x, c.y - HC.y)
        f[lay] = HEADWEAR if int((ang + math.pi) / (math.pi / 4)) % 2 == 0 else HEADWEAR_ACC
    tag_faces(bm, half_disc(bm, Vector((0, HC.y - HR.y * 1.06, EYE_Z + 0.05)), HR.x * 0.7, HR.y * 0.4, -55), HEADWEAR, lay)


build('Hat_trucker_cap', 'Head', 'Hat', 'trucker_cap', trucker)
build('Hat_beanie', 'Head', 'Hat', 'beanie', beanie)
build('Hat_bandana', 'Head', 'Hat', 'bandana', bandana)
build('Hat_welding_cap', 'Head', 'Hat', 'welding_cap', welding_cap)

# --- eyewear / earmuffs ---------------------------------------------------------
GLASS_Z = EYE_Z + 0.004
GLASS_FRONT = front_y_at(EYE_Z, 0.07) - 0.014
DARK = fixed_slot('#1b1c1e')
GOGGLE_GLASS = fixed_slot('#1e3a2b')


def safety_glasses(bm, lay):
    rx, cy = HR.x * 1.1, HC.y
    ry = cy - GLASS_FRONT
    A = math.radians(64)
    lens = lambda a, z: Vector((rx * math.sin(a), cy - ry * math.cos(a), z))
    tag_faces(bm, arc_strip(bm, lens, -A, A, 16, GLASS_Z - 0.019, GLASS_Z + 0.015), LENS, lay)
    frame = lambda a, z: Vector((rx * 1.02 * math.sin(a), cy - ry * 1.02 * math.cos(a), z))
    tag_faces(bm, arc_strip(bm, frame, -A, A, 16, GLASS_Z + 0.013, GLASS_Z + 0.021), EYEWEAR_FRAME, lay)
    for s in (-1, 1):
        a = lens(s * A, GLASS_Z + 0.012)
        b = Vector((s * (HR.x + 0.008), HC.y + HR.y * 0.35, GLASS_Z - 0.004))
        mid = (a + b) / 2
        ln = (b - a).length
        rot = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_matrix()
        tag_faces(bm, box(bm, mid, Vector((0.006, ln, 0.008)), rot), EYEWEAR_FRAME, lay)


def welding_goggles(bm, lay):
    z = EYE_Z + 0.072
    fy = front_y_at(z - 0.01, 0.05)
    # strap around the head
    tag_faces(bm, ring(bm, Vector((0, HC.y, z)), HR.x * 1.1, HR.y * 1.1, 0.016), DARK, lay)
    tilt = Matrix.Rotation(math.radians(90 - 35), 3, 'X')
    for s in (-1, 1):
        c = Vector((s * 0.036, fy - 0.014, z + 0.006))
        faces = cylinder(bm, c, 0.024, 0.024, 12, tilt)
        for f in faces:
            n = f.normal
            f[lay] = GOGGLE_GLASS if abs(n.y) > 0.5 and len(f.verts) > 4 else DARK
    tag_faces(bm, box(bm, Vector((0, fy - 0.012, z + 0.005)), Vector((0.03, 0.012, 0.01))), DARK, lay)


def earmuffs(bm, lay):
    ez = EYE_Z - 0.018
    ey = HC.y + 0.012
    side_x = max(abs(p.x) for p in skin_pts if abs(p.z - ez) < 0.02) + 0.014
    rot = Matrix.Rotation(math.radians(90), 3, 'Y')
    for s in (-1, 1):
        tag_faces(bm, cylinder(bm, Vector((s * side_x, ey, ez)), 0.037, 0.032, 14, rot), EARMUFF, lay)
    # headband over the top
    top = TOP_Z + 0.016
    band = lambda a, y: Vector(((side_x + 0.004) * math.sin(a), y, ez + 0.02 + (top - ez - 0.02) * math.cos(a)))
    tag_faces(bm, arc_strip(bm, band, -math.pi / 2, math.pi / 2, 18, ey - 0.011, ey + 0.011), DARK, lay)


build('Eyes_safety_glasses', 'Head', 'Eyes', 'safety_glasses', safety_glasses)
build('Eyes_welding_goggles', 'Head', 'Eyes', 'welding_goggles', welding_goggles)
build('Ear_Muffs', 'Head', 'Ears', 'earmuffs', earmuffs)

# --- tool belt -------------------------------------------------------------------
legs_w = [p for p in parts if p[1] == 'Legs' and p[2] == 'Worker'][0][0]
lp = obj_pts(legs_w)
LEG_TOP = max(p.z for p in lp)
band = [p for p in lp if LEG_TOP - 0.11 < p.z < LEG_TOP - 0.03 and abs(p.x) < 0.3]
bmn, bmx = bbox(band)
BELT_Z = LEG_TOP - 0.07
BC = Vector(((bmn.x + bmx.x) / 2, (bmn.y + bmx.y) / 2, BELT_Z))
BR = Vector(((bmx.x - bmn.x) / 2 * 1.08, (bmx.y - bmn.y) / 2 * 1.12, 0))
METAL = fixed_slot('#8d9196')


def tool_belt(bm, lay):
    tag_faces(bm, ring(bm, BC, BR.x, BR.y, 0.05, 22), BELT, lay)
    tag_faces(bm, box(bm, Vector((BC.x, BC.y - BR.y - 0.004, BELT_Z)), Vector((0.05, 0.012, 0.045))), METAL, lay)
    for s in (-1, 1):
        tag_faces(bm, box(bm, Vector((s * (BR.x + 0.012), BC.y - BR.y * 0.25, BELT_Z - 0.05)), Vector((0.04, 0.1, 0.11))), BELT_ACC, lay)
        tag_faces(bm, box(bm, Vector((s * (BR.x + 0.03), BC.y - BR.y * 0.25, BELT_Z - 0.02)), Vector((0.012, 0.08, 0.05))), BELT, lay)
    # hammer hanging at the right hip and a tape measure on the left
    tag_faces(bm, cylinder(bm, Vector((BR.x + 0.01, BC.y + BR.y * 0.45, BELT_Z - 0.1)), 0.011, 0.2, 8), BELT, lay)
    tag_faces(bm, box(bm, Vector((BR.x + 0.01, BC.y + BR.y * 0.45, BELT_Z + 0.005)), Vector((0.03, 0.1, 0.025))), METAL, lay)
    tag_faces(bm, box(bm, Vector((-BR.x - 0.018, BC.y + BR.y * 0.4, BELT_Z - 0.03)), Vector((0.035, 0.06, 0.06))), fixed_slot('#e0b400'), lay)


build('Belt_Tool', 'Hips', 'Belt', 'tool', tool_belt)
print('BELT', LEG_TOP, BC, BR)

# --- body / legs / feet slot mapping, separate hi-vis vest -----------------------
def material_slots_body(obj, kind, outfit):
    gkey = 'men' if GENDER == 'male' else 'women'
    me = obj.data
    counts = {}
    for p in me.polygons:
        counts[p.material_index] = counts.get(p.material_index, 0) + 1
    mats = []
    for i, s in enumerate(obj.material_slots):
        if i not in counts:
            continue
        nm = s.material.name.split('.')[0]
        col = SRC_COLORS[(gkey, outfit, nm)]
        mats.append((i, nm, col, counts[i]))
    out, defaults = {}, {}

    def dyn(i, slot, col):
        out[i] = slot
        defaults.setdefault(slot, hexcol(col))
    rest = []
    for i, nm, col, n in mats:
        if nm == 'Skin':
            dyn(i, SKIN, col)
        elif nm == 'Skin_Darker':
            dyn(i, SKIN_SHADE, col)
        elif kind == 'Body' and nm == 'Worker_Vest':
            dyn(i, VEST, col)
        elif kind == 'Body' and nm == 'Worker_Yellow':
            dyn(i, VEST_STRIPE, col)
        else:
            rest.append((i, nm, col, n))
    rest.sort(key=lambda t: -t[3])
    order = {'Body': [SHIRT, TOP_ACC], 'Legs': [PANTS, PANTS_ACC], 'Feet': [SHOES, SHOE_ACC]}[kind]
    k = 0
    for i, nm, col, n in rest:
        if nm == 'Worker_Yellow':
            out[i] = fixed_slot(hexcol(col))
        elif k < len(order):
            dyn(i, order[k], col)
            k += 1
        else:
            out[i] = fixed_slot(hexcol(col))
    return out, defaults


meta_defaults = {}
for p in list(parts):
    o, kind, outfit = p
    if kind not in ('Body', 'Legs', 'Feet'):
        continue
    slots, defaults = material_slots_body(o, kind, outfit)
    me = o.data
    hand_groups = {vg.index for vg in o.vertex_groups if vg.name.startswith(HAND_BONES)}
    per_face = []
    for poly in me.polygons:
        slot = slots.get(poly.material_index, SKIN)
        if kind == 'Body' and slot == SKIN and hand_groups:
            hw = 0.0
            for vi in poly.vertices:
                hw += sum(g.weight for g in me.vertices[vi].groups if g.group in hand_groups)
            if hw / len(poly.vertices) >= 0.5:
                slot = GLOVES
        per_face.append(slot)
    set_face_slots(o, per_face)
    meta_defaults[o.name] = {str(k): v for k, v in sorted(defaults.items())}

worker_body = [p for p in parts if p[1] == 'Body' and p[2] == 'Worker'][0][0]
vest = extract(worker_body, lambda p: face_slot(worker_body, p) in (VEST, VEST_STRIPE), 'Vest_HiVis', delete=False)
offset_along_normals(vest, 0.007)
parts.append([vest, 'Vest', 'hivis'])

# drop the source heads
for o in set(H.values()):
    if o is not base and o.name in bpy.data.objects:
        bpy.data.objects.remove(o)

# --- LOD copies ------------------------------------------------------------------
def tri_count(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


for p in list(parts):
    o = p[0]
    if tri_count(o) < LOD_MIN_TRIS:
        continue
    lod = o.copy()
    lod.data = o.data.copy()
    lod.name = o.name + '_lod1'
    lod.data.name = lod.name
    bpy.context.collection.objects.link(lod)
    dec = lod.modifiers.new('dec', 'DECIMATE')
    dec.ratio = LOD_RATIO if p[1] not in ('Hat', 'Eyes', 'Ears', 'Belt', 'Facial') else 0.75
    apply_mod(lod, dec)
    parts.append([lod, p[1], p[2], 'lod1'])

# --- palette UVs + single material -------------------------------------------------
palette_mat = bpy.data.materials.new('Palette')
palette_mat.use_nodes = True
bsdf = palette_mat.node_tree.nodes['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.85
bsdf.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)

meta_parts = {}
for p in parts:
    o, kind = p[0], p[1]
    lod = len(p) > 3
    base_name = o.name.replace('_lod1', '')
    me = o.data
    slots = [face_slot(o, poly) for poly in me.polygons]
    for uvl in list(me.uv_layers):
        me.uv_layers.remove(uvl)
    uv = me.uv_layers.new(name='UVMap')
    for poly, slot in zip(me.polygons, slots):
        u = (slot + 0.5) / 64.0
        for li in poly.loop_indices:
            uv.data[li].uv = (u, 0.5)
    me.materials.clear()
    me.materials.append(palette_mat)
    for poly in me.polygons:
        poly.material_index = 0
    for a in list(me.attributes):
        if a.name == 'slot':
            me.attributes.remove(a)
    entry = meta_parts.setdefault(base_name, {'kind': kind.lower(), 'style': p[2], 'defaults': meta_defaults.get(base_name, {}), 'tris': 0, 'trisLow': 0})
    if lod:
        entry['trisLow'] = tri_count(o)
    else:
        entry['tris'] = tri_count(o)
for e in meta_parts.values():
    if not e['trisLow']:
        e['trisLow'] = e['tris']

# --- clips ----------------------------------------------------------------------
master.data.pose_position = 'POSE'
for a in list(bpy.data.actions):
    base = a.name.split('.')[0].replace('_CharacterArmature', '')
    if base in KEEP_CLIPS and base in [b.name for b in bpy.data.actions if b is not a]:
        bpy.data.actions.remove(a)
        continue
    if base in KEEP_CLIPS:
        a.name = base
    else:
        bpy.data.actions.remove(a)
if master.animation_data is None:
    master.animation_data_create()
for t in list(master.animation_data.nla_tracks):
    master.animation_data.nla_tracks.remove(t)

pbs = master.pose.bones
for pb in pbs:
    pb.rotation_mode = 'QUATERNION'

def eval_pose(action, frame):
    master.animation_data.action = action
    scene.frame_set(int(frame))
    bpy.context.view_layer.update()

def rot_world(name, axis, deg):
    pb = pbs[name]
    M = pb.matrix.copy()
    h = M.to_translation()
    R = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h)
    pb.matrix = R @ M
    bpy.context.view_layer.update()

def set_local_from(snapshot, names):
    for n in names:
        pbs[n].rotation_quaternion = snapshot[n]
    bpy.context.view_layer.update()

def snapshot():
    return {pb.name: pb.rotation_quaternion.copy() for pb in pbs}

def bake(name, base, frames, fps_len, posefn):
    """Evaluate base action per frame, let posefn tweak the pose, store, write a new action."""
    stored = []
    for i, f in enumerate(frames):
        eval_pose(base, f)
        posefn(i / max(1, len(frames) - 1), f)
        stored.append({pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in pbs})
    act = bpy.data.actions.new(name)
    master.animation_data.action = act
    for i, pose in enumerate(stored):
        fr = 1 + i * fps_len
        for pb in pbs:
            loc, q = pose[pb.name]
            pb.location = loc
            pb.rotation_quaternion = q
            pb.keyframe_insert('location', frame=fr, group=pb.name)
            pb.keyframe_insert('rotation_quaternion', frame=fr, group=pb.name)
    act.use_fake_user = True
    return act

A = bpy.data.actions
idle_n = A['Idle_Neutral']
walk = A['Walk']
f0 = int(idle_n.frame_range[0])

# Reference: relaxed arms-down pose (Idle_Neutral first frame)
eval_pose(idle_n, f0)
REF = snapshot()
ARM_BONES = [n for n in REF if n.startswith(('Shoulder', 'UpperArm', 'LowerArm', 'Wrist', 'Index', 'Middle', 'Ring', 'Pinky', 'Thumb'))]
X = Vector((1, 0, 0)); Y = Vector((0, 1, 0)); Z = Vector((0, 0, 1))

def seated(t, f):
    # thighs forward, shins down, hands forward on the wheel
    for side, s in (('L', 1), ('R', -1)):
        rot_world('UpperLeg.' + side, X, -88)
        rot_world('LowerLeg.' + side, X, 78)
        rot_world('Foot.' + side, X, 8)
    set_local_from(REF, ARM_BONES)
    for side, s in (('L', 1), ('R', -1)):
        rot_world('UpperArm.' + side, X, -42)
        rot_world('UpperArm.' + side, Y, s * -10)
        rot_world('LowerArm.' + side, X, -38)
    rot_world('Head', X, 2 * math.sin(t * 2 * math.pi))

n_idle = int(idle_n.frame_range[1] - idle_n.frame_range[0])
bake('Sit', idle_n, [f0 + i * n_idle / 8 for i in range(9)], 6, seated)

def talking(t, f):
    w = 2 * math.pi * t
    rot_world('UpperArm.R', X, -24 - 14 * math.sin(w * 2))
    rot_world('LowerArm.R', X, -40 - 22 * math.sin(w * 2 + 0.8))
    rot_world('UpperArm.R', Z, 10 * math.sin(w))
    rot_world('UpperArm.L', X, -12 - 8 * math.sin(w * 2 + 2.0))
    rot_world('LowerArm.L', X, -26 - 10 * math.sin(w * 2 + 2.6))
    rot_world('Head', X, 5 * math.sin(w * 3))
    rot_world('Head', Z, 6 * math.sin(w))

bake('Talk', idle_n, [f0 + i * n_idle / 16 for i in range(17)], 5, talking)

def carry(t, f):
    set_local_from(REF, ARM_BONES)
    for side, s in (('L', 1), ('R', -1)):
        rot_world('UpperArm.' + side, X, -58)
        rot_world('UpperArm.' + side, Y, s * 12)
        rot_world('LowerArm.' + side, X, -32)
        rot_world('LowerArm.' + side, Y, s * 22)

bake('CarryIdle', idle_n, [f0 + i * n_idle / 8 for i in range(9)], 6, carry)
wf0, wf1 = walk.frame_range
bake('CarryWalk', walk, [wf0 + i * (wf1 - wf0) / 20 for i in range(21)], (wf1 - wf0) / 20, carry)

# Idle_Neutral was only the authoring base for Sit/Talk/Carry: not shipped
bpy.data.actions.remove(A['Idle_Neutral'])
# Push every action into its own NLA strip so the exporter writes them all
master.animation_data.action = None
for pb in pbs:
    pb.location = (0, 0, 0)
    pb.rotation_quaternion = (1, 0, 0, 0)
for a in bpy.data.actions:
    tr = master.animation_data.nla_tracks.new()
    tr.name = a.name
    tr.strips.new(a.name, int(a.frame_range[0]), a)
    tr.mute = True
master.data.pose_position = 'REST'
bpy.context.view_layer.update()
master.data.pose_position = 'POSE'

os.makedirs(OUT, exist_ok=True)
glb = f'{OUT}/human_{GENDER}_raw.glb'
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/human_{GENDER}.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(
    filepath=glb, export_format='GLB', use_selection=False,
    export_animations=True, export_animation_mode='NLA_TRACKS',
    export_force_sampling=True, export_frame_step=2,
    export_optimize_animation_size=True, export_anim_single_armature=True,
    export_def_bones=False, export_skins=True, export_all_influences=False,
    export_morph=False, export_yup=True, export_apply=False,
    export_texcoords=True, export_normals=True, export_materials='EXPORT',
)
json.dump({'gender': GENDER, 'parts': meta_parts, 'fixed': fixed_colors,
           'landmarks': {'eyeZ': EYE_Z, 'chinZ': CHIN_Z, 'beltZ': BELT_Z},
           'clips': sorted(a.name for a in bpy.data.actions)}, open(f'{OUT}/human_{GENDER}_meta.json', 'w'), indent=1)
print('BUILD_OK', GENDER, glb, len(meta_parts), 'parts')
