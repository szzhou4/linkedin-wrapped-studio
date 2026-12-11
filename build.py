"""Pack the offline app and its vendored assets into one static index.html."""
from base64 import b64encode
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def data(name):
    return b64encode((ROOT / name).read_bytes()).decode("ascii")


font_faces = []
for name, weight, family in [
    ("Archivo-Regular", 400, "Archivo"),
    ("Archivo-Semibold", 650, "Archivo"),
    ("Archivo-ExtraBold", 800, "Archivo"),
    ("Archivo-ExpandedBlack", 900, "Archivo"),
    ("SpaceMono-Regular", 400, "Space Mono"),
]:
    font_faces.append(
        f"@font-face {{font-family:'{family}';src:url(data:font/ttf;base64,{data('assets/'+name+'.ttf')}) "
        f"format('truetype');font-weight:{weight};font-display:swap}}"
    )

css = "\n".join(font_faces) + "\n" + re.sub(r"^@font-face[^\n]*\n", "", read("studio.css"), flags=re.MULTILINE)
js = "\n".join(read(p) for p in ["vendor/fflate.js", "vendor/jspdf.js", "analytics.js", "slides.js", "studio.js"])
js = re.sub(r"^//# sourceMappingURL=[^\n]+", "", js, flags=re.MULTILINE)
js = re.sub(r"</script", r"<\\/script", js, flags=re.IGNORECASE)
js = js.replace("__SAMPLE__", data("assets/example.xlsx"))
licenses = "\n".join(read(p) for p in [
    "vendor/fflate-LICENSE", "vendor/jspdf-LICENSE", "assets/Archivo-OFL.txt", "assets/SpaceMono-OFL.txt"
])
# Keep the licenses available even when the built HTML is distributed on its own.
notice = "<!-- Bundled software and font licenses\n" + licenses.replace("--", "—") + "\n-->\n"
page = read("index.template.html").replace("__STYLES__", css).replace(
    "__COVER__", "data:image/png;base64," + data("assets/example-cover.png")
).replace("__SCRIPT__", js)
out = ROOT / "docs"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(page.replace("<html lang=\"en\">", notice + "<html lang=\"en\">", 1), encoding="utf-8")
(out / ".nojekyll").touch()
print(out / "index.html")
