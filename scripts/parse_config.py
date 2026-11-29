import json
import re

with open("scripts/ms_page.html", encoding="utf-8") as f:
    text = f.read()

m = re.search(r'\$Config=({.*?});', text)
if m:
    data = json.loads(m.group(1))
    print("Keys:", list(data.keys())[:15])
    print("urlPost:", data.get("urlPost"))
    print("sFT:", (data.get("sFT") or "")[:40])
    print("urlGetCredentialType:", data.get("urlGetCredentialType"))
else:
    print("Not found")
