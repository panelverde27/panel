/* =========================================================
   Panel de vida · entreno
   Tu semana según el turno, el gimnasio con sus kilos,
   las carreras y el pádel. El plan está en privado/.
   ========================================================= */

const Entreno = (() => {
  const plan = Datos.planEntreno;
  if (!plan) return null;
  const dia = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
  const lunesDe = (k) => { const f = dia(k); return Datos.clave(Datos.sumarDias(f, -((f.getDay() + 6) % 7))); };

  /* ---------- Turno: desde la semana de referencia, van rotando ---------- */
  const confirmados = () => {
    const viejo = Almacen.leer("turno"); // como se guardaba al principio
    return { ...(viejo ? { [viejo.lunes]: viejo.turno } : {}), ...Almacen.leer("turnos", {}) };
  };
  function turnoDe(k) {
    const lun = lunesDe(k);
    const dichos = confirmados();
    const claves = Object.keys(dichos).sort();
    // Vale el último turno que confirmaste: así un cambio de hoy no altera las semanas pasadas.
    const base = claves.filter((c) => c <= lun).pop() || claves[0];
    const ref = base ? { lunes: base, turno: dichos[base] } : plan.turnoReferencia;
    const semanas = Math.round((dia(lun) - dia(ref.lunes)) / (7 * 86400000));
    const n = plan.rotacion.length;
    return plan.rotacion[(((plan.rotacion.indexOf(ref.turno) + semanas) % n) + n) % n];
  }
  const turnoConfirmado = () => !!plan.turnoReferencia.confirmado || Object.keys(confirmados()).length > 0;

  /* ---------- Lo que toca un día ---------- */
  function toca(k) {
    const test = plan.testes[k];
    const fase = [...plan.fases].reverse().find((f) => f.desde <= k);
    if (!fase) return { cosas: [], suave: false };
    const noche = turnoDe(k) === "noche";
    const ligera = plan.semanaLigera.includes(lunesDe(k));
    const suave = noche || ligera;
    const cosas = plan.semana[(dia(k).getDay() + 6) % 7].map((que) => {
      if (plan.gym[que]) {
        const g = plan.gym[que];
        return { tipo: "Fuerza", que, nombre: g.nombre, ejercicios: g.ejercicios.map((e) => ({ ...e, series: suave ? Math.min(2, e.series) : e.series })) };
      }
      if (que === "padel") return { tipo: "Pádel", que, nombre: "Pádel" };
      if (test) return { tipo: "Carrera", que, nombre: test, test: true };
      const c = fase[que];
      if (c.rapido && !suave) return { tipo: "Carrera", que, nombre: c.rapido, detalle: c.detalle };
      const min = c.suave || 25;
      return { tipo: "Carrera", que, nombre: `Carrera suave ${suave ? Math.round((min * 0.75) / 5) * 5 : min} min`, facil: true };
    });
    return { cosas, noche, ligera };
  }

  /* ---------- Lo hecho: Garmin, lo que apuntas y las series ---------- */
  const delReloj = Datos.garmin.sesiones.map(([fecha, tipo, min, km, ppm, nota, ritmo]) => ({ fecha, tipo, min, km, ppm, nota, ritmo, reloj: true }));
  function sesiones() {
    // Si el reloj ya trae esa sesión, la apuntada a mano no se cuenta otra vez.
    const mias = Almacen.leer("sesiones", []).filter((s) => !delReloj.some((r) => r.fecha === s.fecha && r.tipo === s.tipo));
    return [...delReloj, ...mias].sort((a, b) => b.fecha.localeCompare(a.fecha));
  }
  const series = () => Almacen.leer("series", {});
  const tieneSeries = (k) => Object.values(series()[k] || {}).some((x) => x.reps.some(Boolean));
  function hechoEl(k) {
    const lista = sesiones().filter((s) => s.fecha === k);
    if (tieneSeries(k) && !lista.some((s) => s.tipo === "Fuerza")) lista.push({ fecha: k, tipo: "Fuerza", min: 0, km: 0 });
    return lista.map((s) => ({ ...s, tipo: s.tipo === "Fuerza" ? "Gimnasio" : s.tipo }));
  }

  /* ---------- Kilos y repeticiones ---------- */
  function ultimaVez(id, antesDe) {
    const todo = series();
    const k = Object.keys(todo).filter((f) => f < antesDe && todo[f][id] && todo[f][id].reps.some(Boolean)).sort().pop();
    return k ? { fecha: k, ...todo[k][id] } : null;
  }
  function consejo(ej, vez) {
    if (!vez) return ej.sinKg || ej.unidad ? "Primera vez: hazlo con buena técnica y sin llegar al límite." : "Primera vez: elige un peso con el que te sobren 3 repeticiones.";
    const reps = vez.reps.filter(Boolean);
    const [min, max] = ej.reps;
    const entero = reps.length >= Math.min(2, ej.series);
    if (entero && reps.length >= ej.series && reps.every((r) => r >= max)) {
      return ej.unidad ? "Conseguido: prueba 5 segundos más." : ej.sinKg ? "Conseguido: usa una goma más dura." : "Conseguido: sube un poco el peso.";
    }
    if (entero && reps.filter((r) => r < min).length >= 2) return ej.unidad ? "Repite sin prisa hasta llegar." : ej.sinKg ? "Usa una goma más suave." : "Baja un poco el peso.";
    return ej.unidad ? "Intenta aguantar un poco más." : "Repite el peso y busca una repetición más.";
  }

  return { plan, dia, lunesDe, turnoDe, turnoConfirmado, toca, sesiones, series, hechoEl, ultimaVez, consejo };
})();

/* =========================================================
   La tarjeta
   ========================================================= */
const vistaEntreno = { dia: null, parte: null, rutina: null };
const PARTES = [["Fuerza", "Ejercicios"], ["Carrera", "Running"], ["Pádel", "Pádel"]];

// El reloj da el ritmo exacto; en lo apuntado a mano se calcula con los minutos.
const ritmoDe = (s) => s.ritmo || textoMarca(Math.round((s.min * 60) / s.km));

function tarjetaEntreno() {
  const dia = vistaEntreno.dia || CLAVE_HOY;
  const lun = Entreno.lunesDe(dia);
  const { plan } = Entreno;
  const turno = Entreno.turnoDe(dia);
  const t = plan.turnos[turno];
  const { cosas, noche, ligera } = Entreno.toca(dia);
  const parte = vistaEntreno.parte || (cosas[0] ? cosas[0].tipo : "Fuerza");
  const claves = LETRAS_SEMANA.map((_, i) => Datos.clave(Datos.sumarDias(fechaDeClave(lun), i)));

  const celdas = claves.map((k, i) => {
    const hoy = Entreno.toca(k).cosas;
    const hecho = k <= CLAVE_HOY && (Entreno.hechoEl(k).length > 0 || estadoDe(fechaDeClave(k)).entreno);
    const corto = hoy.length ? hoy.map((c) => (c.facil ? c.nombre.replace("Carrera suave ", "Suave ") : c.nombre)).join(" + ") : "Descanso";
    return `<button type="button" class="dia-plan${k === dia ? " elegido" : ""}${k === CLAVE_HOY ? " hoy" : ""}${hecho ? " hecho" : ""}${hoy.length ? "" : " descanso"}"
        data-accion="en-dia" data-id="${k}" aria-pressed="${k === dia}" aria-label="${mayuscula(Formato.fecha.format(fechaDeClave(k)))}: ${corto}${hecho ? ", hecho" : ""}">
        <b>${LETRAS_SEMANA[i]} <small>${Number(k.slice(8))}</small></b><span>${corto}</span>${hecho ? `<i>${icono("check")}</i>` : ""}</button>`;
  }).join("");

  const dormido = dia === CLAVE_HOY ? suenoEn(HOY) : null;
  const torneo = Almacen.leer("torneos", []).filter((x) => x.fecha >= CLAVE_HOY).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const vispera = torneo && Datos.clave(Datos.sumarDias(fechaDeClave(torneo.fecha), -1)) === dia;
  const avisos = [];
  if (torneo && torneo.fecha === dia) avisos.push(`<strong>Hoy es ${esc(torneo.nombre)}.</strong> Cuenta como entreno del día: deja lo demás.`);
  else if (vispera && cosas.length) avisos.push(`<strong>Al día siguiente tienes ${esc(torneo.nombre)}.</strong> Descansa o haz 15 min muy suaves.`);
  if (dormido !== null && dormido < 5 && cosas.length) avisos.push(`<strong>Has dormido ${Formato.decimal.format(dormido)} h: hoy, versión corta.</strong> 15 min suaves, o 1–2 series por ejercicio con menos peso. Nada fuerte.`);
  if (noche && cosas.length) avisos.push("Semana de noches: todo suave y más corto.");
  else if (ligera && cosas.length) avisos.push("Semana ligera: menos carga para asimilar lo entrenado.");

  const nombreDia = dia === CLAVE_HOY ? "Hoy" : mayuscula(Formato.fecha.format(fechaDeClave(dia)));
  const mover = (n, texto, signo) => `<button type="button" class="mini" data-accion="en-semana" data-paso="${n}" aria-label="${texto}" title="${texto}">${signo}</button>`;
  const cuerpoParte = { Fuerza: parteEjercicios, Carrera: parteRunning, "Pádel": partePadel }[parte](dia, cosas);
  const hechosSemana = claves.filter((k) => k <= CLAVE_HOY && entrenoEn(fechaDeClave(k))).length;
  const enPlan = claves.filter((k) => Entreno.toca(k).cosas.length).length;
  return {
    cuerpo: `
      <div class="entreno-turno">
        <div class="meses-nav">${mover(-7, "Semana anterior", "‹")}<strong>Semana del ${esc(Formato.mesCorto.format(fechaDeClave(lun)))}</strong>${mover(7, "Semana siguiente", "›")}</div>
        <div class="turnos" role="group" aria-label="Turno de esta semana">
          ${plan.rotacion.map((x) => `<button type="button" class="boton-suave${x === turno ? " hecho" : ""}" data-accion="en-turno" data-id="${x}" aria-pressed="${x === turno}">${esc(plan.turnos[x].nombre)}</button>`).join("")}
        </div>
        <p class="nota">Turno ${esc(t.horas)} · entrena ${esc(t.entrenar)} · duerme ${esc(t.dormir)}${Entreno.turnoConfirmado() ? "" : `<br><strong>Turno sin confirmar:</strong> pulsa el que tengas esta semana y calculo los demás.`}</p>
      </div>
      <div class="semana-plan">${celdas}</div>
      <div class="entreno-dia-elegido">
        <h3>${nombreDia}: ${cosas.length ? cosas.map((c) => esc(c.nombre)).join(" + ") : "descanso"}</h3>
        ${cosas.length ? "" : `<p class="nota">Descansar también es entrenar: camina y duerme bien.</p>`}
        ${avisos.map((a) => `<p class="entreno-aviso">${a}</p>`).join("")}
      </div>
      <div class="partes" role="group" aria-label="Apartados de entreno">
        ${PARTES.map(([v, n]) => `<button type="button" class="parte${v === parte ? " activa" : ""}" data-accion="en-parte" data-id="${v}" aria-pressed="${v === parte}">${n}</button>`).join("")}
      </div>
      ${cuerpoParte}
      ${Datos.garmin.hasta ? `<p class="nota">Garmin al día hasta el ${Formato.fechaCorta.format(fechaDeClave(Datos.garmin.hasta))}. Lo de después, apúntalo aquí o pídeme que lo traiga.</p>` : ""}`,
    pastilla: `${hechosSemana} de ${enPlan} días`,
  };
}

/* ---------- Ejercicios ---------- */
function parteEjercicios(dia, cosas) {
  const { gym, semana } = Entreno.plan;
  const deHoy = cosas.find((c) => c.tipo === "Fuerza");
  // Si ese día no toca gym, se enseña la rutina que ya tenga apuntada o la próxima de la semana.
  const apuntado = Entreno.series()[dia] || {};
  const elegida = vistaEntreno.rutina || (deHoy ? deHoy.que : Object.keys(gym).find((g) => gym[g].ejercicios.some((e) => apuntado[e.id])))
    || semana.slice((fechaDeClave(dia).getDay() + 6) % 7).flat().find((q) => gym[q]) || "gymA";
  const ejercicios = deHoy && deHoy.que === elegida ? deHoy.ejercicios : gym[elegida].ejercicios;
  const futuro = dia > CLAVE_HOY;
  const filas = ejercicios.map((e) => {
    const hoy = apuntado[e.id] || { kg: null, reps: [] };
    const antes = Entreno.ultimaVez(e.id, dia);
    const u = e.unidad ? "s" : "";
    const meta = e.reps[0] === e.reps[1] ? e.reps[0] : `${e.reps[0]}–${e.reps[1]}`;
    const conKg = !e.sinKg && !e.unidad;
    return `<li class="ejercicio" data-id="${e.id}" data-dia="${dia}">
        <div class="ejercicio-texto">
          <strong>${esc(e.nombre)}</strong>
          <span class="ejercicio-meta">${e.series} × ${meta}${u ? " s" : ""}${e.porLado ? ` ${esc(e.porLado)}` : ""}</span>
          <span class="ejercicio-como">${esc(e.como)}</span>
          <span class="ejercicio-antes">${antes ? `La última vez (${esc(Formato.mesCorto.format(fechaDeClave(antes.fecha)))}): ${antes.kg ? `${Formato.numero2.format(antes.kg)} kg × ` : ""}${antes.reps.filter(Boolean).join(", ")}${u ? " s" : ""}. ` : ""}<em>${Entreno.consejo(e, antes)}</em></span>
        </div>
        ${futuro ? "" : `<div class="ejercicio-campos">
          ${conKg ? `<label class="campo"><span>Kilos</span><input name="kg" inputmode="decimal" autocomplete="off" value="${hoy.kg ? Formato.numero2.format(hoy.kg) : ""}" placeholder="${antes && antes.kg ? Formato.numero2.format(antes.kg) : "kg"}" title="${esc(e.kg || "peso total")}"></label>` : ""}
          ${Array.from({ length: Math.max(e.series, hoy.reps.length) }, (_, i) => `<label class="campo"><span>Serie ${i + 1}</span><input name="rep" inputmode="numeric" autocomplete="off" value="${hoy.reps[i] || ""}" placeholder="${u ? "seg" : "reps"}"></label>`).join("")}
          <p class="ejercicio-estado" role="status"></p>
        </div>`}
      </li>`;
  }).join("");
  return `<div class="rutinas">${Object.entries(gym).map(([id, g]) => `<button type="button" class="boton-suave${id === elegida ? " hecho" : ""}" data-accion="en-rutina" data-id="${id}" aria-pressed="${id === elegida}">${esc(g.nombre)}</button>`).join("")}
      <span class="nota">Calienta 5–10 min y deja siempre 3 repeticiones sin hacer. Con mancuernas, apunta el peso de una.</span></div>
    <ul class="ejercicios">${filas}</ul>
    <p class="nota">${futuro ? "Ese día podrás apuntar aquí los kilos y las repeticiones." : "Se guarda solo al pasar a la casilla siguiente."}</p>`;
}

function apuntarSerie(fila) {
  const estado = fila.querySelector(".ejercicio-estado");
  const kgCampo = fila.querySelector("[name=kg]");
  const campos = [...fila.querySelectorAll("[name=rep]")];
  const kg = kgCampo && kgCampo.value.trim() ? leerImporte(kgCampo.value) : null;
  const reps = campos.map((c) => (c.value.trim() ? entero(c.value) : 0));
  const mal = (texto) => { estado.textContent = texto; estado.classList.add("mal"); };
  if (kg !== null && !(kg > 0 && kg <= 400)) return mal("Escribe los kilos así: 12 o 12,5.");
  if (reps.some((r) => Number.isNaN(r) || r > 600)) return mal("Escribe solo el número.");
  const { dia, id } = fila.dataset;
  const todo = { ...Almacen.leer("series", {}) };
  const deHoy = { ...todo[dia] };
  if (kg === null && !reps.some(Boolean)) delete deHoy[id];
  else deHoy[id] = { kg, reps };
  if (Object.keys(deHoy).length) todo[dia] = deHoy; else delete todo[dia];
  const bien = Almacen.guardar("series", todo);
  estado.classList.toggle("mal", !bien);
  estado.innerHTML = bien ? `${icono("check")} Guardado` : "No se ha podido guardar.";
  // Sin repintar esta tarjeta, para que puedas seguir escribiendo en el campo siguiente.
  repintar("salud", "habitos", "numeros", "datos");
  const hecho = Entreno.hechoEl(dia).length > 0 || estadoDe(fechaDeClave(dia)).entreno;
  const celda = document.querySelector(`.dia-plan[data-id="${dia}"]`);
  celda.classList.toggle("hecho", hecho);
  const marca = celda.querySelector("i");
  if (hecho && !marca) celda.insertAdjacentHTML("beforeend", `<i>${icono("check")}</i>`);
  if (!hecho && marca) marca.remove();
  document.querySelector("#entreno [data-pastilla]").textContent = tarjetaEntreno().pastilla;
}

/* ---------- Running ---------- */
function parteRunning(dia, cosas) {
  const c = cosas.find((x) => x.tipo === "Carrera");
  const { suave } = Entreno.plan;
  const carreras = Entreno.sesiones().filter((s) => s.tipo === "Carrera");
  const lun = fechaDeClave(Entreno.lunesDe(CLAVE_HOY));
  const semanas = Array.from({ length: 8 }, (_, i) => Datos.sumarDias(lun, -7 * (7 - i)));
  const km = semanas.map((f) => {
    const [a, b] = [Datos.clave(f), Datos.clave(Datos.sumarDias(f, 7))];
    return Math.round(carreras.filter((s) => s.fecha >= a && s.fecha < b).reduce((t, s) => t + (s.km || 0), 0) * 10) / 10;
  });
  const como = !c ? "" : c.test ? `Calienta 15 min suave y haz 5 km lo más rápido que puedas mantener. Apunta la marca en la pantalla ${Datos.anioObjetivos}: con ella pongo tus ritmos.`
    : c.facil ? `A ${esc(suave.ritmo)} y por debajo de ${suave.pulso} pulsaciones: tienes que poder hablar. Mandan las pulsaciones: si suben, afloja o camina.` : esc(c.detalle);
  return `<div class="entreno-columnas">
      <section>
        <h3 class="subtitulo">${c ? esc(c.nombre) : "Este día no toca correr"}</h3>
        ${c ? `<p>${como}</p>` : ""}
        ${formSesion("Carrera", dia)}
      </section>
      <section>
        <h3 class="subtitulo">Kilómetros por semana</h3>
        ${km.some(Boolean) ? `<div class="grafico-km">${Graficos.barras(km.map((v) => v || null), { max: Math.max(10, ...km), etiqueta: "Kilómetros de las últimas 8 semanas" })}
          <div class="etiquetas-km">${semanas.map((f, i) => `<span><strong>${km[i] ? Formato.numero2.format(km[i]) : "–"}</strong><b>${f.getDate()}/${f.getMonth() + 1}</b></span>`).join("")}</div></div>`
          : `<p class="vacio">Sin carreras en las últimas 8 semanas. La primera que hagas aparecerá aquí.</p>`}
        ${listaSesiones("Últimas carreras", carreras.slice(0, 5), (s) => `${s.km ? `${Formato.decimal.format(s.km)} km · ${ritmoDe(s)}/km` : `${s.min} min`}${s.ppm ? ` · ${s.ppm} ppm` : ""}${s.nota ? ` · ${esc(s.nota)}` : ""}`)}
      </section>
    </div>`;
}

/* ---------- Pádel ---------- */
function partePadel(dia, cosas) {
  const partidos = Entreno.sesiones().filter((s) => s.tipo === "Pádel");
  const mes = partidos.filter((s) => s.fecha.startsWith(CLAVE_HOY.slice(0, 7)));
  const min = mes.reduce((t, s) => t + s.min, 0);
  const torneos = Almacen.leer("torneos", []).filter((x) => x.fecha >= CLAVE_HOY).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const faltan = (k) => { const n = Math.round((fechaDeClave(k) - fechaDeClave(CLAVE_HOY)) / 86400000); return n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`; };
  return `<div class="entreno-columnas">
      <section>
        <h3 class="subtitulo">${cosas.some((c) => c.tipo === "Pádel") ? "Toca pádel" : "Este día no toca pádel"}</h3>
        <p>Dos días por semana, en segundo plano. Si coincide con correr, corre primero.</p>
        ${formSesion("Pádel", dia)}
        <h3 class="subtitulo separado">Torneos</h3>
        ${torneos.length ? `<ul class="proximos">${torneos.map((x) => `<li><span class="evento-hora">${esc(Formato.mesCorto.format(fechaDeClave(x.fecha)))}</span>
            <span class="evento-texto"><span class="evento-titulo">${esc(x.nombre)}</span><span class="evento-lugar">${faltan(x.fecha)}</span></span>
            ${botonBorrar("en-borrar-torneo", x.id, x.nombre)}</li>`).join("")}</ul>` : `<p class="nota">Ninguno apuntado. Al añadir uno, el panel te hará descansar la víspera.</p>`}
        <details class="anadir"><summary>${icono("mas")} Añadir torneo</summary>
          <form class="form-suelto" id="form-torneo" novalidate>
            <label class="campo"><span>Nombre</span><input name="nombre" maxlength="60" placeholder="Ej.: Torneo de invierno" autocomplete="off"></label>
            <label class="campo"><span>Día</span><input type="date" name="fecha" min="${CLAVE_HOY}"></label>
            ${ERROR}<button type="submit" class="boton">Añadir</button></form></details>
      </section>
      <section>
        <h3 class="subtitulo">En ${Formato.mes.format(HOY)}</h3>
        <p>${mes.length ? `<strong>${mes.length === 1 ? "1 partido" : `${mes.length} partidos`}</strong> · ${Formato.decimal.format(min / 60)} horas` : "Aún ningún partido este mes."}</p>
        ${listaSesiones("Últimos partidos", partidos.slice(0, 5), (s) => `${s.min} min${s.ppm ? ` · ${s.ppm} ppm` : ""}`)}
      </section>
    </div>`;
}

function listaSesiones(titulo, lista, texto) {
  if (!lista.length) return "";
  return `<h3 class="subtitulo separado">${titulo}</h3><ul class="entrenos sesiones">${lista.map((s) => `
    <li><span class="sesion-dia">${esc(Formato.mesCorto.format(fechaDeClave(s.fecha)))}</span><span>${texto(s)}</span>${s.id ? botonBorrar("en-borrar-sesion", s.id, `${s.tipo} del ${s.fecha}`) : ""}</li>`).join("")}</ul>`;
}

function formSesion(tipo, dia) {
  if (dia > CLAVE_HOY) return "";
  const corre = tipo === "Carrera";
  return `<details class="anadir"><summary>${icono("mas")} ${corre ? "Apuntar una carrera" : "Apuntar un partido"}</summary>
    <form class="form-suelto" id="form-sesion" data-tipo="${tipo}" novalidate>
      <label class="campo"><span>Día</span><input type="date" name="fecha" max="${CLAVE_HOY}" value="${dia}"></label>
      <div class="fila-dos">
        ${corre ? `<label class="campo"><span>Kilómetros</span><input name="km" inputmode="decimal" placeholder="Ej.: 3,5" autocomplete="off"></label>` : ""}
        <label class="campo"><span>Minutos</span><input name="min" inputmode="numeric" placeholder="Ej.: ${corre ? 20 : 90}" autocomplete="off"></label>
        <label class="campo"><span>Pulsaciones medias (opcional)</span><input name="ppm" inputmode="numeric" autocomplete="off"></label>
      </div>
      ${ERROR}<button type="submit" class="boton">Guardar</button></form></details>`;
}

const REPINTAR_ENTRENO = ["entreno", "salud", "habitos", "numeros", "datos"];

function guardarSesion(form) {
  const { tipo } = form.dataset;
  const fecha = form.fecha.value;
  const min = entero(form.min.value);
  const km = form.km ? leerImporte(form.km.value.trim() || "x") : 0;
  const ppm = form.ppm.value.trim() ? entero(form.ppm.value) : null;
  if (!fecha || fecha > CLAVE_HOY) return mostrarError(form, "Elige un día que ya haya pasado, u hoy.", form.fecha);
  if (form.km && !(km > 0 && km < 200)) return mostrarError(form, "Escribe los kilómetros, por ejemplo 3,5.", form.km);
  if (!(min > 0 && min < 1000)) return mostrarError(form, "Escribe los minutos, por ejemplo 20.", form.min);
  if (ppm !== null && !(ppm >= 40 && ppm <= 230)) return mostrarError(form, "Las pulsaciones no parecen correctas.", form.ppm);
  if (Datos.garmin.sesiones.some(([f, t]) => f === fecha && t === tipo)) return mostrarError(form, "Esa ya la tiene tu Garmin.", form.fecha);
  Almacen.guardar("sesiones", [...Almacen.leer("sesiones", []), { id: `s${Date.now()}`, tipo, fecha, min, km, ppm }]);
  repintar(...REPINTAR_ENTRENO);
}

function guardarTorneo(form) {
  const nombre = form.nombre.value.trim();
  const fecha = form.fecha.value;
  if (!nombre) return mostrarError(form, "Escribe el nombre del torneo.", form.nombre);
  if (!fecha || fecha < CLAVE_HOY) return mostrarError(form, "Elige un día de hoy en adelante.", form.fecha);
  Almacen.guardar("torneos", [...Almacen.leer("torneos", []), { id: `t${Date.now()}`, nombre, fecha }]);
  repintar("entreno");
}

function accionEntreno(accion, b) {
  const { id } = b.dataset;
  const v = vistaEntreno;
  if (accion === "en-dia") Object.assign(v, { dia: id, parte: null, rutina: null });
  if (accion === "en-semana") Object.assign(v, { dia: Datos.clave(Datos.sumarDias(fechaDeClave(v.dia || CLAVE_HOY), Number(b.dataset.paso))), parte: null, rutina: null });
  if (accion === "en-parte") v.parte = id;
  if (accion === "en-rutina") v.rutina = id;
  if (accion === "en-turno") Almacen.guardar("turnos", { ...Almacen.leer("turnos", {}), [Entreno.lunesDe(v.dia || CLAVE_HOY)]: id });
  if (accion === "en-borrar-sesion") Almacen.guardar("sesiones", Almacen.leer("sesiones", []).filter((s) => s.id !== id));
  if (accion === "en-borrar-torneo") Almacen.guardar("torneos", Almacen.leer("torneos", []).filter((x) => x.id !== id));
  repintar(...(accion === "en-borrar-sesion" ? REPINTAR_ENTRENO : ["entreno"]));
}
