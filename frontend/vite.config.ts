import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    plugins: [react()],
    define: { __DEMO__: JSON.stringify(demo) },
    // Relative paths let the demo sit in any folder.
    base: demo ? './' : '/',
    server: {
      port: 3000,
      proxy: { '/api': { target: process.env.API_URL || 'http://localhost:4000', changeOrigin: true } },
    },
    build: { outDir: demo ? 'dist-demo' : 'dist' },
  };
});
