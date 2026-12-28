// Kunci PIN lokal. PIN tidak disimpan apa adanya: hanya sidik (hash) + garam acaknya.
// PIN hanya mengunci tampilan aplikasi di perangkat ini; data tetap tersimpan di localStorage.

const PIN_KEY = 'keuangan-pondok-tajalidin:pin';

interface StoredPin {
  salt: string;
  hash: string;
}

/** PIN harus 4 sampai 6 angka. */
export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

export function hasPin(): boolean {
  return readStored() !== null;
}

function readStored(): StoredPin | null {
  try {
    const raw = localStorage.getItem(PIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { salt, hash } = parsed as Record<string, unknown>;
    if (typeof salt !== 'string' || typeof hash !== 'string' || !salt || !hash) return null;
    return { salt, hash };
  } catch {
    return null;
  }
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fallbackHash(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b + c, 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

async function sha256Hash(text: string): Promise<string | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${hex}`;
  } catch {
    return null;
  }
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const text = `${salt}:${pin}`;
  const strong = await sha256Hash(text);
  return strong ?? `plain:${fallbackHash(text)}`;
}

export async function setPin(pin: string): Promise<void> {
  const salt = randomSalt();
  const hash = await hashPin(pin, salt);
  try {
    localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash } satisfies StoredPin));
  } catch {
    // Penyimpanan diblokir: PIN tidak tersimpan.
  }
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = readStored();
  if (!stored) return true;
  const text = `${stored.salt}:${pin}`;
  // Cocokkan dengan cara yang sama seperti saat PIN dibuat. Ini penting bila PIN dibuat
  // lewat http (tanpa crypto.subtle) lalu aplikasi dibuka lewat https, atau sebaliknya.
  if (stored.hash.startsWith('plain:')) {
    return `plain:${fallbackHash(text)}` === stored.hash;
  }
  const strong = await sha256Hash(text);
  return strong !== null && strong === stored.hash;
}

export function clearPin(): void {
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    // abaikan
  }
}
