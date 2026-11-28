import os
import json, urllib.request

def load_env(path=".env"):
    for line in open(path):
        k, _, v = line.strip().partition("=")
        if k and not k.startswith("#"):
            os.environ.setdefault(k, v)

load_env()
req = urllib.request.Request(
    "https://api.hcompany.ai/v1/chat/completions",
    data=json.dumps({
        "model": "holo3-1-35b-a3b",
        "messages": [{"role": "user", "content": "Say hello in one short sentence."}],
        "max_tokens": 200,
    }).encode(),
    headers={"Authorization": f"Bearer {os.environ['HCOMPANY_API_KEY']}", "Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=60) as r:
    print(r.status)
    print(json.load(r)["choices"][0]["message"])
