"""Render head/body close-ups of part combos from the built .blend for a visual check.
blender -b out/human_<g>.blend --python render_check.py -- <gender> <outdir>
"""
import bpy, sys, json, math, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
G, OUTD = argv[0], argv[1]
os.makedirs(OUTD, exist_ok=True)
meta = json.load(open(f'/workspace/scrapyard/blender/out/human_{G}_meta.json'))
pal = {0: '#c68642', 1: '#3e2a1c', 2: '#3e2a1c', 3: '#9a9384', 4: '#f97316', 5: '#2e4761', 6: '#3d3f42', 7: '#facc15',
       8: '#c2a067', 9: '#555555', 10: '#222222', 11: '#444444', 12: '#a86d36', 13: '#2e1f15', 14: '#3e2a1c', 15: '#7a5a3c',
       16: '#e8e8e8', 17: '#e9e5dc', 18: '#1b1c1e', 19: '#9fb4c2', 20: '#dc2626', 21: '#6b4a2b', 22: '#8a6a45'}
for i, c in enumerate(meta['fixed']):
    pal[32 + i] = c
img = bpy.data.images.new('pal', 64, 1)
px = []
for i in range(64):
    h = pal.get(i, '#ff00ff').lstrip('#')
    rgb = [int(h[k:k + 2], 16) / 255 for k in (0, 2, 4)]
    rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    px += rgb + [1]
img.pixels = px
mat = bpy.data.materials['Palette']
nt = mat.node_tree
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = img
tex.interpolation = 'Closest'
nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 12
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 2
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.6, 0.68, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sd = bpy.data.lights.new('sun', 'SUN'); sd.energy = 3.5
so = bpy.data.objects.new('sun', sd); sc.collection.objects.link(so); so.rotation_euler = Euler((math.radians(50), 0, math.radians(30)))
sc.render.resolution_x = 360
sc.render.resolution_y = 360
sc.render.film_transparent = False
cam_d = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cam_d)
sc.collection.objects.link(cam)
sc.camera = cam

rig = bpy.data.objects['HumanRig']
rig.data.pose_position = 'POSE'
act = bpy.data.actions.get('Idle_Neutral')
rig.animation_data.action = act
sc.frame_set(int(act.frame_range[0]))

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
COMBOS = [
    ('bald_stubble', ['Scalp', 'Facial_stubble'], {2: pal[0]}),
    ('buzz_mustache', ['Scalp', 'Facial_mustache'], {}),
    ('slick_goatee', ['Scalp', 'Hair_slick', 'Facial_goatee'], {}),
    ('curly_shortbeard', ['Scalp', 'Hair_curly', 'Facial_short_beard'], {}),
    ('long_fullbeard', ['Scalp', 'Hair_long', 'Facial_full_beard'], {}),
    ('ponytail', ['Scalp', 'Hair_ponytail'], {}),
    ('bob', ['Scalp', 'Hair_bob'], {}),
    ('mohawk', ['Scalp', 'Hair_mohawk'], {}),
    ('trucker_glasses', ['Scalp', 'Hat_trucker_cap', 'Eyes_safety_glasses'], {}),
    ('beanie_muffs', ['Scalp', 'Hat_beanie', 'Ear_Muffs'], {}),
    ('bandana_goggles', ['Scalp', 'Hat_bandana', 'Eyes_welding_goggles'], {}),
    ('weldcap', ['Scalp', 'Hat_welding_cap', 'Facial_full_beard'], {}),
    ('hardhat_muffs_glasses', ['Scalp', 'Hat_hard_hat', 'Ear_Muffs', 'Eyes_safety_glasses'], {}),
    ('cowboy', ['Scalp', 'Hat_cowboy', 'Facial_mustache'], {}),
]
BODY = ['Body_Worker', 'Legs_Worker', 'Feet_Worker']


def show(names):
    for o in meshes:
        o.hide_render = o.name not in names


def shoot(name, target, dist, h, az):
    a = math.radians(az)
    cam.location = target + Vector((math.sin(a) * dist, -math.cos(a) * dist, h))
    d = target - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUTD}/{name}.png'
    bpy.ops.render.render(write_still=True)


head = Vector((0, -0.05, 1.70))
for name, ps, _ in COMBOS:
    show(['Head_Base'] + BODY + ps)
    shoot(name + '_a', head, 0.62, 0.05, 35)
    shoot(name + '_b', head, 0.62, 0.02, 150)
show(['Head_Base', 'Scalp', 'Body_Worker', 'Legs_Worker', 'Feet_Worker', 'Belt_Tool', 'Hat_hard_hat', 'Facial_short_beard'])
shoot('body_worker_belt', Vector((0, 0, 0.95)), 2.6, 0.2, 30)
show(['Head_Base', 'Scalp', 'Hair_curly', 'Body_' + ('Casual_2' if G == 'male' else 'Casual'), 'Vest_HiVis', 'Legs_Worker', 'Feet_Worker', 'Belt_Tool'])
shoot('body_vest_over_tshirt', Vector((0, 0, 0.95)), 2.6, 0.2, 20)
print('RENDER_OK')
