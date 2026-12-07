// Weiche Textur für Luftschlieren: in Längsrichtung ein- und ausblendend, quer weich (Gegenwind-Sturm)
const T = window.THREE;
export const streakTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 256; const g = c.getContext('2d');
  for (let y = 0; y < 256; y++) { const a = Math.sin(Math.PI * y / 256) ** 1.5, gr = g.createLinearGradient(0, 0, 32, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, 32, 1); }
  return new T.CanvasTexture(c); })();
