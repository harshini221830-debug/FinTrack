
from sqlalchemy import DateTime
from datetime import datetime
from sqlalchemy import Column, Integer, String, Date, ForeignKey, Numeric, Boolean
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# SQLite database connection
DATABASE_URL = "sqlite:///./fintrack.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

# Database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class for database models
Base = declarative_base()


# Database session dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

from sqlalchemy import Column, Integer, String

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(15), unique=True, nullable=False)
    email = Column(String(100), nullable=True)
    address = Column(String(250), nullable=True)


class FinanceAccount(Base):
    __tablename__ = "finance_accounts"

    id = Column(Integer, primary_key=True, index=True)

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False
    )

    principal_amount = Column(Numeric(12, 2), nullable=False)

    interest_rate = Column(Numeric(5, 2), nullable=False)

    payment_frequency = Column(String(20), nullable=False)

    agreement_date = Column(Date, nullable=False)

    due_date = Column(Date, nullable=False)

    status = Column(String(20), default="Active")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    account_id = Column(
        Integer,
        ForeignKey("finance_accounts.id"),
        nullable=False
    )

    amount = Column(Numeric(12, 2), nullable=False)

    payment_date = Column(Date, nullable=False)

    payment_method = Column(String(30), nullable=False)

    reference_number = Column(String(100), nullable=True)

    receipt_number = Column(
        String(30),
        unique=True,
        nullable=True
    )

    notes = Column(String(250), nullable=True)

class ExtensionRequest(Base):
    __tablename__ = "extension_requests"

    id = Column(Integer, primary_key=True, index=True)

    account_id = Column(
        Integer,
        ForeignKey("finance_accounts.id"),
        nullable=False
    )

    reason = Column(String(500), nullable=False)

    requested_due_date = Column(Date, nullable=False)

    request_date = Column(
        DateTime,
        default=datetime.now,
        nullable=False
    )

    status = Column(
        String(20),
        default="Pending",
        nullable=False
    )
    decision_date = Column(DateTime, nullable=True)

    employee_remarks = Column(String(500), nullable=True)
class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(
        Integer,
        ForeignKey("finance_accounts.id"),
        nullable=False
    )
    reminder_type = Column(String(30), nullable=False)
    message = Column(String(500), nullable=False)
    reminder_date = Column(DateTime, default=datetime.now, nullable=False)
    status = Column(String(20), default="Pending", nullable=False)
    is_sent = Column(Boolean, default=False, nullable=False)

# Employee Management Model

class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    phone = Column(String(15), unique=True, nullable=False)

    email = Column(String(100), unique=True, nullable=True)

    designation = Column(String(100), nullable=False)

    department = Column(String(100), nullable=True)

    joining_date = Column(Date, nullable=False)

    status = Column(
        String(20),
        default="Active",
        nullable=False
    )
