
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date
from decimal import Decimal

from database.db import (
    Customer,
    FinanceAccount,
    Payment,
    ExtensionRequest,
    get_db
)

from services.interest_calculator import calculate_simple_interest


router = APIRouter(
    prefix="/portal",
    tags=["Customer Portal"]
)


@router.get("/customer/{customer_id}")
def get_customer_portal(
    customer_id: int,
    db: Session = Depends(get_db)
):
    # Find customer
    customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    # Get customer's finance accounts
    accounts = db.query(FinanceAccount).filter(
        FinanceAccount.customer_id == customer_id
    ).all()

    account_details = []

    for account in accounts:

        # Calculate total repayment
        days = (
            account.due_date - account.agreement_date
        ).days

        calculation = calculate_simple_interest(
            Decimal(str(account.principal_amount)),
            Decimal(str(account.interest_rate)),
            days
        )

        total_repayment = calculation["total_amount"]

        # Calculate total paid
        total_paid = db.query(
            func.sum(Payment.amount)
        ).filter(
            Payment.account_id == account.id
        ).scalar() or Decimal("0.00")

        total_paid = Decimal(str(total_paid))

        remaining_balance = (
            total_repayment - total_paid
        )

        if remaining_balance < 0:
            remaining_balance = Decimal("0.00")

        # Determine payment status
        if remaining_balance <= Decimal("0.00"):
            payment_status = "Paid"

        elif account.due_date < date.today():
            payment_status = "Overdue"

        elif total_paid > Decimal("0.00"):
            payment_status = "Partially Paid"

        else:
            payment_status = "Pending"

        # Get payment history
        payments = db.query(Payment).filter(
            Payment.account_id == account.id
        ).order_by(
            Payment.payment_date.desc(),
            Payment.id.desc()
        ).all()

        payment_history = []

        for payment in payments:
            payment_history.append({
                "payment_id": payment.id,
                "receipt_number": payment.receipt_number,
                "amount": float(payment.amount),
                "payment_date": payment.payment_date.isoformat(),
                "payment_method": payment.payment_method,
                "reference_number": payment.reference_number
            })

        # Get extension request history
        extensions = db.query(ExtensionRequest).filter(
            ExtensionRequest.account_id == account.id
        ).order_by(
            ExtensionRequest.request_date.desc()
        ).all()

        extension_history = []

        for extension in extensions:
            extension_history.append({
                "request_id": extension.id,
                "reason": extension.reason,
                "requested_due_date": (
                    extension.requested_due_date.isoformat()
                ),
                "status": extension.status,
                "request_date": (
                    extension.request_date.isoformat()
                    if extension.request_date else None
                ),
                "employee_remarks": extension.employee_remarks
            })

        account_details.append({
            "account_id": account.id,
            "principal_amount": float(account.principal_amount),
            "interest_rate": float(account.interest_rate),
            "payment_frequency": account.payment_frequency,
            "agreement_date": account.agreement_date.isoformat(),
            "due_date": account.due_date.isoformat(),
            "total_repayment": float(total_repayment),
            "total_paid": float(total_paid),
            "remaining_balance": float(remaining_balance),
            "payment_status": payment_status,
            "payment_history": payment_history,
            "extension_history": extension_history
        })

    return {
        "customer": {
            "customer_id": customer.id,
            "name": customer.name,
            "phone": customer.phone,
            "email": customer.email,
            "address": customer.address
        },
        "total_finance_accounts": len(account_details),
        "finance_accounts": account_details
    }

