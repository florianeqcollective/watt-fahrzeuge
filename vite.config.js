import { defineConfig } from 'vite';

// base './' damit die Seite auch unter /<repo>/ (GitHub Pages) läuft.
// Einstieg des Spiels ist spiel.html. Die Startseite (dist/index.html) kommt aus public/index.html (Party-Prototyp).
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input: 'spiel.html' } } });
