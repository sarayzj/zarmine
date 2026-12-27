import os
import random
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.orm import Session

from alerts_service import (
    dispatch_notification_text,
    get_or_create_notification_config,
    scan_smart_alerts,
)
from auth import (
    create_access_token,
    get_current_user,
    hash_password,
    require_permission,
    verify_password,
)
from database import Base, SessionLocal, engine, get_db
from gis_ai_service import call_llm_or_fallback, extract_pdf_text, parse_gis_file
from models import (
    AuditLogModel,
    AutomationRuleModel,
    DocumentModel,
    ExpenseModel,
    GisLayerModel,
    MeetingModel,
    MineModel,
    NotificationLogModel,
    ProjectModel,
    StageModel,
    TaskModel,
    TimelineEventModel,
    UserModel,
)
from seed import seed_database
from serializers import (
    serialize_audit,
    serialize_automation,
    serialize_document,
    serialize_expense,
    serialize_meeting,
    serialize_mine,
    serialize_project,
    serialize_stage,
    serialize_task,
    serialize_timeline,
    serialize_user,
)

BASE_DIR = Path(__file__).resolve().parent
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
DIST_DIR = BASE_DIR.parent / "dist"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(title="ZarMine API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _now_time() -> str:
    return datetime.now().strftime("%H:%M")


def _today_fa() -> str:
    return "۱۴۰۵/۱۰/۰۵"


def _add_audit(db: Session, user: UserModel, action: str, target: str, details: str) -> AuditLogModel:
    entry = AuditLogModel(
        id=f"al-{uuid.uuid4().hex[:10]}",
        date=_today_fa(),
        time=_now_time(),
        user_name=user.name,
        role=user.role,
        action=action,
        target=target,
        details=details,
    )
    db.add(entry)
    return entry


# ----------------- SCHEMAS -----------------
class LoginRequest(BaseModel):
    username: str
    password: str


class CreateUserRequest(BaseModel):
    username: str
    password: str
    name: str
    role: str
    department: str = "واحد فنی"
    phone: str = ""


class CreateMineRequest(BaseModel):
    name: str
    cadastreCode: str
    province: str
    city: str = "مرکزی"
    mineral: str
    ownershipType: str


class UpdateMineRequest(BaseModel):
    lastAction: Optional[str] = None
    nextAction: Optional[str] = None
    obstacles: Optional[str] = None
    delayReason: Optional[str] = None
    status: Optional[str] = None
    logAction: Optional[str] = "به‌روزرسانی پرونده"


class AdvanceStageRequest(BaseModel):
    nextStageId: str
    docTitle: str


class DecisionRequest(BaseModel):
    directive: str


class CreateTaskRequest(BaseModel):
    mineId: str
    projectId: str
    title: str
    assigneeId: str
    dueDate: str
    priority: str = "بالا"


class UpdateTaskStatusRequest(BaseModel):
    status: str


class ApproveTaskRequest(BaseModel):
    approved: bool
    feedback: str = ""


class CreateExpenseRequest(BaseModel):
    mineId: str
    title: str
    category: str
    amountMillionToman: float


class CreateMeetingRequest(BaseModel):
    title: str
    summary: str
    resolutionText: str = ""
    assigneeId: str


class CreateStageRequest(BaseModel):
    title: str
    shortTitle: str
    requiredDoc: str = "مستند تأیید مرحله"


class NotificationConfigUpdate(BaseModel):
    telegramEnabled: bool = False
    telegramBotToken: str = ""
    telegramChatId: str = ""
    baleEnabled: bool = False
    baleBotToken: str = ""
    baleChatId: str = ""
    emailEnabled: bool = False
    smtpHost: str = ""
    smtpPort: int = 587
    smtpUser: str = ""
    smtpPassword: str = ""
    emailTo: str = ""
    smsEnabled: bool = False
    smsWebhookUrl: str = ""
    smsApiKey: str = ""
    smsReceptor: str = ""
    stagnantDaysThreshold: int = 10
    reminderDaysBefore: int = 1
    escalateDaysOverdue: int = 3


class DispatchAlertsRequest(BaseModel):
    channels: Optional[List[str]] = None
    customMessage: Optional[str] = None


class AIChatRequest(BaseModel):
    question: str
    apiKey: Optional[str] = None


# ----------------- HEALTH & AUTH -----------------
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "ZarMine Backend MVP", "db": "connected"}


@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.username == body.username.strip().lower()).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="نام کاربری یا رمز عبور اشتباه است.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="حساب کاربری شما غیرفعال شده است.")
    token = create_access_token(user.id, user.username, user.role)
    _add_audit(db, user, "ورود به سامانه", "احراز هویت", f"ورود موفق با نام کاربری {user.username}")
    db.commit()
    return {"accessToken": token, "tokenType": "bearer", "user": serialize_user(user)}


@app.get("/api/auth/me")
def get_me(current_user: UserModel = Depends(get_current_user)):
    return {"user": serialize_user(current_user)}


# ----------------- BOOTSTRAP (ALL STATE) -----------------
@app.get("/api/bootstrap")
def bootstrap(current_user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    users = [serialize_user(u) for u in db.query(UserModel).all()]
    stages = [serialize_stage(s) for s in db.query(StageModel).order_by(StageModel.order.asc()).all()]
    mines = [serialize_mine(m) for m in db.query(MineModel).all()]
    projects = [serialize_project(p) for p in db.query(ProjectModel).all()]
    tasks = [serialize_task(t) for t in db.query(TaskModel).all()]
    documents = [serialize_document(d) for d in db.query(DocumentModel).all()]
    expenses = [serialize_expense(e) for e in db.query(ExpenseModel).all()]
    timeline = [serialize_timeline(tl) for tl in db.query(TimelineEventModel).all()]
    meetings = [serialize_meeting(mt) for mt in db.query(MeetingModel).all()]
    automation_rules = [serialize_automation(r) for r in db.query(AutomationRuleModel).all()]
    audit_logs = [serialize_audit(a) for a in db.query(AuditLogModel).all()]
    gis_layers = [
        {
            "id": g.id,
            "name": g.name,
            "fileFormat": g.file_format,
            "mineId": g.mine_id,
            "uploadedBy": g.uploaded_by,
            "date": g.date,
            "featureCount": g.feature_count,
            "geojson": g.geojson,
        }
        for g in db.query(GisLayerModel).all()
    ]
    alerts = scan_smart_alerts(db)
    notif_logs = [
        {
            "id": n.id,
            "date": n.date,
            "time": n.time,
            "channel": n.channel,
            "recipient": n.recipient,
            "severity": n.severity,
            "message": n.message,
            "status": n.status,
            "errorDetail": n.error_detail,
        }
        for n in db.query(NotificationLogModel).all()
    ]

    return {
        "currentUser": serialize_user(current_user),
        "team": users,
        "stages": stages,
        "mines": mines,
        "projects": projects,
        "tasks": tasks,
        "documents": list(reversed(documents)),
        "expenses": list(reversed(expenses)),
        "timeline": list(reversed(timeline)),
        "meetings": list(reversed(meetings)),
        "automationRules": automation_rules,
        "auditLogs": list(reversed(audit_logs)),
        "gisLayers": list(reversed(gis_layers)),
        "alerts": alerts,
        "notificationLogs": list(reversed(notif_logs)),
    }


# ----------------- USERS (RBAC) -----------------
ROLE_PERMS_MAP: Dict[str, Dict[str, bool]] = {
    "مدیرعامل": {"canApproveStage": True, "canEditBudget": True, "canAssignTasks": True, "canManageSettings": True, "canViewLegal": True},
    "مدیر فنی و اکتشاف": {"canApproveStage": True, "canEditBudget": False, "canAssignTasks": True, "canManageSettings": False, "canViewLegal": True},
    "کارشناس معادن": {"canApproveStage": False, "canEditBudget": False, "canAssignTasks": False, "canManageSettings": False, "canViewLegal": False},
    "کارشناس اداری و حقوقی": {"canApproveStage": False, "canEditBudget": False, "canAssignTasks": False, "canManageSettings": False, "canViewLegal": True},
    "مسئول مالی و بودجه": {"canApproveStage": False, "canEditBudget": True, "canAssignTasks": False, "canManageSettings": False, "canViewLegal": False},
}


@app.post("/api/users")
def create_user(
    body: CreateUserRequest,
    current_user: UserModel = Depends(require_permission("canManageSettings")),
    db: Session = Depends(get_db),
):
    uname = body.username.strip().lower()
    if db.query(UserModel).filter(UserModel.username == uname).first():
        raise HTTPException(status_code=400, detail="این نام کاربری قبلاً ثبت شده است.")
    initials = "".join([w[0] for w in body.name.strip().split()[:2]]) or "ک"
    new_u = UserModel(
        id=f"u-{uuid.uuid4().hex[:8]}",
        username=uname,
        hashed_password=hash_password(body.password),
        name=body.name.strip(),
        role=body.role,
        department=body.department,
        phone=body.phone,
        avatar_initials=initials,
        color="#1D7A6E",
        permissions=ROLE_PERMS_MAP.get(body.role, ROLE_PERMS_MAP["کارشناس معادن"]),
    )
    db.add(new_u)
    _add_audit(db, current_user, "تعریف کاربر جدید", new_u.name, f"نام کاربری: {uname} | نقش: {new_u.role}")
    db.commit()
    return serialize_user(new_u)


# ----------------- MINES -----------------
@app.post("/api/mines")
def create_mine(
    body: CreateMineRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    first_stage = db.query(StageModel).order_by(StageModel.order.asc()).first()
    mine_id = f"m-{uuid.uuid4().hex[:8]}"
    lat = round(31.0 + random.random() * 5.0, 4)
    lng = round(51.0 + random.random() * 7.0, 4)
    mine = MineModel(
        id=mine_id,
        name=body.name.strip(),
        cadastre_code=body.cadastreCode.strip() or "KD-NEW-1405",
        province=body.province.strip(),
        city=body.city,
        mineral=body.mineral.strip(),
        ownership_type=body.ownershipType,
        stage_id=first_stage.id if first_stage else "stage-1",
        status="در حال انجام",
        manager_id=current_user.id,
        reserve_estimate="در دست برآورد اولیه",
        grade="نیازمند نمونه‌برداری",
        area_km2=12.5,
        internal_follow_up_date="۱۴۰۵/۱۰/۱۵",
        last_updated_date=_today_fa(),
        days_since_last_update=0,
        is_delayed=False,
        needs_manager_decision=False,
        last_action="تشکیل پرونده الکترونیکی اولیه در سامانه ZarMine",
        last_action_date=_today_fa(),
        next_action="برنامه‌ریزی بازدید صحرایی و تکمیل مدارک کاداستر",
        next_action_owner_id=current_user.id,
        next_action_due_date="۱۴۰۵/۱۰/۱۵",
        completed_actions_summary=["تشکیل پرونده الکترونیکی و ثبت کد کاداستر"],
        remaining_actions_summary=["بازدید میدانی و نمونه‌برداری اولیه", "ثبت درخواست رسمی"],
        obstacles="بدون مانع",
        delay_reason="مطابق برنامه",
        budget_allocated_million=3000,
        budget_spent_million=0,
        stage_tasks_completed=1,
        stage_tasks_total=4,
        coordinates=[lat, lng],
        polygon=[[lat + 0.04, lng - 0.05], [lat + 0.04, lng + 0.05], [lat - 0.04, lng + 0.05], [lat - 0.04, lng - 0.05]],
    )
    proj = ProjectModel(
        id=f"p-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        title=f"پیگیری مراحل اخذ مجوز {mine.name}",
        category="مجوز و قانونی",
        manager_id=current_user.id,
        due_date="۱۴۰۵/۱۱/۰۱",
        status="در حال انجام",
        affects_license_stage=True,
    )
    db.add(mine)
    db.add(proj)
    _add_audit(db, current_user, "تشکیل پرونده محدوده جدید", mine.name, f"استان {mine.province} — {mine.mineral}")
    db.commit()
    return {"mine": serialize_mine(mine), "project": serialize_project(proj)}


@app.patch("/api/mines/{mine_id}")
def update_mine(
    mine_id: str,
    body: UpdateMineRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mine = db.query(MineModel).filter(MineModel.id == mine_id).first()
    if not mine:
        raise HTTPException(status_code=404, detail="پرونده محدوده یافت نشد.")
    if body.lastAction is not None:
        mine.last_action = body.lastAction
        mine.last_action_date = _today_fa()
    if body.nextAction is not None:
        mine.next_action = body.nextAction
    if body.obstacles is not None:
        mine.obstacles = body.obstacles
    if body.delayReason is not None:
        mine.delay_reason = body.delayReason
    if body.status is not None:
        mine.status = body.status
    mine.last_updated_date = _today_fa()
    mine.days_since_last_update = 0

    tl = TimelineEventModel(
        id=f"tl-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        date=_today_fa(),
        time=_now_time(),
        user_name=current_user.name,
        type="task",
        title=body.logAction or "به‌روزرسانی وضعیت پرونده",
        detail=mine.last_action,
    )
    db.add(tl)
    _add_audit(db, current_user, body.logAction or "به‌روزرسانی پرونده", f"پرونده {mine.name}", mine.last_action)
    db.commit()
    return {"mine": serialize_mine(mine), "timelineEvent": serialize_timeline(tl)}


@app.post("/api/mines/{mine_id}/advance-stage")
def advance_stage(
    mine_id: str,
    body: AdvanceStageRequest,
    current_user: UserModel = Depends(require_permission("canApproveStage")),
    db: Session = Depends(get_db),
):
    mine = db.query(MineModel).filter(MineModel.id == mine_id).first()
    next_stage = db.query(StageModel).filter(StageModel.id == body.nextStageId).first()
    if not mine or not next_stage:
        raise HTTPException(status_code=404, detail="محدوده یا مرحله مورد نظر یافت نشد.")

    prev_stage_id = mine.stage_id
    mine.stage_id = next_stage.id
    mine.stage_tasks_completed = 0
    mine.stage_tasks_total = 4
    mine.last_action = f"ارتقا به مرحله {next_stage.short_title} با ثبت مدرک «{body.docTitle}»"
    mine.last_action_date = _today_fa()
    mine.last_updated_date = _today_fa()
    mine.days_since_last_update = 0

    doc = DocumentModel(
        id=f"d-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        title=body.docTitle,
        doc_type="مجوز رسمی",
        letter_number=f"تأیید-{random.randint(100, 999)}",
        date=_today_fa(),
        sender_or_receiver="تأیید رسمی مدیر",
        uploaded_by=current_user.name,
        file_size="ثبت سیستمی",
        status="معتبر",
    )
    db.add(doc)

    # Execute matching active Automation Rule server-side!
    auto_task_obj = None
    auto_note = ""
    rule = (
        db.query(AutomationRuleModel)
        .filter(AutomationRuleModel.active == True, AutomationRuleModel.trigger_stage_id == prev_stage_id)
        .first()
    )
    if rule:
        target_user = db.query(UserModel).filter(UserModel.role == rule.assign_to_role).first() or current_user
        mine_proj = db.query(ProjectModel).filter(ProjectModel.mine_id == mine_id).first()
        auto_task_obj = TaskModel(
            id=f"t-auto-{uuid.uuid4().hex[:8]}",
            mine_id=mine_id,
            project_id=mine_proj.id if mine_proj else "p-default",
            title=f"[خودکار] {rule.action_task_title} ({mine.name})",
            description=f"ایجادشده توسط قانون اتوماسیون: {rule.name}",
            assignee_id=target_user.id,
            status="شروع نشده",
            priority="بالا",
            start_date=_today_fa(),
            due_date="۱۴۰۵/۱۰/۲۰",
            progress=0,
            workflow_step=1,
            gantt_start_day=5,
            gantt_duration=rule.due_in_days,
            subtasks=[],
            comments=[],
        )
        rule.executions_count = (rule.executions_count or 0) + 1
        db.add(auto_task_obj)
        auto_note = f" | اتوماسیون اجرا شد: وظیفه «{rule.action_task_title}» به {target_user.name} ارجاع گردید."

    tl = TimelineEventModel(
        id=f"tl-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        date=_today_fa(),
        time=_now_time(),
        user_name=current_user.name,
        type="stage",
        title=f"ارتقا مرحله به «{next_stage.title}»",
        detail=f"مدرک «{body.docTitle}» ثبت و تأیید شد.{auto_note}",
    )
    db.add(tl)
    _add_audit(db, current_user, "ارتقا مرحله محدوده", f"پرونده {mine.name}", f"ورود به {next_stage.title}{auto_note}")
    db.commit()

    # Dispatch notification for stage promotion
    dispatch_notification_text(
        db,
        f"ارتقا مرحله در سامانه ZarMine:\nمحدوده {mine.name} توسط {current_user.name} به مرحله «{next_stage.title}» ارتقا یافت.{auto_note}",
        severity="اطلاع‌رسانی",
    )

    return {
        "mine": serialize_mine(mine),
        "document": serialize_document(doc),
        "autoTask": serialize_task(auto_task_obj) if auto_task_obj else None,
        "timelineEvent": serialize_timeline(tl),
        "automationNote": auto_note,
    }


@app.post("/api/mines/{mine_id}/decision")
def resolve_decision(
    mine_id: str,
    body: DecisionRequest,
    current_user: UserModel = Depends(require_permission("canApproveStage")),
    db: Session = Depends(get_db),
):
    mine = db.query(MineModel).filter(MineModel.id == mine_id).first()
    if not mine:
        raise HTTPException(status_code=404, detail="محدوده یافت نشد.")
    mine.needs_manager_decision = False
    mine.status = "در حال انجام"
    mine.last_action = f"صدور دستور مدیریت: {body.directive}"
    mine.last_action_date = _today_fa()
    mine.last_updated_date = _today_fa()
    mine.days_since_last_update = 0
    mine.manager_decision_request = None

    tl = TimelineEventModel(
        id=f"tl-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        date=_today_fa(),
        time=_now_time(),
        user_name=current_user.name,
        type="decision",
        title="صدور دستور و تصمیم مدیریت",
        detail=body.directive,
    )
    db.add(tl)
    _add_audit(db, current_user, "صدور دستور مدیریت", f"پرونده {mine.name}", body.directive)
    db.commit()
    return {"mine": serialize_mine(mine), "timelineEvent": serialize_timeline(tl)}


# ----------------- TASKS -----------------
@app.post("/api/tasks")
def create_task(
    body: CreateTaskRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = TaskModel(
        id=f"t-{uuid.uuid4().hex[:8]}",
        mine_id=body.mineId,
        project_id=body.projectId,
        title=body.title.strip(),
        description="ارجاع‌شده از طریق سامانه ZarMine",
        assignee_id=body.assigneeId,
        status="شروع نشده",
        priority=body.priority,
        start_date=_today_fa(),
        due_date=body.dueDate,
        progress=0,
        workflow_step=1,
        gantt_start_day=5,
        gantt_duration=10,
        subtasks=[],
        comments=[],
    )
    db.add(t)
    _add_audit(db, current_user, "ارجاع وظیفه جدید", t.title, f"موعد: {t.due_date}")
    db.commit()
    return serialize_task(t)


@app.patch("/api/tasks/{task_id}/status")
def update_task_status(
    task_id: str,
    body: UpdateTaskStatusRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="فعالیت یافت نشد.")
    t.status = body.status
    if body.status == "تکمیل شده":
        t.progress = 100
        t.workflow_step = 5
        t.is_overdue = False
    elif body.status == "در انتظار تأیید":
        t.progress = 90
        t.workflow_step = 4
    _add_audit(db, current_user, "تغییر وضعیت فعالیت", t.title, f"وضعیت جدید: {body.status}")
    db.commit()
    return serialize_task(t)


@app.post("/api/tasks/{task_id}/subtasks/{subtask_id}/toggle")
def toggle_subtask(
    task_id: str,
    subtask_id: str,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="فعالیت یافت نشد.")
    subs = list(t.subtasks or [])
    for s in subs:
        if s.get("id") == subtask_id:
            s["done"] = not s.get("done", False)
    t.subtasks = subs
    if subs:
        done_c = sum(1 for s in subs if s.get("done"))
        t.progress = round((done_c / len(subs)) * 100)
    db.commit()
    return serialize_task(t)


@app.post("/api/tasks/{task_id}/review")
def review_task(
    task_id: str,
    body: ApproveTaskRequest,
    current_user: UserModel = Depends(require_permission("canApproveStage")),
    db: Session = Depends(get_db),
):
    t = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="فعالیت یافت نشد.")
    t.status = "تکمیل شده" if body.approved else "در حال انجام"
    t.progress = 100 if body.approved else min(t.progress, 70)
    t.workflow_step = 5 if body.approved else 2
    t.manager_feedback = body.feedback
    if body.approved:
        t.is_overdue = False
        mine = db.query(MineModel).filter(MineModel.id == t.mine_id).first()
        if mine:
            mine.stage_tasks_completed = min(mine.stage_tasks_total, mine.stage_tasks_completed + 1)
    _add_audit(
        db,
        current_user,
        "تأیید نهایی مدیر" if body.approved else "برگشت فعالیت با ذکر دلیل",
        t.title,
        body.feedback,
    )
    db.commit()
    return serialize_task(t)


# ----------------- REAL FILE UPLOAD: DOCUMENTS & TIMELINE -----------------
def _format_size(size_bytes: int) -> str:
    if size_bytes >= 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} مگابایت"
    return f"{max(1, round(size_bytes / 1024))} کیلوبایت"


@app.post("/api/documents")
async def upload_document(
    mineId: str = Form(...),
    title: str = Form(...),
    docType: str = Form(...),
    letterNumber: str = Form("ثبت-۱۴۰۵"),
    senderOrReceiver: str = Form("اداره کل صمت استان"),
    file: Optional[UploadFile] = File(None),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stored_name = None
    orig_name = None
    size_str = "ثبت متنی"

    if file and file.filename:
        raw = await file.read()
        ext = Path(file.filename).suffix[:12]
        stored_name = f"{uuid.uuid4().hex}{ext}"
        orig_name = file.filename
        (UPLOADS_DIR / stored_name).write_bytes(raw)
        size_str = _format_size(len(raw))

    doc = DocumentModel(
        id=f"d-{uuid.uuid4().hex[:8]}",
        mine_id=mineId,
        title=title.strip(),
        doc_type=docType,
        letter_number=letterNumber,
        date=_today_fa(),
        sender_or_receiver=senderOrReceiver,
        uploaded_by=current_user.name,
        file_size=size_str,
        status="معتبر",
        stored_filename=stored_name,
        original_filename=orig_name,
    )
    db.add(doc)
    _add_audit(db, current_user, "بارگذاری سند / مکاتبه", title.strip(), f"شماره: {letterNumber} | فایل: {orig_name or '—'}")
    db.commit()
    return serialize_document(doc)


@app.get("/api/documents/{doc_id}/download")
def download_document(doc_id: str, db: Session = Depends(get_db)):
    doc = db.query(DocumentModel).filter(DocumentModel.id == doc_id).first()
    if not doc or not doc.stored_filename:
        raise HTTPException(status_code=404, detail="فایل پیوست برای این سند یافت نشد.")
    path = UPLOADS_DIR / doc.stored_filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="فایل روی سرور موجود نیست.")
    return FileResponse(path=str(path), filename=doc.original_filename or doc.stored_filename)


@app.post("/api/mines/{mine_id}/timeline")
async def add_timeline_comment(
    mine_id: str,
    text: str = Form(""),
    file: Optional[UploadFile] = File(None),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attach_url = None
    attach_name = None
    if file and file.filename:
        raw = await file.read()
        ext = Path(file.filename).suffix[:12]
        stored_name = f"tl-{uuid.uuid4().hex}{ext}"
        (UPLOADS_DIR / stored_name).write_bytes(raw)
        attach_url = f"/api/uploads/{stored_name}"
        attach_name = file.filename

    tl = TimelineEventModel(
        id=f"tl-{uuid.uuid4().hex[:8]}",
        mine_id=mine_id,
        date=_today_fa(),
        time=_now_time(),
        user_name=current_user.name,
        type="comment",
        title=f"گزارش با پیوست ({attach_name})" if attach_name else "گزارش / پیام جدید کارشناس",
        detail=text.strip() or f"فایل {attach_name} بارگذاری شد.",
        attachment_url=attach_url,
        attachment_name=attach_name,
    )
    db.add(tl)
    _add_audit(db, current_user, "ثبت گزارش در خط زمانی", mine_id, tl.detail)
    db.commit()
    return serialize_timeline(tl)


@app.get("/api/uploads/{filename}")
def serve_upload(filename: str):
    safe = Path(filename).name
    path = UPLOADS_DIR / safe
    if not path.exists():
        raise HTTPException(status_code=404, detail="فایل یافت نشد.")
    return FileResponse(path=str(path))


# ----------------- EXPENSES -----------------
@app.post("/api/expenses")
def create_expense(
    body: CreateExpenseRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = ExpenseModel(
        id=f"e-{uuid.uuid4().hex[:8]}",
        mine_id=body.mineId,
        title=body.title.strip(),
        category=body.category,
        amount_million_toman=body.amountMillionToman,
        date=_today_fa(),
        status="پرداخت‌شده",
        recorded_by=current_user.name,
    )
    db.add(exp)
    mine = db.query(MineModel).filter(MineModel.id == body.mineId).first()
    if mine:
        mine.budget_spent_million = (mine.budget_spent_million or 0) + body.amountMillionToman
    _add_audit(db, current_user, "ثبت هزینه مالی", exp.title, f"مبلغ: {body.amountMillionToman} میلیون تومان")
    db.commit()
    return serialize_expense(exp)


# ----------------- MEETINGS -----------------
@app.post("/api/meetings")
def create_meeting(
    body: CreateMeetingRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resolutions = []
    if body.resolutionText.strip():
        resolutions.append(
            {
                "id": f"res-{uuid.uuid4().hex[:6]}",
                "text": body.resolutionText.strip(),
                "assigneeId": body.assigneeId,
                "dueDate": "۱۴۰۵/۱۰/۱۲",
                "done": False,
            }
        )
    mt = MeetingModel(
        id=f"mt-{uuid.uuid4().hex[:8]}",
        title=body.title.strip(),
        date=_today_fa(),
        time="۱۱:۰۰ تا ۱۲:۰۰",
        location="دفتر مرکزی شرکت زر مس",
        attendee_ids=[current_user.id, body.assigneeId],
        mine_ids=[],
        summary=body.summary.strip(),
        resolutions=resolutions,
    )
    db.add(mt)
    _add_audit(db, current_user, "ثبت صورت‌جلسه", mt.title, mt.summary)
    db.commit()
    return serialize_meeting(mt)


@app.post("/api/meetings/{meeting_id}/resolutions/{res_id}/toggle")
def toggle_resolution(
    meeting_id: str,
    res_id: str,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mt = db.query(MeetingModel).filter(MeetingModel.id == meeting_id).first()
    if not mt:
        raise HTTPException(status_code=404, detail="صورت‌جلسه یافت نشد.")
    res_list = list(mt.resolutions or [])
    for r in res_list:
        if r.get("id") == res_id:
            r["done"] = not r.get("done", False)
    mt.resolutions = res_list
    db.commit()
    return serialize_meeting(mt)


# ----------------- STAGES & AUTOMATION -----------------
@app.post("/api/stages")
def create_stage(
    body: CreateStageRequest,
    current_user: UserModel = Depends(require_permission("canManageSettings")),
    db: Session = Depends(get_db),
):
    count = db.query(StageModel).count()
    st = StageModel(
        id=f"stage-{uuid.uuid4().hex[:6]}",
        order=count + 1,
        title=body.title.strip(),
        short_title=body.shortTitle.strip(),
        description="مرحله سفارشی اضافه‌شده توسط مدیریت",
        color="#12333D",
        required_doc=body.requiredDoc.strip(),
    )
    db.add(st)
    _add_audit(db, current_user, "افزودن مرحله معدنی", st.title, f"مدرک الزامی: {st.required_doc}")
    db.commit()
    return serialize_stage(st)


@app.post("/api/automation/{rule_id}/toggle")
def toggle_automation(
    rule_id: str,
    current_user: UserModel = Depends(require_permission("canManageSettings")),
    db: Session = Depends(get_db),
):
    rule = db.query(AutomationRuleModel).filter(AutomationRuleModel.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="قانون اتوماسیون یافت نشد.")
    rule.active = not rule.active
    _add_audit(db, current_user, "تغییر وضعیت اتوماسیون", rule.name, "فعال" if rule.active else "غیرفعال")
    db.commit()
    return serialize_automation(rule)


# ----------------- PHASE 3: SMART ALERTS & NOTIFICATIONS -----------------
@app.get("/api/alerts/scan")
def get_alerts(current_user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"alerts": scan_smart_alerts(db)}


@app.get("/api/alerts/config")
def get_alert_config(current_user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    cfg = get_or_create_notification_config(db)
    return {
        "telegramEnabled": cfg.telegram_enabled,
        "telegramBotToken": "***" if cfg.telegram_bot_token else "",
        "telegramChatId": cfg.telegram_chat_id,
        "baleEnabled": cfg.bale_enabled,
        "baleBotToken": "***" if cfg.bale_bot_token else "",
        "baleChatId": cfg.bale_chat_id,
        "emailEnabled": cfg.email_enabled,
        "smtpHost": cfg.smtp_host,
        "smtpPort": cfg.smtp_port,
        "smtpUser": cfg.smtp_user,
        "emailTo": cfg.email_to,
        "smsEnabled": cfg.sms_enabled,
        "smsWebhookUrl": cfg.sms_webhook_url,
        "smsReceptor": cfg.sms_receptor,
        "stagnantDaysThreshold": cfg.stagnant_days_threshold,
        "reminderDaysBefore": cfg.reminder_days_before,
        "escalateDaysOverdue": cfg.escalate_days_overdue,
    }


@app.put("/api/alerts/config")
def update_alert_config(
    body: NotificationConfigUpdate,
    current_user: UserModel = Depends(require_permission("canManageSettings")),
    db: Session = Depends(get_db),
):
    cfg = get_or_create_notification_config(db)
    cfg.telegram_enabled = body.telegramEnabled
    if body.telegramBotToken and body.telegramBotToken != "***":
        cfg.telegram_bot_token = body.telegramBotToken
    cfg.telegram_chat_id = body.telegramChatId
    cfg.bale_enabled = body.baleEnabled
    if body.baleBotToken and body.baleBotToken != "***":
        cfg.bale_bot_token = body.baleBotToken
    cfg.bale_chat_id = body.baleChatId
    cfg.email_enabled = body.emailEnabled
    cfg.smtp_host = body.smtpHost
    cfg.smtp_port = body.smtpPort
    cfg.smtp_user = body.smtpUser
    if body.smtpPassword:
        cfg.smtp_password = body.smtpPassword
    cfg.email_to = body.emailTo
    cfg.sms_enabled = body.smsEnabled
    cfg.sms_webhook_url = body.smsWebhookUrl
    if body.smsApiKey:
        cfg.sms_api_key = body.smsApiKey
    cfg.sms_receptor = body.smsReceptor
    cfg.stagnant_days_threshold = body.stagnantDaysThreshold
    cfg.reminder_days_before = body.reminderDaysBefore
    cfg.escalate_days_overdue = body.escalateDaysOverdue
    _add_audit(db, current_user, "به‌روزرسانی تنظیمات هشدار", "کانال‌های اعلان", "تنظیمات تلگرام/بله/ایمیل/پیامک ذخیره شد.")
    db.commit()
    return {"saved": True}


@app.post("/api/alerts/dispatch")
def dispatch_alerts(
    body: DispatchAlertsRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.customMessage:
        msg = body.customMessage
    else:
        alerts = scan_smart_alerts(db)
        lines = [f"گزارش هشدارهای هوشمند ZarMine ({len(alerts)} مورد):"]
        for i, a in enumerate(alerts[:8], start=1):
            lines.append(f"{i}. [{a['severity']}] {a['title']} — {a['message']}")
        msg = "\n".join(lines)

    logs = dispatch_notification_text(db, msg, severity="هشدار هوشمند", channels=body.channels)
    _add_audit(db, current_user, "ارسال هشدار هوشمند", "موتور اعلان", f"ارسال به {len(logs)} کانال")
    db.commit()
    return {"logs": logs}


# ----------------- PHASE 4: GIS FILE UPLOAD (KML / GeoJSON / UTM / Shapefile) -----------------
@app.post("/api/gis/upload")
async def upload_gis_layer(
    file: UploadFile = File(...),
    name: str = Form(""),
    mineId: Optional[str] = Form(None),
    utmZone: int = Form(39),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="فایلی انتخاب نشده است.")
    raw = await file.read()
    try:
        parsed = parse_gis_file(file.filename, raw, default_utm_zone=utmZone)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"خطا در خواندن فایل GIS: {exc}")

    layer = GisLayerModel(
        id=f"gis-{uuid.uuid4().hex[:8]}",
        name=name.strip() or Path(file.filename).stem,
        file_format=parsed["format"],
        mine_id=mineId or None,
        uploaded_by=current_user.name,
        date=_today_fa(),
        feature_count=parsed["featureCount"],
        geojson=parsed["geojson"],
    )
    db.add(layer)
    _add_audit(db, current_user, "بارگذاری لایه GIS", layer.name, f"فرمت: {layer.file_format} | عارضه‌ها: {layer.feature_count}")
    db.commit()
    return {
        "id": layer.id,
        "name": layer.name,
        "fileFormat": layer.file_format,
        "mineId": layer.mine_id,
        "uploadedBy": layer.uploaded_by,
        "date": layer.date,
        "featureCount": layer.feature_count,
        "geojson": layer.geojson,
    }


# ----------------- PHASE 4: REAL AI CHAT & PDF SUMMARIZER -----------------
@app.post("/api/ai/chat")
def ai_chat(
    body: AIChatRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mines = db.query(MineModel).all()
    stages = {s.id: s.short_title for s in db.query(StageModel).all()}
    users = {u.id: u.name for u in db.query(UserModel).all()}
    alerts = scan_smart_alerts(db)

    context_lines = ["وضعیت لحظه‌ای محدوده‌های معدنی زر مس کانسار کیمیا (ZarMine):"]
    for m in mines:
        context_lines.append(
            f"- {m.name} ({m.province}، {m.mineral}) | مرحله: {stages.get(m.stage_id, m.stage_id)} | وضعیت: {m.status} | "
            f"آخرین اقدام: {m.last_action} ({m.last_action_date}) | اقدام بعدی: {m.next_action} (مسئول: {users.get(m.next_action_owner_id, '—')}، موعد: {m.next_action_due_date}) | "
            f"موانع: {m.obstacles} | هزینه: {m.budget_spent_million} از {m.budget_allocated_million} میلیون تومان"
        )
    context_lines.append(f"تعداد هشدارهای فعال: {len(alerts)}")

    system_prompt = (
        "تو دستیار هوشمند مدیریتی سامانه ZarMine برای شرکت معدنی و صنعتی زر مس کانسار کیمیا هستی. "
        "به زبان فارسی دقیق، رسمی و مدیریتی پاسخ بده و فقط بر اساس داده‌های واقعی زیر تحلیل کن:\n"
        + "\n".join(context_lines)
    )

    delayed = [m for m in mines if m.is_delayed]
    decisions = [m for m in mines if m.needs_manager_decision]
    fallback = (
        f"تحلیل لحظه‌ای بر اساس دیتابیس ZarMine (پاسخ به: «{body.question}»):\n"
        f"• کل محدوده‌های فعال: {len(mines)} پرونده | هشدارهای فعال: {len(alerts)} مورد.\n"
        f"• موارد منتظر تصمیم مدیرعامل ({len(decisions)}): "
        + ("، ".join([f"{m.name} ({m.manager_decision_request})" for m in decisions]) or "ندارد")
        + "\n• پرونده‌های دارای تأخیر/مانع (" + str(len(delayed)) + "): "
        + ("، ".join([f"{m.name}: {m.obstacles}" for m in delayed]) or "ندارد")
    )

    return call_llm_or_fallback(system_prompt, body.question, fallback, api_key_override=body.apiKey)


@app.post("/api/ai/summarize-pdf")
async def summarize_pdf(
    file: UploadFile = File(...),
    apiKey: Optional[str] = Form(None),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="لطفاً یک فایل PDF معتبر انتخاب کنید.")
    raw = await file.read()
    try:
        extracted = extract_pdf_text(raw)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"خطا در استخراج متن PDF: {exc}")

    preview_lines = [ln.strip() for ln in extracted["text"].splitlines() if ln.strip()][:8]
    fallback_summary = (
        f"خلاصه استخراج‌شده از سند «{file.filename}» ({extracted['pages']} صفحه، {extracted['charCount']} کاراکتر):\n\n"
        "نکات و سرفصل‌های کلیدی متن:\n"
        + "\n".join([f"• {ln[:140]}" for ln in preview_lines])
        + "\n\n(برای خلاصه‌سازی عمیق‌تر و استخراج خودکار تعهدات و مهلت‌های قانونی توسط مدل زبانی، کلید OPENROUTER_API_KEY را وارد کنید.)"
    )

    res = call_llm_or_fallback(
        "تو متخصص تحلیل نامه‌های اداری و گزارش‌های فنی معادن ایران در سامانه ZarMine هستی. "
        "این سند PDF را به فارسی خلاصه کن: ۱) موضوع اصلی ۲) تعهدات یا مهلت‌های قانونی ۳) اقدام پیشنهادی برای مدیریت.",
        f"نام فایل: {file.filename}\n\nمتن سند:\n{extracted['text']}",
        fallback_summary,
        api_key_override=apiKey,
    )
    _add_audit(db, current_user, "خلاصه‌سازی هوشمند PDF", file.filename, f"{extracted['pages']} صفحه")
    db.commit()
    return {
        "filename": file.filename,
        "pages": extracted["pages"],
        "charCount": extracted["charCount"],
        "summary": res["reply"],
        "provider": res["provider"],
        "usedExternalLlm": res["usedExternalLlm"],
    }


# ----------------- BACKUP -----------------
@app.get("/api/backup/export")
def export_backup(
    current_user: UserModel = Depends(require_permission("canManageSettings")),
    db: Session = Depends(get_db),
):
    data = bootstrap(current_user=current_user, db=db)
    _add_audit(db, current_user, "دریافت نسخه پشتیبان کامل", "دیتابیس ZarMine", "خروجی JSON کامل دریافت شد.")
    db.commit()
    return JSONResponse(content=data)


# ----------------- STATIC FRONTEND (PRODUCTION) -----------------
if DIST_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        target = DIST_DIR / full_path
        if target.exists() and target.is_file():
            return FileResponse(str(target))
        return FileResponse(str(DIST_DIR / "index.html"))
