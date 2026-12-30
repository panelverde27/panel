/* =========================================================
   Panel de vida · app
   Pinta cada parte del panel y responde a los clics.
   ========================================================= */

/* ---------- Formato de España ---------- */
const Formato = {
  fecha: new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }),
  fechaCorta: new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }),
  diaSemanaCorto: new Intl.DateTimeFormat("es-ES", { weekday: "short" }),
  mes: new Intl.DateTimeFormat("es-ES", { month: "long" }),
  mesCorto: new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }),
  porcentaje: new Intl.NumberFormat("es-ES", { style: "percent", maximumFractionDigits: 0 }),
  numero: new Intl.NumberFormat("es-ES", { useGrouping: "always", maximumFractionDigits: 0 }),
  decimal: new Intl.NumberFormat("es-ES", { useGrouping: "always", minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  euros: new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always", maximumFractionDigits: 0 }),
  numero2: new Intl.NumberFormat("es-ES", { useGrouping: "always", maximumFractionDigits: 2 }),
  euros2: new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always", minimumFractionDigits: 2 }),
};

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Para escribir en la página lo que tecleas sin que se confunda con código.
function esc(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Lee importes escritos a la española: "12,50", "1.234,56", "8".
function leerImporte(texto) {
  let t = String(texto).replace(/[€\s]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

/* ---------- Iconos (trazos sencillos, toman el color del texto) ---------- */
const ICONOS = {
  pesa: '<path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  llama: '<path d="M12 22c4 0 7-2.8 7-7 0-3-1.6-5.4-3.5-7.5-.4 2-1.5 3.2-2.8 3.5C13.5 7.5 12 4.5 9.5 2c.3 3.5-1.5 5.8-3 7.6C5.3 11.1 5 12.7 5 15c0 4.2 3 7 7 7z"/>',
  diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  cartera: '<path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1"/>',
  corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
  pluma: '<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  pulso: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  bombilla: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  cara: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  estanteria: '<path d="M3 20h18"/><path d="M5 20V6h3v14M10 20V4h3v16M15.5 20l-1.5-13 3-.4L18.5 19.6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  cruz: '<path d="M6 6l12 12M18 6L6 18"/>',
};

function icono(nombre) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ""}</svg>`;
}

/* ---------- Las tarjetas, en orden ----------
   ancho: columnas que ocupa en el portátil (de 12)
   anchoMedio: columnas en pantallas medianas (de 6)  */
const TARJETAS_TODAS = [
  { pantalla: "hoy",      id: "agenda",    titulo: "Agenda de hoy",          icono: "calendario", color: "c-azul",    ancho: 5, anchoMedio: 6 },
  { pantalla: "hoy",      id: "tres",      titulo: "Las 3 de hoy",           icono: "estrella",   color: "c-acento",  ancho: 4, anchoMedio: 3 },
  { pantalla: "hoy",      id: "numeros",   titulo: "Tu día en números",      icono: "pulso",      color: "c-verde",   ancho: 3, anchoMedio: 3 },
  { pantalla: "hoy",      id: "habitos",   titulo: "Hábitos",                icono: "llama",      color: "c-ambar",   ancho: 5, anchoMedio: 6 },
  { pantalla: "hoy",      id: "datos",     titulo: "Lo que dicen tus datos", icono: "bombilla",   color: "c-ambar",   ancho: 4, anchoMedio: 3 },
  { pantalla: "hoy",      id: "animo",     titulo: "Ánimo",                  icono: "cara",       color: "c-rosa",    ancho: 3, anchoMedio: 3 },
  { pantalla: "semana",   id: "horario",   titulo: "Semana por horas",       icono: "calendario", color: "c-acento",  ancho: 12, anchoMedio: 6 },
  { pantalla: "semana",   id: "salud",     titulo: "Sueño y entreno",        icono: "corazon",    color: "c-azul",    ancho: 12, anchoMedio: 6 },
  { pantalla: "semana",   id: "repaso",    titulo: "Repaso de la semana",    icono: "calendario", color: "c-azul",    ancho: 12, anchoMedio: 6 },
  { pantalla: "entreno",  id: "entreno",   titulo: "Entreno",                icono: "pesa",       color: "c-acento",  ancho: 12, anchoMedio: 6 },
  { pantalla: "dinero",   id: "cuenta",    titulo: "Tu cuenta",              icono: "cartera",    color: "c-acento",  ancho: 12, anchoMedio: 6 },
  { pantalla: "dinero",   id: "reto",      titulo: "Reto de las 52 semanas", icono: "diana",      color: "c-verde",   ancho: 12, anchoMedio: 6 },
  { pantalla: "dinero",   id: "dinero",    titulo: "Dinero",                 icono: "cartera",    color: "c-verde",   ancho: 12, anchoMedio: 6 },
  { pantalla: "anio",     id: "objetivos", titulo: `Objetivos de ${Datos.anioObjetivos}`,      icono: "diana",      color: "c-violeta", ancho: 12, anchoMedio: 6 },
  { pantalla: "anio",     id: "cuadricula", titulo: "Tu año, día a día",     icono: "calendario", color: "c-verde",   ancho: 7, anchoMedio: 6 },
  { pantalla: "anio",     id: "areas",     titulo: "Cómo vas en todo",       icono: "pulso",      color: "c-acento",  ancho: 5, anchoMedio: 6 },
  { pantalla: "diario",   id: "diario",    titulo: "Diario",                 icono: "pluma",      color: "c-acento",  ancho: 7, anchoMedio: 6 },
  { pantalla: "diario",   id: "lectura",   titulo: "Leyendo ahora",          icono: "libro",      color: "c-violeta", ancho: 5, anchoMedio: 6 },
  { pantalla: "diario",   id: "libros",    titulo: "Libros del año",         icono: "estanteria", color: "c-rosa",    ancho: 12, anchoMedio: 6 },
];
// Los ejemplos no traen plan de entreno: ahí esas dos tarjetas no salen.
const TARJETAS = TARJETAS_TODAS.filter((t) => !["entreno", "repaso"].includes(t.id) || Datos.planEntreno)
  .filter((t) => t.id !== "cuenta" || Datos.fijosTodos?.length)
  .filter((t) => t.id !== "reto" || !Almacen.verEjemplos);

/* ---------- Las pantallas del menú ---------- */
const PANTALLAS = [
  { id: "hoy",     nombre: "Hoy",     icono: "sol" },
  { id: "semana",  nombre: "Semana",  icono: "calendario" },
  { id: "entreno", nombre: "Entreno", icono: "pesa" },
  { id: "dinero",  nombre: "Dinero",  icono: "cartera" },
  { id: "anio",    nombre: String(Datos.anioObjetivos), icono: "diana" },
  { id: "diario",  nombre: "Diario",  icono: "pluma" },
].filter((p) => TARJETAS.some((t) => t.pantalla === p.id));

/* ---------- Fechas ---------- */
const HOY = new Date();
const CLAVE_HOY = Datos.clave(HOY);

function semanaDelAnio(fecha) {
  // Semana según la norma europea (empieza en lunes).
  const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
  const diaSemana = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - diaSemana);
  const inicio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - inicio) / 86400000 + 1) / 7);
}

function diaDelAnio(fecha) {
  const inicio = new Date(fecha.getFullYear(), 0, 1);
  return Math.round((new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) - inicio) / 86400000) + 1;
}

function diasDelAnio(anio) {
  return new Date(anio, 1, 29).getMonth() === 1 ? 366 : 365;
}

const diasDelMes = (f) => new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
const ritmoDelAnio = () => diaDelAnio(HOY) / diasDelAnio(HOY.getFullYear());
// Lunes de esta semana.
const lunes = (f) => Datos.sumarDias(f, -((f.getDay() + 6) % 7));
const LETRAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];
const fechaDeClave = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };

function saludoSegunHora(hora) {
  if (hora >= 6 && hora < 14) return "Buenos días";
  if (hora >= 14 && hora < 21) return "Buenas tardes";
  return "Buenas noches";
}

/* =========================================================
   Lo que apuntas, guardado por días
   ========================================================= */
const diaVacio = () => ({ tareas: null, habitos: {}, agua: 0, animo: null, diario: "", entreno: false, sueno: null, pasos: null });

const leerDia = (clave) => Almacen.leer(`dia:${clave}`);
const estadoHoy = () => Object.assign(diaVacio(), leerDia(CLAVE_HOY) || {});
const estadoDe = (f) => Object.assign(diaVacio(), leerDia(Datos.clave(f)) || {});

function cambiarHoy(cambio, ...tarjetas) {
  const e = estadoHoy();
  cambio(e);
  Almacen.guardar(`dia:${CLAVE_HOY}`, e);
  repintar(...tarjetas);
}

// Los días de antes de empezar no cuentan: ni como hechos ni como fallos.
const antesDeEmpezar = (f) => !!Datos.inicio && Datos.clave(f) < Datos.inicio;
const media = (l) => l.reduce((s, v) => s + v, 0) / l.length;

/* ---------- Cada dato de cualquier día (null = sin apuntar) ---------- */
const animoEn = (f) => estadoDe(f).animo || (Datos.clave(f) === CLAVE_HOY ? null : Datos.animo(f));
const diarioEn = (f) => estadoDe(f).diario || (Datos.clave(f) === CLAVE_HOY ? "" : Datos.diario(f));
const suenoEn = (f) => (Datos.garmin ? Datos.sueno(f) ?? estadoDe(f).sueno : estadoDe(f).sueno ?? Datos.sueno(f));
// El reloj puede ir por detrás a mitad de día: vale la cifra más alta.
function pasosEn(f) {
  const [reloj, mano] = [Datos.pasos(f), estadoDe(f).pasos];
  if (!Datos.garmin || reloj === null || mano === null) return mano ?? reloj;
  return Math.max(reloj, mano);
}
function entrenoEn(f) {
  const hechos = Datos.planEntreno ? Entreno.hechoEl(Datos.clave(f)) : [];
  if (hechos.length) {
    const suma = (que) => hechos.reduce((t, x) => t + (x[que] || 0), 0);
    return { tipo: [...new Set(hechos.map((x) => x.tipo))].join(" + "), minutos: suma("min"), km: suma("km"), solo: true };
  }
  if (estadoDe(f).entreno) return { tipo: "Entreno", minutos: 0, km: 0, mio: true };
  return Datos.clave(f) === CLAVE_HOY ? null : Datos.entreno(f);
}
function entrenosDeLaSemana() {
  const lista = [];
  for (let i = 0; i < 7; i++) {
    const f = Datos.sumarDias(lunes(HOY), i);
    if (Datos.clave(f) > CLAVE_HOY) break;
    const en = entrenoEn(f);
    if (en) lista.push({ f, en });
  }
  return lista;
}

/* ---------- Hábitos y rachas ---------- */
function habitoHechoEn(h, f) {
  if (antesDeEmpezar(f)) return false;
  if (h.tipo === "pasos") return (pasosEn(f) ?? 0) >= h.meta;
  if (h.tipo === "entreno") return !!entrenoEn(f);
  if (h.tipo === "sueno") {
    const s = suenoEn(f);
    return s !== null && s >= Datos.metaSueno.min && s <= Datos.metaSueno.max;
  }
  const g = leerDia(Datos.clave(f));
  if (g) return h.tipo === "contador" ? (g.agua || 0) >= h.meta : !!(g.habitos && g.habitos[h.id]);
  return Datos.clave(f) === CLAVE_HOY ? false : Datos.habitoHecho(h.id, f);
}

// Días seguidos. Si hoy aún no está hecho, la racha sigue viva desde ayer.
function racha(h) {
  let f = habitoHechoEn(h, HOY) ? HOY : Datos.sumarDias(HOY, -1);
  let n = 0;
  while (n < 1000 && habitoHechoEn(h, f)) { n++; f = Datos.sumarDias(f, -1); }
  return n;
}
const textoRacha = (r, vacio) => (r ? (r === 1 ? "1 día seguido" : `${r} días seguidos`) : vacio);
const habitosHechosHoy = () => Datos.HABITOS.filter((h) => habitoHechoEn(h, HOY)).length;

/* ---------- Tareas, agenda y libros ---------- */
const tareasHoy = () => estadoHoy().tareas || Datos.tres(HOY).map((texto) => ({ texto, hecha: false }));
const eventosMios = () => Almacen.leer("eventos", []);
const libroActual = () => {
  const l = Almacen.leer("libro");
  return l === null ? Datos.lectura : l; // false = lo has terminado y aún no has empezado otro
};
const librosLeidos = () => [...Datos.LIBROS, ...Almacen.leer("libros", [])]
  .filter((l) => l.fecha.startsWith(String(HOY.getFullYear())))
  .sort((a, b) => a.fecha.localeCompare(b.fecha));

/* ---------- Dinero ---------- */
const mesDe = (f) => Datos.clave(f).slice(0, 7);
let mesVisto = null; // null = este mes

// Los gastos del día a día de un mes: los del banco y los que apuntas tú.
function gastosDelMes(mes = mesDe(HOY)) {
  const [a, m] = mes.split("-").map(Number);
  const muestra = mes === mesDe(HOY) ? Datos.gastos(a, m - 1, HOY.getDate()) : [];
  const banco = Dinero.delMes(mes).filter((x) => Dinero.esDiaADia(x.sitio))
    .map((x) => ({ ...x, fecha: fechaDeClave(x.fecha), categoria: x.sitio, importe: -x.importe, banco: true }));
  const mios = Almacen.leer("gastos", []).filter((g) => g.fecha.startsWith(mes) && Dinero.cuenta(g))
    .map((g) => ({ ...g, fecha: fechaDeClave(g.fecha), mio: true }));
  return ordenar([...muestra, ...banco, ...mios]);
}
const ordenar = (lista) => lista.sort((a, b) => b.fecha - a.fecha || (b.mio ? 1 : 0) - (a.mio ? 1 : 0) || (b.creado || 0) - (a.creado || 0));

function resumenDinero(mes = mesDe(HOY)) {
  const gastos = gastosDelMes(mes);
  const total = gastos.reduce((s, g) => s + g.importe, 0);
  const actual = mes === mesDe(HOY);
  const dias = diasDelMes(fechaDeClave(`${mes}-01`));
  const dia = actual ? HOY.getDate() : dias;
  const ritmo = Datos.presupuesto * dia / dias;
  const hoyTotal = gastos.filter((g) => Datos.clave(g.fecha) === CLAVE_HOY).reduce((s, g) => s + g.importe, 0);
  // Antes de que empiecen tus límites no hay avisos: solo se enseñan.
  const conLimite = !Datos.limitesDesde || mes >= Datos.limitesDesde;
  return { gastos, total, dias, dia, ritmo, hoyTotal, actual, conLimite };
}
function porCategorias(gastos) {
  const suma = Object.fromEntries(Object.keys(Datos.limites).map((c) => [c, 0]));
  gastos.forEach((g) => { suma[g.categoria] = (suma[g.categoria] || 0) + g.importe; });
  return Object.entries(suma).sort((a, b) => b[1] - a[1]);
}

// La deuda o lo que te deben, con lo último que hayas apuntado.
function saldoDe(x) {
  const s = Almacen.leer("saldos", {})[x.id] || { valor: x.valor, fecha: x.fecha, fuente: x.fuente };
  if (x.id !== "prestamo") return Cuenta.hay && Datos.deudas.includes(x) ? { ...s, valor: Math.max(0, Math.round((s.valor - Cuenta.pagadoDe(x.id, s)) * 100) / 100) } : s;
  const devuelto = Dinero.movimientos.filter((m) => m.fecha > s.fecha && Dinero.sitioDe(m) === "prestamo").reduce((t, m) => t + m.importe, 0);
  return { ...s, valor: Math.max(0, s.valor - devuelto) };
}

/* ---------- Objetivos ---------- */
function valorObjetivo(o) {
  const g = Almacen.leer("objetivos", {})[o.id];
  if (g !== undefined) return g;
  return o.valor === "libros" ? librosLeidos().length : o.valor;
}
function guardarObjetivo(id, valor) {
  Almacen.guardar("objetivos", { ...Almacen.leer("objetivos", {}), [id]: valor });
}
function ritmoObjetivos() {
  const anio = HOY.getFullYear();
  if (anio < Datos.anioObjetivos) return 0;
  return anio > Datos.anioObjetivos ? 1 : ritmoDelAnio();
}
const textoMarca = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${seg}` : `${m}:${seg}`;
};
// Lee tiempos de carrera: "19:40" o "1:45:30".
function leerMarca(texto) {
  const t = String(texto).trim();
  if (!/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(t)) return NaN;
  const partes = t.split(":").map(Number);
  if (partes.slice(1).some((n) => n > 59)) return NaN;
  return partes.reduce((s, n) => s * 60 + n, 0);
}
// Lee horas de sueño: "7,5", "7.5" o "7:30".
function leerHoras(texto) {
  const t = String(texto).trim();
  const conMinutos = t.match(/^(\d{1,2}):([0-5]\d)$/);
  const n = conMinutos ? Number(conMinutos[1]) + Number(conMinutos[2]) / 60 : Number(t.replace(",", "."));
  return t && n > 0 && n <= 20 ? Math.round(n * 100) / 100 : NaN;
}

/* =========================================================
   Tarjetas: cada una devuelve su contenido y su pastilla
   ========================================================= */
const ahora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const minutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const ERROR = '<p class="form-error" role="alert" hidden></p>';
const botonBorrar = (accion, id, nombre) =>
  `<button type="button" class="mini" data-accion="${accion}" data-id="${esc(id)}" aria-label="Quitar ${esc(nombre)}" title="Quitar">${icono("cruz")}</button>`;

function tarjetaAgenda() {
  const eventos = [...Datos.agenda(HOY), ...eventosMios().filter((ev) => ev.fecha === CLAVE_HOY)]
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const proximos = eventosMios().filter((ev) => ev.fecha > CLAVE_HOY)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).slice(0, 4);
  const m = ahora();
  const final = (ev) => (ev.fin ? minutos(ev.fin) : minutos(ev.hora) + 60);
  let marcado = false;
  const filas = eventos.map((ev) => {
    const inicio = minutos(ev.hora);
    const pasado = final(ev) <= m;
    let etiqueta = "";
    if (!pasado && inicio <= m) { etiqueta = "Ahora"; marcado = true; }
    else if (!pasado && !marcado) { etiqueta = "Siguiente"; marcado = true; }
    const detalle = ev.fin ? `Hasta las ${ev.fin}` : ev.lugar || "";
    return `
      <li class="evento${pasado ? " pasado" : ""}${etiqueta ? " destacado" : ""}">
        <span class="evento-hora">${ev.hora}</span>
        <span class="evento-texto">
          <span class="evento-titulo">${esc(ev.titulo)}</span>
          ${detalle ? `<span class="evento-lugar">${esc(detalle)}</span>` : ""}
        </span>
        <span class="evento-fin">${etiqueta ? `<span class="etiqueta">${etiqueta}</span>` : ""}${ev.id ? botonBorrar("borrar-evento", ev.id, ev.titulo) : ""}</span>
      </li>`;
  }).join("");
  const quedan = eventos.filter((ev) => final(ev) > m).length;
  return {
    cuerpo: `
      ${eventos.length ? `<ul class="agenda">${filas}</ul>` : `<p class="vacio">Hoy no tienes nada en la agenda.</p>`}
      ${proximos.length ? `<h3 class="subtitulo separado">Próximos días</h3>
        <ul class="proximos">${proximos.map((ev) => `<li><span class="evento-hora">${esc(Formato.mesCorto.format(fechaDeClave(ev.fecha)))}</span>
          <span class="evento-texto"><span class="evento-titulo">${esc(ev.titulo)}</span><span class="evento-lugar">${ev.hora}${ev.fin ? `–${ev.fin}` : ""}</span></span>
          ${botonBorrar("borrar-evento", ev.id, ev.titulo)}</li>`).join("")}</ul>` : ""}
      <details class="anadir">
        <summary>${icono("mas")} Añadir a la agenda</summary>
        <form class="form-suelto" id="form-evento" novalidate>
          <label class="campo"><span>Qué</span><input name="titulo" maxlength="80" placeholder="Ej.: dentista" autocomplete="off"></label>
          <label class="campo"><span>Día</span><input type="date" name="fecha" min="${CLAVE_HOY}" value="${CLAVE_HOY}"></label>
          <div class="fila-dos">
            <label class="campo"><span>Empieza</span><input type="time" name="hora"></label>
            <label class="campo"><span>Acaba (opcional)</span><input type="time" name="fin"></label>
          </div>
          ${ERROR}
          <button type="submit" class="boton">Añadir</button>
        </form>
      </details>`,
    pastilla: !eventos.length ? "" : quedan === 0 ? "Agenda terminada" : quedan === 1 ? "Queda 1" : `Quedan ${quedan}`,
  };
}

function tarjetaTres() {
  const tareas = tareasHoy();
  const hechas = tareas.filter((t) => t.hecha).length;
  const filas = tareas.map((t, i) => `
    <li class="tarea-fila">
      <button type="button" class="tarea${t.hecha ? " hecha" : ""}" data-accion="tres" data-i="${i}" aria-pressed="${!!t.hecha}">
        <span class="caja">${icono("check")}</span>
        <span class="tarea-texto">${esc(t.texto)}</span>
      </button>
      <button type="button" class="mini" data-accion="borrar-tarea" data-i="${i}" aria-label="Quitar ${esc(t.texto)}" title="Quitar">${icono("cruz")}</button>
    </li>`).join("");
  const faltan = 3 - tareas.length;
  return {
    cuerpo: `
      ${Datos.frase ? `<p class="frase">«${esc(Datos.frase)}»</p>` : ""}
      ${tareas.length ? `<ol class="tareas">${filas}</ol>` : ""}
      ${faltan > 0 ? `
        <form class="form-tarea" id="form-tarea" novalidate>
          <div class="fila-campo-boton">
            <input name="texto" maxlength="90" aria-label="Algo importante para hoy" placeholder="${tareas.length ? "Otra cosa importante" : "Lo más importante de hoy"}" autocomplete="off">
            <button type="submit" class="boton">Añadir</button>
          </div>
          ${ERROR}
        </form>` : ""}
      <p class="nota">${tareas.length === 3 && hechas === 3 ? "Las tres hechas. ¡Bien!"
        : !tareas.length ? "Elige hasta 3 cosas para hoy." : "Toca una para tacharla."}</p>`,
    pastilla: tareas.length ? `${hechas} de ${tareas.length}` : "",
  };
}

function tarjetaNumeros() {
  const e = estadoHoy();
  const p = pasosEn(HOY);
  const s = suenoEn(HOY);
  const agua = Datos.HABITOS.find((h) => h.tipo === "contador");
  const entrenos = entrenosDeLaSemana().length;
  const { hoyTotal } = resumenDinero();
  const cifra = (valor, nombre, pct) => `
    <div class="numero">
      <span class="numero-valor">${valor}</span>
      <span class="numero-nombre">${nombre}</span>
      ${pct === undefined ? "" : `<span class="mini-barra"><span style="width:${Math.min(100, pct * 100)}%"></span></span>`}
    </div>`;
  const hueco = '<span class="sin-dato" aria-label="sin apuntar">–</span>';
  return {
    cuerpo: `<div class="numeros">
      ${cifra(p === null ? hueco : Formato.numero.format(p), p === null ? "pasos, sin apuntar" : `pasos de ${Formato.numero.format(Datos.metaPasos)}`, (p || 0) / Datos.metaPasos)}
      ${agua ? cifra(`${e.agua}<small>/${agua.meta}</small>`, "vasos de agua", e.agua / agua.meta)
        : cifra(entrenos, entrenos === 1 ? "entreno esta semana" : "entrenos esta semana")}
      ${cifra(s === null ? hueco : `${Formato.decimal.format(s)}<small> h</small>`, s === null ? "sueño, sin apuntar" : "dormiste anoche")}
      ${cifra(Formato.euros.format(hoyTotal), Dinero.hasta ? "gasto apuntado hoy" : "gastado hoy")}
    </div>`,
    pastilla: "",
  };
}

function tarjetaHabitos() {
  const e = estadoHoy();
  const lun = lunes(HOY);
  const filas = Datos.HABITOS.map((h) => {
    const hecho = habitoHechoEn(h, HOY);
    const r = racha(h);
    const puntos = LETRAS_SEMANA.map((letra, i) => {
      const f = Datos.sumarDias(lun, i);
      const k = Datos.clave(f);
      const antes = antesDeEmpezar(f);
      const clase = k > CLAVE_HOY ? "futuro" : antes ? "antes" : habitoHechoEn(h, f) ? "si" : "no";
      return `<span class="punto ${clase}${k === CLAVE_HOY ? " hoy" : ""}" title="${mayuscula(Formato.fecha.format(f))}${antes ? " · aún no habías empezado" : ""}">${letra}</span>`;
    }).join("");

    const boton = (accion) => `<button type="button" class="check${hecho ? " hecho" : ""}" data-accion="${accion}" data-id="${h.id}"
      aria-pressed="${hecho}" aria-label="${esc(h.nombre)}">${icono("check")}</button>`;
    let control = `<span class="check auto${hecho ? " hecho" : ""}" aria-hidden="true">${icono("check")}</span>`;
    let detalle = textoRacha(r, "Empieza la racha hoy");
    let extra = "";
    if (h.tipo === "marca") control = boton("habito");
    else if (h.tipo === "entreno") {
      const en = entrenoEn(HOY);
      if (en && en.solo) detalle = `${esc(en.tipo)} · ${detalle}`; // ya consta: no hace falta marcarlo
      else control = boton("entreno");
    }
    else {
      extra = `<span class="habito-racha">${textoRacha(r, "Sin racha todavía")}</span>`;
      if (h.tipo === "contador") {
        detalle = `<span class="contador">
          <button type="button" class="mini" data-accion="agua" data-paso="-1" aria-label="Quitar un vaso de agua" ${e.agua <= 0 ? "disabled" : ""}>${icono("menos")}</button>
          <strong>${e.agua} de ${h.meta} vasos</strong>
          <button type="button" class="mini" data-accion="agua" data-paso="1" aria-label="Sumar un vaso de agua">${icono("mas")}</button>
        </span>`;
      } else if (h.tipo === "sueno") {
        const s = suenoEn(HOY);
        detalle = s === null ? "Apunta tus horas en Semana" : `${Formato.decimal.format(s)} h anoche · se marca solo`;
      } else {
        detalle = `${Formato.numero.format(pasosEn(HOY) || 0)} hoy · se marca solo`;
      }
    }
    return `
      <li class="habito${hecho ? " hecho" : ""}">
        ${control}
        <span class="habito-texto">
          <span class="habito-nombre">${esc(h.nombre)}</span>
          <span class="habito-detalle">${detalle}</span>
          ${extra}
        </span>
        <span class="semana" aria-label="Esta semana">${puntos}</span>
      </li>`;
  }).join("");
  return { cuerpo: `<ul class="habitos">${filas}</ul>`, pastilla: `${habitosHechosHoy()} de ${Datos.HABITOS.length} hoy` };
}

/* ---------- Objetivos: una forma de pintar cada tipo ---------- */
function editor(o, etiqueta, campos) {
  return `<details class="anadir editar">
      <summary>${etiqueta}</summary>
      <form class="form-suelto form-objetivo" data-id="${o.id}" novalidate>${campos}${ERROR}<button type="submit" class="boton">Guardar</button></form>
    </details>`;
}
const cabezaObjetivo = (o, derecha) =>
  `<div class="objetivo-cabeza"><span class="objetivo-nombre">${esc(o.nombre)}</span><span class="objetivo-pct">${derecha}</span></div>`;

function filaObjetivo(o) {
  const v = valorObjetivo(o);
  const ritmo = ritmoObjetivos();
  const empieza = HOY.getFullYear() < Datos.anioObjetivos;

  if (o.tipo === "hecho") {
    return { cumplido: !!v, html: `
      <div class="objetivo objetivo-si-no">
        <span class="objetivo-nombre">${esc(o.nombre)}${o.nota ? ` <span class="suave">(${esc(o.nota)})</span>` : ""}</span>
        <button type="button" class="boton-suave${v ? " hecho" : ""}" data-accion="objetivo-hecho" data-id="${o.id}" aria-pressed="${!!v}" aria-label="${esc(o.nombre)}: ${v ? "hecho" : "marcar como hecho"}">
          ${v ? `${icono("check")} Hecho` : "Marcar"}
        </button>
      </div>` };
  }

  if (o.tipo === "meses") {
    const meses = v || {};
    const anio = Datos.anioObjetivos;
    const hechos = Object.values(meses).filter(Boolean).length;
    const mesHoy = HOY.getFullYear() * 12 + HOY.getMonth();
    const casillas = Array.from({ length: 12 }, (_, i) => {
      const nombre = Formato.mes.format(new Date(anio, i, 1));
      return `<button type="button" class="mes${meses[i] ? " si" : ""}" data-accion="objetivo-mes" data-id="${o.id}" data-i="${i}"
        aria-pressed="${!!meses[i]}" aria-label="${mayuscula(nombre)}" title="${mayuscula(nombre)}" ${anio * 12 + i > mesHoy ? "disabled" : ""}>${nombre.charAt(0).toUpperCase()}</button>`;
    }).join("");
    return { cumplido: hechos === 12, html: `
      <div class="objetivo">
        ${cabezaObjetivo(o, `${hechos}/12`)}
        <div class="meses">${casillas}</div>
        <div class="objetivo-detalle">${Formato.euros.format(hechos * o.importe)} de ${Formato.euros.format(12 * o.importe)}${empieza ? ` · empieza en enero` : ""}</div>
      </div>` };
  }

  if (o.tipo === "marca") {
    const falta = v.segundos - o.meta;
    const recorrido = o.valor.segundos - o.meta;
    const pct = falta <= 0 ? 1 : Math.max(0, Math.min(1, (o.valor.segundos - v.segundos) / recorrido));
    return { cumplido: falta <= 0, html: `
      <div class="objetivo">
        ${cabezaObjetivo(o, textoMarca(v.segundos))}
        <div class="barra barra-objetivo"><span style="width:${pct * 100}%"></span></div>
        <div class="objetivo-detalle">Tu marca, del ${Formato.fechaCorta.format(fechaDeClave(v.fecha))} · ${falta <= 0 ? "¡conseguido!" : `te sobran ${textoMarca(falta)}`}</div>
        ${editor(o, "Apuntar una marca nueva", `<label class="campo"><span>Tiempo</span><input name="valor" inputmode="text" placeholder="Ej.: ${textoMarca(o.meta)}" autocomplete="off"></label>`)}
      </div>` };
  }

  if (o.tipo === "mensual") {
    const claveMes = CLAVE_HOY.slice(0, 7);
    const meses = (v && v.meses) || {};
    const mejor = Math.max(0, ...Object.values(meses));
    const ganado = meses[claveMes] || 0;
    const nombre = v && v.nombre;
    return { cumplido: mejor >= o.meta, html: `
      <div class="objetivo">
        ${cabezaObjetivo(o, Formato.euros.format(ganado))}
        <div class="barra barra-objetivo"><span style="width:${Math.min(1, ganado / o.meta) * 100}%"></span></div>
        <div class="objetivo-detalle">${nombre ? esc(nombre) : "Habilidad por decidir"} · ${Formato.euros.format(ganado)} de ${Formato.euros.format(o.meta)} este mes</div>
        ${editor(o, "Actualizar", `
          <label class="campo"><span>Habilidad</span><input name="nombre" maxlength="60" value="${esc(nombre || "")}" placeholder="Por decidir" autocomplete="off"></label>
          <label class="campo"><span>Ganado este mes</span><input name="valor" inputmode="decimal" value="${ganado ? Formato.numero2.format(ganado) : ""}" placeholder="0,00 €" autocomplete="off"></label>`)}
      </div>` };
  }

  // Cantidad: euros, kilómetros o libros.
  const dinero = o.unidad === "€";
  const n = (x) => (dinero ? Formato.euros.format(x) : `${Formato.numero.format(Math.round(x))} ${o.unidad === "libros" && Math.round(x) === 1 ? "libro" : o.unidad}`);
  const pct = Math.max(0, Math.min(1, v / o.meta));
  const diferencia = v - o.meta * ritmo;
  const frase = v >= o.meta ? "¡conseguido!"
    : empieza ? `empieza el 1 de enero de ${Datos.anioObjetivos}`
    : Math.abs(diferencia) <= o.meta * 0.02 ? "vas al ritmo"
    : `vas ${n(Math.abs(diferencia))} por ${diferencia > 0 ? "delante" : "detrás"}`;
  return { cumplido: v >= o.meta, conRitmo: !empieza, html: `
    <div class="objetivo">
      ${cabezaObjetivo(o, Formato.porcentaje.format(pct))}
      <div class="barra barra-objetivo"><span style="width:${pct * 100}%"></span>${empieza ? "" : `<i class="ritmo" style="left:${ritmo * 100}%"></i>`}</div>
      <div class="objetivo-detalle">${dinero ? n(v) : Formato.numero.format(v)} de ${n(o.meta)} · ${frase}</div>
      ${dinero ? editor(o, "Actualizar lo ahorrado", `<label class="campo"><span>Total ahorrado</span><input name="valor" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>`) : ""}
    </div>` };
}

function tarjetaObjetivos() {
  const filas = Datos.objetivos.map((o) => ({ o, ...filaObjetivo(o) }));
  const grupos = [...new Set(filas.map(({ o }) => o.grupo || ""))];
  return {
    cuerpo: `
      <div class="objetivos-grupos${grupos.length > 1 ? " varios" : ""}">
        ${grupos.map((g) => `<section>${g ? `<h3 class="subtitulo">${esc(g)}</h3>` : ""}
          <div>${filas.filter(({ o }) => (o.grupo || "") === g).map((x) => x.html).join("")}</div></section>`).join("")}
      </div>
      ${filas.some((x) => x.conRitmo) ? `<p class="nota">La rayita marca dónde deberías ir hoy: el ${Formato.porcentaje.format(ritmoObjetivos())} del año.</p>` : ""}`,
    pastilla: `${filas.filter((x) => x.cumplido).length} de ${filas.length} cumplidos`,
  };
}

const SITIOS = [
  ["fijo:dientes", "Crédito de los dientes"], ["nocuenta", "No cuenta (devolución o traspaso)"],
  ["ingreso", "Ingreso"], ["prestamo", "Me devuelven el préstamo"], ["tarjeta", "Pago de la tarjeta"], ["otrofijo", "Otro gasto fijo"],
];
function nombreSitio(sitio) {
  const s = SITIOS.find(([v]) => v === sitio);
  if (s) return s[1];
  if (sitio.startsWith("fijo:")) return (Datos.fijosTodos.find((f) => `fijo:${f.id}` === sitio) || { nombre: "Gasto fijo" }).nombre;
  return sitio === "revisar" ? "Por revisar" : sitio;
}
function selectorSitio(mov) {
  const opcion = (v, t) => `<option value="${esc(v)}"${v === mov.sitio ? " selected" : ""}>${esc(t)}</option>`;
  const suelta = mov.sitio.startsWith("fijo:") && mov.sitio !== "fijo:dientes" ? opcion(mov.sitio, nombreSitio(mov.sitio)) : "";
  return `<select class="elegir-sitio" data-id="${esc(mov.id)}" aria-label="Dónde va ${esc(mov.concepto)}, ${Formato.euros2.format(mov.importe)}">
    ${opcion("revisar", mov.sitio === "revisar" ? "Elige…" : "Por revisar")}${suelta}
    <optgroup label="Día a día">${[...new Set([...Datos.CATEGORIAS, ...(Dinero.esDiaADia(mov.sitio) ? [mov.sitio] : [])])].map((c) => opcion(c, c)).join("")}</optgroup>
    <optgroup label="Otros sitios">${SITIOS.map(([v, t]) => opcion(v, t)).join("")}</optgroup>
  </select>`;
}
const conSigno = (n) => (n > 0 ? "+" : "") + Formato.euros2.format(n);

function filaBanco(x) {
  return `<li class="movimiento movimiento-banco">
      <span class="movimiento-texto"><span class="movimiento-concepto">${esc(x.concepto)}</span>
        <span class="movimiento-detalle">${Formato.fechaCorta.format(fechaDeClave(x.fecha))}${x.detalle ? ` · ${esc(x.detalle)}` : ""}</span></span>
      <span class="movimiento-importe${x.importe > 0 ? " entra" : ""}">${conSigno(x.importe)}</span>
      ${selectorSitio(x)}
    </li>`;
}

function bloqueRevisar(delMes) {
  const pendientes = delMes.filter((x) => x.sitio === "revisar");
  if (!pendientes.length) return "";
  const primeros = pendientes.slice(0, 4);
  const resto = pendientes.slice(4);
  return `<section class="revisar">
      <h3 class="subtitulo">Por revisar · ${pendientes.length}</h3>
      <p class="nota">No cuentan en nada hasta que elijas dónde van.</p>
      <ul class="movimientos">${primeros.map(filaBanco).join("")}</ul>
      ${resto.length ? `<details class="anadir" data-abrir="revisar"><summary>Ver ${resto.length === 1 ? "1 más" : `los otros ${resto.length}`}</summary>
        <ul class="movimientos">${resto.map(filaBanco).join("")}</ul></details>` : ""}
    </section>`;
}

function bloqueCobros() {
  if (!Datos.fijos.length) return "";
  const cobros = Dinero.proximosCobros(HOY, 31);
  const puntuales = Datos.puntuales.filter((p) => p.fecha >= CLAVE_HOY && fechaDeClave(p.fecha) <= Datos.sumarDias(HOY, 45));
  const fila = (x) => `<li><span class="cobro-dia">${esc(Formato.mesCorto.format(x.fecha))}</span>
      <span class="movimiento-texto"><span>${esc(x.nombre)}</span>
        ${x.cargo ? `<span class="movimiento-detalle">el banco te quitará ${Formato.euros2.format(x.cargo)}</span>` : x.nota ? `<span class="movimiento-detalle">${esc(x.nota)}</span>` : ""}</span>
      <span class="movimiento-importe">${Formato.euros2.format(x.importe)}</span></li>`;
  const sinDia = Datos.fijos.filter((x) => !x.dia);
  return `<section>
      <h3 class="subtitulo">Próximos cobros</h3>
      <ul class="cobros">${cobros.slice(0, 5).map(fila).join("")}</ul>
      ${cobros.length > 5 || sinDia.length ? `<details class="anadir" data-abrir="cobros"><summary>Ver todos</summary>
        <ul class="cobros">${cobros.slice(5).map(fila).join("")}
        ${sinDia.map((x) => `<li><span class="cobro-dia">–</span><span class="movimiento-texto"><span>${esc(x.nombre)}</span><span class="movimiento-detalle">${esc(x.nota || "")}</span></span><span class="movimiento-importe">${Formato.euros2.format(x.importe)}</span></li>`).join("")}</ul></details>` : ""}
      ${puntuales.map((p) => `<p class="nota"><strong>${esc(p.nombre)}</strong>: ${Formato.fechaCorta.format(fechaDeClave(p.fecha))}</p>`).join("")}
      <p class="nota">Tus gastos fijos: <strong>${Formato.euros2.format(Dinero.totalFijos())}</strong> al mes.</p>
    </section>`;
}

// Cómo acabaría el mes. Los fijos cuentan una vez, con tu parte, estén ya cobrados o no.
function bloquePrevision() {
  if (!Datos.nomina) return "";
  const mes = Datos.limitesDesde && mesDe(HOY) < Datos.limitesDesde ? Datos.limitesDesde : mesDe(HOY);
  const nomina = Dinero.nominaDe(mes);
  const { total, dia, dias, actual } = resumenDinero(mes);
  // Con pocos días apuntados el ritmo engaña: hasta el día 10 se usa tu límite.
  const alRitmo = actual && dia >= 10 && total > 0;
  const diaADia = alRitmo ? Math.max(total, (total / dia) * dias) : Math.max(total, Datos.presupuesto);
  const queda = nomina.importe - Dinero.totalFijos() - diaADia - Datos.inversion;
  const linea = (t, v) => `<li><span>${t}</span><span>${v}</span></li>`;
  const e = (v) => Formato.euros.format(v);
  return `<section>
      <h3 class="subtitulo">Previsión de ${Formato.mes.format(fechaDeClave(`${mes}-01`))}</h3>
      <ul class="cuentas">
        ${linea(nomina.real ? "Nómina" : "Nómina prevista", e(nomina.importe))}
        ${linea("Gastos fijos", e(-Dinero.totalFijos()))}
        ${linea(alRitmo ? "Día a día, a este ritmo" : "Día a día, con tu límite", e(-diaADia))}
        ${linea("Inversión", e(-Datos.inversion))}
        <li class="total"><span>${queda >= 0 ? "Te quedaría" : "Te faltaría"}</span><span>${e(Math.abs(queda))}</span></li>
      </ul>
      <p class="nota">${queda >= 0 ? "Para la tarjeta y para ahorrar." : "Con estas cuentas no llegas: recorta en el día a día."}</p>
    </section>`;
}

function bloqueDeudas() {
  const fila = (x, debes) => {
    const s = saldoDe(x);
    const hecho = Math.max(0, Math.min(1, 1 - s.valor / x.total));
    return `<div class="deuda">
        <div class="objetivo-cabeza"><span class="objetivo-nombre">${esc(x.nombre)}</span><span class="deuda-valor">${Formato.euros.format(s.valor)}</span></div>
        <div class="barra barra-objetivo"><span style="width:${hecho * 100}%"></span></div>
        <div class="objetivo-detalle">${s.valor === 0 ? (debes ? "¡Liquidada!" : "¡Te lo han devuelto todo!")
          : `${debes ? "Pagado" : "Devuelto"} ${Formato.euros.format(Math.max(0, x.total - s.valor))} de ${Formato.euros.format(x.total)}`} · ${s.fuente ? `según ${esc(s.fuente)}, ` : ""}${Formato.fechaCorta.format(fechaDeClave(s.fecha))}</div>
        <details class="anadir editar"><summary>Actualizar</summary>
          <form class="form-suelto form-saldo" data-id="${x.id}" novalidate>
            <label class="campo"><span>${debes ? "Lo que debes hoy" : "Lo que te deben hoy"}</span><input name="valor" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>
            ${ERROR}<button type="submit" class="boton">Guardar</button></form></details>
      </div>`;
  };
  return `${Datos.deudas.length ? `<section><h3 class="subtitulo">Lo que debes</h3>${Datos.deudas.map((x) => fila(x, true)).join("")}</section>` : ""}
    ${Datos.meDeben.length ? `<section><h3 class="subtitulo">Lo que te deben</h3>${Datos.meDeben.map((x) => fila(x, false)).join("")}</section>` : ""}`;
}

/* ---------- Importar extracto: primero se enseña, luego se guarda ---------- */
let extracto = null; // { archivo, comparado } · { error } · { hecho, antes }

function bloqueExtracto() {
  if (!extracto) return "";
  const corta = (k) => Formato.fechaCorta.format(fechaDeClave(k));
  const cerrar = (t) => `<button type="button" class="boton-suave" data-accion="extracto-cerrar">${t}</button>`;
  if (extracto.error) {
    return `<section class="extracto" role="alert"><h3 class="subtitulo">No he podido importarlo</h3>
      <p>${esc(extracto.error)}</p><p class="nota">No se ha cambiado nada.</p>
      <div class="extracto-botones"><button type="button" class="boton" data-accion="extracto">Elegir otro archivo</button>${cerrar("Cerrar")}</div></section>`;
  }
  if (extracto.hecho) {
    return `<section class="extracto" role="status"><p><strong>${esc(extracto.hecho)}</strong></p>
      <div class="extracto-botones">${cerrar("Vale")}<button type="button" class="boton-suave" data-accion="extracto-deshacer">Deshacer</button></div></section>`;
  }
  const { archivo, comparado } = extracto;
  const { nuevos, repetidos, dudosos, dobles } = comparado;
  const cuantos = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
  const linea = (x) => `${corta(x.fecha)} · ${esc(x.concepto)}${x.detalle ? ` · ${esc(x.detalle)}` : ""} · ${conSigno(x.importe)}`;
  const avisos = [];
  const antes = Dinero.hasta;
  if (antes && archivo.desde > Datos.clave(Datos.sumarDias(fechaDeClave(antes), 1))) {
    avisos.push(`Tus movimientos llegaban hasta el ${corta(antes)} y este archivo empieza el ${corta(archivo.desde)}. Si hubo algo entre medias, descárgalo desde el ${corta(antes)}: lo repetido no se duplica.`);
  }
  if (archivo.cuadra === false) avisos.push("El saldo no encaja de una fila a otra: puede que al archivo le falten movimientos.");
  if (archivo.ilegibles.length) avisos.push(`No he podido leer ${cuantos(archivo.ilegibles.length, "fila", "filas")} y no ${archivo.ilegibles.length === 1 ? "se añadirá" : "se añadirán"}: ${archivo.ilegibles.slice(0, 3).map((t) => `«${esc(t)}»`).join(", ")}${archivo.ilegibles.length > 3 ? "…" : ""}`);
  const nada = !nuevos.length && !dudosos.length;
  return `<section class="extracto">
      <h3 class="subtitulo">Extracto del ${corta(archivo.desde)} al ${corta(archivo.hasta)}</h3>
      <p>${nada ? "<strong>No hay nada nuevo:</strong> ya tenías todos estos movimientos."
        : `<strong>${cuantos(nuevos.length, "movimiento nuevo", "movimientos nuevos")}</strong>${repetidos ? ` · ${cuantos(repetidos, "ya lo tenías", "ya los tenías")}` : ""}${archivo.cuadra ? " · cuadra con el saldo" : ""}`}</p>
      ${avisos.map((t) => `<p class="extracto-aviso">${t}</p>`).join("")}
      <form id="form-extracto" novalidate>
        ${dudosos.length ? `<h4>¿Son distintos? Marca solo los que sean otro movimiento</h4>
          ${dudosos.map(({ nuevo, otro }, i) => `<label class="casilla"><input type="checkbox" name="dudoso" value="${i}"><span>${linea(nuevo)}<small>Se parece a: ${linea(otro)}</small></span></label>`).join("")}` : ""}
        ${dobles.length ? `<h4>Ya los habías apuntado a mano. Si es el mismo, déjalo marcado y se cuenta una vez</h4>
          ${dobles.map(({ nuevo, gasto }, i) => `<label class="casilla"><input type="checkbox" name="doble" value="${i}" checked><span>${linea(nuevo)}<small>Tú apuntaste: ${corta(gasto.fecha)} · ${esc(gasto.concepto)} · ${esc(gasto.categoria)}</small></span></label>`).join("")}` : ""}
        ${nuevos.length ? `<details class="anadir"><summary>Ver los nuevos</summary><ul class="extracto-lista">${nuevos.map((x) => `<li>${linea(x)}</li>`).join("")}</ul></details>` : ""}
        <div class="extracto-botones">${nada ? "" : `<button type="submit" class="boton">Añadir al panel</button>`}${cerrar(nada ? "Cerrar" : "Cancelar")}</div>
      </form>
    </section>`;
}

const LO_DEL_EXTRACTO = { cuenta: null, movimientos: { hasta: null, lista: [] }, gastos: [], clasificados: {} };

async function abrirExtracto(fichero) {
  try {
    const archivo = Extracto.leer(await fichero.arrayBuffer());
    extracto = { archivo, comparado: Extracto.comparar(archivo, Dinero.movimientos, Almacen.leer("gastos", [])) };
  } catch (e) {
    extracto = { error: e.message };
  }
  repintar("dinero");
  document.querySelector(".extracto").scrollIntoView({ block: "center" });
}

function guardarExtracto(form) {
  const marcados = (nombre) => [...form.querySelectorAll(`[name=${nombre}]:checked`)].map((c) => Number(c.value));
  const { archivo, comparado } = extracto;
  const entran = [...comparado.nuevos, ...marcados("dudoso").map((i) => comparado.dudosos[i].nuevo)];
  const antes = Object.fromEntries(Object.entries(LO_DEL_EXTRACTO).map(([k, v]) => [k, Almacen.leer(k, v)]));
  const saldoAntes = Cuenta.hay ? Cuenta.saldo() : 0;
  const listos = Dinero.anadir(entran, archivo.hasta);
  if (!listos) {
    extracto = { error: "El navegador no me deja guardar más datos. Exporta una copia y dímelo." };
    return repintar("dinero");
  }
  // Los que ya habías apuntado: se queda el del banco, con la categoría que elegiste tú.
  const elegidos = { ...antes.clasificados };
  const fuera = new Set();
  marcados("doble").map((i) => comparado.dobles[i]).forEach(({ nuevo, gasto }) => {
    fuera.add(gasto.id);
    elegidos[listos[entran.indexOf(nuevo)].id] = gasto.categoria;
  });
  Almacen.guardar("clasificados", elegidos);
  Almacen.guardar("gastos", antes.gastos.filter((g) => !fuera.has(g.id)));
  const conSaldo = Cuenta.trasImportar(archivo, saldoAntes);
  const antiguos = listos.filter((x) => !Dinero.cuenta(x)).length;
  const revisar = listos.filter((x) => Dinero.cuenta(x) && Dinero.sitioDe(x) === "revisar").length;
  extracto = { antes, hecho: `${listos.length === 1 ? "Añadido 1 movimiento" : `Añadidos ${listos.length} movimientos`}.${revisar ? ` ${revisar === 1 ? "Queda 1" : `Quedan ${revisar}`} por revisar.` : " Todos tienen ya su categoría."}${antiguos ? ` ${antiguos === 1 ? "1 es" : `${antiguos} son`} de antes del ${Formato.fechaCorta.format(fechaDeClave(Datos.gastosDesde))} y no ${antiguos === 1 ? "suma" : "suman"}.` : ""}${conSaldo ? ` Saldo al día: ${Formato.euros2.format(Cuenta.saldo())}.` : ""}` };
  mesVisto = null;
  repintar("dinero", "numeros", "datos");
}

function tarjetaDinero() {
  const mes = mesVisto || mesDe(HOY);
  const { gastos, total, dias, dia, ritmo, actual, conLimite } = resumenDinero(mes);
  const delMes = Dinero.delMes(mes);
  const pres = Datos.presupuesto;
  const restante = pres - Math.round(total);
  const diasQuedan = dias - dia + 1;
  const diferencia = total - ritmo;
  const nombreMes = Formato.mes.format(fechaDeClave(`${mes}-01`));

  // Lo acumulado día a día, para el gráfico.
  const porDia = Array(dia).fill(0);
  gastos.forEach((g) => { if (g.fecha.getDate() <= dia) porDia[g.fecha.getDate() - 1] += g.importe; });
  const acumulado = [];
  porDia.reduce((s, v, i) => (acumulado[i] = s + v), 0);

  const categorias = porCategorias(gastos);
  const maxCat = Math.max(1, ...categorias.map(([, v]) => v));
  const filaCategoria = ([c, v]) => {
    const limite = Datos.limites[c];
    const pct = Math.max(0, Math.min(1, v / (limite || maxCat)));
    const estado = !limite || !conLimite ? "" : v > limite ? " pasado" : v >= limite * 0.8 ? " cerca" : "";
    return `<li class="${estado}"><span class="categoria-nombre">${esc(c)}</span>
        <span class="barra"><span style="width:${pct * 100}%"></span></span>
        <span class="categoria-importe">${Formato.euros.format(v)}${limite ? `<small> de ${Formato.euros.format(limite)}</small>` : ""}</span></li>`;
  };

  // Meses con movimientos, para ir hacia atrás.
  const meses = [...new Set([...[...Dinero.movimientos, ...Almacen.leer("gastos", [])].filter(Dinero.cuenta).map((x) => x.fecha.slice(0, 7)), mesDe(HOY)])].sort();
  const pos = meses.indexOf(mes);
  const flecha = (i, texto, signo) => `<button type="button" class="mini" data-accion="mes" data-id="${meses[i] || ""}" aria-label="${texto}" title="${texto}" ${meses[i] ? "" : "disabled"}>${signo}</button>`;
  const nav = meses.length > 1 ? `<div class="meses-nav">${flecha(pos - 1, "Mes anterior", "‹")}<strong>${mayuscula(nombreMes)} ${mes.slice(0, 4)}</strong>${flecha(pos + 1, "Mes siguiente", "›")}</div>` : "";

  const filaMia = (g) => `
    <li class="movimiento">
      <span class="movimiento-texto">
        <span class="movimiento-concepto">${esc(g.concepto)}</span>
        <span class="movimiento-detalle">${Formato.fechaCorta.format(g.fecha)} · ${esc(g.categoria)}</span>
      </span>
      <span class="movimiento-importe">${delMes.length ? conSigno(-g.importe) : Formato.euros2.format(g.importe)}</span>
      ${g.mio ? botonBorrar("borrar-gasto", g.id, g.concepto) : `<span class="mini-hueco"></span>`}
    </li>`;
  const filaResumen = (x) => `
    <li class="movimiento">
      <span class="movimiento-texto"><span class="movimiento-concepto">${esc(x.concepto)}</span>
        <span class="movimiento-detalle">${Formato.fechaCorta.format(x.fecha)}${x.detalle ? ` · ${esc(x.detalle)}` : ""} · ${esc(nombreSitio(x.sitio))}</span></span>
      <span class="movimiento-importe${x.importe > 0 ? " entra" : ""}">${conSigno(x.importe)}</span><span class="mini-hueco"></span></li>`;
  const todos = ordenar([...delMes.map((x) => ({ ...x, fecha: fechaDeClave(x.fecha), html: 1 })), ...gastos.filter((g) => !g.banco)]);
  const { hasta } = Dinero;

  const frase = !conLimite ? `Tus límites empiezan en ${Formato.mes.format(fechaDeClave(`${Datos.limitesDesde}-01`))}: ${Formato.euros.format(pres)} al mes. ${restante >= 0 ? `Este mes estarías ${Formato.euros.format(restante)} por debajo.` : `Este mes estarías <strong>${Formato.euros.format(-restante)}</strong> por encima.`}`
    : restante < 0 ? `Te has pasado <strong>${Formato.euros.format(-restante)}</strong> del presupuesto.`
    : actual ? `Te quedan <strong>${Formato.euros.format(restante)}</strong> para ${diasQuedan === 1 ? "hoy" : `${diasQuedan} días`}: unos ${Formato.euros.format(restante / diasQuedan)} al día.`
    : `Te sobraron <strong>${Formato.euros.format(restante)}</strong>.`;
  const completa = !!Datos.fijosTodos?.length;

  return {
    cuerpo: `
      ${completa ? bloqueExtracto() : ""}
      <div class="dinero${completa ? " completa" : ""}">
        <div class="dinero-resumen">
          ${nav}
          <div class="dinero-cifra">
            <span class="cifra grande">${Formato.euros.format(total)}</span>
            <span class="suave">${completa ? "en el día a día, sin los fijos" : `gastado en ${nombreMes} de ${Formato.euros.format(pres)}`}</span>
          </div>
          <div class="barra barra-dinero"><span class="${conLimite && total > pres ? "pasado" : ""}" style="width:${pres ? Math.max(0, Math.min(100, (total / pres) * 100)) : 0}%"></span>${actual && conLimite ? `<i class="ritmo" style="left:${(dia / dias) * 100}%"></i>` : ""}</div>
          ${gastos.length ? `
          <p class="dinero-frase">${frase}</p>
          <div class="grafico">
            ${Graficos.acumulado(acumulado, { dias, total: pres, etiqueta: `Gasto acumulado de ${nombreMes}` })}
            <div class="eje"><span>1 de ${nombreMes}</span><span>${dias} de ${nombreMes}</span></div>
            <div class="leyenda"><span><i class="l-linea"></i>Lo gastado</span><span><i class="l-puntos"></i>Ritmo para no pasarte</span></div>
          </div>` : `<p class="vacio">Aún no hay gastos del día a día en ${nombreMes}. ${conLimite ? `Tienes ${Formato.euros.format(pres)} para todo el mes.` : `Tus límites empiezan en ${Formato.mes.format(fechaDeClave(`${Datos.limitesDesde}-01`))}: ${Formato.euros.format(pres)} al mes.`}</p>`}
          ${categorias.length ? `<ul class="categorias">${categorias.map(filaCategoria).join("")}</ul>` : ""}
          ${bloqueCategorias()}
          ${Dinero.hayBanco ? `<p class="nota">${hasta ? `Movimientos del banco hasta el ${Formato.fechaCorta.format(fechaDeClave(hasta))}. Lo de después, solo si lo apuntas tú.` : `Tus gastos cuentan desde el ${Formato.fechaCorta.format(fechaDeClave(Datos.gastosDesde))}. Apúntalos aquí abajo o importa el extracto.`}</p>
          <button type="button" class="boton-suave" data-accion="extracto">${icono("mas")} Importar extracto</button>` : ""}
          <form class="form-gasto" id="form-gasto" novalidate>
            <h3 class="subtitulo">Añadir un gasto</h3>
            <label class="campo"><span>Concepto</span><input name="concepto" maxlength="60" placeholder="Ej.: café" autocomplete="off"></label>
            <div class="fila-campos">
              <label class="campo"><span>Importe</span><input name="importe" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>
              <label class="campo"><span>Categoría</span><select name="categoria">${Datos.CATEGORIAS.map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
            </div>
            ${ERROR}
            <button type="submit" class="boton">Añadir gasto</button>
          </form>
        </div>
        <div class="dinero-lado">
          ${bloqueRevisar(delMes)}
          ${todos.length ? `<h3 class="subtitulo">Últimos movimientos</h3>
          <ul class="movimientos">${todos.slice(0, 5).map((x) => (x.html ? filaResumen(x) : filaMia(x))).join("")}</ul>` : completa ? `<h3 class="subtitulo">Últimos movimientos</h3><p class="vacio">Aquí irá saliendo cada gasto que apuntes.</p>` : ""}
          ${delMes.length ? `<details class="anadir" data-abrir="todos"><summary>Ver y corregir los ${delMes.length} del banco</summary>
            <ul class="movimientos lista-larga">${delMes.map(filaBanco).join("")}</ul></details>` : ""}
        </div>
        ${completa ? `<div class="dinero-futuro">${Cuenta.hay ? "" : bloqueCobros() + bloquePrevision()}${bloqueDeudas()}</div>` : ""}
      </div>`,
    alerta: conLimite && gastos.length > 0 && diferencia > pres * 0.02,
    pastilla: !gastos.length || !conLimite ? "" : !actual ? (restante < 0 ? `${Formato.euros.format(-restante)} de más` : "Dentro del límite")
      : diferencia > pres * 0.02 ? `${Formato.euros.format(diferencia)} sobre el ritmo`
      : diferencia < -pres * 0.02 ? `${Formato.euros.format(-diferencia)} bajo el ritmo` : "Al ritmo",
  };
}

function tarjetaSalud() {
  const e = estadoHoy();
  const noches = [];
  for (let i = 6; i >= 0; i--) noches.push(Datos.sumarDias(HOY, -i));
  const horas = noches.map(suenoEn);
  const conDato = horas.filter((h) => h !== null);
  const semana = entrenosDeLaSemana();
  const { min, max } = Datos.metaSueno;

  const describir = ({ tipo, minutos: duracion, km, mio }) => mio ? "Entreno hecho"
    : `${tipo}${km ? ` · ${Formato.decimal.format(km)} km` : ""}${duracion ? ` · ${duracion} min` : ""}`;
  const yaConsta = !!(entrenoEn(HOY) || {}).solo;

  return {
    cuerpo: `
      <div class="salud">
        <div>
          <h3 class="subtitulo">Sueño · últimas 7 noches</h3>
          ${conDato.length ? `
          <div class="grafico-sueno">
            ${Graficos.barras(horas, { max: Math.max(10, ...conDato), meta: min, etiqueta: "Horas de sueño de las últimas 7 noches" })}
            <div class="etiquetas-barras">${noches.map((f, i) => `<span${i === 6 ? ' class="hoy"' : ""}>${horas[i] === null ? "–" : Formato.decimal.format(horas[i])}<b>${LETRAS_SEMANA[(f.getDay() + 6) % 7]}</b></span>`).join("")}</div>
          </div>
          <p class="nota">Media: <strong>${Formato.decimal.format(media(conDato))} h</strong> · la raya marca ${min} h</p>`
          : `<p class="vacio">Apunta cuánto has dormido y aquí irás viendo tus noches. Tu objetivo: entre ${min} y ${max} horas.</p>`}
          <details class="anadir" ${suenoEn(HOY) === null && !Almacen.verEjemplos ? "open" : ""}>
            <summary>${icono("mas")} Apuntar sueño y pasos de hoy</summary>
            <form class="form-suelto" id="form-noche" novalidate>
              <div class="fila-dos">
                <label class="campo"><span>Horas dormidas</span><input name="sueno" inputmode="text" placeholder="Ej.: 7:30" value="${e.sueno === null ? "" : Formato.numero2.format(e.sueno)}" autocomplete="off"></label>
                <label class="campo"><span>Pasos</span><input name="pasos" inputmode="numeric" placeholder="Ej.: 12.000" value="${e.pasos === null ? "" : Formato.numero.format(e.pasos)}" autocomplete="off"></label>
              </div>
              ${Datos.garmin && Datos.sueno(HOY) !== null ? `<p class="nota">El sueño de hoy ya viene de tu Garmin, y es el que cuenta.</p>` : ""}
              ${ERROR}
              <button type="submit" class="boton">Guardar</button>
            </form>
          </details>
        </div>
        <div>
          <h3 class="subtitulo">Entrenos de esta semana</h3>
          ${semana.length ? `<ul class="entrenos">${semana.map(({ f, en }) => `
            <li><span class="entreno-dia">${mayuscula(Formato.diaSemanaCorto.format(f).replace(".", ""))}</span>${describir(en)}</li>`).join("")}</ul>`
            : `<p class="vacio">Aún ninguno esta semana.</p>`}
          ${yaConsta ? "" : `<button type="button" class="tarea interruptor${e.entreno ? " hecha" : ""}" data-accion="entreno" aria-pressed="${e.entreno}">
            <span class="caja">${icono("check")}</span><span class="tarea-texto">He entrenado hoy</span>
          </button>`}
        </div>
      </div>`,
    pastilla: semana.length ? `${semana.length} ${semana.length === 1 ? "entreno" : "entrenos"} esta semana` : "",
  };
}

const CARAS = [
  { v: 1, cara: "😣", nombre: "Muy mal" },
  { v: 2, cara: "😕", nombre: "Regular" },
  { v: 3, cara: "😐", nombre: "Normal" },
  { v: 4, cara: "🙂", nombre: "Bien" },
  { v: 5, cara: "😄", nombre: "Genial" },
];

function tarjetaAnimo() {
  const hoy = estadoHoy().animo;
  const elegida = CARAS.find((c) => c.v === hoy);
  const dias = [];
  for (let i = 13; i >= 0; i--) dias.push(Datos.sumarDias(HOY, -i));
  const valores = dias.map((f) => animoEn(f));
  const conValor = valores.filter(Boolean);
  return {
    cuerpo: `
      <p class="pregunta">¿Cómo estás hoy?</p>
      <div class="caras" role="group" aria-label="Cómo estás hoy">
        ${CARAS.map((c) => `<button type="button" class="cara${c.v === hoy ? " elegida" : ""}" data-accion="animo" data-v="${c.v}"
          aria-pressed="${c.v === hoy}" aria-label="${c.nombre}" title="${c.nombre}">${c.cara}</button>`).join("")}
      </div>
      <p class="animo-hoy">${elegida ? `Hoy: <strong>${elegida.nombre}</strong>` : "Toca una cara"}</p>
      <div class="animo-historia" aria-label="Ánimo de los últimos 14 días">
        ${dias.map((f, i) => `<span class="dia-animo a${valores[i] || 0}" title="${mayuscula(Formato.fecha.format(f))}: ${valores[i] ? CARAS[valores[i] - 1].nombre : "sin marcar"}"></span>`).join("")}
      </div>
      <p class="nota">Últimos 14 días${conValor.length ? ` · media ${Formato.decimal.format(media(conValor))} de 5` : ": se irán llenando de color"}</p>`,
    pastilla: elegida ? elegida.nombre : "",
  };
}

function tarjetaLectura() {
  const l = libroActual();
  if (!l) {
    return {
      cuerpo: `
        <p class="vacio">Ahora no estás leyendo ningún libro.</p>
        <details class="anadir">
          <summary>${icono("mas")} Empezar un libro</summary>
          <form class="form-suelto" id="form-libro" novalidate>
            <label class="campo"><span>Título</span><input name="titulo" maxlength="100" autocomplete="off"></label>
            <label class="campo"><span>Autor (opcional)</span><input name="autor" maxlength="80" autocomplete="off"></label>
            <label class="campo"><span>Páginas que tiene</span><input name="paginas" inputmode="numeric" autocomplete="off"></label>
            ${ERROR}
            <button type="submit" class="boton">Empezar</button>
          </form>
        </details>`,
      pastilla: "",
    };
  }
  const leidas = Math.min(l.paginas, l.leidas);
  const pct = leidas / l.paginas;
  const quedan = l.paginas - leidas;
  return {
    cuerpo: `
      <div class="libro-actual">
        <span class="portada" aria-hidden="true"></span>
        <span>
          <span class="libro-titulo">${esc(l.titulo)}</span>
          <span class="libro-autor">${esc(l.autor)}</span>
        </span>
      </div>
      <div class="barra barra-lectura"><span style="width:${pct * 100}%"></span></div>
      <p class="nota">${Formato.numero.format(leidas)} de ${Formato.numero.format(l.paginas)} páginas
        ${quedan && l.paginasAlDia ? `<br>A ${l.paginasAlDia} páginas al día, lo acabas en unos ${Math.ceil(quedan / l.paginasAlDia)} días.` : ""}</p>
      <button type="button" class="boton-suave" data-accion="paginas" ${quedan ? "" : "disabled"}>${icono("mas")} 10 páginas</button>
      <details class="anadir">
        <summary>Cambiar la página</summary>
        <form class="form-suelto" id="form-paginas" novalidate>
          <label class="campo"><span>Voy por la página</span><input name="leidas" inputmode="numeric" value="${leidas}" autocomplete="off"></label>
          ${ERROR}
          <button type="submit" class="boton">Guardar</button>
        </form>
      </details>
      <details class="anadir" ${quedan ? "" : "open"}>
        <summary>Lo he terminado</summary>
        <form class="form-suelto" id="form-terminado" novalidate>
          <label class="campo"><span>Tu nota</span><select name="nota"><option value="5">5 · Me ha encantado</option><option value="4">4 · Muy bueno</option><option value="3" selected>3 · Bien</option><option value="2">2 · Regular</option><option value="1">1 · No me ha gustado</option></select></label>
          <button type="submit" class="boton">Pasar a leídos</button>
        </form>
      </details>`,
    pastilla: Formato.porcentaje.format(pct),
  };
}

let avisoDiario = false;
function tarjetaDiario() {
  const texto = estadoHoy().diario;
  const anteriores = [];
  for (let i = 1; i <= 60 && anteriores.length < 3; i++) {
    const f = Datos.sumarDias(HOY, -i);
    const linea = diarioEn(f);
    if (linea) anteriores.push({ f, linea });
  }
  return {
    cuerpo: `
      <form class="form-diario" id="form-diario">
        <label class="campo" for="diario-texto"><span>Una línea sobre hoy</span></label>
        <div class="fila-diario">
          <textarea id="diario-texto" name="texto" maxlength="200" rows="1" placeholder="¿Qué tal ha ido el día?">${esc(texto)}</textarea>
          <button type="submit" class="boton">Guardar</button>
        </div>
        <p class="guardado" role="status">${avisoDiario ? `${icono("check")} Guardado` : ""}</p>
      </form>
      ${anteriores.length ? `<ul class="entradas">
        ${anteriores.map(({ f, linea }) => `<li><span class="entrada-fecha">${mayuscula(Formato.fecha.format(f))}</span><span class="entrada-texto">${esc(linea)}</span></li>`).join("")}
      </ul>` : `<p class="vacio">Mañana verás aquí lo que escribas hoy.</p>`}`,
    pastilla: texto ? "Escrito hoy" : "",
  };
}

function tarjetaLibros() {
  const leidos = librosLeidos();
  const anio = HOY.getFullYear();
  const meta = Datos.metaLibros;
  if (!leidos.length && !meta) {
    return { cuerpo: `<p class="vacio">Aún no has apuntado ningún libro terminado en ${anio}. El primero aparecerá en esta estantería.</p>`, pastilla: "" };
  }
  const alturas = [92, 78, 100, 85, 70, 95, 82, 88];
  const lomos = Array.from({ length: Math.max(meta || 0, leidos.length) }, (_, i) => {
    const l = leidos[i];
    return `<span class="lomo${l ? " leido" : ""}" style="height:${alturas[i % alturas.length]}%"
      ${l ? `title="${esc(l.titulo)}${l.autor ? ` · ${esc(l.autor)}` : ""}"` : ""}></span>`;
  }).join("");
  const ultimos = leidos.slice(-4).reverse();
  const faltan = (meta || 0) - leidos.length;
  const cuantos = leidos.length === 1 ? "1 libro" : `${leidos.length} libros`;
  return {
    cuerpo: `
      <div class="estante" role="img" aria-label="${cuantos} leídos en ${anio}">${lomos}</div>
      <p class="nota">${!meta ? `${cuantos} en ${anio}` : faltan > 0 ? `${leidos.length} de ${meta} · te ${faltan === 1 ? "falta 1" : `faltan ${faltan}`}` : `¡${meta} libros! Objetivo cumplido.`}</p>
      ${ultimos.length ? `<h3 class="subtitulo">Los últimos que has terminado</h3>
      <ul class="lista-libros">
        ${ultimos.map((l) => `<li><span class="lista-libro-titulo">${esc(l.titulo)}</span><span class="lista-libro-detalle">${[l.autor && esc(l.autor), l.nota && `${l.nota} de 5`, Formato.mes.format(fechaDeClave(l.fecha))].filter(Boolean).join(" · ")}</span></li>`).join("")}
      </ul>` : ""}`,
    pastilla: meta ? `${leidos.length} de ${meta}` : cuantos,
  };
}

const PINTORES = {
  agenda: tarjetaAgenda, cuenta: tarjetaCuenta, reto: tarjetaReto, horario: tarjetaHorario, cuadricula: tarjetaCuadricula, areas: tarjetaAreas, tres: tarjetaTres, numeros: tarjetaNumeros, habitos: tarjetaHabitos, entreno: tarjetaEntreno, repaso: tarjetaRepaso,
  objetivos: tarjetaObjetivos, dinero: tarjetaDinero, datos: tarjetaDatos, salud: tarjetaSalud,
  animo: tarjetaAnimo, lectura: tarjetaLectura, diario: tarjetaDiario, libros: tarjetaLibros,
};

/* ---------- Barra de arriba ---------- */
function pintarSuperior() {
  document.getElementById("menu").innerHTML = PANTALLAS.map((p) =>
    `<a href="#/${p.id}" data-pantalla="${p.id}">${icono(p.icono)}<span>${p.nombre}</span></a>`).join("");
  pintarAvisoRepaso();

  const dia = diaDelAnio(HOY);
  const total = diasDelAnio(HOY.getFullYear());
  const quedan = total - dia;
  document.getElementById("anio-pct").textContent = `${Formato.porcentaje.format(dia / total)} del ${HOY.getFullYear()}`;
  document.getElementById("anio-detalle").textContent =
    `Día ${dia} · ${quedan === 1 ? "queda 1 día" : `quedan ${quedan} días`}`;
  document.getElementById("anio-barra").style.width = `${(dia / total) * 100}%`;

  pintarBotonTema();
  document.getElementById("boton-tema").addEventListener("click", () => {
    Almacen.cambiarTema();
    pintarBotonTema();
  });
}

function pintarBotonTema() {
  const oscuro = Almacen.temaActual() === "oscuro";
  const boton = document.getElementById("boton-tema");
  boton.innerHTML = icono(oscuro ? "sol" : "luna");
  boton.title = oscuro ? "Pasar a modo claro" : "Pasar a modo oscuro";
}

// Un puntito en «Semana» cuando toca hacer el repaso.
function pintarAvisoRepaso() {
  const enlace = document.querySelector('.menu [data-pantalla="semana"]');
  const toca = repasoPendiente();
  enlace.classList.toggle("con-aviso", toca);
  if (toca) enlace.title = "Toca el repaso de la semana"; else enlace.removeAttribute("title");
}

/* ---------- Cambiar de pantalla ----------
   La dirección acaba en «#/dinero», así funcionan recargar y el botón de volver.
   Todas las tarjetas siguen en la página: solo se ven las de la pantalla elegida. */
function pantallaActual() {
  const id = location.hash.replace("#/", "");
  return PANTALLAS.find((p) => p.id === id) || PANTALLAS[0];
}

function mostrarPantalla() {
  const p = pantallaActual();
  document.querySelectorAll(".menu a").forEach((a) => {
    const activa = a.dataset.pantalla === p.id;
    a.classList.toggle("activo", activa);
    if (activa) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  TARJETAS.forEach((t) => document.getElementById(t.id).classList.toggle("en-otra", t.pantalla !== p.id));
  const hoy = p.id === "hoy";
  document.getElementById("cabecera-hoy").hidden = !hoy;
  document.getElementById("cabecera-pantalla").hidden = hoy;
  document.getElementById("titulo-pantalla").textContent = p.nombre;
  ajustarAltura(document.getElementById("diario-texto"));
  window.scrollTo({ top: 0, behavior: "instant" });
}

function irA(pantalla) {
  if (pantallaActual().id === pantalla) return;
  history.pushState(null, "", `#/${pantalla}`);
  mostrarPantalla();
}

/* ---------- Cabecera ---------- */
function pintarCabecera() {
  const fecha = mayuscula(Formato.fecha.format(HOY));
  ["fecha", "fecha-pantalla"].forEach((id) => { document.getElementById(id).textContent = `${fecha} · semana ${semanaDelAnio(HOY)}`; });

  const nombre = esc(Datos.perfil.nombre);
  document.getElementById("saludo").innerHTML =
    `${saludoSegunHora(new Date().getHours())}${nombre ? `, <em>${nombre}</em>` : ""}`;
  pintarFoco();
}

function pintarFoco(editando = false) {
  const caja = document.getElementById("foco");
  if (Datos.faltan) {
    caja.innerHTML = `Aquí aún no están tus datos. Trae la copia que hiciste con «Exportar copia» en el otro aparato.
      <br><button type="button" class="boton traer-copia" id="traer-copia">Importar copia</button>`;
    return;
  }
  const foco = Almacen.leer("foco") || Datos.foco || { texto: "" };
  caja.innerHTML = editando ? `
    <form class="form-foco" id="form-foco">
      <input name="texto" maxlength="120" aria-label="Foco de la semana" value="${esc(foco.texto)}" placeholder="¿En qué te centras esta semana?" autocomplete="off">
      <button type="submit" class="boton">Guardar</button>
    </form>` : `
    Foco de la semana: <strong>${esc(foco.texto || "sin elegir")}</strong>
    <button type="button" class="enlace" id="cambiar-foco">Cambiar</button>`;
  if (editando) caja.querySelector("input").focus();
}

function escucharFoco() {
  const caja = document.getElementById("foco");
  caja.addEventListener("click", (ev) => { if (ev.target.id === "cambiar-foco") pintarFoco(true);
    if (ev.target.id === "traer-copia") document.getElementById("importar").click();
  });
  caja.addEventListener("submit", (ev) => {
    ev.preventDefault();
    Almacen.guardar("foco", { texto: ev.target.texto.value.trim(), fecha: CLAVE_HOY });
    pintarFoco();
  });
}

function fraseTuDia(pct) {
  if (pct === 0) return "Empieza por una";
  if (pct < 0.4) return "En marcha";
  if (pct < 0.8) return "Vas bien";
  if (pct < 1) return "Ya casi";
  return "Día redondo";
}

// Tu día = tus tareas de hoy + tus hábitos (+ el entreno, si no es ya un hábito).
function contarTuDia() {
  const tareas = tareasHoy();
  const suelto = !Datos.HABITOS.some((h) => h.tipo === "entreno");
  return {
    hechas: tareas.filter((t) => t.hecha).length + habitosHechosHoy() + (suelto && estadoHoy().entreno ? 1 : 0),
    total: tareas.length + Datos.HABITOS.length + (suelto ? 1 : 0),
  };
}

function pintarTuDia({ hechas, total }) {
  const pct = total ? hechas / total : 0;
  document.getElementById("tu-dia").innerHTML = `
    ${Graficos.anillo(pct, { texto: Formato.porcentaje.format(pct) })}
    <div>
      <div class="tu-dia-titulo">Tu día</div>
      <div class="tu-dia-frase">${fraseTuDia(pct)}</div>
      <div class="tu-dia-cuenta">${hechas} de ${total} cosas hechas</div>
    </div>`;
}

function pintarAvisoDinero() {
  const { total, ritmo, conLimite } = resumenDinero();
  const aviso = document.getElementById("aviso-dinero");
  const exceso = total - ritmo;
  aviso.hidden = !conLimite || exceso <= Datos.presupuesto * 0.05;
  aviso.textContent = aviso.hidden ? "" : `Vas ${Formato.euros.format(exceso)} por encima del ritmo de gasto del mes`;
}

/* ---------- Rejilla de tarjetas ---------- */
function crearTarjetas() {
  const rejilla = document.getElementById("rejilla");
  const puesto = (t) => TARJETAS.filter((x) => x.pantalla === t.pantalla).indexOf(t);
  rejilla.innerHTML = TARJETAS.map((t) => `
    <article class="tarjeta ${t.color}" id="${t.id}"
      style="--ancho:${t.ancho}; --ancho-medio:${t.anchoMedio}; --orden:${puesto(t)}">
      <div class="tarjeta-cabeza">
        <h2 class="tarjeta-titulo"><span class="tarjeta-icono">${icono(t.icono)}</span>${t.titulo}</h2>
        <span class="pastilla" data-pastilla hidden></span>
      </div>
      <div class="tarjeta-cuerpo"></div>
    </article>`).join("");
}

// Vuelve a pintar las tarjetas indicadas (o todas) y la cabecera.
function repintar(...ids) {
  // El horario, el año, los avisos y el repaso resumen todo lo demás: se ponen al día siempre.
  (ids.length ? [...new Set([...ids, "cuenta", "horario", "cuadricula", "areas", "datos", "repaso"])] : Object.keys(PINTORES)).filter((id) => document.getElementById(id)).forEach((id) => {
    const tarjeta = document.getElementById(id);
    const { cuerpo, pastilla, alerta, oculta } = PINTORES[id]();
    tarjeta.hidden = !!oculta;
    // Las listas que tenías desplegadas siguen desplegadas.
    const abiertas = [...tarjeta.querySelectorAll("details[data-abrir][open]")].map((d) => d.dataset.abrir);
    tarjeta.querySelector(".tarjeta-cuerpo").innerHTML = cuerpo;
    tarjeta.querySelectorAll("details[data-abrir]").forEach((d) => { d.open = abiertas.includes(d.dataset.abrir); });
    const p = tarjeta.querySelector("[data-pastilla]");
    p.hidden = !pastilla;
    p.textContent = pastilla || "";
    p.classList.toggle("alerta", !!alerta);
  });
  pintarTuDia(contarTuDia());
  pintarAvisoDinero();
  pintarAvisoRepaso();
  ajustarAltura(document.getElementById("diario-texto"));
}

// La caja del diario crece con lo que escribes, para que se lea entera.
function ajustarAltura(caja) {
  if (!caja || !caja.offsetParent || CSS.supports("field-sizing", "content")) return;
  caja.style.height = "auto";
  caja.style.height = `${caja.scrollHeight + 2}px`;
}

/* ---------- Clics ---------- */
function escucharClics() {
  document.getElementById("rejilla").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-accion]");
    if (!b) tocarHueco(ev);
    if (!b || b.disabled) return;
    const { accion } = b.dataset;

    if (accion.startsWith("sem-")) {
      accionSemana(accion, b);
    } else if (accion === "reto") {
      Reto.cambiar(b.dataset.id);
      repintar("reto");
    } else if (accion.startsWith("cta-")) {
      accionCuenta(accion, b);
    } else if (accion === "anio-dia") {
      elegirDiaAnio(b.dataset.id);
    } else if (accion.startsWith("en-")) {
      accionEntreno(accion, b);
    } else if (accion.startsWith("repaso-")) {
      accionRepaso(accion, b);
    } else if (accion === "tres") {
      const i = Number(b.dataset.i);
      cambiarHoy((e) => { e.tareas = tareasHoy().map((t, j) => (j === i ? { ...t, hecha: !t.hecha } : t)); }, "tres");
    } else if (accion === "borrar-tarea") {
      cambiarHoy((e) => { e.tareas = tareasHoy().filter((_, j) => j !== Number(b.dataset.i)); }, "tres");
    } else if (accion === "borrar-evento") {
      Almacen.guardar("eventos", eventosMios().filter((ev2) => ev2.id !== b.dataset.id));
      repintar("agenda");
    } else if (accion === "habito") {
      const id = b.dataset.id;
      cambiarHoy((e) => { e.habitos[id] = !e.habitos[id]; }, "habitos", "datos");
    } else if (accion === "agua") {
      const paso = Number(b.dataset.paso);
      cambiarHoy((e) => { e.agua = Math.max(0, Math.min(20, e.agua + paso)); }, "habitos", "numeros", "datos");
    } else if (accion === "animo") {
      const v = Number(b.dataset.v);
      cambiarHoy((e) => { e.animo = e.animo === v ? null : v; }, "animo", "datos");
    } else if (accion === "entreno") {
      cambiarHoy((e) => { e.entreno = !e.entreno; }, "salud", "habitos", "numeros", "datos", "entreno");
    } else if (accion === "objetivo-hecho") {
      const o = Datos.objetivos.find((x) => x.id === b.dataset.id);
      guardarObjetivo(o.id, !valorObjetivo(o));
      repintar("objetivos");
    } else if (accion === "objetivo-mes") {
      const o = Datos.objetivos.find((x) => x.id === b.dataset.id);
      const meses = valorObjetivo(o) || {};
      guardarObjetivo(o.id, { ...meses, [b.dataset.i]: !meses[b.dataset.i] });
      repintar("objetivos");
    } else if (accion === "paginas") {
      const l = libroActual();
      Almacen.guardar("libro", { ...l, leidas: Math.min(l.paginas, l.leidas + 10) });
      repintar("lectura");
    } else if (accion === "extracto") {
      document.getElementById("archivo-extracto").click();
    } else if (accion === "extracto-cerrar") {
      extracto = null;
      repintar("dinero");
    } else if (accion === "extracto-deshacer") {
      Object.entries(extracto.antes).forEach(([k, v]) => Almacen.guardar(k, v));
      extracto = null;
      Dinero.recargar();
      repintar("dinero", "numeros", "datos");
    } else if (accion === "mes") {
      mesVisto = b.dataset.id === mesDe(HOY) ? null : b.dataset.id;
      repintar("dinero");
    } else if (accion === "borrar-gasto") {
      Almacen.guardar("gastos", Almacen.leer("gastos", []).filter((g) => g.id !== b.dataset.id));
      repintar("dinero", "numeros", "datos");
    }
    // Tras repintar, deja el foco en el mismo botón para poder seguir con el teclado.
    const mismo = document.querySelector(
      `[data-accion="${accion}"]${b.dataset.id ? `[data-id="${b.dataset.id}"]` : ""}${b.dataset.i ? `[data-i="${b.dataset.i}"]` : ""}${b.dataset.v ? `[data-v="${b.dataset.v}"]` : ""}${b.dataset.paso ? `[data-paso="${b.dataset.paso}"]` : ""}`);
    if (mismo && ev.detail === 0) mismo.focus();
  });

  const archivoExtracto = document.createElement("input");
  Object.assign(archivoExtracto, { type: "file", id: "archivo-extracto", accept: ".csv,.txt,text/csv", hidden: true });
  document.body.append(archivoExtracto);
  archivoExtracto.addEventListener("change", () => {
    const [fichero] = archivoExtracto.files;
    if (fichero) abrirExtracto(fichero);
    archivoExtracto.value = "";
  });

  // Elegir dónde va un movimiento del banco.
  document.getElementById("rejilla").addEventListener("change", (ev) => {
    if (ev.target.closest(".ejercicio")) return apuntarSerie(ev.target.closest(".ejercicio"));
    if (!ev.target.matches(".elegir-sitio")) return;
    const lista = [...document.querySelectorAll(".revisar .elegir-sitio")];
    const pos = lista.indexOf(ev.target);
    Dinero.elegir(ev.target.dataset.id, ev.target.value);
    repintar("dinero", "numeros", "datos");
    if (pos >= 0) { // sigue en el siguiente, para revisarlos seguidos
      const quedan = document.querySelectorAll(".revisar .elegir-sitio");
      const siguiente = quedan[Math.min(pos, quedan.length - 1)];
      if (siguiente) siguiente.focus({ preventScroll: true });
    }
  });

  document.getElementById("rejilla").addEventListener("input", (ev) => {
    if (ev.target.id === "diario-texto") ajustarAltura(ev.target);
  });
  window.addEventListener("resize", () => ajustarAltura(document.getElementById("diario-texto")));

  // En el diario, Intro guarda (es una sola línea).
  document.getElementById("rejilla").addEventListener("keydown", (ev) => {
    if (ev.target.id === "diario-texto" && ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      ev.target.form.requestSubmit();
    }
  });

  document.getElementById("rejilla").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const guardar = FORMULARIOS[ev.target.id] || (ev.target.classList.contains("form-saldo") && FORMULARIOS.saldo) || (ev.target.classList.contains("form-objetivo") && FORMULARIOS.objetivo);
    if (guardar) guardar(ev.target);
  });
}

/* ---------- Formularios ---------- */
const entero = (texto) => { const t = String(texto).replace(/[.\s]/g, ""); return /^\d+$/.test(t) ? Number(t) : NaN; };

const FORMULARIOS = {
  "form-gasto"(form) {
    const concepto = form.concepto.value.trim();
    const importe = leerImporte(form.importe.value);
    if (!concepto) return mostrarError(form, "Escribe en qué lo has gastado.", form.concepto);
    if (!(importe > 0)) return mostrarError(form, "Escribe el importe, por ejemplo 12,50.", form.importe);
    const gastos = Almacen.leer("gastos", []);
    gastos.push({ id: `g${Date.now()}`, fecha: CLAVE_HOY, concepto, categoria: form.categoria.value, importe, creado: Date.now() });
    Almacen.guardar("gastos", gastos);
    mesVisto = null;
    repintar("dinero", "numeros", "datos");
    document.querySelector("#form-gasto [name=concepto]").focus();
  },

  "form-diario"(form) {
    const texto = form.texto.value.trim();
    avisoDiario = true;
    cambiarHoy((e) => { e.diario = texto; }, "diario");
    avisoDiario = false;
  },

  "form-tarea"(form) {
    const texto = form.texto.value.trim();
    if (!texto) return mostrarError(form, "Escribe qué es lo importante.", form.texto);
    cambiarHoy((e) => { e.tareas = [...tareasHoy(), { texto, hecha: false }]; }, "tres");
    const siguiente = document.querySelector("#form-tarea [name=texto]");
    if (siguiente) siguiente.focus();
  },

  "form-evento"(form) {
    const titulo = form.titulo.value.trim();
    const [fecha, hora, fin] = [form.fecha.value, form.hora.value, form.fin.value];
    if (!titulo) return mostrarError(form, "Escribe qué tienes.", form.titulo);
    if (!fecha || fecha < CLAVE_HOY) return mostrarError(form, "Elige un día de hoy en adelante.", form.fecha);
    if (!hora) return mostrarError(form, "Pon a qué hora empieza.", form.hora);
    if (fin && fin <= hora) return mostrarError(form, "La hora de acabar tiene que ser después de empezar.", form.fin);
    Almacen.guardar("eventos", [...eventosMios(), { id: `e${Date.now()}`, titulo, fecha, hora, fin }]);
    if (form.id === "form-evento-semana") Object.assign(vistaSemana, { nuevo: null, dia: fecha });
    repintar("agenda");
  },
  "form-evento-semana": (form) => FORMULARIOS["form-evento"](form),

  "form-noche"(form) {
    const sueno = form.sueno.value.trim() ? leerHoras(form.sueno.value) : null;
    const pasos = form.pasos.value.trim() ? entero(form.pasos.value) : null;
    if (Number.isNaN(sueno)) return mostrarError(form, "Escribe las horas así: 7,5 o 7:30.", form.sueno);
    if (Number.isNaN(pasos)) return mostrarError(form, "Escribe los pasos en número, por ejemplo 12.000.", form.pasos);
    if (sueno === null && pasos === null && estadoHoy().sueno === null && estadoHoy().pasos === null) {
      return mostrarError(form, "Apunta las horas, los pasos o las dos cosas.", form.sueno);
    }
    cambiarHoy((e) => { e.sueno = sueno; e.pasos = pasos; }, "salud", "habitos", "numeros", "datos", "entreno");
  },

  "form-libro"(form) {
    const titulo = form.titulo.value.trim();
    const paginas = entero(form.paginas.value);
    if (!titulo) return mostrarError(form, "Escribe el título.", form.titulo);
    if (!(paginas > 0)) return mostrarError(form, "Escribe cuántas páginas tiene.", form.paginas);
    Almacen.guardar("libro", { titulo, autor: form.autor.value.trim(), paginas, leidas: 0, empezado: CLAVE_HOY });
    repintar("lectura");
  },

  "form-paginas"(form) {
    const l = libroActual();
    const leidas = entero(form.leidas.value);
    if (!(leidas >= 0 && leidas <= l.paginas)) return mostrarError(form, `Escribe una página entre 0 y ${l.paginas}.`, form.leidas);
    Almacen.guardar("libro", { ...l, leidas });
    repintar("lectura");
  },

  "form-terminado"(form) {
    const { titulo, autor } = libroActual();
    Almacen.guardar("libros", [...Almacen.leer("libros", []), { titulo, autor, nota: Number(form.nota.value), fecha: CLAVE_HOY }]);
    Almacen.guardar("libro", false);
    repintar("lectura", "libros", "objetivos", "datos");
  },

  "form-sesion": (form) => guardarSesion(form),
  "form-repaso": (form) => guardarRepaso(form),
  "form-torneo": (form) => guardarTorneo(form),
  "form-extracto": (form) => guardarExtracto(form),
  ...FORMULARIOS_CUENTA,

  saldo(form) {
    const valor = form.valor.value.trim() ? leerImporte(form.valor.value) : NaN;
    if (!(valor >= 0)) return mostrarError(form, "Escribe la cantidad, por ejemplo 650. Si ya no queda nada, pon 0.", form.valor);
    Almacen.guardar("saldos", { ...Almacen.leer("saldos", {}), [form.dataset.id]: { valor, fecha: CLAVE_HOY, creado: Date.now() } });
    repintar("dinero");
  },

  objetivo(form) {
    const o = Datos.objetivos.find((x) => x.id === form.dataset.id);
    if (o.tipo === "marca") {
      const segundos = leerMarca(form.valor.value);
      if (!(segundos > 0)) return mostrarError(form, `Escribe el tiempo así: ${textoMarca(o.meta)}.`, form.valor);
      guardarObjetivo(o.id, { segundos, fecha: CLAVE_HOY });
    } else {
      const vacio = !form.valor.value.trim();
      const importe = vacio && o.tipo === "mensual" ? 0 : leerImporte(form.valor.value);
      if ((vacio && o.tipo !== "mensual") || !(importe >= 0)) return mostrarError(form, "Escribe la cantidad, por ejemplo 250.", form.valor);
      if (o.tipo === "mensual") {
        const antes = valorObjetivo(o) || {};
        guardarObjetivo(o.id, { nombre: form.nombre.value.trim(), meses: { ...antes.meses, [CLAVE_HOY.slice(0, 7)]: importe } });
      } else guardarObjetivo(o.id, importe);
    }
    repintar("objetivos");
  },
};

function mostrarError(form, texto, campo) {
  const caja = form.querySelector(".form-error");
  caja.textContent = texto;
  caja.hidden = false;
  campo.focus();
}

/* ---------- Copia, y pasar de tus datos a los ejemplos ---------- */
function escucharPie() {
  document.getElementById("pie").hidden = false;
  const cambiarA = (ejemplos) => { location.href = location.pathname + (ejemplos ? "?ejemplos" : ""); };
  document.getElementById("ver-ejemplos").addEventListener("click", () => cambiarA(true));
  document.getElementById("volver").addEventListener("click", () => cambiarA(false));

  if (Almacen.verEjemplos) {
    // En los ejemplos no hay nada tuyo que copiar ni que cambiar.
    ["exportar", "importar", "ver-ejemplos"].forEach((id) => { document.getElementById(id).hidden = true; });
    document.getElementById("pie").hidden = true;
    document.getElementById("aviso-ejemplos").hidden = false;
    document.body.classList.add("con-ejemplos");
    document.title = "Ejemplos · Panel de vida";
    return;
  }

  document.getElementById("exportar").addEventListener("click", async () => {
    const copia = Copia.crear();
    const blob = new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" });
    const nombre = `panel-de-vida-copia-${Formato.fechaCorta.format(HOY).replaceAll("/", "-")}.json`;
    // En el móvil sale el menú Compartir: AirDrop o «Guardar en Archivos».
    const archivo = new File([blob], nombre, { type: "application/json" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo] }); return; }
      catch (e) { if (e.name === "AbortError") return; } // lo has cancelado tú
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  const selector = document.createElement("input");
  selector.type = "file";
  selector.accept = "application/json,.json";
  selector.hidden = true;
  document.body.append(selector);
  document.getElementById("importar").addEventListener("click", () => selector.click());
  selector.addEventListener("change", async () => {
    const archivo = selector.files[0];
    selector.value = "";
    if (!archivo) return;
    let copia = null;
    try { copia = Copia.abrir(await archivo.text()); } catch (e) { /* se avisa abajo */ }
    if (!copia) { alert("Ese archivo no es una copia del panel de vida."); return; }
    Copia.preguntar(copia);
  });

}

/* ---------- Arranque ---------- */
function iniciar() {
  pintarSuperior();
  pintarCabecera();
  crearTarjetas();
  repintar();
  escucharClics();
  escucharFoco();
  escucharPie();
  mostrarPantalla();
  window.addEventListener("hashchange", mostrarPantalla);
  window.addEventListener("popstate", mostrarPantalla);

  // Si dejas el panel abierto y cambia el día, se pone al día al volver a mirarlo.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Datos.clave(new Date()) !== CLAVE_HOY) {
      history.replaceState(null, "", "#/hoy"); // cada mañana, se empieza por Hoy
      location.reload();
    }
  });
}

iniciar();
