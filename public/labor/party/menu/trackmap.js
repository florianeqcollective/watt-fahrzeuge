// Streckenumriss als kleine Zeichnung für die Streckenwahl.
const T = THREE;

function pathOf(def) {
  const c = new T.CatmullRomCurve3(def.ctrl.map(p => new T.Vector3(p[0], 0, p[1])), true, 'catmullrom', 0.5);
  return c.getSpacedPoints(160);
}

export function drawPath(cv, def, col) {
  const dpr = 2, w = cv.clientWidth * dpr || 400, h = cv.clientHeight * dpr || 340; cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const P = pathOf(def); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
  const sc = Math.min((w - 50) / (x1 - x0), (h - 50) / (z1 - z0)), ox = (w - (x1 - x0) * sc) / 2, oz = (h - (z1 - z0) * sc) / 2;
  c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => { const X = ox + (p.x - x0) * sc, Z = oz + (p.z - z0) * sc; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.closePath();
  c.strokeStyle = '#07030f'; c.lineWidth = 16; c.stroke(); c.strokeStyle = col; c.lineWidth = 9; c.stroke();
  const s = P[0]; c.fillStyle = '#fff'; c.fillRect(ox + (s.x - x0) * sc - 3, oz + (s.z - z0) * sc - 11, 6, 22);
}
