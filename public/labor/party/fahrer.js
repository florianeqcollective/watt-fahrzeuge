// Mehr Detail am Fahrer (Stage 0.28.0, Wunsch Flo 08.12.2026, 18:20: „die sehen sehr generisch aus“, Vorbild: Fahrer im Video mit Schutzanzug, Atemfilter, Gurten, Tank).
// Alles generiert und mit Zweck: Visierrahmen und Atemfilter am Helm, Schulterpolster, gekreuzte Gurte mit Schnalle, Brusttasche, Gürtel mit Taschen,
// zwei kleine Tanks auf dem Rücken, Knieschoner und Stiefelsohlen mit Kappe. Die Teile hängen an Torso, Kopf und Fahrergruppe und bewegen sich mit.
import { toon, glowy, inked, box, ball, cylY, cylZ, rot, M } from './vehicles.js';

export function addFahrerDetail(rig, v, sitzend) {
  const strap = toon(0x2b2733), metal = M.steel, trim = glowy(v.pal.b, 0.3), tank = toon(0xb9bcc4), t = rig.torso, h = rig.head, d = rig.driver;
  // Kopf: Visierrahmen, Atemfilter mit Kinnstück, Stirnlampe
  inked(h, box(0.42, 0.2, 0.08, M.dark, 0, 0.25, -0.2), 0.08);
  inked(h, box(0.2, 0.13, 0.12, metal, 0, 0.06, -0.25), 0.1);
  [-1, 1].forEach(s => { inked(h, cylZ(0.06, 0.06, 0.12, M.dark, s * 0.14, 0.07, -0.26), 0.12); h.add(cylZ(0.035, 0.035, 0.125, metal, s * 0.14, 0.07, -0.265)); });
  h.add(box(0.1, 0.05, 0.05, M.lime, 0, 0.44, -0.2));
  // Augen hinter dem Visier: blinzeln und schauen in die Kurve (rig.update)
  rig.eyes = [-1, 1].map(s => { const e = box(0.065, 0.07, 0.02, M.dark, s * 0.08, 0.255, -0.285); e.userData.x0 = s * 0.08; h.add(e); return e; });
  // Torso: Schulterpolster, gekreuzte Gurte mit Schnalle, Brusttasche, Gürtel mit Taschen
  [-1, 1].forEach(s => {
    inked(t, box(0.22, 0.1, 0.28, trim, s * 0.3, 0.62, 0), 0.1);
    const g = box(0.05, 0.7, 0.04, strap, s * 0.0, 0.33, -0.16); rot(g, 0, 0, s * 0.3); inked(t, g, 0.1);
    inked(t, box(0.13, 0.1, 0.05, strap, s * 0.29, 0.1, -0.17), 0.1);
  });
  inked(t, box(0.1, 0.08, 0.05, metal, 0, 0.36, -0.19), 0.1);
  inked(t, box(0.16, 0.12, 0.04, trim, -0.13, 0.5, -0.17), 0.1);
  inked(t, box(0.58, 0.07, 0.34, strap, 0, 0.1, 0), 0.06); inked(t, box(0.1, 0.07, 0.04, metal, 0, 0.1, -0.18), 0.1);
  // Rücken: zwei Tanks mit Ventil und Gurt
  [-1, 1].forEach(s => { inked(t, cylY(0.075, 0.46, tank, s * 0.13, 0.36, 0.25), 0.07); t.add(cylY(0.03, 0.08, metal, s * 0.13, 0.62, 0.25)); });
  t.add(box(0.36, 0.05, 0.05, strap, 0, 0.3, 0.25));
  // Beine: Knieschoner und Stiefel mit Sohle und Kappe (nur sitzend, die Schwebe-Fahrzeuge haben eigene Beine)
  if (sitzend) [-1, 1].forEach(s => {
    inked(d, box(0.23, 0.1, 0.15, trim, s * 0.14, 0.2, -0.56), 0.1);
    inked(d, box(0.23, 0.05, 0.34, strap, s * 0.14, -0.05, -0.66), 0.06);
    inked(d, box(0.21, 0.1, 0.1, trim, s * 0.14, 0.08, -0.82), 0.1);
  });
}
