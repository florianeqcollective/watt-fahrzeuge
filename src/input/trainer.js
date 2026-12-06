import { parseIndoorBikeData, makeCyclingPowerParser } from '../core/bluetooth-parsers.js';

const FTMS = 0x1826;
const CPS = 0x1818;
const INDOOR_BIKE_DATA = 0x2ad2;
const CYCLING_POWER_MEASUREMENT = 0x2a63;

/** Verbindung zu einem Smarttrainer per Web Bluetooth (nur Chrome und Edge). Ungetestet mit echtem Gerät. */
export class Trainer {
  constructor() {
    this.power = 0;
    this.cadence = 0;
    this.last = 0;
    this.connected = false;
    this.status = 'Quelle: Simulator';
  }

  get supported() {
    return typeof navigator !== 'undefined' && !!navigator.bluetooth;
  }

  /** Letzte Werte, nach 3 s ohne Daten Null. */
  read() {
    const stale = performance.now() - this.last > 3000;
    return { power: stale ? 0 : this.power, cadence: stale ? 0 : this.cadence };
  }

  #onData(r) {
    this.last = performance.now();
    if (r.power !== undefined) this.power = Math.max(0, r.power);
    if (r.cadence !== undefined) this.cadence = r.cadence;
  }

  async connect(onStatus = () => {}) {
    if (!this.supported) {
      this.status = 'Web Bluetooth fehlt: bitte Chrome oder Edge (Desktop/Android) nutzen';
      onStatus(this.status);
      return false;
    }
    try {
      onStatus('Suche Trainer …');
      const dev = await navigator.bluetooth.requestDevice({
        filters: [{ services: [FTMS] }, { services: [CPS] }],
        optionalServices: [FTMS, CPS],
      });
      dev.addEventListener('gattserverdisconnected', () => {
        this.connected = false;
        this.status = 'Trainer getrennt, Quelle: Simulator';
        onStatus(this.status);
      });
      const server = await dev.gatt.connect();
      let kind = null;
      try {
        const s = await server.getPrimaryService(FTMS);
        const c = await s.getCharacteristic(INDOOR_BIKE_DATA);
        c.addEventListener('characteristicvaluechanged', (e) => this.#onData(parseIndoorBikeData(e.target.value)));
        await c.startNotifications();
        kind = 'FTMS';
      } catch {
        /* kein FTMS: Cycling Power versuchen */
      }
      if (!kind) {
        const s = await server.getPrimaryService(CPS);
        const c = await s.getCharacteristic(CYCLING_POWER_MEASUREMENT);
        const parse = makeCyclingPowerParser();
        c.addEventListener('characteristicvaluechanged', (e) => this.#onData(parse(e.target.value)));
        await c.startNotifications();
        kind = 'Cycling Power';
      }
      this.connected = true;
      this.last = performance.now();
      this.status = `Verbunden: ${dev.name || 'Trainer'} (${kind})`;
      onStatus(this.status);
      return true;
    } catch (e) {
      this.status = `Verbindung fehlgeschlagen: ${e?.message ?? e}`;
      onStatus(this.status);
      return false;
    }
  }
}
