with open("scripts/live_page.html", encoding="utf-8") as f:
    text = f.read()

import re
print("Forms found:", len(re.findall(r'<form', text)))
for m in re.finditer(r'<input[^>]+name="([^"]+)"[^>]*value="([^"]*)"', text):
    print("Input field:", m.group(1), "Value len:", len(m.group(2)))

# Also check JavaScript variables
for l in text.splitlines():
    if any(k in l for k in ["sFT", "sCtx", "Post", "flowToken", "ServerData"]):
        print("JS Line:", l.strip()[:120])
