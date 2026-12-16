import json, re, zipfile, subprocess
from pathlib import Path
from PIL import Image

root = Path("extension")
manifest = json.loads((root/"manifest.json").read_text())
assert manifest["permissions"] == ["storage"] and manifest["manifest_version"] == 3
version = manifest["version"]
assert re.fullmatch(r"\d+\.\d+\.\d+", version), "Expected a three-part release version"
files = {"manifest.json", "settings.html", "settings.js", "settings.css"}
for script in manifest["content_scripts"]:
    assert script["matches"] == ["https://www.icloud.com/applications/notes3/*"] and script["all_frames"]
    files.update(script["js"])
assert files == {"manifest.json","bridge.js","scroll.js","cursor.js","settings.js","settings.css","settings.html"}
for f in files:
    if f.endswith(".js"):
        subprocess.run(["node","--check",root/f],check=True)
source = Path("Notes-Codex-Handoff/handoff/assets/extension-icon.png")
for size in (16,32,48,128):
    filename = f"icons/{size}.png"
    assert manifest["icons"][str(size)] == filename
    files.add(filename)
    if source.exists():
        icon = Image.open(source).convert("RGBA")
        icon.paste((0,0,0,0),(0,0,1254,49))
        icon.resize((size,size),Image.Resampling.LANCZOS).save(root/filename)
    with Image.open(root/filename) as img:
        assert img.size == (size,size) and img.format == "PNG"
        img.verify()
assert files == {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file() and "_metadata" not in p.parts}
out = Path(f"dist/improvements-for-apple-notes-{version}.zip")
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out,"w") as z:
    for f in sorted(files):
        z.writestr(zipfile.ZipInfo(f), (root/f).read_bytes(), zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(out) as z:
    assert set(z.namelist()) == files and all(z.read(f)==(root/f).read_bytes() for f in files)
print(out, len(files), "verified files")
