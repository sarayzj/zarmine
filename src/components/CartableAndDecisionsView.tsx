import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  CheckCircle2,
  Clock,
  Gavel,
  Inbox,
  Send,
  XCircle,
} from 'lucide-react';
import type { MineFile, TaskItem, TaskStatus, TeamMember } from '../types/zarmine';
import { toFaDigits } from '../utils/exportUtils';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface CartableAndDecisionsViewProps {
  mode: 'cartable' | 'decisions';
  mines: MineFile[];
  tasks: TaskItem[];
  team: TeamMember[];
  currentUser: TeamMember;
  onSelectMine: (mineId: string) => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onApproveOrRejectTask: (taskId: string, approved: boolean, feedback: string) => void;
  onResolveManagerDecision: (mineId: string, directive: string) => void;
}

export const CartableAndDecisionsView: React.FC<CartableAndDecisionsViewProps> = ({
  mode,
  mines,
  tasks,
  team,
  currentUser,
  onSelectMine,
  onUpdateTaskStatus,
  onApproveOrRejectTask,
  onResolveManagerDecision,
}) => {
  const [directives, setDirectives] = useState<Record<string, string>>({});
  const [cartableScope, setCartableScope] = useState<'my' | 'all'>('my');

  const getMine = (id: string) => mines.find((m) => m.id === id);
  const getUser = (id: string) => team.find((u) => u.id === id);

  if (mode === 'decisions') {
    const decisionMines = mines.filter((m) => m.needsManagerDecision);
    const pendingApprovalTasks = tasks.filter(
      (t) => t.status === 'در انتظار تأیید' || t.status === 'نیازمند تصمیم مدیریت'
    );

    return (
      <div className="space-y-5">
        <div className="bg-gradient-to-l from-[#12333D] to-[#1D5A63] text-white rounded-2xl p-5 shadow-xs">
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Gavel className="w-5 h-5 text-amber-300" />
            بخش اختصاصی موارد نیازمند تصمیم، دستور و تأیید مدیریت
          </h1>
          <p className="text-xs text-slate-200 mt-1">
            پرونده‌ها و فعالیت‌هایی که ادامه مسیر آن‌ها منوط به صدور دستور یا تأیید نهایی مدیریت ارشد است.
          </p>
        </div>

        {/* Mine-level Strategic Decisions */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#12333D]">
            پرونده‌های منتظر تصمیم استراتژیک ({toFaDigits(decisionMines.length)})
          </h2>
          {decisionMines.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-emerald-700 font-medium">
              همه تصمیم‌های مدیریتی تعیین تکلیف شده‌اند.
            </div>
          ) : (
            decisionMines.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <button
                      onClick={() => onSelectMine(m.id)}
                      className="font-extrabold text-base text-[#12333D] hover:text-[#1D7A6E] cursor-pointer"
                    >
                      محدوده {m.name} ({m.province} — {m.mineral})
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5">
                      آخرین اقدام: {m.lastAction} ({m.lastActionDate})
                    </div>
                  </div>
                  <span className="text-xs bg-amber-100 text-amber-900 font-bold px-3 py-1 rounded-full">
                    مهلت تصمیم: {m.nextActionDueDate}
                  </span>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 leading-relaxed">
                  <strong>موضوع نیازمند تصمیم:</strong> {m.managerDecisionRequest}
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    value={directives[m.id] || ''}
                    onChange={(e) => setDirectives((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    placeholder="متن دستور مدیریت را بنویسید (مثلاً: با سقف توافق ۱ میلیارد تومان موافقت می‌شود)..."
                    className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#1D7A6E]/30"
                  />
                  <button
                    onClick={() =>
                      onResolveManagerDecision(
                        m.id,
                        directives[m.id]?.trim() || 'مورد تأیید مدیریت است؛ پیگیری مطابق پیشنهاد کارشناسی انجام شود.'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 bg-[#1D7A6E] hover:bg-[#166258] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    ثبت دستور و ابلاغ به مسئول
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Task-level Final Approvals */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#12333D]">
            فعالیت‌های ارسال‌شده برای تأیید نهایی ({toFaDigits(pendingApprovalTasks.length)})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pendingApprovalTasks.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1D7A6E]">{getMine(t.mineId)?.name}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="font-bold text-sm text-[#12333D]">{t.title}</div>
                <div className="text-xs text-slate-500">
                  ارسال‌کننده / مسئول: {getUser(t.assigneeId)?.name} • موعد: {t.dueDate}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => onApproveOrRejectTask(t.id, true, 'تأیید نهایی مدیر انجام شد.')}
                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تأیید نهایی
                  </button>
                  <button
                    onClick={() => onApproveOrRejectTask(t.id, false, 'لطفاً مستندات تکمیلی پیوست و مجدداً ارسال شود.')}
                    className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    برگشت برای اصلاح
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Personal Cartable Mode (PX4-inspired: Today, Overdue, This Week, Completed)
  const visibleTasks = cartableScope === 'my' ? tasks.filter((t) => t.assigneeId === currentUser.id) : tasks;
  const overdueTasks = visibleTasks.filter((t) => t.isOverdue && t.status !== 'تکمیل شده');
  const todayTasks = visibleTasks.filter((t) => t.dueDate === '۱۴۰۵/۱۰/۰۵' && t.status !== 'تکمیل شده');
  const upcomingTasks = visibleTasks.filter(
    (t) => !t.isOverdue && t.dueDate !== '۱۴۰۵/۱۰/۰۵' && t.status !== 'تکمیل شده'
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D] flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#1D7A6E]" />
            کارتابل شخصی {currentUser.name} ({currentUser.role})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            الگوبرداری از PX4: مشاهده فوری وظایف امروز، پیگیری‌های عقب‌افتاده و کارهای هفته جاری
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
          <button
            onClick={() => setCartableScope('my')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              cartableScope === 'my' ? 'bg-[#12333D] text-white' : 'text-slate-600'
            }`}
          >
            وظایف من ({toFaDigits(tasks.filter((t) => t.assigneeId === currentUser.id).length)})
          </button>
          <button
            onClick={() => setCartableScope('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              cartableScope === 'all' ? 'bg-[#12333D] text-white' : 'text-slate-600'
            }`}
          >
            کل تیم ({toFaDigits(tasks.length)})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Overdue */}
        <div className="bg-rose-50/50 rounded-2xl border border-rose-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-rose-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              عقب‌افتاده / دارای مانع ({toFaDigits(overdueTasks.length)})
            </h2>
          </div>
          {overdueTasks.map((t) => (
            <div key={t.id} className="bg-white rounded-xl p-3.5 border border-rose-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <button onClick={() => onSelectMine(t.mineId)} className="text-xs font-bold text-[#1D7A6E] hover:underline cursor-pointer">
                  {getMine(t.mineId)?.name}
                </button>
                <PriorityBadge priority={t.priority} />
              </div>
              <div className="font-bold text-xs text-[#12333D]">{t.title}</div>
              {t.blockerText && <div className="text-[11px] text-rose-700 bg-rose-50 p-2 rounded-lg">{t.blockerText}</div>}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>موعد: {t.dueDate}</span>
                <button
                  onClick={() => onUpdateTaskStatus(t.id, 'در انتظار تأیید')}
                  className="text-[#1D7A6E] font-bold hover:underline cursor-pointer"
                >
                  اعلام اتمام و ارسال برای تأیید
                </button>
              </div>
            </div>
          ))}
          {overdueTasks.length === 0 && <div className="text-xs text-slate-500 py-6 text-center">مورد عقب‌افتاده‌ای ندارید.</div>}
        </div>

        {/* Today */}
        <div className="bg-sky-50/50 rounded-2xl border border-sky-200 p-4 space-y-3">
          <h2 className="text-sm font-bold text-sky-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-600" />
            پیگیری امروز — ۵ دی ۱۴۰۵ ({toFaDigits(todayTasks.length)})
          </h2>
          {todayTasks.map((t) => (
            <div key={t.id} className="bg-white rounded-xl p-3.5 border border-sky-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <button onClick={() => onSelectMine(t.mineId)} className="text-xs font-bold text-[#1D7A6E] hover:underline cursor-pointer">
                  {getMine(t.mineId)?.name}
                </button>
                <StatusBadge status={t.status} />
              </div>
              <div className="font-bold text-xs text-[#12333D]">{t.title}</div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>مسئول: {getUser(t.assigneeId)?.name}</span>
                <button
                  onClick={() => onUpdateTaskStatus(t.id, 'در انتظار تأیید')}
                  className="text-[#1D7A6E] font-bold hover:underline cursor-pointer"
                >
                  ارسال برای تأیید مدیر
                </button>
              </div>
            </div>
          ))}
          {todayTasks.length === 0 && <div className="text-xs text-slate-500 py-6 text-center">وظیفه‌ای برای امروز در این فیلتر نیست.</div>}
        </div>

        {/* This Week / Upcoming */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#12333D]">
            وظایف هفته و پیش‌رو ({toFaDigits(upcomingTasks.length)})
          </h2>
          {upcomingTasks.map((t) => (
            <div key={t.id} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 space-y-2">
              <div className="flex items-center justify-between">
                <button onClick={() => onSelectMine(t.mineId)} className="text-xs font-bold text-[#1D7A6E] hover:underline cursor-pointer flex items-center gap-1">
                  {getMine(t.mineId)?.name}
                  <ArrowUpLeft className="w-3 h-3" />
                </button>
                <StatusBadge status={t.status} />
              </div>
              <div className="font-bold text-xs text-[#12333D]">{t.title}</div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>مسئول: {getUser(t.assigneeId)?.name}</span>
                <span>موعد: {t.dueDate}</span>
              </div>
            </div>
          ))}
          {upcomingTasks.length === 0 && <div className="text-xs text-slate-500 py-6 text-center">موردی ثبت نشده است.</div>}
        </div>
      </div>
    </div>
  );
};
