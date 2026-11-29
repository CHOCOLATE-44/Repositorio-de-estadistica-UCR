import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from limpiar import Limpieza  # noqa: E402

AHORA = datetime(2026, 11, 29, tzinfo=timezone.utc)
VIEJO, RECIENTE = "2026-10-01T00:00:00Z", "2026-11-28T00:00:00Z"


def pr(num, issue, estado="closed", fusionado=True, etiquetas=(), act=VIEJO, rama="apunte", repo="o/r"):
    return {"number": num, "state": estado, "merged_at": "2026-10-02T00:00:00Z" if fusionado else None,
            "updated_at": act, "labels": [{"name": e} for e in etiquetas],
            "head": {"ref": f"{rama}/issue-{issue}", "repo": {"full_name": repo}}}


def issue(num, etiquetas, act=VIEJO):
    return {"number": num, "updated_at": act, "labels": [{"name": e} for e in etiquetas]}


class GitHubFalso:
    repo = "o/r"

    def __init__(self, prs, issues, ramas):
        self.datos = {"pulls": prs, "issues": issues, "branches": [{"name": r} for r in ramas]}
        self.cerrados, self.prs_cerrados, self.ramas_borradas, self.comentarios = {}, [], [], {}

    def paginar(self, ruta):
        return iter(next(v for k, v in self.datos.items() if f"/{k}" in ruta))

    def comentar(self, numero, texto, marcador=None):
        self.comentarios[numero] = texto

    def cerrar_issue(self, numero, motivo="completed"):
        self.cerrados[numero] = motivo

    def patch(self, ruta, datos):
        self.prs_cerrados.append(int(ruta.rsplit("/", 1)[1]))

    def delete(self, ruta):
        self.ramas_borradas.append(ruta.split("heads/", 1)[1])


class PruebasLimpieza(unittest.TestCase):
    def correr(self, prs, issues, ramas=(), simular=False):
        gh = GitHubFalso(prs, issues, ramas)
        Limpieza(gh, simular=simular, ahora=AHORA).correr()
        return gh

    def test_issue_de_apunte_publicado_se_cierra(self):
        gh = self.correr([pr(188, 187, act=RECIENTE)], [issue(187, ["subir-apunte"], RECIENTE)])
        self.assertEqual(gh.cerrados, {187: "completed"})
        self.assertIn("#188", gh.comentarios[187])

    def test_pr_cerrado_sin_fusionar(self):
        gh = self.correr([pr(10, 9, fusionado=False)], [issue(9, ["subir-apunte"], RECIENTE)])
        self.assertEqual(gh.cerrados, {9: "not_planned"})

    def test_rechazado_viejo_se_cierra_con_issue_y_rama(self):
        gh = self.correr([pr(175, 174, estado="open", fusionado=False, etiquetas=["apunte-rechazado"])],
                         [issue(174, ["subir-apunte"])], ["apunte/issue-174"])
        self.assertEqual(gh.prs_cerrados, [175])
        self.assertEqual(gh.cerrados, {174: "not_planned"})
        self.assertEqual(gh.ramas_borradas, ["apunte/issue-174"])

    def test_rechazado_reciente_se_respeta(self):
        gh = self.correr([pr(175, 174, estado="open", fusionado=False, etiquetas=["apunte-rechazado"], act=RECIENTE)],
                         [issue(174, ["subir-apunte"], RECIENTE)], ["apunte/issue-174"])
        self.assertEqual((gh.prs_cerrados, gh.cerrados, gh.ramas_borradas), ([], {}, []))

    def test_pedido_sin_pr_solo_si_es_viejo(self):
        gh = self.correr([], [issue(1, ["subir-apunte"]), issue(2, ["subir-apunte"], RECIENTE)])
        self.assertEqual(gh.cerrados, {1: "not_planned"})

    def test_voto_rechazado_viejo(self):
        gh = self.correr([], [issue(5, ["voto", "voto-rechazado"]), issue(6, ["voto", "voto-rechazado"], RECIENTE),
                              issue(121, ["estado-ia"]), issue(7, ["pregunta"])])
        self.assertEqual(gh.cerrados, {5: "not_planned"})

    def test_ramas_sobrantes(self):
        gh = self.correr([pr(66, 65)], [], ["main", "apunte/issue-65", "borrar/issue-3", "precalculo"])
        self.assertEqual(gh.ramas_borradas, ["apunte/issue-65", "borrar/issue-3"])

    def test_pr_de_fork_no_cuenta(self):
        gh = self.correr([pr(9, 8, repo="otro/r")], [issue(8, ["subir-apunte"], RECIENTE)])
        self.assertEqual(gh.cerrados, {})

    def test_simulacion_no_cambia_nada(self):
        gh = self.correr([pr(188, 187)], [issue(187, ["subir-apunte"])], ["apunte/issue-187"], simular=True)
        self.assertEqual((gh.cerrados, gh.ramas_borradas), ({}, []))


if __name__ == "__main__":
    unittest.main()
