import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Host tambahan untuk server dev/preview diisi lewat env PREVIEW_ALLOWED_HOSTS (dipisah koma).
// Contoh: PREVIEW_ALLOWED_HOSTS=abc-3003.agent37.app npm run preview
const extraHosts = (process.env.PREVIEW_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

// base './' membuat hasil build bisa dibuka dari folder mana pun (hosting statis, subfolder, atau file lokal).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: extraHosts.length > 0 ? extraHosts : undefined,
  },
  preview: {
    host: '0.0.0.0',
    port: 3003,
    allowedHosts: extraHosts.length > 0 ? extraHosts : undefined,
  },
});
