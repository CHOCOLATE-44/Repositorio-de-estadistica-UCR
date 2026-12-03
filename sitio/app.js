// Página del ranking: lee data/puntuaciones.json (generado por GitHub Actions)
// y lo muestra con filtros. Sin dependencias ni paso de compilación.
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const f = { texto: $("#f-texto"), curso: $("#f-curso"), tipo: $("#f-tipo"), min: $("#f-min"), fecha: $("#f-fecha"), orden: $("#f-orden") };
  let datos = null;

  const sinTildes = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const rutaURL = (r) => r.split("/").map(encodeURIComponent).join("/");
  const fechaCorta = (iso) => new Date(iso).toLocaleDateString("es-CR", { year: "numeric", month: "short", day: "numeric" });
  const estrellas = (x) => {
    if (x == null) return "☆☆☆☆☆";
    const llenas = Math.min(5, Math.floor(x + 0.25));
    return "★".repeat(llenas) + "☆".repeat(5 - llenas);
  };

  function urlGitHub(ruta) { return `https://github.com/${datos.repositorio}${ruta}`; }
  // PDF e imágenes se abren en el visor del sitio (todas las páginas, también en el celular), que los
  // lee directo del repositorio: no se copian al sitio, así no cuentan para el límite de GitHub Pages.
  // El resto se abre en GitHub.
  const EN_VISOR = new Set(["pdf", "jpg", "jpeg", "png"]);
  function urlAbrir(a) {
    return EN_VISOR.has(a.formato) ? `visor.html?${new URLSearchParams({ ruta: a.ruta })}`
      : urlGitHub(`/blob/${datos.rama}/${rutaURL(a.ruta)}`);
  }
  function urlVotar(a) {
    const p = new URLSearchParams({ template: "puntuar-apunte.yml", title: `Voto: ${a.titulo} (${a.curso})`, apunte: a.ruta });
    return urlGitHub(`/issues/new?${p}`);
  }

  function urlBorrar(a) {
    const p = new URLSearchParams({ template: "borrar-apunte.yml", title: `Borrar: ${a.titulo} (${a.curso})`, apunte: a.ruta });
    return urlGitHub(`/issues/new?${p}`);
  }

  function leerURL() {
    const p = new URLSearchParams(location.search);
    for (const k of Object.keys(f)) if (p.has(k)) f[k].value = p.get(k);
  }
  function escribirURL() {
    const p = new URLSearchParams();
    for (const [k, el] of Object.entries(f)) if (el.value && !(k === "min" && el.value === "0") && !(k === "orden" && el.value === "ranking")) p.set(k, el.value);
    history.replaceState(null, "", (p.toString() ? `?${p}` : location.pathname) + location.hash);
  }

  // Combina los controles con lo que se entendió de la consulta escrita (la consulta manda).
  function filtrosEfectivos() {
    const c = window.Consulta.interpretar(f.texto.value, datos.cursos);
    const minCtrl = parseFloat(f.min.value);
    return {
      consulta: c,
      curso: c.curso || f.curso.value,
      tipo: c.tipo || f.tipo.value,
      sinVotos: !c.min && minCtrl === -1,
      min: c.min || (minCtrl > 0 ? { valor: minCtrl, estricto: false } : null),
      minVotos: c.minVotos,
      desde: c.desde ? new Date(c.desde) : (f.fecha.value ? new Date(f.fecha.value) : null),
      orden: c.orden || f.orden.value,
      texto: c.resto,
    };
  }

  // Texto donde se busca: título, descripción del formulario de subida, autor, curso y nombre del archivo.
  // Los archivos de código también se encuentran con «código», «script» o el lenguaje («r», «python», «sql»).
  const LENGUAJE = { r: "r", rmd: "r", qmd: "r quarto", py: "python", ipynb: "python jupyter cuaderno", sql: "sql" };
  const textoDe = (a) => window.Consulta.normalizar(`${a.titulo} ${a.descripcion || ""} ${a.autor} ${a.curso} ` +
    `${a.ruta.split("/").pop()} ${LENGUAJE[a.formato] ? `codigo script ${LENGUAJE[a.formato]}` : a.formato}`);

  function filtrar(e, sinLimite) {
    const q = e.texto.split(" ").filter(Boolean);
    const num = e.consulta.numero;
    e.avisos = [];
    let lista = datos.apuntes.filter((a) => {
      if (e.curso && a.curso !== e.curso) return false;
      if (e.tipo && a.tipo !== e.tipo) return false;
      if (e.sinVotos && a.votos > 0) return false;
      if (e.min && (a.promedio == null || (e.min.estricto ? a.promedio <= e.min.valor : a.promedio < e.min.valor))) return false;
      if (e.minVotos && a.votos < e.minVotos) return false;
      if (e.desde && new Date(a.fecha) < e.desde) return false;
      return true;
    });
    const hayOtros = Boolean(e.curso || e.tipo || num || e.min || e.minVotos || e.desde || e.sinVotos);
    // «examen 3»: lo que lo menciona en el título o la descripción (también resúmenes para ese examen).
    if (num) {
      const con = lista.filter((a) => window.Consulta.mencionaNumero(textoDe(a), num.clase, num.n));
      const nombre = `${num.clase === "Práctica" ? "la práctica" : num.clase === "Laboratorio" ? "el laboratorio" : `el ${num.clase.toLowerCase()}`} ${num.n}`;
      const delTipo = lista.filter((a) => a.tipo === num.clase);
      if (con.length) lista = con;
      else if (delTipo.length) {
        lista = delTipo;
        e.avisos.push(`ningún apunte menciona ${nombre}; se muestran los de tipo ${num.clase.toLowerCase()}`);
      } else e.avisos.push(`ningún apunte menciona ${nombre}; se muestra todo lo demás que pidió`);
    }
    // Palabras sueltas: basta con que calce alguna; primero los que calzan más (el título vale el doble).
    const calces = new Map();
    if (q.length) {
      // palabras cortas («r», «ii») solo como palabra completa; las demás, también dentro de otra («regre»).
      const esta = (t, w) => w.length > 2 ? t.includes(w) : ` ${t} `.includes(` ${w} `);
      for (const a of lista) {
        const t = textoDe(a), tit = window.Consulta.normalizar(a.titulo);
        const n = q.reduce((suma, w) => suma + (esta(tit, w) ? 2 : esta(t, w) ? 1 : 0), 0);
        if (n) calces.set(a, n);
      }
      if (calces.size) lista = lista.filter((a) => calces.has(a));
      else if (hayOtros) e.avisos.push(`nada menciona «${e.texto}», se muestra lo demás que pidió`);
      else lista = [];
    }
    const orden = {
      ranking: (a, b) => b.puntaje_ranking - a.puntaje_ranking || b.votos - a.votos,
      votos: (a, b) => b.votos - a.votos || b.puntaje_ranking - a.puntaje_ranking,
      fecha: (a, b) => new Date(b.fecha) - new Date(a.fecha),
    }[e.orden];
    lista.sort((a, b) => (calces.get(b) || 0) - (calces.get(a) || 0) || orden(a, b));
    if (e.consulta.limite === 1 && !sinLimite) {
      // «El mejor» es el mejor con votos; uno sin votos solo si nadie ha votado en lo filtrado.
      const votado = lista.find((a) => a.votos > 0);
      return votado ? [votado] : lista.slice(0, 1);
    }
    return e.consulta.limite && !sinLimite ? lista.slice(0, e.consulta.limite) : lista;
  }

  const POR_CURSO = 3;
  const ICONOS_TIPO = { Examen: "📝", Quiz: "⏱️", "Práctica": "✏️", Laboratorio: "🧪", Resumen: "📌", Clase: "🎓" };

  function tarjeta(a) {
    const n = $("#tpl-apunte").content.cloneNode(true);
    n.querySelector(".titulo").textContent = a.titulo;
    const desc = n.querySelector(".desc");
    if (a.descripcion) { desc.textContent = a.descripcion; desc.title = a.descripcion; } else desc.remove();
    n.querySelector(".sigla").textContent = a.curso;
    n.querySelector(".autor").textContent = a.autor;
    n.querySelector(".fecha").textContent = fechaCorta(a.fecha);
    const mb = a.tamano_kb / 1024;
    n.querySelector(".formato").textContent =
      `${a.formato.toUpperCase()} · ${mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, a.tamano_kb)} KB`}`;
    const tipo = n.querySelector(".tipo");
    if (a.tipo) { tipo.textContent = ICONOS_TIPO[a.tipo] + " " + (a.tipo === "Clase" ? "Notas de clase" : a.tipo); tipo.dataset.tipo = a.tipo; }
    else tipo.remove();
    for (const sel of [".puntuar", ".borrar"]) n.querySelector(sel).dataset.apunte = `«${a.titulo}» (${a.curso})`;
    n.querySelector(".estrellas").textContent = a.votos ? estrellas(a.promedio) : "";
    n.querySelector(".valor").textContent = a.votos ? `${a.promedio.toFixed(1)} · ${a.votos} voto${a.votos === 1 ? "" : "s"}` : "Sin votos aún";
    n.querySelector(".puntaje").title = a.votos ? `Promedio ${a.promedio} de ${a.votos} votos` : "Aún no tiene votos";
    n.querySelector(".abrir").href = urlAbrir(a);
    n.querySelector(".puntuar").href = urlVotar(a);
    n.querySelector(".borrar").href = urlBorrar(a);
    const det = n.querySelector(".opiniones");
    if (!a.opiniones.length) det.remove();
    else {
      det.querySelector("summary").textContent = `Ver opiniones (${a.opiniones.length})`;
      const ul = det.querySelector("ul");
      for (const o of a.opiniones) {
        const li = document.createElement("li");
        li.append(`${"★".repeat(o.puntuacion)} — ${o.justificacion} `);
        const enlace = document.createElement("a");
        enlace.href = o.url; enlace.target = "_blank"; enlace.rel = "noopener";
        enlace.textContent = `@${o.usuario}, ${fechaCorta(o.fecha)}`;
        li.append(enlace);
        ul.append(li);
      }
    }
    return n;
  }

  function mostrarInterpretacion(e) {
    const caja = $("#interpretacion");
    const texto = f.texto.value.trim();
    caja.hidden = !texto;
    if (!texto) { if (!hayChat()) $("#hero-ia").href = urlGitHub("/issues/new?template=preguntar.yml"); return; }
    const partes = [...e.consulta.explicacion];
    if (e.texto) partes.push(`texto «${e.texto}»`);
    $("#entendi").textContent = (partes.length ? `Entendí: ${partes.join(" · ")}` : "")
      + (e.avisos && e.avisos.length ? ` (${e.avisos.join("; ")})` : "");
    const p = new URLSearchParams({ template: "preguntar.yml", title: `Pregunta: ${texto.slice(0, 80)}`, pregunta: texto });
    if (!hayChat()) $("#preguntar-ia").href = $("#hero-ia").href = urlGitHub(`/issues/new?${p}`);
  }

  function hayFiltros() {
    return Object.entries(f).some(([k, el]) => el.value && !(k === "min" && el.value === "0") && !(k === "orden" && el.value === "ranking"));
  }

  function pintar() {
    escribirURL();
    $("#limpiar").hidden = !hayFiltros();
    const e = filtrosEfectivos();
    const lista = filtrar(e);
    const cont = $("#resultados");
    cont.replaceChildren();
    mostrarInterpretacion(e);
    const mejor = e.consulta.limite === 1 && lista[0];
    $("#resumen").textContent = mejor
      ? (mejor.votos
        ? `El mejor puntuado es «${mejor.titulo}» (${mejor.promedio.toFixed(1)} ★, ${mejor.votos} voto${mejor.votos === 1 ? "" : "s"})` +
          (mejor.votos < 3 ? "; tiene pocos votos, así que puede cambiar." : ".")
        : `Todavía nadie ha puntuado ${filtrar(e, true).length === 1 ? "este apunte" : "estos apuntes"}, así que no hay un mejor; ` +
          `se muestra el primero de la lista («${mejor.titulo}»). Si lo usa, ¡puntúelo!`)
      : `${lista.length} apunte${lista.length === 1 ? "" : "s"}` +
        (lista.length !== datos.apuntes.length ? ` (de ${datos.apuntes.length})` : "") +
        (!e.curso && !e.tipo && !f.texto.value.trim() ? ` · se muestran los ${POR_CURSO} mejores de cada curso; elija un curso para ver todos.` : "");

    if (!lista.length) {
      const d = document.createElement("div");
      d.className = "vacio";
      const cursoSolo = e.curso && !f.texto.value.trim() && datos.cursos.find((c) => c.sigla === e.curso);
      if (cursoSolo && !datos.apuntes.some((a) => a.curso === e.curso)) {
        const p = new URLSearchParams({ template: "subir-apunte.yml", curso: `${cursoSolo.sigla} — ${cursoSolo.nombre}` });
        d.innerHTML = `Todavía no hay apuntes de ${cursoSolo.sigla} ${cursoSolo.nombre}. `
          + `<a href="${urlGitHub(`/issues/new?${p}`)}" target="_blank" rel="noopener">¡Suba el primero!</a>`;
      } else {
        d.innerHTML = datos.apuntes.length ? "Ningún apunte coincide con los filtros." :
          `Todavía no hay apuntes. <a href="${urlGitHub("/issues/new?template=subir-apunte.yml")}">¡Suba el primero!</a>`;
      }
      cont.append(d);
      return;
    }
    // Con "Todos los cursos" se agrupa por curso (en orden del plan de estudios).
    const grupos = e.curso ? [[datos.cursos.find((c) => c.sigla === e.curso), lista]]
      : datos.cursos.map((c) => [c, lista.filter((a) => a.curso === c.sigla)]).filter(([, l]) => l.length);
    // Mirando todos los cursos sin buscar nada: solo los mejores de cada curso, para no mostrar
    // un muro de cientos de apuntes. «Ver todos» filtra por ese curso.
    const resumido = !e.curso && !e.tipo && !f.texto.value.trim();  // (con texto escrito se muestra todo)
    for (const [curso, items] of grupos) {
      const sec = document.createElement("section");
      sec.className = "grupo";
      const h = document.createElement("h2");
      h.textContent = `${curso.sigla} ${curso.nombre} `;
      const s = document.createElement("small");
      s.textContent = `· ciclo ${curso.ciclo}`;
      h.append(s);
      sec.append(h);
      const visibles = resumido ? items.slice(0, POR_CURSO) : items;
      for (const a of visibles) sec.append(tarjeta(a));
      if (visibles.length < items.length) {
        const ver = document.createElement("button");
        ver.type = "button";
        ver.className = "boton ver-todos";
        ver.textContent = `Ver los ${items.length} apuntes de ${curso.sigla} →`;
        ver.addEventListener("click", () => {
          f.curso.value = curso.sigla;
          pintar();
          window.scrollTo({ top: $("#resumen").offsetTop - 12, behavior: "smooth" });
        });
        sec.append(ver);
      }
      cont.append(sec);
    }
  }

  // Ranking de quienes suben apuntes: calidad antes que cantidad. Se ordena por el promedio ponderado
  // (bayesiano) de las estrellas de sus apuntes, igual que los apuntes: se parte de `votos_previos` votos
  // imaginarios de `media_previa` ★ (3 de 3.5), así que 1 voto de 5 ★ pesa menos que 3 votos de 5 ★.
  // Quien no tiene votos queda en 3.5. Si empatan, gana quien subió más apuntes.
  function contribuyentes() {
    const neutral = datos.config?.media_previa ?? 3.5;
    const previos = datos.config?.votos_previos ?? 3;
    const porAutor = new Map();
    for (const a of datos.apuntes) {
      if (!a.autor || a.autor === "desconocido") continue;
      const c = porAutor.get(a.autor) || { autor: a.autor, apuntes: 0, votos: 0, suma: 0 };
      c.apuntes += 1;
      c.votos += a.votos;
      c.suma += a.votos ? a.promedio * a.votos : 0;
      porAutor.set(a.autor, c);
    }
    const lista = [...porAutor.values()].map((c) => ({ ...c, promedio: c.votos ? c.suma / c.votos : null,
      puntaje: (previos * neutral + c.suma) / (previos + c.votos) }));
    const redondeado = (c) => Math.round(c.puntaje * 100) / 100;
    lista.sort((x, y) => redondeado(y) - redondeado(x) || y.apuntes - x.apuntes || y.votos - x.votos
      || x.autor.localeCompare(y.autor));
    return lista;
  }

  function foto(autor, tam) {
    const img = document.createElement("img");
    img.src = `https://github.com/${encodeURIComponent(autor)}.png?size=${tam * 2}`;
    img.alt = ""; img.loading = "lazy"; img.width = tam; img.height = tam;
    img.onerror = () => img.remove();
    return img;
  }
  const cifrasDe = (c) => (c.votos ? `${c.promedio.toFixed(1)} ★ · ${c.votos} voto${c.votos === 1 ? "" : "s"}` : "Sin votos aún")
    + ` · ${c.apuntes} apunte${c.apuntes === 1 ? "" : "s"}`;

  // Top 3 arriba en la página: al tocar a alguien se filtra la lista por sus apuntes.
  function pintarPodio(lista) {
    const ol = $("#podio");
    ol.replaceChildren();
    if (!lista.length) return;
    const medallas = ["🥇", "🥈", "🥉"];
    lista.slice(0, 3).forEach((c, i) => {
      const li = document.createElement("li");
      if (i === 0) li.className = "primero";
      const b = document.createElement("button");
      b.type = "button";
      b.title = `Ver los apuntes de @${c.autor}`;
      const pos = document.createElement("span");
      pos.className = "posicion";
      pos.textContent = medallas[i];
      const nombre = document.createElement("strong");
      nombre.textContent = `@${c.autor}`;
      const cifras = document.createElement("small");
      cifras.textContent = cifrasDe(c);
      const texto = document.createElement("span");
      texto.className = "texto";
      texto.append(nombre, cifras);
      b.append(pos, foto(c.autor, 40), texto);
      b.addEventListener("click", () => buscar(c.autor));
      li.append(b);
      ol.append(li);
    });
    $("#top-contribuyentes").hidden = false;
  }

  function pintarContribuyentes() {
    const ol = $("#lista-contribuyentes");
    ol.replaceChildren();
    const lista = contribuyentes();
    pintarPodio(lista);
    if (!lista.length) {
      ol.outerHTML = '<p class="vacio">Todavía no hay contribuyentes. ¡Sea el primero!</p>';
      return;
    }
    const medallas = ["🥇", "🥈", "🥉"];
    lista.slice(0, 20).forEach((c, i) => {
      const li = document.createElement("li");
      const pos = document.createElement("span");
      pos.className = "posicion";
      pos.textContent = medallas[i] || `${i + 1}.`;
      const foto = document.createElement("img");
      foto.src = `https://github.com/${encodeURIComponent(c.autor)}.png?size=64`;
      foto.alt = ""; foto.loading = "lazy"; foto.width = 32; foto.height = 32;
      foto.onerror = () => foto.remove();
      const nombre = document.createElement("a");
      nombre.className = "nombre";
      nombre.href = `https://github.com/${encodeURIComponent(c.autor)}`;
      nombre.target = "_blank"; nombre.rel = "noopener";
      nombre.textContent = `@${c.autor}`;
      const cifras = document.createElement("span");
      cifras.className = "cifras";
      cifras.textContent = (c.votos ? `${c.promedio.toFixed(1)} ★ (${c.votos} voto${c.votos === 1 ? "" : "s"})` : "Sin votos aún")
        + ` · ${c.apuntes} apunte${c.apuntes === 1 ? "" : "s"}`;
      const datosC = document.createElement("div");
      datosC.className = "datos";
      datosC.append(nombre, cifras);
      li.append(pos, foto, datosC);
      ol.append(li);
    });
  }

  // Uso diario de Gemini: lo lleva el robot en el issue con etiqueta «estado-ia».
  async function pintarEstadoIA() {
    try {
      const r = await fetch(`https://api.github.com/repos/${datos.repositorio}/issues?labels=estado-ia&state=open&per_page=1`);
      const [issue] = await r.json();
      const m = issue && /<!-- estado-ia (\{[\s\S]*?\}) -->/.exec(issue.body || "");
      if (!m) return;
      if (datos.ia?.mostrar_desde && Date.now() < new Date(datos.ia.mostrar_desde)) return;  // aún no empieza
      const estado = JSON.parse(m[1]);
      const limites = datos.ia?.limites_diarios || {};
      const reinicio = new Date(estado.reinicio);
      const nuevoDia = Date.now() >= reinicio;  // ya se reinició y el robot aún no lo anotó
      // Las preguntas del chat de la página las cuenta el intermediario de Cloudflare, no el robot.
      const chat = hayChat() ? await usoChat() : null;
      const diaActual = nuevoDia ? null : estado.dia;
      const delChat = chat && (chat.dia === diaActual || (nuevoDia && chat.dia > estado.dia)) ? chat.preguntas : 0;
      const ul = $("#estado-usos");
      let peor = "verde", libres = Infinity;
      const orden = { verde: 0, amarillo: 1, rojo: 2 };
      for (const [modelo, uso] of datos.ia?.usos || []) {
        const n = (nuevoDia ? 0 : estado.consultas[modelo] || 0) + (modelo === datos.ia?.modelo_chat ? delChat : 0);
        const lim = limites[modelo];
        const agotado = !nuevoDia && estado.agotados.includes(modelo);
        const li = document.createElement("li");
        const pct = lim ? Math.min(100, Math.round((100 * n) / lim)) : 0;
        li.className = agotado || pct >= 100 ? "rojo" : pct >= 80 ? "amarillo" : "verde";
        if (orden[li.className] > orden[peor]) peor = li.className;
        if (lim) libres = Math.min(libres, agotado ? 0 : Math.max(0, lim - n));
        const t = document.createElement("span");
        t.textContent = `${uso}: ${agotado ? "agotada" : lim ? `${n} de ${lim}` : `${n} hoy`}`;
        const barra = document.createElement("span");
        barra.className = "barra";
        barra.append(Object.assign(document.createElement("span"), { style: `width:${agotado ? 100 : pct}%` }));
        li.append(t, barra);
        ul.append(li);
      }
      const horas = Math.max(0, (reinicio - Date.now()) / 36e5);
      const hora = reinicio.toLocaleTimeString("es-CR", { hour: "numeric", minute: "2-digit" });
      $("#estado-reinicio").textContent = nuevoDia ? "Recién reiniciada" :
        `se reinicia a las ${hora} (en ${horas >= 1 ? `${Math.floor(horas)} h` : `${Math.ceil(horas * 60)} min`})`;
      $("#estado-enlace").href = issue.html_url;
      $("#estado-punto").className = `punto ${peor}`;
      $("#estado-resumen").textContent = peor === "rojo" ? "IA agotada por hoy"
        : peor === "amarillo" ? "IA: quedan pocas consultas"
        : `IA disponible${Number.isFinite(libres) ? ` · ${libres} consultas libres` : ""}`;
      $("#estado-ia").hidden = false;
    } catch (e) { /* sin conexión a la API de GitHub: no se muestra */ }
  }

  // Cifras de la portada.
  function pintarCifras() {
    const fmt = (n) => n.toLocaleString("es-CR");
    $("#c-apuntes").textContent = fmt(datos.apuntes.length);
    $("#c-cursos").textContent = fmt(new Set(datos.apuntes.map((a) => a.curso)).size);
    $("#c-votos").textContent = fmt(datos.apuntes.reduce((s, a) => s + a.votos, 0));
    $("#c-autores").textContent = fmt(new Set(datos.apuntes.map((a) => a.autor).filter((x) => x && x !== "desconocido")).size);
    $("#cifras").hidden = false;
  }

  // Pestañas de la guía; el enlace #guia-<nombre> abre la pestaña correspondiente.
  // Pestañas: cada grupo (.pestanas) funciona aparte (guía, lenguajes…).
  function abrirPestana(nombre, desplazar) {
    const tab = document.getElementById(`tab-${nombre}`);
    if (!tab) return;
    for (const t of tab.closest("[role=tablist]").querySelectorAll("[role=tab]")) {
      const activa = t === tab;
      t.setAttribute("aria-selected", activa);
      t.tabIndex = activa ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !activa;
    }
    if (desplazar) tab.closest("section").scrollIntoView();
  }
  function iniciarPestanas(raiz = document) {
    for (const lista of raiz.querySelectorAll(".pestanas")) iniciarGrupo([...lista.querySelectorAll("[role=tab]")]);
  }
  function iniciarGrupo(tabs) {
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => abrirPestana(t.id.slice(4)));
      t.addEventListener("keydown", (ev) => {
        const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        const otra = tabs[(i + d + tabs.length) % tabs.length];
        abrirPestana(otra.id.slice(4)); otra.focus();
      });
    });
  }
  // Enlace directo a una guía (…#guia-borrar): se abre cuando ya cargó la lista, para que no se corra.
  function irAGuiaDelEnlace() {
    const m = /^#guia-(\w+)/.exec(location.hash);
    if (m) abrirPestana(m[1], true);
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  // Sección «R, SQL y Python»: chuletas (chuletas.js) y el código que subieron los estudiantes.
  function resaltar(codigo, comentario) {
    const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const re = new RegExp(`("[^"\\n]*"|'[^'\\n]*')|(${comentario}.*$)`, "gm");
    let html = "", i = 0;
    for (const m of codigo.matchAll(re)) {
      html += esc(codigo.slice(i, m.index)) + `<span class="${m[1] ? "cad" : "com"}">${esc(m[0])}</span>`;
      i = m.index + m[0].length;
    }
    return html + esc(codigo.slice(i));
  }
  function pintarProgramacion() {
    const caja = $("#prog");
    const C = window.CHULETAS;
    if (!caja || !C) return;
    const lenguajes = Object.entries(C);
    const tabs = document.createElement("div");
    tabs.className = "pestanas";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Lenguajes");
    const paneles = [];
    lenguajes.forEach(([clave, L], i) => {
      const id = clave.toLowerCase();
      const subidos = datos.apuntes.filter((a) => L.formatos.includes(a.formato))
        .sort((a, b) => a.curso.localeCompare(b.curso) || a.titulo.localeCompare(b.titulo, "es"));
      const b = document.createElement("button");
      b.type = "button"; b.id = `tab-${id}`; b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", `prog-${id}`); b.setAttribute("aria-selected", i === 0);
      b.textContent = `${L.icono} ${L.nombre}${subidos.length ? ` (${subidos.length})` : ""}`;
      tabs.append(b);

      const panel = document.createElement("div");
      panel.className = "panel"; panel.id = `prog-${id}`; panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", b.id); panel.hidden = i !== 0;
      const intro = document.createElement("p");
      intro.className = "prog-intro nota"; intro.textContent = L.intro;
      const fichas = document.createElement("div");
      fichas.className = "fichas";
      const comentario = clave === "SQL" ? "--" : "#";
      for (const fi of L.fichas) {
        const art = document.createElement("article");
        art.className = "ficha";
        const cab = document.createElement("header");
        const h = document.createElement("h3");
        h.textContent = fi.titulo;
        const cur = document.createElement("span");
        cur.className = "cursos"; cur.textContent = fi.cursos;
        h.append(cur);
        const copiar = document.createElement("button");
        copiar.type = "button"; copiar.className = "copiar"; copiar.textContent = "Copiar";
        copiar.setAttribute("aria-label", `Copiar el código de «${fi.titulo}» (${L.nombre})`);
        copiar.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(fi.codigo);
            copiar.textContent = "✓ Copiado"; copiar.classList.add("listo");
          } catch (e) { copiar.textContent = "Seleccione y copie"; }
          setTimeout(() => { copiar.textContent = "Copiar"; copiar.classList.remove("listo"); }, 1800);
        });
        cab.append(h, copiar);
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.innerHTML = resaltar(fi.codigo, comentario);
        pre.append(code);
        art.append(cab, pre);
        fichas.append(art);
      }

      const sub = document.createElement("div");
      sub.className = "subidos";
      const h3 = document.createElement("h3");
      h3.textContent = `Código de ${L.nombre} subido por estudiantes`;
      const peq = document.createElement("small");
      peq.textContent = subidos.length ? `${subidos.length} archivo${subidos.length === 1 ? "" : "s"}` : "todavía ninguno";
      h3.append(peq);
      sub.append(h3);
      if (subidos.length) {
        const ul = document.createElement("ul");
        ul.className = "lista-codigo";
        for (const a of subidos) {
          const li = document.createElement("li");
          const en = document.createElement("a");
          en.href = urlAbrir(a); en.target = "_blank"; en.rel = "noopener";
          en.title = `${a.titulo} · ${a.curso} · por ${a.autor}`;
          const s1 = Object.assign(document.createElement("span"), { className: "s", textContent: a.curso });
          const t = Object.assign(document.createElement("span"), { className: "t", textContent: a.titulo });
          const x = Object.assign(document.createElement("span"), { className: "x", textContent: a.formato });
          en.append(s1, t, x);
          li.append(en);
          ul.append(li);
        }
        sub.append(ul);
      } else {
        const p = document.createElement("p");
        p.className = "nota";
        p.append(`Nadie ha subido código de ${L.nombre} todavía. `);
        const sube = Object.assign(document.createElement("a"), { href: urlGitHub("/issues/new?template=subir-apunte.yml"),
          target: "_blank", rel: "noopener", textContent: "Suba el primero" });
        sube.dataset.accion = "subir";
        p.append(sube, " (si GitHub no le deja adjuntarlo, comprímalo en .zip).");
        sub.append(p);
      }
      panel.append(intro, fichas, sub);
      paneles.push(panel);
    });
    caja.replaceChildren(tabs, ...paneles);
    iniciarGrupo([...tabs.querySelectorAll("[role=tab]")]);
  }

  // Chat de la IA en la página: habla con el intermediario de Cloudflare (ia-chat/worker.js), que guarda
  // la clave de Gemini. Si no está configurado (config.json → ia.url_chat), se pregunta por GitHub.
  const urlChat = () => (datos.ia?.url_chat || "").replace(/\/?$/, "/");
  const hayChat = () => Boolean(datos.ia?.url_chat);

  // Markdown mínimo y seguro para las respuestas: párrafos, listas, **negrita** y [enlaces](https://…).
  function markdown(texto) {
    const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const enLinea = (x) => esc(x)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    const html = [];
    let lista = null;
    const cerrar = () => { if (lista) { html.push(`</${lista}>`); lista = null; } };
    for (const linea of String(texto).split(/\n/)) {
      const m = linea.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/);
      if (m) {
        const tipo = m[1] ? "ul" : "ol";
        if (lista !== tipo) { cerrar(); html.push(`<${tipo}>`); lista = tipo; }
        html.push(`<li>${enLinea(m[3])}</li>`);
      } else if (linea.trim()) {
        cerrar();
        html.push(`<p>${enLinea(linea.trim())}</p>`);
      } else cerrar();
    }
    cerrar();
    return html.join("");
  }

  async function usoChat() {
    try { return await (await fetch(`${urlChat()}uso`, { cache: "no-store" })).json(); } catch (e) { return null; }
  }
  async function pintarRestantes() {
    const uso = await usoChat();
    const max = datos.ia?.chat_max_por_dia;
    $("#chat-restantes").textContent = uso && max ? ` · quedan ${Math.max(0, max - uso.preguntas)} preguntas hoy` : "";
  }

  function burbuja(clase, contenido, comoHtml) {
    const b = document.createElement("div");
    b.className = `burbuja ${clase}`;
    if (comoHtml) b.innerHTML = contenido; else b.textContent = contenido;
    const caja = $("#chat-mensajes");
    caja.append(b);
    caja.scrollTop = caja.scrollHeight;
    return b;
  }

  async function preguntarIA(texto) {
    texto = (texto || "").trim();
    const boton = $("#chat-enviar"), area = $("#chat-texto");
    if (texto.length < 3 || boton.disabled) return;
    area.value = ""; area.style.height = "";
    burbuja("yo", texto);
    const espera = burbuja("ia pensando", "Buscando en los apuntes");
    boton.disabled = true;
    try {
      const r = await fetch(`${urlChat()}preguntar`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pregunta: texto }),
      });
      const d = await r.json().catch(() => ({}));
      espera.remove();
      if (r.ok && d.respuesta) burbuja("ia", markdown(d.respuesta), true);
      else burbuja("ia error", d.error || "La IA no respondió. Intente de nuevo en un momento.");
    } catch (e) {
      espera.remove();
      burbuja("ia error", "No hay conexión con la IA. Revise su internet e intente de nuevo.");
    } finally {
      boton.disabled = false;
      pintarRestantes();
    }
  }

  function iniciarChat() {
    if (!hayChat()) return;
    $("#chat-ia").hidden = false;
    // Los botones «Preguntar a la IA» llevan al chat en vez de a GitHub.
    for (const sel of ["#btn-preguntar", "#hero-ia"]) {
      const a = $(sel);
      a.href = "#chat-ia"; a.removeAttribute("target"); delete a.dataset.accion;
    }
    $("#btn-preguntar-nota").textContent = "Responde aquí mismo, sin cuenta";
    $("#hero-ia-como").textContent = ": responde aquí mismo en segundos, sin cuenta.";
    const irAlChat = (ev) => { ev.preventDefault(); $("#chat-ia").scrollIntoView({ block: "center" }); $("#chat-texto").focus(); };
    $("#btn-preguntar").addEventListener("click", irAlChat);
    $("#hero-ia").addEventListener("click", irAlChat);
    // «¿No era eso? Pregúntele a la IA»: manda lo que escribió en el buscador.
    const otra = $("#preguntar-ia");
    otra.href = "#chat-ia"; otra.removeAttribute("target"); delete otra.dataset.accion;
    otra.addEventListener("click", (ev) => {
      ev.preventDefault();
      $("#chat-ia").scrollIntoView({ block: "center" });
      preguntarIA(f.texto.value);
    });
    const area = $("#chat-texto");
    area.addEventListener("input", () => { area.style.height = ""; area.style.height = `${Math.min(area.scrollHeight, 140)}px`; });
    area.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); preguntarIA(area.value); }
    });
    $("#chat-form").addEventListener("submit", (ev) => { ev.preventDefault(); preguntarIA(area.value); });
    for (const b of document.querySelectorAll("[data-pregunta]")) b.addEventListener("click", () => preguntarIA(b.dataset.pregunta));
    pintarRestantes();
  }

  // Antes de mandar a un formulario de GitHub se explica qué hacer ahí y qué pasa después.
  const TITULOS = { subir: "📤 Subir un apunte", puntuar: "⭐ Puntuar un apunte", borrar: "🗑️ Borrar un apunte", preguntar: "🤖 Preguntar a la IA" };
  const leerPref = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guardarPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  function iniciarDialogo() {
    const dlg = $("#dialogo");
    if (typeof dlg.showModal !== "function") return;  // navegador viejo: se va directo a GitHub
    document.addEventListener("click", (ev) => {
      const enlace = ev.target.closest("a[data-accion]");
      if (!enlace || !enlace.href || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      const accion = enlace.dataset.accion;
      const recordable = accion !== "borrar";  // borrar siempre avisa
      if (recordable && leerPref(`guia-vista-${accion}`)) return;
      ev.preventDefault();
      $("#dialogo-titulo").textContent = TITULOS[accion];
      const cuerpo = $("#dialogo-cuerpo");
      cuerpo.replaceChildren($(`#modal-${accion}`).content.cloneNode(true));
      for (const el of cuerpo.querySelectorAll(".dialogo-apunte")) el.textContent = enlace.dataset.apunte || "este apunte";
      $("#dialogo-recordar").hidden = !recordable;
      $("#dialogo-check").checked = false;
      const seguir = $("#dialogo-seguir");
      seguir.href = enlace.href;
      seguir.textContent = accion === "borrar" ? "Sí, ir a borrarlo en GitHub →" : "Continuar en GitHub →";
      seguir.onclick = () => {
        if (recordable && $("#dialogo-check").checked) guardarPref(`guia-vista-${accion}`, "1");
        dlg.close();
      };
      dlg.showModal();
    });
    // Enlaces internos del diálogo (p. ej. «Ver la guía completa») lo cierran.
    dlg.addEventListener("click", (ev) => {
      if (ev.target === dlg || ev.target.closest("[data-cerrar]")) dlg.close();
    });
    // Cualquier enlace con data-tab abre esa pestaña de la guía.
    document.addEventListener("click", (ev) => {
      const t = ev.target.closest("[data-tab]");
      if (!t) return;
      ev.preventDefault();
      abrirPestana(t.dataset.tab, true);
      history.replaceState(null, "", `${location.search}#guia-${t.dataset.tab}`);
    });
  }

  function buscar(texto) {
    f.texto.value = texto;
    pintar();
    $("#apuntes").scrollIntoView();
  }

  async function iniciar() {
    iniciarPestanas();
    iniciarDialogo();
    try {
      const r = await fetch("data/puntuaciones.json", { cache: "no-cache" });
      datos = await r.json();
    } catch (e) {
      $("#resumen").textContent = "No se pudieron cargar los datos. Intente recargar la página.";
      return;
    }
    let ciclo = null, grupo = null;
    for (const c of datos.cursos) {
      if (c.ciclo !== ciclo) {
        ciclo = c.ciclo;
        grupo = document.createElement("optgroup");
        grupo.label = `Ciclo ${ciclo}`;
        f.curso.append(grupo);
      }
      grupo.append(new Option(`${c.sigla} ${c.nombre}`, c.sigla));
    }
    const urlSubir = urlGitHub("/issues/new?template=subir-apunte.yml");
    $("#btn-subir").href = urlSubir;
    for (const a of document.querySelectorAll('[data-enlace="subir"]')) a.href = urlSubir;
    $("#btn-preguntar").href = $("#hero-ia").href = urlGitHub("/issues/new?template=preguntar.yml");
    $("#nav-github").href = urlGitHub("");
    $("#enlace-contribuir").href = urlGitHub(`/blob/${datos.rama}/CONTRIBUIR.md#actualizar-o-borrar-un-apunte`);
    $("#enlace-issues").href = urlGitHub("/issues");
    $("#generado").textContent = `Datos actualizados: ${new Date(datos.generado).toLocaleString("es-CR")}`;
    leerURL();
    for (const el of Object.values(f)) el.addEventListener("input", pintar);
    const masFiltros = $("#mas-filtros");
    masFiltros.addEventListener("click", () => {
      const abierto = $(".filtros").classList.toggle("abiertos");
      masFiltros.setAttribute("aria-expanded", abierto);
      masFiltros.textContent = abierto ? "Menos filtros" : "Más filtros";
    });
    $("#form-buscar").addEventListener("submit", (ev) => { ev.preventDefault(); buscar(f.texto.value); });
    for (const chip of document.querySelectorAll("[data-ejemplo]")) chip.addEventListener("click", () => buscar(chip.dataset.ejemplo));
    $("#limpiar").addEventListener("click", () => {
      f.texto.value = ""; f.curso.value = ""; f.tipo.value = ""; f.min.value = "0"; f.fecha.value = ""; f.orden.value = "ranking";
      pintar();
    });
    pintar();
    pintarCifras();
    pintarContribuyentes();
    pintarProgramacion();
    iniciarChat();
    irAGuiaDelEnlace();
    // El recuadro de la IA aparece después y empuja todo: se vuelve a ubicar la guía.
    pintarEstadoIA().then(() => { if (location.hash && !$("#estado-ia").hidden) irAGuiaDelEnlace(); });
  }
  iniciar();
})();
