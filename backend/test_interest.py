from decimal import Decimal
from services.interest_calculator import calculate_simple_interest

result = calculate_simple_interest(
    principal=Decimal("50000"),
    annual_rate=Decimal("12"),
    days=365
)

print("FinTrack Interest Calculation")
print("-----------------------------")
print("Principal:", result["principal"])
print("Interest:", result["interest"])
print("Total Amount:", result["total_amount"])
print("Days:", result["days"])