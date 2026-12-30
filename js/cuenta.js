/* =========================================================
   Panel de vida · tu cuenta
   Cuánto tienes, qué falta por cobrarse y qué queda libre.

   Se parte del último saldo que has puesto (o del que trae el
   extracto). Desde ahí se restan los gastos que apuntas y los
   cobros que marcas, y se suma lo que entra.
   ========================================================= */

const Cuenta = (() => {
  const redondo = (n) => Math.round(n * 100) / 100;
  const suma = (l) => redondo(l.reduce((s, x) => s + x, 0));
  const mesMas = (mes, n) => { const [a, m] = mes.split("-").map(Number); return Datos.clave(new Date(a, m - 1 + n, 1)).slice(0, 7); };

  // El saldo de partida: el más nuevo entre el tuyo y el de privado/.
  function partida() {
    const mio = Almacen.leer("cuenta");
    return mio && (!Datos.cuenta || mio.creado > Datos.cuenta.creado) ? mio : Datos.cuenta;
  }
  // ¿Pasó después de ese saldo? Entonces aún no está dentro.
  const despues = (x) => { const p = partida(); return x.fecha > p.fecha || (x.creado || 0) > p.creado; };

  const nominas = () => Almacen.leer("nominas-cobradas", {});
  // Hasta qué mes tiene que llegarte el dinero: el de la última nómina, o el actual.
  const mesCubierto = () => [mesDe(HOY), (Datos.cuenta || {}).nominaPara, ...Object.keys(nominas())].filter(Boolean).sort().pop();

  /* ---------- Cobros e ingresos previstos ---------- */
  function previstos(hastaMes) {
    const lista = [];
    const p = partida();
    const primero = [(Datos.cuenta || {}).desdeMes, p.fecha.slice(0, 7)].filter(Boolean).sort().pop();
    for (let mes = primero; mes <= hastaMes; mes = mesMas(mes, 1)) {
      const ultimo = diasDelMes(fechaDeClave(`${mes}-01`));
      const el = (dia) => `${mes}-${String(Math.min(dia || ultimo, ultimo)).padStart(2, "0")}`;
      Datos.fijos.forEach((x) => {
        const cargo = x.cargo || x.importe;
        lista.push({ id: `${x.id}|${mes}`, fijo: x.id, nombre: x.cargo ? x.nombre.replace(" (tu parte)", "") : x.nombre, fecha: el(x.dia), sinDia: !x.dia, importe: -cargo, nota: x.cargo ? "" : x.nota });
        if (x.cargo) lista.push({ id: `${x.id}-vuelta|${mes}`, nombre: `Te devuelven: ${x.nombre.replace(" (tu parte)", "").toLowerCase()}`, fecha: el(null), sinDia: true, importe: redondo(x.cargo - x.importe) });
      });
    }
    const quitados = Almacen.leer("previstos-quitados", {});
    [...Datos.previstos.filter((x) => !quitados[x.id]), ...Almacen.leer("previstos", [])].forEach((x) => lista.push({ ...x, suelto: true }));

    const marcas = Almacen.leer("pagos", {});
    return lista.map((x) => ({ ...x, marca: marcas[x.id] || null, hecho: !!marcas[x.id] || enElSaldo(x) }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.importe - b.importe);
  }

  // Sin marcar, pero el saldo de partida ya lo lleva: es de antes, o el extracto lo trae.
  function enElSaldo(x) {
    const p = partida();
    if (x.sinDia) return !!x.fijo && x.fecha.slice(0, 7) <= p.fecha.slice(0, 7) && Dinero.todosDelMes(x.fecha.slice(0, 7)).some((m) => m.sitio === `fijo:${x.fijo}` && m.fecha <= p.fecha);
    if (x.fecha < p.fecha) return true;
    if (!x.fijo) return false;
    const [a, b] = [-6, 6].map((n) => Datos.clave(Datos.sumarDias(fechaDeClave(x.fecha), n)));
    return Dinero.movimientos.some((m) => m.fecha >= a && m.fecha <= b && m.fecha <= p.fecha && Dinero.sitioDe(m) === `fijo:${x.fijo}`);
  }

  function saldo() {
    const gastos = Almacen.leer("gastos", []).filter(despues).map((g) => -g.importe);
    const pagos = Object.values(Almacen.leer("pagos", {})).filter(Boolean).filter(despues).map((x) => x.importe);
    const cobradas = Object.values(nominas()).filter(Boolean).filter(despues).map((x) => x.importe);
    const reto = Object.values(Reto.marcas()).filter(Boolean).filter(despues).map((x) => -x.importe);
    return suma([partida().valor, ...gastos, ...pagos, ...cobradas, ...reto]);
  }

  function resumen() {
    const mes = mesCubierto();
    const fin = `${mes}-${diasDelMes(fechaDeClave(`${mes}-01`))}`;
    const todos = previstos(mes);
    const dentro = todos.filter((x) => x.fecha <= fin);
    const pendientes = dentro.filter((x) => !x.hecho);
    const tengo = saldo();
    const sale = suma(pendientes.filter((x) => x.importe < 0).map((x) => x.importe));
    const entra = suma(pendientes.filter((x) => x.importe > 0).map((x) => x.importe));
    const libre = redondo(tengo + sale + entra);
    const diaADia = Math.max(0, redondo(Datos.presupuesto - resumenDinero(mes).total));
    const reto = Reto.pendienteHasta(fin);
    return { mes, fin, tengo, sale, entra, libre, diaADia, reto, sobra: redondo(libre - diaADia - reto), pendientes, hechos: dentro.filter((x) => x.hecho && x.marca), luego: todos.filter((x) => x.fecha > fin && !x.hecho) };
  }

  // Lo pagado de una deuda con los cobros marcados, para que «Lo que debes» baje solo.
  const pagadoDe = (id, s) => suma(previstos(mesCubierto()).filter((x) => x.deuda === id && x.hecho && (x.marca ? x.marca.creado > (s.creado || 0) : x.fecha > s.fecha)).map((x) => -x.importe));

  function poner(valor, fecha = CLAVE_HOY) {
    Almacen.guardar("cuenta", { valor: redondo(valor), fecha, creado: Date.now() });
  }

  // Al importar: si el archivo trae el saldo, vale ese. Si no, el que había no se mueve.
  function trasImportar(archivo, antes) {
    if (!Datos.cuenta && !Almacen.leer("cuenta")) return false;
    const { lista } = archivo;
    const [a, z] = [lista[0], lista[lista.length - 1]];
    const nuevoPrimero = a.fecha > z.fecha || (a.fecha === z.fecha && lista.length > 1 && Math.abs(a.saldo - a.importe - lista[1].saldo) < 0.006);
    const ultimo = nuevoPrimero ? a : z;
    if (archivo.cuadra && archivo.hasta >= partida().fecha) { poner(ultimo.saldo, archivo.hasta); return true; }
    const cambio = redondo(antes - saldo());
    if (cambio) { const p = partida(); Almacen.guardar("cuenta", { ...p, valor: redondo(p.valor + cambio), creado: p.creado + 1 }); }
    return false;
  }

  return { get hay() { return !!partida(); }, partida, saldo, resumen, previstos, pagadoDe, poner, trasImportar, mesMas };
})();

/* =========================================================
   La tarjeta
   ========================================================= */
function tarjetaCuenta() {
  const e = Formato.euros2.format;
  const formSaldo = `<form class="form-suelto" id="form-cuenta" novalidate>
      <label class="campo"><span>El saldo que sale ahora en tu banco</span><input name="valor" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>
      ${ERROR}<button type="submit" class="boton">Guardar saldo</button></form>`;
  if (!Cuenta.hay) return { cuerpo: `<p class="vacio">Pon tu saldo y aquí verás qué te queda libre después de los cobros.</p>${formSaldo}`, pastilla: "" };

  const r = Cuenta.resumen();
  const p = Cuenta.partida();
  const mes = Formato.mes.format(fechaDeClave(`${r.mes}-01`));
  const linea = (t, v, clase = "") => `<li class="${clase}"><span>${t}</span><span>${v}</span></li>`;
  const corta = (k) => Formato.mesCorto.format(fechaDeClave(k));
  const fila = (x) => {
    const tarde = !x.hecho && !x.sinDia && x.fecha < CLAVE_HOY;
    return `<li class="previsto${x.hecho ? " hecho" : ""}">
        <button type="button" class="check${x.hecho ? " hecho" : ""}" data-accion="cta-pago" data-id="${esc(x.id)}" aria-pressed="${x.hecho}" aria-label="${esc(x.nombre)}, ${e(Math.abs(x.importe))}: ${x.importe > 0 ? "ya ha entrado" : "ya cobrado"}">${icono("check")}</button>
        <span class="previsto-texto"><span class="previsto-nombre">${esc(x.nombre)}</span>
          <small${tarde ? ' class="tarde"' : ""}>${x.sinDia ? "sin día fijo" : corta(x.fecha)}${tarde ? " · ¿ya está? Márcalo" : ""}${x.nota ? ` · ${esc(x.nota)}` : ""}</small></span>
        <span class="movimiento-importe${x.importe > 0 ? " entra" : ""}">${conSigno(x.importe)}</span>
        ${x.suelto && !x.hecho ? botonBorrar("cta-quitar", x.id, x.nombre) : '<span class="mini-hueco"></span>'}
      </li>`;
  };
  const siguiente = Cuenta.mesMas(mesDe(HOY), 1);
  const opciones = [mesDe(HOY), siguiente].map((m) => `<option value="${m}" ${HOY.getDate() >= 20 === (m === siguiente) ? "selected" : ""}>${mayuscula(Formato.mes.format(fechaDeClave(`${m}-01`)))}</option>`).join("");
  const dias = Math.round((fechaDeClave(r.fin) - fechaDeClave([CLAVE_HOY, `${r.mes}-01`].sort().pop())) / 864e5) + 1;

  return {
    cuerpo: `
      <div class="cuenta">
        <div>
          <div class="dinero-cifra"><span class="cifra grande">${e(r.tengo)}</span><span class="suave">en la cuenta</span></div>
          <p class="nota cuenta-fecha">Desde el saldo del ${Formato.fechaCorta.format(fechaDeClave(p.fecha))}, con lo que has apuntado después.</p>
          <ul class="cuentas">
            ${linea(`Falta que te cobren en ${mes}`, e(r.sale))}
            ${r.entra ? linea("Falta que te devuelvan o te paguen", conSigno(r.entra)) : ""}
            ${linea("Te queda libre", e(r.libre), "total")}
            ${linea(`Para el día a día${r.diaADia ? `, unos ${Formato.euros.format(r.diaADia / dias)} al día` : ""}`, e(-r.diaADia))}
            ${r.reto ? linea(`Reto de las 52 semanas, hasta el ${corta(r.fin)}`, e(-r.reto)) : ""}
            ${linea(r.sobra >= 0 ? `Sobraría al acabar ${mes}` : `Faltaría al acabar ${mes}`, e(Math.abs(r.sobra)), "total")}
          </ul>
          <p class="nota">${r.sobra < 0 ? "Con estas cuentas no llegas: recorta en el día a día o mueve algún pago."
            : `De ahí saldría lo que ahorres de más${Datos.inversion ? `, los ${Formato.euros.format(Datos.inversion)} de invertir` : ""} o un pago extra de la tarjeta.`}</p>
          <details class="anadir" data-abrir="saldo"><summary>${icono("cartera")} Poner el saldo de hoy</summary>${formSaldo}</details>
          <details class="anadir" data-abrir="nomina"><summary>${icono("mas")} He cobrado la nómina</summary>
            <form class="form-suelto" id="form-nomina" novalidate>
              <div class="fila-dos"><label class="campo"><span>Cuánto</span><input name="importe" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>
              <label class="campo"><span>Para el mes de</span><select name="mes">${opciones}</select></label></div>
              ${ERROR}<button type="submit" class="boton">Sumar la nómina</button></form></details>
          <details class="anadir" data-abrir="previsto"><summary>${icono("mas")} Añadir un cobro o ingreso previsto</summary>
            <form class="form-suelto" id="form-previsto" novalidate>
              <label class="campo"><span>Qué</span><input name="nombre" maxlength="60" placeholder="Ej.: ITV" autocomplete="off"></label>
              <div class="fila-dos"><label class="campo"><span>Importe</span><input name="importe" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label>
              <label class="campo"><span>Día</span><input type="date" name="fecha" min="${CLAVE_HOY}"></label></div>
              <label class="campo"><span>El dinero</span><select name="signo"><option value="-1">Sale de mi cuenta</option><option value="1">Entra en mi cuenta</option></select></label>
              ${ERROR}<button type="submit" class="boton">Añadir</button></form></details>
          ${bloqueFijos()}
        </div>
        <div>
          <h3 class="subtitulo">Pendiente hasta el ${corta(r.fin)}</h3>
          ${r.pendientes.length ? `<ul class="previstos">${r.pendientes.map(fila).join("")}</ul>` : `<p class="vacio">No queda nada por cobrar en ${mes}.</p>`}
          <p class="nota">Cuando el banco te lo cobre, márcalo y se resta del saldo.</p>
          ${r.luego.length ? `<h3 class="subtitulo cuenta-luego">Más adelante</h3><ul class="previstos">${r.luego.map(fila).join("")}</ul>` : ""}
          ${r.hechos.length ? `<details class="anadir" data-abrir="hechos"><summary>Ya cobrados (${r.hechos.length})</summary><ul class="previstos">${r.hechos.map(fila).join("")}</ul></details>` : ""}
        </div>
      </div>`,
    alerta: r.sobra < 0,
    pastilla: r.sobra < 0 ? `Faltan ${Formato.euros.format(-r.sobra)}` : `${Formato.euros.format(r.libre)} libres`,
  };
}

/* ---------- Tus gastos fijos: quitar los que ya no pagas ---------- */
function bloqueFijos() {
  const todos = Datos.fijosTodos;
  const quitados = todos.filter((x) => !Datos.fijos.includes(x));
  const e = Formato.euros2.format;
  const fila = (x, boton) => `<li class="fijo-fila"><span class="previsto-texto"><span class="previsto-nombre">${esc(x.nombre)}</span><small>${x.dia ? `día ${x.dia}` : "sin día fijo"}</small></span>
      <span class="movimiento-importe">${e(x.importe)}</span>${boton}</li>`;
  const poner = (x) => `<button type="button" class="enlace" data-accion="cta-fijo" data-id="${esc(x.id)}" aria-label="Volver a poner ${esc(x.nombre)}">Volver a poner</button>`;
  return `<details class="anadir" data-abrir="fijos"><summary>${icono("menos")} Quitar gastos fijos</summary>
      <div class="fijos-caja">
        <p class="nota">Ahora tienes ${Datos.fijos.length}: ${e(Dinero.totalFijos())} al mes. Al quitar uno deja de contar en este mes y en los siguientes. En el banco o en la empresa lo tienes que cancelar tú.</p>
        <ul class="previstos">${Datos.fijos.map((x) => fila(x, botonBorrar("cta-fijo", x.id, x.nombre))).join("")}</ul>
        ${quitados.length ? `<h3 class="subtitulo cuenta-luego">Quitados</h3><ul class="previstos">${quitados.map((x) => fila(x, poner(x))).join("")}</ul>` : ""}
      </div></details>`;
}

/* ---------- Categorías que añades ---------- */
function bloqueCategorias() {
  if (Almacen.verEjemplos) return "";
  const mias = Almacen.leer("categorias", []).filter((c) => !c.quitada);
  return `<details class="anadir" data-abrir="categorias"><summary>${icono("mas")} Añadir una categoría</summary>
      <form class="form-suelto" id="form-categoria" novalidate>
        <div class="fila-dos"><label class="campo"><span>Nombre</span><input name="nombre" maxlength="30" placeholder="Ej.: Mascota" autocomplete="off"></label>
        <label class="campo"><span>Límite al mes (opcional)</span><input name="limite" inputmode="decimal" placeholder="0,00 €" autocomplete="off"></label></div>
        <p class="nota">El límite se suma a tu presupuesto del mes, que ahora es de ${Formato.euros.format(Datos.presupuesto)}.</p>
        ${ERROR}<button type="submit" class="boton">Añadir categoría</button>
        ${mias.length ? `<ul class="previstos">${mias.map((c) => `<li class="fijo-fila"><span class="previsto-nombre">${esc(c.nombre)}</span><span class="movimiento-importe">${c.limite ? Formato.euros.format(c.limite) : "sin límite"}</span>${botonBorrar("cta-categoria", c.id, c.nombre)}</li>`).join("")}</ul>` : ""}
      </form></details>`;
}

function accionCuenta(accion, b) {
  const { id } = b.dataset;
  if (accion === "cta-pago") {
    const pagos = { ...Almacen.leer("pagos", {}) };
    if (pagos[id]) delete pagos[id];
    else {
      const x = [...Cuenta.resumen().pendientes, ...Cuenta.resumen().luego].find((y) => y.id === id);
      if (!x) return;
      pagos[id] = { importe: x.importe, fecha: CLAVE_HOY, creado: Date.now() };
    }
    Almacen.guardar("pagos", pagos);
  }
  if (accion === "cta-quitar") {
    if (Datos.previstos.some((x) => x.id === id)) Almacen.guardar("previstos-quitados", { ...Almacen.leer("previstos-quitados", {}), [id]: true });
    else Almacen.guardar("previstos", Almacen.leer("previstos", []).filter((x) => x.id !== id));
  }
  if (accion === "cta-fijo") {
    const q = { ...Almacen.leer("fijos-quitados", {}) };
    if (q[id]) delete q[id]; else q[id] = true;
    Almacen.guardar("fijos-quitados", q);
  }
  if (accion === "cta-categoria") Almacen.guardar("categorias", Almacen.leer("categorias", []).map((c) => (c.id === id ? { ...c, quitada: true } : c)));
  repintar("dinero");
}

const FORMULARIOS_CUENTA = {
  "form-categoria"(form) {
    const nombre = mayuscula(form.nombre.value.trim().replace(/\s+/g, " "));
    const limite = form.limite.value.trim() ? leerImporte(form.limite.value) : 0;
    const igual = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (!nombre) return mostrarError(form, "Escribe el nombre de la categoría.", form.nombre);
    if (Datos.CATEGORIAS.some((c) => igual(c) === igual(nombre))) return mostrarError(form, "Ya tienes una categoría con ese nombre.", form.nombre);
    if (!(limite >= 0)) return mostrarError(form, "Escribe el límite, por ejemplo 40, o déjalo vacío.", form.limite);
    // Si la habías quitado, vuelve la misma, con sus gastos.
    const todas = Almacen.leer("categorias", []);
    const antigua = todas.find((c) => igual(c.nombre) === igual(nombre));
    Almacen.guardar("categorias", antigua ? todas.map((c) => (c === antigua ? { id: c.id, nombre: c.nombre, limite } : c)) : [...todas, { id: `c${Date.now()}`, nombre, limite }]);
    repintar("dinero");
    const elegir = document.querySelector("#form-gasto [name=categoria]");
    if (elegir) elegir.value = antigua ? antigua.nombre : nombre;
  },
  "form-cuenta"(form) {
    const valor = form.valor.value.trim() ? leerImporte(form.valor.value) : NaN;
    if (Number.isNaN(valor)) return mostrarError(form, "Escribe el saldo, por ejemplo 1.250,40.", form.valor);
    Cuenta.poner(valor);
    cerrarDetalle(form);
  },
  "form-nomina"(form) {
    const importe = leerImporte(form.importe.value);
    if (!(importe > 0)) return mostrarError(form, "Escribe lo que has cobrado, por ejemplo 1.850,25.", form.importe);
    const todas = Almacen.leer("nominas-cobradas", {});
    if (todas[form.mes.value]) return mostrarError(form, "Ya habías sumado la nómina de ese mes. Si el saldo no te cuadra, pon el de hoy.", form.mes);
    Almacen.guardar("nominas-cobradas", { ...todas, [form.mes.value]: { importe, fecha: CLAVE_HOY, creado: Date.now() } });
    cerrarDetalle(form);
  },
  "form-previsto"(form) {
    const nombre = form.nombre.value.trim();
    const importe = leerImporte(form.importe.value);
    if (!nombre) return mostrarError(form, "Escribe qué es.", form.nombre);
    if (!(importe > 0)) return mostrarError(form, "Escribe el importe, por ejemplo 45,50.", form.importe);
    if (!form.fecha.value || form.fecha.value < CLAVE_HOY) return mostrarError(form, "Elige el día, de hoy en adelante.", form.fecha);
    Almacen.guardar("previstos", [...Almacen.leer("previstos", []), { id: `p${Date.now()}`, nombre, importe: importe * Number(form.signo.value), fecha: form.fecha.value }]);
    cerrarDetalle(form);
  },
};
function cerrarDetalle(form) {
  const d = form.closest("details");
  if (d) d.open = false;
  repintar("dinero");
}
