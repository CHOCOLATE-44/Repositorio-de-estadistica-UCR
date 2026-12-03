// Intermediario del chat de la página (Cloudflare Workers, plan gratuito).
//
// La clave de Gemini no puede ir en la página (sería pública), así que la página le manda la pregunta a
// este worker, que la completa con el contexto público del ranking (data/ia.json, lo genera
// scripts/construir_sitio.py con el mismo prompt del robot de preguntas) y se la pasa a Gemini.
//
//   POST /preguntar  {"pregunta": "..."}  →  {"respuesta": "texto en Markdown"}
//   GET  /uso                             →  {"dia": "AAAA-MM-DD", "preguntas": n}   (para el contador)
//
// Protecciones de la cuota: límite por persona (LIMITE: 5 por minuto por IP) y tope diario (max_por_dia
// de data/ia.json). Lo publica .github/workflows/ia-chat.yml; la clave es el secreto GEMINI_API_KEY.

const GEMINI = "https://generativelanguage.googleapis.com/v1beta/models";
const MARCA = "{{PREGUNTA}}";
const ESPERA_MS = 40000;   // tiempo máximo por modelo antes de probar el siguiente

// Día de la cuota de Gemini: cambia a medianoche del Pacífico (igual que scripts/estado_ia.py).
export function diaDeCuota(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(ahora);
}

// La pregunta va entre comillas triples en el prompt: no se deja cerrarlas ni mandar textos enormes.
export function limpiarPregunta(texto) {
  return String(texto || "").replace(/"""/g, "”").replace(/\s+/g, " ").trim().slice(0, 500);
}

function cabecerasCors(origen, env) {
  const permitidos = (env.ORIGENES || "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    "Access-Control-Allow-Origin": permitidos.includes(origen) ? origen : permitidos[0] || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(datos, estado, cors) {
  return new Response(JSON.stringify(datos), { status: estado, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
}

async function contexto(env) {
  const r = await fetch(new URL("data/ia.json", env.SITIO), { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) throw new Error(`No se pudo leer data/ia.json (HTTP ${r.status})`);
  return r.json();
}

async function usoDeHoy(env, dia) {
  return env.USO ? parseInt((await env.USO.get(`dia:${dia}`)) || "0", 10) : 0;
}

export default {
  async fetch(req, env) {
    const cors = cabecerasCors(req.headers.get("Origin") || "", env);
    const ruta = new URL(req.url).pathname.replace(/\/+$/, "");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const dia = diaDeCuota();
    if (req.method === "GET" && ruta === "/uso") return json({ dia, preguntas: await usoDeHoy(env, dia) }, 200, cors);
    if (req.method !== "POST" || ruta !== "/preguntar") return json({ error: "No existe." }, 404, cors);

    let pregunta;
    try { pregunta = limpiarPregunta((await req.json()).pregunta); } catch { pregunta = ""; }
    if (pregunta.length < 3) return json({ error: "Escriba una pregunta." }, 400, cors);

    if (env.LIMITE) {
      const ip = req.headers.get("CF-Connecting-IP") || "sin-ip";
      const { success } = await env.LIMITE.limit({ key: ip });
      if (!success) return json({ error: "Hizo muchas preguntas seguidas. Espere un minuto e intente de nuevo." }, 429, cors);
    }

    let ctx;
    try { ctx = await contexto(env); } catch (e) { return json({ error: "La IA no está disponible ahora. Intente más tarde." }, 503, cors); }
    const usadas = await usoDeHoy(env, dia);
    if (usadas >= (ctx.max_por_dia || 300)) {
      return json({ error: "Ya se usaron todas las preguntas de hoy. La IA vuelve a estar disponible a la 1:00 a. m. (hora de Costa Rica)." }, 429, cors);
    }
    if (!env.GEMINI_API_KEY) return json({ error: "La IA no está configurada." }, 503, cors);

    // Modelos en orden de preferencia (config.json → ia.modelos_chat): si uno está saturado (503), sin
    // cuota (429), retirado (404) o tarda más de ESPERA_MS, se pasa al siguiente.
    const cuerpo = JSON.stringify({
      contents: [{ parts: [{ text: ctx.prompt.replace(MARCA, () => pregunta) }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    });
    const modelos = [ctx.modelo, ...(ctx.respaldo || [])].filter((m, i, a) => m && a.indexOf(m) === i);
    let r = null, sinCuota = 0;
    for (const modelo of modelos) {
      try {
        r = await fetch(`${GEMINI}/${encodeURIComponent(modelo)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: cuerpo,
          signal: AbortSignal.timeout(ESPERA_MS),
        });
      } catch { r = null; continue; }   // tardó demasiado o falló la conexión
      if (r.ok) break;
      if (r.status === 429) sinCuota++;
      if (![404, 429, 500, 503, 504].includes(r.status)) break;   // error de la petición: otro modelo no lo arregla
    }
    if (!r || !r.ok) {
      if (sinCuota === modelos.length) return json({ error: "La IA llegó a su límite gratuito de hoy. Intente después de la 1:00 a. m. (hora de Costa Rica)." }, 429, cors);
      return json({ error: "La IA está muy ocupada en este momento (es un problema de Google). Intente de nuevo en unos minutos." }, 502, cors);
    }

    // Google contó la consulta: se suma al contador del día (dura 3 días y se borra sola).
    if (env.USO) await env.USO.put(`dia:${dia}`, String(usadas + 1), { expirationTtl: 3 * 86400 });

    let respuesta = "";
    try {
      const datos = await r.json();
      const texto = datos.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      respuesta = String(JSON.parse(texto).respuesta || "").trim();
    } catch { respuesta = ""; }
    if (!respuesta) return json({ error: "La IA no pudo responder esa pregunta. Pruebe escribirla de otra forma." }, 502, cors);
    return json({ respuesta }, 200, cors);
  },
};
