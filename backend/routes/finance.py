
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import date
from decimal import Decimal

from database.db import FinanceAccount, Customer, get_db
from services.interest_calculator import calculate_simple_interest

router = APIRouter(
    prefix="/finance",
    tags=["Finance Accounts"]
)


class FinanceAccountCreate(BaseModel):
    customer_id: int
    principal_amount: Decimal
    interest_rate: Decimal
    payment_frequency: str
    agreement_date: date
    due_date: date


@router.post("/")
def create_finance_account(
    account: FinanceAccountCreate,
    db: Session = Depends(get_db)
):
    customer = db.query(Customer).filter(
        Customer.id == account.customer_id
    ).first()

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    if account.principal_amount <= 0:
        raise HTTPException(status_code=400, detail="Principal amount must be greater than zero")

    if account.interest_rate < 0:
        raise HTTPException(status_code=400, detail="Interest rate cannot be negative")

    if account.due_date <= account.agreement_date:
        raise HTTPException(status_code=400, detail="Due date must be after agreement date")

    if account.payment_frequency not in ["Monthly", "Weekly", "Daily"]:
        raise HTTPException(status_code=400, detail="Invalid payment frequency")

    new_account = FinanceAccount(
        customer_id=account.customer_id,
        principal_amount=account.principal_amount,
        interest_rate=account.interest_rate,
        payment_frequency=account.payment_frequency,
        agreement_date=account.agreement_date,
        due_date=account.due_date
    )

    db.add(new_account)
    db.commit()
    db.refresh(new_account)

    return {
        "message": "Finance account created successfully",
        "account_id": new_account.id,
        "customer_id": new_account.customer_id,
        "principal_amount": new_account.principal_amount,
        "interest_rate": new_account.interest_rate,
        "payment_frequency": new_account.payment_frequency,
        "agreement_date": new_account.agreement_date,
        "due_date": new_account.due_date,
        "status": new_account.status
    }


@router.get("/")
def get_finance_accounts(db: Session = Depends(get_db)):
    return db.query(FinanceAccount).all()


@router.get("/customer/{customer_id}")
def get_customer_finance_accounts(
    customer_id: int,
    db: Session = Depends(get_db)
):
    customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    accounts = db.query(FinanceAccount).filter(
        FinanceAccount.customer_id == customer_id
    ).all()

    return accounts


@router.get("/{account_id}/calculation")
def calculate_account_interest(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == account_id
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Finance account not found")

    days = (account.due_date - account.agreement_date).days

    result = calculate_simple_interest(
        principal=Decimal(str(account.principal_amount)),
        annual_rate=Decimal(str(account.interest_rate)),
        days=days
    )

    return {
        "account_id": account.id,
        "customer_id": account.customer_id,
        "principal_amount": result["principal"],
        "interest_rate": account.interest_rate,
        "duration_days": result["days"],
        "interest_amount": result["interest"],
        "total_repayment_amount": result["total_amount"]
    }
