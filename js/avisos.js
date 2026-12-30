/* =========================================================
   Panel de vida · avisos y repaso
   «Lo que dicen tus datos» y el repaso de la semana.
   Solo habla cuando hay días suficientes: si no, se calla.
   ========================================================= */

const signoHoras = (h) => `${Formato.decimal.format(h)} h`;
const diasDesde = (f, n) => Array.from({ length: n }, (_, i) => Datos.sumarDias(f, i));
const nombreSemana = (lun) => `${Formato.mesCorto.format(fechaDeClave(lun))} – ${Formato.mesCorto.format(Datos.sumarDias(fechaDeClave(lun), 6))}`;
const tocaEl = (f) => (Datos.planEntreno ? Entreno.toca(Datos.clave(f)).cosas : []);

// Cuántos días se ha cumplido un hábito, de los que cuentan. Hoy solo cuenta si ya está hecho,
// los descansos del plan no son fallos y una noche sin apuntar tampoco.
function cumplimiento(h, dias) {
  let hechos = 0;
  let cuentan = 0;
  dias.forEach((f) => {
    if (antesDeEmpezar(f) || Datos.clave(f) > CLAVE_HOY) return;
    const hecho = habitoHechoEn(h, f);
    if (!hecho) {
      if (Datos.clave(f) === CLAVE_HOY && h.tipo !== "sueno") return; // la noche ya ha pasado; el resto del día, no
      if (h.tipo === "entreno" && Datos.planEntreno && !tocaEl(f).length) return;
      if (h.tipo === "sueno" && suenoEn(f) === null) return;
      if (h.tipo === "pasos" && pasosEn(f) === null) return;
    }
    cuentan++;
    if (hecho) hechos++;
  });
  return { h, hechos, cuentan, parte: cuentan ? hechos / cuentan : null };
}

/* ---------- Avisos: cada uno devuelve su texto o null ---------- */
const AVISOS = [
  // Vienes durmiendo poco: afecta a lo que toca hoy.
  function pocoSueno() {
    const horas = [2, 1, 0].map((i) => suenoEn(Datos.sumarDias(HOY, -i)));
    if (horas.some((h) => h === null) || media(horas) >= 6) return null;
    const hoy = tocaEl(HOY);
    const texto = `Llevas 3 noches a <strong>${signoHoras(media(horas))}</strong> de media.`;
    return { alerta: true, texto: `${texto} ${hoy.length ? "Haz hoy la versión corta y suave, y duerme antes que nada." : "Hoy, prioriza dormir."}` };
  },
  // La categoría que está cerca del límite o ya lo ha pasado.
  function limites() {
    const { gastos, conLimite, dia, dias } = resumenDinero();
    if (!conLimite) return null;
    const lista = porCategorias(gastos).map(([c, v]) => ({ c, v, tope: Datos.limites[c] || 0 }))
      .filter((x) => x.tope > 0 && x.v >= x.tope * 0.8).sort((a, b) => b.v / b.tope - a.v / a.tope);
    if (!lista.length) return null;
    const x = lista[0];
    const otras = lista.length > 1 ? ` También ${lista.length === 2 ? "va justa" : "van justas"}: ${lista.slice(1).map((y) => esc(y.c)).join(", ")}.` : "";
    if (x.v > x.tope) return { alerta: true, texto: `Te has pasado del límite de <strong>${esc(x.c)}</strong>: ${Formato.euros.format(x.v)} de ${Formato.euros.format(x.tope)}.${otras}` };
    const quedan = dias - dia;
    return { alerta: true, texto: `<strong>${esc(x.c)}</strong> está cerca del límite: te quedan ${Formato.euros.format(x.tope - x.v)}${quedan ? ` para ${quedan === 1 ? "1 día" : `${quedan} días`}` : ""}.${otras}` };
  },
  // Si la última carrera suave se fue de pulsaciones.
  function suaveRapida() {
    if (!Datos.planEntreno) return null;
    const { pulso } = Entreno.plan.suave;
    const s = Entreno.sesiones().find((x) => x.tipo === "Carrera" && x.ppm && !antesDeEmpezar(fechaDeClave(x.fecha)));
    if (!s || s.ppm <= pulso || !tocaEl(fechaDeClave(s.fecha)).some((c) => c.facil)) return null;
    return { alerta: true, texto: `Tu última carrera suave fue a <strong>${s.ppm} pulsaciones</strong>: era por debajo de ${pulso}. La próxima, afloja aunque vayas lento.` };
  },
  // ¿Corres más rápido a las mismas pulsaciones? Las 3 últimas suaves contra las 3 primeras.
  function mejoraRunning() {
    if (!Datos.planEntreno) return null;
    const suaves = Entreno.sesiones().filter((s) => s.tipo === "Carrera" && s.ppm && s.km >= 2 && s.ppm <= Entreno.plan.suave.pulso + 10
      && !antesDeEmpezar(fechaDeClave(s.fecha)) && !tocaEl(fechaDeClave(s.fecha)).some((c) => c.tipo === "Carrera" && !c.facil)); // sin series ni tests
    if (suaves.length < 6) return null;
    const ritmo = (l) => media(l.map((s) => (s.min * 60 / s.km) * (s.ppm / 140))); // segundos por km, llevado a 140 pulsaciones
    const dif = Math.round(ritmo(suaves.slice(-3)) - ritmo(suaves.slice(0, 3)));
    if (dif >= 5) return { texto: `A las mismas pulsaciones corres unos <strong>${dif} s/km más rápido</strong> que al volver. Vas por buen camino.` };
    if (dif <= -5) return { texto: `A las mismas pulsaciones corres unos <strong>${-dif} s/km más lento</strong> que al volver. Suele ser cansancio o poco sueño: descansa bien esta semana.` };
    return { texto: "A las mismas pulsaciones corres <strong>igual que al volver</strong>. Es normal las primeras semanas." };
  },
  // Cómo duermes en cada turno. Hace falta tener el turno confirmado.
  function suenoPorTurno() {
    if (!Datos.planEntreno || !Entreno.turnoConfirmado()) return null;
    const grupos = {};
    for (let i = 0; i < 60; i++) {
      const f = Datos.sumarDias(HOY, -i);
      if (antesDeEmpezar(f)) break;
      const s = suenoEn(f);
      if (s !== null) (grupos[Entreno.turnoDe(Datos.clave(f))] ||= []).push(s);
    }
    const lista = Object.entries(grupos).filter(([, l]) => l.length >= 4).map(([t, l]) => ({ t, m: media(l) })).sort((a, b) => b.m - a.m);
    if (lista.length < 2) return null;
    const [mejor, peor] = [lista[0], lista[lista.length - 1]];
    if (mejor.m - peor.m < 0.4) return null;
    const nombre = (t) => Entreno.plan.turnos[t].nombre.toLowerCase();
    return { texto: `De <strong>${nombre(peor.t)}</strong> es cuando peor duermes: ${signoHoras(peor.m)}, y de ${nombre(mejor.t)} ${signoHoras(mejor.m)}.` };
  },
  // El hábito que mejor llevas y el que más cuesta, en 14 días.
  function habitos() {
    const dias = diasDesde(Datos.sumarDias(HOY, -13), 14);
    const lista = Datos.HABITOS.map((h) => cumplimiento(h, dias)).filter((x) => x.cuentan >= 5).sort((a, b) => b.parte - a.parte);
    const cuenta = (x) => `${x.hechos} de ${x.cuentan} días`;
    const [mejor, peor] = [lista[0], lista[lista.length - 1]];
    if (!mejor || mejor.parte < 0.5 || (lista.length > 1 && mejor.parte - peor.parte < 0.15)) return rachaMejor();
    if (lista.length < 2) return rachaMejor();
    return { texto: `El hábito que mejor llevas es <strong>${esc(mejor.h.nombre)}</strong> (${cuenta(mejor)}); el que más te cuesta, <strong>${esc(peor.h.nombre)}</strong> (${cuenta(peor)}).` };
  },
  // ¿Entrenas menos cuando duermes poco?
  function suenoYEntreno() {
    if (!Datos.planEntreno) return null;
    const bien = [];
    const poco = [];
    for (let i = 1; i <= 42; i++) {
      const f = Datos.sumarDias(HOY, -i);
      if (antesDeEmpezar(f)) break;
      const s = suenoEn(f);
      if (s !== null && tocaEl(f).length) (s >= 6 ? bien : poco).push(entrenoEn(f) ? 1 : 0);
    }
    if (bien.length < 4 || poco.length < 4 || media(bien) - media(poco) < 0.2) return null;
    return { texto: `Cuando duermes 6 h o más cumples el <strong>${Formato.porcentaje.format(media(bien))}</strong> de tus entrenos; si duermes menos, el ${Formato.porcentaje.format(media(poco))}.` };
  },
  function suenoYAnimo() {
    const bien = [];
    const poco = [];
    for (let i = 1; i <= 30; i++) {
      const f = Datos.sumarDias(HOY, -i);
      const [s, a] = [suenoEn(f), animoEn(f)];
      if (s !== null && a) (s >= Datos.metaSueno.min ? bien : poco).push(a);
    }
    if (bien.length < 3 || poco.length < 3) return null;
    return { texto: `Los días que duermes <strong>${Datos.metaSueno.min} h o más</strong>, tu ánimo medio es <strong>${Formato.decimal.format(media(bien))}</strong> de 5; cuando duermes menos, <strong>${Formato.decimal.format(media(poco))}</strong>.` };
  },
  function mayorGasto() {
    const { gastos, total } = resumenDinero();
    const [cat, valor] = porCategorias(gastos)[0] || [];
    if (!cat || total <= 0 || gastos.length < 3) return null;
    return { texto: `En ${Formato.mes.format(HOY)}, lo que más pesa es <strong>${esc(cat)}</strong>: ${Formato.euros.format(valor)} (${Formato.porcentaje.format(valor / total)} del gasto).` };
  },
  function libros() {
    const faltan = (Datos.metaLibros || 0) - librosLeidos().length;
    if (faltan <= 0) return null;
    return { texto: `Para llegar a ${Datos.metaLibros} libros te ${faltan === 1 ? "falta 1" : `faltan ${faltan}`} en ${diasDelAnio(HOY.getFullYear()) - diaDelAnio(HOY)} días.` };
  },
];

function rachaMejor() {
  const [mejor] = Datos.HABITOS.map((h) => ({ h, r: racha(h) })).sort((a, b) => b.r - a.r);
  return mejor && mejor.r > 1 ? { texto: `Tu mejor racha ahora: <strong>${esc(mejor.h.nombre)}</strong>, ${mejor.r} días seguidos.` } : null;
}

function tarjetaDatos() {
  const ideas = AVISOS.map((a) => a()).filter(Boolean).sort((a, b) => (b.alerta ? 1 : 0) - (a.alerta ? 1 : 0)).slice(0, 5);
  const avisos = ideas.filter((i) => i.alerta).length;
  return {
    cuerpo: `${ideas.length ? `<ul class="ideas">${ideas.map((i) => `<li${i.alerta ? ' class="atencion"' : ""}>${i.texto}</li>`).join("")}</ul>`
      : `<p class="vacio">Aún es pronto. Cuando lleves unos días apuntando, aquí verás lo que se repite: cómo duermes, si corres mejor, qué hábito llevas mejor y en qué se va el dinero.</p>`}
      ${Datos.planEntreno ? `<button type="button" class="boton-suave ver-repaso" data-accion="repaso-ver">Ver el repaso de la semana</button>` : ""}`,
    pastilla: avisos ? (avisos === 1 ? "1 aviso" : `${avisos} avisos`) : "",
    alerta: avisos > 0,
  };
}

/* =========================================================
   El repaso: sale solo el domingo y el lunes; el resto de
   días, con el botón de «Lo que dicen tus datos».
   ========================================================= */
const vistaRepaso = { semana: null };
const primeraSemana = () => (Datos.inicio ? Datos.clave(lunes(fechaDeClave(Datos.inicio))) : "");

// El lunes se repasa la semana que acaba de terminar.
function semanaRepaso() {
  if (vistaRepaso.semana) return vistaRepaso.semana;
  const esta = Datos.clave(lunes(HOY));
  const anterior = Datos.clave(Datos.sumarDias(lunes(HOY), -7));
  return HOY.getDay() === 1 && anterior >= primeraSemana() ? anterior : esta;
}
// Toca el domingo (el de esta semana) y el lunes (el de la anterior), hasta que escribes tu línea.
function repasoPendiente() {
  if (!Datos.planEntreno) return false;
  const lun = Datos.clave(lunes(HOY));
  const anterior = Datos.clave(Datos.sumarDias(lunes(HOY), -7));
  const cual = HOY.getDay() === 0 ? lun : HOY.getDay() === 1 && anterior >= primeraSemana() ? anterior : null;
  return !!cual && !Almacen.leer("repasos", {})[cual];
}

function calcularSemana(lun) {
  const dias = diasDesde(fechaDeClave(lun), 7);
  const vividos = dias.filter((f) => !antesDeEmpezar(f) && Datos.clave(f) <= CLAVE_HOY);
  const [desde, hasta] = [lun, Datos.clave(dias[6])];
  const sesiones = vividos.flatMap((f) => Entreno.hechoEl(Datos.clave(f)));
  const conTexto = (que) => vividos.map((f) => ({ f, v: que(f) })).filter((x) => x.v !== null && x.v !== undefined);
  // Un entreno marcado sin detalle también cuenta como día hecho.
  const toca = dias.filter((f) => !antesDeEmpezar(f) && tocaEl(f).length);
  const entrenados = vividos.filter((f) => entrenoEn(f));
  const meses = [...new Set(vividos.map(mesDe))];
  const gastos = meses.flatMap((m) => gastosDelMes(m)).filter((g) => { const k = Datos.clave(g.fecha); return k >= desde && k <= hasta; });
  const bancoAlDia = Dinero.hasta ? Dinero.hasta >= Datos.clave(vividos[vividos.length - 1]) : !!Datos.gastosDesde && gastos.length > 0; // si los apuntas tú, valen los tuyos
  return {
    dias, vividos, sesiones, entrenados,
    planeados: toca.length,
    km: sesiones.filter((s) => s.tipo === "Carrera").reduce((t, s) => t + (s.km || 0), 0),
    de: (tipo) => sesiones.filter((s) => s.tipo === tipo).length,
    sueno: conTexto(suenoEn), pasos: conTexto(pasosEn), animo: conTexto((f) => animoEn(f) || null),
    habitos: Datos.HABITOS.map((h) => cumplimiento(h, dias)),
    gastos, total: gastos.reduce((s, g) => s + g.importe, 0), bancoAlDia,
    // Tu límite del mes, repartido por días.
    limite: vividos.reduce((s, f) => s + (!Datos.limitesDesde || mesDe(f) >= Datos.limitesDesde ? Datos.presupuesto / diasDelMes(f) : 0), 0),
    conLimite: vividos.every((f) => !Datos.limitesDesde || mesDe(f) >= Datos.limitesDesde),
    terminada: hasta < CLAVE_HOY,
  };
}

// Qué ejercicios piden subir peso, según lo último apuntado.
function subirPeso() {
  const vistos = new Map();
  Object.values(Entreno.plan.gym).flatMap((g) => g.ejercicios).forEach((e) => {
    const vez = Entreno.ultimaVez(e.id, Datos.clave(Datos.sumarDias(HOY, 1)));
    if (vez && !e.unidad && !e.sinKg && Entreno.consejo(e, vez).startsWith("Conseguido")) vistos.set(e.id, e.nombre);
  });
  return [...vistos.values()];
}

// Lo que más te conviene la semana siguiente: tres cosas como mucho.
function consejosSemana(lun, s) {
  const sig = Datos.clave(Datos.sumarDias(fechaDeClave(lun), 7));
  const lista = [];
  const horas = s.sueno.map((x) => x.v);
  if (horas.length >= 3 && media(horas) < Datos.metaSueno.min) {
    const t = Entreno.plan.turnos[Entreno.turnoDe(sig)];
    lista.push(`<strong>Duerme más:</strong> has hecho ${signoHoras(media(horas))} de media. La semana que viene, intenta dormir ${esc(t.dormir)}.`);
  }
  if (s.terminada || HOY.getDay() === 0) {
    const falta = s.planeados - s.entrenados.length;
    if (s.planeados >= 3 && falta >= 2) lista.push("<strong>No recuperes lo que faltó:</strong> sigue con el plan normal, y si un día no puedes, haz 15 minutos.");
  }
  const suben = subirPeso();
  if (suben.length) lista.push(`<strong>Sube un poco el peso</strong> en: ${suben.slice(0, 3).map((n) => esc(n.toLowerCase())).join(", ")}${suben.length > 3 ? ` y ${suben.length - 3} más` : ""}.`);
  const flojo = s.habitos.filter((x) => x.cuentan >= 4 && x.parte < 0.5 && !["entreno", "sueno"].includes(x.h.tipo)).sort((a, b) => a.parte - b.parte)[0];
  if (flojo) lista.push(`<strong>${esc(flojo.h.nombre)}:</strong> elige una hora fija y engánchalo a algo que ya hagas.`);
  if (s.conLimite && s.bancoAlDia && s.total > s.limite * 1.1) lista.push(`<strong>Gasta algo menos:</strong> esta semana has ido ${Formato.euros.format(s.total - s.limite)} por encima de tu ritmo.`);
  return lista.slice(0, 3);
}

function tarjetaRepaso() {
  // Antes de tu primer día no hay nada que repasar.
  if (Datos.clave(lunes(HOY)) < primeraSemana()) return { cuerpo: "", pastilla: "", oculta: true };
  const lun = semanaRepaso();
  const s = calcularSemana(lun);
  const sig = Datos.clave(Datos.sumarDias(fechaDeClave(lun), 7));
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const horas = s.sueno.map((x) => x.v);
  const pasos = s.pasos.map((x) => x.v);
  const detalleEntreno = [
    s.de("Gimnasio") && `${s.de("Gimnasio")} de gimnasio`,
    s.de("Carrera") && `${plural(s.de("Carrera"), "carrera", "carreras")} (${Formato.decimal.format(s.km)} km)`,
    s.de("Pádel") && `${s.de("Pádel")} de pádel`,
  ].filter(Boolean).join(" · ");
  const caja = (valor, nombre, detalle) => `<div class="numero"><span class="numero-valor">${valor}</span><span class="numero-nombre">${nombre}</span><span class="nota">${detalle}</span></div>`;
  const vacio = "–";
  const actual = lun === Datos.clave(lunes(HOY));
  const boton = (n, texto, signo, no) => `<button type="button" class="mini" data-accion="repaso-semana" data-paso="${n}" aria-label="${texto}" title="${texto}" ${no ? "disabled" : ""}>${signo}</button>`;
  const consejos = consejosSemana(lun, s);
  const t = Entreno.plan.turnos[Entreno.turnoDe(sig)];
  const plan = diasDesde(fechaDeClave(sig), 7).map((f, i) => ({ letra: LETRAS_SEMANA[i], c: tocaEl(f) })).filter((x) => x.c.length);
  const nota = Almacen.leer("repasos", {})[lun] || "";
  return {
    cuerpo: `
      <div class="meses-nav">${boton(-7, "Semana anterior", "‹", lun <= primeraSemana())}<strong>${esc(nombreSemana(lun))}</strong>${boton(7, "Semana siguiente", "›", actual)}</div>
      <div class="repaso-numeros">
        ${caja(`${s.entrenados.length} <small>de ${s.planeados}</small>`, "días de entreno", detalleEntreno || "Aún sin detalle")}
        ${caja(horas.length ? signoHoras(media(horas)) : vacio, "sueño medio", horas.length ? `${horas.filter((h) => h >= Datos.metaSueno.min).length} de ${plural(horas.length, "noche", "noches")} con ${Datos.metaSueno.min} h o más` : "Sin noches apuntadas")}
        ${caja(pasos.length ? Formato.numero.format(media(pasos)) : vacio, "pasos al día", pasos.length ? `${plural(pasos.filter((p) => p >= Datos.metaPasos).length, "día", "días")} con ${Formato.numero.format(Datos.metaPasos)} o más` : "Sin pasos apuntados")}
        ${caja(s.gastos.length || s.bancoAlDia ? Formato.euros.format(s.total) : vacio, "gasto del día a día", !s.gastos.length && !s.bancoAlDia ? "Sin gastos de estos días" : !s.bancoAlDia ? "Faltan movimientos del banco" : s.conLimite ? `Tu ritmo: ${Formato.euros.format(s.limite)}` : "Límites desde enero")}
        ${caja(s.animo.length ? `${Formato.decimal.format(media(s.animo.map((x) => x.v)))} <small>de 5</small>` : vacio, "ánimo medio", s.animo.length ? plural(s.animo.length, "día apuntado", "días apuntados") : "Sin apuntar")}
      </div>
      <div class="entreno-columnas">
        <section>
          <h3 class="subtitulo">Hábitos</h3>
          <ul class="repaso-habitos">${s.habitos.map((x) => `<li><span>${esc(x.h.nombre)}</span><div class="barra"><span style="width:${(x.parte || 0) * 100}%"></span></div><b>${x.cuentan ? `${x.hechos} de ${x.cuentan}` : vacio}</b></li>`).join("")}</ul>
          <form class="form-suelto" id="form-repaso" data-semana="${lun}" novalidate>
            <label class="campo"><span>¿Qué ha ido bien y qué quieres cambiar?</span><textarea name="nota" rows="3" maxlength="600">${esc(nota)}</textarea></label>
            ${ERROR}<button type="submit" class="boton">${nota ? "Guardar cambios" : "Guardar"}</button>
          </form>
        </section>
        <section>
          <h3 class="subtitulo">Para la semana siguiente</h3>
          ${consejos.length ? `<ul class="ideas">${consejos.map((c) => `<li>${c}</li>`).join("")}</ul>` : `<p>${s.terminada || HOY.getDay() === 0 ? "Sigue igual: no hay nada que corregir con lo que has apuntado." : "La semana sigue en marcha: los consejos salen según vas apuntando."}</p>`}
          <h3 class="subtitulo separado">Turno de ${esc(t.nombre.toLowerCase())}</h3>
          <ul class="entrenos">${plan.map((x) => `<li><span class="entreno-dia">${x.letra}</span>${x.c.map((c) => esc(c.nombre)).join(" + ")}</li>`).join("")}</ul>
          <button type="button" class="boton-suave copiar-repaso" data-accion="repaso-copiar">Copiar el repaso para Claude</button>
          <p class="nota" id="repaso-estado" role="status">Se copia para que lo pegues en el chat y ajustemos el plan. No se envía nada solo, y tu diario no va incluido.</p>
        </section>
      </div>`,
    pastilla: actual ? "En curso" : "",
  };
}

// El texto que pegas en el chat: lo que el panel sabe y Claude no puede ver.
function textoRepaso(lun) {
  const s = calcularSemana(lun);
  const dia = (f) => mayuscula(Formato.diaSemanaCorto.format(f).replace(".", ""));
  const lineas = [`Repaso semanal: ${nombreSemana(lun)}`,
    `Turno: ${Entreno.plan.turnos[Entreno.turnoDe(lun)].nombre}${Entreno.turnoConfirmado() ? "" : " (sin confirmar)"}`,
    `Entreno: ${s.entrenados.length} de ${s.planeados} días`];
  s.vividos.forEach((f) => {
    const k = Datos.clave(f);
    const hechos = Entreno.hechoEl(k).map((x) => `${x.tipo}${x.km ? ` ${Formato.decimal.format(x.km)} km` : ""}${x.min ? ` ${x.min} min` : ""}${x.ppm ? ` ${x.ppm} ppm` : ""}`);
    if (!hechos.length && entrenoEn(f)) hechos.push("Entreno hecho, sin detalle");
    const plan = tocaEl(f).map((c) => c.nombre).join(" + ") || "Descanso";
    lineas.push(`- ${dia(f)} ${f.getDate()}: tocaba ${plan}; hecho: ${hechos.join(" + ") || "nada apuntado"}`);
    const apuntado = Entreno.series()[k] || {};
    Object.values(Entreno.plan.gym).flatMap((g) => g.ejercicios).filter((e) => apuntado[e.id]).forEach((e) => {
      const { kg, reps } = apuntado[e.id];
      lineas.push(`  · ${e.nombre}: ${kg ? `${Formato.numero2.format(kg)} kg × ` : ""}${reps.filter(Boolean).join(", ")}${e.unidad ? " s" : ""}`);
    });
  });
  const porDia = (l, f) => l.map((x) => `${dia(x.f)} ${f(x.v)}`).join(", ") || "sin apuntar";
  lineas.push(`Sueño (h): ${porDia(s.sueno, (v) => Formato.decimal.format(v))}`, `Pasos: ${porDia(s.pasos, (v) => Formato.numero.format(v))}`,
    `Ánimo (de 5): ${porDia(s.animo, String)}`,
    `Hábitos: ${s.habitos.map((x) => `${x.h.nombre} ${x.cuentan ? `${x.hechos} de ${x.cuentan}` : "sin datos"}`).join("; ")}`,
    `Gasto del día a día: ${s.gastos.length || s.bancoAlDia ? Formato.euros.format(s.total) : "sin datos"}${s.bancoAlDia ? "" : " (faltan movimientos del banco)"}`);
  const nota = Almacen.leer("repasos", {})[lun];
  if (nota) lineas.push(`Lo que digo yo: ${nota}`);
  return lineas.join("\n");
}

async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (e) { /* algunos navegadores no dejan: se prueba a la antigua */ }
  const caja = document.createElement("textarea");
  caja.value = texto;
  document.body.append(caja);
  caja.select();
  let bien = false;
  try { bien = document.execCommand("copy"); } catch (e) { bien = false; }
  caja.remove();
  return bien;
}

async function accionRepaso(accion, b) {
  if (accion === "repaso-ver") {
    vistaRepaso.semana = null;
    repintar("repaso");
    irA("semana");
    document.getElementById("repaso").scrollIntoView({ block: "start" });
  }
  if (accion === "repaso-semana") {
    vistaRepaso.semana = Datos.clave(Datos.sumarDias(fechaDeClave(semanaRepaso()), Number(b.dataset.paso)));
    repintar("repaso");
  }
  if (accion === "repaso-copiar") {
    const bien = await copiarTexto(textoRepaso(semanaRepaso()));
    document.getElementById("repaso-estado").textContent = bien ? "Copiado. Pégalo en el chat de Claude." : "Tu navegador no deja copiar.";
  }
}

function guardarRepaso(form) {
  const notas = { ...Almacen.leer("repasos", {}) };
  const texto = form.nota.value.trim();
  if (!texto && !notas[form.dataset.semana]) return mostrarError(form, "Escribe una línea, aunque sea corta.", form.nota);
  if (texto) notas[form.dataset.semana] = texto; else delete notas[form.dataset.semana];
  if (!Almacen.guardar("repasos", notas)) return mostrarError(form, "No se ha podido guardar.", form.nota);
  repintar("repaso");
  document.querySelector("#form-repaso .boton").textContent = "Guardado";
}
