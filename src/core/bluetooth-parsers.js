/** Reine Parser für Bluetooth-Daten von Smarttrainern (testbar ohne Gerät). */

/** FTMS Indoor Bike Data (0x2AD2). */
export function parseIndoorBikeData(dv) {
  const f = dv.getUint16(0, true);
  let o = 2;
  const r = {};
  if (!(f & 1)) o += 2; // Momentangeschwindigkeit
  if (f & 2) o += 2; // Durchschnittsgeschwindigkeit
  if (f & 4) { r.cadence = dv.getUint16(o, true) / 2; o += 2; }
  if (f & 8) o += 2;
  if (f & 16) o += 3; // Distanz
  if (f & 32) o += 2; // Widerstand
  if (f & 64) { r.power = dv.getInt16(o, true); o += 2; }
  return r;
}

/** Cycling Power Measurement (0x2A63). Kadenz aus Kurbelumdrehungen, braucht den vorherigen Wert. */
export function makeCyclingPowerParser() {
  let prev = null;
  return function parse(dv) {
    const f = dv.getUint16(0, true);
    const r = { power: dv.getInt16(2, true) };
    let o = 4;
    if (f & 1) o += 1;
    if (f & 4) o += 2;
    if (f & 16) o += 6;
    if (f & 32) {
      const rev = dv.getUint16(o, true);
      const t = dv.getUint16(o + 2, true);
      if (prev) {
        const dr = (rev - prev.rev + 65536) % 65536;
        const dt = (t - prev.t + 65536) % 65536;
        if (dt > 0 && dt < 4096) r.cadence = (dr / dt) * 1024 * 60;
      }
      prev = { rev, t };
    }
    return r;
  };
}
