// Ruhige Reise-Musik (Lo-Fi/Chillhop-Stil), live im Browser erzeugt: E-Piano-Akkorde mit Septimen, weiche Flächen, warmer Bass,
// gedämpftes Schlagzeug mit Swing, Hall und Echo, dazu eine Melodie, die sich laufend verändert. Eigene Kompositionen, keine fremden Stücke.
// Gleiche Bedienung wie die Party-Musik: want/on, start(), stop(), toggle(), setSpeed(v). An/aus merkt sich der Browser (wf_musik).
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Stimmungen je Region: Tempo, vier Akkorde (Bass-Grundton, Akkordtöne), Tonleiter für die Melodie
export const MOODS = {
  nord: { bpm: 76, chords: [[38, [53, 57, 60, 64]], [34, [50, 53, 57, 62]], [41, [52, 57, 60, 64]], [36, [52, 55, 57, 62]]], scale: [62, 65, 67, 69, 72, 74, 76, 77] },
  mitte: { bpm: 80, chords: [[43, [54, 57, 59, 62]], [40, [54, 55, 59, 62]], [36, [52, 55, 59, 62]], [38, [54, 57, 59, 62]]], scale: [67, 69, 71, 74, 76, 79, 81, 83] },
  franken: { bpm: 82, chords: [[41, [52, 57, 60, 64]], [45, [55, 60, 64, 67]], [38, [53, 57, 60, 64]], [36, [53, 58, 62, 65]]], scale: [65, 67, 69, 72, 74, 77, 79, 81] },
  alpen: { bpm: 84, chords: [[36, [52, 55, 59, 62]], [45, [55, 59, 60, 64]], [41, [52, 57, 60, 64]], [43, [53, 57, 60, 62]]], scale: [72, 74, 76, 79, 81, 84, 86, 88] }
};

export class ChillMusic {
  constructor(mood) { this.mood = MOODS[mood] || MOODS.mitte; this.on = false; this.want = (() => { try { return localStorage.getItem('wf_musik') !== '0'; } catch (e) { return true; } })(); this.speed = 0; this.step = 0; this.mel = 3; this.ac = null; }
  init() {
    if (this.ac) return; const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(ac.destination);
    this.tape = ac.createBiquadFilter(); this.tape.type = 'lowpass'; this.tape.frequency.value = 5200; this.tape.Q.value = 0.4; this.tape.connect(comp);
    this.master = ac.createGain(); this.master.gain.value = 0.38; this.master.connect(this.tape);
    // Hall aus künstlicher Impulsantwort (abklingendes Rauschen, Stereo)
    const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = ac.createConvolver(); this.rev.buffer = ir; this.revIn = ac.createGain(); this.revIn.gain.value = 0.32; this.revIn.connect(this.rev); this.rev.connect(this.master);
    // Echo (punktierte Achtel) mit dumpfer Rückkopplung
    this.dly = ac.createDelay(2); this.dlyIn = ac.createGain(); this.dlyIn.gain.value = 0.22; const fb = ac.createGain(); fb.gain.value = 0.38; const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
    this.dlyIn.connect(this.dly); this.dly.connect(dl); dl.connect(fb); fb.connect(this.dly); dl.connect(this.master); dl.connect(this.revIn);
    // Fläche über eigenen Filter, der bei jeder Kick kurz absinkt (Pumpen)
    this.padBus = ac.createGain(); this.padBus.gain.value = 0.5; this.padF = ac.createBiquadFilter(); this.padF.type = 'lowpass'; this.padF.frequency.value = 900; this.padBus.connect(this.padF); this.padF.connect(this.master); this.padF.connect(this.revIn);
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const resume = () => { if (this.on) ac.resume(); }; addEventListener('pointerdown', resume); addEventListener('keydown', resume);
  }
  start() { this.init(); this.ac.resume(); if (this.on) return; this.on = true; this.next = this.ac.currentTime + 0.1; this.timer = setInterval(() => this.tick(), 25); }
  stop() { this.on = false; clearInterval(this.timer); if (this.ac) this.ac.suspend(); }
  toggle() { this.want = !this.on; try { localStorage.setItem('wf_musik', this.want ? '1' : '0'); } catch (e) { /* privat */ } if (this.on) this.stop(); else this.start(); return this.on; }
  setSpeed(v) { this.speed = v; }
  // --- Klangerzeuger
  env(g, t, a, peak, d, sus, rel, end) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(peak * sus, t + a, d); g.gain.setTargetAtTime(0.0001, end, rel); }
  ep(m, t, dur, vel) { // E-Piano: Grundton plus kurz klingender Oberton, leichtes Tremolo
    const ac = this.ac, g = ac.createGain(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain(), trem = ac.createOscillator(), tg = ac.createGain();
    o1.type = 'sine'; o1.frequency.value = hz(m); o2.type = 'sine'; o2.frequency.value = hz(m) * 2.002; g2.gain.setValueAtTime(0.35 * vel, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    trem.frequency.value = 4.2; tg.gain.value = 0.12 * vel; trem.connect(tg); tg.connect(g.gain);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.master); g.connect(this.revIn); this.env(g, t, 0.006, 0.16 * vel, 0.5, 0.35, 0.35, t + dur);
    [o1, o2, trem].forEach(o => { o.start(t); o.stop(t + dur + 1.6); });
  }
  pad(notes, t, dur) { const ac = this.ac; notes.forEach(m => { [-6, 6].forEach(dt => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m + 12); o.detune.value = dt; o.connect(g); g.connect(this.padBus); this.env(g, t, 1.2, 0.022, 1.5, 0.8, 0.8, t + dur); o.start(t); o.stop(t + dur + 3); }); }); }
  bass(m, t, dur) { const ac = this.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; o.type = 'sine'; o.frequency.value = hz(m); o2.type = 'triangle'; o2.frequency.value = hz(m); o.connect(g); o2.connect(f); f.connect(g); g.connect(this.master); this.env(g, t, 0.01, 0.42, 0.25, 0.55, 0.08, t + dur); o.start(t); o2.start(t); o.stop(t + dur + 0.5); o2.stop(t + dur + 0.5); }
  pluck(m, t, dur) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.4); o.type = 'triangle'; o.frequency.value = hz(m); o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.dlyIn); g.connect(this.revIn); this.env(g, t, 0.005, 0.11, 0.25, 0.25, 0.2, t + dur); o.start(t); o.stop(t + dur + 1.2); }
  kick(t) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); o.connect(g); g.connect(this.master); g.gain.setValueAtTime(0.75, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38); o.start(t); o.stop(t + 0.4);
    this.padF.frequency.setValueAtTime(380, t); this.padF.frequency.linearRampToValueAtTime(900, t + 0.35); }
  noiseHit(t, type, f, peak, dec, rev) { const ac = this.ac, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; s.connect(b); b.connect(g); g.connect(this.master); if (rev) g.connect(this.revIn); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.05); }
  snare(t) { this.noiseHit(t, 'bandpass', 1700, 0.16, 0.16, true); const o = this.ac.createOscillator(), g = this.ac.createGain(); o.frequency.value = 190; o.connect(g); g.connect(this.master); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); o.start(t); o.stop(t + 0.1); }
  // --- Ablauf: 16tel-Raster, ein Akkord pro Takt, 8-Takt-Phrasen mit Melodie, alle 16 Takte zwei Takte ohne Schlagzeug
  play(i, t) {
    const M = this.mood, spb = 60 / M.bpm / 4, s16 = i % 16, bar = Math.floor(i / 16), ch = M.chords[bar % 4], phrase = bar % 16, drums = phrase < 14, busy = this.speed > 12;
    if (s16 === 0) { const dur = spb * 16; ch[1].forEach((m, k) => this.ep(m, t + k * 0.018, dur * 0.95, 0.8)); this.pad(ch[1].slice(1), t, dur); this.bass(ch[0], t, spb * 6); }
    if (s16 === 8 && Math.random() < 0.55) ch[1].slice(1).forEach((m, k) => this.ep(m + 12, t + k * 0.012, spb * 6, 0.45));
    if (s16 === 10) this.bass(Math.random() < 0.6 ? ch[0] : ch[0] + 7, t, spb * 3);
    if (s16 === 14 && Math.random() < 0.4) this.bass(ch[0] + (Math.random() < 0.5 ? 2 : -1), t, spb * 2);
    if (drums) {
      if (s16 === 0 || s16 === 7 || (s16 === 10 && Math.random() < 0.6)) this.kick(t);
      if (s16 === 4 || s16 === 12) this.snare(t);
      if (s16 % 2 === 0 || (busy && Math.random() < 0.5)) this.noiseHit(t, 'highpass', 7500, s16 % 4 === 2 ? 0.05 : 0.03, 0.04);
      if (s16 === 14 && Math.random() < 0.3) this.noiseHit(t, 'highpass', 6500, 0.04, 0.22);
    }
    // Melodie: zufälliger Gang durch die Tonleiter, nur in der zweiten Hälfte jeder Phrase und spärlich
    if (phrase % 8 >= 4 && s16 % 2 === 0 && Math.random() < (busy ? 0.36 : 0.26)) { this.mel = clamp(this.mel + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)], 0, M.scale.length - 1); this.pluck(M.scale[this.mel], t, spb * (2 + Math.floor(Math.random() * 4))); }
    if (Math.random() < 0.015) this.noiseHit(t, 'highpass', 3000, 0.012, 0.02); // leichtes Knistern wie von Vinyl
  }
  tick() {
    if (!this.on) return; const ac = this.ac, spb = 60 / this.mood.bpm / 4; this.tape.frequency.setTargetAtTime(3800 + clamp(this.speed, 0, 30) * 90, ac.currentTime, 0.5);
    if (this.next < ac.currentTime - 0.5) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.12) { const swing = this.step % 2 ? spb * 0.18 : 0; this.play(this.step, this.next + swing); this.next += spb; this.step++; }
  }
}
