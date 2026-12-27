export type OwnershipType =
  | 'دارای مجوز / تحت مالکیت'
  | 'در حال بررسی'
  | 'مورد تقاضا'
  | 'مزایده‌ای'
  | 'دارای مشکل حقوقی / معارض';

export type TaskStatus =
  | 'شروع نشده'
  | 'در حال انجام'
  | 'در انتظار پاسخ'
  | 'نیازمند تصمیم مدیریت'
  | 'در انتظار تأمین مالی'
  | 'دارای مانع'
  | 'متوقف شده'
  | 'در انتظار تأیید'
  | 'تکمیل شده';

export type Priority = 'فوری' | 'بالا' | 'متوسط' | 'عادی';

export type UserRole =
  | 'مدیرعامل'
  | 'مدیر فنی و اکتشاف'
  | 'کارشناس معادن'
  | 'کارشناس اداری و حقوقی'
  | 'مسئول مالی و بودجه';

export interface TeamMember {
  id: string;
  username?: string;
  name: string;
  role: UserRole;
  department: string;
  phone: string;
  avatarInitials: string;
  color: string;
  permissions: {
    canApproveStage: boolean;
    canEditBudget: boolean;
    canAssignTasks: boolean;
    canManageSettings: boolean;
    canViewLegal: boolean;
  };
}

export interface StageDefinition {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  color: string;
  requiredDoc: string;
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  date: string;
  text: string;
  attachmentType?: 'image' | 'file' | 'audio' | 'video';
  attachmentName?: string;
}

export interface TaskItem {
  id: string;
  mineId: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId: string;
  status: TaskStatus;
  priority: Priority;
  startDate: string; // Jalali e.g. 1405/10/01
  dueDate: string; // Internal follow-up due date
  legalDeadline?: string; // Separate legal deadline (per PDF p.4)
  progress: number; // 0-100
  subtasks: SubTask[];
  workflowStep: 1 | 2 | 3 | 4 | 5; // 1:ارجاع 2:ثبت اقدام 3:اعلام مانع 4:اعلام اتمام 5:تأیید/رد مدیر
  blockerText?: string;
  blockerOwner?: string;
  managerFeedback?: string;
  isOverdue?: boolean;
  comments: TaskComment[];
  ganttStartDay: number; // 1..30 within month for visual Gantt
  ganttDuration: number; // days
}

export interface ProjectItem {
  id: string;
  mineId: string;
  title: string;
  category: 'مجوز و قانونی' | 'اکتشاف و فنی' | 'زیرساخت و برق' | 'حقوقی و معارض' | 'تأمین مالی';
  managerId: string;
  dueDate: string;
  status: TaskStatus;
  affectsLicenseStage: boolean; // Per PDF p.4: e.g. electricity project doesn't change license stage alone
}

export interface DocumentItem {
  id: string;
  mineId: string;
  title: string;
  docType: 'نامه صادره' | 'نامه وارده' | 'مجوز رسمی' | 'نقشه فنی' | 'گزارش زمین‌شناسی' | 'استعلام';
  letterNumber: string;
  date: string;
  senderOrReceiver: string;
  uploadedBy: string;
  fileSize: string;
  status: 'معتبر' | 'در انتظار پاسخ' | 'منقضی‌شده' | 'بایگانی';
  downloadUrl?: string | null;
  originalFilename?: string | null;
}

export interface ExpenseItem {
  id: string;
  mineId: string;
  title: string;
  category: 'حقوق دولتی و مجوز' | 'حفاری و اکتشاف' | 'مشاوره و حقوقی' | 'زیرساخت و جاده' | 'اداری و پیگیری';
  amountMillionToman: number;
  date: string;
  status: 'پرداخت‌شده' | 'در انتظار تأیید' | 'تخصیص‌یافته';
  recordedBy: string;
}

export interface TimelineEvent {
  id: string;
  mineId: string;
  date: string;
  time: string;
  userName: string;
  type: 'stage' | 'task' | 'doc' | 'decision' | 'blocker' | 'expense' | 'comment';
  title: string;
  detail: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}

export interface MineFile {
  id: string;
  name: string;
  cadastreCode: string;
  province: string;
  city: string;
  mineral: string;
  ownershipType: OwnershipType;
  stageId: string;
  status: TaskStatus;
  managerId: string;
  reserveEstimate: string;
  grade: string;
  areaKm2: number;
  licenseNumber?: string;
  licenseExpiryDate?: string; // Legal deadline
  internalFollowUpDate: string; // Separate internal follow-up
  lastUpdatedDate: string;
  daysSinceLastUpdate: number;
  isDelayed: boolean;
  needsManagerDecision: boolean;
  // Explicit fields answering the 12 core management questions
  lastAction: string;
  lastActionDate: string;
  nextAction: string;
  nextActionOwnerId: string;
  nextActionDueDate: string;
  completedActionsSummary: string[];
  remainingActionsSummary: string[];
  obstacles: string;
  delayReason: string;
  managerDecisionRequest?: string;
  budgetAllocatedMillion: number;
  budgetSpentMillion: number;
  stageTasksCompleted: number; // Per PDF p.3: "3 از 5 فعالیت"
  stageTasksTotal: number;
  coordinates: [number, number]; // [lat, lng]
  polygon: [number, number][];
}

export interface MeetingItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  attendeeIds: string[];
  mineIds: string[];
  summary: string;
  resolutions: {
    id: string;
    text: string;
    assigneeId: string;
    dueDate: string;
    done: boolean;
  }[];
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerStageId: string;
  actionTaskTitle: string;
  assignToRole: UserRole;
  dueInDays: number;
  active: boolean;
  executionsCount: number;
}

export interface AuditLogItem {
  id: string;
  date: string;
  time: string;
  userName: string;
  role: UserRole;
  action: string;
  target: string;
  details: string;
}

export interface OfflineChange {
  id: string;
  timestamp: string;
  description: string;
}

export interface SmartAlertItem {
  id: string;
  mineId: string;
  mineName: string;
  category: string;
  severity: string;
  title: string;
  message: string;
}

export interface NotificationLogItem {
  id: string;
  date: string;
  time: string;
  channel: string;
  recipient: string;
  severity: string;
  message: string;
  status: string;
  errorDetail?: string | null;
}

export interface GisLayerItem {
  id: string;
  name: string;
  fileFormat: string;
  mineId?: string | null;
  uploadedBy: string;
  date: string;
  featureCount: number;
  geojson: {
    type: 'FeatureCollection';
    features: Array<{
      type: 'Feature';
      properties?: Record<string, unknown>;
      geometry: {
        type: string;
        coordinates: unknown;
      };
    }>;
  };
}

export type ActiveTab =
  | 'dashboard'
  | 'mines'
  | 'gis'
  | 'projects'
  | 'cartable'
  | 'decisions'
  | 'meetings'
  | 'reports'
  | 'ai'
  | 'settings';
