import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Version name + build number baked into the web bundle, from the same
 *  gradle.properties the APK uses (CI may override with VERSION_NAME /
 *  VERSION_CODE, exactly like -PVERSION_NAME / -PVERSION_CODE). On Android
 *  the BuildConfig bridge (AndroidBridge.getAppVersion) wins at runtime. */
function gradleVersion(): { name: string; code: string } {
  let props = '';
  try {
    props = readFileSync(fileURLToPath(new URL('../gradle.properties', import.meta.url)), 'utf8');
  } catch {
    // web-only checkout
  }
  const prop = (k: string) => props.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1]?.trim();
  return {
    name: process.env.VERSION_NAME || process.env.VITE_APP_VERSION || prop('DEFAULT_VERSION_NAME') || '2.0',
    code: process.env.VERSION_CODE || prop('DEFAULT_VERSION_CODE') || '0',
  };
}
const version = gradleVersion();

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION_NAME__: JSON.stringify(version.name),
    __APP_BUILD_NUMBER__: JSON.stringify(version.code),
  },
  base: './',
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    // three (1 MB) is only needed after Play is tapped; preloading it at
    // the title screen costs parse time/memory on low-end phones.
    modulePreload: {
      resolveDependencies: (_filename, deps) => deps.filter((d) => !/three-/.test(d)),
    },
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
