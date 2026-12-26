import React, { useState } from 'react';
import {
  Database,
  History,
  Layers,
  Plus,
  Shield,
  Users,
  Workflow,
} from 'lucide-react';
import type {
  AuditLogItem,
  AutomationRule,
  StageDefinition,
  TeamMember,
} from '../types/zarmine';
import { toFaDigits } from '../utils/exportUtils';

interface OrgAndSettingsViewProps {
  team: TeamMember[];
  stages: StageDefinition[];
  automationRules: AutomationRule[];
  auditLogs: AuditLogItem[];
  onToggleAutomation: (ruleId: string) => void;
  onAddStage: (title: string, shortTitle: string, requiredDoc: string) => void;
  onDownloadBackup: () => void;
}

export const OrgAndSettingsView: React.FC<OrgAndSettingsViewProps> = ({
  team,
  stages,
  automationRules,
  auditLogs,
  onToggleAutomation,
  onAddStage,
  onDownloadBackup,
}) => {
  const [subTab, setSubTab] = useState<'org' | 'automation' | 'stages' | 'audit' | 'security'>('org');
  const [newStageTitle, setNewStageTitle] = useState('');
  const [newStageDoc, setNewStageDoc] = useState('');

  const handleAddStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageTitle.trim()) return;
    onAddStage(newStageTitle.trim(), newStageTitle.trim().slice(0, 18), newStageDoc.trim() || 'مستند تأیید مرحله');
    setNewStageTitle('');
    setNewStageDoc('');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D]">سازمان، اتوماسیون، تاریخچه فعالیت و امنیت</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            مدیریت چارت سازمانی و سطوح دسترسی، شخصی‌سازی مراحل معدنی، قوانین خودکارسازی، Audit Log و پشتیبان‌گیری
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl gap-1 text-xs">
          {[
            { id: 'org', label: 'اعضا و دسترسی‌ها', icon: Users },
            { id: 'automation', label: 'اتوماسیون فرایند', icon: Workflow },
            { id: 'stages', label: 'شخصی‌سازی مراحل', icon: Layers },
            { id: 'audit', label: 'تاریخچه (Audit Log)', icon: History },
            { id: 'security', label: 'امنیت و بکاپ', icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  subTab === t.id ? 'bg-[#12333D] text-white' : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Org Chart & RBAC */}
      {subTab === 'org' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#12333D] text-white">
              <tr>
                <th className="py-3 px-4">نام و سمت</th>
                <th className="py-3 px-4">واحد سازمانی</th>
                <th className="py-3 px-4 text-center">تأیید تغییر مرحله</th>
                <th className="py-3 px-4 text-center">ارجاع وظایف</th>
                <th className="py-3 px-4 text-center">ویرایش بودجه</th>
                <th className="py-3 px-4 text-center">پرونده حقوقی</th>
                <th className="py-3 px-4 text-center">تنظیمات سیستم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {team.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-full text-white flex items-center justify-center font-bold text-xs"
                      style={{ backgroundColor: u.color }}
                    >
                      {u.avatarInitials}
                    </div>
                    <div>
                      <div className="font-bold text-[#12333D]">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.role}</div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{u.department}</td>
                  {[
                    u.permissions.canApproveStage,
                    u.permissions.canAssignTasks,
                    u.permissions.canEditBudget,
                    u.permissions.canViewLegal,
                    u.permissions.canManageSettings,
                  ].map((allowed, idx) => (
                    <td key={idx} className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          allowed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {allowed ? 'مجاز' : 'محدود'}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Automation Rules */}
      {subTab === 'automation' && (
        <div className="space-y-3">
          <div className="bg-[#EEF6F4] border border-[#1D7A6E]/25 rounded-xl p-3.5 text-xs text-[#12333D]">
            <strong>نحوه تست زنده در این نمونه:</strong> هر زمان در پرونده یک معدن دکمه «ارتقا به مرحله بعد» را بزنید،
            قانون فعال متناظر در لیست زیر به‌طور خودکار اجرا شده و فعالیت مرحله بعد را برای مسئول مربوطه ایجاد می‌کند!
          </div>
          {automationRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
            >
              <div className="text-xs space-y-1">
                <div className="font-bold text-sm text-[#12333D]">{rule.name}</div>
                <div className="text-slate-600">
                  وظیفه خودکار: <strong>{rule.actionTaskTitle}</strong> • ارجاع به: {rule.assignToRole} • مهلت:{' '}
                  {toFaDigits(rule.dueInDays)} روز کاری
                </div>
                <div className="text-[11px] text-slate-400">
                  تعداد اجرای موفق تا امروز: {toFaDigits(rule.executionsCount)} بار
                </div>
              </div>
              <button
                onClick={() => onToggleAutomation(rule.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
                  rule.active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {rule.active ? 'فعال' : 'غیرفعال'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Customizable Mining Stages */}
      {subTab === 'stages' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddStage}
            className="bg-white rounded-xl p-4 border border-slate-200/80 flex flex-col sm:flex-row gap-2.5 text-xs"
          >
            <input
              value={newStageTitle}
              onChange={(e) => setNewStageTitle(e.target.value)}
              placeholder="افزودن مرحله جدید (مثلاً: احداث کارخانه فرآوری یا بازسازی زیست‌محیطی)..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <input
              value={newStageDoc}
              onChange={(e) => setNewStageDoc(e.target.value)}
              placeholder="مدرک الزامی تأیید مرحله..."
              className="sm:w-64 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 bg-[#1D7A6E] text-white font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              افزودن مرحله
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stages.map((st) => (
              <div key={st.id} className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-start gap-3 text-xs">
                <div className="w-8 h-8 rounded-full bg-[#12333D] text-white flex items-center justify-center font-bold shrink-0">
                  {toFaDigits(st.order)}
                </div>
                <div>
                  <div className="font-bold text-sm text-[#12333D]">{st.title}</div>
                  <div className="text-slate-500 mt-0.5">{st.description}</div>
                  <div className="text-[11px] text-[#1D7A6E] font-medium mt-1.5">
                    مدرک الزامی ارتقا: {st.requiredDoc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Audit Log */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#12333D] text-white">
              <tr>
                <th className="py-3 px-4">تاریخ و ساعت</th>
                <th className="py-3 px-4">کاربر و نقش</th>
                <th className="py-3 px-4">عملیات انجام‌شده</th>
                <th className="py-3 px-4">بخش / پرونده</th>
                <th className="py-3 px-4">جزئیات تغییر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-600">
                    {log.date} — {log.time}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#12333D]">{log.userName}</div>
                    <div className="text-[11px] text-slate-400">{log.role}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#1D7A6E]">{log.action}</td>
                  <td className="py-3 px-4 font-medium text-slate-700">{log.target}</td>
                  <td className="py-3 px-4 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Security, Backup & Modular Architecture */}
      {subTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#12333D] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#1D7A6E]" />
              پشتیبان‌گیری خودکار و خروجی امن اطلاعات
            </h2>
            <p className="text-slate-600 leading-relaxed">
              تمامی داده‌های سامانه (محدوده‌ها، وظایف، اسناد، هزینه‌ها و تاریخچه کاربران) به‌صورت خودکار پشتیبان‌گیری
              می‌شوند. همچنین می‌توانید در هر لحظه یک فایل پشتیبان کامل JSON دریافت کنید.
            </p>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
              آخرین بکاپ خودکار سرور: ۵ دی ۱۴۰۵ — ساعت ۰۳:۰۰ بامداد (وضعیت: سالم و قابل بازیابی)
            </div>
            <button
              onClick={onDownloadBackup}
              className="bg-[#12333D] hover:bg-[#1D7A6E] text-white font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
            >
              دریافت نسخه پشتیبان کامل (JSON Backup)
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#12333D] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#C97A3D]" />
              ساختار ماژولار و قابل توسعه (بند ۳۰)
            </h2>
            <p className="text-slate-600 leading-relaxed">
              معماری سامانه به‌صورت ماژولار طراحی شده تا نسخه اول (پرونده محدوده‌ها، کارتابل، هشدارها) سریع راه‌اندازی
              شود و ماژول‌های فازهای بعدی بدون تغییر هسته اضافه شوند:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: 'پرونده و کاداستر (فاز ۱)', active: true },
                { name: 'کارتابل و گردش کار (فاز ۱)', active: true },
                { name: 'نقشه GIS و مکاتبات (فاز ۲)', active: true },
                { name: 'هوش مصنوعی و گانت (فاز ۲)', active: true },
                { name: 'مدیریت ماشین‌آلات (آینده)', active: false },
                { name: 'تولید و حسابداری ERP (آینده)', active: false },
              ].map((mod) => (
                <div
                  key={mod.name}
                  className={`p-2.5 rounded-xl border flex items-center justify-between ${
                    mod.active
                      ? 'bg-[#EEF6F4] border-[#1D7A6E]/30 text-[#12333D]'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <span className="font-medium">{mod.name}</span>
                  <span className="text-[10px] font-bold">{mod.active ? 'فعال' : 'فاز بعد'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
