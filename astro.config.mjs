// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Laboratorios internos: solo existen con `astro dev`. En la compilación no se
 * registran, así que no se publican ni sus páginas ni sus archivos.
 * @type {import('astro').AstroIntegration}
 */
const laboratorios = {
  name: 'jy-laboratorios',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({ pattern: '/laboratorio/hospital-3d', entrypoint: './src/laboratorio/hospital-3d.astro' });
      injectRoute({ pattern: '/laboratorio/ecosistema', entrypoint: './src/laboratorio/ecosistema.astro' });
      injectRoute({ pattern: '/laboratorio/tipografia', entrypoint: './src/laboratorio/tipografia.astro' });
    },
  },
};

// Salida estática: la carpeta dist/ se sube tal cual a cualquier hosting.
export default defineConfig({
  site: 'https://www.jy-ingenieros.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [laboratorios],
  vite: {
    // El único bloque grande es Three.js + el montaje del hospital 3D: se descarga
    // aparte y solo cerca de la sección (scripts/hospital3d/cargador.ts).
    build: { chunkSizeWarningLimit: 800 },
  },
});
