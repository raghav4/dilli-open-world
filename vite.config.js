import { defineConfig } from 'vite';
// hmr is off on purpose: saving a file must not reload the page under someone who is playing.
export default defineConfig({ base: './', server: { hmr: false, watch: { ignored: ['**/pipeline/**', '**/docs/**'] } }, build: { chunkSizeWarningLimit: 2000 } });
