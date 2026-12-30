/* =========================================================
   Panel de vida · almacén
   Guarda en este navegador (localStorage) lo que marcas.
   Nada sale del ordenador.
   ========================================================= */

const Almacen = (() => {
  // Lo tuyo y lo que tocas en los ejemplos se guardan en cajones distintos.
  const MIO = "panel-de-vida:";
  const EJEMPLOS = "panel-de-vida-ejemplos:";
  const verEjemplos = new URLSearchParams(location.search).has("ejemplos");
  const PREFIJO = verEjemplos ? EJEMPLOS : MIO;
  const VERSION = 2;

  function leer(clave, porDefecto = null) {
    try {
      const valor = localStorage.getItem(PREFIJO + clave);
      return valor === null ? porDefecto : JSON.parse(valor);
    } catch (e) {
      return porDefecto;
    }
  }

  /* ----- Cuándo cambió cada cosa -----
     Sirve para juntar el móvil y el ordenador: de cada apunte gana el último cambio,
     y lo que quitas en uno se quita en el otro. */
  const DE_ESTE_APARATO = ["marcas", "aparato", "visto", "version", "tema", "mis-datos", "mis-datos-fecha"];
  const ENTEROS = { libro: 0, foco: 0, turno: 0, saldos: 1, cuenta: 0, pagos: 1, "nominas-cobradas": 1, reto52: 1 }; // no se mezclan por dentro
  const SEP = "\u001f";
  const esLista = (v) => Array.isArray(v);
  const nombreDe = (x) => x && typeof x === "object" && (x.id || (x.titulo && x.fecha && `${x.titulo}|${x.fecha}`) || x.texto);
  function porNombre(l) {
    const nombres = l.map(nombreDe);
    return nombres.every(Boolean) && new Set(nombres).size === l.length ? nombres.map(String) : null;
  }

  // Parte lo guardado en apuntes sueltos: "dia:2027-01-04 › habitos › leer" = true.
  function partir(clave, valor) {
    const hojas = new Map();
    const listas = new Set();
    const tope = ENTEROS[clave] ?? Infinity;
    (function bajar(v, ruta, nivel) {
      if (v === null || v === undefined) return;
      if (nivel < tope && esLista(v) && porNombre(v)) {
        listas.add(ruta.join(SEP));
        porNombre(v).forEach((n, i) => hojas.set([...ruta, n].join(SEP), v[i]));
      } else if (nivel < tope && typeof v === "object" && !esLista(v)) {
        Object.entries(v).forEach(([k, x]) => bajar(x, [...ruta, k], nivel + 1));
      } else hojas.set(ruta.join(SEP), v);
    })(valor, [clave], 0);
    return { hojas, listas };
  }
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function marcarCambios(clave, antes, despues) {
    const [a, d] = [partir(clave, antes).hojas, partir(clave, despues).hojas];
    const marcas = leer("marcas", {});
    let hay = false;
    new Set([...a.keys(), ...d.keys()]).forEach((r) => {
      if (igual(a.get(r), d.get(r))) return;
      if (!a.has(r) && !d.get(r)) return; // un hueco recién creado no es un cambio tuyo
      marcas[r] = Date.now();
      hay = true;
    });
    if (hay) localStorage.setItem(`${MIO}marcas`, JSON.stringify(marcas));
  }

  function guardar(clave, valor, prefijo = PREFIJO) {
    try {
      const antes = prefijo === MIO && !DE_ESTE_APARATO.includes(clave) ? leer(clave) : undefined;
      localStorage.setItem(prefijo + clave, JSON.stringify(valor));
      if (antes !== undefined) marcarCambios(clave, antes, valor);
      return true;
    } catch (e) {
      /* Si el navegador no deja guardar, el panel sigue funcionando sin guardar. */
      return false;
    }
  }
  // Escribe tal cual, sin apuntar que lo has cambiado tú.
  function escribir(clave, valor) {
    try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  }

  function claves() {
    const lista = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIJO)) lista.push(k.slice(PREFIJO.length));
      }
    } catch (e) { /* sin acceso al almacén */ }
    return lista;
  }

  /* ----- Copia: todo lo guardado del panel, para exportar ----- */
  function todo() {
    const datos = {};
    claves().forEach((k) => { datos[k] = leer(k); });
    return datos;
  }

  function borrarTodo() {
    claves().forEach((k) => {
      try { localStorage.removeItem(PREFIJO + k); } catch (e) { /* nada */ }
    });
  }

  function reemplazar(datos) {
    const antes = todo();
    borrarTodo();
    if (Object.entries(datos).every(([k, v]) => escribir(k, v))) return true;
    // No cabía: se deja todo como estaba.
    borrarTodo();
    Object.entries(antes).forEach(([k, v]) => escribir(k, v));
    return false;
  }

  /* ----- De la primera versión a esta -----
     Antes, lo que marcabas iba encima de los ejemplos. Se conserva lo que
     escribiste tú (diario, ánimo, entrenos y gastos); las marcas sobre
     tareas y hábitos inventados se quedan en los ejemplos. */
  function convertirAntiguo(datos) {
    const mios = { version: VERSION };
    Object.entries(datos).forEach(([k, v]) => {
      if (k === "tema" || k === "gastos") mios[k] = v;
      if (k.startsWith("dia:") && v && (v.animo || v.diario || v.entreno)) {
        mios[k] = { animo: v.animo || null, diario: v.diario || "", entreno: !!v.entreno };
      }
    });
    return mios;
  }

  function actualizarVersion() {
    if (verEjemplos || leer("version")) return;
    const antiguo = todo();
    const copiado = Object.entries(antiguo).every(([k, v]) => guardar(k, v, EJEMPLOS));
    if (copiado) reemplazar(convertirAntiguo(antiguo));
  }
  actualizarVersion();

  /* ----- Modo claro / oscuro -----
     Si nunca has pulsado el botón, oscuro.
     Si lo has pulsado, se queda con lo que elegiste. */
  function temaElegido() {
    try { return JSON.parse(localStorage.getItem(`${MIO}tema`)); } // "claro", "oscuro" o null
    catch (e) { return null; }
  }

  function temaActual() {
    return temaElegido() === "claro" ? "claro" : "oscuro";
  }

  function aplicarTema(tema) {
    document.documentElement.dataset.tema = tema;
  }

  function cambiarTema() {
    const nuevo = temaActual() === "oscuro" ? "claro" : "oscuro";
    guardar("tema", nuevo, MIO);
    aplicarTema(nuevo);
    return nuevo;
  }

  // Se aplica nada más cargar, antes de pintar la página.
  aplicarTema(temaActual());

  return { VERSION, SEP, DE_ESTE_APARATO, partir, igual, verEjemplos, leer, guardar, todo, reemplazar, convertirAntiguo, temaActual, cambiarTema };
})();
