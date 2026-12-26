import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 3000,
    // In development the SPA is served by Vite; API calls are proxied to the
    // registry_api service so the browser can use relative /admin/v1 URLs.
    proxy: {
      '/admin/v1': 'http://localhost:8000',
      '/client/v1': 'http://localhost:8000',
    },
  },
});
