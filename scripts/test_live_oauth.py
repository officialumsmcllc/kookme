import requests
import re
import urllib.parse
import json

email = "kaazkoepnick58@outlook.com"
password = "gfxgkfh8719"

# Public client id
CLIENT_ID = "9e5f94bc-e8a4-4e73-b8be-63364c29d753"
REDIRECT_URI = "https://login.microsoftonline.com/common/oauth2/nativeclient"
SCOPE = "https://graph.microsoft.com/Mail.Read offline_access"

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
})

# Endpoint 1: login.live.com oauth20_authorize
url = (
    f"https://login.live.com/oauth20_authorize.srf?"
    f"client_id={CLIENT_ID}&response_type=code&redirect_uri={urllib.parse.quote(REDIRECT_URI)}"
    f"&scope={urllib.parse.quote(SCOPE)}&prompt=login"
)

r1 = session.get(url, allow_redirects=True)
print("Page 1 URL:", r1.url)
print("Page 1 Status:", r1.status_code)
with open("scripts/live_page.html", "w", encoding="utf-8") as pf:
    pf.write(r1.text)
print("Saved live_page.html, size:", len(r1.text))

# Check for PPFT
ppft_match = re.search(r'name="PPFT"[^>]+value="([^"]+)"', r1.text) or re.search(r'value="([^"]+)"[^>]+name="PPFT"', r1.text)
if not ppft_match:
    ppft_match = re.search(r'"sFT":"([^"]+)"', r1.text)

if ppft_match:
    ppft = ppft_match.group(1)
    print("PPFT Extracted successfully! Length:", len(ppft))
    
    url_match = re.search(r'urlPost:\s*[\'"]([^\'"]+)[\'"]', r1.text) or re.search(r'action="([^"]+)"', r1.text)
    post_url = url_match.group(1) if url_match else "https://login.live.com/ppsecure/post.srf"
    print("Post URL:", post_url)
    
    login_data = {
        "login": email,
        "passwd": password,
        "PPFT": ppft,
        "PPSX": "Passp",
        "SI": "Sign in",
        "type": "11",
        "NewUser": "1",
        "LoginOptions": "3",
        "i13": "0",
    }
    
    r2 = session.post(post_url, data=login_data, allow_redirects=True)
    print("Page 2 URL:", r2.url)
    
    if "nativeclient?code=" in r2.url:
        auth_code = r2.url.split("code=")[1].split("&")[0]
        print("\n*** AUTH CODE FOUND! ***", auth_code[:30], "...")
        
        # Exchange code for token
        tok_res = requests.post(
            "https://login.microsoftonline.com/common/oauth2/v2.0/token",
            data={
                "client_id": CLIENT_ID,
                "grant_type": "authorization_code",
                "code": auth_code,
                "redirect_uri": REDIRECT_URI,
                "scope": SCOPE,
            }
        )
        print("Token Status:", tok_res.status_code)
        tok_data = tok_res.json()
        print("TOKEN DATA:", tok_data)
    else:
        # Check what page Microsoft showed
        print("Page 2 Title:", re.search(r'<title>([^<]+)</title>', r2.text).group(1) if re.search(r'<title>([^<]+)</title>', r2.text) else "No Title")
        # Check for error or challenge
        for err_pattern in [r'id="usernameError"[^>]*>([^<]+)<', r'id="passwordError"[^>]*>([^<]+)<', r'class="alert-error"[^>]*>([^<]+)<']:
            m_err = re.search(err_pattern, r2.text)
            if m_err:
                print("Microsoft Error Message:", m_err.group(1).strip())
                break
        else:
            # Check if consent screen was reached (id="idBtn_Accept" or similar)
            if "idBtn_Accept" in r2.text or "consent" in r2.text.lower():
                print("Consent Screen Reached! Need to auto-accept...")
            else:
                print("Snippet:", r2.text[:300].replace('\n', ' '))
else:
    print("PPFT not found on live.com page 1")
