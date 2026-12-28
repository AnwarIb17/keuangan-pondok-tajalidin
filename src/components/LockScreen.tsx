import { useRef, useState, type FormEvent } from 'react';
import { Brand } from './Brand';
import { IconLock } from './Icons';
import { isValidPin, verifyPin } from '../lib/lock';

interface LockScreenProps {
  onUnlock: () => void;
  onViewOnly: () => void;
}

/** Layar kunci: muncul saat aplikasi dibuka dan PIN aktif. */
export function LockScreen({ onUnlock, onViewOnly }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!isValidPin(pin)) {
      setError('PIN terdiri dari 4 sampai 6 angka.');
      return;
    }
    setBusy(true);
    const ok = await verifyPin(pin);
    setBusy(false);
    if (ok) {
      onUnlock();
      return;
    }
    setError('PIN salah. Coba lagi.');
    setPin('');
    inputRef.current?.focus();
  }

  return (
    <div className="lock-screen">
      <form className="lock-card card" onSubmit={submit} noValidate>
        <Brand />
        <div className="lock-icon" aria-hidden="true">
          <IconLock width={26} height={26} />
        </div>
        <h1>Aplikasi Terkunci</h1>
        <p className="muted small">Masukkan PIN untuk membuka.</p>
        <label className="sr-only" htmlFor="lock-pin">
          PIN
        </label>
        <input
          ref={inputRef}
          id="lock-pin"
          className="pin-field"
          type="password"
          inputMode="numeric"
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          pattern="[0-9]*"
          maxLength={6}
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
            setError('');
          }}
          aria-invalid={error ? true : undefined}
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary btn-lg lock-btn" disabled={busy || pin.length < 4}>
          {busy ? 'Memeriksa…' : 'Buka'}
        </button>
        <button type="button" className="link-btn lock-help-btn" onClick={() => setShowHelp((v) => !v)}>
          {showHelp ? 'Tutup bantuan' : 'Lupa PIN?'}
        </button>
        <div className="lock-divider" aria-hidden="true">
          <span>atau</span>
        </div>
        <button type="button" className="btn btn-soft btn-lg lock-btn" onClick={onViewOnly}>
          Masuk sebagai Pengurus
        </button>
        <p className="muted small lock-role-hint">Pengurus hanya bisa melihat data.</p>
        {showHelp ? (
          <p className="muted small lock-help">
            PIN tidak bisa dikembalikan. Bila lupa, hapus data aplikasi di pengaturan browser, lalu pulihkan dari
            file backup. Simpan backup rutin di menu Data.
          </p>
        ) : null}
      </form>
    </div>
  );
}
