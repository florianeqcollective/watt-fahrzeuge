import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
import os
names = ["swan","cygnet","swanfly","swanwing","pedalo","rowboat_red","rowboat_blue","rowboat_white","sailboat","pavilion","lamp","boathouse","tower","willow","lilies","portal",
 "spruce","spruce_snow","leaftree","leaftree_bare","birch","boulder","stone","cliff","castle",
 "c_pedalo","c_rowboat_red","c_rowboat_blue","c_rowboat_white","c_sailboat","c_pavilion","c_lamp","c_boathouse","c_portal",
 "c_house_a","c_house_b","c_house_c","f_house_a","f_house_b"]
for c in bpy.context.view_layer.layer_collection.children: c.exclude = False
missing = [n for n in names if n not in bpy.data.objects]; print("MISSING", missing)
names = [n for n in names if n in bpy.data.objects]
# Schloss: AO nachholen, Fenster bekommen eigenes Material fuer Licht in der Nacht
cs = bpy.data.objects["castle"]
if "AO" not in cs.data.color_attributes: bake_ao(cs, rays=10, strength=0.7)
saved = {}
for o in bpy.context.view_layer.objects: o.select_set(False)
for n in names:
    o = bpy.data.objects[n]; saved[n] = o.location.copy(); o.location = (0,0,0); o.select_set(True)
    if "AO" not in o.data.color_attributes: white_ao(o)
out = OUT + r"\schwanensee.glb"
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_texcoords=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_image_format="JPEG", export_jpeg_quality=82, export_animations=False)
for n,l in saved.items(): bpy.data.objects[n].location = l
save(); print("EXPORT", os.path.getsize(out), len(names))
