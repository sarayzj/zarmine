import React, { useMemo, useState } from 'react';
import {
  Calendar,
  GanttChartSquare,
  Kanban,
  LayoutList,
  Plus,
  Search,
} from 'lucide-react';
import type { MineFile, ProjectItem, TaskItem, TaskStatus, TeamMember } from '../types/zarmine';
import { ALL_TASK_STATUSES } from '../data/mockData';
import { toFaDigits } from '../utils/exportUtils';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface ProjectsWorkspaceViewProps {
  mines: MineFile[];
  projects: ProjectItem[];
  tasks: TaskItem[];
  team: TeamMember[];
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onAddTask: (mineId: string, projectId: string, title: string, assigneeId: string, dueDate: string) => void;
  onSelectMine: (mineId: string) => void;
}

const KANBAN_GROUPS: TaskStatus[] = [
  'شروع نشده',
  'در حال انجام',
  'در انتظار پاسخ',
  'نیازمند تصمیم مدیریت',
  'در انتظار تأمین مالی',
  'دارای مانع',
  'در انتظار تأیید',
  'تکمیل شده',
];

export const ProjectsWorkspaceView: React.FC<ProjectsWorkspaceViewProps> = ({
  mines,
  projects,
  tasks,
  team,
  onUpdateTaskStatus,
  onAddTask,
  onSelectMine,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'kanban' | 'gantt' | 'calendar'>('kanban');
  const [mineFilter, setMineFilter] = useState('همه');
  const [assigneeFilter, setAssigneeFilter] = useState('همه');
  const [search, setSearch] = useState('');

  // Quick Add Task Modal
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMineId, setNewMineId] = useState(mines[0]?.id || '');
  const [newAssigneeId, setNewAssigneeId] = useState(team[2]?.id || team[0].id);
  const [newDue, setNewDue] = useState('۱۴۰۵/۱۰/۱۸');

  const getMine = (id: string) => mines.find((m) => m.id === id);
  const getUser = (id: string) => team.find((u) => u.id === id);
  const getProject = (id: string) => projects.find((p) => p.id === id);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (mineFilter !== 'همه' && t.mineId !== mineFilter) return false;
      if (assigneeFilter !== 'همه' && t.assigneeId !== assigneeFilter) return false;
      if (search.trim() && !`${t.title} ${t.description} ${getMine(t.mineId)?.name || ''}`.includes(search.trim())) {
        return false;
      }
      return true;
    });
  }, [tasks, mineFilter, assigneeFilter, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const proj = projects.find((p) => p.mineId === newMineId) || projects[0];
    onAddTask(newMineId, proj?.id || 'p-default', newTitle.trim(), newAssigneeId, newDue);
    setNewTitle('');
    setShowAdd(false);
  };

  // Jalali Dey 1405 Calendar days (30 days)
  const deyDays = Array.from({ length: 30 }, (_, i) => i + 1);
  const getTasksForDeyDay = (day: number) => {
    const dayStr = String(day).padStart(2, '0');
    const faDate = `۱۴۰۵/۱۰/${toFaDigits(dayStr)}`;
    return filteredTasks.filter((t) => t.dueDate === faDate || t.startDate === faDate);
  };

  return (
    <div className="space-y-4">
      {/* Header & 4-View Switcher (ClickUp / Monday / Primavera inspired) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D]">مدیریت پروژه‌ها و فعالیت‌ها (۴ نمای کاری)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            الگوبرداری از ClickUp، Monday و Primavera — پشتیبانی کامل از ۹ وضعیت استاندارد فعالیت
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
            {[
              { id: 'table', label: 'جدولی', icon: LayoutList },
              { id: 'kanban', label: 'کانبان', icon: Kanban },
              { id: 'gantt', label: 'گانت چارت', icon: GanttChartSquare },
              { id: 'calendar', label: 'تقویم شمسی', icon: Calendar },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id as typeof viewMode)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    viewMode === v.id ? 'bg-[#12333D] text-white shadow-xs' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1 bg-[#1D7A6E] hover:bg-[#166258] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            وظیفه جدید
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در عنوان فعالیت‌ها..."
            className="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
          />
        </div>
        <select
          value={mineFilter}
          onChange={(e) => setMineFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
        >
          <option value="همه">همه محدوده‌ها</option>
          {mines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
        >
          <option value="همه">همه مسئولان</option>
          {team.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      {/* VIEW 1: TABLE */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#12333D] text-white">
              <tr>
                <th className="py-3 px-4">عنوان فعالیت</th>
                <th className="py-3 px-4">محدوده و پروژه</th>
                <th className="py-3 px-4">مسئول</th>
                <th className="py-3 px-4">اولویت</th>
                <th className="py-3 px-4">موعد داخلی / قانونی</th>
                <th className="py-3 px-4">پیشرفت</th>
                <th className="py-3 px-4">وضعیت (قابل تغییر)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-[#12333D] max-w-xs">{t.title}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => onSelectMine(t.mineId)}
                      className="font-bold text-[#1D7A6E] hover:underline cursor-pointer"
                    >
                      {getMine(t.mineId)?.name}
                    </button>
                    <div className="text-[11px] text-slate-500">{getProject(t.projectId)?.title}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{getUser(t.assigneeId)?.name}</td>
                  <td className="py-3 px-4">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className={t.isOverdue ? 'text-rose-600 font-bold' : 'text-slate-700'}>{t.dueDate}</div>
                    {t.legalDeadline && <div className="text-[10px] text-slate-400">قانونی: {t.legalDeadline}</div>}
                  </td>
                  <td className="py-3 px-4 min-w-[110px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#1D7A6E]" style={{ width: `${t.progress}%` }} />
                      </div>
                      <span className="text-[11px] font-semibold">{toFaDigits(t.progress)}٪</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={t.status}
                      onChange={(e) => onUpdateTaskStatus(t.id, e.target.value as TaskStatus)}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                    >
                      {ALL_TASK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW 2: KANBAN */}
      {viewMode === 'kanban' && (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {KANBAN_GROUPS.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div
                key={status}
                className="min-w-[270px] max-w-[270px] bg-slate-100/80 rounded-2xl p-3 border border-slate-200/70 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <StatusBadge status={status} />
                  <span className="text-xs font-bold text-slate-500">{toFaDigits(colTasks.length)}</span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <button
                          onClick={() => onSelectMine(t.mineId)}
                          className="text-[11px] font-bold text-[#1D7A6E] hover:underline cursor-pointer"
                        >
                          {getMine(t.mineId)?.name}
                        </button>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <div className="text-xs font-bold text-[#12333D] leading-snug">{t.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center justify-between">
                        <span>{getUser(t.assigneeId)?.name}</span>
                        <span className={t.isOverdue ? 'text-rose-600 font-bold' : ''}>{t.dueDate}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <select
                          value={t.status}
                          onChange={(e) => onUpdateTaskStatus(t.id, e.target.value as TaskStatus)}
                          className="w-full text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                        >
                          {ALL_TASK_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              انتقال به: {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <div className="text-center py-6 text-[11px] text-slate-400 border border-dashed border-slate-300 rounded-xl">
                      فعالیتی در این ستون نیست
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: GANTT CHART (Primavera-inspired Jalali Timeline) */}
      {viewMode === 'gantt' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 overflow-x-auto shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#12333D]">نمودار گانت زمان‌بندی دی‌ماه ۱۴۰۵</h2>
            <span className="text-xs text-slate-500">خط عمودی قرمز: امروز (۵ دی ۱۴۰۵)</span>
          </div>
          <div className="min-w-[880px]">
            {/* Day Header */}
            <div className="grid grid-cols-12 border-b border-slate-200 pb-2 text-[11px] font-semibold text-slate-500">
              <div className="col-span-4 pr-2">فعالیت و محدوده</div>
              <div className="col-span-8 grid grid-cols-15 text-center">
                {[1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29].map((d) => (
                  <div key={d} className={d === 5 ? 'text-rose-600 font-extrabold' : ''}>
                    {toFaDigits(d)} دی
                  </div>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {filteredTasks.map((t) => {
                const startPct = ((t.ganttStartDay - 1) / 30) * 100;
                const widthPct = Math.max(8, (t.ganttDuration / 30) * 100);
                const barColor =
                  t.status === 'تکمیل شده'
                    ? '#059669'
                    : t.isOverdue || t.status === 'دارای مانع'
                    ? '#e11d48'
                    : t.status === 'نیازمند تصمیم مدیریت'
                    ? '#d97706'
                    : '#1D7A6E';
                return (
                  <div key={t.id} className="grid grid-cols-12 items-center py-2.5 text-xs hover:bg-slate-50">
                    <div className="col-span-4 pl-3 pr-2">
                      <div className="font-bold text-[#12333D] truncate" title={t.title}>
                        {t.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {getMine(t.mineId)?.name} • {getUser(t.assigneeId)?.name}
                      </div>
                    </div>
                    <div className="col-span-8 relative h-8 bg-slate-50 rounded-lg overflow-hidden">
                      {/* Today Marker (Day 5) */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-rose-500/70 z-10"
                        style={{ right: `${(4.5 / 30) * 100}%` }}
                      />
                      <div
                        className="absolute top-1.5 h-5 rounded-md text-white text-[10px] font-medium flex items-center px-2 truncate shadow-xs"
                        style={{
                          right: `${startPct}%`,
                          width: `${Math.min(100 - startPct, widthPct)}%`,
                          backgroundColor: barColor,
                        }}
                      >
                        {toFaDigits(t.progress)}٪
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: JALALI CALENDAR */}
      {viewMode === 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#12333D]">تقویم شمسی فعالیت‌ها و سررسیدها — دی ۱۴۰۵</h2>
            <span className="text-xs bg-[#EEF6F4] text-[#1D7A6E] font-semibold px-3 py-1 rounded-full">
              امروز: شنبه ۵ دی ۱۴۰۵
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500 mb-2">
            {['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {deyDays.map((day) => {
              const dayTasks = getTasksForDeyDay(day);
              const isToday = day === 5;
              return (
                <div
                  key={day}
                  className={`min-h-[92px] rounded-xl p-2 border text-right flex flex-col gap-1 ${
                    isToday ? 'border-[#1D7A6E] bg-[#EEF6F4]/70 ring-1 ring-[#1D7A6E]' : 'border-slate-200/80 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isToday ? 'text-[#1D7A6E]' : 'text-slate-700'}`}>
                      {toFaDigits(day)} دی
                    </span>
                    {isToday && <span className="text-[10px] bg-[#1D7A6E] text-white px-1.5 rounded">امروز</span>}
                  </div>
                  <div className="space-y-1 mt-0.5">
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => onSelectMine(t.mineId)}
                        className={`text-[10px] p-1 rounded truncate cursor-pointer ${
                          t.isOverdue
                            ? 'bg-rose-100 text-rose-800 font-semibold'
                            : 'bg-[#12333D]/10 text-[#12333D] hover:bg-[#12333D]/20'
                        }`}
                        title={`${getMine(t.mineId)?.name}: ${t.title}`}
                      >
                        {getMine(t.mineId)?.name}: {t.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <h3 className="font-bold text-base text-[#12333D]">ایجاد و ارجاع فعالیت جدید</h3>
            <div>
              <label className="block text-slate-600 font-medium mb-1">عنوان فعالیت</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                placeholder="مثلاً: پیگیری استعلام منابع طبیعی..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-600 font-medium mb-1">محدوده معدنی</label>
                <select
                  value={newMineId}
                  onChange={(e) => setNewMineId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                >
                  {mines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">مسئول انجام</label>
                <select
                  value={newAssigneeId}
                  onChange={(e) => setNewAssigneeId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                >
                  {team.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">موعد پیگیری داخلی (شمسی)</label>
              <input
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1D7A6E] text-white font-semibold cursor-pointer"
              >
                ثبت و ارجاع
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
