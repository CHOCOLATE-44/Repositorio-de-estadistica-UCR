"""Inventario de apuntes a partir de la carpeta `apuntes/` y del historial de git."""

from __future__ import annotations

import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

from comun import CARPETA_APUNTES, RAIZ, GitHub, cargar_config, curso_por_carpeta, cargar_cursos, slug

NOREPLY = re.compile(r"^(?:\d+\+)?([A-Za-z0-9-]+)@users\.noreply\.github\.com$")


def titulo_desde_archivo(nombre: str, autor: str | None = None) -> str:
    """«resumen-parcial-1-ana-2.pdf» → «Resumen parcial 1». El robot agrega el usuario de quien
    subió el archivo al nombre (y un número si se repite); en el título sobra, ya se muestra aparte."""
    base = Path(nombre).stem
    if autor:
        base = re.sub(rf"[-_]{re.escape(slug(autor, 30))}(?:-\d+)?$", "", base, flags=re.I) or base
    base = re.sub(r"[-_]+", " ", base).strip()
    return base[:1].upper() + base[1:]


# Los nombres de archivo no llevan tildes ni mayúsculas: se recuperan las palabras más comunes.
TILDES = {w.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n"): w
          for w in """
    ampliación análisis álgebra autónomo básico básicos cálculo capítulo científica clasificación código composición
    corrección demografía demostración diseño diseños distribución ecuación ecuaciones estadística estadísticas
    estadístico estadísticos estimación exploración fórmulas función funciones gráfico gráficos guía hipótesis
    información integración introducción investigación lección límites lógica matemática matemáticas medición
    método métodos módulo número números optimización parámetro parámetros pirámides población práctica prácticas
    probabilístico probabilísticos programación razón regresión reposición resolución revisión sesión solución
    soluciones técnica técnicas teoría último última versión logística logísticas aplicación aplicaciones
    proyección proyecciones fecundación evaluación selección simulación códigos comparación comparaciones
    categórico categóricos categórica categóricas diagnóstico diagnósticos mínimo mínimos máximo máximos
    teórico teórica teóricos período términos término índice índices cronológico
    económica económico geométrica geométrico aritmética numérico numérica estadísticamente
    sección secciones canónica canónico bibliografía metodología específico específicos
    óptimo óptima histórico paramétrica paramétricas paramétrico acumulación
    deducción inducción condición condiciones aproximación asintótica asintótico estocástico estocásticos
    explicación interpretación transformación rápido fácil difícil útil""".split()}
ERRATAS = {"exmaen": "examen", "examne": "examen", "enunuciado": "enunciado", "solucon": "solución"}
ROMANOS = {"i": "I", "ii": "II", "iii": "III", "iv": "IV", "v": "V"}


def embellecer_titulo(texto: str) -> str:
    """«ampliacion i ciclo 2025 enunuciado» → «Ampliación I ciclo 2025 enunciado»; «examen1 i2026» → «Examen 1 I-2026»."""
    t = re.sub(r"\b(i{1,3}|iv)(20\d\d)\b", lambda m: f"{m.group(1).upper()}-{m.group(2)}", texto, flags=re.I)  # semestre
    t = re.sub(r"(?<=[a-záéíóúñ])(?=\d)", " ", t, flags=re.I)  # examen1 → examen 1
    t = re.sub(r"\b(lab|laboratorio|practica|tarea|quiz|clase)\s+no\s+(?=\d)", r"\1 n.º ", t, flags=re.I)
    palabras = []
    for w in t.split():
        base = w.lower()
        base = ERRATAS.get(base, base)
        if base in ROMANOS:
            palabras.append(ROMANOS[base])
        elif base in TILDES:
            palabras.append(TILDES[base] if w.islower() else TILDES[base].capitalize())
        else:
            palabras.append(base if w.lower() in ERRATAS else w)
    t = " ".join(palabras)
    return t[:1].upper() + t[1:]


# Tipo de material según la primera palabra clave del título (la que aparece antes manda:
# «Práctica para examen 2» es una práctica; «Fórmulas examen parcial» es un resumen).
TIPOS = [
    ("Quiz", r"quiz\w*|qui[cz]es|quices"),
    ("Examen", r"examen\w*|exam|parcial\w*|ampliaci[oó]n|reposici[oó]n|solucionario|final"),
    ("Laboratorio", r"lab|labs|laboratorio\w*"),
    ("Práctica", r"pr[aá]ctica\w*|practice|ejercicio\w*|lista|listas|gu[ií]a|tarea\w*|problemas?"),
    ("Resumen", r"resumen\w*|f[oó]rmulas?|formulario|compacto|cheat\w*|repaso|forros?"),
    ("Clase", r"clase\w*|notas|apuntes|tema|cap[ií]tulo|presentaci[oó]n\w*|diapositivas|lecci[oó]n"),
]


def tipo_de(titulo: str, formato: str = "") -> str | None:
    texto = titulo.lower()
    mejor = None
    for nombre, patron in TIPOS:
        m = re.search(rf"(?<![a-záéíóúñ])(?:{patron})(?![a-záéíóúñ])", texto)
        if m and (mejor is None or m.start() < mejor[1]):
            mejor = (nombre, m.start())
    if mejor:
        return mejor[0]
    return "Clase" if formato == "pptx" else None


def _historial_altas() -> dict[str, dict]:
    """{ruta: {sha, fecha, nombre, email}} del commit que agregó cada archivo."""
    try:
        salida = subprocess.run(
            ["git", "log", "--diff-filter=A", "--reverse",
             "--format=@@%H|%aI|%an|%ae|%(trailers:key=Titulo-apunte,valueonly,separator=%x20)",
             "--name-only", "--", CARPETA_APUNTES],
            cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    except (subprocess.CalledProcessError, FileNotFoundError):
        return {}
    altas, actual = {}, None
    for linea in salida.splitlines():
        if linea.startswith("@@"):
            sha, fecha, nombre, email, titulo = (linea[2:].split("|", 4) + [""])[:5]
            actual = {"sha": sha, "fecha": fecha, "nombre": nombre, "email": email,
                      "titulo": titulo.strip(), "archivos": 0}
        elif linea.strip() and actual:
            if linea.strip() not in altas:
                actual["archivos"] += 1
            altas.setdefault(linea.strip(), actual)
    return altas


def _issue_por_commit() -> dict[str, int]:
    """{sha: número de issue} de los commits del robot de subida («Subido desde el issue #N.»)."""
    try:
        salida = subprocess.run(["git", "log", "--format=%H%x1f%b%x1e", "--", CARPETA_APUNTES],
                                cwd=RAIZ, capture_output=True, text=True, check=True).stdout
    except (subprocess.CalledProcessError, FileNotFoundError):
        return {}
    issues = {}
    for bloque in salida.split("\x1e"):
        sha, _, cuerpo = bloque.strip().partition("\x1f")
        m = re.search(r"Subido desde el issue #(\d+)", cuerpo)
        if sha and m:
            issues[sha] = int(m.group(1))
    return issues


def _login(alta: dict, gh: GitHub | None, cache: dict[str, str | None]) -> str | None:
    """Usuario de GitHub que hizo el commit que agregó el archivo."""
    m = NOREPLY.match(alta.get("email", ""))
    if m:
        return m.group(1)
    if gh and alta.get("sha"):
        if alta["sha"] not in cache:
            try:
                cache[alta["sha"]] = (gh.get(f"/repos/{gh.repo}/commits/{alta['sha']}").get("author") or {}).get("login")
            except Exception:
                cache[alta["sha"]] = None
        return cache[alta["sha"]]
    return None


def autor_de(ruta: str, gh: GitHub | None = None) -> str | None:
    """Quién subió originalmente el apunte `ruta` (None si no se sabe)."""
    return _login(_historial_altas().get(ruta, {}), gh, {})


def listar_apuntes(gh: GitHub | None = None) -> list[dict]:
    config, cursos = cargar_config(), cargar_cursos()
    extensiones = set(config["validacion"]["extensiones_permitidas"])
    altas = _historial_altas()
    issue_de = _issue_por_commit()
    cache_login: dict[str, str | None] = {}
    apuntes = []
    for archivo in sorted((RAIZ / CARPETA_APUNTES).glob("*/*")):
        if not archivo.is_file() or archivo.name.lower() == "readme.md":
            continue
        if archivo.suffix.lower() not in extensiones:
            continue
        curso = curso_por_carpeta(archivo.parent.name, cursos)
        if not curso:
            continue
        ruta = archivo.relative_to(RAIZ).as_posix()
        alta = altas.get(ruta, {})
        login = _login(alta, gh, cache_login)
        fecha = alta.get("fecha") or datetime.fromtimestamp(archivo.stat().st_mtime, timezone.utc).isoformat()
        # El título que escribió quien lo subió (si el commit lo trae y subió un solo archivo);
        # si no, se reconstruye desde el nombre del archivo.
        # (a los dos se les ponen las tildes que falten: «regresion» → «regresión»).
        titulo = embellecer_titulo((alta.get("titulo") if alta.get("archivos") == 1 else "")
                                   or titulo_desde_archivo(archivo.name, login or alta.get("nombre")))
        formato = archivo.suffix.lower().lstrip(".")
        apuntes.append({
            "ruta": ruta,
            "curso": curso["sigla"],
            "carpeta": curso["carpeta"],
            "titulo": titulo[:120],
            "tipo": tipo_de(titulo, formato),
            "formato": formato,
            "tamano_kb": round(archivo.stat().st_size / 1024),
            "fecha": fecha,
            "autor": login or alta.get("nombre") or "desconocido",
            "autor_login": login,
            "issue": issue_de.get(alta.get("sha", "")),  # formulario de subida (de ahí sale la descripción)
        })
    return apuntes
