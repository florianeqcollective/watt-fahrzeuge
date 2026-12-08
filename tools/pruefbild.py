"""Prüfbild: rendert alle Fahrzeuge aus festen Blickwinkeln und legt sie als Bogen ab (Stage 0.27.0).
Aufruf (aus dem Repo-Wurzelordner, Server auf Port 8790 mit `python3 -m http.server 8790 --directory public`):
    python3 tools/pruefbild.py ausgabeordner [farbe]
Voraussetzung: playwright, pillow, `npm ci` (three.js wird lokal aus node_modules eingespielt). Ergebnis: bogen_<n>.png je 5 Fahrzeuge, Zeile je Fahrzeug."""
import sys, os
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]; col = sys.argv[2] if len(sys.argv) > 2 else '0xd0302a'; os.makedirs(out, exist_ok=True)
VIEWS = [(5.4, 2.6, 6.2), (-5.2, 2.4, -6.0), (0.5, 6.5, 0.6)]   # vorn links oben, hinten rechts, von oben
W, H = 560, 330
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/three.min.js', lambda r: r.fulfill(path=os.path.abspath('node_modules/three/build/three.min.js'), content_type='application/javascript'))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('http://localhost:8790/index.html'); pg.wait_for_timeout(1500)
    n = pg.evaluate("async()=>{const m=await import('./labor/party/vehicles.js'); return m.VEH.length}")
    rows = []
    for i in range(n):
        row = []
        for vw in VIEWS:
            pg.evaluate("""async([i,vw,col,W,H])=>{const R=await import('./labor/party/rig.js');const T=THREE;
              if(!window.__vr){const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.setPixelRatio(1);document.body.appendChild(r.domElement);r.domElement.style.cssText='position:fixed;left:0;top:0;z-index:99999';window.__vr=r;}
              const r=window.__vr; const sc=new T.Scene(); sc.background=new T.Color(0x8ea4c8);
              sc.add(new T.HemisphereLight(0xffffff,0x554488,1.0)); const d=new T.DirectionalLight(0xffffff,1.0); d.position.set(4,8,5); sc.add(d);
              const g=new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x6b7380})); sc.add(g);
              const rig=new R.Rig(i,{color:col,number:7,soft:0.2}); for(let k=0;k<3;k++) rig.update({v:0,ax:0,alat:0,steer:0},0.016,true); sc.add(rig.root);
              const cam=new T.PerspectiveCamera(34,W/H,0.1,100); cam.position.set(...vw); cam.lookAt(0,0.7,0); r.render(sc,cam);}""", [i, vw, int(col, 16), W, H])
            pg.wait_for_timeout(120); pg.screenshot(path=f'{out}/v{i}_{len(row)}.png'); row.append(Image.open(f'{out}/v{i}_{len(row)}.png').convert('RGB'))
        rows.append(row)
    for s in range(0, n, 5):
        sheet = Image.new('RGB', (W * 3, H * len(rows[s:s + 5])))
        for r_i, row in enumerate(rows[s:s + 5]):
            for c_i, im in enumerate(row): sheet.paste(im, (c_i * W, r_i * H))
        sheet.save(f'{out}/bogen_{s // 5}.png')
    print('Fehler:', errs, 'Fahrzeuge:', n)
