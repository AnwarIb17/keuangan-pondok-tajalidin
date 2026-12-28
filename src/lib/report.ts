import type { AppData, ClassItem, Expense, Program } from '../types';
import { summarizeProgram } from './calc';

export interface ReportInfakRow {
  classItem: ClassItem;
  amount: number;
  note: string;
  paid: boolean;
  kurang: number;
}

export interface ReportProgramIncomeRow {
  programId: string;
  programName: string;
  count: number;
  total: number;
}

export interface ReportProgramRow {
  program: Program;
  participants: number;
  collected: number;
  remaining: number;
}

export interface MonthlyReport {
  period: string;
  /** Tanggal pertama dan terakhir bulan terpilih, format "YYYY-MM-DD". */
  monthStart: string;
  monthEnd: string;
  infakRows: ReportInfakRow[];
  infakTotal: number;
  infakTarget: number;
  infakPaidClasses: number;
  programIncomeRows: ReportProgramIncomeRow[];
  programIncomeTotal: number;
  incomeTotal: number;
  expenses: Expense[];
  expenseTotal: number;
  /** Pemasukan bulan ini dikurangi pengeluaran bulan ini. */
  netMonth: number;
  /** Saldo kas sebelum bulan ini dimulai. */
  openingBalance: number;
  /** Saldo kas sampai akhir bulan terpilih. */
  closingBalance: number;
  programRows: ReportProgramRow[];
}

function monthBounds(period: string): { start: string; end: string } {
  const [y, m] = period.split('-').map(Number);
  // Hari ke-0 bulan berikutnya = hari terakhir bulan terpilih.
  const lastDay = new Date(y, m, 0).getDate();
  return {
    start: `${period}-01`,
    end: `${period}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Laporan keuangan satu bulan:
 * - infak per kelas yang tercatat pada periode itu,
 * - cicilan program yang tanggal bayarnya di bulan itu,
 * - pengeluaran yang tanggalnya di bulan itu,
 * - saldo awal, perubahan, dan saldo akhir bulan.
 */
export function buildMonthlyReport(data: AppData, period: string): MonthlyReport {
  const { start, end } = monthBounds(period);

  const infakRows: ReportInfakRow[] = data.classes.map((classItem) => {
    const payment = data.infak.find((p) => p.classId === classItem.id && p.period === period);
    const amount = payment ? payment.amount : 0;
    return {
      classItem,
      amount,
      note: payment?.note ?? '',
      paid: Boolean(payment),
      kurang: payment && classItem.target > 0 ? Math.max(0, classItem.target - amount) : 0,
    };
  });
  const infakTotal = infakRows.reduce((sum, r) => sum + r.amount, 0);
  const infakTarget = data.classes.reduce((sum, c) => sum + c.target, 0);
  const infakPaidClasses = infakRows.filter((r) => r.paid).length;

  const participantToProgram = new Map(data.participants.map((p) => [p.id, p.programId]));
  const programsById = new Map(data.programs.map((p) => [p.id, p]));
  const incomeByProgram = new Map<string, ReportProgramIncomeRow>();
  let programIncomeTotal = 0;
  for (const installment of data.installments) {
    if (installment.date < start || installment.date > end) continue;
    const programId = participantToProgram.get(installment.participantId) ?? '';
    const program = programsById.get(programId);
    const key = program ? program.id : 'lain';
    const row = incomeByProgram.get(key) ?? {
      programId: key,
      programName: program ? program.name : 'Program lain',
      count: 0,
      total: 0,
    };
    row.count += 1;
    row.total += installment.amount;
    incomeByProgram.set(key, row);
    programIncomeTotal += installment.amount;
  }
  const programIncomeRows = Array.from(incomeByProgram.values()).sort((a, b) => b.total - a.total);

  const expenses = data.expenses
    .filter((e) => e.date >= start && e.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const expenseTotal = expenses.reduce((sum, e) => sum + e.amount, 0);

  // Saldo awal: semua pemasukan dan pengeluaran yang terjadi sebelum bulan terpilih.
  const infakBefore = data.infak.filter((p) => p.period < period).reduce((sum, p) => sum + p.amount, 0);
  const installmentsBefore = data.installments
    .filter((i) => i.date < start)
    .reduce((sum, i) => sum + i.amount, 0);
  const expensesBefore = data.expenses.filter((e) => e.date < start).reduce((sum, e) => sum + e.amount, 0);
  const openingBalance = infakBefore + installmentsBefore - expensesBefore;

  const incomeTotal = infakTotal + programIncomeTotal;
  const netMonth = incomeTotal - expenseTotal;

  const programRows: ReportProgramRow[] = data.programs
    .filter((p) => !p.archived)
    .map((program) => {
      const s = summarizeProgram(data, program);
      return {
        program,
        participants: s.participants.length,
        collected: s.collected,
        remaining: s.remaining,
      };
    })
    .sort((a, b) => a.program.name.localeCompare(b.program.name, 'id'));

  return {
    period,
    monthStart: start,
    monthEnd: end,
    infakRows,
    infakTotal,
    infakTarget,
    infakPaidClasses,
    programIncomeRows,
    programIncomeTotal,
    incomeTotal,
    expenses,
    expenseTotal,
    netMonth,
    openingBalance,
    closingBalance: openingBalance + netMonth,
    programRows,
  };
}
