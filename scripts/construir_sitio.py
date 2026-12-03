"""Construye el sitio de GitHub Pages en `_site/`.

Genera `_site/data/puntuaciones.json` (el «scores.json» público) a partir de:
- los archivos en `apuntes/` (inventario + historial de git), y
- los issues con etiqueta `voto` (se revalidan con las reglas deterministas).
Luego copia la página estática de `sitio/`.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from comun import RAIZ, GitHub, cargar_config, cargar_cursos, leer_formulario  # noqa: E402
import estado_ia  # noqa: E402
from indice import listar_apuntes  # noqa: E402
from votos import (ETIQUETA_ANULADO, ETIQUETA_RECHAZADO, ETIQUETA_VOTO,  # noqa: E402
                   extraer_voto, problemas_basicos)


def recolectar_votos(gh: GitHub | None, rutas: dict[str, dict], config: dict) -> list[dict]:
    if gh is None:
        return []
    ultimos: dict[tuple[str, str], dict] = {}
    for issue in gh.paginar(f"/repos/{gh.repo}/issues?labels={ETIQUETA_VOTO}&state=all&sort=created&direction=asc"):
        if "pull_request" in issue:
            continue
        etiquetas = {e["name"] for e in issue.get("labels", [])}
        if etiquetas & {ETIQUETA_RECHAZADO, ETIQUETA_ANULADO}:
            continue
        voto = extraer_voto(issue)
        if problemas_basicos(voto, rutas, config):
            continue
        # Un voto por (usuario, apunte): gana el más reciente.
        ultimos[(voto["usuario"].lower(), voto["ruta"])] = voto
    return list(ultimos.values())


def agregar(apuntes: list[dict], votos: list[dict], config: dict) -> None:
    c, m = config["ranking"]["votos_previos"], config["ranking"]["media_previa"]
    por_ruta: dict[str, list[dict]] = {}
    for v in votos:
        por_ruta.setdefault(v["ruta"], []).append(v)
    for a in apuntes:
        vs = sorted(por_ruta.get(a["ruta"], []), key=lambda v: v["fecha"], reverse=True)
        n, suma = len(vs), sum(v["puntuacion"] for v in vs)
        a["votos"] = n
        a["promedio"] = round(suma / n, 2) if n else None
        # Promedio bayesiano: evita que 1 voto de 5⭐ supere a 30 votos de 4.8⭐.
        a["puntaje_ranking"] = round((c * m + suma) / (c + n), 3)
        a["distribucion"] = {str(k): sum(1 for v in vs if v["puntuacion"] == k) for k in range(1, 6)}
        a["opiniones"] = [{k: v[k] for k in ("usuario", "puntuacion", "justificacion", "fecha", "url")} for v in vs]


def limpiar_descripcion(texto: str, maximo: int = 400) -> str:
    """Descripción del formulario de subida en una sola línea, sin imágenes, enlaces ni Markdown."""
    t = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", texto or "")             # imágenes pegadas
    t = re.sub(r"<img[^>]*>", " ", t)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)                     # [texto](url) → texto
    t = re.sub(r"https?://\S+", " ", t)
    t = re.sub(r"[*_`#>]+|^\s*[-•]\s+", " ", t, flags=re.M)
    t = " ".join(t.split())
    if len(t) > maximo:
        t = t[:maximo].rsplit(" ", 1)[0] + "…"
    return t


def descripciones(gh: GitHub | None) -> dict[int, str]:
    """{número de issue: descripción} de los formularios «Subir apunte» (una sola consulta por cada 100)."""
    if not gh:
        return {}
    salida = {}
    try:
        for issue in gh.paginar(f"/repos/{gh.repo}/issues?labels=subir-apunte&state=all"):
            d = limpiar_descripcion(leer_formulario(issue.get("body") or "").get("descripcion", ""))
            if d:
                salida[issue["number"]] = d
    except Exception as e:  # sin API no hay descripciones, pero el sitio se publica igual
        print(f"Aviso: no se pudieron leer las descripciones: {e}")
    return salida


def calcular_datos() -> dict:
    """Inventario de apuntes + votos agregados (lo que se publica como puntuaciones.json)."""
    config, cursos = cargar_config(), cargar_cursos()
    repo = os.environ.get("GITHUB_REPOSITORY", "")
    gh = GitHub() if os.environ.get("GITHUB_TOKEN") and repo else None
    apuntes = listar_apuntes(gh)
    desc = descripciones(gh)
    for a in apuntes:
        a["descripcion"] = desc.get(a.get("issue"), "")
    rutas = {a["ruta"]: a for a in apuntes}
    votos = recolectar_votos(gh, rutas, config)
    agregar(apuntes, votos, config)
    return {
        "generado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "repositorio": repo,
        "rama": os.environ.get("RAMA_PRINCIPAL", "main"),
        "config": {"min_caracteres_justificacion": config["votos"]["min_caracteres_justificacion"],
                   "votos_previos": config["ranking"]["votos_previos"], "media_previa": config["ranking"]["media_previa"]},
        "ia": {"limites_diarios": config.get("ia", {}).get("limites_diarios", {}), "usos": estado_ia.usos(config),
               "mostrar_desde": config.get("ia", {}).get("mostrar_desde"),
               "url_chat": config.get("ia", {}).get("url_chat") or "",
               "chat_max_por_dia": config.get("ia", {}).get("chat_max_por_dia", 300),
               "modelo_chat": ((config.get("ia") or {}).get("modelos_chat") or [None])[0]
                               or config["validacion"].get("gemini_modelo_preguntas") or config["validacion"]["gemini_modelo"]},
        "cursos": [{k: c.get(k) for k in ("sigla", "nombre", "carpeta", "ciclo", "siglas_equivalentes", "alias")} for c in cursos],
        "apuntes": sorted(apuntes, key=lambda a: (-a["puntaje_ranking"], a["titulo"])),
    }


MARCA_PREGUNTA = "{{PREGUNTA}}"


def contexto_ia(datos: dict, url_sitio: str, config: dict) -> dict:
    """Lo que necesita el chat de la página (ia-chat/worker.js): el mismo prompt que usa el robot de
    preguntas, con la marca {{PREGUNTA}} donde va la pregunta. Solo trae datos públicos del ranking."""
    from responder_pregunta import prompt  # aquí adentro: responder_pregunta importa este módulo
    val, ia = config["validacion"], config.get("ia", {})
    # Orden de preferencia (config.json → ia.modelos_chat). Si Google satura un modelo («high demand»),
    # lo retira o se le acaba la cuota, el chat pasa al siguiente.
    orden = list(ia.get("modelos_chat") or []) + [val.get("gemini_modelo_preguntas"), val.get("gemini_modelo"),
                                                   val.get("gemini_modelo_votos")]
    modelos = [m for i, m in enumerate(orden) if m and m not in orden[:i]]
    modelo, respaldo = modelos[0], modelos[1:]
    return {
        "modelo": modelo,
        "respaldo": respaldo,
        "max_por_dia": ia.get("chat_max_por_dia", 300),
        "prompt": prompt(MARCA_PREGUNTA, datos, url_sitio),
    }


ARCHIVOS_VERSIONADOS = ("estilos.css", "curvas.js", "chuletas.js", "consulta.js", "app.js")


def versionar(html: str, version: str) -> str:
    """Agrega ?v=<versión> a los estilos y scripts para que el navegador no mezcle una página nueva con
    archivos viejos guardados en su caché (GitHub Pages permite guardarlos 10 minutos)."""
    for nombre in ARCHIVOS_VERSIONADOS:
        html = html.replace(f'href="{nombre}"', f'href="{nombre}?v={version}"')
        html = html.replace(f'src="{nombre}"', f'src="{nombre}?v={version}"')
    return html


def datos_para_compartir(html: str, url_sitio: str, apuntes: int, cursos: int) -> str:
    """WhatsApp, Telegram y Facebook no ejecutan JavaScript: leen las etiquetas og:* tal cual.
    La imagen necesita una dirección completa y la descripción lleva las cifras del momento."""
    if url_sitio:
        html = html.replace('content="compartir.png"', f'content="{url_sitio}compartir.png"')
        html = html.replace('<meta property="og:type"', f'<meta property="og:url" content="{url_sitio}">\n  <meta property="og:type"', 1)
    if apuntes:
        html = html.replace(
            'content="Resúmenes, exámenes y notas de clase de la carrera, hechos y puntuados por estudiantes."',
            f'content="{apuntes} apuntes de {cursos} cursos: resúmenes, exámenes y notas de clase, '
            'hechos y puntuados por estudiantes."')
    return html


def main():
    datos = calcular_datos()
    salida = RAIZ / "_site"
    if salida.exists():
        shutil.rmtree(salida)
    shutil.copytree(RAIZ / "sitio", salida)
    version = (os.environ.get("GITHUB_SHA") or datos["generado"])[:12]
    version = "".join(c for c in version if c.isalnum())
    repo = datos["repositorio"]
    url_sitio = f"https://{repo.split('/')[0].lower()}.github.io/{repo.split('/')[1]}/" if "/" in repo else ""
    n_cursos = len({a["curso"] for a in datos["apuntes"]})
    for pagina in salida.glob("*.html"):
        html = versionar(pagina.read_text(encoding="utf-8"), version)
        pagina.write_text(datos_para_compartir(html, url_sitio, len(datos["apuntes"]), n_cursos), encoding="utf-8")
    (salida / "data").mkdir(exist_ok=True)
    (salida / "data" / "puntuaciones.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
    (salida / "data" / "ia.json").write_text(json.dumps(contexto_ia(datos, url_sitio, cargar_config()), ensure_ascii=False),
                                             encoding="utf-8")
    print(f"Sitio generado: {len(datos['apuntes'])} apuntes, {sum(a['votos'] for a in datos['apuntes'])} votos válidos.")


if __name__ == "__main__":
    main()
