import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getSiteUrl } from './scripts/site-url.js';

export default defineConfig(({ mode, isPreview }) => ({
  base: getSiteUrl(mode)?.pathname ?? '/',
  appType: isPreview ? 'mpa' : 'spa',
  plugins: [react(), tailwindcss()],
}));
