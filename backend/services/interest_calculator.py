from decimal import Decimal, ROUND_HALF_UP


def calculate_simple_interest(
    principal: Decimal,
    annual_rate: Decimal,
    days: int
):
    """
    Calculate simple interest using the annual interest rate.
    Prototype convention: 365 days per year.
    """

    if principal <= 0:
        raise ValueError("Principal must be greater than zero")

    if annual_rate < 0:
        raise ValueError("Interest rate cannot be negative")

    if days <= 0:
        raise ValueError("Number of days must be greater than zero")

    interest = (
        principal * annual_rate * Decimal(days)
    ) / Decimal("36500")

    interest = interest.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    total_amount = principal + interest

    return {
        "principal": principal,
        "interest": interest,
        "total_amount": total_amount,
        "days": days
    }