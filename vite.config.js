import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On Vercel every page (including "/") must pass through api/page.js, which adds the real SEO tags and
// readable text. A static index.html would be served for "/" before that function runs, so the build
// renames it to shell.html there. Everywhere else (local, backend-served) index.html stays as it is.
const vercelShell = () => ({
  name: 'vercel-shell',
  apply: 'build',
  closeBundle() {
    if (!process.env.VERCEL) return;
    const dist = path.resolve('dist');
    fs.renameSync(path.join(dist, 'index.html'), path.join(dist, 'shell.html'));
  },
});

export default defineConfig({
  plugins: [react(), vercelShell()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5070', '/uploads': 'http://localhost:5070' } },
});
