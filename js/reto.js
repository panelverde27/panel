/* =========================================================
   Panel de vida · reto de las 52 semanas
   La primera semana apartas 52 €, la siguiente 51 €… y la
   última 1 €. Al marcar una, ese dinero sale de «Tu cuenta».
   Las semanas van de lunes a domingo; la 1 es la del 4 de enero.
   ========================================================= */

const Reto = (() => {
  const anio = Math.max(Datos.anioObjetivos, 2027); // el reto empieza en 2027, aunque el panel esté vacío
  const enero4 = new Date(anio, 0, 4);
  const lunes1 = Datos.sumarDias(enero4, -((enero4.getDay() + 6) % 7));
  const SEMANAS = Array.from({ length: 52 }, (_, i) => ({
    n: i + 1, id: `${anio}-${String(i + 1).padStart(2, "0")}`, importe: 52 - i,
    desde: Datos.clave(Datos.sumarDias(lunes1, i * 7)), hasta: Datos.clave(Datos.sumarDias(lunes1, i * 7 + 6)),
  }));
  const suma = (l) => l.reduce((s, x) => s + x.importe, 0);
  const marcas = () => Almacen.leer("reto52", {});

  function estado() {
    const m = marcas();
    const semanas = SEMANAS.map((s) => ({ ...s, hecha: !!m[s.id], actual: s.desde <= CLAVE_HOY && CLAVE_HOY <= s.hasta, atrasada: !m[s.id] && s.hasta < CLAVE_HOY }));
    const hechas = semanas.filter((s) => s.hecha);
    return { semanas, hechas, guardado: suma(hechas), total: suma(SEMANAS), atrasadas: semanas.filter((s) => s.atrasada), actual: semanas.find((s) => s.actual) || null };
  }
  // Lo que falta por apartar de las semanas que empiezan hasta ese día.
  const pendienteHasta = (fin) => suma(estado().semanas.filter((s) => !s.hecha && s.desde <= fin));

  function cambiar(id) {
    const m = { ...marcas() };
    const s = SEMANAS.find((x) => x.id === id);
    if (!s) return;
    if (m[id]) delete m[id];
    else m[id] = { importe: s.importe, fecha: CLAVE_HOY, creado: Date.now() };
    Almacen.guardar("reto52", m);
  }
  return { SEMANAS, suma, marcas, estado, pendienteHasta, cambiar };
})();

function tarjetaReto() {
  const r = Reto.estado();
  const e = Formato.euros.format;
  const corta = (k) => Formato.mesCorto.format(fechaDeClave(k));
  const primera = r.semanas[0];
  const acabado = r.hechas.length === 52;
  const toca = r.actual || (CLAVE_HOY < primera.desde ? primera : null);

  const destacada = acabado ? `<p class="reto-toca"><strong>¡Reto conseguido!</strong> Has apartado ${e(r.total)}.</p>`
    : !toca ? `<p class="reto-toca">El año ha terminado: has apartado ${e(r.guardado)}.</p>`
    : `<div class="reto-toca">
        <div><span class="suave">${toca.actual ? "Esta semana" : "Empieza el lunes"} · del ${corta(toca.desde)} al ${corta(toca.hasta)}</span>
          <strong>${toca.hecha ? `${e(toca.importe)} apartados` : `Aparta ${e(toca.importe)}`}</strong></div>
        <button type="button" class="${toca.hecha ? "boton-suave" : "boton"}" data-accion="reto" data-id="${toca.id}">${toca.hecha ? "Desmarcar" : "Ya lo he apartado"}</button>
      </div>`;
  const atraso = r.atrasadas.length ? `<p class="reto-atraso">${r.atrasadas.length === 1 ? "Te queda 1 semana" : `Te quedan ${r.atrasadas.length} semanas`} por ponerte al día: ${e(Reto.suma(r.atrasadas))}.</p>` : "";

  const casilla = (s) => `<button type="button" class="reto-semana${s.hecha ? " hecha" : ""}${s.actual ? " actual" : ""}${s.atrasada ? " atrasada" : ""}" data-accion="reto" data-id="${s.id}"
      aria-pressed="${s.hecha}" aria-label="Semana ${s.n}, del ${corta(s.desde)} al ${corta(s.hasta)}: ${e(s.importe)}${s.atrasada ? ", sin marcar" : ""}" title="Semana ${s.n}: del ${corta(s.desde)} al ${corta(s.hasta)}">
      <strong>${e(s.importe)}</strong><small>${corta(s.desde)}</small></button>`;

  return {
    cuerpo: `
      <div class="dinero-cifra"><span class="cifra grande">${e(r.guardado)}</span><span class="suave">apartados de ${e(r.total)}</span></div>
      <div class="barra barra-dinero"><span style="width:${(r.guardado / r.total) * 100}%"></span></div>
      ${destacada}${atraso}
      <div class="reto-semanas">${r.semanas.map(casilla).join("")}</div>
      <p class="nota">Toca una semana cuando pases el dinero a tu cuenta aparte${Datos.fijosTodos?.length ? ": se resta del saldo de «Tu cuenta»" : ""}. Si te equivocas, tócala otra vez.</p>`,
    pastilla: `${r.hechas.length} de 52 semanas`,
  };
}
