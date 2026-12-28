import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import { IconLock } from './Icons';
import { clearPin, hasPin, isValidPin, setPin, verifyPin } from '../lib/lock';

type PinAction = 'set' | 'change' | 'remove';

interface PinSettingsProps {
  notify: (message: string) => void;
}

/** Kartu pengaturan kunci PIN di halaman Data. */
export function PinSettings({ notify }: PinSettingsProps) {
  const [active, setActive] = useState(hasPin);
  const [action, setAction] = useState<PinAction | null>(null);

  return (
    <section className="card">
      <div className="card-head">
        <h2>Kunci PIN</h2>
        <span className={`badge ${active ? 'badge-lunas' : 'badge-umum'}`}>
          <IconLock width={13} height={13} /> {active ? 'Aktif' : 'Nonaktif'}
        </span>
      </div>
      <p className="muted small section-text">
        Bila PIN aktif, aplikasi meminta PIN setiap kali dibuka. PIN hanya mengunci tampilan di perangkat ini; data
        tetap tersimpan di perangkat dan bisa dipulihkan dari backup.
      </p>
      <div className="btn-stack">
        {!active ? (
          <button type="button" className="btn btn-primary" onClick={() => setAction('set')}>
            <IconLock width={18} height={18} /> Atur PIN
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-soft" onClick={() => setAction('change')}>
              Ubah PIN
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setAction('remove')}>
              Hapus PIN
            </button>
          </>
        )}
      </div>
      {action ? (
        <PinModal
          action={action}
          onClose={() => setAction(null)}
          onDone={(doneAction) => {
            setAction(null);
            setActive(hasPin());
            notify(
              doneAction === 'remove'
                ? 'Kunci PIN dihapus.'
                : doneAction === 'change'
                  ? 'PIN berhasil diubah.'
                  : 'PIN aktif. Aplikasi akan meminta PIN saat dibuka.',
            );
          }}
        />
      ) : null}
    </section>
  );
}

interface PinModalProps {
  action: PinAction;
  onClose: () => void;
  onDone: (action: PinAction) => void;
}

function PinModal({ action, onClose, onDone }: PinModalProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const needsCurrent = action !== 'set';
  const needsNew = action !== 'remove';

  const digitsOnly = (value: string) => value.replace(/\D/g, '').slice(0, 6);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (needsCurrent) {
      if (!isValidPin(current)) {
        setError('PIN saat ini terdiri dari 4 sampai 6 angka.');
        return;
      }
      setBusy(true);
      const ok = await verifyPin(current);
      setBusy(false);
      if (!ok) {
        setError('PIN saat ini salah.');
        return;
      }
    }
    if (needsNew) {
      if (!isValidPin(next)) {
        setError('PIN baru harus 4 sampai 6 angka.');
        return;
      }
      if (next !== confirm) {
        setError('Ulangi PIN baru belum sama.');
        return;
      }
    }
    setBusy(true);
    if (action === 'remove') clearPin();
    else await setPin(next);
    setBusy(false);
    onDone(action);
  }

  const title = action === 'set' ? 'Atur PIN' : action === 'change' ? 'Ubah PIN' : 'Hapus PIN';

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="modal-hint">
          {action === 'remove'
            ? 'Masukkan PIN saat ini untuk menghapus kunci. Aplikasi bisa dibuka tanpa PIN lagi.'
            : 'Gunakan 4 sampai 6 angka yang mudah Anda ingat. PIN tidak bisa dikembalikan bila lupa.'}
        </p>
        <div className="pin-form">
          {needsCurrent ? (
            <div className="field">
              <label htmlFor="pin-current">PIN saat ini</label>
              <input
                id="pin-current"
                className="pin-field"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                autoFocus
                value={current}
                onChange={(e) => setCurrent(digitsOnly(e.target.value))}
              />
            </div>
          ) : null}
          {needsNew ? (
            <>
              <div className="field">
                <label htmlFor="pin-new">PIN baru</label>
                <input
                  id="pin-new"
                  className="pin-field"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  autoFocus={!needsCurrent}
                  value={next}
                  onChange={(e) => setNext(digitsOnly(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="pin-confirm">Ulangi PIN baru</label>
                <input
                  id="pin-confirm"
                  className="pin-field"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(digitsOnly(e.target.value))}
                />
              </div>
            </>
          ) : null}
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {action === 'remove' ? 'Hapus PIN' : 'Simpan PIN'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
