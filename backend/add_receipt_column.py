
import sqlite3

connection = sqlite3.connect("fintrack.db")
cursor = connection.cursor()

cursor.execute("PRAGMA table_info(payments)")
columns = [column[1] for column in cursor.fetchall()]

if "receipt_number" not in columns:
    cursor.execute(
        "ALTER TABLE payments ADD COLUMN receipt_number VARCHAR(30)"
    )
    print("Receipt number column added successfully!")
else:
    print("Receipt number column already exists.")

cursor.execute("""
    CREATE UNIQUE INDEX IF NOT EXISTS
    ix_payments_receipt_number_unique
    ON payments(receipt_number)
""")

connection.commit()
connection.close()

print("Database update completed!")
