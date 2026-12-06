import { defineConfig } from 'vite';
import { rmSync } from 'node:fs';

// base './' damit die Seite auch unter /<repo>/ (GitHub Pages) läuft.
// Veröffentlicht wird nur die Stage (dist/index.html aus public/index.html, Party-Prototyp). Das ältere Spiel 0.3.0 (Einstieg spiel.html)
// wird weiter gebaut und geprüft, aber nach dem Bau aus dist entfernt (Beschluss Flo, 06.12.2026, 16:50).
const nurStage = { name: 'nur-stage', apply: 'build', closeBundle() { rmSync('dist/spiel.html', { force: true }); rmSync('dist/assets', { recursive: true, force: true }); } };
export default defineConfig({ base: './', plugins: [nurStage], build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input: 'spiel.html' } } });
