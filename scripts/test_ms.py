import requests
import re
import urllib.parse

url = (
    "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?"
    "client_id=9e5f94bc-e8a4-4e73-b8be-63364c29d753&response_type=code&"
    "redirect_uri=https://login.microsoftonline.com/common/oauth2/nativeclient&"
    "scope=https://graph.microsoft.com/Mail.Read%20offline_access&prompt=login"
)
s = requests.Session()
s.headers.update({"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36"})
r = s.get(url)
print("Length:", len(r.text))
with open("scripts/ms_page.html", "w", encoding="utf-8") as f:
    f.write(r.text)

print("Saved to scripts/ms_page.html")
# Search for interesting variables
for line in r.text.splitlines():
    if any(k in line for k in ["urlPost", "sFT", "sCtx", "flowToken", "ServerData", "$Config"]):
        print("MATCH:", line.strip()[:140])
