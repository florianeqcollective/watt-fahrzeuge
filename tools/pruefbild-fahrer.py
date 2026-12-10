# Nahaufnahmen der Fahrer im Spiel (Wattbuggy, Stadtstrecke) nach /tmp/ref/nah_0.png und nah_1.png; Server: cd public && python3 -m http.server 8790. Nutzt den Testhaken __party.camOverride.
import sys
from playwright.sync_api import sync_playwright
num=sys.argv[1] if len(sys.argv)>1 else '0'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':900,'height':700}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/three.min.js',lambda r:r.fulfill(path='/tmp/wf/node_modules/three/build/three.min.js',content_type='application/javascript'))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto('http://localhost:8790/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const P=window.__party; P.S.drive='keys'; P.S.night=false; import('/labor/party/vehicles.js').then(m=>{P.S.veh=m.VEH.findIndex(v=>v.id==='wattbuggy'); P.quick(0,0);});}")
    pg.wait_for_timeout(2500); pg.evaluate("()=>window.__party.step(60*4)")
    pg.evaluate("()=>{const h=document.getElementById('hud'); if(h) h.style.display='none'; document.querySelectorAll('div').forEach(e=>{if(e.children.length<8 && /Kein Trainer verbunden|Testphase/.test(e.innerText||'') && !e.querySelector('canvas')) e.style.display='none'})}")
    for k,(f,sd,u,la) in enumerate([(2.6,0.9,2.7,2.5),(2.2,-1.6,2.4,2.3)]):
        pg.evaluate("([f,sd,u,la])=>{window.__party.camOverride=(c,p,yaw)=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw);c.position.set(p.x+fx*f+fz*sd*-1,p.y+u,p.z+fz*f+fx*sd);c.lookAt(p.x,p.y+la,p.z);c.fov=34;c.updateProjectionMatrix();}}",[f,sd,u,la])
        pg.wait_for_timeout(600); pg.screenshot(path=f'/tmp/ref/nah_{k}.png')
    print(errs[:3])
