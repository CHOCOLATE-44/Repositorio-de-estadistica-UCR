// Pruebas del intérprete de consultas:  node tests/test_consulta.js
const assert = require("assert");
const path = require("path");
const fs = require("fs");
const { interpretar } = require(path.join(__dirname, "..", "sitio", "consulta.js"));
const cursos = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "cursos.json"), "utf8")).cursos;
const hoy = new Date("2026-09-30T12:00:00Z");
const q = (t) => interpretar(t, cursos, hoy);

const casos = [
  ["¿cuál es el mejor apunte de regresión?", { curso: "XS-2130", limite: 1, orden: "ranking", resto: "" }],
  ["apuntes de DOE con más de 4 estrellas", { curso: "XS-3150", min: { valor: 4, estricto: true }, resto: "" }],
  ["XS-3150 al menos 3.5 estrellas", { curso: "XS-3150", min: { valor: 3.5, estricto: false } }],
  ["inferencia bayesiana", { curso: "XS-0128", resto: "" }],
  ["principios de inferencia", { curso: "XS-1130" }],
  ["series de tiempo más recientes", { curso: "XS-0127", orden: "fecha" }],
  ["apuntes de 2130 de este año", { curso: "XS-2130", desde: "2026-01-01" }],
  ["top 3 de muestreo", { curso: "XS-3110", limite: 3 }],
  ["probabilidad con al menos 5 votos", { curso: "XS-0122", minVotos: 5 }],
  ["regresión lineal múltiple", { curso: "XS-2130", resto: "lineal multiple" }],
  ["XS2310", { curso: "XS-0122" }],
  ["cálculo 1 desde 2025", { curso: "MA-0155", desde: "2025-01-01" }],
  ["resumen parcial", { curso: null, tipo: "Resumen", resto: "parcial" }],
  ["notas de clase de muestreo", { curso: "XS-3110", tipo: "Clase", resto: "" }],
  ["los más votados de bayes", { curso: "XS-0128", orden: "votos" }],
  ["4 estrellas o más", { min: { valor: 4, estricto: false } }],
  ["exámenes de regresión", { curso: "XS-2130", tipo: "Examen", resto: "" }],
  ["quices de probabilidad", { curso: "XS-0122", tipo: "Quiz", resto: "" }],
  ["laboratorios de demografía", { tipo: "Laboratorio", resto: "" }],
  ["el mejor resumen de inferencia bayesiana", { curso: "XS-0128", tipo: "Resumen", limite: 1 }],
  // abreviaturas y errores de dedo
  ["el mejor de expe", { curso: "XS-3150", limite: 1, resto: "" }],
  ["mejor de regre", { curso: "XS-2130", limite: 1, resto: "" }],
  ["exámenes de proba", { curso: "XS-0122", tipo: "Examen", resto: "" }],
  ["proba 2", { curso: "XS-0123", resto: "" }],
  ["quices de proba ii", { curso: "XS-0123", tipo: "Quiz" }],
  ["el mejor de regrecion", { curso: "XS-2130", limite: 1 }],
  ["experimetos", { curso: "XS-3150" }],
  ["lo mejor de muestro", { curso: "XS-3110", limite: 1 }],
  ["parciales de infe", { curso: "XS-1130", tipo: "Examen" }],
  ["algo de multi", { curso: "XS-0126" }],
  ["demo", { curso: null }],                       // demografía o demostraciones: no adivina
  ["media y varianza", { curso: null }],           // términos de estadística no son cursos
  ["prueba de hipótesis", { curso: null }],
  ["bases", { curso: null }],
  // exámenes y laboratorios numerados (no filtran por tipo: un resumen para el examen 3 también sirve)
  ["dame uno para el examen 3 de experimentos", { curso: "XS-3150", tipo: null, numero: { clase: "Examen", n: 3 }, resto: "" }],
  ["algo para el tercer parcial de proba", { curso: "XS-0122", numero: { clase: "Examen", n: 3 }, resto: "" }],
  ["lab 2 de doe", { curso: "XS-3150", numero: { clase: "Laboratorio", n: 2 } }],
  ["III parcial de mp2", { curso: "XS-0123", numero: { clase: "Examen", n: 3 } }],
  ["exámenes de regresión", { tipo: "Examen", numero: null }],
];
let fallos = 0;
for (const [texto, esperado] of casos) {
  const r = q(texto);
  for (const [k, v] of Object.entries(esperado)) {
    try { assert.deepStrictEqual(r[k], v); }
    catch { fallos++; console.error(`✗ «${texto}» → ${k}: ${JSON.stringify(r[k])} (esperado ${JSON.stringify(v)})`); }
  }
}
// Títulos que mencionan (o no) un examen/laboratorio numerado
const { mencionaNumero, normalizar } = require(path.join(__dirname, "..", "sitio", "consulta.js"));
const titulos = [
  ["Resumen teórico examen 3", "Examen", 3, true],
  ["Resumen para el segundo examen", "Examen", 2, true],
  ["II parcial II ciclo 2026", "Examen", 2, true],
  ["I parcial 2025 II ciclo", "Examen", 2, false],
  ["Discretos examen 1 2021", "Examen", 2, false],
  ["Lab n.º 3 diseños con dos factores", "Laboratorio", 3, true],
  ["Laboratorio 6 asfalto", "Laboratorio", 3, false],
];
for (const [t, clase, n, esperado] of titulos) {
  if (mencionaNumero(normalizar(t), clase, n) !== esperado) { fallos++; console.error(`✗ «${t}» ${clase} ${n}: esperado ${esperado}`); }
}
console.log(fallos ? `${fallos} fallos` : `✓ ${casos.length} consultas y ${titulos.length} títulos interpretados correctamente`);
process.exit(fallos ? 1 : 0);
