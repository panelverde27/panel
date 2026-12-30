/* =========================================================
   Panel de vida · el año
   «Tu año, día a día» (un cuadradito por día, según los hábitos)
   y «Cómo vas en todo» (la telaraña de los últimos 30 días).
   Lo que no tiene datos se dice: nunca sale como un cero.
   ========================================================= */

/* ---------- La cuadrícula ---------- */
const vistaAnio = { dia: null }; // el día que has tocado

// Los hábitos que cuentan un día: ni descansos del plan, ni noches o pasos sin apuntar.
function habitosDelDia(f) {
  const hoy = Datos.clave(f) === CLAVE_HOY;
  return Datos.HABITOS.map((h) => ({ h, hecho: habitoHechoEn(h, f) })).filter(({ h, hecho }) => {
    if (hecho) return true;
    if (h.tipo === "entreno") return !Datos.planEntreno || tocaEl(f).length > 0;
    if (h.tipo === "sueno") return suenoEn(f) !== null;
    if (h.tipo === "pasos") return hoy || pasosEn(f) !== null;
    return true;
  });
}

// De 0 (ninguno) a 4 (todos). null = aún no ha llegado o no habías empezado.
function nivelDia(f) {
  if (Datos.clave(f) > CLAVE_HOY || antesDeEmpezar(f)) return null;
  const lista = habitosDelDia(f);
  if (!lista.length) return null;
  const hechos = lista.filter((x) => x.hecho).length;
  if (hechos === lista.length) return 4;
  return hechos ? Math.min(3, Math.ceil((hechos / lista.length) * 3)) : 0;
}

function textoDia(k) {
  const f = fechaDeClave(k);
  const dia = `<strong>${mayuscula(Formato.fecha.format(f))}</strong>`;
  if (k > CLAVE_HOY) return `${dia}: aún no ha llegado.`;
  if (antesDeEmpezar(f)) return `${dia}: aún no habías empezado.`;
  const lista = habitosDelDia(f);
  if (!lista.length) return `${dia}: sin datos.`;
  const hechos = lista.filter((x) => x.hecho);
  const faltan = lista.filter((x) => !x.hecho).map((x) => esc(x.h.nombre));
  const cuenta = `${hechos.length} de ${lista.length} hábitos${k === CLAVE_HOY ? " hasta ahora" : ""}`;
  return `${dia}: ${cuenta}.${faltan.length ? ` ${k === CLAVE_HOY ? "Quedan" : "Sin marcar"}: ${faltan.join(", ")}.` : " ¡Todos!"}`;
}

function tarjetaCuadricula() {
  const anio = Datos.anioObjetivos;
  const [primero, ultimo] = [`${anio}-01-01`, `${anio}-12-31`];
  const elegido = vistaAnio.dia || (CLAVE_HOY < primero ? primero : CLAVE_HOY > ultimo ? ultimo : CLAVE_HOY);
  const niveles = [0, 0, 0, 0, 0];
  const meses = Array.from({ length: 12 }, (_, m) => {
    const uno = new Date(anio, m, 1);
    const dias = Array.from({ length: diasDelMes(uno) }, (_, i) => {
      const f = new Date(anio, m, i + 1);
      const k = Datos.clave(f);
      const n = nivelDia(f);
      if (n !== null) niveles[n]++;
      return `<button type="button" class="${n === null ? "vacio" : `n${n}`}${k === CLAVE_HOY ? " hoy" : ""}${k === elegido ? " elegido" : ""}" data-accion="anio-dia" data-id="${k}"
        tabindex="${k === elegido ? 0 : -1}" aria-label="${textoDia(k).replace(/<[^>]+>/g, "")}"${i ? "" : ` style="grid-column:${((f.getDay() + 6) % 7) + 1}"`}></button>`;
    }).join("");
    return `<section><h3>${mayuscula(Formato.mes.format(uno))}</h3><div class="anio-dias">${dias}</div></section>`;
  }).join("");
  const faltan = Math.round((fechaDeClave(primero) - fechaDeClave(CLAVE_HOY)) / 864e5);
  return {
    cuerpo: `
      <div class="anio-meses" role="group" aria-label="Los días de ${anio}. Muévete con las flechas.">${meses}</div>
      <div class="anio-pie">
        <p id="dia-detalle" aria-live="polite">${textoDia(elegido)}</p>
        <div class="anio-leyenda" aria-hidden="true">Ninguno ${niveles.map((_, i) => `<i class="n${i}"></i>`).join("")} Todos</div>
      </div>
      <p class="nota">Cuantos más hábitos cumples, más vivo es el verde. Los descansos de tu plan no cuentan como fallo.</p>`,
    pastilla: faltan > 0 ? (faltan === 1 ? "Empieza mañana" : `Empieza en ${faltan} días`)
      : niveles[4] === 1 ? "1 día completo" : `${niveles[4]} días completos`,
  };
}

function elegirDiaAnio(k) {
  const caja = document.getElementById("cuadricula");
  const nuevo = caja.querySelector(`[data-id="${k}"]`);
  if (!nuevo) return;
  const viejo = caja.querySelector(".elegido");
  if (viejo) { viejo.classList.remove("elegido"); viejo.tabIndex = -1; }
  nuevo.classList.add("elegido");
  nuevo.tabIndex = 0;
  nuevo.focus({ preventScroll: true });
  vistaAnio.dia = k;
  document.getElementById("dia-detalle").innerHTML = textoDia(k);
}

// Con el teclado: izquierda y derecha, un día; arriba y abajo, una semana.
document.addEventListener("keydown", (ev) => {
  const b = ev.target.closest && ev.target.closest('[data-accion="anio-dia"]');
  const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
  if (!b || !paso) return;
  ev.preventDefault();
  elegirDiaAnio(Datos.clave(Datos.sumarDias(fechaDeClave(b.dataset.id), paso)));
});

/* ---------- La telaraña ---------- */
const DIAS_AREAS = 30;
const MINIMO_DIAS = 3; // con menos, un solo día lo decidiría todo

function calcularAreas() {
  const dias = Array.from({ length: DIAS_AREAS }, (_, i) => Datos.sumarDias(HOY, i - DIAS_AREAS + 1)).filter((f) => !antesDeEmpezar(f));
  // Si no has apuntado nada, no sabemos si lo has hecho: no es un cero.
  const usado = !Datos.inicio || dias.some((f) => leerDia(Datos.clave(f)) || entrenoEn(f));
  const pocos = "Aún hay pocos días apuntados";
  const nada = (nombre, texto) => ({ nombre, valor: null, texto });
  const parte = (nombre, { hechos, cuentan }, texto) =>
    (!usado || cuentan < MINIMO_DIAS ? nada(nombre, pocos) : { nombre, valor: hechos / cuentan, texto: texto(hechos, cuentan) });

  const { min, max } = Datos.metaSueno;
  const sueno = cumplimiento({ tipo: "sueno" }, dias);
  const areas = [sueno.cuentan < MINIMO_DIAS ? nada("Sueño", "Aún hay pocas noches apuntadas")
    : { nombre: "Sueño", valor: sueno.parte, texto: `${sueno.hechos} de ${sueno.cuentan} noches entre ${min} y ${max} h` }];

  if (Datos.planEntreno) areas.push(parte("Entreno", cumplimiento({ tipo: "entreno" }, dias), (h, c) => `${h} de ${c} días de entreno`));
  else {
    const hechos = dias.filter((f) => entrenoEn(f)).length;
    const meta = Math.round((dias.length * 3) / 7); // sin plan: 3 a la semana
    areas.push(hechos ? { nombre: "Entreno", valor: Math.min(1, hechos / meta), texto: `${hechos} entrenos; a 3 por semana serían ${meta}` } : nada("Entreno", pocos));
  }

  // El sueño y el entreno ya tienen su punta: aquí, los demás hábitos.
  const otros = Datos.HABITOS.filter((h) => h.tipo !== "sueno" && h.tipo !== "entreno").map((h) => cumplimiento(h, dias));
  const suma = (que) => otros.reduce((s, x) => s + x[que], 0);
  areas.push(parte("Hábitos", { hechos: suma("hechos"), cuentan: Math.max(0, ...otros.map((x) => x.cuentan)) < MINIMO_DIAS ? 0 : suma("cuentan") }, (h, c) => `${h} de ${c} veces`));

  areas.push(areaDinero(dias));

  const animos = dias.map(animoEn).filter(Boolean);
  areas.push(animos.length < MINIMO_DIAS ? nada("Ánimo", pocos)
    : { nombre: "Ánimo", valor: media(animos) / 5, texto: `${Formato.decimal.format(media(animos))} de 5 de media` });
  return areas;
}

// 100 % si gastas dentro de tu límite; baja según lo que te pases.
function areaDinero(dias) {
  const nombre = "Dinero";
  const conLimite = dias.filter((f) => !Datos.limitesDesde || mesDe(f) >= Datos.limitesDesde);
  if (!conLimite.length && Datos.limitesDesde) return { nombre, valor: null, texto: `Tus límites empiezan en ${Formato.mes.format(fechaDeClave(`${Datos.limitesDesde}-01`))}` };
  // Solo cuentan los días que ya están en el extracto: si no, parecería que no gastas.
  const cuentan = Dinero.hasta ? conLimite.filter((f) => Datos.clave(f) <= Dinero.hasta) : conLimite;
  if (Dinero.hasta && cuentan.length < 7) return { nombre, valor: null, texto: "Falta el extracto del banco de estos días" };
  const claves = new Set(cuentan.map(Datos.clave));
  const gastos = [...new Set(cuentan.map(mesDe))].flatMap((m) => gastosDelMes(m)).filter((g) => claves.has(Datos.clave(g.fecha)));
  if (!gastos.length || !Datos.presupuesto || cuentan.length < 7) return { nombre, valor: null, texto: "Aún hay pocos gastos apuntados" };
  const total = gastos.reduce((s, g) => s + g.importe, 0);
  const limite = cuentan.reduce((s, f) => s + Datos.presupuesto / diasDelMes(f), 0);
  const e = Formato.euros.format;
  return {
    nombre, valor: Math.max(0, Math.min(1, 2 - total / limite)),
    texto: total <= limite ? `Dentro del límite: ${e(total)} de ${e(limite)}` : `${e(total - limite)} por encima de ${e(limite)}`,
  };
}

function tarjetaAreas() {
  const areas = calcularAreas();
  const con = areas.filter((a) => a.valor !== null).sort((a, b) => b.valor - a.valor);
  const pct = (v) => Formato.porcentaje.format(v);
  const [mejor, peor] = [con[0], con[con.length - 1]];
  const frase = con.length >= 3 && mejor.valor > peor.valor
    ? `Lo que mejor llevas es <strong>${mejor.nombre.toLowerCase()}</strong>; donde más puedes mejorar, <strong>${peor.nombre.toLowerCase()}</strong>.`
    : con.length === areas.length ? "" : "La telaraña se va completando según apuntas.";
  return {
    cuerpo: `
      <div class="areas">
        ${Graficos.telarana(areas, `Cómo vas: ${areas.map((a) => `${a.nombre}, ${a.valor === null ? "sin datos" : pct(a.valor)}`).join("; ")}`)}
        <ul class="areas-lista">${areas.map((a) => `
          <li class="${a.valor === null ? "sin" : ""}"><span class="areas-nombre">${a.nombre}</span>
            <b>${a.valor === null ? "sin datos" : pct(a.valor)}</b><span class="areas-texto">${a.texto}</span></li>`).join("")}</ul>
      </div>
      ${frase ? `<p class="nota">${frase}</p>` : ""}`,
    pastilla: "Últimos 30 días",
  };
}
