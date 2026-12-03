// Decoración de la portada: densidades de la normal, t de Student, ji cuadrado y F, dibujadas en SVG.
// Solo es adorno (aria-hidden); si este archivo no carga, la página funciona igual.
(function () {
  "use strict";

  // ln Γ(x) con la aproximación de Lanczos (suficiente para dibujar).
  function lnGamma(x) {
    const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
    x -= 1;
    let a = 0.99999999999980993;
    const t = x + 7.5;
    g.forEach((c, i) => { a += c / (x + i + 1); });
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  const normal = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  const tStudent = (gl) => (x) => Math.exp(lnGamma((gl + 1) / 2) - lnGamma(gl / 2)
    - 0.5 * Math.log(gl * Math.PI) - ((gl + 1) / 2) * Math.log(1 + x * x / gl));
  const jiCuadrado = (k) => (x) => x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2
    - (k / 2) * Math.log(2) - lnGamma(k / 2));
  const fSnedecor = (d1, d2) => (x) => x <= 0 ? 0 : Math.exp(0.5 * (d1 * Math.log(d1 * x) + d2 * Math.log(d2)
    - (d1 + d2) * Math.log(d1 * x + d2)) - Math.log(x) - (lnGamma(d1 / 2) + lnGamma(d2 / 2) - lnGamma((d1 + d2) / 2)));

  // Convierte una densidad en un trazo SVG dentro de la caja {x, y, ancho, alto}.
  function trazo(f, desde, hasta, caja, altoMax, cerrar, a, b) {
    const n = 160, pts = [];
    const lo = a ?? desde, hi = b ?? hasta;
    for (let i = 0; i <= n; i++) {
      const x = lo + (hi - lo) * i / n;
      const px = caja.x + ((x - desde) / (hasta - desde)) * caja.ancho;
      const py = caja.y + caja.alto - Math.min(1, f(x) / altoMax) * caja.alto;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    let d = "M" + pts.join("L");
    if (cerrar) {
      const x0 = caja.x + ((lo - desde) / (hasta - desde)) * caja.ancho;
      const x1 = caja.x + ((hi - desde) / (hasta - desde)) * caja.ancho;
      d += `L${x1.toFixed(1)},${caja.y + caja.alto}L${x0.toFixed(1)},${caja.y + caja.alto}Z`;
    }
    return d;
  }

  function el(nombre, attrs, texto) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", nombre);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (texto) e.textContent = texto;
    return e;
  }

  function dibujar(contenedor) {
    const svg = el("svg", { class: "curvas", viewBox: "0 0 1200 420", preserveAspectRatio: "xMaxYMax meet",
      "aria-hidden": "true", focusable: "false" });

    // Normal estándar contra t con 3 g.l. (colas más pesadas) y la región de rechazo al 5 %.
    const grande = { x: 720, y: 175, ancho: 450, alto: 200 };
    const pico = normal(0) * 1.04;
    const z = 1.96;
    svg.append(
      el("path", { class: "cola", d: trazo(normal, -4, 4, grande, pico, true, -4, -z) }),
      el("path", { class: "cola", d: trazo(normal, -4, 4, grande, pico, true, z, 4) }),
      el("line", { class: "eje", x1: grande.x - 10, x2: grande.x + grande.ancho + 10, y1: grande.y + grande.alto, y2: grande.y + grande.alto }),
      el("path", { class: "linea", d: trazo(normal, -4, 4, grande, pico) }),
      el("path", { class: "linea punteada", d: trazo(tStudent(3), -4, 4, grande, pico) }),
    );
    for (const lado of [-1, 1]) {
      const px = grande.x + ((lado * z + 4) / 8) * grande.ancho;
      svg.append(el("line", { class: "guia", x1: px, x2: px, y1: grande.y + 95, y2: grande.y + grande.alto }),
        el("text", { class: "rotulo", x: px, y: grande.y + grande.alto + 22, "text-anchor": "middle" }, lado < 0 ? "−1.96" : "1.96"));
    }
    svg.append(
      el("text", { class: "rotulo grande", x: grande.x + grande.ancho / 2 + 60, y: grande.y + 10 }, "N(0, 1)"),
      el("text", { class: "rotulo", x: grande.x + grande.ancho * 0.74, y: grande.y + grande.alto - 62 }, "t₃"),
      el("text", { class: "rotulo", x: grande.x + 30, y: grande.y + grande.alto - 26 }, "α/2"),
      el("text", { class: "rotulo", x: grande.x + grande.ancho - 64, y: grande.y + grande.alto - 26 }, "α/2"),
    );

    // Ji cuadrado y F, más pequeñas, arriba (a la derecha del texto de la portada).
    const chica1 = { x: 960, y: 30, ancho: 200, alto: 90 };
    const chica2 = { x: 730, y: 30, ancho: 200, alto: 90 };
    const ji = jiCuadrado(4), fd = fSnedecor(5, 10);
    svg.append(
      el("line", { class: "eje", x1: chica1.x, x2: chica1.x + chica1.ancho, y1: chica1.y + chica1.alto, y2: chica1.y + chica1.alto }),
      el("path", { class: "relleno", d: trazo(ji, 0, 14, chica1, 0.2, true, 9.49, 14) }),
      el("path", { class: "linea fina", d: trazo(ji, 0, 14, chica1, 0.2) }),
      el("text", { class: "rotulo", x: chica1.x + chica1.ancho - 4, y: chica1.y + 18, "text-anchor": "end" }, "χ²₄"),
      el("line", { class: "eje", x1: chica2.x, x2: chica2.x + chica2.ancho, y1: chica2.y + chica2.alto, y2: chica2.y + chica2.alto }),
      el("path", { class: "relleno", d: trazo(fd, 0, 5, chica2, 0.8, true, 3.33, 5) }),
      el("path", { class: "linea fina", d: trazo(fd, 0, 5, chica2, 0.8) }),
      el("text", { class: "rotulo", x: chica2.x + chica2.ancho - 4, y: chica2.y + 18, "text-anchor": "end" }, "F₅,₁₀"),
    );
    contenedor.prepend(svg);
  }

  const hero = document.querySelector(".hero");
  if (hero) dibujar(hero);
})();
