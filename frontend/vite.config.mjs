import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';

export default defineConfig({
  // Misma carpeta que rootURL en config/environment.js
  base: process.env.ROOT_URL || '/',
  plugins: [
    classicEmberSupport(),
    ember(),
    babel({
      babelHelpers: 'runtime',
      extensions,
    }),
  ],
  build: {
    // Separa Bootstrap y Ember del código de la tienda para aprovechar la caché
    chunkSizeWarningLimit: 900,
  },
});
