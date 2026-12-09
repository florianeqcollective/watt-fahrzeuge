# Festes Prüfbild der Staubpiste (O-12): drei Kamerapunkte, Bilder nach /tmp/pruefbild/ zum Vergleich mit den Videobildern. Vorher: python3 -m http.server 8790 im Ordner public/.
import os; os.makedirs("/tmp/pruefbild", exist_ok=True)
from playwright.sync_api import sync_playwright
import sys
night = len(sys.argv)>1
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1174,'height':680}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)+' '+(e.stack or '')[:700])); pg.on('console',lambda m:errs.append(m.text) if m.type in ('error','log') else None)
    pg.route('**/three.min.js',lambda r:r.fulfill(path='node_modules/three/build/three.min.js',content_type='application/javascript'))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto('http://localhost:8790/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const P=window.__party; P.S.drive='auto'; P.S.night=%s; Promise.all([import('/labor/party/vehicles.js'),import('/labor/party/tracks.js')]).then(([m,t])=>{P.S.veh=m.VEH.findIndex(v=>v.id==='wattbuggy'); P.quick(t.TRACKS.findIndex(x=>x.id==='desert'),4);});}" % ('true' if night else 'false'))
    pg.wait_for_timeout(4000)
    for k,s in enumerate([60*10, 60*25, 60*40]):
        pg.evaluate("(s)=>window.__party.step(s)", s); pg.wait_for_timeout(900)
        pg.evaluate("()=>{const h=document.getElementById('hud'); if(h) h.style.display='none'; document.querySelectorAll('.overlay,.modal,#trainerbox,.box').forEach(e=>e.style.display='none')}")
        pg.screenshot(path=f'/tmp/pruefbild/wueste_{k}.png')
    print([e[:300] for e in errs if 'GL Driver' not in e or 'DBG' in e][:6])
