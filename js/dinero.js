/* =========================================================
   Panel de vida · dinero
   Pone cada movimiento del banco en su sitio con tus reglas.

   Sitios posibles:
   - una categoría del día a día ("Supermercado"…)
   - "fijo:<id>"   un gasto fijo tuyo: cuenta tu parte, no aquí
   - "otrofijo"    seguro del coche, suscripciones ya canceladas
   - "nocuenta"    devoluciones y traspasos entre tus cuentas
   - "ingreso", "tarjeta", "prestamo"
   - "revisar"     no hay regla: lo decides tú
   ========================================================= */

const Dinero = (() => {
  const limpiar = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();

  // La misma compra dos veces el mismo día existe: se numeran.
  function conId(lista, veces = {}) {
    return lista.map(([fecha, concepto, importe, detalle = ""]) => {
      const base = `${fecha}|${limpiar(concepto)}|${importe.toFixed(2)}`;
      veces[base] = (veces[base] || 0) + 1;
      return { id: `${base}|${veces[base]}`, fecha, concepto, importe, detalle };
    });
  }

  // Los de privado/ más los que has importado desde el panel (sin repetir los que ya estén en privado/).
  let movimientos = [];
  let hasta = null;
  function recargar() {
    const base = conId(Datos.banco.lista);
    const ids = new Set(base.map((x) => x.id));
    const imp = Almacen.leer("movimientos", { hasta: null, lista: [] });
    movimientos = [...base, ...imp.lista.filter((x) => !ids.has(x.id))].sort((a, b) => b.fecha.localeCompare(a.fecha));
    hasta = [Datos.banco.hasta, imp.hasta].filter(Boolean).sort().pop() || null;
  }
  recargar();

  // Guarda movimientos nuevos y devuelve cómo han quedado, con su identificador.
  function anadir(nuevos, hastaArchivo) {
    const veces = {};
    movimientos.forEach((x) => { const [, base, n] = x.id.match(/^(.*)\|(\d+)$/); veces[base] = Math.max(veces[base] || 0, Number(n)); });
    const listos = conId(nuevos.map((x) => [x.fecha, x.concepto, x.importe, x.detalle]), veces);
    const imp = Almacen.leer("movimientos", { hasta: null, lista: [] });
    const bien = Almacen.guardar("movimientos", { hasta: [imp.hasta, hastaArchivo].filter(Boolean).sort().pop(), lista: [...imp.lista, ...listos] });
    recargar();
    return bien ? listos : null;
  }

  function cumple(mov, [texto, , si = {}]) {
    if (si.sinDetalle && mov.detalle) return false;
    const t = limpiar(texto) + (texto.endsWith(" ") ? " " : "");
    const textos = [mov.concepto, mov.detalle].filter(Boolean).map((x) => `${limpiar(x)} `);
    if (!textos.some((c) => (t.startsWith("^") ? c.startsWith(t.slice(1)) : c.includes(t)))) return false;
    if (si.importe !== undefined && Math.abs(Math.abs(mov.importe) - si.importe) > 0.005) return false;
    const dia = Number(mov.fecha.slice(8));
    return !si.dias || (dia >= si.dias[0] && dia <= si.dias[1]);
  }

  // "TIENDA CENTRO 0042" y "TIENDA CENTRO 0051" son la misma: los números no cuentan.
  const claveRegla = (mov) => {
    const todo = limpiar(`${mov.concepto} ${mov.detalle || ""}`);
    return todo.split(" ").filter((p) => !/\d/.test(p)).join(" ") || todo;
  };
  const reglaDe = (mov) => Datos.reglas.find((r) => cumple(mov, r));
  const propias = () => Almacen.leer("reglas", {}); // las que has ido enseñando: concepto → sitio
  const esSuelto = (mov) => Datos.sinRegla.some((t) => limpiar(`${mov.concepto} ${mov.detalle || ""}`).includes(limpiar(t)));

  function sitioDe(mov) {
    const elegido = Almacen.leer("clasificados", {})[mov.id];
    if (elegido) return elegido;
    if (Datos.clasificados[mov.id]) return Datos.clasificados[mov.id];
    const r = reglaDe(mov);
    if (r) return r[1];
    return esSuelto(mov) ? "revisar" : propias()[limpiar(mov.concepto)] || propias()[claveRegla(mov)] || "revisar";
  }

  // Guarda tu elección. Si el concepto no tenía regla, la aprende para la próxima vez.
  function elegir(id, sitio) {
    const mov = movimientos.find((x) => x.id === id);
    if (!mov) return;
    const sueltos = { ...Almacen.leer("clasificados", {}) };
    if (esSuelto(mov) || reglaDe(mov)) {
      sueltos[id] = sitio;
      Almacen.guardar("clasificados", sueltos);
    } else {
      const reglas = { ...propias() };
      delete reglas[limpiar(mov.concepto)];
      if (sitio === "revisar") delete reglas[claveRegla(mov)];
      else reglas[claveRegla(mov)] = sitio;
      Almacen.guardar("reglas", reglas);
    }
  }

  const todosDelMes = (mes) => movimientos.filter((x) => x.fecha.startsWith(mes)).map((x) => ({ ...x, sitio: sitioDe(x) }));
  // Los gastos cuentan desde el día que elegiste; lo anterior sigue guardado para no repetirlo al importar.
  const cuenta = (x) => x.fecha >= (Datos.gastosDesde || "");
  const delMes = (mes) => todosDelMes(mes).filter(cuenta);
  // Una categoría que quitaste sigue contando para lo que ya tenías apuntado en ella.
  const esDiaADia = (sitio) => Datos.CATEGORIAS.includes(sitio) || Almacen.leer("categorias", []).some((c) => c.nombre === sitio);

  /* ---------- Fijos: el próximo cobro de cada uno ----------
     Si el banco ya lo ha cobrado por esas fechas, salta al mes siguiente. */
  function proximosCobros(hoy, dias) {
    const hasta = Datos.sumarDias(hoy, dias);
    const lista = [];
    Datos.fijos.filter((x) => x.dia).forEach((x) => {
      const cobrados = movimientos.filter((y) => sitioDe(y) === `fijo:${x.id}`).map((y) => y.fecha);
      for (let i = 0; i < 3; i++) {
        const ultimo = new Date(hoy.getFullYear(), hoy.getMonth() + i + 1, 0).getDate();
        const f = new Date(hoy.getFullYear(), hoy.getMonth() + i, Math.min(x.dia, ultimo));
        if (Datos.clave(f) < Datos.clave(hoy)) continue;
        const [desde, fin] = [Datos.clave(Datos.sumarDias(f, -6)), Datos.clave(Datos.sumarDias(f, 6))];
        if (cobrados.some((c) => c >= desde && c <= fin)) continue;
        if (f <= hasta) lista.push({ ...x, fecha: f });
        break;
      }
    });
    return lista.sort((a, b) => a.fecha - b.fecha);
  }

  const totalFijos = () => Datos.fijos.reduce((s, x) => s + x.importe, 0);

  // Nómina de un mes: la que has pasado, si no la del banco, si no la prevista.
  function nominaDe(mes) {
    if (Datos.nominas[mes]) return { importe: Datos.nominas[mes], real: true };
    const cobrado = todosDelMes(mes).filter((x) => limpiar(x.concepto).includes("NOMINA")).reduce((s, x) => s + x.importe, 0);
    if (cobrado) return { importe: cobrado, real: true };
    return { importe: (Datos.nomina.desde + Datos.nomina.hasta) / 2, real: false };
  }

  return {
    get movimientos() { return movimientos; },
    get hasta() { return hasta && hasta >= (Datos.gastosDesde || "") ? hasta : null; },
    get hayBanco() { return !!hasta; },
    recargar, anadir, cuenta, todosDelMes, delMes, sitioDe, elegir, esSuelto, esDiaADia, proximosCobros, totalFijos, nominaDe,
  };
})();
