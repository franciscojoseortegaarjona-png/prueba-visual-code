import importlib.util
import json
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch


ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("generator", ROOT / "scripts" / "update_sitemap_lastmod.py")
generator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generator)


class GenerateActivitiesTest(unittest.TestCase):
    def test_generation_updates_pages_and_sitemap_without_touching_manual_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            data = root / "novedades.json"
            pages = root / "actividades"
            pages.mkdir()
            manual = pages / "manual.html"
            manual.write_text("manual", encoding="utf-8")
            activity = {
                "slug": "visita-2026", "titulo": "Visita & energía", "fecha": "2026-11-06",
                "tipo": "realizada", "descripcion": "Texto real", "foto": "/images/foto.jpg"
            }
            data.write_text(json.dumps({"actividades": [activity]}), encoding="utf-8")
            with patch.multiple(generator, ROOT=root, DATA=data, PAGES=pages):
                generator.main()
                page = pages / "visita-2026.html"
                html = page.read_text(encoding="utf-8")
                self.assertIn("Visita &amp; energía", html)
                self.assertIn("Texto real", html)
                self.assertIn('/images/foto.jpg', html)
                sitemap = ET.parse(root / "sitemap.xml")
                locations = [element.text for element in sitemap.findall("{*}url/{*}loc")]
                self.assertEqual(locations, [
                    "https://asociaciongeenius.es/",
                    "https://asociaciongeenius.es/actividades/visita-2026.html",
                ])
                before = page.stat().st_mtime_ns
                generator.main()
                self.assertEqual(before, page.stat().st_mtime_ns)
                activity["descripcion"] = "Texto actualizado"
                data.write_text(json.dumps({"actividades": [activity]}), encoding="utf-8")
                generator.main()
                self.assertIn("Texto actualizado", page.read_text(encoding="utf-8"))
                data.write_text(json.dumps({"actividades": []}), encoding="utf-8")
                generator.main()
                self.assertFalse(page.exists())
                self.assertEqual(manual.read_text(encoding="utf-8"), "manual")

    def test_duplicate_slug_fails_before_writing(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            data = root / "novedades.json"
            activity = {"slug": "visita", "titulo": "Visita", "fecha": "2026-11-06", "tipo": "realizada"}
            data.write_text(json.dumps({"actividades": [activity, activity]}), encoding="utf-8")
            with patch.multiple(generator, ROOT=root, DATA=data, PAGES=root / "actividades"):
                with self.assertRaisesRegex(ValueError, "Dirección repetida"):
                    generator.main()
                self.assertFalse((root / "actividades").exists())

    def test_untrusted_registration_url_is_rejected(self):
        activity = {
            "slug": "visita", "titulo": "Visita", "fecha": "2026-11-06",
            "tipo": "proxima", "inscripcion": "javascript:alert(1)"
        }
        with self.assertRaisesRegex(ValueError, "URL no válida"):
            generator.page_html(activity)


if __name__ == "__main__":
    unittest.main()
