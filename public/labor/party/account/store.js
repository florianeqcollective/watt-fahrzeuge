// Lokaler Datenspeicher des Spiels: Überblick, Export und Löschen aller eigenen Daten (DSGVO Art. 15, 17, 20).
// Alles liegt im Browser (localStorage). Der Speicher wird übergeben, damit die Logik ohne Browser testbar ist.
export const PREFIXES = ['wf_', 'watt-fahrzeuge-'];   // alle Schlüssel, die das Spiel anlegt
export const ownKey = k => PREFIXES.some(p => k.indexOf(p) === 0);

function keysOf(storage) { const out = []; for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k != null && ownKey(k)) out.push(k); } return out.sort(); }

// Alle eigenen Daten als lesbares Objekt (Auskunft und Datenübertragbarkeit)
export function exportAll(storage, now = new Date()) {
  const data = {}; keysOf(storage).forEach(k => { const v = storage.getItem(k); try { data[k] = JSON.parse(v); } catch (e) { data[k] = v; } });
  return { exportedAt: now.toISOString(), hinweis: 'Alle Daten, die WHATZZZ UP? auf diesem Gerät über dich speichert.', data };
}

// Löscht alle eigenen Daten auf diesem Gerät; gibt die Zahl der entfernten Einträge zurück
export function deleteAll(storage) { const ks = keysOf(storage); ks.forEach(k => storage.removeItem(k)); return ks.length; }
export const listKeys = keysOf;
