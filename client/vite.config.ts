import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During local dev, /api calls are proxied to the Express server on :5000
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
