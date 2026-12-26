import React from 'react';
import type { OwnershipType, Priority, TaskStatus } from '../types/zarmine';

const STATUS_STYLES: Record<TaskStatus, string> = {
  'شروع نشده': 'bg-slate-100 text-slate-700 border-slate-200',
  'در حال انجام': 'bg-sky-50 text-sky-700 border-sky-200',
  'در انتظار پاسخ': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'نیازمند تصمیم مدیریت': 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
  'در انتظار تأمین مالی': 'bg-purple-50 text-purple-700 border-purple-200',
  'دارای مانع': 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
  'متوقف شده': 'bg-red-100 text-red-800 border-red-300',
  'در انتظار تأیید': 'bg-teal-50 text-teal-700 border-teal-200',
  'تکمیل شده': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const PRIORITY_STYLES: Record<Priority, string> = {
  فوری: 'bg-rose-100 text-rose-700',
  بالا: 'bg-amber-100 text-amber-800',
  متوسط: 'bg-sky-100 text-sky-700',
  عادی: 'bg-slate-100 text-slate-600',
};

const OWNERSHIP_STYLES: Record<OwnershipType, string> = {
  'دارای مجوز / تحت مالکیت': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'در حال بررسی': 'bg-sky-50 text-sky-800 border-sky-200',
  'مورد تقاضا': 'bg-slate-100 text-slate-700 border-slate-200',
  مزایده‌ای: 'bg-amber-50 text-amber-800 border-amber-200',
  'دارای مشکل حقوقی / معارض': 'bg-rose-50 text-rose-800 border-rose-200',
};

export const StatusBadge: React.FC<{ status: TaskStatus; className?: string }> = ({ status, className = '' }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border whitespace-nowrap ${STATUS_STYLES[status]} ${className}`}
  >
    {status}
  </span>
);

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${PRIORITY_STYLES[priority]}`}>
    {priority}
  </span>
);

export const OwnershipBadge: React.FC<{ type: OwnershipType }> = ({ type }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] border ${OWNERSHIP_STYLES[type]}`}>
    {type}
  </span>
);
