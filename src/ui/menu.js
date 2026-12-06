import { CHALLENGES } from '../core/challenges.js';
import { VEHICLES } from '../core/model.js';

/** Menü-Oberfläche (DOM). Hält keine Spiellogik, meldet Auswahl über Callbacks. */
export function createMenu(settings, handlers) {
  const $ = (id) => document.getElementById(id);
  const cards = $('cards');
  CHALLENGES.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<b>${c.name}</b><span>${c.blurb}</span>`;
    el.onclick = () => {
      settings.challenge = i;
      sync();
      handlers.onChallenge(i);
    };
    cards.appendChild(el);
  });
  const veh = $('vehicles');
  VEHICLES.forEach((v, i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1} ${v.name}`;
    b.onclick = () => {
      settings.vehicle = i;
      sync();
      handlers.onVehicle(i);
    };
    veh.appendChild(b);
  });
  $('ftp').value = settings.ftp;
  $('mass').value = settings.mass;
  $('mode').value = settings.mode;
  $('z1req').checked = settings.z1Required;
  $('ftp').oninput = (e) => handlers.onSettings({ ftp: Math.max(50, Number(e.target.value) || 200) });
  $('mass').oninput = (e) => handlers.onSettings({ mass: Math.max(40, Number(e.target.value) || 75) });
  $('mode').onchange = (e) => handlers.onSettings({ mode: e.target.value });
  $('z1req').onchange = (e) => handlers.onSettings({ z1Required: e.target.checked });
  $('b-start').onclick = handlers.onStart;
  $('b-demo').onclick = handlers.onDemo;
  $('b-bt').onclick = handlers.onBluetooth;
  $('b-simdrv').onclick = handlers.onSimDriver;

  function sync() {
    [...cards.children].forEach((el, i) => el.classList.toggle('sel', i === settings.challenge));
    [...veh.children].forEach((el, i) => el.classList.toggle('on', i === settings.vehicle));
  }
  sync();

  return {
    sync,
    show(on) {
      $('menu').hidden = !on;
    },
    setLocked(locked) {
      $('menu').classList.toggle('locked', locked);
    },
    setZ1(charge, text) {
      $('z1-fill').style.width = `${Math.round(Math.min(1, charge) * 100)}%`;
      $('z1-text').textContent = text;
    },
    setStatus(text) {
      $('status').textContent = text;
    },
  };
}
