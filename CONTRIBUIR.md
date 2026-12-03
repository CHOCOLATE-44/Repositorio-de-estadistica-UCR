# Cómo contribuir

## Opción fácil (sin Git)
1. En el ranking o en *Issues → New issue*, elija **📤 Subir un apunte**.
2. Elija el curso, escriba un título y arrastre su archivo al cuadro «Archivo»: PDF, Word, PowerPoint, fotos (JPG/PNG), Markdown, R Markdown, HTML o texto.
   Si GitHub no le deja adjuntar un formato (por ejemplo `.Rmd`, `.py`, `.sql`, `.ipynb` o `.html`), comprímalo en un `.zip` y adjunte el `.zip`.
   📸 **¿Fotos de su cuaderno?** Mejor escanéelas a PDF con el celular (gratis): Google Drive → *+ → Escanear*, Notas del iPhone → *Escanear documentos* o Adobe Scan. Quedan más nítidas. Si sube fotos, súbalas todas en el mismo formulario y en orden: el robot las une en un solo PDF.
3. Un robot crea el Pull Request por usted y revisa si el contenido corresponde al curso.
   Si coincide, el apunte **se publica solo** en unos minutos.

## Si el robot rechaza su apunte
El robot compara su apunte con la **carta al estudiante** del curso. Si lo rechaza por su contenido,
le preguntará qué pasó. Responda con un comentario (en el PR o en su issue) que empiece con:

- **`/contenido-nuevo`** — el tema sí es del curso pero no aparece en la carta (por ejemplo, el profesor
  lo agregó este semestre). Puede explicarlo en el mismo comentario. Un mantenedor lo revisará a mano.
- **`/curso XS-0122`** — se equivocó de curso: escriba la sigla correcta y el robot moverá el apunte
  y lo validará de nuevo.

## Opción con Git / interfaz web de GitHub
1. Haga *fork* del repositorio.
2. Agregue su archivo en la carpeta del curso: `apuntes/<SIGLA-nombre>/<titulo>.pdf`.
   - Nombre en minúsculas, sin tildes ni espacios: `resumen-parcial-1.pdf`, `notas-de-clase-i-2026.pdf`.
     El nombre se muestra como título en el ranking.
   - Formatos: PDF, Word (`.docx`), PowerPoint (`.pptx`), imágenes (`.jpg`, `.png`), Markdown (`.md`),
     R Markdown (`.Rmd`, `.qmd`), HTML, texto (`.txt`) o código: R (`.R`), Python (`.py`, `.ipynb`) o SQL (`.sql`). Máximo 50 MB.
   - En la interfaz web: entre a la carpeta → *Add file → Upload files*.
3. Abra un Pull Request. La validación automática comentará en unos minutos y, si coincide con el curso, lo publicará sola.

## Actualizar o borrar un apunte
Solo **quien subió el apunte** y los **mantenedores del repositorio** pueden modificarlo,
renombrarlo o eliminarlo. Para borrarlo sin Git, use el botón **Borrar** del ranking: el robot
comprueba que usted lo subió y lo quita en unos minutos (se pierden sus votos). Para subir una versión corregida de su apunte, abra un PR que reemplace
el archivo con el **mismo nombre**: así conserva sus votos. La validación automática rechaza los PR
que cambien apuntes de otras personas.

## Reglas
- Un PR = apuntes: solo se aceptan archivos dentro de `apuntes/<curso>/` (los demás los cambian los mantenedores).
- No renombre ni mueva apuntes ya publicados: sus votos están ligados a la ruta.
- Solo material propio o con permiso. Se pueden subir exámenes, prácticas y quices; si son de un profesor
  (o son sus presentaciones), pídale permiso antes de subirlos.

## Puntuar
Use el botón **Puntuar** del ranking. La justificación es obligatoria y pública:
explique qué tiene de bueno o malo el apunte (claridad, orden, temas, errores, legibilidad…).
Los votos sin razones («porque sí», «no me cae bien») se rechazan. No puede puntuar sus propios apuntes.
