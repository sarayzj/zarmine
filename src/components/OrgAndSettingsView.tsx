import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Database,
  History,
  Layers,
  Plus,
  Send,
  Shield,
  UserPlus,
  Users,
  Workflow,
} from 'lucide-react';
import type {
  AuditLogItem,
  AutomationRule,
  NotificationLogItem,
  SmartAlertItem,
  StageDefinition,
  TeamMember,
  UserRole,
} from '../types/zarmine';
import { apiRequest } from '../utils/apiClient';
import { toFaDigits } from '../utils/exportUtils';

interface OrgAndSettingsViewProps {
  team: TeamMember[];
  currentUser: TeamMember;
  stages: StageDefinition[];
  automationRules: AutomationRule[];
  auditLogs: AuditLogItem[];
  alerts?: SmartAlertItem[];
  notificationLogs?: NotificationLogItem[];
  useBackend?: boolean;
  onToggleAutomation: (ruleId: string) => void;
  onAddStage: (title: string, shortTitle: string, requiredDoc: string) => void;
  onCreateUser?: (payload: {
    username: string;
    password: string;
    name: string;
    role: UserRole;
    department: string;
    phone: string;
  }) => Promise<void>;
  onDispatchAlerts?: () => Promise<void>;
  onDownloadBackup: () => void;
}

export const OrgAndSettingsView: React.FC<OrgAndSettingsViewProps> = ({
  team,
  currentUser,
  stages,
  automationRules,
  auditLogs,
  alerts = [],
  notificationLogs = [],
  useBackend = false,
  onToggleAutomation,
  onAddStage,
  onCreateUser,
  onDispatchAlerts,
  onDownloadBackup,
}) => {
  const [subTab, setSubTab] = useState<'org' | 'alerts' | 'automation' | 'stages' | 'audit' | 'security'>('org');
  const [newStageTitle, setNewStageTitle] = useState('');
  const [newStageDoc, setNewStageDoc] = useState('');

  // Create User form state
  const [uUsername, setUUsername] = useState('');
  const [uPassword, setUPassword] = useState('zarmine123');
  const [uName, setUName] = useState('');
  const [uRole, setURole] = useState<UserRole>('کارشناس معادن');
  const [uDept, setUDept] = useState('واحد فنی و اکتشاف');
  const [uPhone, setUPhone] = useState('');

  // Phase 3 Notification Channels state
  const [cfg, setCfg] = useState({
    telegramEnabled: false,
    telegramBotToken: '',
    telegramChatId: '',
    baleEnabled: false,
    baleBotToken: '',
    baleChatId: '',
    emailEnabled: false,
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    emailTo: '',
    smsEnabled: false,
    smsWebhookUrl: '',
    smsApiKey: '',
    smsReceptor: '',
    stagnantDaysThreshold: 10,
    reminderDaysBefore: 1,
    escalateDaysOverdue: 3,
  });
  const [savingCfg, setSavingCfg] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [cfgStatus, setCfgStatus] = useState('');

  useEffect(() => {
    if (useBackend && subTab === 'alerts') {
      apiRequest<typeof cfg>('/api/alerts/config')
        .then((d) => setCfg((prev) => ({ ...prev, ...d })))
        .catch(() => {});
    }
  }, [useBackend, subTab]);

  const handleAddStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageTitle.trim()) return;
    onAddStage(newStageTitle.trim(), newStageTitle.trim().slice(0, 18), newStageDoc.trim() || 'مستند تأیید مرحله');
    setNewStageTitle('');
    setNewStageDoc('');
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateUser || !uUsername.trim() || !uName.trim()) return;
    await onCreateUser({
      username: uUsername.trim(),
      password: uPassword,
      name: uName.trim(),
      role: uRole,
      department: uDept,
      phone: uPhone,
    });
    setUUsername('');
    setUName('');
    setUPhone('');
  };

  const handleSaveAlertConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!useBackend) return;
    setSavingCfg(true);
    setCfgStatus('');
    try {
      await apiRequest('/api/alerts/config', { method: 'PUT', body: cfg });
      setCfgStatus('تنظیمات کانال‌های هشدار با موفقیت روی سرور ذخیره شد.');
    } catch (err) {
      setCfgStatus(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleDispatchNow = async () => {
    if (!onDispatchAlerts) return;
    setDispatching(true);
    try {
      await onDispatchAlerts();
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-[#12333D]">سازمان، هشدارهای هوشمند، اتوماسیون و امنیت</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            مدیریت کاربران و RBAC، ارسال واقعی هشدار به تلگرام/بله/ایمیل/پیامک، اتوماسیون مراحل، Audit Log و بکاپ
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl gap-1 text-xs">
          {[
            { id: 'org', label: 'اعضا و دسترسی‌ها', icon: Users },
            { id: 'alerts', label: 'هشدارهای هوشمند', icon: BellRing },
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

      {/* Org Chart & Real User Management */}
      {subTab === 'org' && (
        <div className="space-y-4">
          {currentUser.permissions.canManageSettings && onCreateUser && (
            <form
              onSubmit={handleUserSubmit}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 text-xs shadow-xs"
            >
              <div className="font-bold text-[#12333D] flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#1D7A6E]" />
                تعریف کاربر جدید در سامانه (ذخیره در دیتابیس با رمزنگاری bcrypt)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <input
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  required
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
                <input
                  value={uUsername}
                  onChange={(e) => setUUsername(e.target.value)}
                  placeholder="نام کاربری (انگلیسی)"
                  dir="ltr"
                  required
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-left"
                />
                <input
                  value={uPassword}
                  onChange={(e) => setUPassword(e.target.value)}
                  placeholder="رمز عبور اولیه"
                  dir="ltr"
                  required
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-left"
                />
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                >
                  <option value="مدیرعامل">مدیرعامل</option>
                  <option value="مدیر فنی و اکتشاف">مدیر فنی و اکتشاف</option>
                  <option value="کارشناس معادن">کارشناس معادن</option>
                  <option value="کارشناس اداری و حقوقی">کارشناس اداری و حقوقی</option>
                  <option value="مسئول مالی و بودجه">مسئول مالی و بودجه</option>
                </select>
                <input
                  value={uDept}
                  onChange={(e) => setUDept(e.target.value)}
                  placeholder="واحد سازمانی"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
                <button
                  type="submit"
                  className="bg-[#1D7A6E] hover:bg-[#166258] text-white font-semibold rounded-xl px-3 py-2 cursor-pointer"
                >
                  + ایجاد کاربر
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#12333D] text-white">
                <tr>
                  <th className="py-3 px-4">نام و سمت</th>
                  <th className="py-3 px-4">نام کاربری</th>
                  <th className="py-3 px-4">واحد سازمانی</th>
                  <th className="py-3 px-4 text-center">تأیید مرحله</th>
                  <th className="py-3 px-4 text-center">ارجاع وظایف</th>
                  <th className="py-3 px-4 text-center">ویرایش بودجه</th>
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
                    <td className="py-3 px-4 font-mono text-slate-500">{u.username || '—'}</td>
                    <td className="py-3 px-4 text-slate-600">{u.department}</td>
                    {[
                      u.permissions.canApproveStage,
                      u.permissions.canAssignTasks,
                      u.permissions.canEditBudget,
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
        </div>
      )}

      {/* Phase 3: Smart Alerts & Telegram / Bale / Email / SMS Channels */}
      {subTab === 'alerts' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-2xl border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div>
              <div className="font-bold text-sm text-[#12333D] flex items-center gap-2">
                <BellRing className="w-4 h-4 text-rose-600" />
                هشدارهای هوشمند شناسایی‌شده ({toFaDigits(alerts.length)} مورد فعال)
              </div>
              <p className="text-slate-500 mt-0.5">
                اسکن خودکار تأخیرها، سررسید قانونی مجوزها و پرونده‌های بلاتکلیف (+۱۰ روز) و ارسال به کانال‌های فعال
              </p>
            </div>
            <button
              onClick={handleDispatchNow}
              disabled={dispatching || !useBackend}
              className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {dispatching ? 'در حال ارسال هشدارها...' : 'ارسال فوری هشدارها به کانال‌های فعال'}
            </button>
          </div>

          {/* Channel Config Form */}
          <form onSubmit={handleSaveAlertConfig} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
            <div className="font-bold text-sm text-[#12333D]">تنظیمات کانال‌های ارسال اعلان واقعی (تلگرام، بله، ایمیل، پیامک)</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Telegram */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-[#12333D]">
                  <input
                    type="checkbox"
                    checked={cfg.telegramEnabled}
                    onChange={(e) => setCfg({ ...cfg, telegramEnabled: e.target.checked })}
                  />
                  ربات تلگرام (Telegram Bot API)
                </label>
                <input
                  value={cfg.telegramBotToken}
                  onChange={(e) => setCfg({ ...cfg, telegramBotToken: e.target.value })}
                  placeholder="Bot Token (مثلاً: 123456:ABC...)"
                  dir="ltr"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                />
                <input
                  value={cfg.telegramChatId}
                  onChange={(e) => setCfg({ ...cfg, telegramChatId: e.target.value })}
                  placeholder="Chat ID مدیر یا گروه شرکت"
                  dir="ltr"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                />
              </div>

              {/* Bale */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-[#12333D]">
                  <input
                    type="checkbox"
                    checked={cfg.baleEnabled}
                    onChange={(e) => setCfg({ ...cfg, baleEnabled: e.target.checked })}
                  />
                  ربات پیام‌رسان بله (Bale Bot API)
                </label>
                <input
                  value={cfg.baleBotToken}
                  onChange={(e) => setCfg({ ...cfg, baleBotToken: e.target.value })}
                  placeholder="Bale Bot Token"
                  dir="ltr"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                />
                <input
                  value={cfg.baleChatId}
                  onChange={(e) => setCfg({ ...cfg, baleChatId: e.target.value })}
                  placeholder="Bale Chat ID"
                  dir="ltr"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                />
              </div>

              {/* Email SMTP */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-[#12333D]">
                  <input
                    type="checkbox"
                    checked={cfg.emailEnabled}
                    onChange={(e) => setCfg({ ...cfg, emailEnabled: e.target.checked })}
                  />
                  ایمیل سازمانی (SMTP)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={cfg.smtpHost}
                    onChange={(e) => setCfg({ ...cfg, smtpHost: e.target.value })}
                    placeholder="SMTP Host"
                    dir="ltr"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                  />
                  <input
                    value={cfg.emailTo}
                    onChange={(e) => setCfg({ ...cfg, emailTo: e.target.value })}
                    placeholder="ایمیل گیرنده (مدیر)"
                    dir="ltr"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                  />
                </div>
              </div>

              {/* SMS */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-[#12333D]">
                  <input
                    type="checkbox"
                    checked={cfg.smsEnabled}
                    onChange={(e) => setCfg({ ...cfg, smsEnabled: e.target.checked })}
                  />
                  سامانه پیامک (کاوه‌نگار / ملی‌پیامک Webhook)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={cfg.smsWebhookUrl}
                    onChange={(e) => setCfg({ ...cfg, smsWebhookUrl: e.target.value })}
                    placeholder="Webhook URL"
                    dir="ltr"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                  />
                  <input
                    value={cfg.smsReceptor}
                    onChange={(e) => setCfg({ ...cfg, smsReceptor: e.target.value })}
                    placeholder="شماره موبایل گیرنده"
                    dir="ltr"
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-left"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-emerald-700 font-semibold">{cfgStatus}</span>
              <button
                type="submit"
                disabled={savingCfg || !currentUser.permissions.canManageSettings}
                className="bg-[#12333D] hover:bg-[#1D7A6E] disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl cursor-pointer"
              >
                {savingCfg ? 'در حال ذخیره...' : 'ذخیره تنظیمات کانال‌های هشدار'}
              </button>
            </div>
          </form>

          {/* Delivery Log Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            <div className="px-4 py-3 border-b border-slate-100 font-bold text-[#12333D]">
              تاریخچه ارسال اعلان‌ها و هشدارها ({toFaDigits(notificationLogs.length)} رکورد)
            </div>
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">زمان</th>
                  <th className="py-2.5 px-4">کانال</th>
                  <th className="py-2.5 px-4">گیرنده</th>
                  <th className="py-2.5 px-4">وضعیت ارسال</th>
                  <th className="py-2.5 px-4">متن هشدار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notificationLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      هنوز هشداری ارسال نشده است؛ روی دکمه «ارسال فوری هشدارها» کلیک کنید.
                    </td>
                  </tr>
                ) : (
                  notificationLogs.map((nl) => (
                    <tr key={nl.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 whitespace-nowrap font-mono">{nl.date} — {nl.time}</td>
                      <td className="py-2.5 px-4 font-bold text-[#12333D]">{nl.channel}</td>
                      <td className="py-2.5 px-4 font-mono">{nl.recipient}</td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                          {nl.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-md truncate">{nl.message}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Automation Rules */}
      {subTab === 'automation' && (
        <div className="space-y-3">
          <div className="bg-[#EEF6F4] border border-[#1D7A6E]/25 rounded-xl p-3.5 text-xs text-[#12333D]">
            <strong>اجرای واقعی سمت سرور:</strong> هر زمان مدیر مجاز در پرونده یک معدن دکمه «ارتقا به مرحله بعد» را
            بزند، قانون فعال متناظر روی سرور اجرا شده و وظیفه مرحله بعد به‌صورت واقعی در دیتابیس ایجاد و به مسئول ارجاع می‌شود.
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
                  rule.active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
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
              placeholder="افزودن مرحله جدید..."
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

      {/* Security & Backup */}
      {subTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#12333D] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#1D7A6E]" />
              پشتیبان‌گیری خودکار و خروجی امن اطلاعات
            </h2>
            <p className="text-slate-600 leading-relaxed">
              تمامی داده‌های سامانه به‌صورت دائمی روی دیتابیس سرور ذخیره می‌شوند و در هر لحظه می‌توانید بکاپ کامل JSON دریافت کنید.
            </p>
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
              وضعیت ماژول‌های عملیاتی ZarMine
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: 'بک‌اند FastAPI + دیتابیس + JWT', active: true },
                { name: 'آپلود واقعی فایل و دبیرخانه', active: true },
                { name: 'هشدار تلگرام / بله / ایمیل / پیامک', active: true },
                { name: 'GIS واقعی (KML / UTM / Shapefile)', active: true },
                { name: 'هوش مصنوعی + خلاصه‌ساز PDF', active: true },
                { name: 'صف آفلاین IndexedDB صحرایی', active: true },
              ].map((mod) => (
                <div
                  key={mod.name}
                  className="p-2.5 rounded-xl border bg-[#EEF6F4] border-[#1D7A6E]/30 text-[#12333D] flex items-center justify-between"
                >
                  <span className="font-medium">{mod.name}</span>
                  <span className="text-[10px] font-bold text-emerald-700">فعال</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
