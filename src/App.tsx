import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FolderKanban,
  Gavel,
  Inbox,
  LayoutDashboard,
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
  MeetingItem,
  MineFile,
  OfflineChange,
  OwnershipType,
  ProjectItem,
  StageDefinition,
  TaskItem,
  TaskStatus,
  TimelineEvent,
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
import { downloadJsonBackup, toFaDigits } from './utils/exportUtils';
import { DashboardView } from './components/DashboardView';
import { MineDossierView } from './components/MineDossierView';
import { GISMapView } from './components/GISMapView';
import { ProjectsWorkspaceView } from './components/ProjectsWorkspaceView';
import { CartableAndDecisionsView } from './components/CartableAndDecisionsView';
import { MeetingsAndDocsView } from './components/MeetingsAndDocsView';
import { ReportsAndFinanceView } from './components/ReportsAndFinanceView';
import { AIAssistantView } from './components/AIAssistantView';
import { OrgAndSettingsView } from './components/OrgAndSettingsView';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedMineId, setSelectedMineId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [team] = useState(INITIAL_TEAM);
  const [currentUserId, setCurrentUserId] = useState(INITIAL_TEAM[0].id); // CEO by default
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

  // Offline Mode & Sync Queue (Requirement 26)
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

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const recordAction = (action: string, target: string, details: string) => {
    const nowTime = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    const entry: AuditLogItem = {
      id: `al-${Date.now()}`,
      date: '۱۴۰۵/۱۰/۰۵',
      time: nowTime,
      userName: currentUser.name,
      role: currentUser.role,
      action,
      target,
      details,
    };
    setAuditLogs((prev) => [entry, ...prev]);

    if (isOffline) {
      const qItem: OfflineChange = {
        id: `off-${Date.now()}`,
        timestamp: nowTime,
        description: `${action} — ${target}`,
      };
      setOfflineQueue((prev) => {
        const next = [qItem, ...prev];
        try {
          localStorage.setItem('zarmine_offline_queue', JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    }
  };

  const handleToggleOffline = () => {
    if (isOffline) {
      setIsOffline(false);
      if (offlineQueue.length > 0) {
        notify(`${toFaDigits(offlineQueue.length)} تغییر آفلاین با موفقیت با سرور همگام‌سازی شد.`);
        setOfflineQueue([]);
        try {
          localStorage.removeItem('zarmine_offline_queue');
        } catch {
          // ignore
        }
      } else {
        notify('اتصال اینترنت برقرار شد.');
      }
    } else {
      setIsOffline(true);
      notify('حالت آفلاین فعال شد؛ تغییرات به‌صورت محلی ذخیره و پس از اتصال همگام‌سازی می‌شوند.');
    }
  };

  const handleOpenMine = (mineId: string) => {
    setSelectedMineId(mineId);
    setActiveTab('mines');
    setMobileMenuOpen(false);
  };

  const handleUpdateMine = (mineId: string, patch: Partial<MineFile>, logAction: string) => {
    const mineName = mines.find((m) => m.id === mineId)?.name || mineId;
    setMines((prev) => prev.map((m) => (m.id === mineId ? { ...m, ...patch } : m)));
    setTimeline((prev) => [
      {
        id: `tl-${Date.now()}`,
        mineId,
        date: '۱۴۰۵/۱۰/۰۵',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        userName: currentUser.name,
        type: 'task',
        title: logAction,
        detail: patch.lastAction || 'اطلاعات پرونده به‌روزرسانی شد.',
      },
      ...prev,
    ]);
    recordAction(logAction, `پرونده ${mineName}`, patch.lastAction || 'به‌روزرسانی اطلاعات');
    notify(`پرونده ${mineName} به‌روزرسانی شد.`);
  };

  const handleAdvanceStage = (mineId: string, nextStageId: string, docTitle: string) => {
    const mine = mines.find((m) => m.id === mineId);
    const prevStageId = mine?.stageId || '';
    const nextStage = stages.find((s) => s.id === nextStageId);
    if (!mine || !nextStage) return;

    setMines((prev) =>
      prev.map((m) =>
        m.id === mineId
          ? {
              ...m,
              stageId: nextStageId,
              stageTasksCompleted: 0,
              stageTasksTotal: 4,
              lastAction: `ارتقا به مرحله ${nextStage.shortTitle} با ثبت مدرک «${docTitle}»`,
              lastActionDate: '۱۴۰۵/۱۰/۰۵',
              lastUpdatedDate: '۱۴۰۵/۱۰/۰۵',
              daysSinceLastUpdate: 0,
            }
          : m
      )
    );

    setDocuments((prev) => [
      {
        id: `d-${Date.now()}`,
        mineId,
        title: docTitle,
        docType: 'مجوز رسمی',
        letterNumber: `تأیید-${toFaDigits(Math.floor(100 + Math.random() * 899))}`,
        date: '۱۴۰۵/۱۰/۰۵',
        senderOrReceiver: 'تأیید داخلی مدیر',
        uploadedBy: currentUser.name,
        fileSize: '۲.۱ مگابایت',
        status: 'معتبر',
      },
      ...prev,
    ]);

    // Check & execute matching Workflow Automation Rule (Requirement 22!)
    const matchedRule = automationRules.find((r) => r.active && r.triggerStageId === prevStageId);
    let autoNote = '';
    if (matchedRule) {
      const targetUser = team.find((u) => u.role === matchedRule.assignToRole) || team[2];
      const mineProj = projects.find((p) => p.mineId === mineId) || projects[0];
      const autoTask: TaskItem = {
        id: `t-auto-${Date.now()}`,
        mineId,
        projectId: mineProj?.id || 'p-default',
        title: `[خودکار] ${matchedRule.actionTaskTitle} (${mine.name})`,
        description: `ایجادشده توسط قانون اتوماسیون: ${matchedRule.name}`,
        assigneeId: targetUser.id,
        status: 'شروع نشده',
        priority: 'بالا',
        startDate: '۱۴۰۵/۱۰/۰۵',
        dueDate: '۱۴۰۵/۱۰/۲۰',
        progress: 0,
        workflowStep: 1,
        ganttStartDay: 5,
        ganttDuration: matchedRule.dueInDays,
        subtasks: [],
        comments: [],
      };
      setTasks((prev) => [autoTask, ...prev]);
      setAutomationRules((prev) =>
        prev.map((r) => (r.id === matchedRule.id ? { ...r, executionsCount: r.executionsCount + 1 } : r))
      );
      autoNote = ` | اتوماسیون اجرا شد: وظیفه «${matchedRule.actionTaskTitle}» به ${targetUser.name} ارجاع گردید.`;
    }

    setTimeline((prev) => [
      {
        id: `tl-${Date.now()}`,
        mineId,
        date: '۱۴۰۵/۱۰/۰۵',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        userName: currentUser.name,
        type: 'stage',
        title: `ارتقا مرحله به «${nextStage.title}»`,
        detail: `مدرک «${docTitle}» ثبت و تأیید شد.${autoNote}`,
      },
      ...prev,
    ]);

    recordAction('ارتقا مرحله محدوده', `پرونده ${mine.name}`, `ورود به مرحله ${nextStage.title}${autoNote}`);
    notify(`محدوده ${mine.name} به مرحله «${nextStage.shortTitle}» ارتقا یافت.${autoNote}`);
  };

  const handleUpdateTaskStatus = (taskId: string, status: TaskStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              progress: status === 'تکمیل شده' ? 100 : status === 'در انتظار تأیید' ? 90 : t.progress,
              workflowStep: status === 'تکمیل شده' ? 5 : status === 'در انتظار تأیید' ? 4 : t.workflowStep,
              isOverdue: status === 'تکمیل شده' ? false : t.isOverdue,
            }
          : t
      )
    );
    if (task) {
      recordAction('تغییر وضعیت فعالیت', task.title, `وضعیت به «${status}» تغییر یافت.`);
      notify(`وضعیت «${task.title}» به «${status}» تغییر یافت.`);
    }
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
        const doneCount = nextSubs.filter((s) => s.done).length;
        const pct = nextSubs.length > 0 ? Math.round((doneCount / nextSubs.length) * 100) : t.progress;
        return { ...t, subtasks: nextSubs, progress: pct };
      })
    );
  };

  const handleApproveOrRejectTask = (taskId: string, approved: boolean, feedback: string) => {
    const task = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: approved ? 'تکمیل شده' : 'در حال انجام',
              progress: approved ? 100 : Math.min(t.progress, 70),
              workflowStep: approved ? 5 : 2,
              managerFeedback: feedback,
              isOverdue: approved ? false : t.isOverdue,
            }
          : t
      )
    );
    if (task) {
      if (approved) {
        setMines((prev) =>
          prev.map((m) =>
            m.id === task.mineId
              ? { ...m, stageTasksCompleted: Math.min(m.stageTasksTotal, m.stageTasksCompleted + 1) }
              : m
          )
        );
      }
      recordAction(
        approved ? 'تأیید نهایی مدیر' : 'برگشت فعالیت با ذکر دلیل',
        task.title,
        feedback
      );
      notify(approved ? `فعالیت «${task.title}» تأیید نهایی شد.` : `فعالیت برای اصلاح به کارشناس برگشت خورد.`);
    }
  };

  const handleResolveManagerDecision = (mineId: string, directive: string) => {
    const mine = mines.find((m) => m.id === mineId);
    setMines((prev) =>
      prev.map((m) =>
        m.id === mineId
          ? {
              ...m,
              needsManagerDecision: false,
              status: 'در حال انجام',
              lastAction: `صدور دستور مدیریت: ${directive}`,
              lastActionDate: '۱۴۰۵/۱۰/۰۵',
              lastUpdatedDate: '۱۴۰۵/۱۰/۰۵',
              daysSinceLastUpdate: 0,
              managerDecisionRequest: undefined,
            }
          : m
      )
    );
    setTimeline((prev) => [
      {
        id: `tl-${Date.now()}`,
        mineId,
        date: '۱۴۰۵/۱۰/۰۵',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        userName: currentUser.name,
        type: 'decision',
        title: 'صدور دستور و تصمیم مدیریت',
        detail: directive,
      },
      ...prev,
    ]);
    recordAction('صدور دستور مدیریت', `پرونده ${mine?.name || mineId}`, directive);
    notify(`دستور مدیریت برای پرونده ${mine?.name} ثبت و ابلاغ شد.`);
  };

  const handleAddTask = (mineId: string, projectId: string, title: string, assigneeId: string, dueDate: string) => {
    const newTask: TaskItem = {
      id: `t-${Date.now()}`,
      mineId,
      projectId,
      title,
      description: 'ارجاع‌شده از طریق سامانه ZarMine',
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
    };
    setTasks((prev) => [newTask, ...prev]);
    recordAction('ارجاع وظیفه جدید', title, `مسئول: ${team.find((u) => u.id === assigneeId)?.name} — موعد: ${dueDate}`);
    notify(`وظیفه «${title}» ثبت و به کارتابل مسئول ارجاع شد.`);
  };

  const handleAddDocument = (doc: Omit<DocumentItem, 'id'>) => {
    setDocuments((prev) => [{ ...doc, id: `d-${Date.now()}` }, ...prev]);
    recordAction('ثبت سند / مکاتبه', doc.title, `شماره ثبت: ${doc.letterNumber}`);
    notify(`سند «${doc.title}» در پرونده ثبت شد.`);
  };

  const handleAddExpense = (exp: Omit<ExpenseItem, 'id'>) => {
    setExpenses((prev) => [{ ...exp, id: `e-${Date.now()}` }, ...prev]);
    setMines((prev) =>
      prev.map((m) =>
        m.id === exp.mineId
          ? { ...m, budgetSpentMillion: m.budgetSpentMillion + exp.amountMillionToman }
          : m
      )
    );
    recordAction('ثبت هزینه مالی', exp.title, `مبلغ: ${toFaDigits(exp.amountMillionToman)} میلیون تومان`);
    notify(`هزینه «${exp.title}» ثبت و در بودجه محدوده لحاظ شد.`);
  };

  const handleAddComment = (
    mineId: string,
    text: string,
    attachmentType?: 'image' | 'file' | 'audio' | 'video',
    attachmentName?: string
  ) => {
    const typeLabel =
      attachmentType === 'audio'
        ? 'گزارش صوتی'
        : attachmentType === 'image'
        ? 'تصویر'
        : attachmentType === 'video'
        ? 'ویدئو'
        : 'فایل';
    setTimeline((prev) => [
      {
        id: `tl-${Date.now()}`,
        mineId,
        date: '۱۴۰۵/۱۰/۰۵',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        userName: currentUser.name,
        type: 'comment',
        title: attachmentName ? `گزارش با پیوست ${typeLabel} (${attachmentName})` : 'گزارش / پیام جدید کارشناس',
        detail: text,
      },
      ...prev,
    ]);
    recordAction('ثبت پیام / گزارش', mines.find((m) => m.id === mineId)?.name || mineId, text);
    notify('گزارش در خط زمانی پرونده ثبت شد.');
  };

  const handleToggleResolution = (meetingId: string, resolutionId: string) => {
    setMeetings((prev) =>
      prev.map((mt) =>
        mt.id === meetingId
          ? {
              ...mt,
              resolutions: mt.resolutions.map((r) => (r.id === resolutionId ? { ...r, done: !r.done } : r)),
            }
          : mt
      )
    );
  };

  const handleAddMeeting = (title: string, summary: string, resolutionText: string, assigneeId: string) => {
    const newMt: MeetingItem = {
      id: `mt-${Date.now()}`,
      title,
      date: '۱۴۰۵/۱۰/۰۵',
      time: '۱۱:۰۰ تا ۱۲:۰۰',
      location: 'دفتر مرکزی شرکت زر مس',
      attendeeIds: [currentUser.id, assigneeId],
      mineIds: [mines[0].id],
      summary,
      resolutions: resolutionText
        ? [
            {
              id: `res-${Date.now()}`,
              text: resolutionText,
              assigneeId,
              dueDate: '۱۴۰۵/۱۰/۱۲',
              done: false,
            },
          ]
        : [],
    };
    setMeetings((prev) => [newMt, ...prev]);
    recordAction('ثبت صورت‌جلسه', title, resolutionText || summary);
    notify(`صورت‌جلسه «${title}» ثبت شد.`);
  };

  const handleCreateNewMine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nmName.trim()) return;
    const newId = `m-${Date.now()}`;
    const lat = 31 + Math.random() * 5;
    const lng = 51 + Math.random() * 7;
    const created: MineFile = {
      id: newId,
      name: nmName.trim(),
      cadastreCode: nmCadastre.trim() || 'KD-NEW-1405',
      province: nmProvince,
      city: 'مرکزی',
      mineral: nmMineral,
      ownershipType: nmOwnership,
      stageId: stages[0].id,
      status: 'در حال انجام',
      managerId: currentUser.id,
      reserveEstimate: 'در دست برآورد اولیه',
      grade: 'نیازمند نمونه‌برداری',
      areaKm2: 12.5,
      internalFollowUpDate: '۱۴۰۵/۱۰/۱۵',
      lastUpdatedDate: '۱۴۰۵/۱۰/۰۵',
      daysSinceLastUpdate: 0,
      isDelayed: false,
      needsManagerDecision: false,
      lastAction: 'تشکیل پرونده الکترونیکی اولیه در سامانه ZarMine',
      lastActionDate: '۱۴۰۵/۱۰/۰۵',
      nextAction: 'برنامه‌ریزی بازدید صحرایی و تکمیل مدارک کاداستر',
      nextActionOwnerId: team[2].id,
      nextActionDueDate: '۱۴۰۵/۱۰/۱۵',
      completedActionsSummary: ['تشکیل پرونده الکترونیکی و ثبت کد کاداستر'],
      remainingActionsSummary: ['بازدید میدانی و نمونه‌برداری اولیه', 'ثبت درخواست رسمی'],
      obstacles: 'بدون مانع',
      delayReason: 'مطابق برنامه',
      budgetAllocatedMillion: 3000,
      budgetSpentMillion: 0,
      stageTasksCompleted: 1,
      stageTasksTotal: 4,
      coordinates: [lat, lng],
      polygon: [
        [lat + 0.04, lng - 0.05],
        [lat + 0.04, lng + 0.05],
        [lat - 0.04, lng + 0.05],
        [lat - 0.04, lng - 0.05],
      ],
    };
    setMines((prev) => [created, ...prev]);
    setProjects((prev) => [
      {
        id: `p-${Date.now()}`,
        mineId: newId,
        title: `پیگیری مراحل اخذ مجوز ${created.name}`,
        category: 'مجوز و قانونی',
        managerId: team[2].id,
        dueDate: '۱۴۰۵/۱۱/۰۱',
        status: 'در حال انجام',
        affectsLicenseStage: true,
      },
      ...prev,
    ]);
    recordAction('تشکیل پرونده محدوده جدید', created.name, `استان ${created.province} — ${created.mineral}`);
    notify(`پرونده محدوده «${created.name}» ایجاد و روی نقشه GIS ثبت شد.`);
    setNmName('');
    setShowNewMineModal(false);
    handleOpenMine(newId);
  };

  const decisionBadgeCount = mines.filter((m) => m.needsManagerDecision).length;
  const myCartableCount = tasks.filter((t) => t.assigneeId === currentUser.id && t.status !== 'تکمیل شده').length;

  const navItems: { id: ActiveTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', label: 'داشبورد مدیریتی', icon: LayoutDashboard },
    { id: 'mines', label: 'پرونده محدوده‌ها', icon: Mountain, badge: mines.length },
    { id: 'gis', label: 'نقشه GIS معادن', icon: MapPin },
    { id: 'projects', label: 'پروژه‌ها (کانبان / گانت)', icon: FolderKanban },
    { id: 'cartable', label: 'کارتابل شخصی', icon: Inbox, badge: myCartableCount },
    { id: 'decisions', label: 'نیازمند تصمیم مدیر', icon: Gavel, badge: decisionBadgeCount },
    { id: 'meetings', label: 'جلسات و مکاتبات', icon: BookOpen },
    { id: 'reports', label: 'گزارش‌ها و بودجه', icon: BarChart3 },
    { id: 'ai', label: 'دستیار هوشمند AI', icon: Sparkles },
    { id: 'settings', label: 'سازمان، اتوماسیون و امنیت', icon: Settings },
  ];

  const selectedMine = mines.find((m) => m.id === selectedMineId) || mines[0];

  return (
    <div className="min-h-screen flex bg-[#F4F7F6] text-slate-800">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 right-0 z-50 h-screen w-64 bg-[#12333D] text-white flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#C97A3D] flex items-center justify-center font-extrabold text-sm shadow-sm">
                ZM
              </div>
              <div>
                <div className="font-extrabold text-base tracking-tight">ZarMine</div>
                <div className="text-[10px] text-emerald-300">زر مس کانسار کیمیا</div>
              </div>
            </div>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#1D7A6E] text-white shadow-xs font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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

        <div className="p-4 border-t border-white/10 text-[11px] text-slate-300 space-y-1">
          <div className="font-semibold text-white">نسخه نمایشی تعاملی (Prototype)</div>
          <div>الگوبرداری از Landfolio • PX4 • LandTracker</div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs">
              <div className="font-bold text-[#12333D]">سامانه جامع مدیریت محدوده‌های معدنی زر مس</div>
              <div className="text-[11px] text-slate-500">امروز: شنبه ۵ دی ۱۴۰۵ (تقویم شمسی)</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Offline Mode & Sync Toggle (Requirement 26) */}
            <button
              onClick={handleToggleOffline}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                isOffline
                  ? 'bg-orange-50 text-orange-800 border-orange-300'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
              title="تست حالت آفلاین و صف همگام‌سازی خودکار"
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {isOffline ? (
                <span>آفلاین (صف همگام‌سازی: {toFaDigits(offlineQueue.length)})</span>
              ) : (
                <span>آنلاین • همگام</span>
              )}
              {isOffline && <RefreshCw className="w-3 h-3 mr-0.5" />}
            </button>

            {/* Role Switcher (Requirement 6: RBAC live test) */}
            <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-xl text-xs">
              <UserCheck className="w-3.5 h-3.5 text-[#1D7A6E]" />
              <span className="text-slate-500 hidden sm:inline">نقش فعال:</span>
              <select
                value={currentUserId}
                onChange={(e) => {
                  setCurrentUserId(e.target.value);
                  const u = team.find((x) => x.id === e.target.value);
                  if (u) notify(`نمای سامانه به کاربر «${u.name} (${u.role})» تغییر کرد.`);
                }}
                className="bg-transparent font-bold text-[#12333D] focus:outline-none cursor-pointer"
              >
                {team.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-orange-600 text-white text-xs px-4 py-2 flex items-center justify-between">
            <span>
              شما در حالت آفلاین هستید. تمامی گزارش‌ها و تغییرات شما به‌صورت امن روی دستگاه ذخیره می‌شوند و پس از
              اتصال مجدد همگام‌سازی خواهند شد.
            </span>
            <button
              onClick={handleToggleOffline}
              className="bg-white text-orange-700 font-bold px-3 py-1 rounded-lg cursor-pointer shrink-0 mr-2"
            >
              اتصال مجدد و همگام‌سازی
            </button>
          </div>
        )}

        {/* Main Workspace */}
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
            <GISMapView mines={mines} stages={stages} team={team} onSelectMine={handleOpenMine} />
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
            <ReportsAndFinanceView
              mines={mines}
              tasks={tasks}
              expenses={expenses}
              stages={stages}
              team={team}
            />
          )}

          {activeTab === 'ai' && (
            <AIAssistantView
              mines={mines}
              tasks={tasks}
              stages={stages}
              team={team}
              onSelectMine={handleOpenMine}
            />
          )}

          {activeTab === 'settings' && (
            <OrgAndSettingsView
              team={team}
              stages={stages}
              automationRules={automationRules}
              auditLogs={auditLogs}
              onToggleAutomation={(id) =>
                setAutomationRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)))
              }
              onAddStage={(title, shortTitle, requiredDoc) => {
                setStages((prev) => [
                  ...prev,
                  {
                    id: `stage-${Date.now()}`,
                    order: prev.length + 1,
                    title,
                    shortTitle,
                    description: 'مرحله سفارشی اضافه‌شده توسط مدیریت',
                    color: '#12333D',
                    requiredDoc,
                  },
                ]);
                notify(`مرحله جدید «${title}» به چرخه معدنی اضافه شد.`);
              }}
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
              <button
                type="button"
                onClick={() => setShowNewMineModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1D7A6E] text-white font-semibold cursor-pointer"
              >
                تشکیل پرونده و ثبت روی نقشه
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#12333D] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg border border-emerald-500/40 max-w-md">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
