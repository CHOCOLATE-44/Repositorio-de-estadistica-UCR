import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "scripts"))

from construir_sitio import ARCHIVOS_VERSIONADOS, versionar  # noqa: E402


class PruebasVersion(unittest.TestCase):
    def test_versiona_estilos_y_scripts(self):
        html = versionar((RAIZ / "sitio" / "index.html").read_text(encoding="utf-8"), "abc123")
        for nombre in ARCHIVOS_VERSIONADOS:
            self.assertIn(f"{nombre}?v=abc123", html)
            self.assertNotIn(f'"{nombre}"', html)

    def test_visor_tambien(self):
        html = versionar((RAIZ / "sitio" / "visor.html").read_text(encoding="utf-8"), "abc123")
        self.assertIn('href="estilos.css?v=abc123"', html)


if __name__ == "__main__":
    unittest.main()
