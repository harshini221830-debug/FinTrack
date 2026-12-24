
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, timedelta

from database.db import Reminder, FinanceAccount, get_db

router = APIRouter(
    prefix="/reminders",
    tags=["Reminder Management"]
)


# Generate reminders for upcoming payments
@router.post("/generate/upcoming")
def generate_upcoming_reminders(
    db: Session = Depends(get_db)
):
    today = date.today()
    upcoming_date = today + timedelta(days=7)

    accounts = db.query(FinanceAccount).filter(
        FinanceAccount.due_date >= today,
        FinanceAccount.due_date <= upcoming_date,
        FinanceAccount.status == "Active"
    ).all()

    created_reminders = []

    for account in accounts:

        existing = db.query(Reminder).filter(
            Reminder.account_id == account.id,
            Reminder.reminder_type == "Upcoming Due Date",
            Reminder.status == "Pending"
        ).first()

        if existing:
            continue

        message = (
            f"Payment reminder: Your finance account "
            f"{account.id} is due on {account.due_date}."
        )

        reminder = Reminder(
            account_id=account.id,
            reminder_type="Upcoming Due Date",
            message=message
        )

        db.add(reminder)
        created_reminders.append(account.id)

    db.commit()

    return {
        "message": "Upcoming payment reminders generated",
        "total_reminders_created": len(created_reminders),
        "account_ids": created_reminders
    }


# Generate reminders for overdue payments
@router.post("/generate/overdue")
def generate_overdue_reminders(
    db: Session = Depends(get_db)
):
    today = date.today()

    accounts = db.query(FinanceAccount).filter(
        FinanceAccount.due_date < today,
        FinanceAccount.status == "Active"
    ).all()

    created_reminders = []

    for account in accounts:

        existing = db.query(Reminder).filter(
            Reminder.account_id == account.id,
            Reminder.reminder_type == "Overdue",
            Reminder.status == "Pending"
        ).first()

        if existing:
            continue

        message = (
            f"Overdue payment reminder: Finance account "
            f"{account.id} was due on {account.due_date}."
        )

        reminder = Reminder(
            account_id=account.id,
            reminder_type="Overdue",
            message=message
        )

        db.add(reminder)
        created_reminders.append(account.id)

    db.commit()

    return {
        "message": "Overdue payment reminders generated",
        "total_reminders_created": len(created_reminders),
        "account_ids": created_reminders
    }


# View all reminders
@router.get("/")
def get_all_reminders(
    db: Session = Depends(get_db)
):
    return db.query(Reminder).order_by(
        Reminder.reminder_date.desc()
    ).all()
@router.put("/{reminder_id}/send")
def mark_reminder_as_sent(
    reminder_id: int,
    db: Session = Depends(get_db)
):
    reminder = db.query(Reminder).filter(
        Reminder.id == reminder_id
    ).first()

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found"
        )

    if reminder.is_sent:
        raise HTTPException(
            status_code=400,
            detail="Reminder has already been marked as sent"
        )

    reminder.is_sent = True
    reminder.status = "Sent"

    db.commit()
    db.refresh(reminder)

    return {
        "message": "Reminder marked as sent successfully",
        "reminder_id": reminder.id,
        "account_id": reminder.account_id,
        "status": reminder.status,
        "is_sent": reminder.is_sent
    }
