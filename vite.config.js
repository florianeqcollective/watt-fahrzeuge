import { defineConfig } from 'vite';

// base './' damit die Seite auch unter /<repo>/ (GitHub Pages) läuft.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
