import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../types';
import { copyText } from '../lib/clipboard';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()?.replace(/\/+$/, '');
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const CODE_KEY = 'keuangan-pondok-tajalidin:sync-code';
const DEVICE_KEY = 'keuangan-pondok-tajalidin:device-name';

function dataHash(data: AppData): string {
  return JSON.stringify(data);
}

function randomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < bytes.length; i++) out += chars[bytes[i] % chars.length];
  return out;
}

function storedDevice(): string {
  try {
    return localStorage.getItem(DEVICE_KEY) || 'Perangkat';
  } catch {
    return 'Perangkat';
  }
}

interface Room {
  code: string;
  data: string;
  rev: number;
  updated_by: string;
  updated_at: string;
}

/** Akses tabel sync_rooms di Supabase lewat REST API. Tanpa pustaka tambahan. */
async function rest(path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY as string,
      Authorization: `Bearer ${SUPABASE_KEY as string}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const text = await res.text();
  return text ? (JSON.parse(text) as unknown) : null;
}

async function getRoom(code: string): Promise<Room | null> {
  const rows = (await rest(
    `sync_rooms?code=eq.${encodeURIComponent(code)}&select=code,data,rev,updated_by,updated_at`
  )) as Room[];
  return rows && rows.length > 0 ? rows[0] : null;
}

async function createRoom(code: string, data: string, updatedBy: string): Promise<{ ok: boolean; rev: number }> {
  const now = new Date().toISOString();
  const rows = (await rest('sync_rooms', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({ code, data, rev: 1, updated_by: updatedBy, updated_at: now }),
  })) as Room[];
  if (rows && rows.length > 0) return { ok: true, rev: 1 };
  const existing = await getRoom(code);
  return { ok: false, rev: existing?.rev ?? 1 };
}

type UpdateResult =
  | { ok: true; rev: number }
  | { ok: false; reason: 'conflict'; rev: number; room: Room }
  | { ok: false; reason: 'not_found' };

async function updateRoom(code: string, data: string, baseRev: number, updatedBy: string): Promise<UpdateResult> {
  const newRev = baseRev + 1;
  const rows = (await rest(
    `sync_rooms?code=eq.${encodeURIComponent(code)}&rev=eq.${baseRev}`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ data, rev: newRev, updated_by: updatedBy, updated_at: new Date().toISOString() }),
    }
  )) as Room[];
  if (rows && rows.length > 0) return { ok: true, rev: newRev };
  const current = await getRoom(code);
  if (!current) return { ok: false, reason: 'not_found' };
  return { ok: false, reason: 'conflict', rev: current.rev, room: current };
}

interface SyncPanelProps {
  data: AppData;
  update: (updater: (current: AppData) => AppData) => void;
  notify: (message: string) => void;
}

/** Sinkronisasi data antar perangkat lewat Supabase. Tetap opsional: aplikasi jalan tanpa internet. */
export function SyncPanel({ data, update, notify }: SyncPanelProps) {
  const available = Boolean(SUPABASE_URL && SUPABASE_KEY);
  const [code, setCode] = useState<string>(() => {
    try {
      return localStorage.getItem(CODE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [inputCode, setInputCode] = useState('');
  const [device, setDevice] = useState(storedDevice);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);

  const revRef = useRef(0);
  const lastPushedRef = useRef('');
  const lastAppliedRef = useRef('');
  const applyingRemoteRef = useRef(false);
  const codeRef = useRef(code);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  function deviceName(): string {
    return device.trim() || 'Perangkat';
  }

  async function pushNow(payload: AppData) {
    const currentCode = codeRef.current;
    if (!currentCode) return;
    if (!navigator.onLine) {
      setStatus('Offline. Akan disinkronkan saat online.');
      return;
    }
    const h = dataHash(payload);
    if (h === lastPushedRef.current) return;
    try {
      const res = await updateRoom(currentCode, JSON.stringify(payload), revRef.current, deviceName());
      if (res.ok) {
        revRef.current = res.rev;
        lastPushedRef.current = h;
        setStatus('Tersinkron.');
      } else if (res.reason === 'conflict') {
        revRef.current = res.rev;
        setStatus('Konflik: data di perangkat lain lebih baru. Tekan "Muat dari server".');
      } else {
        const r2 = await createRoom(currentCode, JSON.stringify(payload), deviceName());
        revRef.current = r2.rev;
        lastPushedRef.current = h;
        setStatus('Ruang sinkron dibuat ulang.');
      }
    } catch {
      setStatus('Gagal sinkron. Coba lagi.');
    }
  }

  // Auto push saat data berubah (debounce) bila terhubung.
  useEffect(() => {
    if (!connected || !code) return;
    if (applyingRemoteRef.current) {
      applyingRemoteRef.current = false;
      return;
    }
    const h = dataHash(data);
    if (h === lastPushedRef.current || h === lastAppliedRef.current) return;
    const timer = window.setTimeout(() => {
      pushNow(data);
    }, 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, connected, code]);

  function rememberCode(value: string) {
    setCode(value);
    codeRef.current = value;
    try {
      if (value) localStorage.setItem(CODE_KEY, value);
      else localStorage.removeItem(CODE_KEY);
    } catch {
      // abaikan
    }
  }

  async function connect(codeToUse?: string) {
    if (!available) {
      setStatus('Sinkronisasi belum aktif di versi ini.');
      return;
    }
    const target = (codeToUse ?? inputCode).trim().toUpperCase();
    if (!target) {
      setStatus('Masukkan kode ruang terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      if (!navigator.onLine) {
        setStatus('Offline. Hubungkan saat online.');
        return;
      }
      const room = await getRoom(target);
      if (!room) {
        const res = await createRoom(target, JSON.stringify(data), deviceName());
        revRef.current = res.rev;
        lastPushedRef.current = dataHash(data);
        rememberCode(target);
        setConnected(true);
        setStatus('Ruang sinkron baru dibuat. Bagikan kode ini ke perangkat lain.');
        notify('Ruang sinkron dibuat. Bagikan kodenya ke perangkat lain.');
      } else {
        revRef.current = room.rev;
        const remote = JSON.parse(room.data) as AppData;
        applyingRemoteRef.current = true;
        lastAppliedRef.current = dataHash(remote);
        update(() => remote);
        lastPushedRef.current = dataHash(remote);
        rememberCode(target);
        setConnected(true);
        setStatus('Data dimuat dari perangkat lain.');
        notify('Data dari perangkat lain dimuat.');
      }
    } catch {
      setStatus('Gagal menghubungkan. Periksa kode dan koneksi.');
    } finally {
      setBusy(false);
    }
  }

  async function pullNow() {
    const currentCode = codeRef.current;
    if (!currentCode) {
      setStatus('Belum terhubung ke ruang sinkron.');
      return;
    }
    if (!navigator.onLine) {
      setStatus('Offline.');
      return;
    }
    setBusy(true);
    try {
      const room = await getRoom(currentCode);
      if (!room) {
        setStatus('Ruang tidak ditemukan.');
        return;
      }
      if (room.rev === revRef.current) {
        setStatus('Data sudah terbaru.');
        return;
      }
      revRef.current = room.rev;
      const remote = JSON.parse(room.data) as AppData;
      applyingRemoteRef.current = true;
      lastAppliedRef.current = dataHash(remote);
      update(() => remote);
      lastPushedRef.current = dataHash(remote);
      setStatus('Data terbaru diterima.');
      notify('Data terbaru diterima dari perangkat lain.');
    } catch {
      setStatus('Gagal mengambil data.');
    } finally {
      setBusy(false);
    }
  }

  function disconnect() {
    setConnected(false);
    revRef.current = 0;
    lastPushedRef.current = '';
    lastAppliedRef.current = '';
    rememberCode('');
    setStatus('Terputus dari ruang sinkron. Data tetap tersimpan di perangkat ini.');
    notify('Sinkronisasi dimatikan.');
  }

  function saveDevice() {
    try {
      localStorage.setItem(DEVICE_KEY, device);
    } catch {
      // abaikan
    }
    notify('Nama perangkat disimpan.');
  }

  // Coba hubungkan otomatis bila ada kode tersimpan.
  useEffect(() => {
    if (!available) return;
    if (code && !connected) {
      connect(code).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available]);

  if (!available) {
    return (
      <section className="card">
        <div className="card-head">
          <h2>Sinkronisasi Antar Perangkat</h2>
          <span className="badge badge-umum">Belum aktif</span>
        </div>
        <p className="muted small section-text">
          Fitur ini memerlukan akun Supabase (layanan basis data gratis) untuk menyimpan data bersama. Aplikasi
          tetap bisa dipakai tanpa internet; sinkronisasi antar perangkat aktif setelah pemilik mengisi alamat
          proyek Supabase dan kunci anon di pengaturan situs. Data tetap bisa dipindahkan antar perangkat lewat
          backup JSON di menu Data.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="card-head">
        <h2>Sinkronisasi Antar Perangkat</h2>
        <span className={`badge ${connected ? 'badge-lunas' : 'badge-umum'}`}>
          {connected ? 'Terhubung' : 'Belum terhubung'}
        </span>
      </div>
      <p className="muted small section-text">
        Hubungkan perangkat dengan kode ruang yang sama. Perubahan disimpan otomatis ke server dan ditarik ke
        perangkat lain lewat tombol "Muat dari server". Data tetap tersimpan di perangkat ini, jadi aplikasi tetap
        jalan tanpa internet.
      </p>

      <div className="field">
        <label htmlFor="sync-device">Nama perangkat ini</label>
        <div className="btn-stack">
          <input
            id="sync-device"
            type="text"
            value={device}
            maxLength={40}
            onChange={(e) => setDevice(e.target.value)}
          />
          <button type="button" className="btn btn-ghost btn-sm" onClick={saveDevice}>
            Simpan
          </button>
        </div>
      </div>

      {!connected ? (
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="sync-code">Kode ruang</label>
          <div className="btn-stack">
            <input
              id="sync-code"
              type="text"
              value={inputCode}
              maxLength={12}
              placeholder="Contoh: ABCD1234"
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            />
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => connect()}>
              {busy ? 'Menghubungkan…' : 'Hubungkan'}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={busy}
              onClick={() => {
                setInputCode(randomCode());
              }}
            >
              Buat kode baru
            </button>
          </div>
          <span className="muted small">
            Kode bebas; gunakan kode yang sama di semua perangkat. Siapa pun yang tahu kode bisa melihat data, jadi
            jaga kerahasiaannya.
          </span>
        </div>
      ) : (
        <div className="sync-connected">
          <div className="info-grid" style={{ marginTop: 12 }}>
            <div className="info">
              <span>Kode ruang</span>
              <strong>{code}</strong>
            </div>
            <div className="info">
              <span>Status</span>
              <strong>{status || 'Terhubung'}</strong>
            </div>
          </div>
          <div className="btn-stack" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => pullNow()}>
              {busy ? 'Memproses…' : 'Muat dari server'}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() =>
                copyText(code).then((ok) => notify(ok ? 'Kode ruang disalin.' : 'Gagal menyalin kode.'))
              }
            >
              Salin kode
            </button>
            <button type="button" className="btn btn-danger" onClick={disconnect}>
              Putuskan
            </button>
          </div>
        </div>
      )}

      {status ? <p className="notice ok" role="status">{status}</p> : null}
    </section>
  );
}
