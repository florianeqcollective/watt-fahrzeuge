import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
import mathutils
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
names = args[0].split(",") if args else ["c_house_a"]
outname = args[1] if len(args) > 1 else "shot.png"
for c in bpy.context.view_layer.layer_collection.children: c.exclude = True
V = bpy.data.collections.new("Shot"); bpy.context.scene.collection.children.link(V)
g = prim("plane", scale=(200,200,1), m=mat("Wiese",(0.3,0.48,0.2),0.9)); link(g, V); white_ao(g)
x = 0; objs = []
for n in names:
    src = bpy.data.objects[n]; o = src.copy(); V.objects.link(o)
    s = 12 if src.dimensions.z <= 1.01 else 1
    o.scale = (s,s,s); w = src.dimensions.x * s
    o.location = (x + w/2, 0, 0); x += w + 2; objs.append(o)
# Vorschau: AO-Farbschicht multiplizieren, Blattkarten mit Blattbild (gemalt) statt weiss
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; b = next((n for n in nt.nodes if n.type=="BSDF_PRINCIPLED"), None)
    if not b or any(n.type=="VERTEX_COLOR" for n in nt.nodes): continue
    if b.inputs["Base Color"].is_linked: continue
    col = tuple(b.inputs["Base Color"].default_value)
    vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "AO"
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1.0; mix.inputs[6].default_value = col
    nt.links.new(vc.outputs["Color"], mix.inputs[7]); nt.links.new(mix.outputs[2], b.inputs["Base Color"])
for nm, c in (("Blattkarte",(0.25,0.45,0.12)),("Nadelkarte",(0.1,0.25,0.12))):
    m = bpy.data.materials.get(nm)
    if m:
        b = next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
        for l in list(b.inputs["Base Color"].links): m.node_tree.links.remove(l)
        b.inputs["Base Color"].default_value = (*c, 1)
        tex = m.node_tree.nodes.new("ShaderNodeTexNoise"); tex.inputs["Scale"].default_value = 14
        mr = m.node_tree.nodes.new("ShaderNodeMath"); mr.operation = "GREATER_THAN"; mr.inputs[1].default_value = 0.47
        m.node_tree.links.new(tex.outputs["Fac"], mr.inputs[0]); m.node_tree.links.new(mr.outputs[0], b.inputs["Alpha"])
        try: m.blend_method = "CLIP"
        except Exception: pass
sun = bpy.data.lights.new("S","SUN"); sun.energy = 3.5; so = bpy.data.objects.new("S", sun); so.rotation_euler = (math.radians(50),0,math.radians(-140)); V.objects.link(so)
w = bpy.context.scene.world or bpy.data.worlds.new("W"); bpy.context.scene.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type=="BACKGROUND"); bg.inputs[0].default_value=(0.62,0.74,0.9,1); bg.inputs[1].default_value=1.0
cam = bpy.data.cameras.new("C"); co = bpy.data.objects.new("C", cam); V.objects.link(co); bpy.context.scene.camera = co
cx = x/2; H = max(o.dimensions.z for o in objs); cam.lens = 35
co.location = (cx + x*0.25, -max(x*0.9, H*2.2), H*0.7); co.rotation_euler = (mathutils.Vector((cx, 0, H*0.4)) - co.location).to_track_quat('-Z','Y').to_euler()
sc = bpy.context.scene; sc.render.resolution_x = 1280; sc.render.resolution_y = 720
try: sc.view_settings.view_transform = "Standard"
except TypeError: pass
sc.render.filepath = SHOT + "\\" + outname; bpy.ops.render.render(write_still=True)
print("SHOT", outname)
