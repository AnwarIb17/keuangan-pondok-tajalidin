import type { AppData, Tab } from '../types';
import {
  buildProgramSummaries,
  infakFor,
  summarizeCash,
  summarizeInfakMonth,
} from '../lib/calc';
import { currentPeriod, monthLabel, rupiah, todayISO, todayLong } from '../lib/format';
import {
  IconAlert,
  IconBell,
  IconChevronRight,
  IconData,
  IconExpense,
  IconInfak,
  IconPlus,
  IconProgram,
  IconReport,
  IconWallet,
} from '../components/Icons';
import { PaidBadge } from '../components/StatusBadge';

interface DashboardProps {
  data: AppData;
  showWelcome: boolean;
  onNavigate: (tab: Tab, programId?: string) => void;
  onOpenTunggakan: () => void;
  onLoadSample: () => void;
  onDismissWelcome: () => void;
}

export function DashboardPage({
  data,
  showWelcome,
  onNavigate,
  onOpenTunggakan,
  onLoadSample,
  onDismissWelcome,
}: DashboardProps) {
  const today = todayISO();
  const period = currentPeriod();
  const infakMonth = summarizeInfakMonth(data, period);
  const cash = summarizeCash(data);

  const allPrograms = buildProgramSummaries(data, today);
  // Program arsip tidak dihitung di Dashboard.
  const programs = allPrograms.filter((s) => !s.program.archived);
  const tunggakan = programs.reduce((sum, p) => sum + p.remaining, 0);
  const overdueCount = programs.reduce((sum, p) => sum + p.countLewat, 0);
  const targetPct =
    infakMonth.totalTarget > 0
      ? Math.min(100, Math.round((infakMonth.totalCollected / infakMonth.totalTarget) * 100))
      : 0;

  const shortcuts: { label: string; icon: typeof IconWallet; tone: string; onClick: () => void }[] = [
    { label: 'Catat Infak', icon: IconInfak, tone: 'tone-teal', onClick: () => onNavigate('infak') },
    { label: 'Program', icon: IconProgram, tone: 'tone-blue', onClick: () => onNavigate('program') },
    { label: 'Pengeluaran', icon: IconExpense, tone: 'tone-amber', onClick: () => onNavigate('expenses') },
    { label: 'Tunggakan', icon: IconBell, tone: 'tone-red', onClick: onOpenTunggakan },
    { label: 'Laporan', icon: IconReport, tone: 'tone-violet', onClick: () => onNavigate('laporan') },
    { label: 'Data', icon: IconData, tone: 'tone-green', onClick: () => onNavigate('data') },
  ];

  return (
    <div className="page dashboard">
      <section className="dash-hero">
        <div className="dash-hero-top">
          <div>
            <p className="dash-hero-date">{todayLong()}</p>
            <h1>Keuangan Pondok</h1>
          </div>
          <span className="dash-hero-badge">Offline</span>
        </div>
      </section>

      <div className="stat-grid">
        <div className={'stat' + (cash.balance < 0 ? ' warn' : '')}>
          <div className="stat-head">
            <span className="stat-icon">
              <IconWallet />
            </span>
            <span className="stat-label">Saldo kas</span>
          </div>
          <div className="stat-value">{rupiah(cash.balance)}</div>
          <div className="stat-sub">
            Masuk {rupiah(cash.totalIncome)} · Keluar {rupiah(cash.totalExpense)}
          </div>
        </div>

        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon">
              <IconInfak />
            </span>
            <span className="stat-label">Infak {monthLabel(period)}</span>
          </div>
          <div className="stat-value">{rupiah(infakMonth.totalCollected)}</div>
          <div className="stat-sub">
            {infakMonth.totalTarget > 0 ? `${targetPct}% dari target` : 'Target belum diisi'}
          </div>
        </div>

        <div className={'stat' + (overdueCount > 0 || tunggakan > 0 ? ' warn' : '')}>
          <div className="stat-head">
            <span className="stat-icon">
              <IconAlert />
            </span>
            <span className="stat-label">Sisa tagihan</span>
          </div>
          <div className="stat-value">{rupiah(tunggakan)}</div>
          <div className="stat-sub">
            {programs.length === 0
              ? 'Belum ada program'
              : overdueCount > 0
                ? `${overdueCount} lewat jatuh tempo`
                : 'Tidak ada tunggakan'}
          </div>
        </div>

        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon">
              <IconProgram />
            </span>
            <span className="stat-label">Program</span>
          </div>
          <div className="stat-value">{programs.length} program</div>
          <div className="stat-sub">{data.participants.length} peserta</div>
        </div>
      </div>

      <section className="card shortcut-card">
        <div className="shortcut-grid">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <button key={s.label} type="button" className="shortcut" onClick={s.onClick}>
                <span className={`shortcut-icon ${s.tone}`}>
                  <Icon width={22} height={22} />
                </span>
                {s.label}
              </button>
            );
          })}
        </div>
      </section>

      {showWelcome ? (
        <section className="welcome card">
          <span className="eyebrow">Selamat datang</span>
          <h2>Catat keuangan pondok dengan mudah</h2>
          <p>Data tersimpan di HP ini dan tetap jalan tanpa internet.</p>
          <div className="welcome-actions">
            <button type="button" className="btn btn-primary" onClick={onLoadSample}>
              Coba data contoh
            </button>
            <button type="button" className="btn btn-ghost" onClick={onDismissWelcome}>
              Mulai dari kosong
            </button>
          </div>
        </section>
      ) : null}

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Infak {monthLabel(period)}</h2>
            <button type="button" className="link-btn" onClick={() => onNavigate('infak')}>
              Kelola
            </button>
          </div>
          {data.classes.length === 0 ? (
            <p className="muted small">Belum ada kelas.</p>
          ) : (
            <ul className="list">
              {data.classes.map((c) => {
                const payment = infakFor(data, c.id, period);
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
                            Setor <strong>{rupiah(payment.amount)}</strong>
                            {c.target > payment.amount ? (
                              <span className="text-warn"> · kurang {rupiah(c.target - payment.amount)}</span>
                            ) : null}
                          </>
                        ) : (
                          <>Belum setor{c.target > 0 ? <> · target {rupiah(c.target)}</> : null}</>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onNavigate('infak')}
                      aria-label={`Buka infak kelas ${c.name}`}
                    >
                      {payment ? 'Lihat' : 'Isi'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Program</h2>
            <button type="button" className="link-btn" onClick={() => onNavigate('program')}>
              Semua
            </button>
          </div>
          {programs.length === 0 ? (
            <div className="empty empty-small">
              <div className="empty-icon">
                <IconProgram />
              </div>
              <h3>Belum ada program</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('program')}>
                <IconPlus width={16} height={16} /> Tambah Program
              </button>
            </div>
          ) : (
            <ul className="list">
              {programs.map((s) => {
                const pct = s.target > 0 ? Math.min(100, Math.round((s.collected / s.target) * 100)) : 0;
                return (
                  <li className="list-row" key={s.program.id}>
                    <div className="list-row-main">
                      <div className="list-row-title">
                        <strong>{s.program.name}</strong>
                        {s.countLewat > 0 ? (
                          <span className="badge badge-lewat">{s.countLewat} lewat tempo</span>
                        ) : null}
                      </div>
                      <div className="list-row-meta">
                        Terkumpul <strong>{rupiah(s.collected)}</strong> · Sisa{' '}
                        <strong>{rupiah(s.remaining)}</strong>
                      </div>
                      <div className="progress progress-inline">
                        <div className="progress-bar" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onNavigate('program', s.program.id)}
                      aria-label={`Buka program ${s.program.name}`}
                    >
                      <IconChevronRight />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
