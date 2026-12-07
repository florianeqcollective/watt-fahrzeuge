// Karte der Gegenwind-Challenge (Idee I-08), gemeinsam für Rennen und Labor-Vorschau.
// Intuitiv (Kevin, 07.12.2026: „es soll intuitiv gut machbar sein“): Leistungsskala 0 bis 200 % mit grünem Zielbereich und Nadel,
// großer Ladebalken (grün = lädt, orange = läuft leer), klare Ansage mehr/weniger treten.
import { inBand } from './gegenwind.js';

const CSS = `
.gwc .t{font-weight:900;font-size:14px;letter-spacing:.5px;color:#ffd21f;text-shadow:2px 2px 0 #000}
.gwc .row{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.gwc .big{font-size:18px;font-weight:900;text-shadow:2px 2px 0 #000}
.gwc .sub{color:#c8c0ee;font-size:12px;font-weight:600}
.gwc .gauge{position:relative;height:18px;background:#1d1740;border:2px solid #000;border-radius:9px;margin:7px 0 1px}
.gwc .zone{position:absolute;top:0;bottom:0;background:rgba(198,255,61,.5);border-left:2px solid #c6ff3d;border-right:2px solid #c6ff3d}
.gwc .needle{position:absolute;top:-6px;bottom:-6px;width:5px;margin-left:-2.5px;background:#fff;border:1px solid #000;border-radius:3px;box-shadow:0 0 8px #fff;transition:left .15s linear}
.gwc .scale{display:flex;justify-content:space-between;font-size:10px;color:#a59fc9;font-weight:700}
.gwc .charge{position:relative;height:24px;background:#1d1740;border:2px solid #000;border-radius:12px;overflow:hidden;margin-top:7px}
.gwc .charge i{position:absolute;left:0;top:0;bottom:0;transition:width .15s linear}
.gwc .charge span{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;font-size:13px;color:#fff;text-shadow:1px 1px 0 #000,0 0 6px #000}
.gwc .key{color:#48e8ff;font-size:12px;font-weight:700;margin-top:4px}`;
let injected = false;
const ICO = { sprint: '⚡', steady: '🎯', easy: '🍃' };
const pos = x => Math.max(0, Math.min(100, (x / 2) * 100)); // Skala 0 bis 200 % der FTP

// gw: Zustand aus gegenwind.js (phase offer oder hold), ftp in W, keyR: eingestellter Wert bei Tastensteuerung oder null
export function gwCard(gw, ftp, keyR) {
  if (!injected && typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); injected = true; }
  const ty = gw.type, sprint = ty.hi === Infinity, rel = gw.relS, ok = inBand(rel, ty), hi = rel > ty.hi;
  const range = sprint ? 'ab ' + Math.round(ty.lo * 100) + ' %' : Math.round(ty.lo * 100) + '–' + Math.round(ty.hi * 100) + ' %';
  const watt = sprint ? 'ab ' + Math.round(ty.lo * ftp) + ' W' : Math.round(ty.lo * ftp) + '–' + Math.round(ty.hi * ftp) + ' W';
  const zl = pos(ty.lo), zr = pos(Math.min(ty.hi, 2));
  const gauge = `<div class="gauge"><span class="zone" style="left:${zl}%;width:${zr - zl}%"></span><span class="needle" style="left:${pos(rel)}%"></span></div><div class="scale"><span>0 %</span><span>jetzt ${Math.round(rel * 100)} %</span><span>200 %</span></div>`;
  const key = keyR != null ? `<div class="key">↑/↓ ändern die Leistung um 5 % · eingestellt ${Math.round(keyR * 100)} %</div>` : '';
  if (gw.phase === 'offer') return { cls: '', html: `<div class="t">${ICO[ty.id]} GEGENWIND-CHALLENGE · ${ty.name.toUpperCase()}</div><div class="row"><div class="big">Fahr in den grünen Bereich!</div><div class="sub">noch ${Math.ceil(gw.wait)} s</div></div><div class="sub">${range} deiner FTP = ${watt} · dort lädt sich der Sturm auf</div>${gauge}${key}` };
  const pct = Math.round(gw.charge * 100);
  const head = ok ? '⚡ LÄDT, bleib im grünen Bereich' : hi ? '↓ WENIGER TRETEN, der Sturm verliert Ladung' : '↑ MEHR TRETEN, der Sturm verliert Ladung';
  const bar = ok ? 'linear-gradient(90deg,#46d36b,#c6ff3d)' : 'linear-gradient(90deg,#ff7a1f,#ffd21f)';
  return { cls: ok ? 'good' : 'bad', html: `<div class="t" style="color:${ok ? '#c6ff3d' : '#ffb14a'}">${head}</div>${gauge}<div class="charge"><i style="width:${pct}%;background:${bar}"></i><span>🌪️ Sturm geladen: ${pct} %</span></div><div class="row"><div class="sub">${ty.name}: ${range} = ${watt}</div><div class="sub">noch ${Math.ceil(Math.max(0, gw.left))} s</div></div>${key}` };
}
