// Spiel-HUD im Stil klassischer Kart-Spiele, aber als „hängende Schilder“: sie schwingen und drehen sich leicht um die eigene Achse.
import { zoneOf, ZCOL, GOALS } from './config.js';
import { engineFor, curveAt } from './engine.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
class Sp { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(t, dt) { this.v += ((t - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; } }
const $ = (id) => document.getElementById(id);
const fmt = (t) => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
const fxIco = (r) => (r.fx.boost > 0 ? '⚡' : '') + (r.fx.shield > 0 ? '🛡' : '') + (r.fx.sog > 0 ? '🌀' : '') + (r.fx.calm > 0 ? '🍃' : '') + (r.goal ? '◔' : '');

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
<div class="tags" id="tags"></div>
<div class="hang" id="sRank"><div class="sign"><h4>Rangliste</h4><div id="rkRows"></div></div></div>
<div class="hang" id="sLap"><div class="sign dark"><h4>Runde</h4><div class="big" id="lapN">1/4</div><div class="mini"><span id="timeN">0:00.0</span><span id="leftN"></span></div></div></div>
<div class="hang" id="sMap"><div class="sign dark"><h4 id="mapT">Strecke</h4><canvas id="mapC" width="360" height="340" style="display:block;width:calc(180px*var(--u));height:calc(170px*var(--u))"></canvas></div></div>
<div class="hang" id="sPow"><div class="sign"><h4>Deine Leistung</h4><div class="pw"><div class="big" id="pW">0<small>W</small></div><div class="zone" id="pZ">Z1</div></div><div class="meter"><i id="pBar"></i></div><div class="mini"><span id="pC">0 rpm</span><span id="pN">0 Nm</span><span id="pG">Gang 1</span></div><div class="mini"><span id="pK">0 km/h</span><span id="pF">100 % W'</span></div><canvas id="engC" width="300" height="104" style="display:block;margin-top:calc(6px*var(--u));width:calc(190px*var(--u));height:calc(66px*var(--u))"></canvas></div></div>
<div class="hang" id="sGoal"><div class="sign dark"><h4 id="gT">Aufgaben</h4><div id="gBody"></div></div></div>
<div class="hang" id="sFeed"><div class="sign"><h4>Rennen</h4><div class="feed" id="feed"></div></div></div>
<div class="cd" id="cd"></div>
<div class="demo" id="demoBar"></div>
<div class="ctl" id="ctl"></div>
<div class="help" id="help"></div>`;
    this.el = {}; ['sRank', 'sLap', 'sMap', 'sPow', 'sGoal', 'sFeed'].forEach(id => this.el[id] = $(id));
    this.sp = {}; Object.keys(this.el).forEach((id, i) => this.sp[id] = { ty: new Sp(34 + i * 3, 3.2), rz: new Sp(26 + i * 2, 2.6), tx: new Sp(30, 3), ph: i * 1.3 });
    this.rows = []; this.cache = {}; this.t = 0; this.onPick = null; this.lastKinds = ''; this.tagEls = {};
    this.mapBase = document.createElement('canvas'); this.mapBase.width = 360; this.mapBase.height = 340;
  }
  show(on) { this.root.classList.toggle('on', on); }
  setTrack(track) {
    this.track = track; $('mapT').textContent = track.def.name;
    const c = this.mapBase.getContext('2d'); c.clearRect(0, 0, 360, 340); track.drawMini(c, 360, 270, 22, '#8d83b5');
    // Höhenprofil unter der Karte
    const H = track.HS, n = H.length; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, H[i]); hi = Math.max(hi, H[i]); }
    const X = i => 12 + (i / n) * 336, Y = h => 330 - 4 - (h - lo) / Math.max(1, hi - lo) * 44;
    c.beginPath(); c.moveTo(12, 336); for (let i = 0; i <= n; i += 2) c.lineTo(X(i), Y(H[i % n])); c.lineTo(348, 336); c.closePath(); c.fillStyle = 'rgba(141,131,181,.35)'; c.fill();
    c.beginPath(); for (let i = 0; i <= n; i += 2) { const x = X(i), y = Y(H[i % n]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 4; c.strokeStyle = '#8d83b5'; c.stroke();
    c.fillStyle = '#a9a2cc'; c.font = '700 20px sans-serif'; c.fillText('Höhe ' + Math.round(hi - lo) + ' m', 14, 288); this.prof = { X, Y, H, n };
  }
  set(id, key, val) { if (this.cache[id + key] !== val) { this.cache[id + key] = val; $(id)[key] = val; } }
  setAll(race) { this.quiet = !!race.quiet;
    $('rkRows').innerHTML = ''; this.rows = race.R.map(r => { const d = document.createElement('div'); d.className = 'rk' + (r.isPlayer ? ' me' : ''); d.innerHTML = `<span class="n"></span><span class="d" style="background:${r.color}"></span><span class="nm">${r.name}</span><span class="gap"></span><span class="fxs"></span>`; $('rkRows').appendChild(d); return d; });
    $('tags').innerHTML = ''; this.tagEls = {};
    race.R.forEach(r => { if (!r.isPlayer) { const d = document.createElement('div'); d.className = 'ntag'; d.innerHTML = `${r.name}<i></i>`; $('tags').appendChild(d); this.tagEls[r.id] = d; } });
    this.feedN = 0; $('feed').innerHTML = ''; race.listeners.push(e => this.feed(e));
    $('gBody').onclick = null;
  }
  feed(e) { const f = $('feed'); const d = document.createElement('div'); d.className = e.kind; d.textContent = e.text; f.appendChild(d); while (f.children.length > 5) f.removeChild(f.firstChild); Array.from(f.children).forEach((c, i) => c.classList.toggle('old', i < f.children.length - 2)); }
  countdown(txt) { const c = $('cd'); c.textContent = txt; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  // Schilder schwingen: Beschleunigung dreht sie um die Hochachse, Kurven kippen sie seitlich, Hubbel lassen sie wippen
  swing(dt, p, hacc) {
    this.t += dt; const ax = p ? p.ax : 0, al = p ? p.alat : 0;
    for (const id in this.el) {
      const s = this.sp[id], k = id === 'sMap' || id === 'sFeed' ? -1 : 1;
      const ty = s.ty.step(clamp(ax * 2.6, -26, 26) * k * (id === 'sLap' ? 0.6 : 1) + Math.sin(this.t * 0.9 + s.ph) * 1.2, dt);
      const rz = s.rz.step(clamp(al * 0.18, -8, 8) + Math.sin(this.t * 0.7 + s.ph * 2) * 0.7, dt);
      const tx = s.tx.step(clamp(-(hacc || 0) * 0.05, -6, 6) + clamp(-ax * 0.5, -6, 6), dt);
      this.el[id].style.transform = `rotateY(${ty.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) rotateX(${tx.toFixed(2)}deg)`;
    }
  }
  update(race, p, cam, project) {
    const rk = race.ranking(), T = race.track;
    // Rangliste
    const lead = rk[0];
    rk.forEach((r, i) => {
      const d = this.rows[race.R.indexOf(r)]; if (!d) return; d.style.order = i;
      const k = d.children; this.setT(k[0], i + 1);
      let g = ''; if (i === 0) g = r.finished ? fmt(r.finishT) : 'Spitze'; else { const prev = rk[i - 1]; g = r.finished ? '+' + (r.finishT - lead.finishT).toFixed(1) : '+' + race.timeGap(r, prev).toFixed(1) + ' s'; }
      this.setT(k[3], g); this.setT(k[4], fxIco(r));
    });
    // Runde / Zeit
    const lapShown = clamp(p.lap, 1, race.laps);
    this.set('lapN', 'textContent', (race.t < 0 ? 1 : lapShown) + '/' + race.laps); this.set('timeN', 'textContent', fmt(Math.max(0, race.t)));
    this.set('leftN', 'textContent', 'Platz ' + (rk.indexOf(p) + 1) + '/' + rk.length);
    // Minikarte
    const mc = $('mapC').getContext('2d'); mc.clearRect(0, 0, 360, 340); mc.drawImage(this.mapBase, 0, 0);
    race.R.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0)).forEach(r => {
      const a = T.at(r.s); const q = T.mini(a.x + a.lx * r.lat, a.z + a.lz * r.lat, 360, 270, 22);
      // Gegenwind (I-08): Wer im Sturm steckt, wackelt auf der Karte, dazu ein lila Ring
      const gws = race.inStorm && r.gw && race.inStorm(r); if (gws) { const tt = race.t * 22 + r.num; q[0] += Math.sin(tt) * 4 + Math.sin(tt * 1.7) * 2; q[1] += Math.cos(tt * 1.3) * 3; }
      mc.beginPath(); mc.arc(q[0], q[1], r.isPlayer ? 11 : 8, 0, 6.3); mc.fillStyle = r.color; mc.fill(); mc.lineWidth = 4; mc.strokeStyle = '#07030f'; mc.stroke();
      if (r.isPlayer) { mc.beginPath(); mc.arc(q[0], q[1], 16, 0, 6.3); mc.lineWidth = 3; mc.strokeStyle = '#fff'; mc.stroke(); }
      if (gws) { mc.beginPath(); mc.arc(q[0], q[1], 17 + Math.sin(race.t * 9) * 2, 0, 6.3); mc.lineWidth = 3; mc.strokeStyle = '#b04aff'; mc.stroke(); }
      if (r.fx.boost > 0 || r.fx.shield > 0 || r.fx.sog > 0 || r.fx.calm > 0 || r.fx.tail > 0) { mc.beginPath(); mc.arc(q[0], q[1], 14, 0, 6.3); mc.lineWidth = 3; mc.strokeStyle = '#ffd21f'; mc.stroke(); }
    });
    // Punkte im Höhenprofil
    if (this.prof) { const P = this.prof; race.R.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0)).forEach(r => { const f = ((r.s / T.LEN) % 1 + 1) % 1, i = Math.floor(f * P.n), wb = race.inStorm && r.gw && race.inStorm(r) ? Math.sin(race.t * 22 + r.num) * 3 : 0; mc.beginPath(); mc.arc(P.X(f * P.n) + wb, P.Y(P.H[i]) + wb * 0.6, r.isPlayer ? 8 : 5, 0, 6.3); mc.fillStyle = r.color; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#07030f'; mc.stroke(); }); }
    // Leistung
    const o = p.last, z = zoneOf(o.r);
    this.set('pW', 'innerHTML', Math.round(o.watts) + '<small>W</small>'); const pz = $('pZ'); this.setT(pz, 'Z' + z); pz.style.background = ZCOL[z];
    const bar = $('pBar'); bar.style.width = clamp(o.r / 2, 0, 1) * 100 + '%'; bar.style.background = ZCOL[z];
    this.setT($('pC'), Math.round(o.cad) + ' rpm'); this.setT($('pN'), o.torque.toFixed(0) + ' Nm'); { const gr = Math.round((p.grade || 0) * 100); this.setT($('pG'), (o.gear ? 'Gang ' + o.gear : 'Trainer') + ' · ' + (gr > 0 ? '+' : '') + gr + ' %'); }
    this.drawEngine(p, o);
    this.setT($('pK'), Math.round(p.v * 3.6) + ' km/h'); this.setT($('pF'), Math.round(o.wbal * 100) + ' % W\'');
    // Aufgaben
    this.goalSign(race, p);
    // Namensschilder über den anderen
    if (project) race.R.forEach(r => { const d = this.tagEls[r.id]; if (!d) return; const q = project(r); if (!q) { d.style.display = 'none'; return; } d.style.display = 'block'; d.style.left = q.x + 'px'; d.style.top = q.y + 'px'; d.style.opacity = q.o; d.style.transform = 'translate(-50%,-100%) scale(' + q.sc.toFixed(2) + ')'; const t = d.lastChild; this.setT(t, fxIco(r)); });
  }
  setT(el, v) { if (el._v !== v) { el._v = v; el.textContent = v; } }
  // Motorkennlinie (Stage 0.19.0): Wirkungsgrad über der Drehzahl, mit Markierung für den besten Punkt (verschiebt sich am Berg) und deiner aktuellen Drehzahl
  drawEngine(p, o) {
    const cv = $('engC'); if (!cv) return; const c = cv.getContext('2d'), W = 300, H = 104, eng = engineFor(p.veh.id), easy = !!(this.track && this.track.def.easyEngine), cu = curveAt(eng, o.cad, p.grade || 0, p.fx, easy);
    const x0 = 34, x1 = 130, X = rpm => 8 + (rpm - x0) / (x1 - x0) * (W - 16), yMin = 0.62, yMax = 1.2, Y = e => 12 + (1 - (e - yMin) / (yMax - yMin)) * (H - 34);
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(27,18,64,.07)'; { const hw = cu.plateau + cu.w * (cu.plateau ? 0.3 : 0.55); c.fillRect(X(cu.peak - hw), 6, X(cu.peak + hw) - X(cu.peak - hw), H - 22); }   // grünes Fenster um den besten Punkt
    c.strokeStyle = '#1b1240'; c.lineWidth = 3; c.beginPath(); for (let r = x0; r <= x1; r += 2) { const e = curveAt(eng, r, p.grade || 0, p.fx, easy).eta; r === x0 ? c.moveTo(X(r), Y(e)) : c.lineTo(X(r), Y(e)); } c.stroke();
    c.setLineDash([5, 4]); c.lineWidth = 2; c.strokeStyle = '#e0742b'; c.beginPath(); c.moveTo(X(cu.peak), 6); c.lineTo(X(cu.peak), H - 16); c.stroke(); c.setLineDash([]);
    const rp = clamp(o.cad, x0, x1), e = cu.eta, col = e > 0.93 ? '#2fb457' : e > 0.82 ? '#e6a400' : '#d6312b';
    if (o.cad > 20) { c.fillStyle = col; c.strokeStyle = '#1b1240'; c.lineWidth = 3; c.beginPath(); c.arc(X(rp), Y(e), 8, 0, 6.3); c.fill(); c.stroke(); }
    c.fillStyle = '#1b1240'; c.font = '800 17px sans-serif'; c.textAlign = 'left'; c.fillText('Motor ' + Math.round(e * 100) + ' %', 6, H - 3);
    c.textAlign = 'right'; const d = o.cad - cu.peak; c.fillText(o.cad > 20 ? (Math.abs(d) < 5 + cu.plateau ? 'passt' : d < 0 ? 'mehr Drehzahl' : 'weniger Drehzahl') : 'Optimum ' + Math.round(cu.peak) + ' rpm', W - 6, H - 3); c.textAlign = 'left';
  }
  goalSign(race, p) {
    const body = $('gBody'); let key = '', html = '';
    const g = p.goal, of = p.offer;
    if (g) {
      const def = GOALS[g.kind]; const pct = clamp(g.prog / g.need, 0, 1);
      key = 'g' + g.kind + (g.kind === 'cadence' ? g.cadT : '') + (g.tgt || '');
      if (this.cache.gk !== key) { this.cache.gk = key; body.innerHTML = `<div style="font-weight:900;font-size:1.15em" id="gN"></div><div class="muted" id="gX" style="color:#cfc8ee"></div><div class="meter" style="background:#2c2063"><i id="gP"></i></div><div class="mini"><span id="gL"></span><span id="gR"></span></div>`; }
      this.setT($('gN'), def.ico + ' ' + def.name + ' → ' + def.reward);
      const tx = def.hint ? def.hint(g, p) : g.kind === 'cadence' ? `Beste Drehzahl halten: ${g.cadT - g.band}–${g.cadT + g.band} rpm (jetzt ${Math.round(p.last.cad)})` : g.kind === 'sprint' ? `Über 120 % FTP für ${g.need.toFixed(0)} s` : '30 s in Zone 4 bleiben';
      this.setT($('gX'), tx); const pb = $('gP'); pb.style.width = pct * 100 + '%'; pb.style.background = g.ok ? '#b6ff3b' : '#ff9a1f';
      this.setT($('gL'), g.prog.toFixed(1) + ' / ' + g.need.toFixed(0) + (def.unit ? ' ' + def.unit : ' s')); this.setT($('gR'), 'noch ' + Math.ceil(g.left) + ' s');
    } else if (of) {
      key = 'o' + of.kinds.join();
      if (this.cache.gk !== key) {
        this.cache.gk = key; body.innerHTML = `<div style="font-weight:900" class="pulse">Aufgabe frei! <span class="muted">Stärke ${Math.round(of.st * 100)} %</span></div>` + of.kinds.map((k, i) => `<button class="gbtn" data-k="${k}"><kbd>${i + 1}</kbd>${GOALS[k].ico} ${GOALS[k].name}</button>`).join('');
        body.querySelectorAll('button').forEach(b => b.onclick = () => this.onPick && this.onPick(b.dataset.k));
      }
    } else {
      key = 'n' + (this.quiet ? 'q' : '') + (p.p01 < 0.25 ? 'f' : p.p01 < 0.5 ? 'm' : 'b');
      if (this.cache.gk !== key) { this.cache.gk = key; const gl = this.quiet ? 'Ruhige Serie: nur ruhige Aufgaben und Kadenz, keine Sprints.' : p.p01 < 0.25 ? 'Du führst: nur schwache Hilfen (Kadenz).' : p.p01 < 0.5 ? 'Mittelfeld: Kadenz und Intervall möglich.' : 'Du liegst zurück: alle Aufgaben, volle Stärke.'; body.innerHTML = `<div class="muted" style="color:#cfc8ee">${gl}</div><div class="muted" style="color:#cfc8ee">Nächste Aufgabe in Kürze …</div>`; }
    }
  }
}
