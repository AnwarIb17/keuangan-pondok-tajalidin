import { useCallback, useEffect, useState } from 'react';
import type { AppData, Role, Tab } from './types';
import {
  emptyData,
  isDataEmpty,
  isWelcomeDismissed,
  loadData,
  saveData,
  setWelcomeDismissed as persistWelcomeDismissed,
} from './lib/storage';
import { hasPin } from './lib/lock';
import { createSampleData } from './lib/sample';
import { DashboardPage } from './pages/Dashboard';
import { InfakPage } from './pages/Infak';
import { ProgramsPage } from './pages/Programs';
import { ExpensesPage } from './pages/Expenses';
import { LaporanPage } from './pages/Laporan';
import { DataPage } from './pages/Data';
import { Brand } from './components/Brand';
import { LockScreen } from './components/LockScreen';
import {
  IconDashboard,
  IconData,
  IconExpense,
  IconInfak,
  IconInfo,
  IconProgram,
  IconReport,
} from './components/Icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: Tab; label: string; short: string; icon: typeof IconDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', short: 'Dashboard', icon: IconDashboard },
  { id: 'infak', label: 'Infak', short: 'Infak', icon: IconInfak },
  { id: 'program', label: 'Program', short: 'Program', icon: IconProgram },
  { id: 'expenses', label: 'Pengeluaran', short: 'Keluar', icon: IconExpense },
  { id: 'laporan', label: 'Laporan', short: 'Laporan', icon: IconReport },
  { id: 'data', label: 'Data', short: 'Data', icon: IconData },
];

export default function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [focusProgramId, setFocusProgramId] = useState<string | null>(null);
  const [focusTunggakan, setFocusTunggakan] = useState(false);
  const [welcomeDismissed, setWelcomeDismissedState] = useState(isWelcomeDismissed);
  const [locked, setLocked] = useState(hasPin);
  const [role, setRole] = useState<Role>('bendahara');
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    saveData(data);
  }, [data]);

  // Di HP, aplikasi sering hanya disembunyikan lalu dibuka lagi. Kunci ulang bila
  // ditinggal cukup lama dan PIN aktif.
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      if (document.visibilityState === 'visible' && hiddenAt !== null) {
        const away = Date.now() - hiddenAt;
        hiddenAt = null;
        if (away >= 60_000 && hasPin()) setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  const update = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => updater(current));
  }, []);

  const readOnly = role === 'pengurus';

  // Pengaman tambahan: di mode pengurus, perubahan data tidak pernah disimpan.
  const safeUpdate = useCallback(
    (updater: (current: AppData) => AppData) => {
      if (readOnly) {
        notify('Mode pengurus hanya bisa melihat data.');
        return;
      }
      update(updater);
    },
    [readOnly, update, notify],
  );

  const dismissWelcome = useCallback(() => {
    persistWelcomeDismissed();
    setWelcomeDismissedState(true);
  }, []);

  const navigate = useCallback((next: Tab, programId?: string) => {
    setTab(next);
    if (next === 'program' && programId) setFocusProgramId(programId);
    window.scrollTo(0, 0);
  }, []);

  const openTunggakan = useCallback(() => {
    setFocusTunggakan(true);
    navigate('program');
  }, [navigate]);

  const consumeFocus = useCallback(() => setFocusProgramId(null), []);
  const consumeTunggakanFocus = useCallback(() => setFocusTunggakan(false), []);

  const loadSample = useCallback(() => {
    if (!isDataEmpty(data)) {
      const ok = window.confirm(
        'Muat data contoh akan mengganti semua data saat ini dengan data contoh. Lanjutkan?',
      );
      if (!ok) return;
    }
    setData(createSampleData());
    dismissWelcome();
    notify('Data contoh dimuat. Silakan lihat menu Infak dan Program.');
  }, [data, dismissWelcome, notify]);

  const clearAll = useCallback(() => {
    const ok = window.confirm(
      'Hapus SEMUA data (setoran infak, program, peserta, cicilan, dan pengeluaran)?\n\nTindakan ini tidak bisa dibatalkan. Backup dulu bila perlu.',
    );
    if (!ok) return;
    setData(emptyData());
    dismissWelcome();
    setFocusProgramId(null);
    notify('Semua data dihapus. Aplikasi siap dipakai mulai dari kosong.');
  }, [dismissWelcome, notify]);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }, [installPrompt]);

  if (locked) {
    return (
      <LockScreen
        onUnlock={() => {
          setRole('bendahara');
          setLocked(false);
        }}
        onViewOnly={() => {
          setRole('pengurus');
          setLocked(false);
        }}
      />
    );
  }

  const showWelcome = tab === 'dashboard' && isDataEmpty(data) && !welcomeDismissed;

  return (
    <div className="app">
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? 'active' : ''}
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <IconInfo width={16} height={16} />
          <span>{readOnly ? 'Mode pengurus · hanya lihat.' : 'Data lokal · tetap offline.'}</span>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <Brand />
          {readOnly ? <span className="badge badge-umum">Lihat saja</span> : null}
        </header>

        {readOnly ? (
          <div className="role-banner" role="status">
            <span>
              <strong>Mode pengurus</strong> · hanya lihat data.
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLocked(true)}>
              Ganti peran
            </button>
          </div>
        ) : null}

        <main className="main">
          {tab === 'dashboard' ? (
            <DashboardPage
              data={data}
              showWelcome={showWelcome}
              onNavigate={navigate}
              onOpenTunggakan={openTunggakan}
              onLoadSample={loadSample}
              onDismissWelcome={dismissWelcome}
            />
          ) : null}
          {tab === 'infak' ? (
            <InfakPage data={data} update={safeUpdate} notify={notify} readOnly={readOnly} />
          ) : null}
          {tab === 'program' ? (
            <ProgramsPage
              data={data}
              update={safeUpdate}
              notify={notify}
              readOnly={readOnly}
              focusProgramId={focusProgramId}
              onFocusConsumed={consumeFocus}
              focusTunggakan={focusTunggakan}
              onFocusTunggakanConsumed={consumeTunggakanFocus}
            />
          ) : null}
          {tab === 'expenses' ? (
            <ExpensesPage data={data} update={safeUpdate} notify={notify} readOnly={readOnly} />
          ) : null}
          {tab === 'laporan' ? <LaporanPage data={data} /> : null}
          {tab === 'data' ? (
            <DataPage
              data={data}
              update={safeUpdate}
              notify={notify}
              readOnly={readOnly}
              onLoadSample={loadSample}
              onClearAll={clearAll}
              canInstall={Boolean(installPrompt)}
              onInstall={handleInstall}
            />
          ) : null}
        </main>

        <footer className="app-foot">Keuangan Pondok Tajalidin · Data tersimpan lokal</footer>
      </div>

      <nav className="bottom-nav" aria-label="Menu utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'active' : ''}
              aria-current={tab === item.id ? 'page' : undefined}
              aria-label={item.label}
              onClick={() => navigate(item.id)}
            >
              <Icon width={22} height={22} />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {toast ? (
        <div className="toast" role="status" key={toast.id}>
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
