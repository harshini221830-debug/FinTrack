from datetime import date, datetime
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
class ExtensionDecision(BaseModel):
    employee_remarks: str = Field(min_length=3, max_length=500)


# View all pending extension requests
@router.get("/pending")
def get_pending_requests(
    db: Session = Depends(get_db)
):
    requests = db.query(ExtensionRequest).filter(
        ExtensionRequest.status == "Pending"
    ).all()

    return requests


# Approve an extension request
@router.put("/{request_id}/approve")
def approve_extension_request(
    request_id: int,
    decision: ExtensionDecision,
    db: Session = Depends(get_db)
):
    request = db.query(ExtensionRequest).filter(
        ExtensionRequest.id == request_id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Extension request not found"
        )

    if request.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="This request has already been processed"
        )

    account = db.query(FinanceAccount).filter(
        FinanceAccount.id == request.account_id
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Finance account not found"
        )

    old_due_date = account.due_date

    account.due_date = request.requested_due_date
    request.status = "Approved"
    request.employee_remarks = decision.employee_remarks
    request.decision_date = datetime.now()

    db.commit()

    return {
        "message": "Extension request approved successfully",
        "request_id": request.id,
        "account_id": account.id,
        "old_due_date": old_due_date,
        "new_due_date": account.due_date,
        "status": request.status,
        "employee_remarks": request.employee_remarks,
        "decision_date": request.decision_date
    }


# Reject an extension request
@router.put("/{request_id}/reject")
def reject_extension_request(
    request_id: int,
    decision: ExtensionDecision,
    db: Session = Depends(get_db)
):
    request = db.query(ExtensionRequest).filter(
        ExtensionRequest.id == request_id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Extension request not found"
        )

    if request.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="This request has already been processed"
        )

    request.status = "Rejected"
    request.employee_remarks = decision.employee_remarks
    request.decision_date = datetime.now()

    db.commit()

    return {
        "message": "Extension request rejected",
        "request_id": request.id,
        "status": request.status,
        "employee_remarks": request.employee_remarks,
        "decision_date": request.decision_date
    }
