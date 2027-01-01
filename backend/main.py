
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database.db import Base, engine
from routes.customers import router as customer_router
from routes.finance import router as finance_router
from routes.payments import router as payment_router
from routes.extensions import router as extension_router
from routes.reminders import router as reminder_router
from routes.dashboard import router as dashboard_router
from routes.portal import router as portal_router
from routes.reports import router as reports_router
from routes.employees import router as employee_router

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="FinTrack API",
    description="Smart Finance Management System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://127.0.0.1:5500",
    "http://localhost:5500"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Connect customer API
app.include_router(customer_router)
app.include_router(finance_router)  
app.include_router(payment_router)
app.include_router(extension_router)
app.include_router(reminder_router)
app.include_router(dashboard_router)
app.include_router(portal_router)
app.include_router(reports_router)
app.include_router(employee_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to FinTrack!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "Healthy",
        "project": "FinTrack"
    }
# Mark a reminder as sent
