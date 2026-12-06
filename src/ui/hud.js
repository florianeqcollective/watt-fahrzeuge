import { THEME } from '../render/theme.js';
import { GATE_TYPES } from '../core/challenges.js';
import { zoneOf } from '../core/model.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Comic-Text: dicke dunkle Kontur, helle Füllung. */
function ink(g, text, x, y, size, fill, { align = 'left', weight = 900, stroke = 6 } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.lineJoin = 'round';
  g.lineWidth = stroke;
  g.strokeStyle = THEME.ink;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

/** Schräges Comic-Feld mit Neonrand. */
function panel(g, x, y, w, h, edge = THEME.neonCyan) {
  const sk = 18;
  g.beginPath();
  g.moveTo(x + sk, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w - sk, y + h);
  g.lineTo(x, y + h);
  g.closePath();
  g.fillStyle = 'rgba(12,6,32,.82)';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = edge;
  g.stroke();
}

function burst(g, cx, cy, r, color) {
  g.beginPath();
  const n = 14;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r * 0.62 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = THEME.ink;
  g.stroke();
}

const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Zeichnet die Anzeige. view: { focus, race, challenge, banners, phase, countdown, timeScale, human, speedFx, profile }
 */
export function drawHud(g, W, H, view) {
  g.clearRect(0, 0, W, H);
  const { race, challenge, focus } = view;
  if (!race || !focus) return;
  const track = challenge.track;

  // Tempolinien bei hoher Geschwindigkeit oder Bonus
  const boosted = focus.effects.length > 0;
  const sp = Math.min(1, focus.st.v / 18) * 0.5 + (boosted ? 0.4 : 0);
  if (sp > 0.25) {
    g.strokeStyle = `rgba(255,255,255,${(sp - 0.2) * 0.25})`;
    g.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + view.t * 0.2;
      const r0 = Math.min(W, H) * (0.45 + 0.1 * Math.sin(i * 7));
      const r1 = r0 + 60 + 120 * sp;
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(a) * r0 * 1.5, H / 2 + Math.sin(a) * r0);
      g.lineTo(W / 2 + Math.cos(a) * r1 * 1.5, H / 2 + Math.sin(a) * r1);
      g.stroke();
    }
  }

  // ---- Werte des beobachteten Fahrers (oben rechts) ----
  const px = Math.max(10, W - 440);
  const py = view.top + 8;
  panel(g, px, py, 430, 178);
  const realP = focus.ai ? focus.rel * focus.body.ftp : view.human.power;
  const pct = focus.rel * 100;
  ink(g, `${Math.round(focus.st.v * 3.6)}`, px + 40, py + 74, 64, '#ffffff');
  ink(g, 'km/h', px + 40 + g.measureText(`${Math.round(focus.st.v * 3.6)}`).width + 8, py + 74, 20, THEME.neonCyan, { stroke: 4 });
  ink(g, `${Math.round(realP)} W`, px + 250, py + 40, 30, THEME.neonYellow);
  ink(g, `${Math.round(focus.cad)} rpm`, px + 250, py + 78, 30, THEME.neonMagenta);
  g.font = `700 13px ${FONT}`;
  g.fillStyle = '#c9b8ff';
  g.textAlign = 'left';
  const grade = track.grade(focus.st.x) * 100;
  g.fillText(`${Math.round(pct)} % FTP · ${zoneOf(pct)} · ${(realP / focus.body.mass).toFixed(1)} W/kg`, px + 40, py + 104);
  g.fillText(`Steigung ${grade >= 0 ? '+' : ''}${grade.toFixed(1)} %  ·  Effizienz ${Math.round(focus.eff * 100)} %`, px + 40, py + 124);
  // Reserve
  const frac = focus.w / focus.wmax;
  g.fillStyle = '#251447';
  g.fillRect(px + 40, py + 136, 330, 8);
  g.fillStyle = frac > 0.3 ? THEME.neonYellow : '#ff4d6d';
  g.fillRect(px + 40, py + 136, 330 * Math.max(0, frac), 8);
  g.fillStyle = '#c9b8ff';
  g.font = `700 11px ${FONT}`;
  g.fillText(focus.ai ? 'Reserve' : 'Reserve (geschätzt)', px + 40, py + 160);
  // aktive Boni
  let ex = px + 150;
  for (const f of focus.effects) {
    const col = THEME.gate[f.kind];
    g.fillStyle = col;
    g.fillRect(ex, py + 148, 64, 20);
    g.fillStyle = THEME.ink;
    g.font = `900 12px ${FONT}`;
    g.fillText(`${GATE_TYPES[f.kind].name.slice(0, 7)} ${Math.ceil(f.left)}s`, ex + 4, py + 163);
    ex += 70;
  }

  // ---- Uhr und Zeitraffer (Mitte oben) ----
  const label = view.phase === 'countdown' ? `${Math.ceil(view.countdown)}` : fmtT(race.time);
  panel(g, W / 2 - 90, view.top + 8, 180, 52, THEME.neonMagenta);
  ink(g, label, W / 2, view.top + 46, 34, '#ffffff', { align: 'center' });
  if (view.timeScale > 1) ink(g, `×${view.timeScale}`, W / 2 + 100, view.top + 40, 24, THEME.neonYellow, { stroke: 4 });

  // ---- Tor-Hinweis ----
  const gates = challenge.gates;
  let idx = -1;
  for (let i = 0; i < gates.length; i++) {
    if (focus.collected.has(i)) continue;
    if (focus.st.x <= gates[i].at + gates[i].len) { idx = i; break; }
  }
  if (idx >= 0 && view.phase !== 'countdown') {
    const gt = gates[idx];
    const type = GATE_TYPES[gt.type];
    const inside = focus.st.x >= gt.at;
    const dist = Math.max(0, gt.at - focus.st.x);
    const hint = { sprint: 'über 130 % FTP und über 100 rpm', flow: '70 bis 105 % FTP bei über 95 rpm', grind: 'über 95 % FTP bei unter 72 rpm' }[gt.type];
    const bw = 400;
    panel(g, W / 2 - bw / 2, view.top + 68, bw, 54, THEME.gate[gt.type]);
    ink(g, inside ? `${type.name.toUpperCase()}-TOR: JETZT!` : `${type.name.toUpperCase()}-TOR in ${Math.round(dist)} m`, W / 2, view.top + 94, 22, THEME.gate[gt.type], { align: 'center', stroke: 5 });
    g.font = `700 13px ${FONT}`;
    g.fillStyle = '#e6dcff';
    g.textAlign = 'center';
    g.fillText(hint, W / 2, view.top + 114);
    if (inside) {
      const pr = (focus.progress.get(idx) ?? 0) / type.need;
      g.fillStyle = '#251447';
      g.fillRect(W / 2 - 200, view.top + 120, 400, 6);
      g.fillStyle = THEME.gate[gt.type];
      g.fillRect(W / 2 - 200, view.top + 120, 400 * Math.min(1, pr), 6);
    }
    g.textAlign = 'left';
  }

  // ---- Bonus-Popups ----
  for (const b of view.banners) {
    const k = b.age / 2;
    const s = 0.6 + Math.min(1, b.age * 4) * 0.5;
    g.save();
    g.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
    g.translate(W / 2, H * 0.42 - b.age * 20);
    g.rotate(-0.08);
    g.scale(s, s);
    burst(g, 0, 0, 170, THEME.gate[b.kind]);
    ink(g, `${b.name.toUpperCase()}!`, 0, 18, 56, '#ffffff', { align: 'center', stroke: 9 });
    g.restore();
  }

  // ---- Countdown groß ----
  if (view.phase === 'countdown') {
    ink(g, `${Math.ceil(view.countdown)}`, W / 2, H * 0.4, 150, THEME.neonYellow, { align: 'center', stroke: 14 });
  }

  // ---- Unten: Rangliste und Höhenprofil ----
  const ly = H - 188;
  g.fillStyle = 'rgba(12,6,32,.86)';
  g.fillRect(0, ly, W, 188);
  g.fillStyle = THEME.neonCyan;
  g.fillRect(0, ly, W, 3);
  const rank = race.ranking();
  g.font = `800 11px ${FONT}`;
  g.fillStyle = '#c9b8ff';
  g.textAlign = 'left';
  g.fillText('RANG · FAHRER · TEMPO · STRECKE', 16, ly + 20);
  rank.forEach((e, i) => {
    const y = ly + 28 + i * 26;
    const sel = e === focus;
    g.fillStyle = sel ? 'rgba(80,40,160,.9)' : 'rgba(30,16,66,.9)';
    g.fillRect(14, y, 480, 22);
    g.fillStyle = e.color;
    g.fillRect(14, y, 6, 22);
    g.fillStyle = '#fff';
    g.font = `800 13px ${FONT}`;
    g.fillText(`${i + 1}. ${e.name}`, 30, y + 16);
    g.font = `700 13px ${FONT}`;
    g.fillText(`${Math.round(e.st.v * 3.6)} km/h`, 210, y + 16);
    g.fillText(e.finish !== null ? `Ziel ${fmtT(e.finish)}` : `${(e.st.x / 1000).toFixed(2)} km`, 300, y + 16);
    g.fillStyle = THEME.neonYellow;
    g.fillText('◆'.repeat(e.collected.size), 400, y + 16);
  });
  const x0 = 520;
  const pw = W - x0 - 20;
  if (pw > 200) {
    const [lo, hi] = view.elevRange;
    const yy = (d) => ly + 28 + 140 - 10 - ((track.elevation(d) - lo) / (hi - lo + 1)) * 110;
    const xx = (d) => x0 + (d / track.length) * pw;
    g.fillStyle = 'rgba(30,16,66,.9)';
    g.fillRect(x0, ly + 28, pw, 140);
    g.beginPath();
    g.moveTo(x0, ly + 168);
    for (let d = 0; d <= track.length; d += track.length / 120) g.lineTo(xx(d), yy(d));
    g.lineTo(x0 + pw, ly + 168);
    g.closePath();
    g.fillStyle = '#3b1a73';
    g.fill();
    g.strokeStyle = THEME.neonMagenta;
    g.lineWidth = 2;
    g.beginPath();
    for (let d = 0; d <= track.length; d += track.length / 120) (d ? g.lineTo(xx(d), yy(d)) : g.moveTo(xx(d), yy(d)));
    g.stroke();
    gates.forEach((gt, i) => {
      g.fillStyle = focus.collected.has(i) ? '#6b5a8f' : THEME.gate[gt.type];
      g.fillRect(xx(gt.at), yy(gt.at) - 22, Math.max(4, (gt.len / track.length) * pw), 6);
    });
    rank.forEach((e) => {
      const d = Math.min(track.length, e.st.x);
      g.fillStyle = e.color;
      g.beginPath();
      g.arc(xx(d), yy(d), e === focus ? 8 : 5, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = THEME.ink;
      g.stroke();
    });
    g.fillStyle = '#c9b8ff';
    g.font = `800 11px ${FONT}`;
    g.fillText(`${challenge.name.toUpperCase()} · ${(track.length / 1000).toFixed(1)} km · ${Math.round(hi - lo)} m Höhe`, x0, ly + 20);
  }
}
