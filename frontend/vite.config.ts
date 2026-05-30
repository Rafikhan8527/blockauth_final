import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 5173,        // 👈 CHANGE from 3000 to 5173 (Vite's default)
        host: '0.0.0.0',
        open: true,         // 👈 ADD this to auto-open browser
        hmr: {
          overlay: true,    // 👈 Keep error overlays
        }
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      // 👈 ADD this to handle the 400 errors better
      preview: {
        port: 5173,
      }
    };
});