import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FolderKanban,
  Gavel,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Mountain,
  RefreshCw,
  Settings,
  Sparkles,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActiveTab,
  AuditLogItem,
  AutomationRule,
  DocumentItem,
  ExpenseItem,
  GisLayerItem,
  MeetingItem,
  MineFile,
  NotificationLogItem,
  OfflineChange,
  OwnershipType,
  ProjectItem,
  SmartAlertItem,
  StageDefinition,
  TaskItem,
  TaskStatus,
  TeamMember,
  TimelineEvent,
  UserRole,
} from './types/zarmine';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_AUTOMATION_RULES,
  INITIAL_DOCUMENTS,
  INITIAL_EXPENSES,
  INITIAL_MEETINGS,
  INITIAL_MINES,
  INITIAL_PROJECTS,
  INITIAL_STAGES,
  INITIAL_TASKS,
  INITIAL_TEAM,
  INITIAL_TIMELINE,
} from './data/mockData';
import { apiRequest, getAuthToken, setAuthToken } from './utils/apiClient';
import { downloadJsonBackup, toFaDigits } from './utils/exportUtils';
import { idbClear, idbEnqueue, idbGetAll } from './utils/offlineDb';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { MineDossierView } from './components/MineDossierView';
import { GISMapView } from './components/GISMapView';
import { ProjectsWorkspaceView } from './components/ProjectsWorkspaceView';
import { CartableAndDecisionsView } from './components/CartableAndDecisionsView';
import { MeetingsAndDocsView } from './components/MeetingsAndDocsView';
import { ReportsAndFinanceView } from './components/ReportsAndFinanceView';
import { AIAssistantView } from './components/AIAssistantView';
import { OrgAndSettingsView } from './components/OrgAndSettingsView';

interface BootstrapPayload {
  currentUser: TeamMember;
  team: TeamMember[];
  stages: StageDefinition[];
  mines: MineFile[];
  projects: ProjectItem[];
  tasks: TaskItem[];
  documents: DocumentItem[];
  expenses: ExpenseItem[];
  timeline: TimelineEvent[];
  meetings: MeetingItem[];
  automationRules: AutomationRule[];
  auditLogs: AuditLogItem[];
  gisLayers: GisLayerItem[];
  alerts: SmartAlertItem[];
  notificationLogs: NotificationLogItem[];
}

export function App() {
  // Backend & Auth State
  const [authChecked, setAuthChecked] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedMineId, setSelectedMineId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [team, setTeam] = useState<TeamMember[]>(INITIAL_TEAM);
  const [currentUserId, setCurrentUserId] = useState(INITIAL_TEAM[0].id);
  const currentUser = team.find((u) => u.id === currentUserId) || team[0];

  const [stages, setStages] = useState<StageDefinition[]>(INITIAL_STAGES);
  const [mines, setMines] = useState<MineFile[]>(INITIAL_MINES);
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [expenses, setExpenses] = useState<ExpenseItem[]>(INITIAL_EXPENSES);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(INITIAL_TIMELINE);
  const [meetings, setMeetings] = useState<MeetingItem[]>(INITIAL_MEETINGS);
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>(INITIAL_AUTOMATION_RULES);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [gisLayers, setGisLayers] = useState<GisLayerItem[]>([]);
  const [alerts, setAlerts] = useState<SmartAlertItem[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLogItem[]>([]);

  // Real IndexedDB Offline Sync Queue (Phase 4)
  const [isOffline, setIsOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineChange[]>([]);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);

  // New Mine Modal
  const [showNewMineModal, setShowNewMineModal] = useState(false);
  const [nmName, setNmName] = useState('');
  const [nmCadastre, setNmCadastre] = useState('KD-41-50210');
  const [nmProvince, setNmProvince] = useState('کرمان');
  const [nmMineral, setNmMineral] = useState('مس و طلا');
  const [nmOwnership, setNmOwnership] = useState<OwnershipType>('مورد تقاضا');

  const notify = (msg: string) => setToast(msg);

  const loadBootstrap = useCallback(async () => {
    const data = await apiRequest<BootstrapPayload>('/api/bootstrap');
    setTeam(data.team);
    setCurrentUserId(data.currentUser.id);
    setStages(data.stages);
    setMines(data.mines);
    setProjects(data.projects);
    setTasks(data.tasks);
    setDocuments(data.documents);
    setExpenses(data.expenses);
    setTimeline(data.timeline);
    setMeetings(data.meetings);
    setAutomationRules(data.automationRules);
    setAuditLogs(data.auditLogs);
    setGisLayers(data.gisLayers || []);
    setAlerts(data.alerts || []);
    setNotificationLogs(data.notificationLogs || []);
  }, []);

  // Check backend health & existing JWT session on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error('no backend');
        if (!active) return;
        setBackendAvailable(true);
        const token = getAuthToken();
        if (token) {
          try {
            await loadBootstrap();
            if (!active) return;
            setUseBackend(true);
            setIsAuthenticated(true);
          } catch {
            setAuthToken(null);
          }
        }
      } catch {
        if (!active) return;
        setBackendAvailable(false);
      } finally {
        if (active) setAuthChecked(true);
      }

      const queued = await idbGetAll();
      if (active && queued.length > 0) {
        setOfflineQueue(queued.map((q) => ({ id: q.id, timestamp: q.timestamp, description: q.description })));
      }
    })();
    return () => {
      active = false;
    };
  }, [loadBootstrap]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleLoginSuccess = async (user: TeamMember) => {
    setUseBackend(true);
    setCurrentUserId(user.id);
    try {
      await loadBootstrap();
      setIsAuthenticated(true);
      notify(`خوش آمدید، ${user.name} (${user.role})`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setIsAuthenticated(false);
    setUseBackend(false);
    notify('از حساب کاربری خارج شدید.');
  };

  // Helper to either call real API or queue into IndexedDB when offline
  const mutateOrQueue = async (
    endpoint: string,
    method: 'POST' | 'PATCH' | 'PUT',
    body: unknown,
    description: string
  ): Promise<boolean> => {
    if (!useBackend) return true;
    const nowTime = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    if (isOffline) {
      const qId = `off-${Date.now()}`;
      await idbEnqueue({ id: qId, timestamp: nowTime, description, endpoint, method, body });
      setOfflineQueue((prev) => [{ id: qId, timestamp: nowTime, description }, ...prev]);
      return true;
    }
    try {
      await apiRequest(endpoint, { method, body });
      await loadBootstrap();
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در ثبت اطلاعات روی سرور');
      return false;
    }
  };

  const handleToggleOffline = async () => {
    if (isOffline) {
      setIsOffline(false);
      const queued = await idbGetAll();
      if (queued.length > 0 && useBackend) {
        let synced = 0;
        for (const item of queued) {
          try {
            await apiRequest(item.endpoint, { method: item.method, body: item.body });
            synced += 1;
          } catch {
            // continue syncing remaining items
          }
        }
        await idbClear();
        setOfflineQueue([]);
        await loadBootstrap();
        notify(`${toFaDigits(synced)} تغییر ذخیره شده در IndexedDB با موفقیت با سرور همگام‌سازی شد.`);
      } else {
        setOfflineQueue([]);
        notify('اتصال اینترنت برقرار شد.');
      }
    } else {
      setIsOffline(true);
      notify('حالت آفلاین (IndexedDB) فعال شد؛ تغییرات روی دستگاه ذخیره و پس از اتصال ارسال می‌شوند.');
    }
  };

  const handleOpenMine = (mineId: string) => {
    setSelectedMineId(mineId);
    setActiveTab('mines');
    setMobileMenuOpen(false);
  };

  const handleUpdateMine = async (mineId: string, patch: Partial<MineFile>, logAction: string) => {
    const mineName = mines.find((m) => m.id === mineId)?.name || mineId;
    setMines((prev) => prev.map((m) => (m.id === mineId ? { ...m, ...patch } : m)));
    const ok = await mutateOrQueue(
      `/api/mines/${mineId}`,
      'PATCH',
      {
        lastAction: patch.lastAction,
        nextAction: patch.nextAction,
        obstacles: patch.obstacles,
        delayReason: patch.delayReason,
        status: patch.status,
        logAction,
      },
      `${logAction} — ${mineName}`
    );
    if (ok) notify(`پرونده ${mineName} به‌روزرسانی شد.`);
  };

  const handleAdvanceStage = async (mineId: string, nextStageId: string, docTitle: string) => {
    const mine = mines.find((m) => m.id === mineId);
    const nextStage = stages.find((s) => s.id === nextStageId);
    if (!mine || !nextStage) return;

    if (useBackend && !isOffline) {
      try {
        const res = await apiRequest<{ automationNote?: string }>(`/api/mines/${mineId}/advance-stage`, {
          method: 'POST',
          body: { nextStageId, docTitle },
        });
        await loadBootstrap();
        notify(`محدوده ${mine.name} به مرحله «${nextStage.shortTitle}» ارتقا یافت.${res.automationNote || ''}`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'دسترسی ارتقا مرحله توسط سرور رد شد.');
      }
      return;
    }

    setMines((prev) =>
      prev.map((m) =>
        m.id === mineId
          ? { ...m, stageId: nextStageId, stageTasksCompleted: 0, stageTasksTotal: 4, lastAction: `ارتقا به ${nextStage.shortTitle}` }
          : m
      )
    );
    await mutateOrQueue(`/api/mines/${mineId}/advance-stage`, 'POST', { nextStageId, docTitle }, `ارتقا مرحله ${mine.name}`);
    notify(`محدوده ${mine.name} به مرحله «${nextStage.shortTitle}» ارتقا یافت.`);
  };

  const handleUpdateTaskStatus = async (taskId: string, status: TaskStatus) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, status, progress: status === 'تکمیل شده' ? 100 : status === 'در انتظار تأیید' ? 90 : t.progress }
          : t
      )
    );
    const ok = await mutateOrQueue(`/api/tasks/${taskId}/status`, 'PATCH', { status }, `تغییر وضعیت ${targetTask?.title || taskId}`);
    if (ok) notify(`وضعیت فعالیت به «${status}» تغییر کرد.`);
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const subs = t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
        const doneCount = subs.filter((s) => s.done).length;
        return { ...t, subtasks: subs, progress: Math.round((doneCount / Math.max(subs.length, 1)) * 100) };
      })
    );
    await mutateOrQueue(`/api/tasks/${taskId}/subtasks/${subtaskId}/toggle`, 'POST', {}, 'تغییر زیرفعالیت');
  };

  const handleApproveOrRejectTask = async (taskId: string, approved: boolean, feedback: string) => {
    const ok = await mutateOrQueue(
      `/api/tasks/${taskId}/review`,
      'POST',
      { approved, feedback },
      approved ? 'تأیید نهایی فعالیت' : 'برگشت فعالیت'
    );
    if (ok) {
      if (!useBackend || isOffline) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, status: approved ? 'تکمیل شده' : 'در حال انجام', progress: approved ? 100 : 70, managerFeedback: feedback }
              : t
          )
        );
      }
      notify(approved ? 'فعالیت توسط مدیر تأیید نهایی شد.' : 'فعالیت با ذکر دلیل برگشت داده شد.');
    }
  };

  const handleResolveManagerDecision = async (mineId: string, directive: string) => {
    const mine = mines.find((m) => m.id === mineId);
    const ok = await mutateOrQueue(`/api/mines/${mineId}/decision`, 'POST', { directive }, `تصمیم مدیریت — ${mine?.name || mineId}`);
    if (ok) {
      if (!useBackend || isOffline) {
        setMines((prev) =>
          prev.map((m) => (m.id === mineId ? { ...m, needsManagerDecision: false, status: 'در حال انجام', managerDecisionRequest: undefined } : m))
        );
      }
      notify(`تصمیم مدیریت برای محدوده ${mine?.name || ''} ثبت شد.`);
    }
  };

  const handleAddTask = async (mineId: string, projectId: string, title: string, assigneeId: string, dueDate: string) => {
    const ok = await mutateOrQueue('/api/tasks', 'POST', { mineId, projectId, title, assigneeId, dueDate }, `ارجاع وظیفه: ${title}`);
    if (ok) {
      if (!useBackend || isOffline) {
        setTasks((prev) => [
          {
            id: `t-${Date.now()}`,
            mineId,
            projectId,
            title,
            description: 'ثبت‌شده در سامانه',
            assigneeId,
            status: 'شروع نشده',
            priority: 'بالا',
            startDate: '۱۴۰۵/۱۰/۰۵',
            dueDate,
            progress: 0,
            workflowStep: 1,
            ganttStartDay: 5,
            ganttDuration: 10,
            subtasks: [],
            comments: [],
          },
          ...prev,
        ]);
      }
      notify(`فعالیت «${title}» ثبت و ارجاع شد.`);
    }
  };

  const handleAddDocument = async (doc: Omit<DocumentItem, 'id'>, file?: File | null) => {
    if (useBackend && !isOffline) {
      try {
        const fd = new FormData();
        fd.append('mineId', doc.mineId);
        fd.append('title', doc.title);
        fd.append('docType', doc.docType);
        fd.append('letterNumber', doc.letterNumber);
        fd.append('senderOrReceiver', doc.senderOrReceiver);
        if (file) fd.append('file', file);
        await apiRequest('/api/documents', { method: 'POST', body: fd, isFormData: true });
        await loadBootstrap();
        notify(`سند «${doc.title}» با موفقیت روی سرور آپلود و ذخیره شد.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'خطا در آپلود سند');
      }
      return;
    }
    setDocuments((prev) => [{ ...doc, id: `d-${Date.now()}` }, ...prev]);
    notify(`سند «${doc.title}» ثبت شد.`);
  };

  const handleAddExpense = async (exp: Omit<ExpenseItem, 'id'>) => {
    const ok = await mutateOrQueue(
      '/api/expenses',
      'POST',
      {
        mineId: exp.mineId,
        title: exp.title,
        category: exp.category,
        amountMillionToman: exp.amountMillionToman,
      },
      `ثبت هزینه: ${exp.title}`
    );
    if (ok) {
      if (!useBackend || isOffline) {
        setExpenses((prev) => [{ ...exp, id: `e-${Date.now()}` }, ...prev]);
      }
      notify(`هزینه «${exp.title}» ثبت شد.`);
    }
  };

  const handleAddComment = async (
    mineId: string,
    text: string,
    _attachmentType?: 'image' | 'file' | 'audio' | 'video',
    _attachmentName?: string,
    file?: File | null
  ) => {
    if (useBackend && !isOffline) {
      try {
        const fd = new FormData();
        fd.append('text', text);
        if (file) fd.append('file', file);
        await apiRequest(`/api/mines/${mineId}/timeline`, { method: 'POST', body: fd, isFormData: true });
        await loadBootstrap();
        notify('گزارش و پیوست در خط زمانی سرور ثبت شد.');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'خطا در ثبت گزارش');
      }
      return;
    }
    setTimeline((prev) => [
      {
        id: `tl-${Date.now()}`,
        mineId,
        date: '۱۴۰۵/۱۰/۰۵',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        userName: currentUser.name,
        type: 'comment',
        title: 'گزارش کارشناس',
        detail: text,
      },
      ...prev,
    ]);
    notify('گزارش در خط زمانی ثبت شد.');
  };

  const handleToggleResolution = async (meetingId: string, resId: string) => {
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === meetingId
          ? { ...m, resolutions: m.resolutions.map((r) => (r.id === resId ? { ...r, done: !r.done } : r)) }
          : m
      )
    );
    await mutateOrQueue(`/api/meetings/${meetingId}/resolutions/${resId}/toggle`, 'POST', {}, 'تغییر وضعیت مصوبه');
  };

  const handleAddMeeting = async (title: string, summary: string, resolutionText: string, assigneeId: string) => {
    const ok = await mutateOrQueue('/api/meetings', 'POST', { title, summary, resolutionText, assigneeId }, `ثبت جلسه: ${title}`);
    if (ok) notify(`صورت‌جلسه «${title}» ذخیره شد.`);
  };

  const handleCreateNewMine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nmName.trim()) return;
    const ok = await mutateOrQueue(
      '/api/mines',
      'POST',
      {
        name: nmName.trim(),
        cadastreCode: nmCadastre.trim() || 'KD-NEW-1405',
        province: nmProvince.trim() || 'کرمان',
        mineral: nmMineral.trim() || 'مس',
        ownershipType: nmOwnership,
      },
      `تشکیل پرونده ${nmName.trim()}`
    );
    if (ok) {
      setShowNewMineModal(false);
      setNmName('');
      notify(`پرونده محدوده «${nmName.trim()}» در دیتابیس ثبت شد.`);
    }
  };

  const handleUploadGisFile = async (file: File, name: string, utmZone: number) => {
    if (!useBackend) {
      notify('بارگذاری فایل GIS نیازمند اتصال به بک‌اند است.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', name);
      fd.append('utmZone', String(utmZone));
      const layer = await apiRequest<GisLayerItem>('/api/gis/upload', { method: 'POST', body: fd, isFormData: true });
      setGisLayers((prev) => [layer, ...prev]);
      notify(`لایه GIS «${layer.name}» (${layer.fileFormat}) با ${toFaDigits(layer.featureCount)} عارضه روی نقشه اضافه شد.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در پردازش فایل GIS');
    }
  };

  const handleCreateUser = async (payload: {
    username: string;
    password: string;
    name: string;
    role: UserRole;
    department: string;
    phone: string;
  }) => {
    const ok = await mutateOrQueue('/api/users', 'POST', payload, `ایجاد کاربر ${payload.name}`);
    if (ok) notify(`کاربر «${payload.name}» با رمزنگاری امن ایجاد شد.`);
  };

  const handleDispatchAlerts = async () => {
    if (!useBackend) return;
    try {
      const res = await apiRequest<{ logs: NotificationLogItem[] }>('/api/alerts/dispatch', {
        method: 'POST',
        body: {},
      });
      await loadBootstrap();
      notify(`${toFaDigits(res.logs.length)} اعلان هوشمند به کانال‌های فعال ارسال و ثبت شد.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در ارسال هشدارها');
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0D2229] flex items-center justify-center text-white text-sm" dir="rtl">
        در حال بارگذاری سامانه ZarMine...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginView
        backendAvailable={backendAvailable}
        onLoginSuccess={handleLoginSuccess}
        onEnterDemoMode={() => {
          setUseBackend(false);
          setIsAuthenticated(true);
        }}
      />
    );
  }

  const selectedMine = mines.find((m) => m.id === selectedMineId) || mines[0];
  const pendingDecisionsCount =
    mines.filter((m) => m.needsManagerDecision).length + tasks.filter((t) => t.status === 'در انتظار تأیید').length;
  const myOpenTasksCount = tasks.filter((t) => t.assigneeId === currentUser.id && t.status !== 'تکمیل شده').length;

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: 'داشبورد مدیریتی', icon: LayoutDashboard },
    { id: 'mines', label: 'پرونده محدوده‌ها', icon: Mountain, badge: mines.length },
    { id: 'gis', label: 'نقشه GIS محدوده‌ها', icon: MapPin },
    { id: 'projects', label: 'پروژه‌ها، کانبان و گانت', icon: FolderKanban },
    { id: 'cartable', label: 'کارتابل شخصی', icon: Inbox, badge: myOpenTasksCount },
    { id: 'decisions', label: 'نیازمند تصمیم مدیریت', icon: Gavel, badge: pendingDecisionsCount },
    { id: 'meetings', label: 'جلسات و مکاتبات', icon: BookOpen },
    { id: 'reports', label: 'گزارش‌ها و مالی', icon: BarChart3 },
    { id: 'ai', label: 'دستیار هوشمند AI', icon: Sparkles },
    { id: 'settings', label: 'سازمان، هشدار و امنیت', icon: Settings, badge: alerts.length || undefined },
  ];

  return (
    <div className="min-h-screen flex bg-[#F4F6F8] text-slate-800" dir="rtl">
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Right Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 right-0 h-screen w-64 bg-[#0D2229] text-white flex flex-col justify-between z-50 transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C97A3D] to-[#1D7A6E] flex items-center justify-center font-black text-base shadow">
                ز
              </div>
              <div>
                <div className="font-extrabold text-sm tracking-tight">ZarMine</div>
                <div className="text-[10px] text-emerald-300">زر مس کانسار کیمیا</div>
              </div>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-slate-300 p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'mines' && !selectedMineId && mines[0]) {
                      setSelectedMineId(mines[0].id);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active ? 'bg-[#1D7A6E] text-white shadow-xs' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.id === 'decisions'
                          ? 'bg-amber-400 text-slate-900'
                          : active
                            ? 'bg-white/20 text-white'
                            : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {toFaDigits(item.badge)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 border-t border-white/10 bg-black/20 text-[11px] space-y-1">
          <div className="flex items-center justify-between text-slate-300">
            <span>اتصال سرور:</span>
            <span className="font-semibold text-emerald-300">{useBackend ? 'بک‌اند واقعی (JWT)' : 'حالت نمایشی'}</span>
          </div>
          <div className="text-slate-400">فاز ۲، ۳ و ۴ فعال و یکپارچه</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-700">
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs">
              <div className="font-bold text-[#12333D]">سامانه جامع مدیریت محدوده‌های معدنی زر مس</div>
              <div className="text-[11px] text-slate-500">امروز: شنبه ۵ دی ۱۴۰۵ (تقویم شمسی)</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleToggleOffline}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                isOffline
                  ? 'bg-orange-50 text-orange-800 border-orange-300'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
              title="حالت آفلاین واقعی (IndexedDB) و همگام‌سازی خودکار"
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {isOffline ? (
                <span>آفلاین (IndexedDB: {toFaDigits(offlineQueue.length)})</span>
              ) : (
                <span>آنلاین • همگام</span>
              )}
              {isOffline && <RefreshCw className="w-3 h-3 mr-0.5" />}
            </button>

            <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl text-xs">
              <UserCheck className="w-3.5 h-3.5 text-[#1D7A6E]" />
              {useBackend ? (
                <span className="font-bold text-[#12333D]">
                  {currentUser.name} ({currentUser.role})
                </span>
              ) : (
                <select
                  value={currentUserId}
                  onChange={(e) => setCurrentUserId(e.target.value)}
                  className="bg-transparent font-bold text-[#12333D] focus:outline-none cursor-pointer"
                >
                  {team.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl cursor-pointer"
              title="خروج از حساب کاربری"
            >
              <LogOut className="w-3.5 h-3.5" />
              خروج
            </button>
          </div>
        </header>

        {isOffline && (
          <div className="bg-orange-600 text-white text-xs px-4 py-2 flex items-center justify-between">
            <span>
              حالت آفلاین صحرایی (IndexedDB) فعال است؛ تغییرات شما روی دستگاه ذخیره و پس از اتصال به سرور ارسال می‌شوند.
            </span>
            <button
              onClick={handleToggleOffline}
              className="bg-white text-orange-700 font-bold px-3 py-1 rounded-lg cursor-pointer shrink-0 mr-2"
            >
              اتصال مجدد و همگام‌سازی
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              mines={mines}
              tasks={tasks}
              stages={stages}
              team={team}
              currentUser={currentUser}
              onSelectMine={handleOpenMine}
              onNavigate={setActiveTab}
              onOpenNewMineModal={() => setShowNewMineModal(true)}
              onQuickApproveDecision={handleResolveManagerDecision}
            />
          )}

          {activeTab === 'mines' && selectedMine && (
            <MineDossierView
              mine={selectedMine}
              allMines={mines}
              stages={stages}
              team={team}
              currentUser={currentUser}
              projects={projects.filter((p) => p.mineId === selectedMine.id)}
              tasks={tasks.filter((t) => t.mineId === selectedMine.id)}
              documents={documents.filter((d) => d.mineId === selectedMine.id)}
              expenses={expenses.filter((e) => e.mineId === selectedMine.id)}
              timeline={timeline.filter((tl) => tl.mineId === selectedMine.id)}
              onBack={() => setActiveTab('dashboard')}
              onSelectMine={(id) => setSelectedMineId(id)}
              onUpdateMine={handleUpdateMine}
              onAdvanceStage={handleAdvanceStage}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onToggleSubtask={handleToggleSubtask}
              onApproveOrRejectTask={handleApproveOrRejectTask}
              onAddTask={handleAddTask}
              onAddDocument={handleAddDocument}
              onAddExpense={handleAddExpense}
              onAddComment={handleAddComment}
            />
          )}

          {activeTab === 'gis' && (
            <GISMapView
              mines={mines}
              stages={stages}
              team={team}
              gisLayers={gisLayers}
              onSelectMine={handleOpenMine}
              onUploadGisFile={handleUploadGisFile}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsWorkspaceView
              mines={mines}
              projects={projects}
              tasks={tasks}
              team={team}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onAddTask={handleAddTask}
              onSelectMine={handleOpenMine}
            />
          )}

          {(activeTab === 'cartable' || activeTab === 'decisions') && (
            <CartableAndDecisionsView
              mode={activeTab}
              mines={mines}
              tasks={tasks}
              team={team}
              currentUser={currentUser}
              onSelectMine={handleOpenMine}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onApproveOrRejectTask={handleApproveOrRejectTask}
              onResolveManagerDecision={handleResolveManagerDecision}
            />
          )}

          {activeTab === 'meetings' && (
            <MeetingsAndDocsView
              meetings={meetings}
              documents={documents}
              mines={mines}
              team={team}
              onToggleResolution={handleToggleResolution}
              onAddMeeting={handleAddMeeting}
              onSelectMine={handleOpenMine}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsAndFinanceView mines={mines} tasks={tasks} expenses={expenses} stages={stages} team={team} />
          )}

          {activeTab === 'ai' && (
            <AIAssistantView
              mines={mines}
              tasks={tasks}
              stages={stages}
              team={team}
              useBackend={useBackend}
              onSelectMine={handleOpenMine}
            />
          )}

          {activeTab === 'settings' && (
            <OrgAndSettingsView
              team={team}
              currentUser={currentUser}
              stages={stages}
              automationRules={automationRules}
              auditLogs={auditLogs}
              alerts={alerts}
              notificationLogs={notificationLogs}
              useBackend={useBackend}
              onToggleAutomation={async (id) => {
                setAutomationRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
                await mutateOrQueue(`/api/automation/${id}/toggle`, 'POST', {}, 'تغییر وضعیت قانون اتوماسیون');
              }}
              onAddStage={async (title, shortTitle, requiredDoc) => {
                const ok = await mutateOrQueue('/api/stages', 'POST', { title, shortTitle, requiredDoc }, `افزودن مرحله ${title}`);
                if (ok) notify(`مرحله جدید «${title}» اضافه شد.`);
              }}
              onCreateUser={handleCreateUser}
              onDispatchAlerts={handleDispatchAlerts}
              onDownloadBackup={() => {
                downloadJsonBackup({ mines, projects, tasks, documents, expenses, meetings, auditLogs });
                notify('فایل پشتیبان کامل JSON با موفقیت دانلود شد.');
              }}
            />
          )}
        </main>
      </div>

      {/* New Mine Registration Modal */}
      {showNewMineModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateNewMine} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <h3 className="font-bold text-base text-[#12333D]">تشکیل پرونده محدوده معدنی جدید</h3>
            <div>
              <label className="block text-slate-600 font-medium mb-1">نام محدوده</label>
              <input
                value={nmName}
                onChange={(e) => setNmName(e.target.value)}
                required
                placeholder="مثلاً: دره‌زرد یا قلعه‌زر..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-600 font-medium mb-1">کد کاداستر</label>
                <input
                  value={nmCadastre}
                  onChange={(e) => setNmCadastre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">استان</label>
                <input
                  value={nmProvince}
                  onChange={(e) => setNmProvince(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-600 font-medium mb-1">نوع ماده معدنی</label>
                <input
                  value={nmMineral}
                  onChange={(e) => setNmMineral(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">وضعیت مالکیتی</label>
                <select
                  value={nmOwnership}
                  onChange={(e) => setNmOwnership(e.target.value as OwnershipType)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                >
                  <option value="دارای مجوز / تحت مالکیت">دارای مجوز / تحت مالکیت</option>
                  <option value="مورد تقاضا">مورد تقاضا</option>
                  <option value="مزایده‌ای">مزایده‌ای</option>
                  <option value="در حال بررسی">در حال بررسی</option>
                  <option value="دارای مشکل حقوقی / معارض">دارای مشکل حقوقی / معارض</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewMineModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer">
                انصراف
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1D7A6E] text-white font-semibold cursor-pointer">
                تشکیل پرونده و ثبت در دیتابیس
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#12333D] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg border border-emerald-500/40 max-w-md">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
