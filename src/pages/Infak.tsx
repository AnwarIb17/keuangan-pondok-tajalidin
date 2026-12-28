import { useRef, useState } from 'react';
import type { ClassItem, InfakPayment, PageProps } from '../types';
import { infakFor, summarizeInfakMonth } from '../lib/calc';
import { currentPeriod, monthLabel, rupiah, shiftPeriod, uid } from '../lib/format';
import { MoneyInput } from '../components/MoneyInput';
import { Modal } from '../components/Modal';
import { PaidBadge } from '../components/StatusBadge';
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconInfak,
  IconPlus,
  IconTrash,
  IconWallet,
} from '../components/Icons';

export function InfakPage({ data, update, notify, readOnly = false }: PageProps) {
  const [period, setPeriod] = useState(currentPeriod());
  const [pickedId, setPickedId] = useState('');
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  const formRef = useRef<HTMLDivElement | null>(null);

  const classes = data.classes;
  const selectedId = classes.some((c) => c.id === pickedId) ? pickedId : (classes[0]?.id ?? '');
  const selectedClass = classes.find((c) => c.id === selectedId);
  const existing = selectedClass ? infakFor(data, selectedClass.id, period) : undefined;
  const summary = summarizeInfakMonth(data, period);
  const paidPct =
    summary.totalClasses > 0 ? Math.round((summary.paidClasses / summary.totalClasses) * 100) : 0;

  function changePeriod(next: string) {
    if (!next || next === period) return;
    setPeriod(next);
    setAmount(0);
    setNote('');
    setShowNote(false);
  }

  function pickClass(id: string) {
    setPickedId(id);
    setAmount(0);
    setNote('');
    setShowNote(false);
  }

  function focusForm(selectValue: boolean) {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      const input = document.getElementById('infak-amount') as HTMLInputElement | null;
      input?.focus({ preventScroll: true });
      if (selectValue) input?.select();
    }, 250);
  }

  function startBlank(classId: string) {
    setPickedId(classId);
    setAmount(0);
    setNote('');
    setShowNote(false);
    focusForm(false);
  }

  function startEdit(classId: string, payment: InfakPayment) {
    setPickedId(classId);
    setAmount(payment.amount);
    setNote(payment.note);
    setShowNote(Boolean(payment.note));
    focusForm(true);
  }

  function handleSave() {
    if (!selectedClass) {
      notify('Belum ada kelas. Tambahkan kelas dulu.');
      return;
    }
    if (amount <= 0) {
      notify('Isi nominal setoran terlebih dahulu.');
      return;
    }
    const targetClass = selectedClass;
    const isUpdate = Boolean(existing);
    update((d) => {
      const found = d.infak.find((p) => p.classId === targetClass.id && p.period === period);
      const next: InfakPayment = {
        id: found?.id ?? uid(),
        classId: targetClass.id,
        period,
        amount,
        note: note.trim(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...d,
        infak: found ? d.infak.map((p) => (p.id === found.id ? next : p)) : [...d.infak, next],
      };
    });
    setAmount(0);
    setNote('');
    setShowNote(false);
    notify(
      isUpdate
        ? `Setoran ${targetClass.name} bulan ${monthLabel(period)} diperbarui.`
        : `Setoran ${targetClass.name} bulan ${monthLabel(period)} tersimpan.`,
    );
  }

  function removePayment(payment: InfakPayment, className: string) {
    if (!window.confirm(`Hapus setoran ${className} bulan ${monthLabel(payment.period)} sebesar ${rupiah(payment.amount)}?`)) {
      return;
    }
    update((d) => ({ ...d, infak: d.infak.filter((p) => p.id !== payment.id) }));
    notify('Setoran dihapus.');
  }

  return (
    <div className="page">
      <section className="page-hero">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Setoran per kelas</p>
            <h1>Iuran Infak</h1>
          </div>
          <span className="page-hero-badge">{monthLabel(period)}</span>
        </div>
        {!readOnly ? (
          <div className="page-hero-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setManageOpen(true)}>
              <IconEdit width={16} height={16} /> Kelola kelas
            </button>
          </div>
        ) : null}
      </section>

      <section className="card period-card">
        <div className="period-nav">
          <button
            type="button"
            className="icon-btn"
            onClick={() => changePeriod(shiftPeriod(period, -1))}
            aria-label="Bulan sebelumnya"
          >
            <IconChevronLeft />
          </button>
          <div className="period-current">
            <span className="period-caption">Periode setoran</span>
            <strong>{monthLabel(period)}</strong>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => changePeriod(shiftPeriod(period, 1))}
            aria-label="Bulan berikutnya"
          >
            <IconChevronRight />
          </button>
          <div className="period-tools">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => changePeriod(currentPeriod())}>
              Bulan ini
            </button>
            <label className="month-field">
              <span className="sr-only">Pilih bulan dan tahun</span>
              <input
                type="month"
                value={period}
                min="2000-01"
                max="2099-12"
                onChange={(e) => changePeriod(e.target.value)}
              />
            </label>
          </div>
        </div>

      </section>

      <div className="stat-grid cols-3">
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon tone-teal">
              <IconWallet />
            </span>
            <span className="stat-label">Terkumpul</span>
          </div>
          <div className="stat-value">{rupiah(summary.totalCollected)}</div>
          <div className="stat-sub">{paidPct}% kelas sudah setor</div>
        </div>
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon tone-blue">
              <IconInfak />
            </span>
            <span className="stat-label">Target bulan ini</span>
          </div>
          <div className="stat-value">{summary.totalTarget > 0 ? rupiah(summary.totalTarget) : '-'}</div>
          <div className="stat-sub">{summary.totalTarget > 0 ? 'Total target kelas' : 'Belum ditetapkan'}</div>
        </div>
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon tone-green">
              <IconCheck />
            </span>
            <span className="stat-label">Kelas sudah setor</span>
          </div>
          <div className="stat-value">
            {summary.paidClasses} / {summary.totalClasses}
          </div>
          <div className="stat-sub">{paidPct}% dari semua kelas</div>
        </div>
      </div>

      {!readOnly ? (
      <section className="card quick-card" ref={formRef}>
        <div className="card-head">
          <h2>Catat Setoran Infak</h2>
          <span className="muted small">{monthLabel(period)}</span>
        </div>

        {selectedClass ? (
          <>
            <div className="field">
              <span className="field-label">Kelas</span>
              <div className="class-chips" role="group" aria-label="Pilih kelas">
                {classes.map((c) => {
                  const paid = Boolean(infakFor(data, c.id, period));
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={'chip' + (c.id === selectedId ? ' active' : '')}
                      aria-pressed={c.id === selectedId}
                      title={paid ? 'Sudah ada setoran bulan ini' : 'Belum ada setoran bulan ini'}
                      onClick={() => pickClass(c.id)}
                    >
                      {paid ? <span className="dot" aria-hidden="true" /> : null}
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="quick-pay">
              <div className="quick-pay-main">
                <label className="field-label" htmlFor="infak-amount">
                  Nominal {existing ? '(ubah)' : ''}
                </label>
                <MoneyInput
                  id="infak-amount"
                  value={amount}
                  onChange={setAmount}
                  placeholder="0"
                  ariaLabel={`Nominal setoran kelas ${selectedClass.name}`}
                />
                {showNote ? (
                  <div className="quick-note">
                    <label className="field-label" htmlFor="infak-note">
                      Catatan (opsional)
                    </label>
                    <input
                      id="infak-note"
                      type="text"
                      placeholder="Contoh: setoran tunai, kurang Rp 100.000"
                      value={note}
                      maxLength={120}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                ) : (
                  <button type="button" className="link-btn" onClick={() => setShowNote(true)}>
                    + Catatan (opsional)
                  </button>
                )}
              </div>
              <button type="button" className="btn btn-primary btn-lg" onClick={handleSave}>
                <IconCheck width={19} height={19} />
                {existing ? 'Perbarui Setoran' : 'Simpan Setoran'}
              </button>
            </div>
            {existing ? (
              <p className="muted small quick-info">Sudah tercatat {rupiah(existing.amount)}.</p>
            ) : null}
          </>
        ) : (
          <p className="muted">Belum ada kelas.</p>
        )}
      </section>
      ) : null}

      <section className="card">
        <div className="card-head">
          <h2>Status Kelas · {monthLabel(period)}</h2>
        </div>
        {classes.length === 0 ? (
          <p className="muted">Belum ada kelas.</p>
        ) : (
          <ul className="list">
            {classes.map((c) => {
              const payment = infakFor(data, c.id, period);
              const kurang = payment && c.target > 0 ? c.target - payment.amount : 0;
              return (
                <li className="list-row" key={c.id}>
                  <div className="list-row-main">
                    <div className="list-row-title">
                      <strong>{c.name}</strong>
                      <PaidBadge paid={Boolean(payment)} />
                    </div>
                    <div className="list-row-meta">
                      {payment ? (
                        <>
                          Setor <strong>{rupiah(payment.amount)}</strong> · Target{' '}
                          {c.target > 0 ? rupiah(c.target) : 'belum ditetapkan'}
                          {kurang > 0 ? <span className="text-warn"> · kurang {rupiah(kurang)}</span> : null}
                        </>
                      ) : (
                        <>Belum setor · Target {c.target > 0 ? rupiah(c.target) : 'belum ditetapkan'}</>
                      )}
                      {payment?.note ? <span className="row-note">{payment.note}</span> : null}
                    </div>
                  </div>
                  {!readOnly ? (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => (payment ? startEdit(c.id, payment) : startBlank(c.id))}
                      >
                        {payment ? 'Ubah' : 'Isi'}
                      </button>
                      {payment ? (
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Hapus setoran ${c.name}`}
                          onClick={() => removePayment(payment, c.name)}
                        >
                          <IconTrash width={18} height={18} />
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {manageOpen && !readOnly ? (
        <ClassManager
          classes={classes}
          onClose={() => setManageOpen(false)}
          update={update}
          notify={notify}
          onClassRemoved={(id) => {
            if (selectedId === id) {
              setPickedId('');
              setAmount(0);
              setNote('');
              setShowNote(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}

interface ClassManagerProps {
  classes: ClassItem[];
  onClose: () => void;
  update: PageProps['update'];
  notify: PageProps['notify'];
  onClassRemoved: (id: string) => void;
}

function ClassManager({ classes, onClose, update, notify, onClassRemoved }: ClassManagerProps) {
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState(0);

  function close() {
    // Rapikan nama yang kosong sebelum ditutup.
    update((d) => ({
      ...d,
      classes: d.classes.map((c) => ({ ...c, name: c.name.trim() || 'Kelas tanpa nama' })),
    }));
    onClose();
  }

  function renameClass(id: string, name: string) {
    update((d) => ({ ...d, classes: d.classes.map((c) => (c.id === id ? { ...c, name } : c)) }));
  }

  function setTarget(id: string, target: number) {
    update((d) => ({ ...d, classes: d.classes.map((c) => (c.id === id ? { ...c, target } : c)) }));
  }

  function addClass() {
    const name = newName.trim();
    if (!name) {
      notify('Tulis nama kelas baru dulu.');
      return;
    }
    if (classes.some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) {
      notify('Nama kelas itu sudah ada.');
      return;
    }
    update((d) => ({
      ...d,
      classes: [...d.classes, { id: `kelas-${uid()}`, name, target: newTarget }],
    }));
    setNewName('');
    setNewTarget(0);
    notify(`Kelas ${name} ditambahkan.`);
  }

  function deleteClass(c: ClassItem) {
    if (classes.length <= 1) {
      notify('Minimal harus ada satu kelas.');
      return;
    }
    if (!window.confirm(`Hapus kelas "${c.name}"? Semua setoran infak kelas ini juga akan dihapus.`)) return;
    update((d) => ({
      ...d,
      classes: d.classes.filter((x) => x.id !== c.id),
      infak: d.infak.filter((p) => p.classId !== c.id),
    }));
    onClassRemoved(c.id);
    notify(`Kelas ${c.name} dihapus.`);
  }

  return (
    <Modal title="Kelola Kelas & Target" onClose={close}>
      <p className="modal-hint">Ubah nama, target bulanan (boleh 0), atau tambah kelas.</p>
      <div className="class-manager">
        {classes.map((c) => (
          <div className="class-edit-row" key={c.id}>
            <div className="field name">
              <label htmlFor={`class-name-${c.id}`}>Nama kelas</label>
              <input
                id={`class-name-${c.id}`}
                type="text"
                value={c.name}
                maxLength={40}
                onChange={(e) => renameClass(c.id, e.target.value)}
              />
            </div>
            <div className="field target">
              <label htmlFor={`class-target-${c.id}`}>Target bulanan</label>
              <MoneyInput id={`class-target-${c.id}`} value={c.target} onChange={(v) => setTarget(c.id, v)} />
            </div>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => deleteClass(c)}
              aria-label={`Hapus kelas ${c.name}`}
            >
              <IconTrash width={18} height={18} />
            </button>
          </div>
        ))}
      </div>
      <div className="add-class">
        <div className="field name">
          <label htmlFor="new-class-name">Kelas baru</label>
          <input
            id="new-class-name"
            type="text"
            placeholder="Contoh: Takhassus"
            value={newName}
            maxLength={40}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addClass();
              }
            }}
          />
        </div>
        <div className="field target">
          <label htmlFor="new-class-target">Target bulanan</label>
          <MoneyInput id="new-class-target" value={newTarget} onChange={setNewTarget} />
        </div>
        <button type="button" className="btn btn-primary add-class-btn" onClick={addClass}>
          <IconPlus width={18} height={18} /> Tambah
        </button>
      </div>
    </Modal>
  );
}
