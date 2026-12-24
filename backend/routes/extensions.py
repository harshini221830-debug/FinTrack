
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from datetime import date

from database.db import ExtensionRequest, FinanceAccount, get_db

router = APIRouter(
    prefix="/extensions",
    tags=["Extension Requests"]
)


class ExtensionRequestCreate(BaseModel):
    account_id: int
    reason: str = Field(min_length=5, max_length=500)
    requested_due_date: date


# Submit a customer extension request
@router.post("/")
def create_extension_request(
    request: ExtensionRequestCreate,
    db: Session = Depends(get_db)
):
    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == request.account_id
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Finance account not found"
        )

    if request.requested_due_date <= account.due_date:
        raise HTTPException(
            status_code=400,
            detail="Requested date must be later than the current due date"
        )

    # Prevent multiple pending requests for one account
    existing_request = db.query(ExtensionRequest).filter(
        ExtensionRequest.account_id == request.account_id,
        ExtensionRequest.status == "Pending"
    ).first()

    if existing_request:
        raise HTTPException(
            status_code=400,
            detail="A pending extension request already exists"
        )

    new_request = ExtensionRequest(
        account_id=request.account_id,
        reason=request.reason,
        requested_due_date=request.requested_due_date
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return {
        "message": "Extension request submitted successfully",
        "request_id": new_request.id,
        "account_id": new_request.account_id,
        "reason": new_request.reason,
        "requested_due_date": new_request.requested_due_date,
        "request_date": new_request.request_date,
        "status": new_request.status
    }


# View extension requests for an account
@router.get("/account/{account_id}")
def get_account_extension_requests(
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

    requests = db.query(ExtensionRequest).filter(
        ExtensionRequest.account_id == account_id
    ).all()

    return requests
