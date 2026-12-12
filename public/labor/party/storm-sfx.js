// Ton für den Gegenwind-Sturm (Idee I-08): alles live im Browser erzeugt, keine Audiodateien.
// Fieses Lachen, Donner, Sturmwind, Signale für Challenge, Erfolg, Fehlschlag und Abflug des Sturms.
export const Sfx = {
  ctx: null, master: null, on: true, windNode: null,
  init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.brown = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const b = this.brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.5; }
  },
  ok() { if (!this.on) return false; this.init(); if (!this.ctx) return false; if (this.ctx.state === 'suspended') this.ctx.resume(); return true; },
  tone(f, t0, d, type = 'square', g = 0.12) { const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g, t0 + 0.01); a.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(a).connect(this.master); o.start(t0); o.stop(t0 + d + 0.05); },
  // Münze eingesammelt: kurzer heller Doppelton, steigt innerhalb einer Fünferreihe an (Kevin, 12.12.2026)
  coin(n = 0) { if (!this.ok()) return; const t = this.ctx.currentTime, k = 1 + (n % 5) * 0.06; this.tone(1175 * k, t, 0.09, 'triangle', 0.11); this.tone(1568 * k, t + 0.065, 0.24, 'triangle', 0.1); },
  // Rempler: dumpfer Schlag plus kurzes Blech-Rauschen, k = Stärke 0 bis 1
  bump(k = 0.6) { if (!this.ok()) return; const c = this.ctx, t = c.currentTime, g = 0.25 + 0.5 * k;
    const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.2); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(a).connect(this.master); o.start(t); o.stop(t + 0.3);
    const n = c.createBufferSource(), f = c.createBiquadFilter(), b = c.createGain(); n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 900 + 900 * k; f.Q.value = 0.8; b.gain.setValueAtTime(g * 0.7, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.16); n.connect(f).connect(b).connect(this.master); n.start(t, Math.random()); n.stop(t + 0.2); },
  // F1-Wagen schießt vorbei: Motor heult an, kippt im Vorbeifahren in der Tonhöhe ab (Doppler), verklingt
  f1pass() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime;
    for (const [mul, g] of [[1, 0.16], [2.01, 0.07]]) { const o = c.createOscillator(), a = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 2400;
      o.frequency.setValueAtTime(190 * mul, t); o.frequency.exponentialRampToValueAtTime(430 * mul, t + 0.55); o.frequency.exponentialRampToValueAtTime(150 * mul, t + 1.5);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.5); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.7); o.connect(f).connect(a).connect(this.master); o.start(t); o.stop(t + 1.8); } },
  // Warnton: F1 von hinten in deiner Spur
  f1warn() { if (!this.ok()) return; const t = this.ctx.currentTime; [0, 0.16, 0.32].forEach(d => this.tone(880, t + d, 0.1, 'square', 0.09)); },
  jingle() { if (!this.ok()) return; const t = this.ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.08, 0.18)); },
  success() { if (!this.ok()) return; const t = this.ctx.currentTime; [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, t + i * 0.06, 0.25, 'sawtooth', 0.08)); },
  fail() { if (!this.ok()) return; const t = this.ctx.currentTime; [330, 262, 196].forEach((f, i) => this.tone(f, t + i * 0.16, 0.3, 'triangle', 0.15)); },
  // Fieses Lachen „Muah-ha-ha-ha-haaa“: Sägezahn durch zwei Formantfilter (Vokal u → a), Hauch vor jeder Silbe, Echo
  laugh() {
    if (!this.ok()) return; const c = this.ctx, t0 = c.currentTime + 0.05;
    const out = c.createGain(); out.gain.value = 0.9; const dl = c.createDelay(1), fb = c.createGain(); dl.delayTime.value = 0.21; fb.gain.value = 0.32;
    out.connect(this.master); out.connect(dl); dl.connect(fb).connect(dl); dl.connect(this.master);
    const syl = [{ d: 0.5, f0: 120, f1: 165, u: true }];
    [178, 170, 163, 156, 148, 140].forEach(f => syl.push({ d: 0.15, f0: f, f1: f * 0.94 }));
    syl.push({ d: 0.75, f0: 150, f1: 92 });
    let t = t0;
    for (const s of syl) {
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.025); g.gain.setValueAtTime(0.5, t + s.d * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + s.d);
      const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7;
      if (s.u) { f1.frequency.setValueAtTime(320, t); f1.frequency.linearRampToValueAtTime(760, t + s.d * 0.6); f2.frequency.setValueAtTime(800, t); f2.frequency.linearRampToValueAtTime(1180, t + s.d * 0.6); }
      else { f1.frequency.value = 760; f2.frequency.value = 1180; }
      const mix = c.createGain(); mix.gain.value = 2.2; f1.connect(mix); f2.connect(mix); mix.connect(g).connect(out);
      for (const det of [0, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; o.frequency.setValueAtTime(s.f0, t); o.frequency.exponentialRampToValueAtTime(s.f1, t + s.d); o.connect(f1); o.connect(f2); o.start(t); o.stop(t + s.d + 0.05); }
      const sub = c.createOscillator(), sg = c.createGain(); sub.type = 'square'; sub.frequency.setValueAtTime(s.f0 / 2, t); sub.frequency.exponentialRampToValueAtTime(s.f1 / 2, t + s.d); sg.gain.value = 0.05; sub.connect(sg).connect(g); sub.start(t); sub.stop(t + s.d + 0.05);
      if (!s.u) { const n = c.createBufferSource(), hf = c.createBiquadFilter(), hg = c.createGain(); n.buffer = this.noise; hf.type = 'bandpass'; hf.frequency.value = 1600; hf.Q.value = 0.8; hg.gain.setValueAtTime(0, t - 0.04); hg.gain.linearRampToValueAtTime(0.35, t - 0.015); hg.gain.linearRampToValueAtTime(0, t + 0.02); n.connect(hf).connect(hg).connect(out); n.start(t - 0.05); n.stop(t + 0.05); }
      t += s.d + 0.04;
    }
  },
  thunder(delay = 0) {
    if (!this.ok()) return; const c = this.ctx, t = c.currentTime + delay;
    const n = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.brown; lp.type = 'lowpass'; lp.frequency.value = 220;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 2.6); n.connect(lp).connect(g).connect(this.master); n.start(t); n.stop(t + 2.7);
    const k = c.createBufferSource(), hp = c.createBiquadFilter(), kg = c.createGain(); k.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 2000; kg.gain.setValueAtTime(0.5, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.12); k.connect(hp).connect(kg).connect(this.master); k.start(t); k.stop(t + 0.15);
  },
  // Sturmwind: Rauschen durch ein wanderndes Bandpassfilter, Lautstärke folgt der Sturmstärke (setWind)
  windStart() {
    if (!this.ok() || this.windNode) return; const c = this.ctx, n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    n.buffer = this.noise; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 1.2; lfo.frequency.value = 0.35; lg.gain.value = 300; lfo.connect(lg).connect(bp.frequency); g.gain.value = 0;
    n.connect(bp).connect(g).connect(this.master); n.start(); lfo.start(); this.windNode = { n, g, lfo };
  },
  setWind(v) { if (this.windNode) this.windNode.g.gain.setTargetAtTime(v * 0.55, this.ctx.currentTime, 0.2); },
  // Sturm fliegt los: Rauschen, das nach oben zieht
  whoosh() { if (!this.ok()) return; const c = this.ctx, t = c.currentTime, n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1); n.connect(bp).connect(g).connect(this.master); n.start(t); n.stop(t + 1.2); },
  windStop() { if (!this.windNode) return; const w = this.windNode; this.windNode = null; w.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); setTimeout(() => { w.n.stop(); w.lfo.stop(); }, 1200); },
};
