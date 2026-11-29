# ==============================================================
# Created & Owned by: officialum1
# Suite: umiskills
# Tool: Microsoft Hotmail / Outlook Real-Time IMAP Live Fetcher
# ==============================================================

import sys
import json
import imaplib
import email
from email.header import decode_header
import re
import ssl

IMAP_HOST = "outlook.office365.com"
IMAP_PORT = 993

def clean_header(val):
    if not val:
        return ""
    decoded_parts = decode_header(val)
    res = ""
    for part, enc in decoded_parts:
        if isinstance(part, bytes):
            res += part.decode(enc or "utf-8", errors="ignore")
        else:
            res += str(part)
    return res

def extract_otp(text):
    if not text:
        return None
    # Prioritize 6-digit codes
    m6 = re.search(r'\b([0-9]{6})\b', text)
    if m6:
        return m6.group(1)
    # Check 4-8 digit codes
    m = re.search(r'\b([0-9]{4,8})\b', text)
    return m.group(1) if m else None

def fetch_live_hotmail(user_email, user_password):
    user_email = user_email.strip()
    user_password = user_password.strip()

    ctx = ssl.create_default_context()
    mail = None

    try:
        mail = imaplib.IMAP4_SSL(IMAP_HOST, IMAP_PORT, ssl_context=ctx)
        mail.login(user_email, user_password)
    except imaplib.IMAP4.error as e:
        err_msg = str(e)
        if "AUTHENTICATIONFAILED" in err_msg:
            return {
                "success": False,
                "error": "Microsoft Authentication Failed: Incorrect password or Microsoft security challenge active for this account."
            }
        return {
            "success": False,
            "error": f"Microsoft IMAP Login Error: {err_msg}"
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to connect to Microsoft Live Server: {str(e)}"
        }

    try:
        status, _ = mail.select("INBOX")
        if status != "OK":
            return {
                "success": False,
                "error": "Failed to access INBOX on Microsoft server."
            }

        # Search for all emails
        status, data = mail.search(None, "ALL")
        if status != "OK" or not data or not data[0]:
            return {
                "success": true,
                "count": 0,
                "email": user_email,
                "message": "Connected to Microsoft server successfully! Inbox is currently empty (No emails yet).",
                "latestOtp": None,
                "emails": []
            }

        msg_ids = data[0].split()
        if not msg_ids:
            return {
                "success": True,
                "count": 0,
                "email": user_email,
                "message": "Connected to Microsoft server successfully! Inbox is currently empty.",
                "latestOtp": None,
                "emails": []
            }

        # Get latest message
        latest_id = msg_ids[-1]
        res, msg_data = mail.fetch(latest_id, "(RFC822)")

        if res != "OK" or not msg_data:
            return {
                "success": False,
                "error": "Failed to fetch latest message body from Microsoft."
            }

        raw_email = msg_data[0][1]
        msg = email.message_from_bytes(raw_email)

        subject = clean_header(msg.get("Subject"))
        from_hdr = clean_header(msg.get("From"))
        date_hdr = clean_header(msg.get("Date"))

        body_text = ""
        body_html = ""

        if msg.is_multipart():
            for part in msg.walk():
                ctype = part.get_content_type()
                cdispo = str(part.get("Content-Disposition"))
                if "attachment" in cdispo:
                    continue
                payload = part.get_payload(decode=True)
                if not payload:
                    continue
                charset = part.get_content_charset() or "utf-8"
                decoded_str = payload.decode(charset, errors="ignore")
                if ctype == "text/plain" and not body_text:
                    body_text = decoded_str
                elif ctype == "text/html" and not body_html:
                    body_html = decoded_str
        else:
            payload = msg.get_payload(decode=True)
            if payload:
                charset = msg.get_content_charset() or "utf-8"
                body_text = payload.decode(charset, errors="ignore")

        final_body = body_text or body_html or ""
        detected_otp = extract_otp(subject + " " + final_body)

        mail.close()
        mail.logout()

        return {
            "success": True,
            "email": user_email,
            "syncedCount": len(msg_ids),
            "latestOtp": detected_otp,
            "latestSubject": subject,
            "latestSender": from_hdr,
            "message": f"Real-Time Sync Success! Fetched from Microsoft Live Server ({len(msg_ids)} total emails in inbox).",
            "emailData": {
                "fromName": from_hdr.split("<")[0].replace('"', '').strip() or from_hdr,
                "fromEmail": re.search(r'<([^>]+)>', from_hdr).group(1) if re.search(r'<([^>]+)>', from_hdr) else from_hdr,
                "subject": subject,
                "bodyText": body_text[:1000] if body_text else (body_html[:500] if body_html else ""),
                "bodyHtml": body_html if body_html else f"<p>{body_text}</p>",
                "date": date_hdr,
                "otpCode": detected_otp
            }
        }

    except Exception as e:
        if mail:
            try:
                mail.logout()
            except:
                pass
        return {
            "success": False,
            "error": f"Error parsing live Microsoft email: {str(e)}"
        }

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"success": False, "error": "Usage: python fetch_hotmail_imap.py <email> <password>"}))
        sys.exit(1)

    res = fetch_live_hotmail(sys.argv[1], sys.argv[2])
    print(json.dumps(res))
