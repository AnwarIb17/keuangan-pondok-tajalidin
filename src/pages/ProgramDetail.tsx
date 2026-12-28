import { useMemo, useState } from 'react';
import type { AppData, PageProps } from '../types';
import type { ParticipantStatus } from '../types';
import type { ParticipantSummary, ProgramSummary } from '../lib/calc';
import { formatDate, rupiah, todayISO, uid } from '../lib/format';
import { MoneyInput } from '../components/MoneyInput';
import { StatusBadge } from '../components/StatusBadge';
import {
  IconArchive,
  IconBack,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '../components/Icons';

type StatusFilter = 'all' | ParticipantStatus;
const PAGE_SIZE = 30;

interface ProgramDetailProps {
  data: AppData;
  summary: ProgramSummary;
  update: PageProps['update'];
  notify: PageProps['notify'];
  readOnly?: boolean;
  onBack: () => void;
  onEdit: () => void;
}

export function ProgramDetail({ data, summary, update, notify, readOnly = false, onBack, onEdit }: ProgramDetailProps) {
  const { program } = summary;
  const programExpenses = data.expenses
    .filter((e) => e.programId === program.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const expenseTotal = programExpenses.reduce((sum, e) => sum + e.amount, 0);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<'name' | 'remaining'>('name');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const pct =
    summary.target > 0 ? Math.min(100, Math.round((summary.collected / summary.target) * 100)) : 0;

  function addParticipant() {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Tulis nama peserta dulu.');
      return;
    }
    update((d) => ({
      ...d,
      participants: [
        ...d.participants,
        {
          id: uid(),
          programId: program.id,
          name: trimmed,
          note: note.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setName('');
    setNote('');
    setQuery('');
    setStatusFilter('all');
    setLimit(PAGE_SIZE);
    notify(`Peserta ${trimmed} ditambahkan.`);
  }

  function toggleArchive() {
    if (!program.archived && summary.remaining > 0) {
      const ok = window.confirm(
        `Program "${program.name}" masih punya sisa tagihan ${rupiah(summary.remaining)}. Tetap arsipkan?`,
      );
      if (!ok) return;
    }
    const nextArchived = !program.archived;
    update((d) => ({
      ...d,
      programs: d.programs.map((p) => (p.id === program.id ? { ...p, archived: nextArchived } : p)),
    }));
    notify(nextArchived ? 'Program diarsipkan. Buka di daftar arsip untuk mengaktifkannya lagi.' : 'Program diaktifkan kembali.');
  }

  function removeProgram() {
    const jumlahPeserta = summary.participants.length;
    const catatanPengeluaran =
      programExpenses.length > 0
        ? ` ${programExpenses.length} catatan pengeluaran tidak dihapus, tetapi dilepas menjadi pengeluaran umum.`
        : '';
    if (
      !window.confirm(
        `Hapus program "${program.name}"? ${jumlahPeserta} peserta beserta seluruh riwayat cicilannya juga akan dihapus.${catatanPengeluaran}`,
      )
    ) {
      return;
    }
    update((d) => {
      const ids = new Set(d.participants.filter((p) => p.programId === program.id).map((p) => p.id));
      return {
        ...d,
        programs: d.programs.filter((p) => p.id !== program.id),
        participants: d.participants.filter((p) => p.programId !== program.id),
        installments: d.installments.filter((i) => !ids.has(i.participantId)),
        expenses: d.expenses.map((e) => (e.programId === program.id ? { ...e, programId: '' } : e)),
      };
    });
    notify('Program dihapus.');
    onBack();
  }

  const filters: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Semua', count: summary.participants.length },
    { value: 'belum', label: 'Belum lunas', count: summary.countBelum },
    { value: 'lunas', label: 'Lunas', count: summary.countLunas },
    { value: 'lewat', label: 'Lewat jatuh tempo', count: summary.countLewat },
  ];

  const keyword = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    const list = summary.participants.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!keyword) return true;
      return `${p.participant.name} ${p.participant.note}`.toLowerCase().includes(keyword);
    });
    return list.sort((a, b) =>
      sortBy === 'remaining'
        ? b.remaining - a.remaining || a.participant.name.localeCompare(b.participant.name, 'id')
        : a.participant.name.localeCompare(b.participant.name, 'id'),
    );
  }, [summary.participants, statusFilter, keyword, sortBy]);

  const visible = filtered.slice(0, limit);
  const isFiltering = keyword !== '' || statusFilter !== 'all';

  function changeQuery(value: string) {
    setQuery(value);
    setLimit(PAGE_SIZE);
  }

  function changeFilter(value: StatusFilter) {
    setStatusFilter(value);
    setLimit(PAGE_SIZE);
  }

  function changeSort(value: 'name' | 'remaining') {
    setSortBy(value);
    setLimit(PAGE_SIZE);
  }

  function resetFilters() {
    setQuery('');
    setStatusFilter('all');
    setLimit(PAGE_SIZE);
  }

  return (
    <div className="page">
      <button type="button" className="back-link" onClick={onBack}>
        <IconBack width={18} height={18} /> Semua program
      </button>

      <section className="page-hero">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Jatuh tempo {formatDate(program.dueDate)}</p>
            <h1>{program.name}</h1>
          </div>
          {program.archived ? (
            <span className="page-hero-badge">Diarsipkan</span>
          ) : summary.overdue ? (
            <span className="page-hero-badge warn">Lewat tempo</span>
          ) : null}
        </div>
        {!readOnly ? (
          <div className="page-hero-actions">
            <button type="button" className="btn btn-soft btn-sm" onClick={onEdit}>
              <IconEdit width={16} height={16} /> Ubah
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleArchive}>
              <IconArchive width={16} height={16} /> {program.archived ? 'Aktifkan lagi' : 'Arsipkan'}
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={removeProgram}>
              <IconTrash width={16} height={16} /> Hapus
            </button>
          </div>
        ) : null}
      </section>

      {program.archived ? (
        <div className="note-box archived-note">
          <IconArchive width={18} height={18} />
          <span>
            Program <strong>diarsipkan</strong>. Tidak dihitung di Dashboard dan laporan.
          </span>
        </div>
      ) : null}

      {program.note ? <p className="program-note">{program.note}</p> : null}

      <section className="card">
        <div className="info-grid">
          <div className="info">
            <span>Biaya per peserta</span>
            <strong>{rupiah(program.fee)}</strong>
          </div>
          <div className="info">
            <span>Peserta</span>
            <strong>{summary.participants.length} orang</strong>
          </div>
          <div className="info">
            <span>Terkumpul</span>
            <strong>{rupiah(summary.collected)}</strong>
          </div>
          <div className="info">
            <span>Target dana</span>
            <strong>{rupiah(summary.target)}</strong>
          </div>
          <div className="info">
            <span>Sisa tagihan</span>
            <strong className={summary.remaining > 0 ? 'text-warn' : ''}>{rupiah(summary.remaining)}</strong>
          </div>
        </div>
        <div className="progress-row">
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
          <span className="muted small">
            {pct}% dari {program.target > 0 ? `target dana ${rupiah(summary.target)}` : `total tagihan ${rupiah(summary.totalBill)}`}
          </span>
        </div>
        {summary.participants.length > 0 ? (
          <div className="chip-row summary-chips">
            <span className="badge badge-lunas">{summary.countLunas} lunas</span>
            <span className="badge badge-belum">{summary.countBelum} belum lunas</span>
            <span className="badge badge-lewat">{summary.countLewat} lewat jatuh tempo</span>
          </div>
        ) : null}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Pengeluaran program</h2>
          <span className="muted small">
            {programExpenses.length} catatan · total {rupiah(expenseTotal)}
          </span>
        </div>
        {programExpenses.length === 0 ? (
          <p className="muted small">Belum ada pengeluaran untuk program ini.</p>
        ) : (
          <ul className="list">
            {programExpenses.map((e) => (
              <li className="list-row" key={e.id}>
                <div className="list-row-main">
                  <div className="list-row-title">
                    <strong>{e.note}</strong>
                  </div>
                  <div className="list-row-meta">{formatDate(e.date)}</div>
                </div>
                <strong className="text-danger">-{rupiah(e.amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="section-head">
        <h2>Peserta ({summary.participants.length})</h2>
      </div>

      {!readOnly ? (
      <div className="card add-participant">
        <div className="field">
          <label htmlFor="participant-name">Nama peserta</label>
          <input
            id="participant-name"
            type="text"
            placeholder="Nama santri atau warga"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addParticipant();
              }
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="participant-note">Keterangan (opsional)</label>
          <input
            id="participant-note"
            type="text"
            placeholder="Contoh: warga / kelas"
            value={note}
            maxLength={80}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={addParticipant}>
          <IconPlus width={18} height={18} /> Tambah Peserta
        </button>
      </div>
      ) : null}

      {summary.participants.length === 0 ? (
        <div className="empty card">
          <p>Belum ada peserta.</p>
        </div>
      ) : (
        <>
          <div className="card participant-tools">
            <div className="search-field">
              <IconSearch className="search-icon" width={18} height={18} />
              <input
                type="text"
                value={query}
                placeholder="Cari nama atau keterangan…"
                aria-label="Cari peserta"
                maxLength={80}
                onChange={(e) => changeQuery(e.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className="icon-btn search-clear"
                  aria-label="Hapus pencarian"
                  onClick={() => changeQuery('')}
                >
                  <IconX width={18} height={18} />
                </button>
              ) : null}
            </div>
            <div className="participant-filter-row">
              <div className="filter-chips" role="group" aria-label="Saring status peserta">
                {filters.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className={'chip chip-sm' + (statusFilter === f.value ? ' active' : '')}
                    aria-pressed={statusFilter === f.value}
                    onClick={() => changeFilter(f.value)}
                  >
                    {f.label}
                    <span className="chip-count">{f.count}</span>
                  </button>
                ))}
              </div>
              <div className="field participant-sort">
                <label htmlFor="participant-sort">Urutkan</label>
                <select
                  id="participant-sort"
                  value={sortBy}
                  onChange={(e) => changeSort(e.target.value as 'name' | 'remaining')}
                >
                  <option value="name">Nama A–Z</option>
                  <option value="remaining">Sisa tagihan terbesar</option>
                </select>
              </div>
            </div>
          </div>

          {filtered.length > 0 ? (
            <p className="participant-count muted small" aria-live="polite">
              Menampilkan {visible.length} dari {filtered.length} peserta
              {isFiltering ? ` (dari ${summary.participants.length})` : ''}
            </p>
          ) : null}

          {filtered.length === 0 ? (
            <div className="empty card">
              <p>Tidak ada yang cocok.</p>
              <button type="button" className="btn btn-soft" onClick={resetFilters}>
                Tampilkan semua
              </button>
            </div>
          ) : (
            <>
              <div className="participant-list">
                {visible.map((p) => (
                  <ParticipantCard
                    key={p.participant.id}
                    summary={p}
                    update={update}
                    notify={notify}
                    readOnly={readOnly}
                  />
                ))}
              </div>
              {visible.length < filtered.length ? (
                <button
                  type="button"
                  className="btn btn-ghost load-more"
                  onClick={() => setLimit((n) => n + PAGE_SIZE)}
                >
                  Tampilkan lebih banyak ({filtered.length - visible.length} lagi)
                </button>
              ) : null}
            </>
          )}
        </>
      )}
    </div>
  );
}

interface ParticipantCardProps {
  summary: ParticipantSummary;
  update: PageProps['update'];
  notify: PageProps['notify'];
  readOnly?: boolean;
}

function ParticipantCard({ summary, update, notify, readOnly = false }: ParticipantCardProps) {
  const { participant, paid, remaining, status, installments } = summary;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');

  function addInstallment() {
    if (amount <= 0) {
      notify('Isi nominal cicilan dulu.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      notify('Isi tanggal pembayaran dulu.');
      return;
    }
    update((d) => ({
      ...d,
      installments: [
        ...d.installments,
        {
          id: uid(),
          participantId: participant.id,
          date,
          amount,
          note: note.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setAmount(0);
    setNote('');
    notify(`Cicilan ${participant.name} dicatat.`);
  }

  function removeInstallment(id: string, nominal: number) {
    if (!window.confirm(`Hapus cicilan sebesar ${rupiah(nominal)}?`)) return;
    update((d) => ({ ...d, installments: d.installments.filter((i) => i.id !== id) }));
    notify('Cicilan dihapus.');
  }

  function removeParticipant() {
    if (!window.confirm(`Hapus peserta "${participant.name}" beserta seluruh riwayat cicilannya?`)) return;
    update((d) => ({
      ...d,
      participants: d.participants.filter((p) => p.id !== participant.id),
      installments: d.installments.filter((i) => i.participantId !== participant.id),
    }));
    notify('Peserta dihapus.');
  }

  return (
    <div className={'participant' + (open ? ' open' : '')}>
      <div className="participant-head">
        <div className="participant-info">
          <div className="participant-name">
            <strong>{participant.name}</strong>
            <StatusBadge status={status} />
          </div>
          <div className="participant-meta">
            Dibayar <strong>{rupiah(paid)}</strong> ·{' '}
            {remaining > 0 ? (
              <>
                Sisa{' '}
                <strong className={status === 'lewat' ? 'text-danger' : 'text-warn'}>{rupiah(remaining)}</strong>
              </>
            ) : (
              'Lunas'
            )}
            {participant.note ? ` · ${participant.note}` : ''}
          </div>
        </div>
        <div className="participant-actions">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setOpen((o) => !o)}>
            {open
              ? 'Tutup'
              : readOnly
                ? installments.length > 0
                  ? `Riwayat (${installments.length})`
                  : 'Detail'
                : installments.length > 0
                  ? `Riwayat (${installments.length})`
                  : 'Bayar / Cicil'}
          </button>
          {!readOnly ? (
            <button
              type="button"
              className="icon-btn danger"
              onClick={removeParticipant}
              aria-label={`Hapus peserta ${participant.name}`}
            >
              <IconTrash width={18} height={18} />
            </button>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="participant-body">
          <div className="installment-list">
            {installments.length === 0 ? (
              <p className="muted small">
                Belum ada pembayaran.
              </p>
            ) : (
              installments.map((i) => (
                <div className="installment" key={i.id}>
                  <div>
                    <strong>{rupiah(i.amount)}</strong>
                    <span className="muted"> · {formatDate(i.date)}</span>
                    {i.note ? <div className="row-note">{i.note}</div> : null}
                  </div>
                  {!readOnly ? (
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => removeInstallment(i.id, i.amount)}
                      aria-label={`Hapus cicilan ${rupiah(i.amount)}`}
                    >
                      <IconTrash width={16} height={16} />
                    </button>
                  ) : null}
                </div>
              ))
            )}
          </div>

          {!readOnly ? (
          <div className="add-installment">
            <div className="field">
              <label htmlFor={`date-${participant.id}`}>Tanggal bayar</label>
              <input
                id={`date-${participant.id}`}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <div className="label-row">
                <label htmlFor={`amount-${participant.id}`}>Nominal</label>
                {remaining > 0 ? (
                  <button type="button" className="link-btn" onClick={() => setAmount(remaining)}>
                    Isi sisa ({rupiah(remaining)})
                  </button>
                ) : null}
              </div>
              <MoneyInput
                id={`amount-${participant.id}`}
                value={amount}
                onChange={setAmount}
                ariaLabel={`Nominal cicilan ${participant.name}`}
              />
            </div>
            <div className="field grow">
              <label htmlFor={`note-${participant.id}`}>Catatan (opsional)</label>
              <input
                id={`note-${participant.id}`}
                type="text"
                placeholder="Contoh: cicilan ke-2"
                value={note}
                maxLength={100}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-primary" onClick={addInstallment}>
              <IconPlus width={18} height={18} /> Catat Cicilan
            </button>
          </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
