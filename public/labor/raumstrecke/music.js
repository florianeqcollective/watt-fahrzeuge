// Weltraum-Musik, live im Browser erzeugt (eigene Komposition, keine fremden Stuecke): weite Flaechen, warmer Bass,
// perlende Arpeggios mit Echo, ruhiger Puls. Je Strecke eine eigene Tonart und ein eigenes Tempo. Bedienung wie die Party-Musik:
// want/on, start(), stop(), toggle(), setSpeed(v). An/aus merkt sich der Browser (wf_musik).
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// vier Akkorde je Stimmung: [Bass, Akkordtoene]
export const MOODS = {
  stadt: { bpm: 92, chords: [[33, [57, 60, 64, 67]], [29, [57, 60, 65, 69]], [36, [55, 60, 64, 67]], [31, [55, 59, 62, 67]]] },   // a-Moll: Am7 F C G
  mond: { bpm: 78, chords: [[38, [57, 62, 65, 69]], [34, [58, 62, 65, 69]], [41, [57, 60, 65, 69]], [36, [55, 60, 64, 67]]] },    // d-Moll: Dm Bb F C
  mine: { bpm: 86, chords: [[40, [59, 64, 67, 71]], [36, [60, 64, 67, 71]], [43, [59, 62, 67, 71]], [38, [57, 62, 66, 69]]] },    // e-Moll: Em C G D
  pilz: { bpm: 96, chords: [[41, [60, 65, 69, 72]], [38, [62, 65, 69, 72]], [34, [58, 62, 65, 70]], [36, [60, 64, 67, 72]]] },    // F-Dur: F Dm Bb C
};

export class SpaceMusic {
  constructor(mood) {
    this.mood = MOODS[mood] || MOODS.stadt; this.ctx = null; this.on = false; this.speed = 0; this.step = 0; this.next = 0; this.timer = null;
    let w = null; try { w = localStorage.getItem('wf_musik'); } catch (e) { /* ohne Speicher */ }
    this.want = w !== '0';
  }
  start() {
    if (this.on || !this.want) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = this.ctx || new AC(); if (c.state === 'suspended') c.resume();
    this.out = c.createGain(); this.out.gain.value = 0; this.out.gain.linearRampToValueAtTime(0.5, c.currentTime + 2.5);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; this.out.connect(comp); comp.connect(c.destination);
    // Echo (punktierte Achtel) und kuenstlicher Hall
    const beat = 60 / this.mood.bpm;
    this.delay = c.createDelay(2); this.delay.delayTime.value = beat * 0.75; const fb = c.createGain(); fb.gain.value = 0.42; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600;
    this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.out);
    const len = c.sampleRate * 3.2, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = buf; const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg); rg.connect(this.out);
    this.on = true; this.step = 0; this.next = c.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); const c = this.ctx, o = this.out; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => { try { o.disconnect(); } catch (e) { /* schon getrennt */ } }, 1500); }
  toggle() { this.want = !this.want; try { localStorage.setItem('wf_musik', this.want ? '1' : '0'); } catch (e) { /* ohne Speicher */ } if (this.want) this.start(); else this.stop(); return this.want; }
  setSpeed(v) { this.speed = clamp(v / 32, 0, 1.3); }
  tone(type, f, t, dur, vol, dest, opts) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); opts = opts || {};
    o.type = type; o.frequency.setValueAtTime(f, t); if (opts.detune) o.detune.value = opts.detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (opts.att || 0.01)); g.gain.setTargetAtTime(0, t + dur * (opts.hold || 0.3), dur * (opts.rel || 0.3));
    let node = g;
    if (opts.cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(opts.cut, t); if (opts.sweep) fl.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur); fl.Q.value = opts.q || 0.7; g.connect(fl); node = fl; }
    o.connect(g); (dest || [this.out]).forEach(d => node.connect(d)); o.start(t); o.stop(t + dur * 2.2 + 0.3);
  }
  noise(t, dur, vol, hp) {
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t);
  }
  schedule() {
    const c = this.ctx, M = this.mood, s16 = 60 / M.bpm / 4;
    while (this.next < c.currentTime + 0.25) {
      const t = this.next, st = this.step % 16, bar = Math.floor(this.step / 16), ch = M.chords[bar % 4], sect = Math.floor(bar / 8) % 4, drive = this.speed;
      // Flaeche: zwei leicht verstimmte Saegezaehne je Akkordton, langsam aufgehender Filter
      if (st === 0) for (const n of ch[1]) for (const dt of [-7, 7]) this.tone('sawtooth', hz(n), t, s16 * 16, 0.028, [this.out, this.rev], { att: 0.9, hold: 0.8, rel: 0.5, cut: 500 + 500 * drive, sweep: 1100 + 900 * drive, detune: dt });
      // Bass: Grundton, weich pulsierend
      if (st % 4 === 0 || (st === 14 && sect > 0)) this.tone('triangle', hz(ch[0]), t, s16 * 3.4, 0.2, [this.out], { hold: 0.5, rel: 0.25 });
      if (st % 8 === 0) this.tone('sine', hz(ch[0] - 12), t, s16 * 7, 0.16, [this.out], { hold: 0.6, rel: 0.3 });
      // Arpeggio: perlende Toene mit Echo, Muster wechselt je Abschnitt
      const pat = [[0, 2, 1, 3, 2, 1, 3, 2], [0, 1, 2, 3, 2, 3, 1, 2], [3, 2, 1, 0, 1, 2, 3, 1], [0, 2, 3, 2, 1, 3, 2, 0]][sect];
      if (st % 2 === 0 && (sect > 0 || bar % 8 > 1)) { const n = ch[1][pat[(st / 2) % 8]] + (st % 8 === 6 ? 12 : 0) + 12; this.tone('triangle', hz(n), t, s16 * 2.2, 0.06 + 0.03 * drive, [this.out, this.delay, this.rev], { hold: 0.25, rel: 0.22, cut: 2400 + 2200 * drive }); }
      // Melodie-Tupfer in jedem zweiten Abschnitt
      if (sect % 2 === 1 && (st === 0 || st === 6 || st === 10)) { const n = ch[1][(bar + st) % 4] + 24; this.tone('sine', hz(n), t, s16 * 6, 0.05, [this.delay, this.rev], { att: 0.03, hold: 0.5, rel: 0.4 }); }
      // Puls: weiche Bassdrum, Hi-Hat, dezenter Klatscher; setzt erst nach dem Vorspiel ein
      if (bar >= 2) {
        if (st % 8 === 0 || (st === 10 && sect === 3)) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.32); }
        if (st % 2 === 0) this.noise(t, 0.035, st % 4 === 2 ? 0.05 : 0.025, 7500);
        if (st === 4 || st === 12) this.noise(t, 0.16, 0.07, 1800);
      }
      this.next += s16; this.step++;
    }
  }
}
