// Verbindung zum Raum-Server (nur Netz, keine Spiel- oder Darstellungslogik). WebSocket-Klasse ist austauschbar (Tests).
import { SERVER_URL, POS_HZ } from './protocol.js';

export function serverUrl() {
  try { const q = new URLSearchParams(location.search).get('server'); if (q) { localStorage.setItem('wf_server', q); } return localStorage.getItem('wf_server') || SERVER_URL; } catch (e) { return SERVER_URL; }
}
export const makeCode = () => { let c = ''; for (let i = 0; i < 4; i++) c += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]; return c; };

export class NetClient {
  constructor(WS) { this.WS = WS || (typeof WebSocket !== 'undefined' ? WebSocket : null); this.h = {}; this.ws = null; this.you = null; this.state = null; this.open = false; this.lastPos = 0; this.base = null; }
  on(t, f) { (this.h[t] = this.h[t] || []).push(f); return this; }
  off(t) { delete this.h[t]; }
  emit(t, m) { (this.h[t] || []).forEach(f => f(m)); (this.h['*'] || []).forEach(f => f(m)); }
  // base: Adresse des Servers, code: Raumcode, hello: { name, color, veh }
  connect(base, code, hello) {
    return new Promise((resolve, reject) => {
      if (!this.WS) { reject(new Error('Kein WebSocket im Browser')); return; }
      let ws; try { ws = new this.WS(base.replace(/\/+$/, '') + '/room/' + code); } catch (e) { reject(e); return; }
      this.ws = ws; this.code = code; let done = false;
      const fail = (e) => { if (!done) { done = true; reject(e instanceof Error ? e : new Error('Verbindung fehlgeschlagen')); } };
      ws.onopen = () => { this.open = true; this.send({ t: 'hello', name: hello.name, color: hello.color, veh: hello.veh }); };
      ws.onerror = fail;
      ws.onclose = () => { const was = this.open; this.open = false; fail(new Error('Verbindung geschlossen')); if (was) this.emit('closed', { t: 'closed' }); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'state') { if (m.you) this.you = m.you; this.state = Object.assign({}, this.state || {}, m, { you: this.you }); if (!done) { done = true; resolve(this.state); } }
        if (m.t === 'error' && !done) { done = true; reject(Object.assign(new Error(m.msg || m.code), { code: m.code })); }
        this.emit(m.t, m);
      };
    });
  }
  send(o) { if (this.ws && this.open) { try { this.ws.send(JSON.stringify(o)); } catch (e) { /* weg */ } } }
  // Position höchstens POS_HZ mal pro Sekunde senden (now in Millisekunden)
  sendPos(now, p) { if (now - this.lastPos < 1000 / POS_HZ - 1) return; this.lastPos = now; this.send(Object.assign({ t: 'pos' }, p)); }
  close() { try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) { /* egal */ } this.open = false; this.ws = null; }
}
