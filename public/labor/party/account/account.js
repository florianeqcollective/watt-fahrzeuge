// Konto-Schnittstelle. Im Closed-Betrieb gibt es nur ein lokales Gast-Konto (Zufalls-Kennung im Browser, keine Anmeldung).
// Für echte Konten wird später ein Anbieter hier eingesteckt (Issue #22): er liefert dieselbe Form {id, kind, name}.
// Alles andere im Spiel (Verlauf, Freunde, Einstellungen) fragt nur diese Schnittstelle, nie den Anbieter direkt.
const KEY = 'wf_account';
const rid = () => 'g' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const PROVIDERS = [];   // später z. B. { name: 'google', signIn: async () => ... }; leer = Closed-Betrieb

export function getAccount(storage, now = new Date()) {
  try { const o = JSON.parse(storage.getItem(KEY) || 'null'); if (o && o.id) return o; } catch (e) { /* neu anlegen */ }
  const a = { id: rid(), kind: 'gast', createdAt: now.toISOString() };
  try { storage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* privater Modus */ }
  return a;
}

// Anmeldung: im Closed-Betrieb nicht verfügbar. Mit Anbieter: Verlauf des Gastes soll ins Konto wandern (migrate).
export async function signIn(providerName) {
  const p = PROVIDERS.find(x => x.name === providerName);
  if (!p) return { ok: false, reason: 'closed' };
  const r = await p.signIn(); return Object.assign({ ok: true }, r);
}
export const canSignIn = () => PROVIDERS.length > 0;
