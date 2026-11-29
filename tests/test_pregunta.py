import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import responder_pregunta as rp  # noqa: E402

PAGINA = "https://o.github.io/r/"


def apunte(curso, titulo, votos=0, promedio=None, puntaje=3.5, fecha="2026-10-01"):
    return {"curso": curso, "titulo": titulo, "autor": "ana", "fecha": fecha, "ruta": f"apuntes/{curso}/{titulo}.pdf",
            "votos": votos, "promedio": promedio, "puntaje_ranking": puntaje, "opiniones": []}


def datos(*apuntes):
    return {"repositorio": "o/r", "rama": "main", "apuntes": list(apuntes), "cursos": [
        {"sigla": "XS-2130", "nombre": "Modelos de regresión aplicados", "alias": ["regresión"]},
        {"sigla": "XS-3150", "nombre": "Diseño de experimentos", "alias": ["DOE"]},
        {"sigla": "XS-0122", "nombre": "Modelos probabilísticos 1", "alias": []},
    ]}


class PruebasResumen(unittest.TestCase):
    def resumen(self, d):
        return {f["curso"].split()[0]: f for f in rp.resumen_cursos(d, PAGINA)}

    def test_curso_sin_apuntes(self):
        r = self.resumen(datos())["XS-0122"]
        self.assertEqual((r["apuntes"], r["apuntes_con_votos"]), (0, 0))
        self.assertNotIn("mejor", r)
        self.assertIn("template=subir-apunte.yml", r["url_subir"])
        self.assertIn("XS-0122", r["url_subir"])

    def test_sin_votos_no_hay_mejor(self):
        r = self.resumen(datos(apunte("XS-2130", "a"), apunte("XS-2130", "b")))["XS-2130"]
        self.assertEqual((r["apuntes"], r["apuntes_con_votos"]), (2, 0))
        self.assertNotIn("mejor", r)

    def test_sin_votos_no_le_gana_a_votado_bajo(self):
        # Sin votos tiene puntaje 3.5 (neutro), más que uno votado con 2 ★; igual el mejor es el votado.
        d = datos(apunte("XS-2130", "sin-votos"), apunte("XS-2130", "malo", 1, 2.0, 3.125))
        m = self.resumen(d)["XS-2130"]["mejor"]
        self.assertEqual(m["titulo"], "malo")
        self.assertTrue(m["preliminar"])

    def test_mejor_confiable_y_empates(self):
        d = datos(apunte("XS-3150", "x", 4, 4.5, 4.071), apunte("XS-3150", "y", 4, 4.5, 4.071),
                  apunte("XS-3150", "z", 1, 5.0, 3.875))
        m = self.resumen(d)["XS-3150"]["mejor"]
        self.assertEqual(m["titulo"], "x")
        self.assertFalse(m["preliminar"])
        self.assertEqual(m["empata_con"], ["y"])

    def test_compactos_sin_votos_sin_puntaje(self):
        c = rp.datos_compactos(datos(apunte("XS-2130", "a")))[0]
        self.assertIsNone(c["promedio"])
        self.assertIsNone(c["puntaje_ranking"])
        self.assertIn("template=puntuar-apunte.yml", c["url_puntuar"])

    def test_prompt_trae_reglas_y_resumen(self):
        texto = rp.prompt("¿cuál es el mejor de regresión?", datos(apunte("XS-2130", "a")), PAGINA)
        self.assertIn("RESUMEN POR CURSO", texto)
        self.assertIn("NO tiene puntuación", texto)
        self.assertIn("ambiguo", texto)
        self.assertIn(PAGINA, texto)


if __name__ == "__main__":
    unittest.main()
