"""Confere se as capas externas do catálogo carregam (GET com User-Agent de navegador, como o app faz)."""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
cat = json.loads(Path("C:/Users/User/Desktop/NerdOut/app/src/data/catalog.json").read_text(encoding="utf-8"))
items = [i for i in cat["items"] if i.get("image", "").startswith("http")]
def check(i):
    r = subprocess.run(["curl", "-s", "-o", "NUL", "-w", "%{http_code} %{content_type}", "-L", "--max-time", "20", "-r", "0-2047",
                        "-A", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36", i["image"]], capture_output=True, text=True)
    code, _, ctype = r.stdout.partition(" ")
    ok = code in ("200", "206") and ctype.startswith("image")
    return (i["id"], i["kind"], code, ctype[:20], i["image"]) if not ok else None
with ThreadPoolExecutor(24) as ex:
    bad = [x for x in ex.map(check, items) if x]
by = {}
for b in bad: by[b[2]] = by.get(b[2], 0) + 1
print("externas:", len(items), "falhando:", len(bad), by)
Path(sys.argv[1]).write_text(json.dumps(bad, ensure_ascii=False, indent=1), encoding="utf-8")
for b in bad[:15]: print(b)
