"""Stamp sw.js with a version hash of the app files. Run after changing any app file."""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
sw = root / 'sw.js'
src = sw.read_text()
files = re.search(r"const SHELL = \[(.*?)\];", src, re.S).group(1)
h = hashlib.sha256()
for name in re.findall(r"'([^']+)'", files):
    p = root / ('index.html' if name == './' else name)
    h.update(p.read_bytes())
sw.write_text(re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{h.hexdigest()[:12]}';", src))
print('sw.js version', h.hexdigest()[:12])
