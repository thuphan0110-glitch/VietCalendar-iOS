"""Build the bundled iOS WebKit resource. No network dependencies."""
from pathlib import Path
from base64 import b64encode
import hashlib, json, re

ROOT = Path(__file__).resolve().parent
def read(name):
    return (ROOT / name).read_text(encoding="utf8")

def encode(value):
    return b64encode(value).decode('ascii')

def build():
    template = read("index.template.html")
    table = read("lunar_months.json").strip()
    rows = json.loads(table)
    assert len(rows) > 2400 and all(a[0]+a[4] == b[0] for a,b in zip(rows,rows[1:]))
    html = template.replace("/*CSS*/",read("style.css")).replace("/*LUNAR*/",table)
    for key, file in [('CORE','core.js'),('ADAPTER','platform.js'),('DATA','repository.js'),('APP','app.js'),('AGENDA','agenda.js'),('BACKUP','backup.js')]:
        html = html.replace("/*"+key+"*/",read(file))
    for image in ["VIET_CALENDAR_MASTER.svg","favicon.svg","apple-touch-icon_180.png"]:
        html = html.replace("@"+image+"@",encode((ROOT/"brand"/image).read_bytes()))
    [script] = re.findall(r'<script>(.*?)</script>',html,flags=re.S)
    digest = encode(hashlib.sha256(script.encode()).digest())
    html = html.replace("@HASH@",digest)
    assert not re.search(r'/\*[A-Z]+\*/|@HASH@',html)
    target=ROOT/"dist"/"index.html"
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(html.encode())
    print(target.name,target.stat().st_size,hashlib.sha256(target.read_bytes()).hexdigest())

if __name__=="__main__":
    build()
