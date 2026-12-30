/* =========================================================
   Panel de vida · gráficos
   Dibujados a mano en SVG, sin librerías.
   ========================================================= */

const Graficos = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const r1 = (n) => Math.round(n * 10) / 10;

  /* Anillo de progreso. pct va de 0 a 1. */
  function anillo(pct, { grosor = 9, color = "var(--acento)", texto = "" } = {}) {
    const tam = 100;
    const r = (tam - grosor) / 2;
    const largo = 2 * Math.PI * r;
    const relleno = Math.max(0, Math.min(1, pct)) * largo;
    return `
      <svg viewBox="0 0 ${tam} ${tam}" role="img" aria-label="${texto}">
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--hueco)" stroke-width="${grosor}"/>
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${grosor}"
          stroke-linecap="round" opacity="${relleno > 0 ? 1 : 0}" stroke-dasharray="${relleno} ${largo}"
          transform="rotate(-90 50 50)" style="transition: stroke-dasharray .6s ease"/>
        <text x="50" y="53" text-anchor="middle" dominant-baseline="central"
          font-family="var(--letra-titulos)" font-size="34" font-weight="700" fill="var(--texto)">${texto}</text>
      </svg>`;
  }

  /* Barras verticales. Las etiquetas van fuera, en HTML, para que se lean bien a cualquier tamaño. */
  function barras(valores, { max, meta = null, color = "var(--color)", resaltarUltima = true, etiqueta = "" } = {}) {
    const n = valores.length;
    const ancho = 100 / n;
    const hueco = ancho * 0.3;
    const rects = valores.map((v, i) => {
      if (v === null) return ""; // sin apuntar: hueco, no un cero
      const alto = Math.max(1.5, (v / max) * 100);
      const ultima = resaltarUltima && i === n - 1;
      return `<rect x="${r1(i * ancho + hueco / 2)}" y="${r1(100 - alto)}" width="${r1(ancho - hueco)}"
        height="${r1(alto)}" fill="${ultima ? "var(--hoy)" : color}" opacity="${ultima ? 1 : 0.6}"/>`;
    }).join("");
    const lineaMeta = meta === null ? "" :
      `<line x1="0" x2="100" y1="${r1(100 - (meta / max) * 100)}" y2="${r1(100 - (meta / max) * 100)}"
        stroke="var(--texto-tenue)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`;
    return `<svg class="grafico-barras" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${etiqueta}">${lineaMeta}${rects}</svg>`;
  }

  /* Línea de lo acumulado frente a la línea del ritmo ideal (para el dinero). */
  function acumulado(puntos, { dias, total, etiqueta = "" }) {
    const max = Math.max(total, puntos[puntos.length - 1] || 0) * 1.08;
    const x = (i) => r1((i / (dias - 1)) * 100);
    const y = (v) => r1(100 - (v / max) * 100);
    const camino = puntos.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
    const area = `${camino} L${x(puntos.length - 1)} 100 L0 100 Z`;
    return `
      <svg class="grafico-linea" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${etiqueta}">
        <line x1="0" y1="${y(0)}" x2="100" y2="${y(total)}" stroke="var(--texto-tenue)" stroke-width="1.5"
          stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
        <path d="${area}" fill="var(--color-suave)"/>
        <path d="${camino}" fill="none" stroke="var(--color)" stroke-width="2.5" stroke-linejoin="round"
          vector-effect="non-scaling-stroke"/>
      </svg>`;
  }

  /* Telaraña. Cada punta va de 0 (centro) a 1 (borde); null = sin datos.
     Solo se unen las puntas vecinas con datos, para no inventar lo que falta. */
  function telarana(areas, etiqueta = "") {
    const [cx, cy, R] = [150, 128, 92];
    const n = areas.length;
    const punto = (i, v) => {
      const a = -Math.PI / 2 + ((i % n) * 2 * Math.PI) / n;
      return [r1(cx + Math.cos(a) * R * v), r1(cy + Math.sin(a) * R * v)];
    };
    const anillos = [0.25, 0.5, 0.75, 1].map((v) =>
      `<polygon points="${areas.map((_, i) => punto(i, v).join()).join(" ")}" fill="none" stroke="var(--linea)" stroke-width="1"/>`).join("");
    const ejes = areas.map((x, i) => { const [a, b] = punto(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${a}" y2="${b}" stroke="var(--linea)" stroke-width="1"${x.valor === null ? ' stroke-dasharray="3 4"' : ""}/>`; }).join("");
    let relleno = "";
    let borde = "";
    areas.forEach((x, i) => {
      const y = areas[(i + 1) % n];
      if (x.valor === null || y.valor === null) return;
      const [p, q] = [punto(i, x.valor).join(" "), punto(i + 1, y.valor).join(" ")];
      relleno += `M${cx} ${cy} L${p} L${q} Z `;
      borde += `M${p} L${q} `;
    });
    const puntos = areas.map((x, i) => {
      if (x.valor === null) return "";
      const [a, b] = punto(i, x.valor);
      return `<circle cx="${a}" cy="${b}" r="4.5" fill="var(--color)" stroke="var(--solido)" stroke-width="2"><title>${x.nombre}: ${x.texto}</title></circle>`;
    }).join("");
    const nombres = areas.map((x, i) => {
      const [a, b] = punto(i, 1.13);
      const lado = Math.abs(a - cx) < 5 ? "middle" : a > cx ? "start" : "end";
      const abajo = b > cy + 40;
      return `<text x="${abajo ? r1(a + (a > cx ? -12 : 12)) : a}" y="${abajo ? b + 8 : b}" text-anchor="${lado}" dominant-baseline="central" class="${x.valor === null ? "sin" : ""}">${x.nombre}</text>`;
    }).join("");
    return `<svg class="grafico-telarana" viewBox="0 0 300 232" role="img" aria-label="${etiqueta}">${anillos}${ejes}
      <path d="${relleno}" fill="var(--color)" opacity=".28"/><path d="${borde}" fill="none" stroke="var(--color)" stroke-width="2" stroke-linecap="round"/>${puntos}${nombres}</svg>`;
  }

  return { NS, anillo, barras, acumulado, telarana };
})();
