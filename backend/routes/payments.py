
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import date
from decimal import Decimal

from database.db import Payment, FinanceAccount, get_db
from services.interest_calculator import calculate_simple_interest

router = APIRouter(
    prefix="/payments",
    tags=["Payments"]
)


class PaymentCreate(BaseModel):
    account_id: int
    amount: Decimal
    payment_date: date
    payment_method: str
    reference_number: str = None
    notes: str = None


# Create a new payment
@router.post("/")
def create_payment(
    payment: PaymentCreate,
    db: Session = Depends(get_db)
):
    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == payment.account_id
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Finance account not found"
        )

    if payment.amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Payment amount must be greater than zero"
        )

    if payment.payment_method not in [
        "Cash", "UPI", "Bank Transfer"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid payment method"
        )

    # Calculate total repayment
    days = (
        account.due_date - account.agreement_date
    ).days

    calculation = calculate_simple_interest(
        principal=Decimal(str(account.principal_amount)),
        annual_rate=Decimal(str(account.interest_rate)),
        days=days
    )

    # Get previous payments
    payments = db.query(Payment).filter(
        Payment.account_id == payment.account_id
    ).all()

    total_paid = sum(
        (Decimal(str(p.amount)) for p in payments),
        Decimal("0.00")
    )

    remaining_balance = (
        calculation["total_amount"] - total_paid
    )

    # Prevent overpayment
    if payment.amount > remaining_balance:
        raise HTTPException(
            status_code=400,
            detail="Payment exceeds remaining balance"
        )

    # Save payment
    new_payment = Payment(
        account_id=payment.account_id,
        amount=payment.amount,
        payment_date=payment.payment_date,
        payment_method=payment.payment_method,
        reference_number=payment.reference_number,
        notes=payment.notes
    )

    db.add(new_payment)
    db.commit()
    db.refresh(new_payment)

    return {
        "message": "Payment recorded successfully",
        "payment_id": new_payment.id,
        "account_id": new_payment.account_id,
        "amount": new_payment.amount,
        "payment_date": new_payment.payment_date,
        "payment_method": new_payment.payment_method,
        "reference_number": new_payment.reference_number
    }


# Get all payments
@router.get("/")
def get_payments(db: Session = Depends(get_db)):
    return db.query(Payment).all()


# Get payments for a specific account
@router.get("/account/{account_id}")
def get_account_payments(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == account_id
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Finance account not found"
        )

    return db.query(Payment).filter(
        Payment.account_id == account_id
    ).all()


# Calculate account balance
@router.get("/account/{account_id}/balance")
def get_account_balance(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == account_id
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Finance account not found"
        )

    days = (
        account.due_date - account.agreement_date
    ).days

    calculation = calculate_simple_interest(
        principal=Decimal(str(account.principal_amount)),
        annual_rate=Decimal(str(account.interest_rate)),
        days=days
    )

    payments = db.query(Payment).filter(
        Payment.account_id == account_id
    ).all()

    total_paid = sum(
        (Decimal(str(p.amount)) for p in payments),
        Decimal("0.00")
    )

    remaining_balance = (
        calculation["total_amount"] - total_paid
    )

    if remaining_balance < 0:
        status = "Overpaid"
    elif remaining_balance == 0:
        status = "Paid"
    elif total_paid > 0:
        status = "Partially Paid"
    else:
        status = "Pending"

    return {
        "account_id": account_id,
        "total_repayment": calculation["total_amount"],
        "total_paid": total_paid,
        "remaining_balance": remaining_balance,
        "payment_status": status
    }
