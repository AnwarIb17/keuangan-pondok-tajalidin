import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './styles-extra.css';

createRoot(document.getElementById('root')!).render(<App />);

// Daftarkan service worker agar aplikasi bisa dibuka tanpa internet setelah kunjungan pertama.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Tanpa service worker aplikasi tetap berjalan normal selama ada internet.
    });
  });
}
