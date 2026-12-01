from datetime import datetime, timezone
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent.parent
SITEMAP = ROOT / "sitemap.xml"


def main() -> None:
    contenido = SITEMAP.read_text(encoding="utf-8")
    fecha = datetime.now(timezone.utc).date().isoformat()
    actualizado, cambios = re.subn(
        r"(<lastmod>)\d{4}-\d{2}-\d{2}(</lastmod>)",
        rf"\g<1>{fecha}\g<2>",
        contenido,
    )
    if not cambios:
        raise ValueError("No se encontró ninguna fecha <lastmod> válida en sitemap.xml")
    if actualizado != contenido:
        SITEMAP.write_text(actualizado, encoding="utf-8")
        print(f"Sitemap actualizado: {fecha}")
    else:
        print(f"Sitemap ya actualizado: {fecha}")


if __name__ == "__main__":
    main()
