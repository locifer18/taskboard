import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import path from 'path';

export default defineConfig({
  plugins: [sveltekit()],
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      '@taskboard/core': path.resolve(__dirname, '../../packages/core/src'),
    },
  },
});
