import smtplib
import uuid
from datetime import datetime
from email.mime.text import MIMEText
from typing import List

import httpx
from sqlalchemy.orm import Session

from models import (
    MineModel,
    NotificationConfigModel,
    NotificationLogModel,
    TaskModel,
    UserModel,
)


def _now_time() -> str:
    return datetime.now().strftime("%H:%M")


def get_or_create_notification_config(db: Session) -> NotificationConfigModel:
    cfg = db.query(NotificationConfigModel).filter(NotificationConfigModel.id == 1).first()
    if not cfg:
        cfg = NotificationConfigModel(id=1)
        db.add(cfg)
        db.commit()
        db.refresh(cfg)
    return cfg


def scan_smart_alerts(db: Session) -> List[dict]:
    cfg = get_or_create_notification_config(db)
    mines = db.query(MineModel).all()
    tasks = db.query(TaskModel).all()
    users = {u.id: u for u in db.query(UserModel).all()}

    alerts: List[dict] = []

    for m in mines:
        owner = users.get(m.next_action_owner_id)
        owner_name = owner.name if owner else "نامشخص"

        if m.is_delayed:
            alerts.append(
                {
                    "id": f"alert-delay-{m.id}",
                    "mineId": m.id,
                    "mineName": m.name,
                    "category": "تأخیر در پیگیری",
                    "severity": "بحرانی",
                    "title": f"تأخیر در پرونده محدوده {m.name}",
                    "message": f"موعد داخلی ({m.next_action_due_date}) گذشته است. مسئول: {owner_name}. مانع: {m.obstacles or 'ثبت نشده'}",
                }
            )

        if m.days_since_last_update >= cfg.stagnant_days_threshold:
            alerts.append(
                {
                    "id": f"alert-stagnant-{m.id}",
                    "mineId": m.id,
                    "mineName": m.name,
                    "category": "پرونده بلاتکلیف",
                    "severity": "بالا",
                    "title": f"پرونده بلاتکلیف (+{cfg.stagnant_days_threshold} روز): {m.name}",
                    "message": f"{m.days_since_last_update} روز از آخرین به‌روزرسانی ({m.last_updated_date}) گذشته و هیچ گزارشی ثبت نشده است.",
                }
            )

        if m.needs_manager_decision:
            alerts.append(
                {
                    "id": f"alert-decision-{m.id}",
                    "mineId": m.id,
                    "mineName": m.name,
                    "category": "نیازمند تصمیم مدیریت",
                    "severity": "متوسط",
                    "title": f"منتظر دستور مدیرعامل: {m.name}",
                    "message": m.manager_decision_request or "درخواست تصمیم مدیریت ثبت شده است.",
                }
            )

        if m.license_expiry_date and m.license_expiry_date.startswith("۱۴۰۵/"):
            alerts.append(
                {
                    "id": f"alert-legal-{m.id}",
                    "mineId": m.id,
                    "mineName": m.name,
                    "category": "سررسید قانونی مجوز",
                    "severity": "بالا",
                    "title": f"نزدیک به مهلت قانونی: {m.name}",
                    "message": f"مهلت قانونی مجوز/مزایده محدوده {m.name} در تاریخ {m.license_expiry_date} است (مسئول: {owner_name}).",
                }
            )

    for t in tasks:
        if t.is_overdue and t.status != "تکمیل شده":
            owner = users.get(t.assignee_id)
            alerts.append(
                {
                    "id": f"alert-task-{t.id}",
                    "mineId": t.mine_id,
                    "mineName": t.title,
                    "category": "وظیفه عقب‌افتاده",
                    "severity": "بحرانی",
                    "title": f"فعالیت عقب‌افتاده: {t.title}",
                    "message": f"مسئول: {owner.name if owner else '—'} | موعد: {t.due_date} | وضعیت: {t.status}",
                }
            )

    return alerts


def dispatch_notification_text(
    db: Session,
    text: str,
    severity: str = "هشدار",
    channels: List[str] | None = None,
) -> List[dict]:
    cfg = get_or_create_notification_config(db)
    results: List[dict] = []

    target_channels = channels or []
    if not target_channels:
        if cfg.telegram_enabled:
            target_channels.append("تلگرام")
        if cfg.bale_enabled:
            target_channels.append("بله")
        if cfg.email_enabled:
            target_channels.append("ایمیل")
        if cfg.sms_enabled:
            target_channels.append("پیامک")
        if not target_channels:
            target_channels.append("داخلی سامانه")

    for ch in target_channels:
        status_txt = "ارسال‌شده"
        recipient = "مدیران سامانه"
        err_detail = None

        try:
            if ch == "تلگرام":
                recipient = cfg.telegram_chat_id or "تنظیم‌نشده"
                if cfg.telegram_bot_token and cfg.telegram_chat_id:
                    resp = httpx.post(
                        f"https://api.telegram.org/bot{cfg.telegram_bot_token}/sendMessage",
                        json={"chat_id": cfg.telegram_chat_id, "text": text},
                        timeout=8.0,
                    )
                    if resp.status_code != 200:
                        status_txt = "خطا در ارسال"
                        err_detail = f"HTTP {resp.status_code}: {resp.text[:160]}"
                else:
                    status_txt = "شبیه‌سازی (توکن ثبت نشده)"

            elif ch == "بله":
                recipient = cfg.bale_chat_id or "تنظیم‌نشده"
                if cfg.bale_bot_token and cfg.bale_chat_id:
                    resp = httpx.post(
                        f"https://tapi.bale.ai/bot{cfg.bale_bot_token}/sendMessage",
                        json={"chat_id": cfg.bale_chat_id, "text": text},
                        timeout=8.0,
                    )
                    if resp.status_code != 200:
                        status_txt = "خطا در ارسال"
                        err_detail = f"HTTP {resp.status_code}: {resp.text[:160]}"
                else:
                    status_txt = "شبیه‌سازی (توکن بله ثبت نشده)"

            elif ch == "ایمیل":
                recipient = cfg.email_to or "تنظیم‌نشده"
                if cfg.smtp_host and cfg.smtp_user and cfg.email_to:
                    msg = MIMEText(text, "plain", "utf-8")
                    msg["Subject"] = f"هشدار هوشمند سامانه ZarMine ({severity})"
                    msg["From"] = cfg.smtp_user
                    msg["To"] = cfg.email_to
                    with smtplib.SMTP(cfg.smtp_host, cfg.smtp_port or 587, timeout=8) as server:
                        server.starttls()
                        if cfg.smtp_password:
                            server.login(cfg.smtp_user, cfg.smtp_password)
                        server.sendmail(cfg.smtp_user, [cfg.email_to], msg.as_string())
                else:
                    status_txt = "شبیه‌سازی (تنظیمات SMTP کامل نیست)"

            elif ch == "پیامک":
                recipient = cfg.sms_receptor or "تنظیم‌نشده"
                if cfg.sms_webhook_url and cfg.sms_receptor:
                    resp = httpx.post(
                        cfg.sms_webhook_url,
                        json={"receptor": cfg.sms_receptor, "message": text, "api_key": cfg.sms_api_key},
                        timeout=8.0,
                    )
                    if resp.status_code >= 400:
                        status_txt = "خطا در ارسال"
                        err_detail = f"HTTP {resp.status_code}"
                else:
                    status_txt = "شبیه‌سازی (وب‌هوک پیامک ثبت نشده)"
            else:
                recipient = "کارتابل اعلان‌های سامانه"
                status_txt = "ثبت در سامانه"

        except Exception as exc:
            status_txt = "خطا در ارسال"
            err_detail = str(exc)[:200]

        log = NotificationLogModel(
            id=f"nlog-{uuid.uuid4().hex[:10]}",
            date="۱۴۰۵/۱۰/۰۵",
            time=_now_time(),
            channel=ch,
            recipient=recipient,
            severity=severity,
            message=text,
            status=status_txt,
            error_detail=err_detail,
        )
        db.add(log)
        results.append(
            {
                "id": log.id,
                "date": log.date,
                "time": log.time,
                "channel": log.channel,
                "recipient": log.recipient,
                "severity": log.severity,
                "message": log.message,
                "status": log.status,
                "errorDetail": log.error_detail,
            }
        )

    db.commit()
    return results
