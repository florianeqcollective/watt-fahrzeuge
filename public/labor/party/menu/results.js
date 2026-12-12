// Ergebnisliste nach dem Rennen mit Gesamtstand über alle Läufe dieser Sitzung.
import { TRACKS } from '../tracks.js';
import { $, esc } from './dom.js';
import { addRace, gpDone, nextTrackId } from '../grandprix.js';
import { gpTable, trackIdx } from './grandprix.js';
import { summary, moonPct, moonScale, MOON_KM, MOON_MARKS, ZONE_COLORS } from '../bilanz.js';

export function renderResults(menu, el, race) {
  const rk = race.ranking(), tr = race.track.def;
  if (!race.aborted && !race.seriesCounted) { race.seriesCounted = true; rk.forEach(r => { menu.series[r.name] = (menu.series[r.name] || 0) + r.points; }); } // abgebrochene Rennen zählen nicht
  // Grand Prix: Ergebnis einmal eintragen, wenn dieses Rennen das nächste der Serie war
  const L = menu.lobby, G = !race.aborted && menu.gpState && !(L && L.online) && nextTrackId(menu.gpState) === tr.id ? menu.gpState : null;
  if (G && !race.gpCounted) { race.gpCounted = true; addRace(G, rk.map((r, i) => ({ name: r.name, points: r.points, place: i + 1 }))); }
  el.classList.add('over');
  const fmt = t => { const m = Math.floor(t / 60); const s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
  // Deine Bilanz (Kevin, 09.12.2026): gefahrene Kilometer, aktive Kilokalorien (ohne Pulsmesser aus der Leistung geschätzt), Höhenmeter
  const me = rk.find(r => r.isPlayer), B = me ? summary(race, me) : null, de = (x, n) => x.toFixed(n).replace('.', ',');
  // Auswertung (Kevin, 12.12.2026): Kalorien, echte Strecke, Durchschnittsleistung, Zonen, Anteil am Weg zum Mond (über alle Fahrten gesammelt)
  let moonKm = 0; if (B) { try { moonKm = +localStorage.getItem('wf_mond_km') || 0; if (!race.moonCounted) { race.moonCounted = true; moonKm += B.realKm; localStorage.setItem('wf_mond_km', moonKm.toFixed(3)); } } catch (e) { moonKm = B.realKm; } }
  const pct = x => (x < 0.01 ? de(x, 4) : x < 1 ? de(x, 3) : de(x, 1)) + ' %', mmss = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
  const moonSvg = () => { const q = t => [70 + 660 * t, 96 - 150 * t * (1 - t)], [mx, my] = q(moonScale(moonKm)), stars = Array.from({ length: 46 }, (_, k) => `<circle cx="${(k * 97.3) % 800}" cy="${(k * 53.7) % 150}" r="${0.5 + (k % 3) * 0.4}" fill="#fff" opacity="${0.25 + (k % 5) * 0.12}"/>`).join('');
    const marks = MOON_MARKS.slice(0, -1).map(([km, name], k) => { const [x, y] = q(moonScale(km)); return `<circle cx="${x}" cy="${y}" r="3.5" fill="#ffe27a"/><text x="${x}" y="${y + (k % 2 ? 26 : -12)}" text-anchor="middle" font-size="11" fill="#cfd6ee">${name}</text><text x="${x}" y="${y + (k % 2 ? 39 : -25)}" text-anchor="middle" font-size="10" fill="#8f98b8">${km.toLocaleString('de-DE')} km</text>`; }).join('');
    return `<svg viewBox="0 0 800 150" style="width:100%;height:auto;display:block;border-radius:12px;background:linear-gradient(90deg,#0b1030,#140c3c 60%,#1a1238)">${stars}
<path d="M70 96 Q400 21 730 96" fill="none" stroke="#5a6aa8" stroke-width="2" stroke-dasharray="3 7"/>
<path d="M70 96 Q${70 + 330 * moonScale(moonKm)} ${96 - 75 * moonScale(moonKm)} ${mx} ${my}" fill="none" stroke="#ffb020" stroke-width="3" stroke-linecap="round"/>
<defs><radialGradient id="gE" cx="35%" cy="35%"><stop offset="0" stop-color="#8fe0ff"/><stop offset="0.6" stop-color="#2a7fd6"/><stop offset="1" stop-color="#123a7a"/></radialGradient><radialGradient id="gM" cx="35%" cy="35%"><stop offset="0" stop-color="#fafafa"/><stop offset="1" stop-color="#8d93a3"/></radialGradient></defs>
<circle cx="52" cy="104" r="34" fill="url(#gE)"/><path d="M34 92 q10 -9 20 -2 q6 8 -4 13 q-12 3 -16 -11z M56 112 q9 -3 13 5 q-3 9 -11 6z" fill="#3fbf6a" opacity=".85"/><text x="52" y="146" text-anchor="middle" font-size="12" fill="#cfd6ee">Erde</text>
<circle cx="748" cy="96" r="22" fill="url(#gM)"/><circle cx="741" cy="90" r="4" fill="#9aa0b0"/><circle cx="755" cy="101" r="5.5" fill="#9aa0b0"/><circle cx="747" cy="107" r="2.5" fill="#9aa0b0"/><text x="748" y="134" text-anchor="middle" font-size="12" fill="#cfd6ee">Mond</text>
${marks}
<circle cx="${mx}" cy="${my}" r="13" fill="#ffb020" opacity=".25"/><circle cx="${mx}" cy="${my}" r="6.5" fill="#fff" stroke="#ffb020" stroke-width="3"/><text x="${Math.min(700, Math.max(110, mx))}" y="${my - 16}" text-anchor="middle" font-size="13" font-weight="800" fill="#ffe27a">Du: ${de(moonKm, moonKm < 100 ? 1 : 0)} km</text></svg>`; };
  const zoneBar = B && B.secs > 0 ? `<div style="display:flex;height:22px;border-radius:8px;overflow:hidden;margin:6px 0 8px">${B.zones.map((z, k) => z.pct > 0 ? `<i style="display:block;width:${z.pct}%;background:${ZONE_COLORS[k]}" title="Zone ${z.z} ${z.name}"></i>` : '').join('')}</div>
<div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px">${B.zones.map((z, k) => `<span style="opacity:${z.pct > 0 ? 1 : 0.45}"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${ZONE_COLORS[k]};margin-right:5px"></i>Z${z.z} ${z.name}: <b>${Math.round(z.pct)} %</b> (${mmss(z.secs)})</span>`).join('')}</div>` : '';
  const bil = B ? `<div class="card bil" style="grid-template-columns:repeat(4,1fr)"><div><b>≈ ${Math.round(B.kcal)} kcal</b><span>aktiv, geschätzt aus ${Math.round(B.kj)} kJ am Pedal (kein Pulsmesser)</span></div><div><b>≈ ${de(B.realKm, 2)} km</b><span>echte Strecke: so weit wärst du mit dieser Leistung auf dem Rennrad gekommen (Ebene, kein Wind). Im Spiel: ${de(B.km, 2)} km</span></div><div><b>${Math.round(B.avgW)} W</b><span>im Schnitt über ${mmss(B.secs)} min${me.ftp ? ' · ' + Math.round(B.avgW / me.ftp * 100) + ' % deiner FTP' : ''}</span></div><div><b>${Math.round(B.up)} m</b><span>Höhenmeter</span></div></div>
<div class="card"><b>Zonenverteilung</b> <span class="muted" style="font-size:12px">Zeit je Leistungszone, nach deiner FTP</span>${zoneBar}</div>
<div class="card"><b>Dein Weg zum Mond</b> <span class="muted" style="font-size:12px">diese Fahrt: ${pct(moonPct(B.realKm))} · alle Fahrten auf diesem Gerät: ${de(moonKm, 1)} km = <b>${pct(moonPct(moonKm))}</b> von ${MOON_KM.toLocaleString('de-DE')} km. Die Skala ist gestaucht, sonst sähe man am Anfang nichts.</span><div style="margin-top:8px">${moonSvg()}</div></div>` : '';
  el.innerHTML = `<div class="wrap"><h2>${race.aborted ? 'Auswertung' : 'Ergebnis'} · ${tr.name}</h2><p class="sub">${race.aborted ? 'Rennen vorzeitig beendet: zählt nicht für den Gesamtstand.' : race.laps + ' Runden · Gesamtstand zählt über alle Läufe dieser Sitzung.'}</p>
${bil}
<div class="card"><table class="res"><tr><th>#</th><th>Fahrer</th><th>Fahrzeug</th><th>Zeit</th><th>Punkte</th><th>Gesamt</th><th>Überholt</th><th>Aufgaben</th><th>Sog</th></tr>
${rk.map((r, i) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${r.color}"></span>${esc(r.name)}</td><td>${esc(r.veh.name)}</td><td>${r.finished ? (i ? '+' + (r.finishT - rk[0].finishT).toFixed(2) : fmt(r.finishT)) : 'noch unterwegs'}</td><td>${r.points}</td><td>${menu.series[r.name] || 0}</td><td>${r.stats.overtakes}</td><td>${r.stats.goals}/${r.stats.goals + r.stats.fails}</td><td>${r.stats.draftT.toFixed(0)} s</td></tr>`).join('')}</table></div>
${G ? gpTable(G, menu.S.name) : ''}
<div class="row" style="margin-top:16px">${G ? (gpDone(G) ? `<button class="btn main" id="gpAgain">Grand Prix nochmal</button><button class="btn" id="home">Zum Menü</button>`
  : `<button class="btn main" id="gpNext">Weiter: Rennen ${G.idx + 1} · ${esc(TRACKS[trackIdx(nextTrackId(G))].name)}${G.idx === G.gp.tracks.length - 1 ? ' (Finale, Punkte ×2)' : ''} →</button><button class="btn" id="home">Grand Prix abbrechen</button>`)
  : `<button class="btn main" id="again">Nochmal (gleiche Strecke)</button><button class="btn cy" id="other">Andere Strecke</button><button class="btn" id="home">Zum Menü</button>`}</div></div>`;
  const leave = next => { el.classList.remove('over'); menu.api.stopRace(); next(); };
  if (G) {
    const nx = $('#gpNext', el); if (nx) nx.onclick = () => leave(() => { menu.trackIdx = trackIdx(nextTrackId(G)); menu.hide(); menu.api.startRace(L, menu.trackIdx); });
    const ag = $('#gpAgain', el); if (ag) ag.onclick = () => leave(() => menu.startGp(G.gp.id));
    $('#home', el).onclick = () => leave(() => menu.go('start'));
    return;
  }
  $('#again', el).onclick = () => leave(() => menu.go('vehicle'));
  $('#other', el).onclick = () => leave(() => { menu.trackIdx = ((menu.trackIdx || 0) + 1) % TRACKS.length; menu.go('vehicle'); });
  $('#home', el).onclick = () => leave(() => menu.go('start'));
}
