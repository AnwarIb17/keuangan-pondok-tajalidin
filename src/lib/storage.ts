import type { AppData, ClassItem, Expense, InfakPayment, Installment, Participant, Program } from '../types';

export const STORAGE_KEY = 'keuangan-pondok-tajalidin:data:v1';
export const WELCOME_KEY = 'keuangan-pondok-tajalidin:welcome-dismissed';
export const APP_ID = 'keuangan-pondok-tajalidin';

/** Enam kelas bawaan. Bisa diubah, ditambah, atau dihapus bendahara. */
export function defaultClasses(): ClassItem[] {
  return [
    { id: 'sipian', name: 'Sipian', target: 0 },
    { id: 'ppa', name: 'PPA', target: 0 },
    { id: 'ppb', name: 'PPB', target: 0 },
    { id: 'iptida-1', name: 'Iptida 1', target: 0 },
    { id: 'iptida-2', name: 'Iptida 2', target: 0 },
    { id: 'iptida-3', name: 'Iptida 3', target: 0 },
  ];
}

export function emptyData(): AppData {
  return {
    version: 1,
    classes: defaultClasses(),
    infak: [],
    programs: [],
    participants: [],
    installments: [],
    expenses: [],
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const str = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback);
const num = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/** Rapikan dan periksa data mentah (dari localStorage atau file backup). Melempar Error bila tidak dikenali. */
export function normalizeData(input: unknown): AppData {
  if (!isObject(input)) throw new Error('Isi file backup tidak dikenali.');

  const required = ['classes', 'infak', 'programs', 'participants', 'installments'] as const;
  for (const key of required) {
    if (!Array.isArray(input[key])) throw new Error('File backup tidak lengkap atau bukan file backup aplikasi ini.');
  }
  // Backup versi lama belum punya data pengeluaran: anggap kosong.
  const rawExpenses = Array.isArray(input.expenses) ? (input.expenses as unknown[]) : [];

  const seenClassIds = new Set<string>();
  const classes: ClassItem[] = [];
  for (const raw of input.classes as unknown[]) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim();
    const name = str(raw.name).trim();
    if (!id || !name || seenClassIds.has(id)) continue;
    seenClassIds.add(id);
    classes.push({ id, name, target: Math.max(0, Math.round(num(raw.target))) });
  }
  if (classes.length === 0) throw new Error('File backup tidak berisi data kelas.');

  const infak: InfakPayment[] = [];
  const seenInfak = new Set<string>();
  for (const raw of input.infak as unknown[]) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim() || `infak-${infak.length + 1}`;
    const classId = str(raw.classId);
    const period = str(raw.period);
    const amount = Math.round(num(raw.amount));
    if (!seenClassIds.has(classId) || !/^\d{4}-\d{2}$/.test(period) || amount <= 0) continue;
    // Satu kelas satu setoran per bulan: bila ganda, ambil yang terakhir.
    const key = `${classId}|${period}`;
    const item: InfakPayment = {
      id: seenInfak.has(key) ? infak.find((p) => p.classId === classId && p.period === period)!.id : id,
      classId,
      period,
      amount,
      note: str(raw.note),
      updatedAt: str(raw.updatedAt, new Date().toISOString()),
    };
    if (seenInfak.has(key)) {
      const idx = infak.findIndex((p) => p.classId === classId && p.period === period);
      infak[idx] = item;
    } else {
      seenInfak.add(key);
      infak.push(item);
    }
  }

  const programs: Program[] = [];
  const seenProgramIds = new Set<string>();
  for (const raw of input.programs as unknown[]) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim() || `program-${programs.length + 1}`;
    const name = str(raw.name).trim();
    const dueDate = str(raw.dueDate);
    const fee = Math.max(0, Math.round(num(raw.fee)));
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || seenProgramIds.has(id)) continue;
    seenProgramIds.add(id);
    programs.push({
      id,
      name,
      fee,
      dueDate,
      // Backup versi lama belum punya target dan status arsip.
      target: Math.max(0, Math.round(num(raw.target))),
      archived: raw.archived === true,
      note: str(raw.note),
      createdAt: str(raw.createdAt, new Date().toISOString()),
    });
  }

  const participants: Participant[] = [];
  const seenParticipantIds = new Set<string>();
  for (const raw of input.participants as unknown[]) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim() || `peserta-${participants.length + 1}`;
    const programId = str(raw.programId);
    const name = str(raw.name).trim();
    if (!name || !seenProgramIds.has(programId) || seenParticipantIds.has(id)) continue;
    seenParticipantIds.add(id);
    participants.push({
      id,
      programId,
      name,
      note: str(raw.note),
      createdAt: str(raw.createdAt, new Date().toISOString()),
    });
  }

  const installments: Installment[] = [];
  for (const raw of input.installments as unknown[]) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim() || `cicilan-${installments.length + 1}`;
    const participantId = str(raw.participantId);
    const date = str(raw.date);
    const amount = Math.round(num(raw.amount));
    if (!seenParticipantIds.has(participantId) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || amount <= 0) continue;
    installments.push({
      id,
      participantId,
      date,
      amount,
      note: str(raw.note),
      createdAt: str(raw.createdAt, new Date().toISOString()),
    });
  }

  const expenses: Expense[] = [];
  const seenExpenseIds = new Set<string>();
  for (const raw of rawExpenses) {
    if (!isObject(raw)) continue;
    const id = str(raw.id).trim() || `pengeluaran-${expenses.length + 1}`;
    const date = str(raw.date);
    const amount = Math.round(num(raw.amount));
    if (seenExpenseIds.has(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || amount <= 0) continue;
    seenExpenseIds.add(id);
    const programId = str(raw.programId);
    expenses.push({
      id,
      // Program yang sudah tidak ada dilepas menjadi pengeluaran umum.
      programId: seenProgramIds.has(programId) ? programId : '',
      date,
      amount,
      note: str(raw.note),
      createdAt: str(raw.createdAt, new Date().toISOString()),
    });
  }

  return { version: 1, classes, infak, programs, participants, installments, expenses };
}

/** Baca data dari localStorage. Bila kosong atau rusak, mulai dari data kosong. */
export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return normalizeData(JSON.parse(raw));
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Penyimpanan penuh atau diblokir: data tetap ada di memori selama halaman terbuka.
  }
}

export function isWelcomeDismissed(): boolean {
  try {
    return localStorage.getItem(WELCOME_KEY) === '1';
  } catch {
    return false;
  }
}

export function setWelcomeDismissed(): void {
  try {
    localStorage.setItem(WELCOME_KEY, '1');
  } catch {
    // abaikan
  }
}

export interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  data: AppData;
}

export function buildBackup(data: AppData): BackupFile {
  return { app: APP_ID, version: 1, exportedAt: new Date().toISOString(), data };
}

/** Baca file backup (JSON) dan kembalikan data yang sudah dirapikan. */
export function parseBackup(text: string): AppData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('File tidak bisa dibaca. Pastikan file berformat JSON dari tombol backup.');
  }
  if (isObject(raw) && isObject(raw.data)) return normalizeData(raw.data);
  return normalizeData(raw);
}

export function isDataEmpty(data: AppData): boolean {
  return (
    data.infak.length === 0 &&
    data.programs.length === 0 &&
    data.participants.length === 0 &&
    data.expenses.length === 0
  );
}
