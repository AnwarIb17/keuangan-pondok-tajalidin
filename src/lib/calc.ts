import type { AppData, InfakPayment, Installment, Participant, ParticipantStatus, Program } from '../types';
import { todayISO } from './format';

export interface ParticipantSummary {
  participant: Participant;
  paid: number;
  remaining: number;
  status: ParticipantStatus;
  installments: Installment[];
}

export interface ProgramSummary {
  program: Program;
  participants: ParticipantSummary[];
  totalBill: number;
  /** Target dana program. Bila target belum ditetapkan (0), dipakai total tagihan peserta. */
  target: number;
  collected: number;
  remaining: number;
  countLunas: number;
  countBelum: number;
  countLewat: number;
  overdue: boolean;
}

export function statusFor(paid: number, fee: number, dueDate: string, today: string = todayISO()): ParticipantStatus {
  if (paid >= fee && fee >= 0) return 'lunas';
  if (dueDate < today) return 'lewat';
  return 'belum';
}

export function statusLabel(status: ParticipantStatus): string {
  if (status === 'lunas') return 'Lunas';
  if (status === 'lewat') return 'Lewat jatuh tempo';
  return 'Belum lunas';
}

/** Ringkasan satu program: peserta, total bayar, sisa tagihan, dan hitungan status. */
export function summarizeProgram(data: AppData, program: Program, today: string = todayISO()): ProgramSummary {
  const participants = data.participants
    .filter((p) => p.programId === program.id)
    .map((participant) => {
      const installments = data.installments
        .filter((i) => i.participantId === participant.id)
        .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
      const paid = installments.reduce((sum, i) => sum + i.amount, 0);
      return {
        participant,
        paid,
        remaining: Math.max(0, program.fee - paid),
        status: statusFor(paid, program.fee, program.dueDate, today),
        installments,
      };
    })
    .sort((a, b) => a.participant.name.localeCompare(b.participant.name, 'id'));

  const totalBill = program.fee * participants.length;
  const collected = participants.reduce((sum, p) => sum + p.paid, 0);

  return {
    program,
    participants,
    totalBill,
    target: program.target > 0 ? program.target : totalBill,
    collected,
    remaining: Math.max(0, totalBill - collected),
    countLunas: participants.filter((p) => p.status === 'lunas').length,
    countBelum: participants.filter((p) => p.status === 'belum').length,
    countLewat: participants.filter((p) => p.status === 'lewat').length,
    overdue: program.dueDate < today,
  };
}

export function infakFor(data: AppData, classId: string, period: string): InfakPayment | undefined {
  return data.infak.find((p) => p.classId === classId && p.period === period);
}

export interface InfakMonthSummary {
  totalTarget: number;
  totalCollected: number;
  paidClasses: number;
  totalClasses: number;
}

export function summarizeInfakMonth(data: AppData, period: string): InfakMonthSummary {
  let totalTarget = 0;
  let totalCollected = 0;
  let paidClasses = 0;
  for (const c of data.classes) {
    totalTarget += c.target;
    const payment = infakFor(data, c.id, period);
    if (payment) {
      totalCollected += payment.amount;
      paidClasses += 1;
    }
  }
  return { totalTarget, totalCollected, paidClasses, totalClasses: data.classes.length };
}

/** Total seluruh dana masuk yang tercatat: semua setoran infak + semua cicilan program. */
export function totalFunds(data: AppData): number {
  const infak = data.infak.reduce((sum, p) => sum + p.amount, 0);
  const program = data.installments.reduce((sum, i) => sum + i.amount, 0);
  return infak + program;
}

export interface CashSummary {
  infakIncome: number;
  programIncome: number;
  totalIncome: number;
  totalExpense: number;
  /** Dana masuk dikurangi dana keluar. Bisa negatif bila pengeluaran melebihi pemasukan. */
  balance: number;
}

/** Ringkasan kas: seluruh dana masuk (infak + cicilan program) dan seluruh pengeluaran. */
export function summarizeCash(data: AppData): CashSummary {
  const infakIncome = data.infak.reduce((sum, p) => sum + p.amount, 0);
  const programIncome = data.installments.reduce((sum, i) => sum + i.amount, 0);
  const totalIncome = infakIncome + programIncome;
  const totalExpense = data.expenses.reduce((sum, e) => sum + e.amount, 0);
  return { infakIncome, programIncome, totalIncome, totalExpense, balance: totalIncome - totalExpense };
}

/** Total pengeluaran yang dikaitkan ke satu program. */
export function programExpenseTotal(data: AppData, programId: string): number {
  return data.expenses.filter((e) => e.programId === programId).reduce((sum, e) => sum + e.amount, 0);
}

export function buildProgramSummaries(data: AppData, today: string = todayISO()): ProgramSummary[] {
  return data.programs
    .map((program) => summarizeProgram(data, program, today))
    .sort((a, b) => a.program.dueDate.localeCompare(b.program.dueDate));
}
