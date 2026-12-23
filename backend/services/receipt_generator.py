
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER


def generate_receipt(payment, account, customer):

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=50,
        bottomMargin=50
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ReceiptTitle",
        parent=styles["Title"],
        alignment=TA_CENTER,
        textColor=colors.HexColor("#17365D"),
        fontSize=22
    )

    story = []

    story.append(Paragraph("FINTRACK", title_style))
    story.append(Paragraph(
        "Payment Receipt",
        styles["Heading2"]
    ))

    story.append(Spacer(1, 20))

    receipt_number = payment.receipt_number or "Not generated"

    data = [
        ["Receipt Number", receipt_number],
        ["Payment ID", str(payment.id)],
        ["Customer Name", customer.name],
        ["Phone Number", customer.phone],
        ["Finance Account ID", str(account.id)],
        ["Principal Amount", f"Rs. {account.principal_amount}"],
        ["Interest Rate", f"{account.interest_rate}%"],
        ["Payment Amount", f"Rs. {payment.amount}"],
        ["Payment Date", str(payment.payment_date)],
        ["Payment Method", payment.payment_method],
        ["Reference Number", payment.reference_number or "N/A"],
        ["Account Due Date", str(account.due_date)]
    ]

    table = Table(data, colWidths=[180, 280])

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EAF0F8")),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#222222")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("PADDING", (0, 0), (-1, -1), 10),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE")
    ]))

    story.append(table)
    story.append(Spacer(1, 30))

    story.append(Paragraph(
        "Thank you for your payment!",
        styles["Heading3"]
    ))

    story.append(Paragraph(
        "This is a computer-generated receipt.",
        styles["Normal"]
    ))

    document.build(story)

    buffer.seek(0)

    return buffer
