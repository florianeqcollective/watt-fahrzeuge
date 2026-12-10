// Musik im Rennen: eigene Kompositionen, live im Browser erzeugt (Web Audio, keine Dateien, keine fremden Stücke).
// Jede Strecke hat ihren Stil; die Musik wird mit dem Tempo heller und dichter. An/aus merkt sich der Browser (localStorage wf_musik).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// Stile: bpm, Basstöne je Takt, Arpeggio (Halbtöne über dem Grundton), Melodie [Schritt, Note, Länge in 16teln], Trommeln
const STYLES = {
  // Neon-Stadt: Synthwave
  city: { bpm: 126, bass: [33, 29, 36, 31], arp: [0, 7, 12, 15], wave: 'square', drum: 'four', lead: [[0, 69, 2], [2, 72, 2], [4, 76, 4], [8, 74, 2], [10, 72, 2], [12, 69, 4], [16, 67, 2], [18, 69, 2], [20, 72, 4], [24, 74, 6], [32, 76, 2], [34, 79, 2], [36, 81, 4], [40, 79, 2], [42, 76, 2], [44, 74, 4], [48, 72, 2], [50, 74, 2], [52, 76, 4], [56, 69, 8]] },
  // Märchenwald: leicht und hell, Dur-Pentatonik, weiche Trommeln
  forest: { bpm: 104, bass: [36, 41, 43, 36], arp: [0, 4, 7, 12], wave: 'triangle', drum: 'soft', lead: [[0, 72, 2], [2, 74, 2], [4, 76, 3], [7, 79, 1], [8, 76, 4], [12, 74, 4], [16, 72, 2], [18, 69, 2], [20, 67, 4], [24, 69, 4], [28, 72, 4], [32, 79, 2], [34, 76, 2], [36, 74, 4], [40, 72, 2], [42, 74, 2], [44, 76, 4], [48, 74, 4], [52, 72, 4], [56, 72, 8]] },
  // Yas Marina: orientalisch gefärbt (Hijaz auf D), Darbuka-artige Trommel
  yas: { bpm: 118, bass: [38, 38, 36, 37], arp: [0, 7, 12, 13], wave: 'square', drum: 'darbuka', bend: true, lead: [[0, 74, 2], [2, 75, 2], [4, 78, 3], [7, 79, 1], [8, 81, 4], [12, 79, 2], [14, 78, 2], [16, 75, 3], [19, 74, 1], [20, 75, 2], [22, 78, 2], [24, 74, 8], [32, 81, 2], [34, 82, 2], [36, 81, 2], [38, 79, 2], [40, 78, 4], [44, 79, 2], [46, 78, 2], [48, 75, 4], [52, 78, 2], [54, 75, 2], [56, 74, 8]] },
  // Shanghai bei Nacht: Synthwave in der Pentatonik (A C D E G), Gong für große Momente
  shanghai: { bpm: 128, bass: [33, 29, 36, 31], arp: [12, 15, 19, 24], wave: 'square', drum: 'four', gong: true, lead: [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 74, 2], [8, 76, 4], [12, 79, 2], [14, 76, 2], [16, 74, 3], [19, 72, 1], [20, 69, 4], [24, 67, 2], [26, 69, 2], [28, 72, 4], [32, 76, 3], [35, 79, 1], [36, 81, 4], [40, 79, 2], [42, 76, 2], [44, 74, 4], [48, 72, 2], [50, 74, 2], [52, 76, 2], [54, 74, 2], [56, 69, 8]] }
};
// Grand Prix der Sonntagsfahrt: ruhige Abwandlungen des Waldstils (langsamer, ohne harte Trommeln), bis eigene Stücke da sind
STYLES.lake = Object.assign({}, STYLES.forest, { bpm: 88 });
STYLES.tulips = Object.assign({}, STYLES.forest, { bpm: 100, arp: [0, 7, 12, 16] });
STYLES.vineyard = Object.assign({}, STYLES.forest, { bpm: 96, bass: [33, 38, 40, 33] });

// Grand Prix Raumfahrt: schwebender Synth in Moll, treibender Bass
STYLES.space = { bpm: 108, bass: [33, 36, 31, 29], arp: [0, 7, 12, 19], wave: 'sine', drum: 'soft', spacey: true, lead: [[0, 69, 4], [4, 72, 2], [6, 76, 6], [12, 74, 4], [16, 72, 4], [20, 67, 2], [22, 69, 6], [32, 76, 4], [36, 79, 2], [38, 81, 6], [44, 79, 4], [48, 76, 4], [52, 74, 2], [54, 72, 6]] };

export class Music {
  constructor() { this.ac = null; this.on = false; this.want = localStorage.getItem('wf_musik') !== '0'; this.style = STYLES.city; this.speed = 0; this.step = 0; this.loop = 0; this.timer = null; }
  init() {
    if (this.ac) return; const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); this.master = ac.createGain(); this.master.gain.value = 0.28; this.master.connect(comp); comp.connect(ac.destination);
    this.filt = ac.createBiquadFilter(); this.filt.type = 'lowpass'; this.filt.frequency.value = 900; this.filt.Q.value = 5; this.filt.connect(this.master);
    // Hall für die Raumstrecken: Echo mit Rückkopplung, hängt nur an Stilen mit spacey
    this.echo = ac.createDelay(1); this.echo.delayTime.value = 0.42; const fb = ac.createGain(); fb.gain.value = 0.5; const wet = ac.createGain(); wet.gain.value = 0.55; this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(wet); wet.connect(this.master);
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = this.noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    // Browser erlauben Ton erst nach einer Eingabe: beim nächsten Klick oder Tastendruck fortsetzen
    const resume = () => { if (this.on) ac.resume(); }; addEventListener('pointerdown', resume); addEventListener('keydown', resume);
  }
  play(styleId) { this.style = STYLES[styleId] || STYLES.city; this.step = 0; this.loop = 0; if (this.want) this.start(); }
  start() { this.init(); this.ac.resume(); if (this.on) return; this.on = true; this.nextT = this.ac.currentTime + 0.08; this.timer = setInterval(() => this.tick(), 25); }
  stop() { this.on = false; clearInterval(this.timer); if (this.ac) this.ac.suspend(); }
  toggle() { this.want = !this.on; try { localStorage.setItem('wf_musik', this.want ? '1' : '0'); } catch (e) { /* privater Modus */ } if (this.on) this.stop(); else this.start(); return this.on; }
  setSpeed(v) { this.speed = v; }
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  tone(type, f, t, peak, dec, dest) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); g.connect(dest || this.master); this.env(g, t, 0.005, peak, dec); o.start(t); o.stop(t + dec + 0.05); return o; }
  hiss(t, type, f, peak, dec) { const ac = this.ac, s = ac.createBufferSource(); s.buffer = this.noise; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; const g = ac.createGain(); s.connect(b); b.connect(g); g.connect(this.master); this.env(g, t, 0.002, peak, dec); s.start(t); s.stop(t + dec + 0.05); }
  kick(t, f0, peak) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.13); o.connect(g); g.connect(this.master); this.env(g, t, 0.002, peak, 0.32); o.start(t); o.stop(t + 0.4); }
  gong(t) { [1, 1.48, 2.02, 2.74].forEach((m, k) => this.tone('sine', 98 * m, t, 0.14 / (k + 1), 2.6 - k * 0.3)); }
  beat(i, t) {
    const S = this.style, spb = 60 / S.bpm / 4, bar = Math.floor(i / 16) % 4, s16 = i % 16, root = S.bass[bar], fast = this.speed > 18;
    if (S.drum === 'four') { if (s16 % 4 === 0) this.kick(t, 160, 0.85); if (s16 === 4 || s16 === 12) this.hiss(t, 'bandpass', 1900, 0.3, 0.16); if (fast || s16 % 2 === 0) this.hiss(t, 'highpass', 8500, s16 % 4 === 2 ? 0.09 : 0.04, 0.08); }
    else if (S.drum === 'darbuka') { if (s16 === 0 || s16 === 6 || s16 === 10) this.kick(t, 120, 0.8); if (s16 === 4 || s16 === 12) this.hiss(t, 'bandpass', 1500, 0.28, 0.15); if ([2, 3, 8, 14, 15].includes(s16) || (fast && s16 % 2)) { this.hiss(t, 'bandpass', 3200, 0.15, 0.06); this.tone('triangle', 620, t, 0.04, 0.04); } }
    else { if (s16 === 0 || s16 === 8) this.kick(t, 110, 0.5); if (s16 === 4 || s16 === 12) this.hiss(t, 'bandpass', 2600, 0.12, 0.08); if (fast && s16 % 2 === 0) this.hiss(t, 'highpass', 9000, 0.03, 0.05); }
    if ([0, 3, 6, 8, 10, 11, 14].includes(s16)) this.tone('sawtooth', hz(root - 12 + (s16 === 11 ? 12 : 0)), t, S.drum === 'soft' ? 0.12 : 0.18, spb * 1.5, this.filt);
    this.tone(S.wave, hz(root + 12 + S.arp[s16 % 4]), t, fast ? 0.045 : 0.03, 0.1, this.filt);
    if (this.loop % 2 === 0 || this.speed > 22) { const n = S.lead.find(q => q[0] === i % 64); if (n) { const ac = this.ac, len = n[2] * spb, o = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
      o.type = 'triangle'; if (S.bend) { o.frequency.setValueAtTime(hz(n[1] - 1), t); o.frequency.exponentialRampToValueAtTime(hz(n[1]), t + 0.06); } else o.frequency.setValueAtTime(hz(n[1]), t);
      vib.frequency.value = 5.5; vg.gain.value = 5; vib.connect(vg); vg.connect(o.frequency); o.connect(g); g.connect(this.master);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.setValueAtTime(0.1, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.15);
      o.start(t); vib.start(t); o.stop(t + len + 0.2); vib.stop(t + len + 0.2); } }
    if (S.gong && i % 128 === 0) this.gong(t);
    if (S.spacey) {   // schwebende Fläche je Takt, Funkeln mit Echo, alle 8 Takte ein langer Schweif
      if (s16 === 0) [12, 19, 24, 27].forEach((n, k) => this.tone('sine', hz(root + n) * (k % 2 ? 1.004 : 0.996), t, 0.05, spb * 15, this.echo));
      if (s16 % 4 === 2) this.tone('sine', hz(root + 36 + S.arp[(i >> 2) % 4]), t, 0.035, 0.5, this.echo);
      if (i % 128 === 96) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz(root + 48), t); o.frequency.exponentialRampToValueAtTime(hz(root + 12), t + 2.4); o.connect(g); g.connect(this.echo); this.env(g, t, 0.3, 0.05, 2.2); o.start(t); o.stop(t + 2.8); }
    }
  }
  tick() {
    if (!this.on) return; const ac = this.ac, spb = 60 / this.style.bpm / 4; this.filt.frequency.setTargetAtTime(700 + clamp(this.speed, 0, 45) * 70, ac.currentTime, 0.3);
    if (this.nextT < ac.currentTime - 0.5) this.nextT = ac.currentTime + 0.05; // nach einer Pause nicht nachholen
    while (this.nextT < ac.currentTime + 0.12) { this.beat(this.step, this.nextT); this.nextT += spb; this.step++; if (this.step % 64 === 0) this.loop++; }
  }
}
