// Autobahn-Verkehr auf Yas Marina (Kevin, 12.12.2026: „autobahnfeeling mit schleichern, die man überholen muss“).
// Reine Logik ohne Darstellung: langsame Fahrzeuge auf festen Spuren, die eine Spur blockieren. Wer dahinter hängt, muss wechseln.
// Strecken-Distanz s der Schleicher liegt immer in [0, LEN); Fahrer zählen über mehrere Runden, darum Abstand mit wrapRel.
export const TRAFFIC = {
  kinds: [
    { id: 'lkw', len: 9, v: [8.5, 10.5] },     // Lastwagen
    { id: 'transporter', len: 6, v: [10, 12.5] },
    { id: 'kombi', len: 4.6, v: [11, 13.5] },  // Sonntagsfahrer
    { id: 'wohnmobil', len: 7, v: [9.5, 12] }, // mit Fahrrädern am Heck
  ],
  gap: 22,            // m Mindestabstand zum Vordermann derselben Spur
  laneEvery: [18, 40], // s zwischen zwei Spurwechseln eines Schleichers
  free: 18,           // m frei vor und hinter ihm auf der Zielspur, sonst kein Wechsel
};

export const wrapRel = (d, len) => { d = ((d % len) + len) % len; return d > len / 2 ? d - len : d; };

// n Schleicher gleichmäßig verteilt, nicht im Startbereich. Spurwahl wie auf der Autobahn: meist rechts, manchmal Mitte, selten links.
export function createTraffic(n, len, lanes, rnd) {
  const out = [], span = len - 300;
  for (let i = 0; i < n; i++) {
    const kind = TRAFFIC.kinds[Math.floor(rnd() * TRAFFIC.kinds.length)], u = rnd();
    const lane = u < 0.55 ? 2 : u < 0.88 ? 1 : 0;
    const v = kind.v[0] + rnd() * (kind.v[1] - kind.v[0]);
    out.push({ traffic: true, id: 't' + i, kind: kind.id, len: kind.len, s: 200 + span * (i + rnd() * 0.5) / n, lane, lat: lanes[lane], vCruise: v, v, laneIn: TRAFFIC.laneEvery[0] + rnd() * 20, blink: 0, finished: false });
  }
  return out;
}

// Ein Schritt. racers: Fahrer des Rennens (s über mehrere Runden). Schleicher halten Abstand, bremsen für Langsamere vor sich
// und wechseln ab und zu mit Blinker die Spur, wenn dort Platz ist.
export function stepTraffic(list, dt, racers, len, lanes, rnd) {
  const busy = (me, lane, ahead, behind) => {
    for (const q of list) if (q !== me && q.lane === lane) { const d = wrapRel(q.s - me.s, len); if (d > -behind && d < ahead) return true; }
    for (const r of racers) if (!r.finished) { const d = wrapRel(r.s - me.s, len); if (Math.abs(r.lat - lanes[lane]) < 2.4 && d > -behind && d < ahead) return true; }
    return false;
  };
  for (const t of list) {
    let vT = t.vCruise;
    for (const q of list) if (q !== t && Math.abs(q.lat - t.lat) < 2.2) { const d = wrapRel(q.s - t.s, len); if (d > 0 && d < TRAFFIC.gap) vT = Math.min(vT, q.v * (d / TRAFFIC.gap)); }
    for (const r of racers) if (!r.finished && Math.abs(r.lat - t.lat) < 2.2) { const d = wrapRel(r.s - t.s, len); if (d > 0 && d < t.len + 6) vT = Math.min(vT, r.v * 0.9); }
    t.v += (vT - t.v) * Math.min(1, dt * 1.5); t.v = Math.max(0, t.v);
    t.s = ((t.s + t.v * dt) % len + len) % len;
    // Spurwechsel: erst 2 s blinken, dann rüberziehen
    if (t.blink > 0) { t.blink -= dt; if (t.blink <= 0) t.lane = t.next; }
    else if ((t.laneIn -= dt) <= 0) {
      t.laneIn = TRAFFIC.laneEvery[0] + rnd() * (TRAFFIC.laneEvery[1] - TRAFFIC.laneEvery[0]);
      const opts = [t.lane - 1, t.lane + 1].filter(k => k >= 0 && k < lanes.length);
      const k = opts.length > 1 ? (rnd() < 0.7 ? Math.max(...opts) : Math.min(...opts)) : opts[0]; // wie auf der Autobahn: lieber nach rechts
      if (k != null && !busy(t, k, TRAFFIC.free + t.len, TRAFFIC.free)) { t.next = k; t.blink = 2; t.blinkDir = k < t.lane ? 1 : -1; }
    }
    const want = lanes[t.lane]; t.lat += Math.max(-2.2 * dt, Math.min(2.2 * dt, want - t.lat));
  }
}
