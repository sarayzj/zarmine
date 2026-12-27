from models import (
    AuditLogModel,
    AutomationRuleModel,
    DocumentModel,
    ExpenseModel,
    MeetingModel,
    MineModel,
    ProjectModel,
    StageModel,
    TaskModel,
    TimelineEventModel,
    UserModel,
)


def serialize_user(u: UserModel) -> dict:
    return {
        "id": u.id,
        "username": u.username,
        "name": u.name,
        "role": u.role,
        "department": u.department,
        "phone": u.phone,
        "avatarInitials": u.avatar_initials,
        "color": u.color,
        "permissions": u.permissions,
    }


def serialize_stage(s: StageModel) -> dict:
    return {
        "id": s.id,
        "order": s.order,
        "title": s.title,
        "shortTitle": s.short_title,
        "description": s.description,
        "color": s.color,
        "requiredDoc": s.required_doc,
    }


def serialize_mine(m: MineModel) -> dict:
    return {
        "id": m.id,
        "name": m.name,
        "cadastreCode": m.cadastre_code,
        "province": m.province,
        "city": m.city,
        "mineral": m.mineral,
        "ownershipType": m.ownership_type,
        "stageId": m.stage_id,
        "status": m.status,
        "managerId": m.manager_id,
        "reserveEstimate": m.reserve_estimate,
        "grade": m.grade,
        "areaKm2": m.area_km2,
        "licenseNumber": m.license_number,
        "licenseExpiryDate": m.license_expiry_date,
        "internalFollowUpDate": m.internal_follow_up_date,
        "lastUpdatedDate": m.last_updated_date,
        "daysSinceLastUpdate": m.days_since_last_update,
        "isDelayed": m.is_delayed,
        "needsManagerDecision": m.needs_manager_decision,
        "lastAction": m.last_action,
        "lastActionDate": m.last_action_date,
        "nextAction": m.next_action,
        "nextActionOwnerId": m.next_action_owner_id,
        "nextActionDueDate": m.next_action_due_date,
        "completedActionsSummary": m.completed_actions_summary or [],
        "remainingActionsSummary": m.remaining_actions_summary or [],
        "obstacles": m.obstacles,
        "delayReason": m.delay_reason,
        "managerDecisionRequest": m.manager_decision_request,
        "budgetAllocatedMillion": m.budget_allocated_million,
        "budgetSpentMillion": m.budget_spent_million,
        "stageTasksCompleted": m.stage_tasks_completed,
        "stageTasksTotal": m.stage_tasks_total,
        "coordinates": m.coordinates or [32.0, 54.0],
        "polygon": m.polygon or [],
    }


def serialize_project(p: ProjectModel) -> dict:
    return {
        "id": p.id,
        "mineId": p.mine_id,
        "title": p.title,
        "category": p.category,
        "managerId": p.manager_id,
        "dueDate": p.due_date,
        "status": p.status,
        "affectsLicenseStage": p.affects_license_stage,
    }


def serialize_task(t: TaskModel) -> dict:
    return {
        "id": t.id,
        "mineId": t.mine_id,
        "projectId": t.project_id,
        "title": t.title,
        "description": t.description,
        "assigneeId": t.assignee_id,
        "status": t.status,
        "priority": t.priority,
        "startDate": t.start_date,
        "dueDate": t.due_date,
        "legalDeadline": t.legal_deadline,
        "progress": t.progress,
        "subtasks": t.subtasks or [],
        "workflowStep": t.workflow_step,
        "blockerText": t.blocker_text,
        "blockerOwner": t.blocker_owner,
        "managerFeedback": t.manager_feedback,
        "isOverdue": t.is_overdue,
        "comments": t.comments or [],
        "ganttStartDay": t.gantt_start_day,
        "ganttDuration": t.gantt_duration,
    }


def serialize_document(d: DocumentModel) -> dict:
    return {
        "id": d.id,
        "mineId": d.mine_id,
        "title": d.title,
        "docType": d.doc_type,
        "letterNumber": d.letter_number,
        "date": d.date,
        "senderOrReceiver": d.sender_or_receiver,
        "uploadedBy": d.uploaded_by,
        "fileSize": d.file_size,
        "status": d.status,
        "downloadUrl": f"/api/documents/{d.id}/download" if d.stored_filename else None,
        "originalFilename": d.original_filename,
    }


def serialize_expense(e: ExpenseModel) -> dict:
    return {
        "id": e.id,
        "mineId": e.mine_id,
        "title": e.title,
        "category": e.category,
        "amountMillionToman": e.amount_million_toman,
        "date": e.date,
        "status": e.status,
        "recordedBy": e.recorded_by,
    }


def serialize_timeline(tl: TimelineEventModel) -> dict:
    return {
        "id": tl.id,
        "mineId": tl.mine_id,
        "date": tl.date,
        "time": tl.time,
        "userName": tl.user_name,
        "type": tl.type,
        "title": tl.title,
        "detail": tl.detail,
        "attachmentUrl": tl.attachment_url,
        "attachmentName": tl.attachment_name,
    }


def serialize_meeting(mt: MeetingModel) -> dict:
    return {
        "id": mt.id,
        "title": mt.title,
        "date": mt.date,
        "time": mt.time,
        "location": mt.location,
        "attendeeIds": mt.attendee_ids or [],
        "mineIds": mt.mine_ids or [],
        "summary": mt.summary,
        "resolutions": mt.resolutions or [],
    }


def serialize_automation(r: AutomationRuleModel) -> dict:
    return {
        "id": r.id,
        "name": r.name,
        "triggerStageId": r.trigger_stage_id,
        "actionTaskTitle": r.action_task_title,
        "assignToRole": r.assign_to_role,
        "dueInDays": r.due_in_days,
        "active": r.active,
        "executionsCount": r.executions_count,
    }


def serialize_audit(a: AuditLogModel) -> dict:
    return {
        "id": a.id,
        "date": a.date,
        "time": a.time,
        "userName": a.user_name,
        "role": a.role,
        "action": a.action,
        "target": a.target,
        "details": a.details,
    }
