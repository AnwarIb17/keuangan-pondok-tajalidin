import { useEffect, useState, type FormEvent } from 'react';
import type { PageProps, Program } from '../types';
import { buildProgramSummaries } from '../lib/calc';
import { formatDate, rupiah, todayISO, uid } from '../lib/format';
import { MoneyInput } from '../components/MoneyInput';
import { Modal } from '../components/Modal';
import {
  IconAlert,
  IconArchive,
  IconBell,
  IconChevronRight,
  IconPlus,
  IconProgram,
} from '../components/Icons';
import { ProgramDetail } from './ProgramDetail';
import { Tunggakan } from './Tunggakan';

interface ProgramsPageProps extends PageProps {
  focusProgramId: string | null;
  onFocusConsumed: () => void;
  focusTunggakan: boolean;
  onFocusTunggakanConsumed: () => void;
}

interface ProgramValues {
  name: string;
  fee: number;
  dueDate: string;
  target: number;
  note: string;
}

function defaultDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ProgramsPage({
  data,
  update,
  notify,
  readOnly = false,
  focusProgramId,
  onFocusConsumed,
  focusTunggakan,
  onFocusTunggakanConsumed,
}: ProgramsPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(focusProgramId);
  const [tunggakanOpen, setTunggakanOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);

  useEffect(() => {
    if (focusProgramId) {
      setSelectedId(focusProgramId);
      setTunggakanOpen(false);
      onFocusConsumed();
    }
  }, [focusProgramId, onFocusConsumed]);

  useEffect(() => {
    if (focusTunggakan) {
      setSelectedId(null);
      setTunggakanOpen(true);
      onFocusTunggakanConsumed();
    }
  }, [focusTunggakan, onFocusTunggakanConsumed]);

  const today = todayISO();
  const summaries = buildProgramSummaries(data, today);
  const active = summaries.filter((s) => !s.program.archived);
  const archived = summaries.filter((s) => s.program.archived);
  const unpaidCount = active.reduce(
    (sum, s) => sum + s.participants.filter((p) => p.status !== 'lunas' && p.remaining > 0).length,
    0,
  );
  const totalRemaining = active.reduce((sum, s) => sum + s.remaining, 0);
  const overdueCount = active.reduce((sum, s) => sum + s.countLewat, 0);
  const selected = summaries.find((s) => s.program.id === selectedId) ?? null;

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(program: Program) {
    setEditing(program);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  function saveProgram(values: ProgramValues) {
    if (editing) {
      const id = editing.id;
      update((d) => ({
        ...d,
        programs: d.programs.map((p) => (p.id === id ? { ...p, ...values } : p)),
      }));
      notify('Program diperbarui.');
      closeForm();
      return;
    }
    const id = uid();
    update((d) => ({
      ...d,
      programs: [
        ...d.programs,
        { id, ...values, archived: false, createdAt: new Date().toISOString() },
      ],
    }));
    closeForm();
    setSelectedId(id);
    notify('Program ditambahkan. Sekarang tambahkan pesertanya.');
  }

  if (selected) {
    return (
      <>
        <ProgramDetail
          data={data}
          summary={selected}
          update={update}
          notify={notify}
          readOnly={readOnly}
          onBack={() => setSelectedId(null)}
          onEdit={() => openEdit(selected.program)}
        />
        {formOpen && !readOnly ? <ProgramFormModal initial={editing} onClose={closeForm} onSave={saveProgram} /> : null}
      </>
    );
  }

  if (tunggakanOpen) {
    return (
      <Tunggakan
        data={data}
        notify={notify}
        onBack={() => setTunggakanOpen(false)}
        onOpenProgram={(programId) => {
          setTunggakanOpen(false);
          setSelectedId(programId);
        }}
      />
    );
  }

  return (
    <div className="page">
      <section className="page-hero">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Biaya & cicilan peserta</p>
            <h1>Program & Kegiatan</h1>
          </div>
          <span className="page-hero-badge">{active.length} aktif</span>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTunggakanOpen(true)}>
            <IconBell width={16} height={16} /> Tunggakan{unpaidCount > 0 ? ` (${unpaidCount})` : ''}
          </button>
          {!readOnly ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
              <IconPlus width={17} height={17} /> Program Baru
            </button>
          ) : null}
        </div>
      </section>

      {active.length > 0 ? (
        <div className="stat-grid cols-2">
          <div className="stat">
            <div className="stat-head">
              <span className="stat-icon tone-blue">
                <IconProgram />
              </span>
              <span className="stat-label">Program aktif</span>
            </div>
            <div className="stat-value">{active.length} program</div>
            <div className="stat-sub">
              {active.reduce((sum, s) => sum + s.participants.length, 0)} peserta
            </div>
          </div>
          <div className={'stat' + (overdueCount > 0 || totalRemaining > 0 ? ' warn' : '')}>
            <div className="stat-head">
              <span className="stat-icon tone-amber">
                <IconAlert />
              </span>
              <span className="stat-label">Sisa tagihan</span>
            </div>
            <div className="stat-value">{rupiah(totalRemaining)}</div>
            <div className="stat-sub">
              {overdueCount > 0 ? `${overdueCount} lewat jatuh tempo` : totalRemaining > 0 ? 'Belum lewat tempo' : 'Tidak ada tunggakan'}
            </div>
          </div>
        </div>
      ) : null}

      {summaries.length === 0 ? (
        <div className="empty card">
          <div className="empty-icon">
            <IconProgram />
          </div>
          <h3>Belum ada program</h3>
          <p>Isi biaya dan jatuh tempo, lalu tambah peserta.</p>
          {!readOnly ? (
            <button type="button" className="btn btn-primary" onClick={openNew}>
              <IconPlus width={18} height={18} /> Buat Program Pertama
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {active.length === 0 ? (
            <div className="empty card">
              <h3>Semua program diarsipkan</h3>
            </div>
          ) : (
            <div className="program-grid">
              {active.map((s) => {
                const pct = s.target > 0 ? Math.min(100, Math.round((s.collected / s.target) * 100)) : 0;
                return (
                  <div
                    key={s.program.id}
                    className="card program-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(s.program.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(s.program.id);
                      }
                    }}
                  >
                    <div className="program-card-head">
                      <div>
                        <h3>{s.program.name}</h3>
                        <p className="program-card-meta">
                          Jatuh tempo {formatDate(s.program.dueDate)}
                          {s.overdue ? ' · sudah lewat' : ''} · {rupiah(s.program.fee)} / peserta
                        </p>
                      </div>
                      <IconChevronRight className="muted" />
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="program-card-target muted small">
                      {pct}% dari {s.program.target > 0 ? 'target' : 'total tagihan'} {rupiah(s.target)}
                    </p>
                    <div className="program-card-nums">
                      <span>
                        Terkumpul
                        <strong>{rupiah(s.collected)}</strong>
                      </span>
                      {s.program.target > 0 ? (
                        <span>
                          Target dana
                          <strong>{rupiah(s.program.target)}</strong>
                        </span>
                      ) : null}
                      <span>
                        Sisa tagihan
                        <strong>{rupiah(s.remaining)}</strong>
                      </span>
                    </div>
                    <div className="chip-row">
                      {s.participants.length === 0 ? (
                        <span className="badge badge-belum">Belum ada peserta</span>
                      ) : (
                        <>
                          {s.countLunas > 0 ? <span className="badge badge-lunas">{s.countLunas} lunas</span> : null}
                          {s.countBelum > 0 ? (
                            <span className="badge badge-belum">{s.countBelum} belum lunas</span>
                          ) : null}
                          {s.countLewat > 0 ? (
                            <span className="badge badge-lewat">{s.countLewat} lewat jatuh tempo</span>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {archived.length > 0 ? (
            <section className="card archived-section">
              <div className="card-head">
                <h2>
                  <IconArchive width={17} height={17} /> Program diarsipkan ({archived.length})
                </h2>
              </div>
              <p className="muted small section-text">Tidak dihitung di Dashboard dan laporan.</p>
              <ul className="list">
                {archived.map((s) => (
                  <li className="list-row" key={s.program.id}>
                    <div className="list-row-main">
                      <div className="list-row-title">
                        <strong>{s.program.name}</strong>
                        <span className="badge badge-umum">Diarsipkan</span>
                      </div>
                      <div className="list-row-meta">
                        {s.participants.length} peserta · Terkumpul <strong>{rupiah(s.collected)}</strong> dari{' '}
                        {rupiah(s.totalBill)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Buka program arsip ${s.program.name}`}
                      onClick={() => setSelectedId(s.program.id)}
                    >
                      <IconChevronRight />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      {formOpen && !readOnly ? <ProgramFormModal initial={editing} onClose={closeForm} onSave={saveProgram} /> : null}
    </div>
  );
}

interface ProgramFormModalProps {
  initial: Program | null;
  onClose: () => void;
  onSave: (values: ProgramValues) => void;
}

function ProgramFormModal({ initial, onClose, onSave }: ProgramFormModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [fee, setFee] = useState(initial?.fee ?? 0);
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? defaultDueDate());
  const [target, setTarget] = useState(initial?.target ?? 0);
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama program belum diisi.');
      return;
    }
    if (fee <= 0) {
      setError('Biaya per peserta harus lebih dari 0.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      setError('Tanggal jatuh tempo belum diisi.');
      return;
    }
    onSave({ name: name.trim(), fee, dueDate, target, note: note.trim() });
  }

  return (
    <Modal title={initial ? 'Ubah Program' : 'Program Baru'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="program-name">Nama program / kegiatan</label>
            <input
              id="program-name"
              type="text"
              placeholder="Contoh: Rihlah Santri ke Yogyakarta"
              value={name}
              maxLength={80}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="program-fee">Biaya per peserta</label>
              <MoneyInput id="program-fee" value={fee} onChange={setFee} placeholder="0" />
            </div>
            <div className="field">
              <label htmlFor="program-due">Tanggal jatuh tempo</label>
              <input
                id="program-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <div className="label-row">
              <label htmlFor="program-target">Target dana program (opsional)</label>
              {target > 0 ? (
                <button type="button" className="link-btn" onClick={() => setTarget(0)}>
                  Kosongkan
                </button>
              ) : null}
            </div>
            <MoneyInput id="program-target" value={target} onChange={setTarget} placeholder="0" />
            <span className="muted small">Kosongkan bila target ikut total tagihan peserta.</span>
          </div>
          <div className="field">
            <label htmlFor="program-note">Catatan (opsional)</label>
            <textarea
              id="program-note"
              placeholder="Contoh: untuk santri dan warga masyarakat"
              value={note}
              maxLength={240}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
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
          <button type="submit" className="btn btn-primary">
            {initial ? 'Simpan Perubahan' : 'Simpan Program'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
