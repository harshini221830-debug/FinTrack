
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from database.db import Customer, get_db

router = APIRouter(prefix="/customers", tags=["Customers"])


class CustomerCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None


@router.post("/")
def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):
    existing_customer = db.query(Customer).filter(
        Customer.phone == customer.phone
    ).first()

    if existing_customer:
        raise HTTPException(
            status_code=400,
            detail="Phone number already registered"
        )

    new_customer = Customer(
        name=customer.name,
        phone=customer.phone,
        email=customer.email,
        address=customer.address
    )

    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)

    return {
        "message": "Customer registered successfully",
        "customer": {
            "id": new_customer.id,
            "name": new_customer.name,
            "phone": new_customer.phone,
            "email": new_customer.email,
            "address": new_customer.address
        }
    }


@router.get("/")
def get_customers(db: Session = Depends(get_db)):
    return db.query(Customer).all()

@router.put("/{customer_id}")
def update_customer(
    customer_id: int,
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):
    existing_customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if not existing_customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    duplicate_phone = db.query(Customer).filter(
        Customer.phone == customer.phone,
        Customer.id != customer_id
    ).first()

    if duplicate_phone:
        raise HTTPException(
            status_code=400,
            detail="Phone number already registered"
        )

    existing_customer.name = customer.name
    existing_customer.phone = customer.phone
    existing_customer.email = customer.email
    existing_customer.address = customer.address

    db.commit()
    db.refresh(existing_customer)

    return {
        "message": "Customer updated successfully",
        "customer": {
            "id": existing_customer.id,
            "name": existing_customer.name,
            "phone": existing_customer.phone,
            "email": existing_customer.email,
            "address": existing_customer.address
        }
    }

@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db)
):
    existing_customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if not existing_customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    # Prevent deletion if the customer has finance accounts
    from database.db import FinanceAccount

    linked_account = db.query(FinanceAccount).filter(
        FinanceAccount.customer_id == customer_id
    ).first()

    if linked_account:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete customer because finance accounts are linked"
        )

    db.delete(existing_customer)
    db.commit()

    return {
        "message": "Customer deleted successfully",
        "customer_id": customer_id
    }

