import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
# Farben sind linear (glTF); fuer satte Holz- und Dachtoene deutlich dunkler setzen
new = {"HolzChalet": (0.11,0.05,0.02), "HolzHell": (0.24,0.12,0.05), "Schindel": (0.05,0.04,0.035), "ZiegelRot": (0.28,0.07,0.035),
       "Laden": (0.04,0.14,0.06), "LadenRot": (0.25,0.04,0.03), "Putz": (0.82,0.78,0.7), "PutzGelb": (0.85,0.66,0.36), "PutzRosa": (0.8,0.56,0.48),
       "Holz": (0.2,0.1,0.045), "HolzDunkel": (0.07,0.035,0.015), "HolzRot": (0.3,0.05,0.025), "DachSchiefer": (0.06,0.07,0.09), "Stein": (0.42,0.4,0.36), "SteinDunkel": (0.2,0.19,0.17),
       "Rinde": (0.09,0.06,0.04), "Holzlamelle": (0.2,0.1,0.04)}
for n, c in new.items():
    m = bpy.data.materials.get(n)
    if not m: print("fehlt", n); continue
    b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    inp = b.inputs["Base Color"]
    if inp.is_linked:
        # Vorschau-Mischknoten: Farbe im Mix-Knoten setzen
        for l in inp.links:
            nd = l.from_node
            if nd.type == "MIX": nd.inputs[6].default_value = (*c, 1)
    else: inp.default_value = (*c, 1)
    m.diffuse_color = (*c, 1)
print("COLORS ok"); save()
