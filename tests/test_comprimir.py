import io
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import comprimir  # noqa: E402


def pdf_de_fotos(paginas=2) -> bytes:
    """PDF «escaneado» pesado: fotos con ruido a 300 ppp."""
    import random
    from PIL import Image
    random.seed(1)
    imgs = []
    for _ in range(paginas):
        img = Image.effect_noise((2550, 3300), 40).convert("RGB")
        imgs.append(img)
    buf = io.BytesIO()
    imgs[0].save(buf, "PDF", save_all=True, append_images=imgs[1:], resolution=300, quality=95)
    return buf.getvalue()


@unittest.skipUnless(shutil.which("gs"), "Ghostscript no está instalado")
class PruebasComprimir(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())

    def test_escaneo_pesado_se_achica_y_conserva_paginas(self):
        from pypdf import PdfReader
        f = self.dir / "escaneo.pdf"
        f.write_bytes(pdf_de_fotos(2))
        antes, despues = comprimir.comprimir_pdf(f)
        self.assertLess(despues, antes * 0.85)
        self.assertEqual(f.stat().st_size, despues)
        self.assertEqual(len(PdfReader(str(f)).pages), 2)

    def test_simular_no_cambia_el_archivo(self):
        f = self.dir / "escaneo.pdf"
        datos = pdf_de_fotos(1)
        f.write_bytes(datos)
        comprimir.comprimir_pdf(f, simular=True)
        self.assertEqual(f.read_bytes(), datos)

    def test_pdf_danado_queda_igual(self):
        f = self.dir / "roto.pdf"
        f.write_bytes(b"%PDF-1.4 esto no es un pdf")
        antes, despues = comprimir.comprimir_pdf(f)
        self.assertEqual(antes, despues)
        self.assertEqual(f.read_bytes(), b"%PDF-1.4 esto no es un pdf")


class PruebaSinGhostscript(unittest.TestCase):
    def test_sin_gs_no_hace_nada(self):
        f = Path(tempfile.mkdtemp()) / "a.pdf"
        f.write_bytes(b"%PDF")
        orig = comprimir.shutil.which
        comprimir.shutil.which = lambda _: None
        try:
            self.assertEqual(comprimir.comprimir_pdf(f), (4, 4))
        finally:
            comprimir.shutil.which = orig


if __name__ == "__main__":
    unittest.main()
