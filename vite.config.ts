import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './' để chạy được ở https://<user>.github.io/<ten-repo>/ (GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
