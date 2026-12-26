import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderOpen,
  Gavel,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { ActiveTab, MineFile, OwnershipType, StageDefinition, TaskItem, TeamMember } from '../types/zarmine';
import { exportMinesToExcelCSV, exportMinesToWordDoc, formatToman, toFaDigits } from '../utils/exportUtils';
import { OwnershipBadge, StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  mines: MineFile[];
  tasks: TaskItem[];
  stages: StageDefinition[];
  team: TeamMember[];
  currentUser: TeamMember;
  onSelectMine: (mineId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewMineModal: () => void;
  onQuickApproveDecision: (mineId: string, directive: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  mines,
  tasks,
  stages,
  team,
  currentUser,
  onSelectMine,
  onNavigate,
  onOpenNewMineModal,
  onQuickApproveDecision,
}) => {
  const [ownershipFilter, setOwnershipFilter] = useState<'همه' | 'دارای مجوز' | 'مورد تقاضا و مزایده' | 'حقوقی و معارض'>('همه');
  const [searchQuery, setSearchQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('همه');
  const [stageFilter, setStageFilter] = useState('همه');

  const getStage = (id: string) => stages.find((s) => s.id === id);
  const getUser = (id: string) => team.find((u) => u.id === id);

  const provinces = useMemo(() => Array.from(new Set(mines.map((m) => m.province))), [mines]);

  const filteredMines = useMemo(() => {
    return mines.filter((m) => {
      if (ownershipFilter === 'دارای مجوز' && m.ownershipType !== 'دارای مجوز / تحت مالکیت') return false;
      if (
        ownershipFilter === 'مورد تقاضا و مزایده' &&
        !(['مورد تقاضا', 'مزایده‌ای', 'در حال بررسی'] as OwnershipType[]).includes(m.ownershipType)
      )
        return false;
      if (ownershipFilter === 'حقوقی و معارض' && m.ownershipType !== 'دارای مشکل حقوقی / معارض') return false;
      if (provinceFilter !== 'همه' && m.province !== provinceFilter) return false;
      if (stageFilter !== 'همه' && m.stageId !== stageFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim();
        const ownerName = getUser(m.nextActionOwnerId)?.name || '';
        const stageName = getStage(m.stageId)?.title || '';
        const hay = `${m.name} ${m.cadastreCode} ${m.province} ${m.mineral} ${ownerName} ${stageName} ${m.status}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mines, ownershipFilter, provinceFilter, stageFilter, searchQuery]);

  const delayedMines = mines.filter((m) => m.isDelayed);
  const decisionMines = mines.filter((m) => m.needsManagerDecision);
  const stagnantMines = mines.filter((m) => m.daysSinceLastUpdate >= 10);
  const todayFollowUps = mines.filter((m) => m.nextActionDueDate === '۱۴۰۵/۱۰/۰۵');
  const totalBudget = mines.reduce((acc, m) => acc + m.budgetAllocatedMillion, 0);
  const totalSpent = mines.reduce((acc, m) => acc + m.budgetSpentMillion, 0);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Banner matching PDF identity */}
      <div className="bg-gradient-to-l from-[#12333D] via-[#16414E] to-[#1D5A63] text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-medium mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              نمای جامع مدیریت — شرکت معدنی و صنعتی زر مس کانسار کیمیا
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              وضعیت کلی محدوده‌های معدنی در یک نگاه
            </h1>
            <p className="text-slate-200 text-sm mt-1.5 max-w-2xl">
              خوش آمدید {currentUser.name} ({currentUser.role}). بدون نیاز به پیگیری تلفنی، مرحله، آخرین اقدام، اقدام بعدی،
              مسئول، موانع و تصمیم‌های منتظر تأیید هر محدوده در لحظه قابل مشاهده است.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={onOpenNewMineModal}
              className="inline-flex items-center gap-1.5 bg-[#C97A3D] hover:bg-[#b56b32] text-white text-sm font-medium px-4 py-2.5 rounded-xl transition cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              ثبت محدوده جدید
            </button>
            <button
              onClick={() => onNavigate('ai')}
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-sm font-medium px-3.5 py-2.5 rounded-xl transition cursor-pointer border border-white/15"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              تحلیل هوشمند AI
            </button>
            <button
              onClick={() => onNavigate('gis')}
              className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium px-3.5 py-2.5 rounded-xl transition cursor-pointer border border-white/15"
            >
              <MapPin className="w-4 h-4 text-emerald-300" />
              نقشه GIS
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>کل پرونده‌های باز</span>
            <FolderOpen className="w-4 h-4 text-[#1D7A6E]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12333D] mt-2">{toFaDigits(mines.length)}</div>
          <div className="text-[11px] text-emerald-700 mt-1">
            {toFaDigits(mines.filter((m) => m.ownershipType === 'دارای مجوز / تحت مالکیت').length)} دارای مجوز رسمی
          </div>
        </div>

        <button
          onClick={() => onNavigate('cartable')}
          className="text-right bg-rose-50/70 hover:bg-rose-50 rounded-xl p-4 border border-rose-200/80 shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-rose-700 text-xs font-medium">
            <span>دارای تأخیر / مانع</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-2">{toFaDigits(delayedMines.length)}</div>
          <div className="text-[11px] text-rose-600 mt-1">نیازمند رفع مانع فوری</div>
        </button>

        <button
          onClick={() => onNavigate('decisions')}
          className="text-right bg-amber-50/80 hover:bg-amber-50 rounded-xl p-4 border border-amber-200/80 shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-amber-800 text-xs font-medium">
            <span>منتظر تصمیم مدیر</span>
            <Gavel className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-extrabold text-amber-800 mt-2">{toFaDigits(decisionMines.length)}</div>
          <div className="text-[11px] text-amber-700 mt-1">ملوند و کوه سرخ</div>
        </button>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>پیگیری امروز (۵ دی)</span>
            <Clock className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-sky-700 mt-2">{toFaDigits(todayFollowUps.length)}</div>
          <div className="text-[11px] text-slate-500 mt-1">غنی‌آباد (پاسخ صمت)</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>بلاتکلیف (+۱۰ روز)</span>
            <Bell className="w-4 h-4 text-orange-500" />
          </div>
          <div className="text-2xl font-extrabold text-orange-600 mt-2">{toFaDigits(stagnantMines.length)}</div>
          <div className="text-[11px] text-orange-600 mt-1">تخت‌سلیمان (۱۴ روز)</div>
        </div>

        <button
          onClick={() => onNavigate('reports')}
          className="text-right bg-white hover:bg-slate-50 rounded-xl p-4 border border-slate-200/80 shadow-xs transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>هزینه‌کرد کل</span>
            <Wallet className="w-4 h-4 text-[#1D7A6E]" />
          </div>
          <div className="text-lg font-extrabold text-[#12333D] mt-2">{formatToman(totalSpent)}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            از {formatToman(totalBudget)} ({toFaDigits(Math.round((totalSpent / totalBudget) * 100))}٪)
          </div>
        </button>
      </div>

      {/* Smart Alerts Strip (PDF page 4 rules: 1d before, 3d overdue, 10d stagnant) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#12333D] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#C97A3D]" />
            هشدارهای هوشمند سامانه (قواعد خودکار پایش)
          </h2>
          <span className="text-[11px] text-slate-500">
            یادآوری ۱ روز قبل موعد • اطلاع مدیر ۳ روز پس از تأخیر • هشدار بلاتکلیفی ۱۰ روزه
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div
            onClick={() => onSelectMine('m-neyzar')}
            className="flex items-start gap-3 p-3 rounded-xl bg-rose-50/70 border border-rose-200 cursor-pointer hover:bg-rose-50 transition"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-rose-800">تأخیر در پیگیری: محدوده نیزار</div>
              <div className="text-rose-700 mt-0.5">
                موعد داخلی ۴ دی گذشته است. نقص مفاصاحساب بیمه مالک قبلی (مهلت قانونی پروانه: ۲۰ بهمن ۱۴۰۵).
              </div>
            </div>
          </div>

          <div
            onClick={() => onSelectMine('m-takht')}
            className="flex items-start gap-3 p-3 rounded-xl bg-orange-50/70 border border-orange-200 cursor-pointer hover:bg-orange-50 transition"
          >
            <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-orange-800">بدون به‌روزرسانی (+۱۰ روز): تخت‌سلیمان</div>
              <div className="text-orange-700 mt-0.5">
                ۱۴ روز از آخرین گزارش (۲۱ آذر) گذشته و پرونده در وضعیت بلاتکلیف قرار گرفته است.
              </div>
            </div>
          </div>

          <div
            onClick={() => onSelectMine('m-koohsorkh')}
            className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer hover:bg-amber-50 transition"
          >
            <Gavel className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-amber-900">نزدیک به مهلت قانونی مزایده: کوه سرخ</div>
              <div className="text-amber-800 mt-0.5">
                مهلت قانونی سامانه ستاد: ۱۸ دی ۱۴۰۵. منتظر تأیید سقف قیمت پیشنهادی مدیرعامل.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Mines Table (PDF Page 3 enhanced + Ownership separation from PDF Page 2 & Item 23) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#12333D]">فهرست جامع محدوده‌های معدنی (کلیک برای پرونده کامل)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                تفکیک محدوده‌های دارای مجوز شرکت از پرونده‌های مورد تقاضا، مزایده‌ای و دارای معارض — نمایش پیشرفت واقعی به شکل «تعداد فعالیت تأییدشده»
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 no-print">
              <button
                onClick={() =>
                  exportMinesToExcelCSV(
                    filteredMines,
                    (id) => getStage(id)?.shortTitle || id,
                    (id) => getUser(id)?.name || id
                  )
                }
                className="inline-flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                خروجی Excel
              </button>
              <button
                onClick={() =>
                  exportMinesToWordDoc(
                    filteredMines,
                    tasks,
                    (id) => getStage(id)?.shortTitle || id,
                    (id) => getUser(id)?.name || id
                  )
                }
                className="inline-flex items-center gap-1 text-xs bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                خروجی Word
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                چاپ / PDF
              </button>
            </div>
          </div>

          {/* Ownership Tabs + Search & Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['همه', 'دارای مجوز', 'مورد تقاضا و مزایده', 'حقوقی و معارض'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setOwnershipFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    ownershipFilter === tab
                      ? 'bg-[#12333D] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو نام، کاداستر، ماده..."
                  className="w-full pr-8 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D7A6E]/30"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none"
                >
                  <option value="همه">همه استان‌ها</option>
                  {provinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none"
                >
                  <option value="همه">همه مراحل</option>
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#12333D] text-white text-xs">
                <th className="py-3 px-4 font-semibold">محدوده و مشخصات</th>
                <th className="py-3 px-4 font-semibold">مرحله و وضعیت</th>
                <th className="py-3 px-4 font-semibold">آخرین اقدام و اقدام بعدی</th>
                <th className="py-3 px-4 font-semibold">مسئول و موعد</th>
                <th className="py-3 px-4 font-semibold">پیشرفت مرحله و بودجه</th>
                <th className="py-3 px-4 font-semibold text-center">پرونده</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredMines.map((mine) => {
                const stage = getStage(mine.stageId);
                const owner = getUser(mine.nextActionOwnerId);
                const pct = Math.round((mine.stageTasksCompleted / Math.max(mine.stageTasksTotal, 1)) * 100);
                return (
                  <tr
                    key={mine.id}
                    onClick={() => onSelectMine(mine.id)}
                    className="hover:bg-[#EEF6F4]/60 transition cursor-pointer group"
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-bold text-sm text-[#12333D] group-hover:text-[#1D7A6E] flex items-center gap-1.5">
                        {mine.name}
                        {mine.daysSinceLastUpdate >= 10 && (
                          <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">
                            بلاتکلیف ({toFaDigits(mine.daysSinceLastUpdate)} روز)
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {mine.province} • {mine.mineral} • <span className="font-mono text-[11px]">{mine.cadastreCode}</span>
                      </div>
                      <div className="mt-1.5">
                        <OwnershipBadge type={mine.ownershipType} />
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-slate-800">{stage?.shortTitle}</div>
                      <div className="mt-1.5">
                        <StatusBadge status={mine.status} />
                      </div>
                      {mine.obstacles && mine.isDelayed && (
                        <div className="text-[11px] text-rose-600 mt-1.5 max-w-[200px] truncate" title={mine.obstacles}>
                          مانع: {mine.obstacles}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="text-slate-600">
                        <span className="font-semibold text-slate-800">آخرین: </span>
                        {mine.lastAction}
                        <span className="text-slate-400 mr-1">({mine.lastActionDate})</span>
                      </div>
                      <div className="text-[#12333D] font-medium mt-1.5 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        <span className="text-[#1D7A6E] font-bold">گام بعدی: </span>
                        {mine.nextAction}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{owner?.name}</div>
                      <div className="text-[11px] text-slate-500">{owner?.role}</div>
                      <div className={`mt-1.5 font-medium ${mine.isDelayed ? 'text-rose-600' : 'text-slate-700'}`}>
                        موعد داخلی: {mine.nextActionDueDate}
                      </div>
                      {mine.licenseExpiryDate && (
                        <div className="text-[11px] text-slate-500 mt-0.5">مهلت قانونی: {mine.licenseExpiryDate}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top min-w-[165px]">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                        <span>
                          {toFaDigits(mine.stageTasksCompleted)} از {toFaDigits(mine.stageTasksTotal)} فعالیت مرحله
                        </span>
                        <span>{toFaDigits(pct)}٪</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: mine.isDelayed ? '#e11d48' : '#1D7A6E',
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2">
                        هزینه: <span className="font-semibold text-slate-700">{formatToman(mine.budgetSpentMillion)}</span>
                        <span className="text-slate-400"> / {formatToman(mine.budgetAllocatedMillion)}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-middle text-center">
                      <span className="inline-flex items-center gap-1 text-[#1D7A6E] group-hover:bg-[#1D7A6E] group-hover:text-white px-2.5 py-1.5 rounded-lg font-medium transition">
                        مشاهده
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredMines.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                    محدوده‌ای با فیلتر انتخاب‌شده یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Manager Decision Queue right on Dashboard */}
      {decisionMines.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <Gavel className="w-4 h-4 text-amber-700" />
              موارد فوری نیازمند دستور و تصمیم مدیریت ({toFaDigits(decisionMines.length)})
            </h2>
            <button
              onClick={() => onNavigate('decisions')}
              className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
            >
              مشاهده کارتابل تصمیمات ←
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {decisionMines.map((m) => (
              <div key={m.id} className="bg-white rounded-xl p-4 border border-amber-200/80 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#12333D]">{m.name} ({m.province})</span>
                    <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-medium">
                      موعد تصمیم: {m.nextActionDueDate}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-2 leading-relaxed">{m.managerDecisionRequest}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() =>
                      onQuickApproveDecision(
                        m.id,
                        'مورد تأیید است؛ اقدام مطابق پیشنهاد کارشناسی در اسرع وقت انجام شود.'
                      )
                    }
                    className="inline-flex items-center gap-1 bg-[#1D7A6E] hover:bg-[#166258] text-white text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تأیید و صدور دستور
                  </button>
                  <button
                    onClick={() => onSelectMine(m.id)}
                    className="text-xs text-slate-600 hover:text-[#12333D] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    بررسی پرونده و مستندات
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
