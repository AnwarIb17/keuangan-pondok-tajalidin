import { useRef, useState, type ChangeEvent } from 'react';
import type { PageProps } from '../types';
import { buildBackup, parseBackup } from '../lib/storage';
import { todayISO } from '../lib/format';
import {
  IconDownload,
  IconInfo,
  IconInstall,
  IconShare,
  IconTrash,
  IconUpload,
} from '../components/Icons';
import type { AppData } from '../types';
import { PinSettings } from '../components/PinSettings';
import { SyncPanel } from '../components/SyncPanel';

interface DataPageProps extends PageProps {
  onLoadSample: () => void;
  onClearAll: () => void;
  canInstall: boolean;
  onInstall: () => void;
}

const DRIVE_URL = 'https://drive.google.com/drive/my-drive';

function backupFileName(): string {
  return `backup-keuangan-pondok-tajalidin-${todayISO()}.json`;
}

function backupText(data: AppData): string {
  return JSON.stringify(buildBackup(data), null, 2);
}

export function DataPage({ data, update, notify, readOnly = false, onLoadSample, onClearAll, canInstall, onInstall }: DataPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  function downloadBackup() {
    const blob = new Blob([backupText(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('File backup diunduh. Simpan ke Google Drive agar aman.');
  }

  async function shareBackup() {
    const file = new File([backupText(data)], backupFileName(), { type: 'application/json' });
    const shareData = {
      files: [file],
      title: 'Backup Keuangan Pondok Tajalidin',
      text: 'File backup data keuangan pondok. Pilih Google Drive untuk menyimpannya.',
    };
    try {
      if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        setNotice({ type: 'ok', text: 'File backup dibagikan. Bila memilih Google Drive, file tersimpan di sana.' });
        return;
      }
      downloadBackup();
      setNotice({
        type: 'ok',
        text: 'Perangkat ini belum bisa membagikan file langsung. File backup sudah diunduh; unggah file itu ke Google Drive secara manual.',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      downloadBackup();
      setNotice({
        type: 'ok',
        text: 'Berbagi file tidak berhasil. File backup sudah diunduh; unggah file itu ke Google Drive secara manual.',
      });
    }
  }

  async function importBackup(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseBackup(text);
      const jumlah =
        `${imported.classes.length} kelas, ${imported.infak.length} setoran infak, ` +
        `${imported.programs.length} program, ${imported.participants.length} peserta, ` +
        `${imported.installments.length} cicilan, ${imported.expenses.length} pengeluaran`;
      if (!window.confirm(`Pulihkan data dari file backup?\n\nIsi backup: ${jumlah}.\n\nSemua data saat ini akan diganti.`)) {
        return;
      }
      update(() => imported);
      setNotice({ type: 'ok', text: `Data berhasil dipulihkan: ${jumlah}.` });
      notify('Data berhasil dipulihkan dari backup.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'File backup tidak bisa dibaca.';
      setNotice({ type: 'error', text: message });
    } finally {
      input.value = '';
    }
  }

  return (
    <div className="page">
      <section className="page-hero">
        <div className="page-hero-top">
          <div>
            <p className="page-hero-eyebrow">Tersimpan di HP ini</p>
            <h1>Data & Backup</h1>
          </div>
          <span className="page-hero-badge">{readOnly ? 'Lihat saja' : 'Offline'}</span>
        </div>
      </section>

      <div className="data-grid">
        <div>
          <section className="card">
            <div className="card-head">
              <h2>Backup & Pulihkan</h2>
            </div>
            <div className="btn-stack">
              <button type="button" className="btn btn-primary" onClick={downloadBackup}>
                <IconDownload width={18} height={18} /> Unduh Backup (JSON)
              </button>
              <button type="button" className="btn btn-soft" onClick={shareBackup}>
                <IconShare width={18} height={18} /> Bagikan / Simpan ke HP
              </button>
              {!readOnly ? (
                <>
                  <button type="button" className="btn btn-ghost" onClick={() => fileInputRef.current?.click()}>
                    <IconUpload width={18} height={18} /> Pulihkan dari File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={importBackup}
                  />
                </>
              ) : null}
            </div>
            {notice ? (
              <p className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
                {notice.text}
              </p>
            ) : null}
            {!readOnly ? (
              <div className="note-box">
                <IconInfo width={18} height={18} />
                <span>
                  Pulihkan = <strong>ganti semua data</strong> di HP ini.
                </span>
              </div>
            ) : null}
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Simpan ke Google Drive</h2>
            </div>
            <ol className="steps">
              <li>
                Tekan <strong>Unduh Backup</strong> atau <strong>Bagikan / Simpan ke HP</strong>.
              </li>
              <li>
                Di HP: pilih <strong>Google Drive</strong>. Di laptop: buka{' '}
                <a href={DRIVE_URL} target="_blank" rel="noreferrer">
                  drive.google.com
                </a>{' '}
                lalu unggah file <code>.json</code>.
              </li>
              <li>
                Pulihkan: unduh file dari Drive, lalu tekan <strong>Pulihkan dari File</strong>.
              </li>
            </ol>
          </section>
        </div>

        <div>
          {!readOnly ? (
          <section className="card">
            <div className="card-head">
              <h2>Data Contoh & Mulai Baru</h2>
            </div>
            <p className="muted small section-text">Beberapa kelas dan program untuk contoh.</p>
            <div className="btn-stack">
              <button type="button" className="btn btn-soft" onClick={onLoadSample}>
                Muat Data Contoh
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setNotice(null);
                  onClearAll();
                }}
              >
                <IconTrash width={18} height={18} /> Hapus Semua Data (Mulai dari Kosong)
              </button>
            </div>
            <div className="note-box">
              <IconInfo width={18} height={18} />
              <span>
                Kedua tombol mengganti semua data. Enam kelas bawaan tetap ada.
              </span>
            </div>
          </section>
          ) : null}

          {!readOnly ? (
            <>
              <PinSettings notify={notify} />
              <SyncPanel data={data} update={update} notify={notify} />
            </>
          ) : (
            <section className="card">
              <div className="card-head">
                <h2>Mode Pengurus</h2>
                <span className="badge badge-umum">Lihat saja</span>
              </div>
              <p className="muted small section-text">
                Anda masuk sebagai pengurus. Data tidak bisa diubah. Untuk mengubah data, ganti peran ke bendahara.
              </p>
            </section>
          )}

          <section className="card">
            <div className="card-head">
              <h2>Isi Data Saat Ini</h2>
            </div>
            <ul className="info-list">
              <li>
                <span>Kelas</span>
                <strong>{data.classes.length}</strong>
              </li>
              <li>
                <span>Setoran infak tercatat</span>
                <strong>{data.infak.length}</strong>
              </li>
              <li>
                <span>Program / kegiatan</span>
                <strong>{data.programs.length}</strong>
              </li>
              <li>
                <span>Peserta</span>
                <strong>{data.participants.length}</strong>
              </li>
              <li>
                <span>Cicilan tercatat</span>
                <strong>{data.installments.length}</strong>
              </li>
              <li>
                <span>Pengeluaran tercatat</span>
                <strong>{data.expenses.length}</strong>
              </li>
            </ul>
            <div className="note-box">
              <IconInfo width={18} height={18} />
              <span>
                Data tersimpan di HP ini. Pindahkan dengan backup.
              </span>
            </div>
          </section>

          {canInstall ? (
            <section className="card">
              <div className="card-head">
                <h2>Pasang Aplikasi</h2>
              </div>
              <p className="muted small section-text">Buka seperti aplikasi biasa, tetap tanpa internet.</p>
              <button type="button" className="btn btn-primary" onClick={onInstall}>
                <IconInstall width={18} height={18} /> Pasang di Perangkat Ini
              </button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
