"""Mantenimiento semanal: cierra los pedidos ya resueltos o abandonados y borra ramas sobrantes.

- Issues «Subir/Borrar un apunte» cuyo PR ya se fusionó → se cierran como completados.
- Los que tienen el PR cerrado sin fusionar → se cierran como descartados.
- PR de subidas rechazadas sin actividad por `dias_inactivo` días → se cierran con su issue y rama.
- Issues de subida que nunca llegaron a PR (p. ej. sin archivo) y votos rechazados que nadie
  corrigió, sin actividad por `dias_inactivo` días → se cierran avisando que pueden intentarlo de nuevo.
- Ramas `apunte/issue-N` y `borrar/issue-N` sin PR abierto → se borran.

Uso:  python scripts/limpiar.py [--simular]   (con --simular solo muestra lo que haría)
"""

from __future__ import annotations

import argparse
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import GitHub  # noqa: E402

DIAS_INACTIVO = 30
RAMA_PEDIDO = re.compile(r"(?:apunte|borrar)/issue-(\d+)")


def fecha(iso: str) -> datetime:
    return datetime.fromisoformat(iso.replace("Z", "+00:00"))


class Limpieza:
    def __init__(self, gh: GitHub, simular: bool = False, ahora: datetime | None = None,
                 dias_inactivo: int = DIAS_INACTIVO):
        self.gh, self.simular = gh, simular
        self.limite = (ahora or datetime.now(timezone.utc)) - timedelta(days=dias_inactivo)
        self.dias = dias_inactivo
        self.hecho: list[str] = []

    # --- acciones (en modo simulación solo se anotan) ------------------------
    def _anotar(self, texto: str) -> bool:
        self.hecho.append(texto)
        print(("[simulación] " if self.simular else "") + texto)
        return not self.simular

    def cerrar_issue(self, numero: int, texto: str, motivo: str):
        if self._anotar(f"Cerrar issue #{numero} ({motivo})"):
            self.gh.comentar(numero, texto)
            self.gh.cerrar_issue(numero, motivo)

    def cerrar_pr(self, numero: int, texto: str):
        if self._anotar(f"Cerrar PR #{numero}"):
            self.gh.comentar(numero, texto)
            self.gh.patch(f"/repos/{self.gh.repo}/pulls/{numero}", {"state": "closed"})

    def borrar_rama(self, rama: str):
        if self._anotar(f"Borrar rama {rama}"):
            self.gh.delete(f"/repos/{self.gh.repo}/git/refs/heads/{rama}")

    # --- recorrido ------------------------------------------------------------
    def correr(self):
        repo = self.gh.repo
        prs = list(self.gh.paginar(f"/repos/{repo}/pulls?state=all"))
        # El PR más reciente de cada pedido (un issue puede haberse reprocesado).
        pr_de: dict[int, dict] = {}
        for pr in sorted(prs, key=lambda p: p["number"]):
            cabeza = pr.get("head") or {}
            m = RAMA_PEDIDO.fullmatch(cabeza.get("ref", ""))
            if m and (cabeza.get("repo") or {}).get("full_name") == repo:
                pr_de[int(m.group(1))] = pr

        # 1. PR de subidas rechazadas y abandonadas.
        for num, pr in pr_de.items():
            etiquetas = {e["name"] for e in pr.get("labels", [])}
            if pr["state"] == "open" and "apunte-rechazado" in etiquetas and fecha(pr["updated_at"]) < self.limite:
                self.cerrar_pr(pr["number"], f"Se cierra por inactividad: el apunte no pasó la validación y nadie "
                                             f"respondió en {self.dias} días. Puede subirlo de nuevo cuando quiera.")
                pr["state"], pr["merged_at"] = "closed", None

        # 2. Issues de pedidos y votos.
        for issue in self.gh.paginar(f"/repos/{repo}/issues?state=open"):
            if "pull_request" in issue:
                continue
            etiquetas = {e["name"] for e in issue.get("labels", [])}
            num, viejo = issue["number"], fecha(issue["updated_at"]) < self.limite
            if etiquetas & {"subir-apunte", "borrar-apunte"}:
                pr = pr_de.get(num)
                if pr and pr.get("merged_at"):
                    borrar = "borrar-apunte" in etiquetas
                    self.cerrar_issue(num, f"✅ Listo: el apunte {'se borró' if borrar else 'ya está publicado'} "
                                           f"(PR #{pr['number']}).", "completed")
                elif pr and pr["state"] == "closed":
                    self.cerrar_issue(num, f"Se cierra porque el PR #{pr['number']} se cerró sin publicarse. "
                                           "Si cree que es un error, suba el apunte de nuevo.", "not_planned")
                elif not pr and viejo:
                    self.cerrar_issue(num, f"Se cierra por inactividad ({self.dias} días sin cambios): el pedido no "
                                           "se pudo procesar. Puede intentarlo de nuevo con un formulario nuevo.",
                                      "not_planned")
            elif "voto-rechazado" in etiquetas and viejo:
                self.cerrar_issue(num, f"Se cierra por inactividad: el voto no se corrigió en {self.dias} días. "
                                       "Puede votar de nuevo cuando quiera.", "not_planned")

        # 3. Ramas de pedidos sin PR abierto.
        abiertas = {pr["head"]["ref"] for pr in pr_de.values() if pr["state"] == "open"}
        for rama in self.gh.paginar(f"/repos/{repo}/branches"):
            nombre = rama["name"]
            if RAMA_PEDIDO.fullmatch(nombre) and nombre not in abiertas:
                self.borrar_rama(nombre)

        print(f"{len(self.hecho)} acciones" + (" (simulación)" if self.simular else "") + ".")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--simular", action="store_true", help="solo muestra lo que haría")
    a = ap.parse_args()
    Limpieza(GitHub(), simular=a.simular).correr()


if __name__ == "__main__":
    main()
