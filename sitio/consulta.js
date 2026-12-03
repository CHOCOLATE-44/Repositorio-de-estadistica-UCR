// Intérprete de consultas en lenguaje natural, sin IA.
// Convierte frases como «el mejor apunte de regresión» o «DOE con más de 4 estrellas»
// en filtros: { curso, tipo, min: {valor, estricto}, minVotos, orden, desde, limite, resto, explicacion }.
(function (global) {
  "use strict";

  const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[¿?¡!,;:"«»()]/g, " ").replace(/\s+/g, " ").trim();
  const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const palabra = (s) => new RegExp(`(^|\\s)${escapar(s)}(?=\\s|$)`);

  const VACIAS = new Set(("apunte apuntes de del con el la los las lo cual cuales es son que mejor mejores " +
    "dame quiero busco buscar hay para un una unos unas y en curso cursos estrellas estrella me muestra " +
    "mostrar ver top a o por favor mas muy recomendado recomendados recomiendas algun alguno tenga tengan " +
    "tiene tienen sobre votos voto uno una algo dame deme necesito ocupo sirva sirve sirvan sirven estudiar " +
    "repasar ayuda ayude alguna algunos algunas pa pal bueno buena buenos buenas material materiales cosa cosas " +
    "info informacion hay alguien porfa pls").split(" "));

  // Números escritos de varias formas: «examen 3», «tercer parcial», «III parcial», «lab 2».
  const ORDINALES = {
    1: ["1", "i", "primer", "primero", "primera", "1er", "1ro", "1era"],
    2: ["2", "ii", "segundo", "segunda", "2do", "2da"],
    3: ["3", "iii", "tercer", "tercero", "tercera", "3er", "3ro", "3era"],
    4: ["4", "iv", "cuarto", "cuarta", "4to"],
    5: ["5", "v", "quinto", "quinta"],
    6: ["6", "vi", "sexto", "sexta"],
    7: ["7", "vii", "septimo", "setimo", "septima", "setima"],
    8: ["8", "viii", "octavo", "octava"],
  };
  // Clase de material numerado → palabras con las que aparece en los títulos.
  const NUMERADOS = {
    Examen: "examen|examenes|parcial|parciales|ex|prueba|pruebas",
    Laboratorio: "lab|labs|laboratorio|laboratorios",
    Quiz: "quiz|quices|quizes",
    "Práctica": "practica|practicas|tarea|tareas",
  };
  const FORMAS = Object.values(ORDINALES).flat().sort((a, b) => b.length - a.length).join("|");
  const NUMERO_DE = Object.fromEntries(Object.entries(ORDINALES).flatMap(([n, fs]) => fs.map((x) => [x, +n])));

  // ¿El texto (ya normalizado) habla del material `clase` número `n`? (p. ej. Examen 3)
  function mencionaNumero(texto, clase, n) {
    const formas = ORDINALES[n].join("|");
    const pal = NUMERADOS[clase];
    const marca = "(?:n\\.?\\s*[ºo°]?\\.?\\s*|#\\s*|no\\.?\\s+|numero\\s+)?";
    return new RegExp(`(^|[\\s_-])(?:(?:${pal})\\s*${marca}(?:${formas})|(?:${formas})\\s*(?:${pal}))(?=[\\s_.,-]|$)`).test(texto);
  }

  function formasSigla(sigla) {
    const [pre, num] = sigla.toLowerCase().split("-");
    return [`${pre}-${num}`, `${pre}${num}`, `${pre} ${num}`, num];
  }

  function candidatos(c) {
    const cands = [norm(c.nombre), ...(c.alias || []).map(norm)];
    for (const s of [c.sigla, ...(c.siglas_equivalentes || [])]) cands.push(...formasSigla(s));
    return cands.filter(Boolean);
  }

  // Distancia de edición (Levenshtein), para perdonar errores de dedo.
  function distancia(a, b) {
    let previa = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const fila = [i];
      for (let j = 1; j <= b.length; j++) {
        fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      previa = fila;
    }
    return previa[b.length];
  }

  const NUMERAL = /^(\d+|[ivx]+)$/;
  // ¿La palabra escrita (qt) calza con la palabra del curso (ct)? 3 = igual, 2 = abreviatura, 1 = error de dedo.
  function calza(qt, ct) {
    if (qt === ct) return 3;
    if (NUMERAL.test(qt) || NUMERAL.test(ct) || VACIAS.has(qt)) return 0;  // «1», «ii», «de»: solo exactos
    if (qt.length >= 4 && ct.startsWith(qt)) return 2;                     // «expe» → experimentos
    if (qt.length >= 6 && distancia(qt, ct) <= (qt.length >= 9 ? 2 : 1)) return 1;  // «regrecion» («bases» no es «bayes»)
    if (qt.length >= 6 && qt.length < ct.length && distancia(qt, ct.slice(0, qt.length)) <= 1) return 1;  // «regrec»
    return 0;
  }

  // Búsqueda tolerante: abreviaturas («regre», «proba 2», «progra 1») y errores de dedo («experimetos»).
  // Solo se usa si no hubo coincidencia exacta; si dos cursos calzan igual de bien, no adivina.
  function buscarCursoAproximado(q, cursos) {
    const qs = q.split(" ").filter(Boolean);
    const porCurso = [];
    for (const c of cursos) {
      let mejor = null;
      for (const t of candidatos(c)) {
        const ts = t.split(" ");
        for (let i = 0; i + ts.length <= qs.length; i++) {
          let puntos = 0;
          for (let k = 0; k < ts.length && puntos >= 0; k++) {
            const p = calza(qs[i + k], ts[k]);
            puntos = p ? puntos + p : -1;
          }
          if (puntos > 0 && (!mejor || puntos > mejor.puntos)) mejor = { curso: c, texto: qs.slice(i, i + ts.length).join(" "), puntos };
        }
      }
      if (mejor) porCurso.push(mejor);
    }
    porCurso.sort((a, b) => b.puntos - a.puntos);
    if (!porCurso.length || (porCurso[1] && porCurso[1].puntos === porCurso[0].puntos)) return null;
    return porCurso[0];
  }

  function buscarCurso(q, cursos) {
    let mejor = null;
    for (const c of cursos) {
      for (const t of candidatos(c)) {
        if (palabra(t).test(q) && (!mejor || t.length > mejor.texto.length)) mejor = { curso: c, texto: t };
      }
    }
    return mejor || buscarCursoAproximado(q, cursos);
  }

  function numero(s) { return parseFloat(s.replace(",", ".")); }

  // Tipo de material (mismos nombres que scripts/indice.py → TIPOS).
  const TIPOS = [
    ["Quiz", "quiz|quices|quizes|quizzes"],
    ["Examen", "examen|examenes|parcial|parciales|ampliacion|ampliaciones|reposicion|reposiciones"],
    ["Laboratorio", "lab|labs|laboratorio|laboratorios"],
    ["Práctica", "practica|practicas|ejercicios|listas|lista de ejercicios|tareas"],
    ["Resumen", "resumen|resumenes|formulario|formularios|formulas|forro|forros"],
    ["Clase", "clase|clases|notas de clase|presentacion|presentaciones|diapositivas"],
  ];

  function interpretar(texto, cursos, hoy) {
    hoy = hoy || new Date();
    let q = norm(texto);
    const r = { curso: null, tipo: null, numero: null, min: null, minVotos: null, orden: null, desde: null, limite: null, resto: "", explicacion: [] };
    const quitar = (m) => { q = q.replace(m, " ").replace(/\s+/g, " ").trim(); };
    if (!q) return r;

    // Votos: «con más de 5 votos», «al menos 3 votos»
    let m = q.match(/(?:mas de|al menos|minimo|como minimo|>=?)\s*(\d+)\s*votos?/);
    if (m) {
      r.minVotos = parseInt(m[1], 10) + (/mas de|>(?!=)/.test(m[0]) ? 1 : 0);
      r.explicacion.push(`al menos ${r.minVotos} votos`);
      quitar(m[0]);
    }

    // Estrellas
    const N = "([1-5](?:[.,]\\d)?)";
    const reglas = [
      [new RegExp(`(?:mas de|mayor(?:es)? (?:a|que)|arriba de|superior(?:es)? a|>(?!=))\\s*${N}\\s*(?:estrellas?|★)?`), true],
      [new RegExp(`(?:al menos|minimo|como minimo|>=|desde)\\s*${N}\\s*(?:estrellas?|★)`), false],
      [new RegExp(`${N}\\s*(?:estrellas?|★)(?:\\s*(?:o mas|para arriba|en adelante|o superior))?`), false],
    ];
    for (const [re, estricto] of reglas) {
      m = q.match(re);
      if (m) {
        r.min = { valor: numero(m[1]), estricto };
        r.explicacion.push(`${estricto ? "más de" : "al menos"} ${r.min.valor} ★`);
        quitar(m[0]);
        break;
      }
    }

    // Fechas
    const hace = (dias, meses, anos) => {
      const d = new Date(hoy);
      d.setDate(d.getDate() - dias); d.setMonth(d.getMonth() - meses); d.setFullYear(d.getFullYear() - anos);
      return d.toISOString().slice(0, 10);
    };
    const fechas = [
      [/(?:de|desde|del|en)?\s*este ano/, () => [`${hoy.getFullYear()}-01-01`, `desde ${hoy.getFullYear()}`]],
      [/(?:de la |en la )?ultima semana/, () => [hace(7, 0, 0), "última semana"]],
      [/(?:del |en el )?ultimo mes/, () => [hace(0, 1, 0), "último mes"]],
      [/(?:de los |en los )?ultimos (\d+) meses/, (x) => [hace(0, +x[1], 0), `últimos ${x[1]} meses`]],
      [/(?:del |en el )?ultimo ano/, () => [hace(0, 0, 1), "último año"]],
      [/(?:desde|de|del|en)(?: el)?(?: ano)? (20\d\d)/, (x) => [`${x[1]}-01-01`, `desde ${x[1]}`]],
    ];
    for (const [re, f] of fechas) {
      m = q.match(re);
      if (m) {
        const [d, txt] = f(m);
        r.desde = d; r.explicacion.push(txt); quitar(m[0]);
        break;
      }
    }

    // Material numerado: «examen 3», «el tercer parcial», «lab n.º 2». No se filtra por tipo, porque
    // un resumen para el examen 3 también sirve: se buscan títulos y descripciones que lo mencionen.
    for (const [clase, pal] of Object.entries(NUMERADOS)) {
      m = q.match(new RegExp(`(^|\\s)(?:(?:${pal})\\s*(?:#|numero|no)?\\s*(${FORMAS})|(${FORMAS})\\s*(?:${pal}))(?=\\s|$)`));
      if (m) {
        r.numero = { clase, n: NUMERO_DE[m[2] || m[3]] };
        r.explicacion.push(`${clase === "Práctica" ? "práctica" : clase === "Laboratorio" ? "laboratorio" : clase.toLowerCase()} ${r.numero.n}`);
        quitar(m[0]);
        break;
      }
    }

    // Tipo de material: «exámenes de regresión», «quices de probabilidad»
    // (manda la palabra que aparece primero: «resumen parcial» es un resumen).
    let tipo = null;
    for (const [nombre, palabras] of TIPOS) {
      const t = q.match(new RegExp(`(^|\\s)(?:${palabras})(?=\\s|$)`));
      if (t && (!tipo || t.index < tipo.m.index)) tipo = { nombre, m: t };
    }
    if (tipo) {
      r.tipo = tipo.nombre;
      r.explicacion.push(tipo.nombre === "Clase" ? "notas de clase" : `tipo: ${tipo.nombre.toLowerCase()}`);
      quitar(tipo.m[0]);
    }

    // Curso (después de estrellas y fechas para no confundir números)
    const c = buscarCurso(q, cursos);
    if (c) {
      r.curso = c.curso.sigla;
      r.explicacion.unshift(`${c.curso.sigla} ${c.curso.nombre}`);
      quitar(palabra(c.texto));
    }

    // Orden y límite
    m = q.match(/(?:los |las )?(?:top|primeros|mejores) (\d+)|(\d+) mejores/);
    if (m) { r.limite = parseInt(m[1] || m[2], 10); r.orden = "ranking"; quitar(m[0]); }
    else if (/(^|\s)(el|la|lo|cual es el|cual es la|cual) mejor(\s|$)/.test(q) || /^mejor(\s|$)/.test(q)) { r.limite = 1; r.orden = "ranking"; }
    if (/mas votad|popular/.test(q)) r.orden = "votos";
    else if (/reciente|nuevo|ultimos apuntes|lo ultimo/.test(q)) r.orden = "fecha";
    else if (!r.orden && /mejor|recomend|top/.test(q)) r.orden = "ranking";
    if (r.orden === "votos") r.explicacion.push("más votados");
    if (r.orden === "fecha") r.explicacion.push("más recientes primero");
    if (r.limite === 1) r.explicacion.push("el mejor");
    else if (r.limite) r.explicacion.push(`los ${r.limite} mejores`);

    // Lo que sobra se usa como búsqueda de texto libre
    r.resto = q.split(" ").filter((w) => w && !VACIAS.has(w) && !/^(mas|votad\w*|popular\w*|recientes?|nuevos?|ultimos?)$/.test(w)).join(" ");
    return r;
  }

  const api = { interpretar, normalizar: norm, mencionaNumero };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Consulta = api;
})(typeof window !== "undefined" ? window : globalThis);
