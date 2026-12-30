/* =========================================================
   Panel de vida · extracto
   Lee el CSV del banco y lo compara con lo que ya tienes.
   Todo pasa en tu ordenador: el archivo no se envía a nadie.
   ========================================================= */

const Extracto = (() => {
  const limpiar = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  const fallo = (texto) => { throw new Error(texto); };
  const COMO = "Ábrelo con Excel o Numbers, guárdalo como CSV y elige ese archivo.";

  /* ---------- Leer el archivo ---------- */
  function texto(bytes) {
    const b = new Uint8Array(bytes);
    const empieza = (...x) => x.every((v, i) => b[i] === v);
    if (empieza(0x50, 0x4b) || empieza(0xd0, 0xcf)) fallo(`Este archivo es de Excel. ${COMO}`);
    if (empieza(0x25, 0x50, 0x44, 0x46)) fallo("Este archivo es un PDF. Descarga los movimientos del banco en CSV o en Excel.");
    if (empieza(0xff, 0xfe)) return new TextDecoder("utf-16le").decode(b);
    try { return new TextDecoder("utf-8", { fatal: true }).decode(b); }
    catch (e) { return new TextDecoder("windows-1252").decode(b); } // los CSV de Excel en España
  }

  // Parte el texto en filas y columnas, respetando las comillas.
  function filas(t, sep) {
    const salida = [];
    let fila = [];
    let celda = "";
    let comillas = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (comillas) {
        if (c === '"' && t[i + 1] === '"') { celda += '"'; i++; }
        else if (c === '"') comillas = false;
        else celda += c;
      } else if (c === '"' && !celda.trim()) { comillas = true; celda = ""; }
      else if (c === sep) { fila.push(celda.trim()); celda = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && t[i + 1] === "\n") i++;
        fila.push(celda.trim()); salida.push(fila); fila = []; celda = "";
      } else celda += c;
    }
    if (celda || fila.length) { fila.push(celda.trim()); salida.push(fila); }
    return salida.filter((f) => f.some(Boolean));
  }

  function leerFecha(t) {
    let m = String(t).match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:\s.*)?$/);
    let [a, me, d] = m ? [m[3].length === 2 ? `20${m[3]}` : m[3], m[2], m[1]] : [];
    if (!m && (m = String(t).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) [, a, me, d] = m;
    if (!m) return null;
    const f = new Date(Number(a), Number(me) - 1, Number(d));
    return f.getMonth() === Number(me) - 1 && f.getDate() === Number(d) ? Datos.clave(f) : null;
  }

  // "-1.234,56 EUR", "−31,11", "1,234.56": el último separador es el de los decimales.
  function leerNumero(t) {
    let s = String(t).replace(/[−–]/g, "-").replace(/(EUR|€|\s|\+)/gi, "");
    if (/^\(.*\)$/.test(s)) s = `-${s.slice(1, -1)}`;
    if (/^[\d.,]+-$/.test(s)) s = `-${s.slice(0, -1)}`;
    if (!/^-?\d[\d.,]*$/.test(s)) return NaN;
    const ultimo = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
    if (ultimo >= 0) {
      const decimales = s.length - ultimo - 1;
      const entero = s.slice(0, ultimo).replace(/[.,]/g, "");
      s = decimales === 3 ? entero + s.slice(ultimo + 1) : `${entero}.${s.slice(ultimo + 1)}`;
    }
    return /^-?\d+(\.\d*)?$/.test(s) ? Math.round(Number(s) * 100) / 100 : NaN;
  }

  function columnas(cabecera) {
    const c = cabecera.map(limpiar);
    const busca = (...reglas) => { for (const r of reglas) { const i = c.findIndex((x) => r.test(x)); if (i >= 0) return i; } return -1; };
    const conceptos = c.map((x, i) => (/^(CONCEPTO|MOVIMIENTO|DESCRIPCION|MAS DATOS|DETALLE|OBSERVACIONES|COMERCIO)/.test(x) ? i : -1)).filter((i) => i >= 0);
    const col = {
      fecha: busca(/^FECHA$/, /^(FECHA|F\.?) ?(DE )?(LA )?OPER/, /^FECHA(?!.*VALOR)/, /^FECHA/),
      importe: busca(/^IMPORTE( \(?(EUR|€)\)?)?$/, /^IMPORTE(?!.*(DIVISA|ORIGINAL))/, /^CANTIDAD/),
      cargo: busca(/^CARGO/, /^DEBE$/), abono: busca(/^ABONO/, /^HABER$/),
      saldo: busca(/^SALDO/), conceptos,
    };
    const vale = col.fecha >= 0 && conceptos.length && (col.importe >= 0 || (col.cargo >= 0 && col.abono >= 0));
    return vale ? col : null;
  }

  function leer(bytes) {
    const t = texto(bytes).replace(/^\ufeff/, "").replace(/^sep=.\r?\n/i, "");
    if (!t.trim()) fallo("El archivo está vacío.");
    if (/^\s*<(!doctype|html|table|\?xml)/i.test(t)) fallo(`Este archivo no es un CSV, aunque lo parezca. ${COMO}`);
    let tabla;
    let col;
    let inicio;
    for (const sep of [";", "\t", ","]) {
      tabla = filas(t, sep);
      inicio = tabla.slice(0, 30).findIndex((f) => columnas(f));
      if (inicio >= 0) { col = columnas(tabla[inicio]); break; }
    }
    if (!col) fallo("No encuentro las columnas de fecha, concepto e importe. ¿Seguro que es el extracto del banco?");

    const lista = [];
    const ilegibles = [];
    tabla.slice(inicio + 1).forEach((f) => {
      const fecha = leerFecha(f[col.fecha] || "");
      let importe;
      if (col.importe >= 0) importe = leerNumero(f[col.importe] || "");
      else {
        const [cargo, abono] = [leerNumero(f[col.cargo] || ""), leerNumero(f[col.abono] || "")];
        importe = Number.isNaN(cargo) && Number.isNaN(abono) ? NaN : (abono || 0) - Math.abs(cargo || 0);
      }
      if (!fecha && Number.isNaN(importe)) return; // títulos y pies del banco
      if (!fecha || Number.isNaN(importe)) { ilegibles.push(f.filter(Boolean).join(" · ")); return; }
      const [concepto, ...resto] = [...new Set(col.conceptos.map((i) => f[i]).filter(Boolean))];
      lista.push({ fecha, concepto: concepto || "Sin concepto", detalle: resto.join(" · "), importe, saldo: col.saldo >= 0 ? leerNumero(f[col.saldo] || "") : NaN });
    });
    if (!lista.length) fallo("El archivo no tiene ningún movimiento que se pueda leer.");
    const fechas = lista.map((x) => x.fecha).sort();
    return { lista, ilegibles, desde: fechas[0], hasta: fechas[fechas.length - 1], cuadra: cuadraSaldo(lista) };
  }

  // Si trae saldo, cada fila tiene que encajar con la siguiente. null = no se puede saber.
  function cuadraSaldo(lista) {
    if (lista.length < 2 || lista.some((x) => Number.isNaN(x.saldo))) return null;
    const igual = (a, b) => Math.abs(a - b) < 0.006;
    const deNuevoAViejo = lista.every((x, i) => i === lista.length - 1 || igual(x.saldo - x.importe, lista[i + 1].saldo));
    const deViejoANuevo = lista.every((x, i) => i === 0 || igual(lista[i - 1].saldo + x.importe, x.saldo));
    return deNuevoAViejo || deViejoANuevo;
  }

  /* ---------- Comparar con lo que ya tienes ---------- */
  const letras = (t) => limpiar(t).replace(/[^A-Z0-9]/g, "");
  function parecidos(a, b) {
    const textos = (x) => [x.concepto, x.detalle].filter(Boolean).map(letras).filter(Boolean);
    return textos(a).some((p) => textos(b).some((q) => {
      const n = Math.min(p.length, q.length, 8);
      return n >= 2 && (p.slice(0, n) === q.slice(0, n) || (n >= 6 && (p.includes(q) || q.includes(p))));
    }));
  }
  const separados = (a, b) => Math.abs(fechaDeClave(a) - fechaDeClave(b)) / 86400000;

  /* Cada movimiento que ya tienes tapa como mucho uno del archivo: así dos
     compras iguales el mismo día siguen siendo dos.
     Devuelve los nuevos, cuántos ya estaban y los que no están claros. */
  function comparar(archivo, tengo, apuntados) {
    const libres = tengo.filter((x) => x.fecha >= archivo.desde);
    let pendientes = [...archivo.lista];
    let repetidos = 0;
    const dudosos = [];
    const pasada = (coincide, alEncontrar) => {
      pendientes = pendientes.filter((nuevo) => {
        const i = libres.findIndex((x) => Math.abs(x.importe - nuevo.importe) < 0.005 && coincide(x, nuevo));
        if (i < 0) return true;
        alEncontrar(nuevo, libres.splice(i, 1)[0]);
        return false;
      });
    };
    const yaEstaba = () => { repetidos++; };
    pasada((x, n) => x.fecha === n.fecha && letras(x.concepto) === letras(n.concepto) && letras(x.detalle || "") === letras(n.detalle), yaEstaba);
    pasada((x, n) => x.fecha === n.fecha && parecidos(x, n), yaEstaba);
    pasada((x, n) => x.fecha === n.fecha, (nuevo, otro) => dudosos.push({ nuevo, otro }));
    pasada((x, n) => separados(x.fecha, n.fecha) <= 3 && x.fecha >= archivo.desde && x.fecha <= archivo.hasta && parecidos(x, n),
      (nuevo, otro) => dudosos.push({ nuevo, otro }));

    // Gastos que apuntaste a mano y que ahora llegan por el banco (suele tardar unos días).
    const mios = [...apuntados];
    const dobles = [];
    [...pendientes].sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((nuevo) => {
      const candidatos = mios.filter((g) => Math.abs(g.importe + nuevo.importe) < 0.005 && separados(g.fecha, nuevo.fecha) <= 5 && nuevo.fecha >= Datos.clave(Datos.sumarDias(fechaDeClave(g.fecha), -1)))
        .sort((a, b) => separados(a.fecha, nuevo.fecha) - separados(b.fecha, nuevo.fecha));
      if (!candidatos.length) return;
      mios.splice(mios.indexOf(candidatos[0]), 1);
      dobles.push({ nuevo, gasto: candidatos[0] });
    });
    return { nuevos: pendientes, repetidos, dudosos, dobles };
  }

  return { leer, comparar };
})();
