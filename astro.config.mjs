// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://mcp-server-builder.prophecccy.xyz/',
  integrations: [
    react(),
    sitemap({
      filter: (page) => page === 'https://mcp-server-builder.prophecccy.xyz/' || page === 'https://mcp-server-builder.prophecccy.xyz/docs/'
    })
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
