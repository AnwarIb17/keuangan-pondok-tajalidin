import { useMemo, useState } from 'react';
import type { AppData, Program } from '../types';
import type { ParticipantSummary } from '../lib/calc';
import { buildProgramSummaries } from '../lib/calc';
import { formatDate, rupiah, todayISO } from '../lib/format';
import { copyText } from '../lib/clipboard';
import { StatusBadge } from '../components/StatusBadge';
import {
  IconAlert,
  IconBack,
  IconBell,
  IconChevronRight,
  IconCopy,
  IconSearch,
  IconWallet,
  IconX,
} from '../components/Icons';

const PAGE_SIZE = 50;

interface TunggakanProps {
  data: AppData;
  notify: (message: string) => void;
  onBack: () => void;
  onOpenProgram: (programId: string) => void;
}

interface TunggakanRow {
  summary: ParticipantSummary;
  program: Program;
  fee: number;
}

/** Selisih hari dari hari ini ke tanggal jatuh tempo. Positif berarti sudah lewat. */
function daysOverdue(dueDate: string): number {
  const today = todayISO();
  const parse = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).getTime();
  };
  return Math.round((parse(today) - parse(dueDate)) / 86400000);
}

function reminderText(row: TunggakanRow): string {
  const { participant, remaining } = row.summary;
  return [
    `Assalamu'alaikum, Bapak/Ibu wali ${participant.name}.`,
    '',
    `Kami mengingatkan bahwa pembayaran program "${row.program.name}" untuk ${participant.name} masih tersisa ${rupiah(remaining)} dari total ${rupiah(row.fee)}.`,
    `Jatuh tempo: ${formatDate(row.program.dueDate)}.`,
    '',
    'Pembayaran dapat disetorkan ke bendahara Pondok Pesantren Tajalidin. Terima kasih.',
    '',
    'Bendahara Pondok Pesantren Tajalidin',
  ].join('\n');
}

/** Daftar seluruh peserta yang belum lunas dari program aktif, dengan pesan pengingat. */
export function Tunggakan({ data, notify, onBack, onOpenProgram }: TunggakanProps) {
  const [programFilter, setProgramFilter] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePrograms = useMemo(
    () => buildProgramSummaries(data).filter((s) => !s.program.archived),
    [data],
  );

  const rows = useMemo<TunggakanRow[]>(() => {
    const list: TunggakanRow[] = [];
    for (const s of activePrograms) {
      for (const p of s.participants) {
        if (p.status === 'lunas' || p.remaining <= 0) continue;
        list.push({ summary: p, program: s.program, fee: s.program.fee });
      }
    }
    return list.sort(
      (a, b) =>
        a.program.dueDate.localeCompare(b.program.dueDate) ||
        b.summary.remaining - a.summary.remaining ||
        a.summary.participant.name.localeCompare(b.summary.participant.name, 'id'),
    );
  }, [activePrograms]);

  const totalRemaining = rows.reduce((sum, r) => sum + r.summary.remaining, 0);
  const totalLewat = rows.reduce((sum, r) => sum + (r.summary.status === 'lewat' ? 1 : 0), 0);

  const keyword = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (programFilter && r.program.id !== programFilter) return false;
      if (!keyword) return true;
      return `${r.summary.participant.name} ${r.summary.participant.note} ${r.program.name}`
        .toLowerCase()
        .includes(keyword);
    });
  }, [rows, programFilter, keyword]);

  const visible = filtered.slice(0, limit);
  const isFiltering = keyword !== '' || programFilter !== '';

  // Kelompokkan baris yang tampil per program, tetap dalam urutan jatuh tempo.
  const grouped = useMemo(() => {
    const map = new Map<string, { program: Program; rows: { row: TunggakanRow; fee: number }[] }>();
    for (const row of visible) {
      const group = map.get(row.program.id) ?? { program: row.program, rows: [] };
      group.rows.push({ row, fee: row.fee });
      map.set(row.program.id, group);
    }
    return Array.from(map.values());
  }, [visible]);

  async function copyReminder(row: TunggakanRow) {
    const ok = await copyText(reminderText(row));
    if (!ok) {
      notify('Pesan gagal disalin. Coba lagi.');
      return;
    }
    setCopiedId(row.summary.participant.id);
    window.setTimeout(() => setCopiedId((id) => (id === row.summary.participant.id ? null : id)), 2000);
    notify(`Pesan pengingat untuk ${row.summary.participant.name} disalin. Tempel di WhatsApp.`);
  }

  function resetFilters() {
    setQuery('');
    setProgramFilter('');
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
            <p className="page-hero-eyebrow">Peserta belum lunas</p>
            <h1>Daftar Tunggakan</h1>
          </div>
          <span className="page-hero-badge">{rows.length} orang</span>
        </div>
      </section>

      <div className="stat-grid cols-3">
        <div className={'stat' + (totalRemaining > 0 ? ' warn' : '')}>
          <div className="stat-head">
            <span className="stat-icon tone-amber">
              <IconWallet />
            </span>
            <span className="stat-label">Total tunggakan</span>
          </div>
          <div className="stat-value">{rupiah(totalRemaining)}</div>
          <div className="stat-sub">dari {activePrograms.length} program aktif</div>
        </div>
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon tone-blue">
              <IconBell />
            </span>
            <span className="stat-label">Belum lunas</span>
          </div>
          <div className="stat-value">{rows.length} orang</div>
          <div className="stat-sub">sisa tagihan</div>
        </div>
        <div className={'stat' + (totalLewat > 0 ? ' warn' : '')}>
          <div className="stat-head">
            <span className="stat-icon tone-red">
              <IconAlert />
            </span>
            <span className="stat-label">Lewat tempo</span>
          </div>
          <div className="stat-value">{totalLewat} orang</div>
          <div className="stat-sub">sudah melewati jatuh tempo</div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty card">
          <div className="empty-icon">
            <IconBell />
          </div>
          <h3>Tidak ada tunggakan</h3>
          <p>Semua peserta sudah lunas.</p>
        </div>
      ) : (
        <>
          <div className="card participant-tools">
            <div className="search-field">
              <IconSearch className="search-icon" width={18} height={18} />
              <input
                type="text"
                value={query}
                placeholder="Cari peserta atau program…"
                aria-label="Cari tunggakan"
                maxLength={80}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
              />
              {query ? (
                <button
                  type="button"
                  className="icon-btn search-clear"
                  aria-label="Hapus pencarian"
                  onClick={() => {
                    setQuery('');
                    setLimit(PAGE_SIZE);
                  }}
                >
                  <IconX width={18} height={18} />
                </button>
              ) : null}
            </div>
            <div className="field participant-sort">
              <label htmlFor="tunggakan-program">Program</label>
              <select
                id="tunggakan-program"
                value={programFilter}
                onChange={(e) => {
                  setProgramFilter(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
              >
                <option value="">Semua program aktif</option>
                {activePrograms
                  .filter((s) => s.participants.some((p) => p.status !== 'lunas' && p.remaining > 0))
                  .map((s) => (
                    <option key={s.program.id} value={s.program.id}>
                      {s.program.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty card">
              <p>Tidak ada yang cocok.</p>
              <button type="button" className="btn btn-soft" onClick={resetFilters}>
                Tampilkan semua
              </button>
            </div>
          ) : (
            <>
              <p className="participant-count muted small" aria-live="polite">
                Menampilkan {visible.length} dari {filtered.length} peserta
                {isFiltering ? ` (dari ${rows.length})` : ''}
              </p>
              {grouped.map((group) => {
                const overdue = group.program.dueDate < todayISO();
                const lateDays = daysOverdue(group.program.dueDate);
                const subtotal = group.rows.reduce((sum, r) => sum + r.row.summary.remaining, 0);
                return (
                  <section className="card tunggakan-group" key={group.program.id}>
                    <div className="card-head">
                      <div>
                        <h2>{group.program.name}</h2>
                        <p className="muted small">
                          Jatuh tempo {formatDate(group.program.dueDate)}
                          {overdue ? (
                            <span className="text-danger"> · lewat {lateDays} hari</span>
                          ) : (
                            <span> · {Math.abs(lateDays)} hari lagi</span>
                          )}
                          {' '}· {group.rows.length} peserta belum lunas
                        </p>
                      </div>
                      <div className="tunggakan-group-side">
                        <span className="muted small">Sisa tagihan</span>
                        <strong className="text-warn">{rupiah(subtotal)}</strong>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => onOpenProgram(group.program.id)}
                        >
                          Buka program
                        </button>
                      </div>
                    </div>
                    <ul className="list">
                      {group.rows.map(({ row }) => {
                        const { participant, remaining, paid } = row.summary;
                        return (
                          <li className="list-row" key={participant.id}>
                            <div className="list-row-main">
                              <div className="list-row-title">
                                <strong>{participant.name}</strong>
                                <StatusBadge status={row.summary.status} />
                              </div>
                              <div className="list-row-meta">
                                Dibayar <strong>{rupiah(paid)}</strong> dari {rupiah(row.fee)} · Sisa{' '}
                                <strong className={row.summary.status === 'lewat' ? 'text-danger' : 'text-warn'}>
                                  {rupiah(remaining)}
                                </strong>
                                {participant.note ? ` · ${participant.note}` : ''}
                              </div>
                            </div>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => copyReminder(row)}
                              >
                                <IconCopy width={16} height={16} />
                                {copiedId === participant.id ? 'Tersalin' : 'Salin pengingat'}
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                aria-label={`Buka program ${row.program.name}`}
                                onClick={() => onOpenProgram(row.program.id)}
                              >
                                <IconChevronRight />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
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
