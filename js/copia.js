/* =========================================================
   Panel de vida · copia
   Exportar, importar y juntar dos aparatos (móvil y ordenador).
   ========================================================= */

const Copia = (() => {
  const { SEP, DE_ESTE_APARATO, partir, igual } = Almacen;

  // Un nombre al azar para saber de qué aparato viene cada copia.
  function aparato() {
    let id = Almacen.leer("aparato");
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      Almacen.guardar("aparato", id);
    }
    return id;
  }

  function crear() {
    const creada = new Date().toISOString();
    aparato();
    const datos = Almacen.todo();
    // En el ordenador tus datos están en privado/, siempre al día; en el móvil, son de cuando los trajiste.
    const misDatosFecha = window.MIS_DATOS ? creada : Almacen.leer("mis-datos-fecha");
    delete datos["mis-datos"]; // van aparte, en misDatos
    return { app: "panel-de-vida", version: Almacen.VERSION, creada, datos, misDatos: Datos.originales, misDatosFecha };
  }

  // Devuelve la copia lista para usar, o null si el archivo no lo es.
  function abrir(texto) {
    const c = JSON.parse(texto);
    const esObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
    if (!esObjeto(c) || c.app !== "panel-de-vida" || !esObjeto(c.datos)) return null;
    const datos = c.version >= 2 ? c.datos : Almacen.convertirAntiguo(c.datos);
    return { creada: c.creada || null, datos, misDatos: c.misDatos || datos["mis-datos"] || null, misDatosFecha: c.misDatosFecha || c.creada || "" };
  }

  const vacio = (v) => v === undefined || v === false || v === 0 || v === "";
  const esTexto = (ruta) => /^dia:[\d-]+\u001fdiario$/.test(ruta) || ruta.startsWith(`repasos${SEP}`);

  /* ----- Juntar -----
     De cada apunte gana el último cambio. Si has escrito cosas distintas en el diario
     de los dos aparatos sin haberlos juntado antes, se conservan los dos textos. */
  function juntar(copia) {
    const mio = Almacen.todo();
    const suyo = copia.datos;
    const [mm, ms] = [mio.marcas || {}, suyo.marcas || {}];
    const [vistoMio, vistoSuyo] = [mio.visto || {}, suyo.visto || {}];
    const marcas = { ...mm };
    const datos = {};
    DE_ESTE_APARATO.forEach((k) => { if (mio[k] !== undefined) datos[k] = mio[k]; });
    let traidos = 0;

    new Set([...Object.keys(mio), ...Object.keys(suyo)]).forEach((clave) => {
      if (DE_ESTE_APARATO.includes(clave)) return;
      const [a, b] = [partir(clave, mio[clave]), partir(clave, suyo[clave])];
      const queda = new Map();
      new Set([...a.hojas.keys(), ...b.hojas.keys()]).forEach((r) => {
        const [va, vb] = [a.hojas.get(r), b.hojas.get(r)];
        const [ta, tb] = [mm[r] || 0, ms[r] || 0];
        let v = va;
        if (!igual(va, vb)) {
          const sinVer = ta > (vistoSuyo[mio.aparato] || 0) && tb > (vistoMio[suyo.aparato] || 0);
          if (esTexto(r) && va && vb && sinVer && !va.includes(vb)) {
            v = vb.includes(va) ? vb : `${ta < tb ? va : vb}\n${ta < tb ? vb : va}`;
            marcas[r] = Date.now();
          } else {
            const ganaSuyo = ta === tb ? vacio(va) && !vacio(vb) : tb > ta;
            if (ganaSuyo) v = vb;
            marcas[r] = Math.max(ta, tb);
          }
          if (!igual(v, va)) traidos++;
        } else marcas[r] = Math.max(ta, tb);
        if (!marcas[r]) delete marcas[r];
        if (v !== undefined) queda.set(r, v);
      });
      datos[clave] = montar(clave, queda, new Set([...a.listas, ...b.listas]), mio[clave] ?? suyo[clave]);
    });
    // Los movimientos del banco llegan hasta la fecha más reciente de los dos.
    const hastas = [mio, suyo].map((x) => x.movimientos && x.movimientos.hasta).filter(Boolean).sort();
    if (hastas.length) datos.movimientos.hasta = hastas.pop();
    // Lo que se quitó en el otro aparato, aunque aquí ya no estuviera.
    Object.entries(ms).forEach(([r, t]) => { if (t > (marcas[r] || 0)) marcas[r] = t; });

    datos.marcas = marcas;
    datos.visto = unirVisto(vistoMio, suyo, copia.creada);
    return { datos, traidos: traidos + ponerMisDatos(datos, copia) };
  }

  // Vuelve a montar lo que se había partido en apuntes sueltos.
  function montar(clave, hojas, listas, ejemplo) {
    if (hojas.has(clave)) return hojas.get(clave);
    const base = listas.has(clave) || Array.isArray(ejemplo) ? [] : {};
    const cajas = new Map([[clave, base]]);
    const caja = (ruta) => {
      if (cajas.has(ruta)) return cajas.get(ruta);
      const corte = ruta.lastIndexOf(SEP);
      const nueva = listas.has(ruta) ? [] : {};
      caja(ruta.slice(0, corte))[ruta.slice(corte + 1)] = nueva;
      cajas.set(ruta, nueva);
      return nueva;
    };
    listas.forEach((r) => caja(r)); // una lista que se queda vacía sigue siendo lista
    hojas.forEach((v, ruta) => {
      const corte = ruta.lastIndexOf(SEP);
      const padre = caja(ruta.slice(0, corte));
      if (Array.isArray(padre)) padre.push(v); else padre[ruta.slice(corte + 1)] = v;
    });
    return base;
  }

  const unirVisto = (visto, suyo, creada) => {
    const nuevo = { ...visto };
    Object.entries(suyo.visto || {}).forEach(([k, t]) => { nuevo[k] = Math.max(nuevo[k] || 0, t); });
    if (suyo.aparato && creada) nuevo[suyo.aparato] = Math.max(nuevo[suyo.aparato] || 0, Date.parse(creada) || 0);
    return nuevo;
  };

  // Hábitos, plan, banco de privado/ y Garmin: se queda lo más reciente. Devuelve 1 si ha cambiado algo.
  function ponerMisDatos(datos, copia) {
    if (!copia.misDatos || (datos["mis-datos"] && copia.misDatosFecha <= (datos["mis-datos-fecha"] || ""))) return 0;
    const cambia = !window.MIS_DATOS && !igual(datos["mis-datos"], copia.misDatos);
    datos["mis-datos"] = copia.misDatos;
    datos["mis-datos-fecha"] = copia.misDatosFecha;
    return cambia ? 1 : 0;
  }

  function sustituir(copia) {
    const datos = { ...copia.datos, aparato: aparato(), visto: unirVisto({}, copia.datos, copia.creada) };
    delete datos["mis-datos"];
    if (copia.misDatos) ponerMisDatos(datos, copia);
    else ["mis-datos", "mis-datos-fecha"].forEach((k) => { if (Almacen.leer(k)) datos[k] = Almacen.leer(k); }); // sin plan en la copia, se queda el de aquí
    return datos;
  }

  /* ----- La ventana que pregunta ----- */
  function ventana(titulo, texto, botones) {
    const d = document.createElement("dialog");
    d.className = "dialogo";
    d.innerHTML = `<h2>${titulo}</h2>${texto}<div class="dialogo-botones">${botones.map((b, i) => `<button type="button" class="${i ? "boton-suave" : "boton"}" data-i="${i}">${b.texto}</button>`).join("")}</div>`;
    d.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-i]");
      if (!b) return;
      d.close();
      const { al } = botones[Number(b.dataset.i)];
      if (al) al();
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  }

  function terminar(datos, titulo, texto) {
    if (!Almacen.reemplazar(datos)) {
      ventana("No cabe la copia", "<p>El navegador no tiene sitio para guardarla. Todo sigue como estaba.</p>", [{ texto: "Cerrar" }]);
      return;
    }
    const d = ventana(titulo, texto, [{ texto: "Ver el panel" }]);
    d.addEventListener("close", () => location.reload());
  }

  function preguntar(copia) {
    const cuando = copia.creada ? Formato.fechaCorta.format(new Date(copia.creada)) : "sin fecha";
    const nadaAqui = Datos.faltan && !Object.keys(Almacen.todo()).some((k) => !DE_ESTE_APARATO.includes(k));
    const poner = () => terminar(sustituir(copia), "Copia puesta", `<p>Ya tienes lo de la copia del ${cuando}.</p>`);
    if (nadaAqui) { poner(); return; }
    ventana(`Copia del ${cuando}`, `<p><strong>Juntar</strong> suma lo de la copia a lo que tienes aquí. Si algo está distinto, vale el último cambio.</p>
      <p><strong>Cambiar todo</strong> borra lo que tienes aquí y deja solo la copia.</p>`, [
      { texto: "Juntar", al: () => {
        const { datos, traidos } = juntar(copia);
        terminar(datos, "Todo junto", `<p>${traidos ? (traidos === 1 ? "Se ha traído 1 cambio." : `Se han traído ${traidos} cambios.`) : "No había nada nuevo: ya lo tenías todo."}</p>
          <p>Para que el otro aparato quede igual, exporta una copia aquí e impórtala allí.</p>`);
      } },
      { texto: "Cambiar todo por la copia", al: () => ventana("¿Seguro?", "<p>Se borrará lo que tienes apuntado aquí. No se puede deshacer.</p>", [{ texto: "No, dejarlo como está" }, { texto: "Sí, cambiar todo", al: poner }]) },
      { texto: "Cancelar" },
    ]);
  }

  return { crear, abrir, juntar, preguntar };
})();
