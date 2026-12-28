export interface ClassItem {
  id: string;
  name: string;
  /** Target setoran bulanan untuk kelas ini (Rupiah). 0 berarti belum ditetapkan. */
  target: number;
}

export interface InfakPayment {
  id: string;
  classId: string;
  /** Periode bulan, format "YYYY-MM". Satu kelas satu setoran per bulan. */
  period: string;
  amount: number;
  note: string;
  updatedAt: string;
}

export interface Program {
  id: string;
  name: string;
  /** Biaya yang harus dibayar per peserta (Rupiah). */
  fee: number;
  /** Tanggal jatuh tempo, format "YYYY-MM-DD". */
  dueDate: string;
  /** Target dana program (Rupiah). 0 berarti belum ditetapkan; target mengikuti total tagihan peserta. */
  target: number;
  /** true bila program diarsipkan: tidak dihitung di Dashboard dan daftar tunggakan. */
  archived: boolean;
  note: string;
  createdAt: string;
}

export interface Participant {
  id: string;
  programId: string;
  name: string;
  note: string;
  createdAt: string;
}

export interface Installment {
  id: string;
  participantId: string;
  /** Tanggal bayar, format "YYYY-MM-DD". */
  date: string;
  amount: number;
  note: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  /** Program terkait. String kosong berarti pengeluaran umum, tidak terkait program. */
  programId: string;
  /** Tanggal pengeluaran, format "YYYY-MM-DD". */
  date: string;
  amount: number;
  note: string;
  createdAt: string;
}

export interface AppData {
  version: 1;
  classes: ClassItem[];
  infak: InfakPayment[];
  programs: Program[];
  participants: Participant[];
  installments: Installment[];
  expenses: Expense[];
}

export type ParticipantStatus = 'lunas' | 'belum' | 'lewat';

export type Tab = 'dashboard' | 'infak' | 'program' | 'expenses' | 'laporan' | 'data';

/** bendahara: boleh ubah data (dengan PIN bila aktif). pengurus: hanya lihat. */
export type Role = 'bendahara' | 'pengurus';

export interface PageProps {
  data: AppData;
  update: (updater: (data: AppData) => AppData) => void;
  notify: (message: string) => void;
  readOnly?: boolean;
}
