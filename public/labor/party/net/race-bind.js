// Rennseite der Netzverbindung (ohne Menü und Darstellung, damit testbar).
// Rennseite: Positionen der anderen eintragen, eigene senden. online = { net, members } aus dem Lobby-Objekt.
export function bindRace(online, race, player) {
  const net = online.net; const byNet = {}; race.R.forEach(r => { if (r.netId) byNet[r.netId] = r; });
  let sentFin = false;
  net.off('pos'); net.off('fin'); net.off('closed');
  net.on('pos', (m) => { const r = byNet[m.id]; if (!r) return; if (!r.net) r.net = { s: m.s, lat: m.lat, v: m.v, age: 0 }; else { r.net.s = m.s; r.net.lat = m.lat; r.net.v = m.v; r.net.age = 0; } if (race.netFire) race.netFire(r, m.lap); });
  net.on('closed', () => { race.emit('Verbindung zum Raum-Server verloren', 'fail'); });
  return {
    tick(now) {
      if (!player.finished) net.sendPos(now, { s: +player.s.toFixed(2), lat: +player.lat.toFixed(2), v: +player.v.toFixed(2), lap: player.netCode || 1 });
      else if (!sentFin) { sentFin = true; net.send({ t: 'fin', time: +player.finishT.toFixed(2) }); }
    },
    close() { net.close(); },
  };
}
