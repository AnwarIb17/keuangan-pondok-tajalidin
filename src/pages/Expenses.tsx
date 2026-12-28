import { useState } from 'react';
import type { PageProps } from '../types';
import { formatDate, rupiah, todayISO, uid } from '../lib/format';
import { MoneyInput } from '../components/MoneyInput';
import { IconCheck, IconTrash, IconWallet } from '../components/Icons';

export function ExpensesPage({ data, update, notify, readOnly = false }: PageProps) {
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');
  const [programId, setProgramId] = useState('');

  const programName = new Map(data.programs.map((p) => [p.id, p.name]));
  const validProgramId = data.programs.some((p) => p.id === programId) ? programId : '';

  const expenses = [...data.expenses].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  function saveExpense() {
    const trimmedNote = note.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      notify('Isi tanggal pengeluaran dulu.');
      return;
    }
    if (amount <= 0) {
      notify('Isi nominal pengeluaran dulu.');
      return;
    }
    if (!trimmedNote) {
      notify('Isi keterangan pengeluaran dulu.');
      return;
    }
    update((d) => ({
      ...d,
      expenses: [
        ...d.expenses,
        {
          id: uid(),
          programId: validProgramId,
          date,
          amount,
          note: trimmedNote,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setAmount(0);
    setNote('');
    notify(
      validProgramId
        ? `Pengeluaran ${rupiah(amount)} dicatat untuk program ${programName.get(validProgramId)}.`
        : `Pengeluaran ${rupiah(amount)} dicatat sebagai pengeluaran umum.`,
    );
  }

  function removeExpense(id: string, nominal: number, label: string) {
    if (!window.confirm(`Hapus pengeluaran "${label}" sebesar ${rupiah(nominal)}?`)) return;
    update((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }));
    notify('Pengeluaran dihapus.');
  }

  return (
    <div className="page">
      <section className="page-hero">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Uang keluar pondok</p>
            <h1>Pengeluaran</h1>
          </div>
          <span className="page-hero-badge">{expenses.length} catatan</span>
        </div>
      </section>

      {!readOnly ? (
      <section className="card">
        <div className="card-head">
          <h2>Catat Pengeluaran</h2>
        </div>
        <div className="expense-form">
          <div className="field">
            <label htmlFor="expense-date">Tanggal</label>
            <input
              id="expense-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="expense-amount">Nominal</label>
            <MoneyInput
              id="expense-amount"
              value={amount}
              onChange={setAmount}
              placeholder="0"
              ariaLabel="Nominal pengeluaran"
            />
          </div>
          <div className="field grow">
            <label htmlFor="expense-note">Keterangan</label>
            <input
              id="expense-note"
              type="text"
              placeholder="Contoh: bayar sewa bus, konsumsi rapat"
              value={note}
              maxLength={120}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="expense-program">Kaitkan ke program (opsional)</label>
            <select
              id="expense-program"
              value={validProgramId}
              onChange={(e) => setProgramId(e.target.value)}
            >
              <option value="">Umum</option>
              {data.programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn-primary expense-save" onClick={saveExpense}>
            <IconCheck width={19} height={19} /> Simpan Pengeluaran
          </button>
        </div>
      </section>
      ) : null}

      <section className="card">
        <div className="card-head">
          <h2>Riwayat Pengeluaran</h2>
          <span className="muted small">
            {expenses.length} catatan · total {rupiah(total)}
          </span>
        </div>
        {expenses.length === 0 ? (
          <div className="empty empty-small">
            <div className="empty-icon">
              <IconWallet />
            </div>
            <h3>Belum ada pengeluaran</h3>
          </div>
        ) : (
          <ul className="list">
            {expenses.map((e) => {
              const linkedName = e.programId ? programName.get(e.programId) : undefined;
              return (
                <li className="list-row" key={e.id}>
                  <div className="list-row-main">
                    <div className="list-row-title">
                      <strong>{e.note}</strong>
                      {linkedName ? (
                        <span className="badge badge-program">{linkedName}</span>
                      ) : (
                        <span className="badge badge-umum">Umum</span>
                      )}
                    </div>
                    <div className="list-row-meta">
                      {formatDate(e.date)} · Keluar{' '}
                      <strong className="text-danger">-{rupiah(e.amount)}</strong>
                    </div>
                  </div>
                  {!readOnly ? (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Hapus pengeluaran ${e.note}`}
                        onClick={() => removeExpense(e.id, e.amount, e.note)}
                      >
                        <IconTrash width={18} height={18} />
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
