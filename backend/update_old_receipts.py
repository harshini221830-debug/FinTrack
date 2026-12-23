
import sqlite3

connection = sqlite3.connect("fintrack.db")
cursor = connection.cursor()

cursor.execute("""
    SELECT id, payment_date
    FROM payments
    WHERE receipt_number IS NULL
""")

payments = cursor.fetchall()

for payment_id, payment_date in payments:
    year = payment_date[:4]

    receipt_number = (
        f"FT-{year}-LEGACY-{payment_id:06d}"
    )

    cursor.execute("""
        UPDATE payments
        SET receipt_number = ?
        WHERE id = ?
    """, (receipt_number, payment_id))

    print(
        f"Payment {payment_id}: {receipt_number}"
    )

connection.commit()
connection.close()

print("Old payment receipts updated successfully!")
