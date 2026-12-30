/* =========================================================
   Panel de vida · ejemplos
   Datos inventados. Solo se ven con el enlace "Ver los
   ejemplos"; nunca se mezclan con los tuyos.

   Los datos de ejemplo salen de una "semilla" fija: cada fecha
   da siempre los mismos valores, así el panel no cambia cada
   vez que lo abres. Lo que marcas tú se guarda aparte
   (ver almacen.js) y siempre manda sobre el ejemplo.
   ========================================================= */

const Ejemplos = (() => {
  const perfil = {
    nombre: "Alex",
    apellido: "García",
  };

  /* ---------- Utilidades de fechas ---------- */
  const dos = (n) => String(n).padStart(2, "0");
  const clave = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  const sumarDias = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);

  /* ---------- Azar con semilla (siempre igual para la misma semilla) ---------- */
  function azar(semilla) {
    let h = 2166136261;
    for (let i = 0; i < semilla.length; i++) {
      h ^= semilla.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const entre = (r, min, max) => min + r() * (max - min);
  const elegir = (r, lista) => lista[Math.floor(r() * lista.length)];
  function elegirVarios(r, lista, n) {
    const copia = [...lista];
    const fuera = [];
    while (fuera.length < n && copia.length) fuera.push(copia.splice(Math.floor(r() * copia.length), 1)[0]);
    return fuera;
  }

  /* ---------- Hábitos ----------
     tipo "marca": lo marcas tú. "contador": sumas vasos.
     "pasos": se marca solo. */
  const HABITOS = [
    { id: "agua",      nombre: "Agua",                     tipo: "contador", meta: 8, prob: 0.7 },
    { id: "pasos",     nombre: "8.000 pasos",              tipo: "pasos",    meta: 8000 },
    { id: "leer",      nombre: "Leer 20 min",              tipo: "marca",    prob: 0.82 },
    { id: "meditar",   nombre: "Meditar 10 min",           tipo: "marca",    prob: 0.62 },
    { id: "ingles",    nombre: "Inglés 15 min",            tipo: "marca",    prob: 0.72 },
    { id: "pantallas", nombre: "Sin pantallas en la cama", tipo: "marca",    prob: 0.5 },
  ];

  function pasos(f) {
    return Math.round(entre(azar(`pasos:${clave(f)}`), 3800, 12400) / 10) * 10;
  }

  function habitoHecho(id, f) {
    if (id === "pasos") return pasos(f) >= 8000;
    const h = HABITOS.find((x) => x.id === id);
    return azar(`habito:${id}:${clave(f)}`)() < h.prob;
  }

  /* ---------- Sueño, ánimo y entreno ---------- */
  // Horas dormidas la noche anterior al día f.
  function sueno(f) {
    return Math.round(entre(azar(`sueno:${clave(f)}`), 5.6, 8.6) * 10) / 10;
  }

  // Ánimo de 1 a 5. Duerme más y suele salir mejor (así hay algo que descubrir).
  function animo(f) {
    const r = azar(`animo:${clave(f)}`);
    const base = 1.3 + (sueno(f) - 5.6) * 1.1 + (r() - 0.5) * 1.6;
    return Math.max(1, Math.min(5, Math.round(base)));
  }

  function entreno(f) {
    const r = azar(`entreno:${clave(f)}`);
    if (r() > 0.45) return null;
    const tipo = elegir(r, ["Carrera", "Carrera", "Fuerza", "Bici"]);
    const minutos = Math.round(entre(r, 30, 70) / 5) * 5;
    const km = tipo === "Carrera" ? Math.round(entre(r, 4, 9) * 10) / 10
      : tipo === "Bici" ? Math.round(entre(r, 15, 35)) : 0;
    return { tipo, minutos, km };
  }

  /* ---------- Agenda ---------- */
  const AGENDA_LABORABLE = [
    { hora: "08:30", titulo: "Revisar correo y prioridades" },
    { hora: "09:30", titulo: "Reunión de equipo", lugar: "Videollamada" },
    { hora: "11:00", titulo: "Revisión del informe trimestral", lugar: "Sala 2" },
    { hora: "13:30", titulo: "Comida con Marta", lugar: "Bar La Esquina" },
    { hora: "16:00", titulo: "Llamada con un cliente", lugar: "Teléfono" },
    { hora: "17:30", titulo: "Bloque de trabajo sin interrupciones" },
    { hora: "19:00", titulo: "Gimnasio", lugar: "Gimnasio del barrio" },
  ];
  const AGENDA_FINDE = [
    { hora: "10:00", titulo: "Mercado y compra de la semana" },
    { hora: "11:30", titulo: "Correr por el parque" },
    { hora: "14:00", titulo: "Comida familiar" },
    { hora: "17:00", titulo: "Cine", lugar: "Cines del centro" },
    { hora: "18:30", titulo: "Café con Álex" },
    { hora: "21:00", titulo: "Cena con amigos", lugar: "Restaurante" },
  ];

  function agenda(f) {
    const r = azar(`agenda:${clave(f)}`);
    const finde = f.getDay() === 0 || f.getDay() === 6;
    const lista = finde ? elegirVarios(r, AGENDA_FINDE, 3) : elegirVarios(r, AGENDA_LABORABLE, 4 + Math.floor(r() * 2));
    return lista.sort((a, b) => a.hora.localeCompare(b.hora));
  }

  /* ---------- Las 3 de hoy ---------- */
  const TAREAS = [
    "Terminar el borrador del informe",
    "Responder a Marta sobre el presupuesto",
    "Preparar la reunión del lunes",
    "Pedir cita en el dentista",
    "Revisar las facturas del mes",
    "Llamar al seguro del coche",
    "Ordenar el escritorio",
    "Comprar los regalos de Navidad",
    "Actualizar el currículum",
    "Planificar los menús de la semana",
  ];
  const tres = (f) => elegirVarios(azar(`tres:${clave(f)}`), TAREAS, 3);

  /* ---------- Dinero ---------- */
  const presupuesto = 1800;
  const CATEGORIAS = ["Supermercado", "Comer fuera", "Transporte", "Casa", "Ocio", "Otros"];

  const FIJOS = [
    { dia: 1, concepto: "Abono de transporte", categoria: "Transporte", importe: 54.6 },
    { dia: 1, concepto: "Gimnasio", categoria: "Ocio", importe: 39.9 },
    { dia: 3, concepto: "Internet y móvil", categoria: "Casa", importe: 45.9 },
    { dia: 8, concepto: "Luz", categoria: "Casa", importe: 68.35 },
  ];
  const VARIABLES = [
    { categoria: "Supermercado", conceptos: ["Mercadona", "Lidl", "Frutería", "Carrefour Express"], min: 18, max: 85 },
    { categoria: "Supermercado", conceptos: ["Panadería", "Mercadona"], min: 4, max: 30 },
    { categoria: "Comer fuera", conceptos: ["Menú del día", "Café con amigos", "Pizzería", "Bar de tapas"], min: 3, max: 42 },
    { categoria: "Transporte", conceptos: ["Taxi", "Gasolina", "Parking"], min: 6, max: 45 },
    { categoria: "Ocio", conceptos: ["Cine", "Libro", "Concierto", "Regalo"], min: 9, max: 55 },
    { categoria: "Otros", conceptos: ["Farmacia", "Peluquería", "Papelería"], min: 5, max: 28 },
  ];

  // Gastos de ejemplo de un mes, del día 1 hasta el día indicado.
  function gastos(anio, mes, hastaDia) {
    const lista = [];
    for (let d = 1; d <= hastaDia; d++) {
      const fecha = new Date(anio, mes, d);
      FIJOS.filter((g) => g.dia === d).forEach((g) => lista.push({ ...g, fecha }));
      const r = azar(`gastos:${clave(fecha)}`);
      const n = 1 + Math.floor(r() * 2.2);
      for (let i = 0; i < n; i++) {
        const tipo = elegir(r, VARIABLES);
        lista.push({
          fecha,
          concepto: elegir(r, tipo.conceptos),
          categoria: tipo.categoria,
          importe: Math.round(entre(r, tipo.min, tipo.max) * 100) / 100,
        });
      }
    }
    return lista;
  }

  /* ---------- Objetivos del año ---------- */
  const metaLibros = 24;
  function kmCorridos() {
    const hoy = new Date();
    let km = 0;
    for (let f = new Date(hoy.getFullYear(), 0, 1); clave(f) < clave(hoy); f = sumarDias(f, 1)) {
      const e = entreno(f);
      if (e && e.tipo === "Carrera") km += e.km;
    }
    return Math.round(km);
  }
  const objetivos = [
    { id: "libros", nombre: "Leer 24 libros", tipo: "cantidad", unidad: "libros", meta: metaLibros, valor: "libros" },
    { id: "km", nombre: "Correr 600 km", tipo: "cantidad", unidad: "km", meta: 600, valor: kmCorridos() },
    { id: "ahorro", nombre: "Ahorrar 3.000 €", tipo: "cantidad", unidad: "€", meta: 3000, valor: 2380 },
    { id: "maraton", nombre: "Correr un maratón", tipo: "hecho" },
  ];

  /* ---------- Lectura ---------- */
  const LIBROS = [
    { titulo: "Hábitos atómicos", autor: "James Clear", mes: 0 },
    { titulo: "Nada", autor: "Carmen Laforet", mes: 0 },
    { titulo: "El infinito en un junco", autor: "Irene Vallejo", mes: 1 },
    { titulo: "Pedro Páramo", autor: "Juan Rulfo", mes: 1 },
    { titulo: "Sapiens", autor: "Yuval Noah Harari", mes: 2 },
    { titulo: "La sombra del viento", autor: "Carlos Ruiz Zafón", mes: 3 },
    { titulo: "Klara y el Sol", autor: "Kazuo Ishiguro", mes: 3 },
    { titulo: "Deep Work", autor: "Cal Newport", mes: 4 },
    { titulo: "Los asquerosos", autor: "Santiago Lorenzo", mes: 4 },
    { titulo: "Proyecto Hail Mary", autor: "Andy Weir", mes: 5 },
    { titulo: "Patria", autor: "Fernando Aramburu", mes: 6 },
    { titulo: "Ensayo sobre la ceguera", autor: "José Saramago", mes: 7 },
    { titulo: "1984", autor: "George Orwell", mes: 7 },
    { titulo: "Cien años de soledad", autor: "Gabriel García Márquez", mes: 8 },
    { titulo: "El problema de los tres cuerpos", autor: "Liu Cixin", mes: 8 },
    { titulo: "La casa de los espíritus", autor: "Isabel Allende", mes: 9 },
    { titulo: "Fortuna", autor: "Hernán Díaz", mes: 10 },
    { titulo: "El nombre de la rosa", autor: "Umberto Eco", mes: 10 },
    { titulo: "Rayuela", autor: "Julio Cortázar", mes: 11 },
    { titulo: "La península de las casas vacías", autor: "David Uclés", mes: 11 },
  ];
  const lectura = { titulo: "Cuatro mil semanas", autor: "Oliver Burkeman", paginas: 296, leidas: 182, paginasAlDia: 15 };

  /* ---------- Diario (líneas de ejemplo de días pasados) ---------- */
  const FRASES = [
    "Buen día de trabajo: el informe avanza.",
    "Cansado, pero salí a correr y me despejé.",
    "Comida larga con amigos, de las que hacen falta.",
    "Día raro, me costó concentrarme.",
    "Terminé el libro que tenía a medias.",
    "Me acosté pronto y se nota.",
    "Mucho lío en la oficina; mañana, mejor.",
    "Paseo largo al atardecer. Muy a gusto.",
    "Avancé con el inglés más de lo que pensaba.",
    "Poca cosa hoy, y no pasa nada.",
  ];
  const diario = (f) => elegir(azar(`diario:${clave(f)}`), FRASES);

  const anio = new Date().getFullYear();
  const mesActual = new Date().getMonth();

  return {
    inicio: null, perfil,
    foco: { texto: "Terminar el informe del trimestre sin trabajar de noche" },
    frase: "Lo importante primero.",
    metaPasos: 8000, metaSueno: { min: 7, max: 9 },
    HABITOS, habitoHecho, pasos, sueno, animo, entreno, agenda, tres,
    presupuesto, CATEGORIAS, gastos,
    limites: {}, limitesDesde: null, banco: { hasta: null, lista: [] }, reglas: [], sinRegla: [], clasificados: {},
    garmin: null, planEntreno: null,
    fijos: [], puntuales: [], nomina: null, nominas: {}, inversion: 0, deudas: [], meDeben: [],
    anioObjetivos: anio, objetivos, metaLibros,
    LIBROS: LIBROS.filter((l) => l.mes <= mesActual).map((l) => ({ ...l, fecha: `${anio}-${dos(l.mes + 1)}-01` })),
    lectura, diario,
  };
})();
