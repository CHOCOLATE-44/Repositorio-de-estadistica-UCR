import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "scripts"))

from construir_sitio import (ARCHIVOS_VERSIONADOS, MARCA_PREGUNTA, contexto_ia, datos_para_compartir,  # noqa: E402
                             descripciones, limpiar_descripcion, versionar)
from indice import embellecer_titulo, tipo_de  # noqa: E402


class PruebasVersion(unittest.TestCase):
    def test_versiona_estilos_y_scripts(self):
        html = versionar((RAIZ / "sitio" / "index.html").read_text(encoding="utf-8"), "abc123")
        for nombre in ARCHIVOS_VERSIONADOS:
            self.assertIn(f"{nombre}?v=abc123", html)
            self.assertNotIn(f'"{nombre}"', html)

    def test_visor_tambien(self):
        html = versionar((RAIZ / "sitio" / "visor.html").read_text(encoding="utf-8"), "abc123")
        self.assertIn('href="estilos.css?v=abc123"', html)


class PruebasCompartir(unittest.TestCase):
    def test_imagen_absoluta_y_cifras(self):
        html = (RAIZ / "sitio" / "index.html").read_text(encoding="utf-8")
        listo = datos_para_compartir(html, "https://o.github.io/r/", 212, 15)
        self.assertIn('og:image" content="https://o.github.io/r/compartir.png"', listo)
        self.assertIn('og:url" content="https://o.github.io/r/"', listo)
        self.assertIn("212 apuntes de 15 cursos", listo)
        self.assertTrue((RAIZ / "sitio" / "compartir.png").exists())


class PruebasDescripciones(unittest.TestCase):
    def test_limpia_markdown_imagenes_y_enlaces(self):
        texto = ("Presentación del Tema 4 (clase 16).\n\n- **Curso:** XS-0123\n- **Temas:** [Markov](https://x.org/a) "
                 "y Chapman\n![foto](https://github.com/user-attachments/assets/abc)\nhttps://ejemplo.com/z")
        self.assertEqual(limpiar_descripcion(texto),
                         "Presentación del Tema 4 (clase 16). Curso: XS-0123 Temas: Markov y Chapman")

    def test_corta_en_una_palabra(self):
        d = limpiar_descripcion("palabra " * 100, maximo=30)
        self.assertTrue(d.endswith("…"))
        self.assertLessEqual(len(d), 31)

    def test_lee_el_campo_descripcion_de_los_formularios(self):
        class Falso:
            repo = "a/b"
            def paginar(self, ruta):
                self.ruta = ruta
                return [{"number": 7, "body": "### Título\n\nX\n\n### Descripción\n\nResumen del **examen 3**\n\n### Confirmación\n\n- [x] ok"},
                        {"number": 8, "body": "### Descripción\n\n_No response_"}]
        gh = Falso()
        self.assertEqual(descripciones(gh), {7: "Resumen del examen 3"})
        self.assertIn("labels=subir-apunte", gh.ruta)
        self.assertEqual(descripciones(None), {})


class PruebasContextoChat(unittest.TestCase):
    def test_prompt_con_la_marca_de_la_pregunta(self):
        from comun import cargar_config
        datos = {"repositorio": "a/b", "rama": "main", "cursos": [{"sigla": "XS-2130", "nombre": "Regresión", "alias": ["regre"]}],
                 "apuntes": []}
        ctx = contexto_ia(datos, "https://a.github.io/b/", cargar_config())
        self.assertEqual(ctx["prompt"].count(MARCA_PREGUNTA), 1)
        self.assertIn("XS-2130", ctx["prompt"])
        self.assertTrue(ctx["modelo"])
        self.assertGreater(ctx["max_por_dia"], 0)

    def test_orden_de_modelos_del_chat(self):
        datos = {"repositorio": "a/b", "rama": "main", "cursos": [], "apuntes": []}
        config = {"validacion": {"gemini_modelo": "val", "gemini_modelo_votos": "votos", "gemini_modelo_preguntas": "votos"},
                  "ia": {"modelos_chat": ["primero", "segundo", "primero"]}}
        ctx = contexto_ia(datos, "https://a.github.io/b/", config)
        self.assertEqual(ctx["modelo"], "primero")
        # Sin repetidos; al final, por si acaso, los modelos de los robots.
        self.assertEqual(ctx["respaldo"], ["segundo", "votos", "val"])
        ctx = contexto_ia(datos, "https://a.github.io/b/", {"validacion": config["validacion"], "ia": {}})
        self.assertEqual((ctx["modelo"], ctx["respaldo"]), ("votos", ["val"]))


class PruebasTitulos(unittest.TestCase):
    def test_tildes_romanos_y_erratas(self):
        self.assertEqual(embellecer_titulo("Ampliacion i ciclo 2025 enunuciado y solucion"),
                         "Ampliación I ciclo 2025 enunciado y solución")
        self.assertEqual(embellecer_titulo("Examen1 i2026"), "Examen 1 I-2026")
        self.assertEqual(embellecer_titulo("Resumen para el exmaen 1"), "Resumen para el examen 1")
        self.assertEqual(embellecer_titulo("Lab no 3 intervalos"), "Lab n.º 3 intervalos")
        self.assertEqual(embellecer_titulo("Ejercicios de razon de cambio"), "Ejercicios de razón de cambio")
        # Títulos escritos a mano: se respetan mayúsculas y tildes ya puestas, solo se agregan las que faltan.
        self.assertEqual(embellecer_titulo("Resumen para el examen 2 de regresion"), "Resumen para el examen 2 de regresión")
        self.assertEqual(embellecer_titulo("Examen 3 modelos de regresión aplicados"), "Examen 3 modelos de regresión aplicados")
        self.assertEqual(embellecer_titulo("Guía de Probabilidad: ANOVA y Regresion"), "Guía de Probabilidad: ANOVA y Regresión")

    def test_tipo(self):
        self.assertEqual(tipo_de("Práctica para examen 02"), "Práctica")
        self.assertEqual(tipo_de("Fórmulas examen parcial 1"), "Resumen")
        self.assertEqual(tipo_de("Quiz 3 I-2026"), "Quiz")
        self.assertEqual(tipo_de("Forro de teoría para el segundo examen"), "Resumen")
        self.assertEqual(tipo_de("Laboratorio de morbilidad"), "Laboratorio")
        self.assertEqual(tipo_de("Solución parcial III 2025"), "Examen")
        self.assertIsNone(tipo_de("Supuestos"))
        self.assertEqual(tipo_de("Supuestos", "pptx"), "Clase")


if __name__ == "__main__":
    unittest.main()
