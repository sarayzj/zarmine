import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { ExpenseItem, MineFile, StageDefinition, TaskItem, TeamMember } from '../types/zarmine';
import {
  exportMinesToExcelCSV,
  exportMinesToWordDoc,
  formatToman,
  toFaDigits,
} from '../utils/exportUtils';

interface ReportsAndFinanceViewProps {
  mines: MineFile[];
  tasks: TaskItem[];
  expenses: ExpenseItem[];
  stages: StageDefinition[];
  team: TeamMember[];
}

export const ReportsAndFinanceView: React.FC<ReportsAndFinanceViewProps> = ({
  mines,
  tasks,
  expenses,
  stages,
  team,
}) => {
  const [period, setPeriod] = useState<'روزانه' | 'هفتگی' | 'ماهانه' | 'سالانه'>('ماهانه');

  const getStage = (id: string) => stages.find((s) => s.id === id);
  const getUser = (id: string) => team.find((u) => u.id === id);

  const totalBudget = mines.reduce((acc, m) => acc + m.budgetAllocatedMillion, 0);
  const totalSpent = mines.reduce((acc, m) => acc + m.budgetSpentMillion, 0);

  const staffStats = team.map((u) => {
    const uTasks = tasks.filter((t) => t.assigneeId === u.id);
    const done = uTasks.filter((t) => t.status === 'تکمیل شده').length;
    const delayed = uTasks.filter((t) => t.isOverdue && t.status !== 'تکمیل شده').length;
    const avgProgress =
      uTasks.length > 0 ? Math.round(uTasks.reduce((a, t) => a + t.progress, 0) / uTasks.length) : 100;
    return { user: u, total: uTasks.length, done, delayed, avgProgress };
  });

  const periodMultiplier = period === 'روزانه' ? 1 : period === 'هفتگی' ? 4 : period === 'ماهانه' ? 12 : 48;

  return (
    <div className="space-y-5">
      {/* Header + Period Switcher + Exports */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#1D7A6E]" />
            گزارش‌گیری عملکرد، پیشرفت پروژه‌ها و بودجه سرمایه‌گذاری
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            پایش عملکرد کارکنان و محدوده‌ها در بازه‌های روزانه، هفتگی، ماهانه و سالانه با خروجی مستقیم PDF، Excel و Word
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs">
            {(['روزانه', 'هفتگی', 'ماهانه', 'سالانه'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  period === p ? 'bg-[#12333D] text-white' : 'text-slate-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={() =>
              exportMinesToExcelCSV(
                mines,
                (id) => getStage(id)?.shortTitle || id,
                (id) => getUser(id)?.name || id
              )
            }
            className="inline-flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl cursor-pointer font-semibold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            onClick={() =>
              exportMinesToWordDoc(
                mines,
                tasks,
                (id) => getStage(id)?.shortTitle || id,
                (id) => getUser(id)?.name || id
              )
            }
            className="inline-flex items-center gap-1 text-xs bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 px-3 py-2 rounded-xl cursor-pointer font-semibold"
          >
            <FileText className="w-3.5 h-3.5" />
            Word
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 text-xs bg-[#12333D] text-white px-3 py-2 rounded-xl cursor-pointer font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Period Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>اقدامات ثبت‌شده در بازه {period}</span>
            <TrendingUp className="w-4 h-4 text-[#1D7A6E]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12333D] mt-2">
            {toFaDigits(tasks.length + periodMultiplier)} اقدام
          </div>
          <div className="text-xs text-emerald-700 mt-1">نرخ تکمیل به‌موقع: ۷۸٪</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>کل سرمایه‌گذاری انجام‌شده</span>
            <Wallet className="w-4 h-4 text-[#C97A3D]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12333D] mt-2">{formatToman(totalSpent)}</div>
          <div className="text-xs text-slate-500 mt-1">از مجموع {formatToman(totalBudget)} بودجه مصوب</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>تعداد اسناد مالی ثبت‌شده</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-[#12333D] mt-2">{toFaDigits(expenses.length)} سند</div>
          <div className="text-xs text-slate-500 mt-1">متصل به پرونده هر محدوده معدنی</div>
        </div>
      </div>

      {/* Budget Comparison by Mine */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#12333D]">مقایسه بودجه مصوب و هزینه‌کرد محدوده‌ها</h2>
          <div className="space-y-3.5">
            {mines.map((m) => {
              const pct = Math.min(100, Math.round((m.budgetSpentMillion / Math.max(m.budgetAllocatedMillion, 1)) * 100));
              return (
                <div key={m.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#12333D]">
                      {m.name} <span className="font-normal text-slate-400">({m.province})</span>
                    </span>
                    <span className="text-slate-600">
                      <strong className="text-[#1D7A6E]">{formatToman(m.budgetSpentMillion)}</strong> از{' '}
                      {formatToman(m.budgetAllocatedMillion)} ({toFaDigits(pct)}٪)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct > 80 ? '#C97A3D' : '#1D7A6E',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Staff Performance Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#12333D]">گزارش عملکرد کارکنان و کارشناسان ({period})</h2>
          <div className="space-y-3">
            {staffStats.map(({ user, total, done, delayed, avgProgress }) => (
              <div key={user.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full text-white flex items-center justify-center font-bold text-xs shrink-0"
                    style={{ backgroundColor: user.color }}
                  >
                    {user.avatarInitials}
                  </div>
                  <div>
                    <div className="font-bold text-[#12333D]">{user.name}</div>
                    <div className="text-[11px] text-slate-500">{user.role}</div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-center">
                  <div>
                    <div className="font-bold text-[#12333D]">{toFaDigits(total)}</div>
                    <div className="text-[10px] text-slate-500">وظیفه</div>
                  </div>
                  <div>
                    <div className="font-bold text-emerald-700">{toFaDigits(done)}</div>
                    <div className="text-[10px] text-slate-500">تکمیل</div>
                  </div>
                  <div>
                    <div className={`font-bold ${delayed > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                      {toFaDigits(delayed)}
                    </div>
                    <div className="text-[10px] text-slate-500">تأخیر</div>
                  </div>
                  <div className="w-16">
                    <div className="font-bold text-[#1D7A6E]">{toFaDigits(avgProgress)}٪</div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full mt-0.5 overflow-hidden">
                      <div className="h-full bg-[#1D7A6E]" style={{ width: `${avgProgress}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
