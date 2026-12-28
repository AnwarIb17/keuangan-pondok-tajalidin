import { useId } from 'react';

export function Brand() {
  // Id unik per logo: sidebar dan topbar sama-sama memuat logo, dan logo di sidebar
  // bisa tersembunyi di layar HP. Id ganda membuat gradien tidak tergambar di sebagian browser.
  const gradId = `brand-g-${useId().replace(/:/g, '')}`;
  return (
    <div className="brand">
      <svg className="brand-logo" viewBox="0 0 512 512" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14b8a6" />
            <stop offset="1" stopColor="#0f766e" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="116" fill={`url(#${gradId})`} />
        <circle cx="256" cy="176" r="13" fill="#fff" />
        <rect x="251" y="186" width="10" height="20" fill="#fff" />
        <circle cx="256" cy="300" r="100" fill="#fff" />
        <rect x="112" y="330" width="288" height="92" rx="20" fill="#fff" />
        <path d="M232 422v-42a24 24 0 0 1 48 0v42z" fill="#0f766e" />
        <circle cx="160" cy="372" r="10" fill="#0f766e" opacity=".25" />
        <circle cx="352" cy="372" r="10" fill="#0f766e" opacity=".25" />
      </svg>
      <div className="brand-text">
        <strong>Keuangan Pondok</strong>
        <span>Tajalidin</span>
      </div>
    </div>
  );
}
