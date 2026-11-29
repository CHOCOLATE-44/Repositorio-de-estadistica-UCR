"""Comprime PDF con Ghostscript (gratis) para que el repositorio crezca más lento y los
apuntes abran más rápido en el celular.

Baja las imágenes a 150 ppp (texto escaneado sigue legible) y quita duplicados. Solo se
queda con la versión comprimida si ahorra al menos `AHORRO_MINIMO`, conserva el mismo
número de páginas y no pierde texto; si algo falla, deja el archivo como estaba.

Uso:  python scripts/comprimir.py archivo.pdf [...]       (comprime en el lugar)
      python scripts/comprimir.py --simular apuntes/*/*.pdf
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

AHORRO_MINIMO = 0.15  # 15 %
OPCIONES_GS = [
    "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.5", "-dPDFSETTINGS=/ebook",
    "-dColorImageResolution=150", "-dGrayImageResolution=150", "-dMonoImageResolution=300",
    "-dDetectDuplicateImages=true", "-dNOPAUSE", "-dBATCH", "-dQUIET", "-dSAFER",
]


def disponible() -> bool:
    return shutil.which("gs") is not None


def _paginas_y_texto(pdf: Path) -> tuple[int, int] | None:
    """(páginas, caracteres de texto): para comprobar que comprimir no rompió nada."""
    try:
        import logging
        from pypdf import PdfReader
        logging.getLogger("pypdf").setLevel(logging.ERROR)
        lector = PdfReader(str(pdf))
        return len(lector.pages), sum(len(p.extract_text() or "") for p in lector.pages)
    except Exception:
        return None


def comprimir_pdf(pdf: Path, simular: bool = False, timeout: int = 300) -> tuple[int, int]:
    """Devuelve (bytes antes, bytes después). Si no conviene, después == antes."""
    pdf = Path(pdf)
    antes = pdf.stat().st_size
    if not disponible():
        return antes, antes
    with tempfile.TemporaryDirectory() as tmp:
        salida = Path(tmp) / "comprimido.pdf"
        try:
            subprocess.run(["gs", *OPCIONES_GS, f"-sOutputFile={salida}", str(pdf)],
                           check=True, capture_output=True, timeout=timeout)
        except (subprocess.SubprocessError, OSError) as e:
            print(f"Aviso: no se pudo comprimir {pdf.name}: {e}")
            return antes, antes
        despues = salida.stat().st_size if salida.exists() else antes
        if despues > antes * (1 - AHORRO_MINIMO):
            return antes, antes
        original, nuevo = _paginas_y_texto(pdf), _paginas_y_texto(salida)
        if original is None or nuevo is None or nuevo[0] != original[0]:
            return antes, antes  # algo raro: mejor no tocarlo
        if original[1] > 200 and nuevo[1] < 0.9 * original[1]:
            return antes, antes  # perdió texto (el buscador y la IA lo usan)
        if not simular:
            shutil.copyfile(salida, pdf)
        return antes, despues


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("archivos", nargs="+", type=Path)
    ap.add_argument("--simular", action="store_true", help="solo mide, no cambia archivos")
    ap.add_argument("--minimo-mb", type=float, default=0, help="ignora archivos más chicos que esto")
    a = ap.parse_args()
    if not disponible():
        sys.exit("Falta Ghostscript (gs).")
    total_antes = total_despues = 0
    for f in a.archivos:
        if f.suffix.lower() != ".pdf" or f.stat().st_size < a.minimo_mb * 1e6:
            continue
        antes, despues = comprimir_pdf(f, a.simular)
        total_antes, total_despues = total_antes + antes, total_despues + despues
        if despues < antes:
            print(f"{antes / 1e6:6.1f} MB → {despues / 1e6:6.1f} MB  {f}")
    print(f"Total: {total_antes / 1e6:.1f} MB → {total_despues / 1e6:.1f} MB"
          + (" (simulación)" if a.simular else ""))


if __name__ == "__main__":
    main()
