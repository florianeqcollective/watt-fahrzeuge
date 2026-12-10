// Weiche Schatten der Fahrzeuge auf Straße und Boden (Stage 0.25.0, Wunsch Flo 08.12.2026, 18:07: Qualität wie in der Videovorlage, alles generiert).
// Nur die Fahrzeuge werfen Schatten, nur große Flächen (Straße, Boden) empfangen sie; die Sonne folgt dem Spieler in einem kleinen Fenster.
const T = THREE;
export const SUN_OFFSET = new T.Vector3(60, 120, 40);
export const SHADOW_HALF = 16;          // Halbbreite des Schattenfensters in Metern um den Spieler
export const RECEIVER_MIN = 12;         // Flächen mit mindestens so viel Ausdehnung (x oder z) empfangen Schatten

export function initShadows(renderer, sun, scene) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera; c.left = -SHADOW_HALF; c.right = SHADOW_HALF; c.top = SHADOW_HALF; c.bottom = -SHADOW_HALF; c.near = 20; c.far = 320; c.updateProjectionMatrix();
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
  scene.add(sun.target);
}
export function setShadows(renderer, sun, on) { renderer.shadowMap.enabled = !!on; sun.castShadow = !!on; }

const LIT = new Set(['MeshLambertMaterial', 'MeshPhongMaterial', 'MeshToonMaterial', 'MeshStandardMaterial']);
export function isReceiver(mesh) {
  if (!mesh.isMesh || !mesh.material || !LIT.has(mesh.material.type) || !mesh.geometry) return false;
  const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const s = g.boundingBox.getSize(new T.Vector3()); s.multiply(mesh.scale);
  return Math.max(s.x, s.z) >= RECEIVER_MIN;
}
export function markReceivers(group) { group.traverse(o => { if (isReceiver(o)) o.receiveShadow = true; }); }
export function markCasters(root) { root.traverse(o => { if (o.isMesh && o.material && o.material.type !== 'MeshBasicMaterial' && !o.material.transparent) o.castShadow = true; }); }
export const SUN_DEFAULT = SUN_OFFSET.clone();
export function setSunOffset(a) { SUN_OFFSET.copy(a ? new T.Vector3(a[0], a[1], a[2]) : SUN_DEFAULT); }
export function followSun(sun, pos) { sun.target.position.copy(pos); sun.position.copy(pos).add(SUN_OFFSET); sun.target.updateMatrixWorld(); }
