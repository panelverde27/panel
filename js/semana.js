/* =========================================================
   Panel de vida · la semana por horas
   Tu turno, las horas de dormir, los entrenos y la agenda,
   de lunes a domingo. Los horarios salen de tu plan (privado/).
   ========================================================= */

const Semana = (() => {
  const plan = Datos.planEntreno;
  const LABORABLES = [0, 1, 2, 3, 4]; // de lunes a viernes, si el plan no dice otra cosa
  const masDias = (k, n) => Datos.clave(Datos.sumarDias(fechaDeClave(k), n));
  const numeroDia = (k) => (fechaDeClave(k).getDay() + 6) % 7;

  // "de 21:00 a 5:00" o "22–6 h" → [1260, 300], en minutos.
  function tramo(texto) {
    const [a, b] = [...texto.matchAll(/(\d{1,2})(?::(\d{2}))?/g)].map((x) => Number(x[1]) * 60 + Number(x[2] || 0));
    return [a, b];
  }
  const hora = (min) => `${Math.floor(min / 60) % 24}:${String(min % 60).padStart(2, "0")}`;

  const turno = (k) => plan.turnos[Entreno.turnoDe(k)];
  function trabaja(k) {
    if (!plan) return false;
    const dicho = Almacen.leer("jornadas", {})[k];
    return dicho ? dicho === "trabajo" : (turno(k).dias || LABORABLES).includes(numeroDia(k));
  }

  // El sueño del que te despiertas el día k: [empieza, acaba, cuántos días antes empieza].
  function sueno(k) {
    let t = turno(k);
    // En semana de noches solo duermes de día si esa noche has trabajado.
    const cruza = (x) => { const [a, b] = tramo(x.horas); return b < a; };
    const deNoche = trabaja(masDias(k, -1)) && cruza(turno(masDias(k, -1)));
    if (deNoche) t = turno(masDias(k, -1));
    else if (cruza(t)) t = plan.turnos.tarde || t;
    const [a, b] = tramo(t.dormir);
    return [a, b, a > b ? -1 : 0];
  }

  /* Los bloques de una semana. dia va de 0 a 6; lo que pasa de medianoche se parte en dos. */
  function bloques(lun) {
    const lista = [];
    const poner = (dia, desde, hasta, datos) => {
      const texto = `${hora(desde)}–${hora(hasta)}`;
      const trozos = hasta > desde ? [[dia, desde, hasta]] : [[dia, desde, 1440], [dia + 1, 0, hasta]];
      trozos.forEach(([d, a, b]) => { if (d >= 0 && d <= 6 && b > a) lista.push({ dia: d, a, b, texto, ...datos }); });
    };
    const torneos = Almacen.leer("torneos", []);
    for (let i = -1; i <= 7; i++) {
      const k = masDias(lun, i);
      if (plan) {
        const [a, b, antes] = sueno(k);
        poner(i + antes, a, b, { tipo: "sueno", nombre: "Dormir" });
        if (trabaja(k)) poner(i, ...tramo(turno(k).horas), { tipo: "trabajo", nombre: "Trabajo" });
        const { cosas } = Entreno.toca(k);
        if (cosas.length && !torneos.some((x) => x.fecha === k)) {
          const hecho = k <= CLAVE_HOY && entrenoEn(fechaDeClave(k));
          poner(i, ...tramo(turno(k).entrenar), { tipo: "entreno", nombre: cosas.map((c) => c.nombre.replace("Carrera suave ", "Suave ")).join(" + "), id: k, hecho });
        }
      }
      if (i < 0 || i > 6) continue;
      [...Datos.agenda(fechaDeClave(k)), ...eventosMios().filter((ev) => ev.fecha === k)].forEach((ev) => {
        const desde = minutos(ev.hora);
        poner(i, desde, ev.fin ? minutos(ev.fin) : Math.min(desde + 60, 1440), { tipo: "agenda", nombre: ev.titulo, id: ev.id, texto: ev.fin ? `${ev.hora}–${ev.fin}` : ev.hora });
      });
    }
    return lista;
  }

  // Lo que coincide a la misma hora se pone lado a lado.
  function repartir(lista) {
    const orden = [...lista].sort((x, y) => x.a - y.a || y.b - x.b);
    let grupo = [];
    let fin = -1;
    const cerrar = () => { const n = Math.max(0, ...grupo.map((x) => x.fila + 1)); grupo.forEach((x) => { x.filas = n; }); grupo = []; };
    orden.forEach((x) => {
      if (x.a >= fin) { cerrar(); fin = -1; }
      const ocupadas = grupo.filter((y) => y.b > x.a).map((y) => y.fila);
      x.fila = 0;
      while (ocupadas.includes(x.fila)) x.fila++;
      grupo.push(x);
      fin = Math.max(fin, x.b);
    });
    cerrar();
    return orden;
  }

  return { plan, masDias, numeroDia, turno, trabaja, bloques, repartir, hora };
})();

/* =========================================================
   La tarjeta
   ========================================================= */
// dia: el que se ve en el móvil · nuevo: el hueco que has tocado · evento: el que has abierto
const vistaSemana = { dia: null, nuevo: null, evento: null };

function tarjetaHorario() {
  const dia = vistaSemana.dia || CLAVE_HOY;
  const lun = Datos.clave(lunes(fechaDeClave(dia)));
  const claves = LETRAS_SEMANA.map((_, i) => Semana.masDias(lun, i));
  const { plan } = Semana;
  const todos = Semana.bloques(lun);
  const torneos = Almacen.leer("torneos", []);

  // Con turnos se ven las 24 horas; sin ellos, solo las que hacen falta.
  const desde = plan ? 0 : Math.floor(Math.min(480, ...todos.map((x) => x.a)) / 60);
  const hasta = plan ? 24 : Math.ceil(Math.max(1320, ...todos.map((x) => x.b)) / 60);
  const alto = (min) => `calc(var(--hora) * ${Math.round((min / 60) * 1000) / 1000})`;

  const pintar = (x) => {
    const estilo = `style="top:${alto(x.a - desde * 60)};height:${alto(x.b - x.a)};left:${(x.fila / x.filas) * 100}%;width:${100 / x.filas}%"`;
    const dentro = `<span class="bloque-nombre">${x.hecho ? icono("check") : ""}${esc(x.nombre)}</span><span class="bloque-hora">${x.texto}</span>`;
    const clase = `bloque b-${x.tipo}${x.b - x.a <= 60 ? " corto" : ""}${x.hecho ? " hecho" : ""}`;
    const aviso = `${esc(x.nombre)}, ${x.texto}${x.hecho ? ", hecho" : ""}`;
    if (x.tipo === "entreno") return `<button type="button" class="${clase}" ${estilo} data-accion="sem-entreno" data-id="${x.id}" title="${aviso}. Ver en Entreno">${dentro}</button>`;
    if (x.tipo === "agenda" && x.id) return `<button type="button" class="${clase}" ${estilo} data-accion="sem-evento" data-id="${esc(x.id)}" title="${aviso}">${dentro}</button>`;
    return `<div class="${clase}" ${estilo} title="${aviso}">${dentro}</div>`;
  };

  const cabezas = claves.map((k, i) => {
    const torneo = torneos.find((x) => x.fecha === k);
    return `<button type="button" class="dia-cabeza${k === CLAVE_HOY ? " hoy" : ""}${k === dia ? " elegido" : ""}" data-accion="sem-dia" data-id="${k}"
      aria-label="${mayuscula(Formato.fecha.format(fechaDeClave(k)))}${torneo ? `, torneo: ${esc(torneo.nombre)}` : ""}" aria-pressed="${k === dia}">
      <span>${LETRAS_SEMANA[i]}</span><b>${Number(k.slice(8))}</b>${torneo ? `<em>${esc(torneo.nombre)}</em>` : ""}</button>`;
  }).join("");

  const columnas = claves.map((k, i) => `
    <div class="dia-columna${k === CLAVE_HOY ? " hoy" : ""}${k === dia ? " elegido" : ""}${k >= CLAVE_HOY && !Almacen.verEjemplos ? " libre" : ""}" data-dia="${k}" data-desde="${desde}">
      ${Semana.repartir(todos.filter((x) => x.dia === i)).map(pintar).join("")}
      ${k === CLAVE_HOY ? `<i class="linea-ahora" style="top:${alto(ahora() - desde * 60)}"></i>` : ""}
    </div>`).join("");

  const horas = Array.from({ length: hasta - desde }, (_, i) => `<span>${desde + i}:00</span>`).join("");
  const primera = plan ? primeraSemana() : "";
  const mover = (n, texto, signo, no) => `<button type="button" class="mini" data-accion="sem-semana" data-paso="${n}" aria-label="${texto}" title="${texto}" ${no ? "disabled" : ""}>${signo}</button>`;
  const leyenda = [["trabajo", "Trabajo"], ["sueno", "Dormir"], ["entreno", "Entreno"], ["agenda", "Agenda"]]
    .filter(([t]) => plan || t === "agenda").map(([t, n]) => `<span><i class="b-${t}"></i>${n}</span>`).join("");
  const t = plan && Semana.turno(lun);

  return {
    cuerpo: `
      <div class="horario-cabeza">
        <div class="meses-nav">${mover(-7, "Semana anterior", "‹", plan && lun <= primera)}<strong>${esc(nombreSemana(lun))}</strong>${mover(7, "Semana siguiente", "›")}</div>
        <div class="leyenda leyenda-horario">${leyenda}</div>
        ${Almacen.verEjemplos ? "" : `<button type="button" class="boton-suave" data-accion="sem-nuevo">${icono("mas")} Añadir a la agenda</button>`}
      </div>
      ${detalleSemana()}
      <div class="horario" style="--horas:${hasta - desde}">
        <div class="horario-dias">${cabezas}</div>
        <div class="horario-cuadro"><div class="horario-horas" aria-hidden="true">${horas}</div><div class="horario-columnas">${columnas}</div></div>
      </div>
      ${Almacen.verEjemplos ? "" : `<p class="nota">Toca un hueco libre para añadir algo a esa hora, o un entreno para ver qué toca.</p>`}
      ${plan ? `<details class="anadir" data-abrir="jornadas"><summary>${icono("calendario")} Cambiar los días que trabajas esta semana</summary>
        <div class="jornadas" role="group" aria-label="Días que trabajas">${claves.map((k, i) => `<button type="button" class="mes${Semana.trabaja(k) ? " si" : ""}" data-accion="sem-jornada" data-id="${k}" aria-pressed="${Semana.trabaja(k)}" aria-label="${mayuscula(Formato.fecha.format(fechaDeClave(k)))}">${LETRAS_SEMANA[i]}</button>`).join("")}</div>
        <p class="nota">En verde, los que trabajas. El turno de la semana se cambia en Entreno. De noche cuenta el día en que entras.</p></details>` : ""}`,
    pastilla: t ? `${t.nombre} · ${t.horas}` : "",
  };
}

// Encima del horario: el hueco que has tocado o el evento que has abierto.
function detalleSemana() {
  const { nuevo, evento } = vistaSemana;
  if (nuevo) {
    return `<form class="form-suelto form-horario" id="form-evento-semana" novalidate>
        <label class="campo"><span>Qué</span><input name="titulo" maxlength="80" placeholder="Ej.: dentista" autocomplete="off"></label>
        <label class="campo"><span>Día</span><input type="date" name="fecha" min="${CLAVE_HOY}" value="${nuevo.fecha}"></label>
        <label class="campo"><span>Empieza</span><input type="time" name="hora" value="${nuevo.hora}"></label>
        <label class="campo"><span>Acaba (opcional)</span><input type="time" name="fin"></label>
        <div class="form-botones"><button type="submit" class="boton">Añadir</button><button type="button" class="boton-suave" data-accion="sem-cerrar">Cancelar</button></div>
        ${ERROR}</form>`;
  }
  const ev = evento && eventosMios().find((x) => x.id === evento);
  if (!ev) return "";
  return `<div class="form-suelto detalle-evento" id="detalle-evento">
      <p><strong>${esc(ev.titulo)}</strong><br>${mayuscula(Formato.fecha.format(fechaDeClave(ev.fecha)))}, ${ev.hora}${ev.fin ? `–${ev.fin}` : ""}</p>
      <div class="form-botones"><button type="button" class="boton-suave" data-accion="sem-quitar" data-id="${esc(ev.id)}">Quitar</button>
      <button type="button" class="boton-suave" data-accion="sem-cerrar">Cerrar</button></div></div>`;
}

function abrirHueco(fecha, hora) {
  Object.assign(vistaSemana, { nuevo: { fecha, hora }, evento: null, dia: fecha });
  repintar("horario");
  const form = document.getElementById("form-evento-semana");
  form.titulo.focus({ preventScroll: true });
  form.scrollIntoView({ block: "center" });
}

function accionSemana(accion, b) {
  const { id } = b.dataset;
  const v = vistaSemana;
  if (accion === "sem-entreno") {
    Object.assign(vistaEntreno, { dia: id, parte: null, rutina: null });
    repintar("entreno");
    irA("entreno");
    return;
  }
  if (accion === "sem-nuevo") { abrirHueco(v.dia && v.dia >= CLAVE_HOY ? v.dia : CLAVE_HOY, ""); return; }
  if (accion === "sem-dia") v.dia = id;
  if (accion === "sem-semana") {
    // Al volver a esta semana, se ve hoy; en las otras, el lunes.
    const lun = Datos.clave(lunes(fechaDeClave(Semana.masDias(v.dia || CLAVE_HOY, Number(b.dataset.paso)))));
    Object.assign(v, { dia: lun === Datos.clave(lunes(HOY)) ? null : lun, nuevo: null, evento: null });
  }
  if (accion === "sem-evento") Object.assign(v, { evento: id, nuevo: null });
  if (accion === "sem-cerrar") Object.assign(v, { evento: null, nuevo: null });
  if (accion === "sem-quitar") {
    Almacen.guardar("eventos", eventosMios().filter((ev) => ev.id !== id));
    v.evento = null;
  }
  // Se guarda con palabras: un «no» suelto no contaría como cambio al juntar los dos aparatos.
  if (accion === "sem-jornada") Almacen.guardar("jornadas", { ...Almacen.leer("jornadas", {}), [id]: Semana.trabaja(id) ? "libre" : "trabajo" });
  repintar("horario", "agenda");
  if (accion === "sem-evento") document.getElementById("detalle-evento").scrollIntoView({ block: "center" });
}

// Tocar un hueco vacío: añade a la media hora más cercana.
function tocarHueco(ev) {
  const col = ev.target.closest(".dia-columna.libre");
  if (!col || ev.target.closest(".bloque.b-agenda, button")) return;
  const caja = col.getBoundingClientRect();
  const alto = caja.height / Number(getComputedStyle(col).getPropertyValue("--horas"));
  const min = Math.min(1410, Number(col.dataset.desde) * 60 + Math.floor(((ev.clientY - caja.top) / alto) * 2) * 30);
  abrirHueco(col.dataset.dia, `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);
}

// La línea de «ahora» baja sola.
setInterval(() => {
  const linea = document.querySelector(".linea-ahora");
  if (linea) linea.style.top = `calc(var(--hora) * ${(ahora() / 60) - Number(linea.parentElement.dataset.desde)})`;
}, 60000);
