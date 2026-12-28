import { useState } from 'react';
import type { AppData } from '../types';
import { buildMonthlyReport } from '../lib/report';
import { currentPeriod, formatDate, monthLabel, rupiah, shiftPeriod, todayISO } from '../lib/format';
import { IconChevronLeft, IconChevronRight, IconPrint } from '../components/Icons';

interface LaporanPageProps {
  data: AppData;
}

/** Laporan keuangan bulanan siap cetak atau simpan sebagai PDF. */
export function LaporanPage({ data }: LaporanPageProps) {
  const [period, setPeriod] = useState(currentPeriod());
  const report = buildMonthlyReport(data, period);
  const today = todayISO();
  const programName = new Map(data.programs.map((p) => [p.id, p.name]));

  return (
    <div className="page">
      <section className="page-hero no-print">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Ringkasan satu bulan</p>
            <h1>Laporan Bulanan</h1>
          </div>
          <span className="page-hero-badge">{monthLabel(period)}</span>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <IconPrint width={16} height={16} /> Cetak / Simpan PDF
          </button>
        </div>
      </section>

      <section className="card period-card report-controls no-print">
        <div className="period-nav">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setPeriod(shiftPeriod(period, -1))}
            aria-label="Bulan sebelumnya"
          >
            <IconChevronLeft />
          </button>
          <div className="period-current">
            <span className="period-caption">Bulan laporan</span>
            <strong>{monthLabel(period)}</strong>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setPeriod(shiftPeriod(period, 1))}
            aria-label="Bulan berikutnya"
          >
            <IconChevronRight />
          </button>
          <div className="period-tools">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPeriod(currentPeriod())}>
              Bulan ini
            </button>
            <label className="month-field">
              <span className="sr-only">Pilih bulan dan tahun laporan</span>
              <input
                type="month"
                value={period}
                min="2000-01"
                max="2099-12"
                onChange={(e) => {
                  if (e.target.value) setPeriod(e.target.value);
                }}
              />
            </label>
          </div>
        </div>
      </section>

      <article className="report-sheet card">
        <header className="report-head">
          <div>
            <div className="report-org">Pondok Pesantren Tajalidin</div>
            <h2>Laporan Keuangan Bulanan</h2>
            <p className="report-period">{monthLabel(period)}</p>
          </div>
          <div className="report-meta">
            Dicetak {formatDate(today)}
            <br />
            Kurs: Rupiah (IDR)
          </div>
        </header>

        <section className="report-section">
          <h3>Ringkasan Kas</h3>
          <table className="report-table report-summary">
            <tbody>
              <tr>
                <td>Saldo awal bulan</td>
                <td className="num">{rupiah(report.openingBalance)}</td>
              </tr>
              <tr>
                <td>Pemasukan infak kelas</td>
                <td className="num">{rupiah(report.infakTotal)}</td>
              </tr>
              <tr>
                <td>Pemasukan cicilan program</td>
                <td className="num">{rupiah(report.programIncomeTotal)}</td>
              </tr>
              <tr className="subtotal">
                <td>Total pemasukan bulan ini</td>
                <td className="num">{rupiah(report.incomeTotal)}</td>
              </tr>
              <tr>
                <td>Total pengeluaran bulan ini</td>
                <td className="num">-{rupiah(report.expenseTotal)}</td>
              </tr>
              <tr className="subtotal">
                <td>Perubahan saldo bulan ini</td>
                <td className="num">{rupiah(report.netMonth)}</td>
              </tr>
              <tr className="grand">
                <td>Saldo kas akhir bulan</td>
                <td className="num">{rupiah(report.closingBalance)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="report-section">
          <h3>Infak Kelas · {monthLabel(period)}</h3>
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Kelas</th>
                  <th className="num">Target</th>
                  <th className="num">Setor</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {report.infakRows.map((row) => (
                  <tr key={row.classItem.id}>
                    <td>{row.classItem.name}</td>
                    <td className="num">{row.classItem.target > 0 ? rupiah(row.classItem.target) : '-'}</td>
                    <td className="num">{row.paid ? rupiah(row.amount) : 'Belum setor'}</td>
                    <td>
                      {row.paid
                        ? (() => {
                            const k = row.kurang > 0 ? `Kurang ${rupiah(row.kurang)}` : '';
                            const n = row.note.trim();
                            if (!k && !n) return 'Lengkap';
                            if (n && k && n.toLowerCase().includes(k.toLowerCase())) return n;
                            return [k, n].filter(Boolean).join(' · ');
                          })()
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="num">{report.infakTarget > 0 ? rupiah(report.infakTarget) : '-'}</td>
                  <td className="num">{rupiah(report.infakTotal)}</td>
                  <td>
                    {report.infakPaidClasses} dari {report.infakRows.length} kelas sudah setor
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="report-section">
          <h3>Pemasukan Cicilan Program · {monthLabel(period)}</h3>
          {report.programIncomeRows.length === 0 ? (
            <p className="muted small">Tidak ada cicilan program yang masuk pada bulan ini.</p>
          ) : (
            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th className="num">Transaksi</th>
                    <th className="num">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {report.programIncomeRows.map((row) => (
                    <tr key={row.programId}>
                      <td>{row.programName}</td>
                      <td className="num">{row.count}</td>
                      <td className="num">{rupiah(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total</td>
                    <td className="num">{rupiah(report.programIncomeTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <section className="report-section">
          <h3>Pengeluaran · {monthLabel(period)}</h3>
          {report.expenses.length === 0 ? (
            <p className="muted small">Tidak ada pengeluaran pada bulan ini.</p>
          ) : (
            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Keterangan</th>
                    <th>Program</th>
                    <th className="num">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {report.expenses.map((e) => (
                    <tr key={e.id}>
                      <td className="nowrap">{formatDate(e.date)}</td>
                      <td>{e.note}</td>
                      <td>{e.programId ? (programName.get(e.programId) ?? 'Umum') : 'Umum'}</td>
                      <td className="num">{rupiah(e.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>Total</td>
                    <td className="num">{rupiah(report.expenseTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <section className="report-section">
          <h3>Ringkasan Program Aktif</h3>
          {report.programRows.length === 0 ? (
            <p className="muted small">Belum ada program aktif.</p>
          ) : (
            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th className="num">Peserta</th>
                    <th className="num">Terkumpul</th>
                    <th className="num">Sisa Tagihan</th>
                  </tr>
                </thead>
                <tbody>
                  {report.programRows.map((row) => (
                    <tr key={row.program.id}>
                      <td>{row.program.name}</td>
                      <td className="num">{row.participants}</td>
                      <td className="num">{rupiah(row.collected)}</td>
                      <td className="num">{rupiah(row.remaining)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="report-sign">
          <div>
            Mengetahui,
            <br />
            Pimpinan Pondok,
            <span className="sign-space" />
            ( ................................ )
          </div>
          <div>
            Tajalidin, {formatDate(today)}
            <br />
            Bendahara,
            <span className="sign-space" />
            ( ................................ )
          </div>
        </footer>
      </article>
    </div>
  );
}
