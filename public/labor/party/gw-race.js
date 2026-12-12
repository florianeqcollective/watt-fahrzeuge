// Gegenwind im Rennen (Idee I-08), Darstellung und Ton. Die Regeln laufen in race.js mit gegenwind.js.
// Eigene Sicht: Challenge-Karte; im Sturm Gewitterwolke mit Gesicht vor dir (lacht, dann pustet sie), Comic-Wind, angedeuteter Regen,
// Blitze, dunkleres Bild, Fahrzeug wird ein Stück zurückgedrückt (fährt weiter), Widerstand am Trainer (FTMS-Simulation, falls mit Steuerung gekoppelt).
// Andere: kleine Regenwolke über Getroffenen, fliegende Sturmwolke vom Auslöser zu den Zielen.
import { stormLevel, stormGrade, inBand, bandText, GW } from './gegenwind.js';
import { Sfx } from './storm-sfx.js';
import { drawWind } from './storm-fx.js';
import { stormCell as puffyCloud, miniStorm as miniCloud } from './storm-real.js'; // neue Optik ohne Comic-Gesicht (Kevin, 12.12.2026)
import { streakTex } from './storm-tex.js';
import { glowTex } from './vehicles.js';
import { gwCard } from './gw-card.js';
const T = window.THREE;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = x => x.toFixed(1).replace('.', ',');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
#gwHud{position:fixed;inset:0;pointer-events:none;z-index:58;font-family:system-ui,sans-serif}
#gwBg{position:absolute;inset:0;pointer-events:none}
#gwBg .tint{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(30,8,60,.25) 30%,rgba(40,0,80,.7) 100%);opacity:0;transition:opacity .5s}
#gwBg .flash{position:absolute;inset:0;background:#e8e4ff;opacity:0}
#gwBg canvas{position:absolute;inset:0;width:100%;height:100%}
#gwHud .tint{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(30,8,60,.25) 30%,rgba(40,0,80,.7) 100%);opacity:0;transition:opacity .5s}
#gwHud .flash{position:absolute;inset:0;background:#e8e4ff;opacity:0}
#gwHud canvas{position:absolute;inset:0;width:100%;height:100%}
#gwHud .card{position:absolute;left:50%;top:max(19vh,calc(150px*var(--u,1)));transform:translateX(-50%) scale(0);transform-origin:50% 0;width:min(440px,80vw);background:linear-gradient(180deg,#2a0d4a,#140a2c);border:3px solid #07030f;border-radius:14px;padding:9px 14px 11px;color:#fff;box-shadow:0 0 0 2px #ffd21f inset,5px 5px 0 #07030f,0 0 30px rgba(255,210,31,.35);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
#gwHud .card.on{transform:translateX(-50%) scale(1)}
#gwHud .card.good{box-shadow:0 0 0 2px #c6ff3d inset,5px 5px 0 #07030f,0 0 30px rgba(198,255,61,.4)}
#gwHud .card.bad{box-shadow:0 0 0 2px #ff4a4a inset,5px 5px 0 #07030f,0 0 30px rgba(255,74,74,.4)}
#gwHud .t{color:#ffd21f;font-weight:800;font-size:13px;letter-spacing:1px}
#gwHud .cw{display:flex;gap:12px;align-items:center}
#gwHud .ring{flex:none;position:relative;width:70px;height:70px}#gwHud .ring svg{width:100%;height:100%;transform:rotate(-90deg)}
#gwHud .ring .n{position:absolute;inset:0;display:grid;place-items:center;font:italic 900 25px system-ui;text-shadow:2px 2px 0 #000}
#gwHud .pct{font:400 30px/1 "Faster One",Impact,sans-serif;color:#ffd21f;text-shadow:3px 3px 0 #000}
#gwHud .big{font-weight:800;font-size:17px;text-shadow:2px 2px 0 #000}
#gwHud .sub{color:#c8c0ee;font-size:12px;font-weight:600}
#gwHud .ico{font-size:38px}
#gwHud .bar{position:relative;height:8px;background:#1d1740;border:1.5px solid #000;border-radius:6px;margin-top:4px;overflow:hidden}#gwHud .bar i{position:absolute;left:0;top:0;bottom:0;background:#ff2e9a}
#gwHud .storm{position:absolute;left:50%;top:60%;transform:translate(-50%,-50%) scale(0);text-align:center;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
#gwHud .storm.on{transform:translate(-50%,-50%) scale(1)}
#gwHud .storm b{display:block;font:400 clamp(40px,8vw,96px) "Faster One",Impact,sans-serif;color:#fff;text-shadow:0 0 24px #b04aff,5px 5px 0 #000}
#gwHud .storm span{font-weight:800;font-size:clamp(15px,2vw,22px);color:#ffd21f;text-shadow:2px 2px 0 #000}
#gwHud .bub{position:absolute;left:0;top:0;transform:translate(-90%,-100%) scale(0);background:#fff;color:#12061f;border:3px solid #000;border-radius:18px;padding:4px 16px;font:400 clamp(20px,3vw,36px) "Faster One",Impact,sans-serif;box-shadow:4px 4px 0 #000;transition:transform .25s cubic-bezier(.3,1.6,.5,1);white-space:nowrap}
#gwHud .bub.on{transform:translate(-90%,-100%) scale(1) rotate(-4deg)}
#gwHud .bub::after{content:"";position:absolute;left:82%;bottom:-14px;border:9px solid transparent;border-top:12px solid #000}
#gwHud .res{position:absolute;left:50%;bottom:calc(120px*var(--u,1));transform:translateX(-50%);width:260px;background:rgba(5,3,18,.85);border:2px solid #000;border-radius:10px;padding:6px 10px;color:#fff;font-weight:800;font-size:13px;box-shadow:3px 3px 0 #000;display:none}
#gwHud .res.on{display:block}#gwHud .res .bar i{background:linear-gradient(90deg,#8a4aff,#ff2e9a)}
#gwHud .res small{display:block;color:#c8c0ee;font-weight:600;font-size:11px}`;

const ring = (frac, col, num) => `<div class="ring"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="31" fill="rgba(0,0,0,.45)" stroke="#000" stroke-width="10"/><circle cx="37" cy="37" r="31" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(194.8 * clamp(frac, 0, 1)).toFixed(1)} 999"/></svg><div class="n">${num}</div></div>`;
const ICO = { sprint: '⚡', steady: '🎯', easy: '🍃' }, HINT = { sprint: 'Volle Kraft!', steady: 'Gleichmäßig, nicht drüber!', easy: 'Locker rollen, nicht aufhören!' };

export class GwRace {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera; this.on = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const h = document.createElement('div'); h.id = 'gwHud'; h.style.display = 'none';
    // Hintergrund (Tönung, Wind, Blitz) liegt unter der Rennanzeige, Karten und Banner darüber
    const bg = document.createElement('div'); bg.id = 'gwBg'; bg.style.display = 'none'; bg.innerHTML = '<div class="tint"></div><canvas></canvas><div class="flash"></div>';
    const hudEl = document.getElementById('hud'); (hudEl ? hudEl.parentNode : document.body).insertBefore(bg, hudEl || null); this.bg = bg;
    h.innerHTML = '<div class="card"></div><div class="storm"><b>STURM!</b><span></span></div><div class="bub">HEHEHE!</div><div class="res"><div class="rt"></div><div class="bar"><i></i></div><small></small></div>';
    document.body.appendChild(h); this.el = h; const q = s => h.querySelector(s);
    this.d = { tint: bg.querySelector('.tint'), flashD: bg.querySelector('.flash'), cv: bg.querySelector('canvas'), card: q('.card'), storm: q('.storm'), stormS: q('.storm span'), bub: q('.bub'), res: q('.res'), resT: q('.rt'), resB: q('.res .bar i'), resS: q('.res small') };
    // 3D: große Wolke, angedeuteter Regen, Papierfetzen im Wind, Blitz, fliegende Sturmwolken
    this.evil = puffyCloud(); this.evil.g.visible = false; scene.add(this.evil.g); // freche weiße Wolke (Kevin, 07.12.2026)
    const N = 900; this.rp = new Float32Array(N * 6); this.drops = Array.from({ length: N }, () => [Math.random() * 50 - 25, Math.random() * 20, Math.random() * 50 - 25]);
    this.rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(this.rp, 3)), new T.LineBasicMaterial({ color: 0xb8c4ff, transparent: true, opacity: 0, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    this.debris = new T.Group(); this.debris.visible = false; scene.add(this.debris);
    // Wind wie im Sturm-Video: weiche Luftschlieren und feiner Staub, die beim Pusten aus dem Mund auf dich zuströmen
    this.ribbons = Array.from({ length: 60 }, (_, i) => { const geo = new T.PlaneGeometry(0.5 + Math.random() * 0.8, 9 + Math.random() * 9); geo.rotateX(-Math.PI / 2); if (i % 2) geo.rotateZ(Math.PI / 2); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: streakTex, color: 0xe8e0ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.visible = false; this.debris.add(m); return { m, u: 1, a: new T.Vector3(), b: new T.Vector3(), dur: 1 }; });
    this.dust = Array.from({ length: 90 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffd0e8, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.visible = false; this.debris.add(m); return { m, u: 1, a: new T.Vector3(), b: new T.Vector3(), dur: 1 }; });
    this.bp = new Float32Array(16 * 3); this.bolt = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(this.bp, 3)), new T.LineBasicMaterial({ color: 0xe0c8ff, fog: false })); this.bolt.frustumCulled = false; this.bolt.visible = false; scene.add(this.bolt);
    this.shotG = new T.Group(); scene.add(this.shotG);
    this.flash = 0; this.simT = 0; this.simLast = null; this.card = null; this.laughAt = -99;
  }
  // Rennen beginnt: nur mit race.gwOn aktiv
  attach(race, rigs, player, trainer, toast) {
    this.detach(); if (!race.gwOn) return;
    this.race = race; this.rigs = rigs; this.player = player; this.trainer = trainer; this.on = true; this.card = null; this.laughAt = -99; this.el.style.display = 'block'; this.bg.style.display = 'block';
    this.minis = {}; for (const r of race.R) { const m = miniCloud(); m.position.set(0, 4.8, 0); rigs[r.id].root.add(m); this.minis[r.id] = m; }
    const sc = this.scene; this.base = { fog: sc.fog ? { c: sc.fog.color.clone(), n: sc.fog.near, f: sc.fog.far } : null, hemi: null };
    sc.traverse(o => { if (o.isHemisphereLight && !this.base.hemi) this.base.hemi = { o, i: o.intensity }; });
    if (trainer.connected && !trainer.cp) toast && toast('Gegenwind auf Yas Marina: Den Widerstand spürst du nur, wenn der Trainer mit Steuerung gekoppelt ist (Trainer-Bildschirm, „FTMS mit Steuerung“).');
    else if (trainer.connected && trainer.cp) trainer.setSim(GW.baseGrade, 0).then(ok => { if (ok) this.simLast = GW.baseGrade; }); // Grundlast ab Rennstart, nicht leicht wie nach dem Koppeln (Zielwiderstand 0, −3 %)
    // Shader schon jetzt übersetzen, sonst stockt das Bild beim ersten Sturm
    this.warm = true;
  }
  detach() {
    if (!this.on) return; this.on = false; this.el.style.display = 'none'; this.bg.style.display = 'none';
    for (const id in this.minis) { const m = this.minis[id]; if (m.parent) m.parent.remove(m); } this.minis = {};
    this.evil.g.visible = this.rain.visible = this.debris.visible = this.bolt.visible = false; this.shotG.children.forEach(c => (c.visible = false));
    this.restoreLook(); Sfx.windStop(); if (this.trainer && this.trainer.connected && this.trainer.cp && this.simLast != null) this.trainer.setSim(0, 0); this.simLast = null; this.race = null;
  }
  restoreLook() { const b = this.base; if (!b) return; if (b.fog && this.scene.fog) { this.scene.fog.color.copy(b.fog.c); this.scene.fog.near = b.fog.n; this.scene.fog.far = b.fog.f; } if (b.hemi) b.hemi.o.intensity = b.hemi.i; }
  // Ereignisse aus race.js: Ton und Karten
  event(e) {
    if (!this.on || !e.kind.startsWith('gw-')) return; const me = e.who === this.player, t = this.race.t;
    if (e.kind === 'gw-offer' && me) Sfx.jingle();
    else if (e.kind === 'gw-expire' && me) { Sfx.fail(); this.card = { kind: 'bad', until: t + 3, ico: '⌛', t: 'ZU SPÄT', big: 'Challenge verfallen', sub: 'Die nächste kommt zufällig.' }; }
    else if (e.kind === 'gw-fail' && me) { Sfx.fail(); this.card = { kind: 'bad', until: t + 3.5, ico: '💨', t: 'PUFFER AUFGEBRAUCHT', big: 'Kein Sturm diesmal', sub: 'Nächste Chance kommt zufällig, frühestens in 60 s.' }; }
    else if (e.kind === 'gw-success') { if (me) { Sfx.success(); const tg = e.data.targets; this.card = tg.length ? { kind: 'good', until: t + 4, ico: '🌪️', t: 'GESCHAFFT', big: 'Sturm ist unterwegs!', sub: 'Trifft: ' + tg.map(q => q.name).join(', ') + (e.data.len ? ' · ' + Math.round(e.data.len) + ' s lang' : '') } : { kind: 'good', until: t + 4, ico: '🏁', t: 'GESCHAFFT', big: 'Der Sturm verpufft', sub: 'Grund: ' + (e.data.why || 'niemand mehr vor dir') + '.' }; } if (e.data.targets.length) Sfx.whoosh(); }
    else if (e.kind === 'gw-hit' && me) { this.laughAt = t; this.flash = 1; Sfx.laugh(); Sfx.thunder(0.9); }
  }
  // Pro Bild vor dem Zeichnen (nach Kamera): Effekte setzen, Fahrzeuge im Sturm zurückdrücken
  frame(dt, renderer) {
    if (!this.on) return; const R = this.race, P = this.player, t = R.t, cam = this.camera;
    const lvOf = r => (R.inStorm(r) ? stormLevel(t - r.stormStart, GW, r.stormLen) : 0), k = lvOf(P), stT = t - P.stormStart;
    // Fahrzeuge im Sturm: in Böen zurück und leicht seitlich, Nase hoch; Regenwolke über den anderen
    for (const r of R.R) {
      const rig = this.rigs[r.id], lv = lvOf(r), m = this.minis[r.id]; if (!rig) continue;
      if (m) { m.visible = lv > 0 && r !== P; if (m.visible) { m.position.y = 4.8 + Math.sin(t * 3 + r.num) * 0.15; const a = m.userData.rain.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) - dt * 6; if (y < -3.2) y = -0.6; a.setY(i, y); a.setY(i + 1, y - 0.6); } a.needsUpdate = true; } }
      if (lv > 0) { const yaw = rig.root.rotation.y, back = lv * (1.0 + 0.5 * Math.sin(t * 2.3 + r.num) + 0.25 * Math.sin(t * 7.1)), side = lv * 0.25 * Math.sin(t * 3.3 + r.num);
        rig.root.position.x += Math.sin(yaw) * back + Math.cos(yaw) * side; rig.root.position.z += Math.cos(yaw) * back - Math.sin(yaw) * side; rig.root.rotation.x += 0.06 * lv * (0.7 + 0.3 * Math.sin(t * 6)); }
    }
    // fliegende Sturmwolken
    while (this.shotG.children.length < R.gwShots.length) { const g = miniCloud(); g.userData.rain.visible = false; const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xb04aff, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.setScalar(5); g.add(s); this.shotG.add(g); }
    this.shotG.children.forEach((g, i) => { const s = R.gwShots[i]; g.visible = !!s; if (!s) return; const a = this.rigs[s.from.id].root.position, b = this.rigs[s.to.id].root.position, u = Math.min(1, s.t / s.dur); g.position.lerpVectors(a, b, u); g.position.y += 2.5 + Math.sin(Math.PI * u) * 7; g.rotation.y = t * 8; g.scale.setScalar(0.7 + u * 0.6); });
    // eigener Sturm: Wolke vor dir, Wind, Regen, Licht
    const rp = this.rigs[P.id].root, yaw = rp.rotation.y, fx = -Math.sin(yaw), fz = -Math.cos(yaw), show = k > 0.01;
    this.evil.g.visible = this.rain.visible = this.debris.visible = show; this.d.tint.style.opacity = k;
    let mx = 0.5, my = 0.25, gk = 0;
    if (show || this.warm) {
      const since = t - this.laughAt, kk = this.warm ? 1 : k, grinK = Math.max(0, 1 - since / 1.6);
      // nach dem Grinsen im Wechsel Luft holen (Backen quellen auf) und pusten (Backen fallen zusammen, Mund rund), alle 2,3 s
      let cheek = 1, blow = 0, open = 0; if (since > 1.4) { const p = ((since - 1.4) % 2.3) / 2.3, e = x => x * x * (3 - 2 * x);
        if (p < 0.6) cheek = 1 + 0.8 * e(p / 0.6); else if (p < 0.78) { const q = (p - 0.6) / 0.18; cheek = 1.8 - 1.1 * e(Math.min(1, q * 1.5)); blow = 1; open = 1; } else { const q = (p - 0.78) / 0.22; cheek = 0.7 + 0.3 * e(q); blow = 1 - e(q); open = 1 - q; } }
      this.evil.g.position.set(rp.position.x + fx * 30, rp.position.y + 11.5 + Math.sin(t * 1.3) * 0.4 + (1 - kk) * 10, rp.position.z + fz * 30); this.evil.g.lookAt(cam.position.x, rp.position.y + 7, cam.position.z);
      this.evil.set(cheek, open, grinK, t); this.evil.g.scale.multiplyScalar(0.55 + 0.45 * kk);
      gk = kk * blow;
      // Regen (nur angedeutet) um die Kamera
      for (let i = 0; i < this.drops.length; i++) { const d = this.drops[i]; d[1] -= dt * 26; if (d[1] < 0) { d[1] = 20; d[0] = Math.random() * 50 - 25; d[2] = Math.random() * 50 - 25; } this.rp.set([d[0], d[1], d[2], d[0] + fx * 0.9, d[1] + 2.0, d[2] + fz * 0.9], i * 6); } // schräg: der Wind treibt den Regen auf dich zu
      this.rain.geometry.attributes.position.needsUpdate = true; this.rain.position.set(cam.position.x, rp.position.y, cam.position.z); this.rain.material.opacity = 0.42 * kk;
      // Luftschlieren und Staub strömen beim Pusten vom Mund auf dich zu
      const mouth = this.evil.face.localToWorld(new T.Vector3(0, -1.1, 0.7)), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const emit = (pool, n, dur, spread) => { for (const q of pool) { if (n <= 0) break; if (q.u < 1) continue; n--; q.u = 0; q.dur = dur * (0.7 + Math.random() * 0.6); q.a.copy(mouth); const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random()); q.b.set(rp.position.x + rx * Math.cos(a) * r * 1.6 - fx * 5, Math.max(rp.position.y + 0.3, rp.position.y + 1 + Math.sin(a) * r * 0.7), rp.position.z + rz * Math.cos(a) * r * 1.6 - fz * 5); } };
      if (gk > 0.05 && !this.warm) { emit(this.ribbons, Math.round(dt * 80 * gk + 0.4), 0.8, 5); emit(this.dust, Math.round(dt * 90 * gk + 0.4), 1.0, 6); }
      this.ribbons.forEach(q => { if (q.u >= 1) { q.m.visible = false; return; } q.u = Math.min(1, q.u + dt / q.dur); q.m.visible = true; q.m.position.lerpVectors(q.a, q.b, q.u); q.m.lookAt(q.b); q.m.material.opacity = Math.sin(Math.PI * q.u) * 0.3; q.m.scale.set(1, 1, 0.4 + q.u * 1.2); });
      this.dust.forEach(q => { if (q.u >= 1) { q.m.visible = false; return; } q.u = Math.min(1, q.u + dt / q.dur); q.m.visible = true; q.m.position.lerpVectors(q.a, q.b, q.u); q.m.material.opacity = Math.sin(Math.PI * q.u) * 0.4; q.m.scale.setScalar(0.15 + q.u * 0.45); });
      const p = mouth.clone().project(cam); mx = (p.x + 1) / 2; my = (1 - p.y) / 2;
      if (this.warm && renderer) { this.evil.g.visible = this.rain.visible = this.debris.visible = this.bolt.visible = true; renderer.compile(this.scene, cam); this.warm = false; this.evil.g.visible = this.rain.visible = this.debris.visible = this.bolt.visible = false; gk = 0; }
    }
    // Licht und Nebel im Sturm
    const b = this.base;
    if (b) { if (b.fog && this.scene.fog) { const sc = new T.Color(0x2a1640); this.scene.fog.color.copy(b.fog.c).lerp(sc, k * 0.6); this.scene.fog.near = b.fog.n * (1 - 0.6 * k); this.scene.fog.far = b.fog.f * (1 - 0.7 * k); } if (b.hemi) b.hemi.o.intensity = b.hemi.i * (1 - 0.3 * k) + this.flash * 0.8; }
    // Blitze
    if (show && Math.random() < dt * 0.6 * k) { this.flash = 1; Sfx.thunder(0.3 + Math.random() * 0.5); }
    this.bolt.visible = false; if (this.evil.flash) this.evil.flash(show ? this.flash : 0); // verästelte Blitze zeichnet die Gewitterzelle selbst
    if (this.bolt.visible) { let x = this.evil.g.position.x + (Math.random() - 0.5) * 14, y = this.evil.g.position.y, z = this.evil.g.position.z; for (let i = 0; i < 16; i++) { this.bp.set([x, y, z], i * 3); y -= 0.6; x += (Math.random() - 0.5) * 1.4; } this.bolt.geometry.attributes.position.needsUpdate = true; }
    this.d.flashD.style.opacity = this.flash * 0.5; this.flash = Math.max(0, this.flash - dt * 2.5);
    drawWind(this.d.cv, mx, my, 0, t); // die 2D-Comiclinien sind ersetzt durch Luftschlieren in 3D (leert nur die Ebene)
    // Wind hörbar
    if (k > 0) { Sfx.windStart(); Sfx.setWind(k); } else if (Sfx.windNode) Sfx.windStop();
    // Trainer: Grundlast plus Sturm, alle 0,5 s nachführen (auch wenn erst im Rennen mit Steuerung gekoppelt wird)
    const tr = this.trainer;
    if (tr && tr.connected && tr.cp) { this.simT -= dt; const g = Math.round((GW.baseGrade + (this.resOffset || 0) + (R.inStorm(P) ? stormGrade(stT, GW, P.stormLen) : 0)) * 10) / 10; if (this.simT <= 0 && g !== this.simLast) { this.simT = 0.5; tr.setSim(g, 0).then(ok => { if (ok) this.simLast = g; }); } }
    this.hud(k, stT, show);
  }
  hud(k, stT, show) {
    const R = this.race, P = this.player, gw = P.gw, ty = gw.type, d = this.d, t = R.t, ftp = P.ftp || 250, pctS = Math.round(gw.relS * 100), sprint = ty.hi === Infinity;
    const kr = this.keyR ? this.keyR() : null;
    if (gw.phase === 'offer' || gw.phase === 'hold') { const c = gwCard(gw, ftp, kr); d.card.className = 'card gwc on ' + c.cls; d.card.innerHTML = c.html; }
    else if (this.card && t < this.card.until) { const c = this.card; d.card.className = 'card on ' + c.kind; d.card.innerHTML = `<div class="t">${c.t}</div><div class="cw"><div class="ico">${c.ico}</div><div><div class="big">${esc(c.big)}</div><div class="sub">${esc(c.sub)}</div></div></div>`; }
    else d.card.className = 'card';
    const on = R.inStorm(P);
    d.storm.classList.toggle('on', on && stT < 2.6); if (on) d.stormS.textContent = 'von ' + (P.stormFrom ? P.stormFrom.name : '?') + '! Dein Widerstand steigt';
    d.res.classList.toggle('on', on);
    if (on) { const gr = stormGrade(stT, GW, P.stormLen); d.resT.textContent = `Gegenwind +${fmt(gr)} % · noch ${Math.ceil((P.stormLen || GW.stormS) - stT)} s`; d.resB.style.width = (gr / GW.peakGrade) * 100 + '%'; d.resS.textContent = this.trainer && this.trainer.connected && this.trainer.cp ? 'am Trainer spürbar' : 'nur im Spiel (Trainer ohne Steuerung)'; }
    const bOn = false && show && t - this.laughAt > 0.25 && t - this.laughAt < 3.4; // Sprechblase „HEHEHE!“ entfällt mit dem Comic-Gesicht d.bub.classList.toggle('on', bOn);
    if (bOn) { const p = this.evil.face.localToWorld(new T.Vector3(-6.5, 3.4, 0)).project(this.camera); d.bub.style.left = ((p.x + 1) / 2 * 100) + '%'; d.bub.style.top = ((1 - p.y) / 2 * 100) + '%'; }
  }
}
