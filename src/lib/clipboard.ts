/** Salin teks ke papan klip. Mengembalikan true bila berhasil. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Coba cara lama di bawah.
  }
  let area: HTMLTextAreaElement | null = null;
  try {
    area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    // Ukuran 16px mencegah Safari HP memperbesar halaman saat fokus.
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.width = '1px';
    area.style.height = '1px';
    area.style.fontSize = '16px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    // iOS butuh rentang pilihan yang eksplisit agar perintah salin bekerja.
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    return ok;
  } catch {
    return false;
  } finally {
    area?.remove();
  }
}
