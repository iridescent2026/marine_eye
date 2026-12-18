import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import cesium from 'vite-plugin-cesium';

export default defineConfig({
  plugins: [react(), cesium()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true
      },
      '/tiles': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      }
    }
  }
});
