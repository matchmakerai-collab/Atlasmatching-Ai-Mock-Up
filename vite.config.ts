import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/Atlasmatching-Ai-Mock-Up/', // Updated to match the new repository name
  build: {
    outDir: 'dist',
  },
});