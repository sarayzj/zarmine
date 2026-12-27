from sqlalchemy import Boolean, Column, Float, Integer, JSON, String, Text
from database import Base


class UserModel(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)
    department = Column(String, default="")
    phone = Column(String, default="")
    avatar_initials = Column(String, default="زم")
    color = Column(String, default="#12333D")
    permissions = Column(JSON, nullable=False)
    is_active = Column(Boolean, default=True)


class StageModel(Base):
    __tablename__ = "stages"

    id = Column(String, primary_key=True, index=True)
    order = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    short_title = Column(String, nullable=False)
    description = Column(Text, default="")
    color = Column(String, default="#12333D")
    required_doc = Column(String, default="مستند تأیید مرحله")


class MineModel(Base):
    __tablename__ = "mines"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    cadastre_code = Column(String, nullable=False)
    province = Column(String, nullable=False)
    city = Column(String, default="")
    mineral = Column(String, nullable=False)
    ownership_type = Column(String, nullable=False)
    stage_id = Column(String, nullable=False)
    status = Column(String, nullable=False)
    manager_id = Column(String, nullable=False)
    reserve_estimate = Column(String, default="")
    grade = Column(String, default="")
    area_km2 = Column(Float, default=0.0)
    license_number = Column(String, nullable=True)
    license_expiry_date = Column(String, nullable=True)
    internal_follow_up_date = Column(String, default="")
    last_updated_date = Column(String, default="")
    days_since_last_update = Column(Integer, default=0)
    is_delayed = Column(Boolean, default=False)
    needs_manager_decision = Column(Boolean, default=False)
    last_action = Column(Text, default="")
    last_action_date = Column(String, default="")
    next_action = Column(Text, default="")
    next_action_owner_id = Column(String, nullable=False)
    next_action_due_date = Column(String, default="")
    completed_actions_summary = Column(JSON, default=list)
    remaining_actions_summary = Column(JSON, default=list)
    obstacles = Column(Text, default="")
    delay_reason = Column(Text, default="")
    manager_decision_request = Column(Text, nullable=True)
    budget_allocated_million = Column(Float, default=0.0)
    budget_spent_million = Column(Float, default=0.0)
    stage_tasks_completed = Column(Integer, default=0)
    stage_tasks_total = Column(Integer, default=4)
    coordinates = Column(JSON, default=list)
    polygon = Column(JSON, default=list)


class ProjectModel(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, index=True)
    mine_id = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    manager_id = Column(String, nullable=False)
    due_date = Column(String, default="")
    status = Column(String, nullable=False)
    affects_license_stage = Column(Boolean, default=True)


class TaskModel(Base):
    __tablename__ = "tasks"

    id = Column(String, primary_key=True, index=True)
    mine_id = Column(String, index=True, nullable=False)
    project_id = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    assignee_id = Column(String, index=True, nullable=False)
    status = Column(String, nullable=False)
    priority = Column(String, default="متوسط")
    start_date = Column(String, default="")
    due_date = Column(String, default="")
    legal_deadline = Column(String, nullable=True)
    progress = Column(Integer, default=0)
    subtasks = Column(JSON, default=list)
    workflow_step = Column(Integer, default=1)
    blocker_text = Column(Text, nullable=True)
    blocker_owner = Column(String, nullable=True)
    manager_feedback = Column(Text, nullable=True)
    is_overdue = Column(Boolean, default=False)
    comments = Column(JSON, default=list)
    gantt_start_day = Column(Integer, default=1)
    gantt_duration = Column(Integer, default=7)


class DocumentModel(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    mine_id = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    doc_type = Column(String, nullable=False)
    letter_number = Column(String, default="")
    date = Column(String, default="")
    sender_or_receiver = Column(String, default="")
    uploaded_by = Column(String, default="")
    file_size = Column(String, default="—")
    status = Column(String, default="معتبر")
    stored_filename = Column(String, nullable=True)
    original_filename = Column(String, nullable=True)


class ExpenseModel(Base):
    __tablename__ = "expenses"

    id = Column(String, primary_key=True, index=True)
    mine_id = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    amount_million_toman = Column(Float, nullable=False)
    date = Column(String, default="")
    status = Column(String, default="پرداخت‌شده")
    recorded_by = Column(String, default="")


class TimelineEventModel(Base):
    __tablename__ = "timeline_events"

    id = Column(String, primary_key=True, index=True)
    mine_id = Column(String, index=True, nullable=False)
    date = Column(String, default="")
    time = Column(String, default="")
    user_name = Column(String, default="")
    type = Column(String, default="comment")
    title = Column(String, nullable=False)
    detail = Column(Text, default="")
    attachment_url = Column(String, nullable=True)
    attachment_name = Column(String, nullable=True)


class MeetingModel(Base):
    __tablename__ = "meetings"

    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    date = Column(String, default="")
    time = Column(String, default="")
    location = Column(String, default="")
    attendee_ids = Column(JSON, default=list)
    mine_ids = Column(JSON, default=list)
    summary = Column(Text, default="")
    resolutions = Column(JSON, default=list)


class AutomationRuleModel(Base):
    __tablename__ = "automation_rules"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    trigger_stage_id = Column(String, nullable=False)
    action_task_title = Column(String, nullable=False)
    assign_to_role = Column(String, nullable=False)
    due_in_days = Column(Integer, default=10)
    active = Column(Boolean, default=True)
    executions_count = Column(Integer, default=0)


class AuditLogModel(Base):
    __tablename__ = "audit_logs"

    id = Column(String, primary_key=True, index=True)
    date = Column(String, default="")
    time = Column(String, default="")
    user_name = Column(String, default="")
    role = Column(String, default="")
    action = Column(String, nullable=False)
    target = Column(String, default="")
    details = Column(Text, default="")


class NotificationConfigModel(Base):
    __tablename__ = "notification_config"

    id = Column(Integer, primary_key=True, default=1)
    telegram_enabled = Column(Boolean, default=False)
    telegram_bot_token = Column(String, default="")
    telegram_chat_id = Column(String, default="")
    bale_enabled = Column(Boolean, default=False)
    bale_bot_token = Column(String, default="")
    bale_chat_id = Column(String, default="")
    email_enabled = Column(Boolean, default=False)
    smtp_host = Column(String, default="")
    smtp_port = Column(Integer, default=587)
    smtp_user = Column(String, default="")
    smtp_password = Column(String, default="")
    email_to = Column(String, default="")
    sms_enabled = Column(Boolean, default=False)
    sms_webhook_url = Column(String, default="")
    sms_api_key = Column(String, default="")
    sms_receptor = Column(String, default="")
    stagnant_days_threshold = Column(Integer, default=10)
    reminder_days_before = Column(Integer, default=1)
    escalate_days_overdue = Column(Integer, default=3)


class NotificationLogModel(Base):
    __tablename__ = "notification_logs"

    id = Column(String, primary_key=True, index=True)
    date = Column(String, default="")
    time = Column(String, default="")
    channel = Column(String, nullable=False)
    recipient = Column(String, default="")
    severity = Column(String, default="هشدار")
    message = Column(Text, nullable=False)
    status = Column(String, default="ارسال‌شده")
    error_detail = Column(Text, nullable=True)


class GisLayerModel(Base):
    __tablename__ = "gis_layers"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    file_format = Column(String, nullable=False)
    mine_id = Column(String, nullable=True)
    uploaded_by = Column(String, default="")
    date = Column(String, default="")
    feature_count = Column(Integer, default=0)
    geojson = Column(JSON, nullable=False)

