import json
import re
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "novedades.json"
PAGES = ROOT / "actividades"
SITE = "https://asociaciongeenius.es"
MARKER = "<!-- Página generada desde data/novedades.json. No editar a mano. -->"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
MONTHS = (
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
)


def text(value):
    return value.strip() if isinstance(value, str) else ""


def safe_url(value):
    value = text(value)
    if not value:
        return ""
    parsed = urlsplit(value)
    if parsed.scheme == "https" and parsed.netloc:
        return value
    if value.startswith("/") and not value.startswith("//") and not parsed.scheme:
        return value
    raise ValueError(f"URL no válida: {value}")


def images(activity):
    result = []
    seen = set()
    main = activity.get("foto")
    if main:
        if isinstance(main, dict):
            main = dict(main)
            main["alt"] = main.get("alt") or activity.get("fotoAlt")
        else:
            main = {"imagen": main, "alt": activity.get("fotoAlt")}
    photos = [main] + (activity.get("fotos") or [])
    for photo in photos:
        if not photo:
            continue
        if isinstance(photo, str):
            photo = {"imagen": photo}
        src = safe_url(photo.get("imagen") or photo.get("src"))
        if not src or src in seen:
            continue
        seen.add(src)
        alt = text(photo.get("alt")) or f"Foto {len(result) + 1} de {text(activity.get('titulo'))}"
        result.append((src, alt))
    return result


def page_html(activity):
    title = text(activity.get("titulo"))
    if not title:
        raise ValueError("Hay una actividad sin título.")
    slug = text(activity.get("slug"))
    if not SLUG.fullmatch(slug):
        raise ValueError(f"Dirección no válida para {title}: {slug!r}")
    try:
        day = date.fromisoformat(text(activity.get("fecha")))
    except ValueError as exc:
        raise ValueError(f"Fecha no válida para {title}") from exc
    date_text = f"{day.day} de {MONTHS[day.month - 1]} de {day.year}"
    kind = activity.get("tipo")
    if kind not in ("proxima", "realizada"):
        raise ValueError(f"Tipo no válido para {title}: {kind!r}")
    category = "Próxima actividad" if kind == "proxima" else "Actividad realizada"
    url = f"{SITE}/actividades/{slug}.html"
    description = re.sub(r"\s+", " ", text(activity.get("descripcion")))
    if not description:
        description = f"{title}. {category} de GEENIUS, asociación de estudiantes de energía de la ETSI Sevilla."
    description = description[:157].rstrip() + ("…" if len(description) > 157 else "")
    photos = images(activity)
    image = photos[0][0] if photos else "/images/og-image.jpg"
    if image.startswith("/"):
        image = SITE + image
    esc = lambda value: escape(value, quote=True)
    sections = []
    for key, label in (("objetivos", "Objetivos"), ("aprendizajes", "Aprendizajes"),
                       ("experiencia", "Experiencia de los participantes")):
        value = text(activity.get(key))
        if value:
            sections.append(f"<section><h2>{label}</h2><p>{esc(value)}</p></section>")
    description_body = text(activity.get("descripcion"))
    if description_body:
        sections.insert(0, f"<section><h2>Sobre la actividad</h2><p>{esc(description_body)}</p></section>")
    place = text(activity.get("lugar"))
    place_html = f'<p class="place"><strong>Lugar:</strong> {esc(place)}</p>' if place else ""
    registration = safe_url(activity.get("inscripcion"))
    if registration and not registration.startswith("https://"):
        raise ValueError(f"La inscripción de {title} debe utilizar https.")
    registration_html = (f'<a class="button" href="{esc(registration)}" target="_blank" rel="noopener noreferrer">'
                         "Inscribirse</a>") if registration else ""
    gallery = ""
    if photos:
        figures = []
        for i, (src, alt) in enumerate(photos):
            loading = "eager" if i == 0 else "lazy"
            figures.append(f'<a href="{esc(src)}" target="_blank" rel="noopener noreferrer" '
                           f'aria-label="Ampliar: {esc(alt)}"><img src="{esc(src)}" '
                           f'alt="{esc(alt)}" loading="{loading}" decoding="async"></a>')
        gallery = ('<section class="gallery-section"><h2>Fotografías</h2>'
                   '<p>Selecciona una fotografía para ampliarla.</p><div class="gallery">'
                   + "\n".join(figures) + "</div></section>")
    return f"""<!doctype html>
{MARKER}
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#08101f">
  <title>{esc(title)} | GEENIUS</title>
  <meta name="description" content="{esc(description)}">
  <link rel="canonical" href="{esc(url)}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="es_ES">
  <meta property="og:site_name" content="GEENIUS">
  <meta property="og:title" content="{esc(title)} | GEENIUS">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:url" content="{esc(url)}">
  <meta property="og:image" content="{esc(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/images/logos/favicon.png" type="image/png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@300..800&family=Geist+Mono:wght@400..600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/actividades/estilos.css">
</head>
<body>
  <header class="site-header">
    <a class="brand" href="/" aria-label="GEENIUS, ir al inicio"><img src="/images/logos/logo-geenius-claro.webp" alt="GEENIUS" width="413" height="223"></a>
    <a class="back" href="/#noticias">Todas las actividades</a>
  </header>
  <main>
    <article>
      <header class="activity-header">
        <p class="eyebrow">{category}</p>
        <h1>{esc(title)}</h1>
        <time datetime="{day.isoformat()}">{date_text}</time>
{f"        {place_html}" if place_html else ""}
      </header>
      <div class="content">{"".join(sections)}{registration_html}</div>
      {gallery}
    </article>
  </main>
  <footer><a href="/#noticias">← Volver a Novedades</a><a href="/#contacto">Contacto</a></footer>
  <script data-goatcounter="https://asociaciongeenius.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</body>
</html>
"""


def write_if_changed(path, content):
    if not path.exists() or path.read_text(encoding="utf-8") != content:
        path.write_text(content, encoding="utf-8", newline="\n")
        print(f"Actualizado: {path.relative_to(ROOT)}")


def main():
    activities = json.loads(DATA.read_text(encoding="utf-8"))["actividades"]
    pages = {}
    for activity in activities:
        slug = text(activity.get("slug"))
        html = page_html(activity)
        if slug in pages:
            raise ValueError(f"Dirección repetida: {slug}")
        pages[slug] = html

    PAGES.mkdir(exist_ok=True)
    for slug, html in pages.items():
        path = PAGES / f"{slug}.html"
        if path.exists() and MARKER not in path.read_text(encoding="utf-8"):
            raise ValueError(f"No se sobrescribirá la página manual {path}")
        write_if_changed(path, html)
    for path in PAGES.glob("*.html"):
        if path.stem not in pages and MARKER in path.read_text(encoding="utf-8"):
            path.unlink()
            print(f"Eliminada página generada: {path.relative_to(ROOT)}")

    locations = [f"{SITE}/"] + [f"{SITE}/actividades/{slug}.html" for slug in sorted(pages)]
    entries = "\n".join(f"  <url><loc>{escape(url)}</loc></url>" for url in locations)
    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n'
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
               f'{entries}\n</urlset>\n')
    write_if_changed(ROOT / "sitemap.xml", sitemap)
    print(f"Generadas {len(pages)} páginas de actividades.")


if __name__ == "__main__":
    main()
