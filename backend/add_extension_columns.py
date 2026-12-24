
from sqlalchemy import inspect, text
from database.db import engine

# Check existing columns
inspector = inspect(engine)

columns = [
    column["name"]
    for column in inspector.get_columns("extension_requests")
]

# Add decision_date if missing
with engine.begin() as connection:

    if "decision_date" not in columns:
        connection.execute(text(
            "ALTER TABLE extension_requests "
            "ADD COLUMN decision_date DATETIME"
        ))
        print("decision_date column added")

    if "employee_remarks" not in columns:
        connection.execute(text(
            "ALTER TABLE extension_requests "
            "ADD COLUMN employee_remarks VARCHAR(500)"
        ))
        print("employee_remarks column added")

print("Database update completed successfully!")
