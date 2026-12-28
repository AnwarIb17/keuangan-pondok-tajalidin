// Worker untuk hosting statis aplikasi Keuangan Pondok Tajalidin di Freebuff Sites.
// Semua berkas hasil build (dist) dilayani oleh aset. Rute yang tidak dikenal diarahkan ke index.html.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let response = await env.ASSETS.fetch(request);

    // SPA fallback: hanya untuk permintaan halaman (tanpa ekstensi berkas).
    if (response.status === 404 && !/\.[a-zA-Z0-9]+$/.test(url.pathname)) {
      const indexUrl = new URL('/', url);
      response = await env.ASSETS.fetch(new Request(indexUrl.toString(), request));
    }

    return response;
  },
};
