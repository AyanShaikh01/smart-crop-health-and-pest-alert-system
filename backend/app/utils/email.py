import os
import smtplib

from email.message import EmailMessage
from dotenv import load_dotenv


load_dotenv()


SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", 465))
SMTP_EMAIL = os.getenv("SMTP_EMAIL")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")


def send_verification_email(
    receiver_email: str,
    verification_code: str
):

    if not SMTP_HOST:
        raise RuntimeError("SMTP_HOST is missing")

    if not SMTP_EMAIL:
        raise RuntimeError("SMTP_EMAIL is missing")

    if not SMTP_PASSWORD:
        raise RuntimeError("SMTP_PASSWORD is missing")

    message = EmailMessage()

    message["Subject"] = "SCHPAS Email Verification"
    message["From"] = SMTP_EMAIL
    message["To"] = receiver_email

    message.set_content(
        f"""
Hello,

Your SCHPAS verification code is:

{verification_code}

This code expires in 10 minutes.

If you did not create this account, ignore this email.

SCHPAS Team
"""
    )

    with smtplib.SMTP_SSL(
        SMTP_HOST,
        SMTP_PORT
    ) as smtp:

        smtp.login(
            SMTP_EMAIL,
            SMTP_PASSWORD
        )

        smtp.send_message(message)