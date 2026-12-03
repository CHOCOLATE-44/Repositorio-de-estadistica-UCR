"""Regenera los formularios de issues a partir de `cursos.json`.
Ejecútalo cada vez que cambies la lista de cursos:  python scripts/generar_plantillas.py"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import RAIZ, cargar_config, cargar_cursos  # noqa: E402

DESTINO = RAIZ / ".github" / "ISSUE_TEMPLATE"


def q(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)  # JSON es YAML válido para cadenas


def main():
    cursos, cfg = cargar_cursos(), cargar_config()
    opciones = "\n".join(f"        - {q(c['sigla'] + ' — ' + c['nombre'])}" for c in cursos)
    (DESTINO / "subir-apunte.yml").write_text(f"""# Generado por scripts/generar_plantillas.py — no editar a mano.
name: 📤 Subir un apunte
description: Suba su apunte, examen o presentación sin usar Git. Un robot crea el Pull Request y valida el contenido.
title: "Apunte: "
labels: ["subir-apunte"]
body:
  - type: markdown
    attributes:
      value: |
        ## 📤 ¡Gracias por compartir!

        **Cómo llenar este formulario (2 minutos):**
        1. **Curso:** elíjalo en la lista.
        2. **Título:** corto y claro, por ejemplo «Resumen parcial 1». Es lo que verán los demás.
        3. **Archivo:** arrastre su archivo al cuadro. En el celular, toque el cuadro y luego *«Paste, drop or click to add files»*.
           **Espere** a que aparezca un enlace con el nombre del archivo: eso significa que ya subió.
        4. Marque las casillas de confirmación y pulse el botón verde **«Create»** al final.

        **¿Qué pasa después?** En 1 a 3 minutos un robot comenta aquí mismo (le llega un correo).
        ✅ Si el contenido es del curso, **se publica solo** y aparece en la página en unos 5 minutos.
        ❌ Si no, le explica por qué y cómo responder (`/curso XS-0000` o `/contenido-nuevo`).

        <details><summary>📸 ¿Fotos del cuaderno? 📦 ¿Formato que GitHub no acepta?</summary>

        - Mejor escanee las fotos a PDF con el celular (gratis): Google Drive → *+ → Escanear*, Notas del iPhone → *Escanear documentos* o Adobe Scan.
          Si igual sube fotos, súbalas **todas en este mismo formulario y en orden**: el robot las une en un solo PDF.
        - Si GitHub no le deja adjuntar un formato (`.Rmd`, `.qmd`, `.py`, `.sql`, `.ipynb`, `.html`…), comprímalo en un `.zip` y adjunte el `.zip`.
        </details>

        Formatos: PDF (lo mejor), Word, PowerPoint, fotos (JPG/PNG), Markdown, R Markdown, Quarto, HTML, texto o código (R, Python, SQL, cuadernos de Jupyter).
  - type: dropdown
    id: curso
    attributes:
      label: Curso
      options:
{opciones}
    validations:
      required: true
  - type: input
    id: titulo
    attributes:
      label: Título
      description: Corto y descriptivo. Ej. «Resumen completo parcial 1» o «Notas de clase I-2026». Es lo que se muestra en la página.
    validations:
      required: true
  - type: textarea
    id: archivo
    attributes:
      label: Archivo
      description: Arrastre aquí su archivo o un .zip (máx. {cfg['validacion']['tamano_maximo_mb']} MB). Espere a que aparezca el enlace del archivo antes de pulsar «Create».
      placeholder: Arrastre su archivo aquí…
    validations:
      required: true
  - type: textarea
    id: descripcion
    attributes:
      label: Descripción
      description: Opcional. Semestre, profesor, temas que cubre…
  - type: checkboxes
    id: confirmacion
    attributes:
      label: Confirmación
      options:
        - label: Este apunte es de mi autoría (o tengo permiso) y acepto que se publique en este repositorio público.
          required: true
        - label: Si es un examen o una presentación de un profesor, tengo su permiso para compartirlo.
          required: true
""", encoding="utf-8")

    (DESTINO / "puntuar-apunte.yml").write_text(f"""# Generado por scripts/generar_plantillas.py — no editar a mano.
name: ⭐ Puntuar un apunte
description: Dé de 1 a 5 estrellas a un apunte y explique por qué.
title: "Voto: "
labels: ["voto"]
body:
  - type: markdown
    attributes:
      value: |
        ## ⭐ Puntuar un apunte

        **Cómo llenar este formulario:**
        1. **Apunte:** ya viene puesto si llegó desde el botón «Puntuar» de la página. **No lo cambie.**
        2. **Puntuación:** de 1 (malo) a 5 (excelente).
        3. **Justificación:** razones concretas, mínimo {cfg['votos']['min_palabras_justificacion']} palabras.
           👍 «Muy ordenado, trae los ejercicios resueltos del parcial 1 y se lee bien.» · 👎 «Bueno.»
        4. Marque la casilla y pulse el botón verde **«Create»**.

        **¿Qué pasa después?** En un minuto el robot responde aquí ✅ (registrado) o ❌ (con el motivo).
        Si se lo rechaza por la justificación, **responda con un comentario** aquí mismo con una mejor; no cree otro voto.
        Cuenta un voto por persona y apunte (si vota de nuevo, vale el más reciente). No puede puntuar sus propios apuntes.
        Su justificación será pública.
  - type: input
    id: apunte
    attributes:
      label: Apunte
      description: Ruta del archivo en el repositorio (se rellena sola desde la página).
      placeholder: apuntes/XS-2130-modelos-de-regresion-aplicados/mi-apunte.pdf
    validations:
      required: true
  - type: dropdown
    id: puntuacion
    attributes:
      label: Puntuación
      options:
        - "5 — Excelente"
        - "4 — Muy bueno"
        - "3 — Aceptable"
        - "2 — Deficiente"
        - "1 — Malo"
    validations:
      required: true
  - type: textarea
    id: justificacion
    attributes:
      label: Justificación
      description: >-
        Obligatoria. Explique su puntuación con razones concretas (claridad, orden, temas que cubre,
        errores, ejemplos, legibilidad…). Mínimo {cfg['votos']['min_palabras_justificacion']} palabras.
        Los votos «por gusto» se rechazan.
    validations:
      required: true
  - type: checkboxes
    id: confirmacion
    attributes:
      label: Confirmación
      options:
        - label: Leí o usé este apunte y mi voto es honesto.
          required: true
""", encoding="utf-8")
    (DESTINO / "borrar-apunte.yml").write_text("""# Generado por scripts/generar_plantillas.py — no editar a mano.
name: 🗑️ Borrar un apunte
description: Solo quien subió el apunte (o un mantenedor) puede borrarlo.
title: "Borrar: "
labels: ["borrar-apunte"]
body:
  - type: markdown
    attributes:
      value: |
        ## 🗑️ Borrar un apunte

        > ⚠️ Solo se borra si **usted lo subió** con esta misma cuenta (o es mantenedor).
        > **Se pierden todos sus votos** y no se puede deshacer.

        1. **Apunte:** ya viene puesto si llegó desde el botón «Borrar» de la página. **No lo cambie.**
        2. **Motivo:** opcional.
        3. Pulse el botón verde **«Create»**.

        **¿Qué pasa después?** El robot comprueba que usted lo subió y lo quita en unos minutos; le avisa aquí.

        ✏️ **¿Solo quiere corregir un error?** Para no perder los votos, reemplace el archivo por la versión
        corregida con el mismo nombre: vea «Actualizar o borrar un apunte» en CONTRIBUIR.md.
  - type: input
    id: apunte
    attributes:
      label: Apunte
      description: Ruta del archivo en el repositorio (se rellena sola desde la página).
      placeholder: apuntes/XS-2130-modelos-de-regresion-aplicados/mi-apunte.pdf
    validations:
      required: true
  - type: textarea
    id: motivo
    attributes:
      label: Motivo
      description: Opcional.
""", encoding="utf-8")
    (DESTINO / "preguntar.yml").write_text("""# Generado por scripts/generar_plantillas.py — no editar a mano.
name: ❓ Preguntar sobre los apuntes
description: Pregunta en lenguaje natural; la IA responde con base en el ranking.
title: "Pregunta: "
labels: ["pregunta"]
body:
  - type: markdown
    attributes:
      value: |
        ## 🤖 Preguntar a la IA

        💡 Para búsquedas simples («el mejor de regresión», «DOE con más de 4 estrellas») use el buscador de la
        página: responde al instante y no pide cuenta.

        Aquí puede hacer preguntas más abiertas, por ejemplo
        «¿qué apuntes me sirven para repasar ANOVA antes del parcial?».
        1. Escriba su pregunta en el cuadro.
        2. Pulse el botón verde **«Create»**.
        3. La IA le responde aquí mismo en menos de un minuto (le llega un correo).

        La IA solo conoce los apuntes y votos del repositorio, no resuelve ejercicios y puede equivocarse.
  - type: textarea
    id: pregunta
    attributes:
      label: Pregunta
    validations:
      required: true
""", encoding="utf-8")
    print("Plantillas regeneradas.")


if __name__ == "__main__":
    main()
