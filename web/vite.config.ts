import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // Vite 8 (Rolldown) dropped the object form of manualChunks;
        // the function form keeps the same three vendor groups.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(three|@react-three\/fiber)\//.test(id)) return 'three';
          if (id.includes('node_modules/framer-motion/')) return 'motion';
          if (/node_modules\/(react|react-dom|zustand|lucide-react)\//.test(id)) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
