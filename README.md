# Repositorio carrera de Estadística UCR

Apuntes de los cursos del **Bachillerato en Estadística (plan 02) de la Universidad de Costa Rica**,
hechos por estudiantes y **puntuados por la comunidad**, para que quien llegue después vaya directo a los mejores.

## 👉 [Ver los apuntes](https://chocolate-44.github.io/Repositorio-de-estadistica-UCR/)

No necesita cuenta para leer. Elija su curso y pulse **«Ver»**: los PDF se abren con todas sus páginas,
también en el celular.

## ¿Qué quiere hacer?

| Quiero… | Cómo | ¿Necesito cuenta de GitHub? |
|---|---|---|
| 📖 **Leer o descargar** apuntes | Entre a la [página de apuntes](https://chocolate-44.github.io/Repositorio-de-estadistica-UCR/) y pulse «Ver». | No |
| 🔎 **Buscar** | Escriba como habla en el buscador de la página: «mejor apunte de regresión», «DOE con más de 4 estrellas». | No |
| 📤 **Subir** un apunte, examen o presentación | [Formulario «Subir un apunte»](https://github.com/CHOCOLATE-44/Repositorio-de-estadistica-UCR/issues/new?template=subir-apunte.yml): elija el curso y arrastre el archivo (PDF, Word, PowerPoint, fotos, R Markdown…). Si coincide con el curso, **se publica solo** en unos minutos. | Sí (gratis) |
| ⭐ **Puntuar** un apunte | Botón «Puntuar» en la página: de 1 a 5 estrellas y **explique por qué** (obligatorio). | Sí (gratis) |
| ❓ **Preguntar** a la IA | [Formulario «Preguntar»](https://github.com/CHOCOLATE-44/Repositorio-de-estadistica-UCR/issues/new?template=preguntar.yml): «¿qué me sirve para repasar ANOVA?». | Sí (gratis) |
| 🗑️ **Borrar** un apunte suyo | Enlace «Borrar» debajo del apunte en la página. Solo quien lo subió puede hacerlo. | Sí (gratis) |

La cuenta de GitHub se crea gratis en [github.com/signup](https://github.com/signup); no hace falta saber
programar ni usar Git.

### Preguntas frecuentes
- **¿Se pueden subir exámenes?** Sí. Si es de un profesor (o son sus presentaciones), pídale permiso antes.
- **¿Por qué rechazaron mi apunte?** El robot lo compara con la carta al estudiante del curso. Si el tema
  sí es del curso, responda `/contenido-nuevo` en su issue; si se equivocó de curso, responda
  `/curso XS-0000` con la sigla correcta. Detalles en [CONTRIBUIR.md](CONTRIBUIR.md).
- **Tengo fotos del cuaderno.** Mejor escanéelas a PDF con el celular; si sube fotos, súbalas todas en el
  mismo formulario y en orden: el robot las une en un solo PDF.
- **¿Cuánto falta para que la IA se reinicie?** Mírelo en el recuadro «🤖 Estado de la IA» de la página.

---

## Para mantenedores

Cada apunte que se sube pasa por una **validación automática** que comprueba que su contenido
corresponde al curso de la carpeta, comparándolo con la **carta al estudiante** del curso
(extracción de texto → OCR si es escaneado o a mano → Gemini de Google). Los PDF se comprimen solos
al subirlos. Subir por Pull Request (con Git): ver [CONTRIBUIR.md](CONTRIBUIR.md).

### Estructura

```
apuntes/
  XS-0124-analisis-exploratorio-de-datos/
  XS-2130-modelos-de-regresion-aplicados/
  XS-3150-diseno-de-experimentos/
  …                         ← una carpeta por curso (32), creadas desde cursos.json
cursos.json                 ← catálogo de cursos: sigla, nombre y temas
config.json                 ← reglas de votos, validación y ranking
cartas/                     ← cartas al estudiante: los apuntes se comparan con su temario
sitio/                      ← página del ranking y visor de PDF (HTML/JS, sin compilar)
scripts/                    ← validación de apuntes y votos, construcción del sitio
.github/ISSUE_TEMPLATE/     ← formularios «Subir», «Puntuar», «Borrar» y «Preguntar»
.github/workflows/          ← automatizaciones
docs/                       ← decisiones de diseño y guía del mantenedor
```

### Cursos incluidos
Todos los cursos propios del plan 02 (XS), las matemáticas del plan (MA-0001 Precálculo, MA-0155,
MA-1004, MA-1023) e Inglés para Estadística (LM-3039 a LM-3042). No se incluyen cursos de formación
general (humanidades, arte, deporte, repertorio, seminarios de realidad nacional) ni optativos.

### Cómo funciona por dentro

```
 Subir apunte ──► PR ──► [Validar apuntes] texto del archivo → OCR Tesseract → Gemini ──► comentario en el PR
                                                                        │
                                                  si coincide, se publica solo
                                                                        ▼
 Puntuar ──► issue «voto» ──► [Procesar voto] valida y cierra ──► [Publicar] recalcula ranking ──► GitHub Pages
```

- Votos: un issue por voto (formulario). Un voto por cuenta y apunte; vale el más reciente.
  El ranking se **recalcula desde cero** en cada publicación → sin conflictos ni votos perdidos.
  Por qué esta opción y no Supabase/Firebase/Discussions: [docs/decision-votos.md](docs/decision-votos.md).
- Ranking: promedio bayesiano para que pocos votos no dominen; se muestra el promedio real.
- Datos públicos: `…/data/puntuaciones.json` en el sitio.

### Mantenimiento
Guía de puesta en marcha y tareas habituales: [docs/configuracion.md](docs/configuracion.md).
Preguntas en lenguaje natural: [docs/fase-4-consultas.md](docs/fase-4-consultas.md).

## Licencia de los apuntes
Cada apunte pertenece a su autor(a). Al subirlo, usted acepta que se publique aquí para uso educativo.
Se pueden subir exámenes, prácticas y quices; si el material es de un profesor (o son sus presentaciones),
pídale permiso antes. No suba material que el profesorado haya pedido no compartir.
