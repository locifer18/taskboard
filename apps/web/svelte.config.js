import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import path from 'path';

export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    env: {
      publicPrefix: 'PUBLIC_',
    },
    alias: {
      '@taskboard/core': path.resolve('../../packages/core/src'),
    },
  },
};
