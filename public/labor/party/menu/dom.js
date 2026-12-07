// Kleine DOM-Helfer für die Menüs.
export const $ = (s, r) => (r || document).querySelector(s);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const rnd = (a, b) => a + Math.random() * (b - a);
