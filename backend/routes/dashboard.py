
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date
from decimal import Decimal

from database.db import (
    Customer,
    FinanceAccount,
    Payment,
    ExtensionRequest,
    Reminder,
    get_db
)

from services.interest_calculator import calculate_simple_interest


router = APIRouter(
    prefix="/dashboard",
    tags=["Admin Dashboard"]
)


# PHASE 12 - ADMIN DASHBOARD

@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db)
):
    total_customers = db.query(
        func.count(Customer.id)
    ).scalar() or 0

    total_accounts = db.query(
        func.count(FinanceAccount.id)
    ).scalar() or 0

    total_principal = db.query(
        func.sum(FinanceAccount.principal_amount)
    ).scalar() or 0

    total_payments = db.query(
        func.sum(Payment.amount)
    ).scalar() or 0

    # Get latest 5 payments
    recent_payments = db.query(
        Payment,
        FinanceAccount,
        Customer
    ).join(
        FinanceAccount,
        Payment.account_id == FinanceAccount.id
    ).join(
        Customer,
        FinanceAccount.customer_id == Customer.id
    ).order_by(
        Payment.payment_date.desc(),
        Payment.id.desc()
    ).limit(5).all()

    # Format recent payment details
    recent_payment_list = []

    for payment, account, customer in recent_payments:
        recent_payment_list.append({
            "payment_id": payment.id,
            "receipt_number": payment.receipt_number,
            "customer_name": customer.name,
            "account_id": account.id,
            "amount": float(payment.amount),
            "payment_date": payment.payment_date.isoformat(),
            "payment_method": payment.payment_method
        })

    # Calculate total pending balance
    total_pending_balance = Decimal("0.00")

    accounts = db.query(FinanceAccount).filter(
        FinanceAccount.status == "Active"
    ).all()

    for account in accounts:
        days = (
            account.due_date - account.agreement_date
        ).days

        calculation = calculate_simple_interest(
            Decimal(str(account.principal_amount)),
            Decimal(str(account.interest_rate)),
            days
        )

        total_paid = db.query(
            func.sum(Payment.amount)
        ).filter(
            Payment.account_id == account.id
        ).scalar() or Decimal("0.00")

        balance = (
            calculation["total_amount"]
            - Decimal(str(total_paid))
        )

        if balance > 0:
            total_pending_balance += balance

    # Count overdue accounts with pending balance
    today = date.today()
    total_overdue = 0

    for account in accounts:
        if account.due_date < today:
            total_paid = db.query(
                func.sum(Payment.amount)
            ).filter(
                Payment.account_id == account.id
            ).scalar() or Decimal("0.00")

            days = (
                account.due_date - account.agreement_date
            ).days

            calculation = calculate_simple_interest(
                Decimal(str(account.principal_amount)),
                Decimal(str(account.interest_rate)),
                days
            )

            balance = (
                calculation["total_amount"]
                - Decimal(str(total_paid))
            )

            if balance > 0:
                total_overdue += 1

    return {
        "total_customers": total_customers,
        "total_finance_accounts": total_accounts,
        "total_principal_amount": float(total_principal),
        "total_payments_collected": float(total_payments),
        "total_pending_balance": float(total_pending_balance),
        "total_overdue_accounts": total_overdue,
        "recent_payments": recent_payment_list
    }


# PHASE 13 - EMPLOYEE DASHBOARD

@router.get("/employee-summary")
def get_employee_dashboard(
    db: Session = Depends(get_db)
):
    # Total customers
    total_customers = db.query(
        func.count(Customer.id)
    ).scalar() or 0

    # Total finance accounts
    total_accounts = db.query(
        func.count(FinanceAccount.id)
    ).scalar() or 0

    # Pending extension requests
    pending_extensions = db.query(
        func.count(ExtensionRequest.id)
    ).filter(
        ExtensionRequest.status == "Pending"
    ).scalar() or 0

    # Overdue accounts
    overdue_accounts = db.query(
        func.count(FinanceAccount.id)
    ).filter(
        FinanceAccount.status == "Active",
        FinanceAccount.due_date < date.today()
    ).scalar() or 0

    # Pending reminders
    pending_reminders = db.query(
        func.count(Reminder.id)
    ).filter(
        Reminder.status == "Pending"
    ).scalar() or 0

    return {
        "total_customers": total_customers,
        "total_finance_accounts": total_accounts,
        "pending_extension_requests": pending_extensions,
        "overdue_accounts": overdue_accounts,
        "pending_reminders": pending_reminders
    }
