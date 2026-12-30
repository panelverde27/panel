/* =========================================================
   Panel de vida · datos
   Decide qué datos usa el panel: los tuyos (privado/mis-datos.js)
   o los de ejemplo (ejemplos.js). Nunca los dos a la vez.

   Con los tuyos, lo que no has apuntado está vacío (null),
   no a cero.
   ========================================================= */

const Datos = (() => {
  /* ---------- Utilidades de fechas ---------- */
  const dos = (n) => String(n).padStart(2, "0");
  const clave = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  const sumarDias = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);

  if (Almacen.verEjemplos) return { ...Ejemplos, clave, sumarDias, faltan: false };

  // Si no está el archivo de privado/, sirve el que vino en una copia importada.
  const mios = window.MIS_DATOS || Almacen.leer("mis-datos");
  const m = mios || {};
  const deSerie = m.categorias || [{ nombre: "Otros", limite: 0 }];
  const banco = window.MIS_MOVIMIENTOS || m.movimientos || { hasta: null, lista: [] };
  const garmin = window.MIS_GARMIN || m.garmin || { hasta: null, dias: {}, sesiones: [] };
  const delReloj = (f, que) => (garmin.dias[clave(f)] || {})[que] ?? null;
  const nada = () => null;

  // Las categorías que añades y los fijos que quitas en el panel se leen cada vez: el cambio se ve al momento.
  const categorias = () => [...deSerie, ...Almacen.leer("categorias", []).filter((c) => !c.quitada)];
  const fijosTodos = m.fijos || [];

  return {
    clave, sumarDias,
    faltan: !mios,
    originales: mios && { ...mios, movimientos: banco, garmin },
    inicio: m.inicio || null,
    perfil: m.perfil || { nombre: "", apellido: "" },
    foco: m.foco || null,
    frase: m.frase || "",
    metaPasos: m.metaPasos || 10000,
    metaSueno: m.metaSueno || { min: 7, max: 9 },
    HABITOS: m.habitos || [],
    habitoHecho: () => false,
    // Lo del reloj manda sobre lo apuntado a mano.
    garmin, planEntreno: m.entreno || null,
    pasos: (f) => delReloj(f, "pasos"), sueno: (f) => delReloj(f, "sueno"),
    animo: nada, entreno: nada, diario: nada,
    agenda: () => [],
    tres: () => [],
    get presupuesto() { return categorias().reduce((s, c) => s + c.limite, 0); },
    get CATEGORIAS() { return categorias().map((c) => c.nombre); },
    get limites() { return Object.fromEntries(categorias().map((c) => [c.nombre, c.limite])); },
    limitesDesde: m.limitesDesde || null,
    gastosDesde: m.gastosDesde || "",
    gastos: () => [],
    banco, reglas: m.reglas || [], sinRegla: m.sinRegla || [], clasificados: m.clasificados || {},
    fijosTodos,
    get fijos() { const q = Almacen.leer("fijos-quitados", {}); return fijosTodos.filter((x) => !q[x.id]); },
    puntuales: m.puntuales || [],
    nomina: m.nomina || null, nominas: m.nominas || {}, inversion: m.inversion || 0,
    cuenta: m.cuenta || null, previstos: m.previstos || [],
    deudas: m.deudas || [], meDeben: m.meDeben || [],
    anioObjetivos: m.anioObjetivos || new Date().getFullYear(),
    objetivos: m.objetivos || [],
    metaLibros: m.metaLibros || null,
    LIBROS: [],
    lectura: null,
  };
})();
