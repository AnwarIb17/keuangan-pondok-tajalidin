import type { AppData, ClassItem, Expense, InfakPayment, Installment, Participant, Program } from '../types';
import { currentPeriod } from './format';
import { defaultClasses } from './storage';

function isoDate(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function periodFromNow(monthDelta: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + monthDelta);
  return currentPeriod(d);
}

/**
 * Data contoh untuk memperlihatkan cara kerja aplikasi:
 * - setoran infak dua bulan (bulan lalu lengkap, bulan ini bervariasi)
 * - tiga program dengan peserta dan cicilan yang berbeda statusnya
 */
export function createSampleData(): AppData {
  const now = new Date().toISOString();
  const thisMonth = periodFromNow(0);
  const lastMonth = periodFromNow(-1);

  const targets: Record<string, number> = {
    sipian: 1500000,
    ppa: 1200000,
    ppb: 1000000,
    'iptida-1': 1750000,
    'iptida-2': 1500000,
    'iptida-3': 1500000,
  };

  const classes: ClassItem[] = defaultClasses().map((c) => ({ ...c, target: targets[c.id] ?? 0 }));

  const infak: InfakPayment[] = [];
  const addInfak = (classId: string, period: string, amount: number, note = '') => {
    infak.push({ id: `contoh-infak-${classId}-${period}`, classId, period, amount, note, updatedAt: now });
  };

  // Bulan lalu: semua kelas setor sesuai target.
  classes.forEach((c) => addInfak(c.id, lastMonth, c.target || 1000000));
  // Bulan ini: sebagian lunas, sebagian kurang, sebagian belum setor.
  addInfak('sipian', thisMonth, targets.sipian, 'Setoran tunai');
  addInfak('ppa', thisMonth, 900000, 'Kurang Rp 300.000');
  addInfak('iptida-1', thisMonth, targets['iptida-1'], '');
  addInfak('iptida-2', thisMonth, 1000000, 'Dicicil dua kali');

  const programs: Program[] = [
    {
      id: 'contoh-rihlah',
      name: 'Rihlah Santri ke Yogyakarta',
      fee: 350000,
      dueDate: isoDate(14),
      target: 0,
      archived: false,
      note: 'Transportasi, penginapan, dan konsumsi 1 hari.',
      createdAt: now,
    },
    {
      id: 'contoh-santunan',
      name: 'Santunan Anak Yatim',
      fee: 150000,
      dueDate: isoDate(-5),
      target: 0,
      archived: false,
      note: 'Terbuka untuk santri dan warga masyarakat.',
      createdAt: now,
    },
    {
      id: 'contoh-khataman',
      name: 'Khataman & Wisuda Tahfidz',
      fee: 250000,
      dueDate: isoDate(30),
      target: 0,
      archived: false,
      note: 'Acara penutupan semester.',
      createdAt: now,
    },
  ];

  const participants: Participant[] = [];
  const installments: Installment[] = [];
  const addParticipant = (id: string, programId: string, name: string, note = '') => {
    participants.push({ id, programId, name, note, createdAt: now });
  };
  const addInstallment = (participantId: string, days: number, amount: number, note = '') => {
    installments.push({
      id: `contoh-cicilan-${participantId}-${days}`,
      participantId,
      date: isoDate(days),
      amount,
      note,
      createdAt: now,
    });
  };

  // Program 1: belum jatuh tempo.
  addParticipant('contoh-p1-ahmad', 'contoh-rihlah', 'Ahmad Fauzi', 'Santri kelas Iptida 2');
  addParticipant('contoh-p1-rizki', 'contoh-rihlah', 'Muhammad Rizki', 'Santri kelas PPB');
  addParticipant('contoh-p1-aisyah', 'contoh-rihlah', 'Siti Aisyah', 'Santri kelas PPA');
  addParticipant('contoh-p1-budi', 'contoh-rihlah', 'Budi Santoso', 'Warga masyarakat');
  addInstallment('contoh-p1-ahmad', -9, 200000, 'Cicilan pertama');
  addInstallment('contoh-p1-ahmad', -2, 150000, 'Pelunasan');
  addInstallment('contoh-p1-rizki', -6, 150000, 'Cicilan pertama');
  addInstallment('contoh-p1-budi', -4, 200000, 'Cicilan pertama');

  // Program 2: sudah lewat jatuh tempo.
  addParticipant('contoh-p2-yayasan', 'contoh-santunan', 'Yayasan Al-Hikmah', 'Mitra warga masyarakat');
  addParticipant('contoh-p2-nur', 'contoh-santunan', 'Nur Hidayah', 'Santri kelas Iptida 3');
  addParticipant('contoh-p2-slamet', 'contoh-santunan', 'Pak Slamet', 'Warga masyarakat');
  addInstallment('contoh-p2-nur', -15, 150000, 'Lunas');
  addInstallment('contoh-p2-slamet', -18, 50000, 'Cicilan pertama');

  // Program 3: masih lama jatuh temponya.
  addParticipant('contoh-p3-fatimah', 'contoh-khataman', 'Fatimah Az-Zahra', 'Santri kelas Sipian');
  addParticipant('contoh-p3-zainal', 'contoh-khataman', 'Zainal Abidin', 'Santri kelas Iptida 1');
  addInstallment('contoh-p3-fatimah', -1, 250000, 'Lunas');
  addInstallment('contoh-p3-zainal', -3, 100000, 'Cicilan pertama');

  const expenses: Expense[] = [
    {
      id: 'contoh-keluar-rihlah-bus',
      programId: 'contoh-rihlah',
      date: isoDate(-5),
      amount: 750000,
      note: 'DP sewa bus untuk Rihlah Santri',
      createdAt: now,
    },
    {
      id: 'contoh-keluar-santunan',
      programId: 'contoh-santunan',
      date: isoDate(-10),
      amount: 300000,
      note: 'Penyaluran santunan tahap pertama',
      createdAt: now,
    },
    {
      id: 'contoh-keluar-khataman',
      programId: 'contoh-khataman',
      date: isoDate(-2),
      amount: 250000,
      note: 'Konsumsi rapat panitia khataman',
      createdAt: now,
    },
    {
      id: 'contoh-keluar-umum-alat',
      programId: '',
      date: isoDate(-7),
      amount: 175000,
      note: 'Beli buku kas dan alat tulis bendahara',
      createdAt: now,
    },
  ];

  return { version: 1, classes, infak, programs, participants, installments, expenses };
}
