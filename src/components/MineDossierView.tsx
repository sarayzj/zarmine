import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileText,
  FolderKanban,
  Gavel,
  History,
  Image,
  MessageSquare,
  Mic,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  Upload,
  Video,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  DocumentItem,
  ExpenseItem,
  MineFile,
  ProjectItem,
  StageDefinition,
  TaskItem,
  TaskStatus,
  TeamMember,
  TimelineEvent,
} from '../types/zarmine';
import { ALL_TASK_STATUSES } from '../data/mockData';
import { formatToman, toFaDigits } from '../utils/exportUtils';
import { OwnershipBadge, PriorityBadge, StatusBadge } from './StatusBadge';

interface MineDossierViewProps {
  mine: MineFile;
  allMines: MineFile[];
  stages: StageDefinition[];
  team: TeamMember[];
  currentUser: TeamMember;
  projects: ProjectItem[];
  tasks: TaskItem[];
  documents: DocumentItem[];
  expenses: ExpenseItem[];
  timeline: TimelineEvent[];
  onBack: () => void;
  onSelectMine: (mineId: string) => void;
  onUpdateMine: (mineId: string, patch: Partial<MineFile>, logAction: string) => void;
  onAdvanceStage: (mineId: string, nextStageId: string, docTitle: string) => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onApproveOrRejectTask: (taskId: string, approved: boolean, feedback: string) => void;
  onAddTask: (mineId: string, projectId: string, title: string, assigneeId: string, dueDate: string) => void;
  onAddDocument: (doc: Omit<DocumentItem, 'id'>, file?: File | null) => void;
  onAddExpense: (exp: Omit<ExpenseItem, 'id'>) => void;
  onAddComment: (
    mineId: string,
    text: string,
    attachmentType?: 'image' | 'file' | 'audio' | 'video',
    attachmentName?: string,
    file?: File | null
  ) => void;
}

export const MineDossierView: React.FC<MineDossierViewProps> = ({
  mine,
  allMines,
  stages,
  team,
  currentUser,
  projects,
  tasks,
  documents,
  expenses,
  timeline,
  onBack,
  onSelectMine,
  onUpdateMine,
  onAdvanceStage,
  onUpdateTaskStatus,
  onToggleSubtask,
  onApproveOrRejectTask,
  onAddTask,
  onAddDocument,
  onAddExpense,
  onAddComment,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'projects' | 'specs' | 'docs' | 'finance' | 'timeline'>('overview');
  const [editingStatus, setEditingStatus] = useState(false);
  const [editLastAction, setEditLastAction] = useState(mine.lastAction);
  const [editNextAction, setEditNextAction] = useState(mine.nextAction);
  const [editObstacles, setEditObstacles] = useState(mine.obstacles);
  const [editDelayReason, setEditDelayReason] = useState(mine.delayReason);

  // Stage upgrade modal
  const [showStageModal, setShowStageModal] = useState(false);
  const [stageDocName, setStageDocName] = useState('');

  // New task inline form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProject, setNewTaskProject] = useState(projects[0]?.id || '');
  const [newTaskAssignee, setNewTaskAssignee] = useState(team[2]?.id || team[0].id);
  const [newTaskDue, setNewTaskDue] = useState('۱۴۰۵/۱۰/۱۵');

  // Reject feedback modal
  const [rejectingTaskId, setRejectingTaskId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // New document form
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<DocumentItem['docType']>('نامه صادره');
  const [docLetterNum, setDocLetterNum] = useState('زم-۱۴۰۵/');
  const [docParty] = useState('اداره کل صمت استان');
  const [docFile, setDocFile] = useState<File | null>(null);

  // New expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseItem['category']>('حقوق دولتی و مجوز');
  const [expAmount, setExpAmount] = useState('');

  // Comment & media form
  const [commentText, setCommentText] = useState('');
  const [attachType, setAttachType] = useState<'image' | 'file' | 'audio' | 'video' | undefined>(undefined);
  const [attachName, setAttachName] = useState('');
  const [commentFile, setCommentFile] = useState<File | null>(null);

  const currentStage = stages.find((s) => s.id === mine.stageId) || stages[0];
  const nextStage = stages.find((s) => s.order === currentStage.order + 1);
  const getUser = (id: string) => team.find((u) => u.id === id);

  const stagePct = Math.round((mine.stageTasksCompleted / Math.max(mine.stageTasksTotal, 1)) * 100);
  const budgetPct = Math.min(100, Math.round((mine.budgetSpentMillion / Math.max(mine.budgetAllocatedMillion, 1)) * 100));

  const handleSaveQuickEdit = () => {
    onUpdateMine(
      mine.id,
      {
        lastAction: editLastAction,
        lastActionDate: '۱۴۰۵/۱۰/۰۵',
        nextAction: editNextAction,
        obstacles: editObstacles,
        delayReason: editDelayReason,
        lastUpdatedDate: '۱۴۰۵/۱۰/۰۵',
        daysSinceLastUpdate: 0,
      },
      'به‌روزرسانی آخرین اقدام، اقدام بعدی و موانع پرونده'
    );
    setEditingStatus(false);
  };

  const handleConfirmStageAdvance = () => {
    if (!nextStage) return;
    onAdvanceStage(mine.id, nextStage.id, stageDocName.trim() || nextStage.requiredDoc);
    setShowStageModal(false);
    setStageDocName('');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask(mine.id, newTaskProject || projects[0]?.id || 'p-default', newTaskTitle.trim(), newTaskAssignee, newTaskDue);
    setNewTaskTitle('');
  };

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    onAddDocument(
      {
        mineId: mine.id,
        title: docTitle.trim(),
        docType,
        letterNumber: docLetterNum.trim() || 'ثبت-۱۴۰۵',
        date: '۱۴۰۵/۱۰/۰۵',
        senderOrReceiver: docParty.trim() || 'داخلی',
        uploadedBy: currentUser.name,
        fileSize: docFile ? `${Math.max(1, Math.round(docFile.size / 1024))} کیلوبایت` : 'ثبت متنی',
        status: 'معتبر',
      },
      docFile
    );
    setDocTitle('');
    setDocFile(null);
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expTitle.trim() || !num || num <= 0) return;
    onAddExpense({
      mineId: mine.id,
      title: expTitle.trim(),
      category: expCategory,
      amountMillionToman: num,
      date: '۱۴۰۵/۱۰/۰۵',
      status: 'پرداخت‌شده',
      recordedBy: currentUser.name,
    });
    setExpTitle('');
    setExpAmount('');
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() && !attachName && !commentFile) return;
    onAddComment(
      mine.id,
      commentText.trim() || `پیوست ${commentFile?.name || attachName}`,
      attachType,
      commentFile?.name || attachName || undefined,
      commentFile
    );
    setCommentText('');
    setAttachType(undefined);
    setAttachName('');
    setCommentFile(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Back + Quick Mine Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#12333D] bg-white px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به داشبورد محدوده‌ها
        </button>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {allMines.map((m) => (
            <button
              key={m.id}
              onClick={() => onSelectMine(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                m.id === mine.id
                  ? 'bg-[#12333D] text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Mine Header Banner (PDF Page 3: Cadastre, Province, Mineral, Ownership, Main Owner, Last Update) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-[#12333D]">پرونده الکترونیکی محدوده {mine.name}</h1>
              <StatusBadge status={mine.status} />
              <OwnershipBadge type={mine.ownershipType} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
              <span>
                <strong>کد کاداستر:</strong> <span className="font-mono">{mine.cadastreCode}</span>
              </span>
              <span>
                <strong>موقعیت:</strong> استان {mine.province}، {mine.city}
              </span>
              <span>
                <strong>ماده معدنی:</strong> {mine.mineral}
              </span>
              <span>
                <strong>مسئول اصلی پرونده:</strong> {getUser(mine.managerId)?.name}
              </span>
              <span>
                <strong>آخرین به‌روزرسانی:</strong> {mine.lastUpdatedDate}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {nextStage && (
              <button
                onClick={() => setShowStageModal(true)}
                className="inline-flex items-center gap-1.5 bg-[#1D7A6E] hover:bg-[#166258] text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                ارتقا به مرحله «{nextStage.shortTitle}»
              </button>
            )}
            <button
              onClick={() => {
                setEditLastAction(mine.lastAction);
                setEditNextAction(mine.nextAction);
                setEditObstacles(mine.obstacles);
                setEditDelayReason(mine.delayReason);
                setEditingStatus(!editingStatus);
                setActiveSubTab('overview');
              }}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              به‌روزرسانی وضعیت
            </button>
          </div>
        </div>

        {/* 8-Stage Customizable Mining Stepper */}
        <div className="mt-5 pt-4 border-t border-slate-100 overflow-x-auto">
          <div className="flex items-center min-w-[740px] justify-between gap-1">
            {stages.map((st, idx) => {
              const isCompleted = st.order < currentStage.order;
              const isCurrent = st.id === currentStage.id;
              return (
                <React.Fragment key={st.id}>
                  <div className="flex flex-col items-center text-center flex-1">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-[#12333D] text-white ring-4 ring-[#1D7A6E]/20'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4" /> : toFaDigits(st.order)}
                    </div>
                    <span
                      className={`text-[11px] mt-1.5 font-medium ${
                        isCurrent ? 'text-[#12333D] font-bold' : isCompleted ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {st.shortTitle}
                    </span>
                  </div>
                  {idx < stages.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 -mt-5 rounded ${
                        isCompleted ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-xs">
        {[
          { id: 'overview', label: 'پاسخ ۱۲ سؤال مدیریت', icon: ClipboardList },
          { id: 'projects', label: `پروژه‌ها و فعالیت‌ها (${toFaDigits(tasks.length)})`, icon: FolderKanban },
          { id: 'specs', label: 'مشخصات فنی و مجوزها', icon: ShieldCheck },
          { id: 'docs', label: `مکاتبات و مستندات (${toFaDigits(documents.length)})`, icon: FileText },
          { id: 'finance', label: `هزینه‌ها و بودجه (${toFaDigits(expenses.length)})`, icon: Wallet },
          { id: 'timeline', label: 'خط زمانی و گفت‌وگو', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeSubTab === tab.id
                  ? 'bg-[#12333D] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: The 12 Core Management Questions */}
      {activeSubTab === 'overview' && (
        <div className="space-y-4">
          {editingStatus && (
            <div className="bg-[#EEF6F4] border border-[#1D7A6E]/30 rounded-2xl p-4 space-y-3">
              <div className="font-bold text-sm text-[#12333D]">به‌روزرسانی سریع وضعیت پرونده {mine.name}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">آخرین اقدام انجام‌شده</label>
                  <input
                    value={editLastAction}
                    onChange={(e) => setEditLastAction(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">اقدام بعدی</label>
                  <input
                    value={editNextAction}
                    onChange={(e) => setEditNextAction(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">مشکلات و موانع فعلی</label>
                  <input
                    value={editObstacles}
                    onChange={(e) => setEditObstacles(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">علت تأخیر (در صورت وجود)</label>
                  <input
                    value={editDelayReason}
                    onChange={(e) => setEditDelayReason(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveQuickEdit}
                  className="bg-[#1D7A6E] text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-[#166258] cursor-pointer"
                >
                  ذخیره تغییرات در پرونده و تاریخچه
                </button>
                <button
                  onClick={() => setEditingStatus(false)}
                  className="bg-white text-slate-600 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#12333D]">پاسخ شفاف ۱۲ سؤال کلیدی مدیریت</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تمام اطلاعات مورد نیاز مدیرعامل و مدیران بدون نیاز به تماس تلفنی یا پیگیری حضوری
                </p>
              </div>
              <span className="text-xs bg-[#EEF6F4] text-[#1D7A6E] font-bold px-3 py-1 rounded-full">
                پیشرفت مرحله: {toFaDigits(mine.stageTasksCompleted)} از {toFaDigits(mine.stageTasksTotal)} فعالیت ({toFaDigits(stagePct)}٪)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۱. محدوده در چه مرحله‌ای قرار دارد؟</div>
                <div className="font-bold text-sm text-[#12333D] mt-1">{currentStage.title}</div>
                <div className="text-slate-500 mt-1">{currentStage.description}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۲. تاکنون چه اقداماتی انجام شده است؟</div>
                <ul className="mt-1.5 space-y-1 text-slate-700 list-disc list-inside">
                  {mine.completedActionsSummary.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۳. آخرین اقدام چه بوده و در چه تاریخی؟</div>
                <div className="font-bold text-slate-800 mt-1">{mine.lastAction}</div>
                <div className="text-[#1D7A6E] font-semibold mt-1">تاریخ: {mine.lastActionDate}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۴. چه اقداماتی باقی مانده است؟</div>
                <ul className="mt-1.5 space-y-1 text-slate-700 list-disc list-inside">
                  {mine.remainingActionsSummary.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-[#EEF6F4]/70 border border-[#1D7A6E]/25">
                <div className="text-[#1D7A6E] font-semibold">۵. اقدام بعدی چیست؟</div>
                <div className="font-bold text-sm text-[#12333D] mt-1">{mine.nextAction}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۶ و ۷. مسئول انجام و مهلت آن؟</div>
                <div className="font-bold text-slate-800 mt-1">
                  مسئول: {getUser(mine.nextActionOwnerId)?.name} ({getUser(mine.nextActionOwnerId)?.role})
                </div>
                <div className={`mt-1 font-semibold ${mine.isDelayed ? 'text-rose-600' : 'text-slate-700'}`}>
                  موعد پیگیری داخلی: {mine.nextActionDueDate}
                </div>
                {mine.licenseExpiryDate && (
                  <div className="text-slate-500 mt-0.5">مهلت قانونی مجوز: {mine.licenseExpiryDate}</div>
                )}
              </div>

              <div className={`p-3.5 rounded-xl border ${mine.isDelayed ? 'bg-rose-50/70 border-rose-200' : 'bg-slate-50 border-slate-100'}`}>
                <div className="text-slate-500 font-medium">۸. چه مشکلات و موانعی وجود دارد؟</div>
                <div className={`font-semibold mt-1 ${mine.isDelayed ? 'text-rose-800' : 'text-slate-800'}`}>
                  {mine.obstacles || 'مانع فعالی ثبت نشده است.'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۹. علت تأخیر چیست؟</div>
                <div className="font-semibold text-slate-800 mt-1">{mine.delayReason || 'بدون تأخیر'}</div>
              </div>

              <div className={`p-3.5 rounded-xl border ${mine.needsManagerDecision ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-100'}`}>
                <div className="text-slate-500 font-medium flex items-center gap-1">
                  <Gavel className="w-3.5 h-3.5 text-amber-700" />
                  ۱۰. چه مواردی نیازمند تصمیم مدیریت است؟
                </div>
                <div className="font-semibold text-amber-950 mt-1">
                  {mine.managerDecisionRequest || 'در حال حاضر موردی منتظر تصمیم مدیریت نیست.'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-500 font-medium">۱۱. تاکنون چه میزان هزینه شده است؟</div>
                <div className="font-bold text-sm text-[#12333D] mt-1">{formatToman(mine.budgetSpentMillion)}</div>
                <div className="text-slate-500 mt-0.5">
                  از بودجه مصوب {formatToman(mine.budgetAllocatedMillion)} ({toFaDigits(budgetPct)}٪ مصرف‌شده)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 md:col-span-2">
                <div className="text-slate-500 font-medium">۱۲. میزان پیشرفت واقعی پروژه چقدر است؟</div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="font-bold text-[#12333D]">
                    {toFaDigits(mine.stageTasksCompleted)} از {toFaDigits(mine.stageTasksTotal)} فعالیت تأییدشده در مرحله «{currentStage.shortTitle}»
                  </span>
                  <span className="font-bold text-[#1D7A6E]">{toFaDigits(stagePct)}٪</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-[#1D7A6E] rounded-full" style={{ width: `${stagePct}%` }} />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  قاعده نمایش پیشرفت: درصد فوق صرفاً پیشرفت مرحله فعلی است و تغییر مرحله اصلی تنها با بارگذاری مدرک معتبر و تأیید مدیر مجاز انجام می‌شود.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Multi-Project & 5-Step Workflow Tasks */}
      {activeSubTab === 'projects' && (
        <div className="space-y-4">
          {/* Projects Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {projects.map((p) => (
              <div key={p.id} className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-[#12333D]">{p.title}</div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                  <span>دسته: {p.category}</span>
                  <span>مسئول: {getUser(p.managerId)?.name}</span>
                  <span>موعد: {p.dueDate}</span>
                </div>
                <div className="mt-2 text-[11px]">
                  {p.affectsLicenseStage ? (
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">مرتبط با مرحله مجوز معدن</span>
                  ) : (
                    <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      پروژه مستقل (تکمیل آن به‌تنهایی مرحله مجوز را تغییر نمی‌دهد)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add New Task Form */}
          <form
            onSubmit={handleCreateTask}
            className="bg-white rounded-xl p-4 border border-slate-200/80 flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
          >
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="عنوان فعالیت جدید برای ارجاع به کارشناس..."
              className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1D7A6E]/30"
            />
            <select
              value={newTaskProject}
              onChange={(e) => setNewTaskProject(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <select
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2"
            >
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
            <input
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              className="w-28 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-center"
              placeholder="۱۴۰۵/۱۰/۱۵"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 bg-[#12333D] hover:bg-[#1D7A6E] text-white text-xs font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ارجاع فعالیت
            </button>
          </form>

          {/* Task Cards with 5-Step Workflow & Subtasks */}
          <div className="space-y-3">
            {tasks.map((task) => {
              const assignee = getUser(task.assigneeId);
              const proj = projects.find((p) => p.id === task.projectId);
              return (
                <div key={task.id} className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-[#12333D]">{task.title}</h3>
                        <PriorityBadge priority={task.priority} />
                        {task.isOverdue && (
                          <span className="text-[11px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded font-semibold">
                            دارای تأخیر
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        پروژه: {proj?.title} • مسئول: {assignee?.name} • موعد داخلی: {task.dueDate}
                        {task.legalDeadline ? ` • مهلت قانونی: ${task.legalDeadline}` : ''}
                      </div>
                    </div>

                    <select
                      value={task.status}
                      onChange={(e) => onUpdateTaskStatus(task.id, e.target.value as TaskStatus)}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium"
                    >
                      {ALL_TASK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 5-step workflow indicator (PDF p.4) */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] bg-slate-50 p-2 rounded-lg">
                    <span className="text-slate-500 font-semibold ml-1">گردش کار ۵ گامی:</span>
                    {['۱. ارجاع', '۲. ثبت اقدام', '۳. پایش/مانع', '۴. اعلام اتمام', '۵. تأیید مدیر'].map((lbl, idx) => (
                      <span
                        key={lbl}
                        className={`px-2 py-0.5 rounded ${
                          task.workflowStep >= idx + 1
                            ? 'bg-[#1D7A6E] text-white font-medium'
                            : 'bg-slate-200/70 text-slate-500'
                        }`}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>

                  {task.blockerText && (
                    <div className="text-xs bg-rose-50 border border-rose-200 text-rose-800 p-2.5 rounded-lg flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <div>
                        <strong>مانع ثبت‌شده:</strong> {task.blockerText}
                        {task.blockerOwner && <span className="mr-2 text-rose-600">(مسئول رفع: {task.blockerOwner})</span>}
                      </div>
                    </div>
                  )}

                  {task.managerFeedback && (
                    <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 p-2.5 rounded-lg">
                      <strong>نظر/بازخورد مدیر:</strong> {task.managerFeedback}
                    </div>
                  )}

                  {task.subtasks.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-semibold text-slate-500">زیرفعالیت‌ها (چک‌لیست):</div>
                      {task.subtasks.map((st) => (
                        <label
                          key={st.id}
                          className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:text-[#12333D]"
                        >
                          <input
                            type="checkbox"
                            checked={st.done}
                            onChange={() => onToggleSubtask(task.id, st.id)}
                            className="rounded accent-[#1D7A6E]"
                          />
                          <span className={st.done ? 'line-through text-slate-400' : ''}>{st.title}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* Manager Approve / Reject controls */}
                  {(task.status === 'در انتظار تأیید' || task.status === 'نیازمند تصمیم مدیریت') &&
                    currentUser.permissions.canApproveStage && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => onApproveOrRejectTask(task.id, true, 'تأیید نهایی شد.')}
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          تأیید نهایی مدیر
                        </button>
                        <button
                          onClick={() => {
                            setRejectingTaskId(task.id);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          برگشت با ذکر دلیل
                        </button>
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Technical Specs & Legal vs Internal Deadlines */}
      {activeSubTab === 'specs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-[#12333D] border-b border-slate-100 pb-2">
              مشخصات فنی، زمین‌شناسی و کاداستر
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">کد کاداستر</div>
                <div className="font-bold font-mono text-sm text-[#12333D] mt-0.5">{mine.cadastreCode}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">مساحت محدوده</div>
                <div className="font-bold text-sm text-[#12333D] mt-0.5">{toFaDigits(mine.areaKm2)} کیلومتر مربع</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">نوع ماده معدنی</div>
                <div className="font-bold text-sm text-[#12333D] mt-0.5">{mine.mineral}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">مختصات مرکزی (WGS84)</div>
                <div className="font-bold font-mono text-slate-800 mt-0.5">
                  {mine.coordinates[0].toFixed(3)}N, {mine.coordinates[1].toFixed(3)}E
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl col-span-2">
                <div className="text-slate-500">برآورد ذخیره</div>
                <div className="font-bold text-sm text-[#12333D] mt-0.5">{mine.reserveEstimate}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl col-span-2">
                <div className="text-slate-500">عیار متوسط</div>
                <div className="font-bold text-sm text-[#12333D] mt-0.5">{mine.grade}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-[#12333D] border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-[#C97A3D]" />
              اطلاعات مجوز و تفکیک مهلت قانونی از موعد داخلی
            </h3>
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-950 leading-relaxed">
              <strong>قاعده کلیدی سامانه (الگوبرداری از Landfolio):</strong> مهلت قانونی درج‌شده روی مجوز یا ابلاغیه صمت
              به‌صورت مستقل ثبت می‌شود؛ تمدید موعد پیگیری داخلی توسط کارشناسان هرگز تاریخ مهلت قانونی را تغییر نمی‌دهد.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">شماره مجوز / پرونده</div>
                <div className="font-bold text-sm text-[#12333D] mt-0.5">{mine.licenseNumber || 'در حال اخذ'}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-slate-500">نوع رابطه مالکیتی</div>
                <div className="mt-1">
                  <OwnershipBadge type={mine.ownershipType} />
                </div>
              </div>
              <div className="p-3 bg-rose-50/60 border border-rose-200 rounded-xl">
                <div className="text-rose-700 font-semibold">مهلت قانونی مجوز / ابلاغیه</div>
                <div className="font-extrabold text-sm text-rose-800 mt-1">
                  {mine.licenseExpiryDate || 'ثبت نشده'}
                </div>
              </div>
              <div className="p-3 bg-sky-50/60 border border-sky-200 rounded-xl">
                <div className="text-sky-700 font-semibold">موعد پیگیری داخلی تیم</div>
                <div className="font-extrabold text-sm text-sky-800 mt-1">{mine.internalFollowUpDate}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Correspondence & Documents */}
      {activeSubTab === 'docs' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateDoc}
            className="bg-white rounded-xl p-4 border border-slate-200/80 grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs"
          >
            <input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="عنوان نامه، مجوز، نقشه یا گزارش فنی..."
              className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentItem['docType'])}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option value="نامه صادره">نامه صادره</option>
              <option value="نامه وارده">نامه وارده</option>
              <option value="مجوز رسمی">مجوز رسمی</option>
              <option value="نقشه فنی">نقشه فنی</option>
              <option value="گزارش زمین‌شناسی">گزارش زمین‌شناسی</option>
              <option value="استعلام">استعلام</option>
            </select>
            <input
              value={docLetterNum}
              onChange={(e) => setDocLetterNum(e.target.value)}
              placeholder="شماره نامه / ثبت"
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <input
              type="file"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="md:col-span-4 text-xs file:ml-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-800 file:font-semibold"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 bg-[#1D7A6E] hover:bg-[#166258] text-white font-semibold px-3 py-2 rounded-lg transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              ثبت و آپلود سند
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">عنوان سند / نامه</th>
                  <th className="py-3 px-4">نوع</th>
                  <th className="py-3 px-4">شماره ثبت</th>
                  <th className="py-3 px-4">مخاطب / فرستنده</th>
                  <th className="py-3 px-4">تاریخ و ثبت‌کننده</th>
                  <th className="py-3 px-4">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#12333D]">
                      <div>{d.title}</div>
                      {d.downloadUrl && (
                        <a
                          href={d.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-[#1D7A6E] hover:underline"
                        >
                          دانلود فایل پیوست ({d.originalFilename || d.fileSize})
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{d.docType}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{d.letterNumber}</td>
                    <td className="py-3 px-4 text-slate-600">{d.senderOrReceiver}</td>
                    <td className="py-3 px-4 text-slate-500">
                      {d.date} • {d.uploadedBy}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Finance & Budget */}
      {activeSubTab === 'finance' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">مجموع هزینه‌کرد ثبت‌شده</div>
                <div className="text-2xl font-extrabold text-[#12333D] mt-1">{formatToman(mine.budgetSpentMillion)}</div>
              </div>
              <div className="text-left">
                <div className="text-xs text-slate-500">بودجه مصوب کل محدوده</div>
                <div className="text-lg font-bold text-[#1D7A6E] mt-1">{formatToman(mine.budgetAllocatedMillion)}</div>
              </div>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-[#1D7A6E] rounded-full" style={{ width: `${budgetPct}%` }} />
            </div>
            <div className="text-xs text-slate-500 mt-1.5">
              {toFaDigits(budgetPct)}٪ از بودجه مصوب مصرف شده • مانده قابل تخصیص:{' '}
              {formatToman(Math.max(0, mine.budgetAllocatedMillion - mine.budgetSpentMillion))}
            </div>
          </div>

          <form
            onSubmit={handleCreateExpense}
            className="bg-white rounded-xl p-4 border border-slate-200/80 grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="شرح هزینه یا سرمایه‌گذاری..."
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value as ExpenseItem['category'])}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2"
            >
              <option value="حقوق دولتی و مجوز">حقوق دولتی و مجوز</option>
              <option value="حفاری و اکتشاف">حفاری و اکتشاف</option>
              <option value="مشاوره و حقوقی">مشاوره و حقوقی</option>
              <option value="زیرساخت و جاده">زیرساخت و جاده</option>
              <option value="اداری و پیگیری">اداری و پیگیری</option>
            </select>
            <input
              type="number"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="مبلغ (میلیون تومان)"
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
            <button
              type="submit"
              className="bg-[#12333D] hover:bg-[#1D7A6E] text-white font-semibold px-3 py-2 rounded-lg transition cursor-pointer"
            >
              ثبت هزینه در پرونده
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">شرح هزینه</th>
                  <th className="py-3 px-4">سرفصل</th>
                  <th className="py-3 px-4">مبلغ</th>
                  <th className="py-3 px-4">تاریخ</th>
                  <th className="py-3 px-4">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#12333D]">{e.title}</td>
                    <td className="py-3 px-4 text-slate-600">{e.category}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{formatToman(e.amountMillionToman)}</td>
                    <td className="py-3 px-4 text-slate-500">{e.date}</td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">{e.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: Full Timeline + Rich Media Chat (Text / Image / File / Video / Voice) */}
      {activeSubTab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-sm text-[#12333D] mb-4 flex items-center gap-2">
              <History className="w-4 h-4 text-[#1D7A6E]" />
              خط زمانی کامل اتفاقات و اقدامات محدوده {mine.name}
            </h3>
            <div className="relative pr-5 border-r-2 border-slate-200 space-y-5">
              {timeline.map((ev) => (
                <div key={ev.id} className="relative">
                  <span className="w-3 h-3 rounded-full bg-[#1D7A6E] ring-4 ring-white absolute -right-[27px] top-1" />
                  <div className="text-[11px] text-slate-400">
                    {ev.date} • ساعت {ev.time} • توسط <strong className="text-slate-600">{ev.userName}</strong>
                  </div>
                  <div className="font-bold text-xs text-[#12333D] mt-0.5">{ev.title}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ev.detail}</p>
                  {ev.attachmentUrl && (
                    <a
                      href={ev.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-1.5 text-[11px] font-semibold text-[#1D7A6E] hover:underline"
                    >
                      مشاهده / دانلود پیوست ({ev.attachmentName || 'فایل'})
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-[#12333D] mb-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#C97A3D]" />
                ارسال پیام، گزارش میدانی، فایل و صوت
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                کارکنان و کارشناسان صحرایی می‌توانند متن، تصویر، فایل PDF، فیلم بازدید یا گزارش صوتی ثبت کنند.
              </p>

              <form onSubmit={handleSendComment} className="space-y-3">
                <textarea
                  rows={4}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="گزارش آخرین پیگیری یا توضیح برای تیم بنویسید..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1D7A6E]/30"
                />

                <input
                  type="file"
                  accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.xlsx,.kml,.zip"
                  onChange={(e) => setCommentFile(e.target.files?.[0] || null)}
                  className="w-full text-[11px] file:ml-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 file:font-semibold"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachType('image');
                      setAttachName('تصویر-بازدید-میدانی.jpg');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Image className="w-3.5 h-3.5 text-sky-600" />
                    پیوست تصویر
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachType('file');
                      setAttachName('مستند-پیگیری-جدید.pdf');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                    پیوست فایل
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachType('audio');
                      setAttachName('گزارش-صوتی-کارشناس-۰۱:۲۵.mp3');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 text-rose-600" />
                    گزارش صوتی
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachType('video');
                      setAttachName('ویدئو-کارگاه-حفاری.mp4');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5 text-purple-600" />
                    فیلم بازدید
                  </button>
                </div>

                {attachName && (
                  <div className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-lg flex items-center justify-between">
                    <span>پیوست آماده ارسال: {attachName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachType(undefined);
                        setAttachName('');
                      }}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#12333D] hover:bg-[#1D7A6E] text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  ثبت در خط زمانی پرونده
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Stage Advance Modal (Requires Document + Triggers Automation Rule!) */}
      {showStageModal && nextStage && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4">
            <h3 className="font-bold text-base text-[#12333D]">
              ارتقا مرحله پرونده «{mine.name}» به «{nextStage.title}»
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              مطابق قاعده Landfolio در طرح زر مس، تغییر مرحله پرونده تنها با ثبت مستند معتبر و تأیید مسئول مجاز انجام
              می‌شود. پس از تأیید، فرایند خودکار (Automation) وظایف مرحله بعد را به‌صورت خودکار ایجاد و ارجاع می‌دهد.
            </p>
            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                عنوان مدرک الزامی ({nextStage.requiredDoc})
              </label>
              <input
                value={stageDocName}
                onChange={(e) => setStageDocName(e.target.value)}
                placeholder={nextStage.requiredDoc}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowStageModal(false)}
                className="text-xs px-4 py-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmStageAdvance}
                className="text-xs px-4 py-2 rounded-xl bg-[#1D7A6E] hover:bg-[#166258] text-white font-semibold cursor-pointer"
              >
                تأیید و اجرای خودکار مرحله بعد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal (PDF p.4: Manager writes return reason) */}
      {rejectingTaskId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3">
            <h3 className="font-bold text-sm text-rose-800">برگشت فعالیت با ذکر دلیل</h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="دلیل برگشت یا نقص مدرک را بنویسید تا به کارتابل کارشناس بازگردد..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setRejectingTaskId(null)}
                className="text-xs px-3 py-2 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={() => {
                  onApproveOrRejectTask(
                    rejectingTaskId,
                    false,
                    rejectReason.trim() || 'نیازمند تکمیل مستندات پیش از تأیید نهایی'
                  );
                  setRejectingTaskId(null);
                }}
                className="text-xs px-4 py-2 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
              >
                ثبت برگشت
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
