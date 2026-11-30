// Caja: aprueba pedidos (si el administrador lo pide), cobra mesas y domicilios y cierra el día.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  aprobarComanda, cobrar, comandasDe, costoEnvio, despachar, nombreCuenta, paraRecoger, etapaDomicilio, minutosDesde, pesos, plato, rechazarComanda, subtotal, totalCuenta, useTienda,
} from "../tienda.js";
import { Aviso, useReloj } from "../componentes.jsx";
import { Cuenta } from "./Estacion.jsx";

const METODOS = [["efectivo", "Efectivo"], ["tarjeta", "Tarjeta"], ["nequi", "Nequi"], ["transferencia", "Transferencia"]];
const ETAPA = { recibido: "Recibido", en_cocina: "En cocina", listo: "Listo para despachar", en_camino: "En camino" };

export default function Caja() {
  const s = useTienda();
  useReloj();
  const [elegida, setElegida] = useState(null);
  const abiertas = s.cuentas.filter((c) => !c.pagada).sort((a, b) => (b.pidioCuenta ? 1 : 0) - (a.pidioCuenta ? 1 : 0) || a.abierta - b.abierta);
  const porAprobar = s.comandas.filter((k) => k.estado === "por_aprobar");
  const cuenta = abiertas.find((c) => c.id === elegida);
  const nombre = (c) => nombreCuenta(s, c);

  return (
    <div className="caja">
      <div className="caja__lista">
        <Resumen s={s} />
        {porAprobar.length > 0 && (
          <section className="aprobar">
            <h2>Por aprobar <span className="burbuja">{porAprobar.length}</span></h2>
            <AnimatePresence initial={false}>
              {porAprobar.map((k) => {
                const c = s.cuentas.find((x) => x.id === k.cuentaId);
                return (
                  <motion.div key={k.id} className="aprobar__item" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <span><strong>{c ? nombre(c) : ""}</strong> · {k.items.map((i) => `${i.cantidad} ${plato(s, i.platoId)?.nombre}`).join(", ")} · {pesos(subtotal(k.items))}</span>
                    <span className="acciones">
                      <button className="boton boton--pequeno" type="button" onClick={() => aprobarComanda(k.id)}>Aprobar</button>
                      <button className="boton boton--pequeno boton--fantasma" type="button" onClick={() => rechazarComanda(k.id)}>Rechazar</button>
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </section>
        )}
        <h2>Cuentas abiertas</h2>
        {abiertas.length === 0 && <p className="vacio">No hay cuentas abiertas.</p>}
        <ul className="cuentas">
          {abiertas.map((c) => (
            <motion.li key={c.id} layout>
              <button type="button" className={`cuentas__item ${c.id === elegida ? "cuentas__item--elegida" : ""}`} onClick={() => setElegida(c.id)}>
                <strong>{nombre(c)}</strong>
                <span>{c.tipo === "domicilio" ? (paraRecoger(c) && etapaDomicilio(s, c) === "listo" ? "Listo, lo recogen" : ETAPA[etapaDomicilio(s, c)]) : c.pidioCuenta ? "Pidió la cuenta" : `Abierta hace ${minutosDesde(c.abierta)} min`}</span>
                <b>{pesos(totalCuenta(s, c))}</b>
              </button>
            </motion.li>
          ))}
        </ul>
      </div>
      <aside className="caja__cobro">
        <AnimatePresence mode="popLayout" initial={false}>
          {cuenta
            ? <motion.div key={cuenta.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Cobro s={s} cuenta={cuenta} titulo={nombre(cuenta)} onCobrada={() => setElegida(null)} />
              </motion.div>
            : <motion.div key="nada" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><Aviso titulo="Elige una cuenta"><p>Las mesas que pidieron la cuenta salen primero.</p></Aviso></motion.div>}
        </AnimatePresence>
      </aside>
    </div>
  );
}

function Cobro({ s, cuenta, titulo, onCobrada }) {
  const esMesa = cuenta.tipo === "mesa";
  const [conPropina, setConPropina] = useState(esMesa);
  const [metodo, setMetodo] = useState(cuenta.cliente?.pago === "transferencia" ? "transferencia" : cuenta.cliente?.pago === "datafono" ? "tarjeta" : "efectivo");
  const [personas, setPersonas] = useState(1);
  const base = totalCuenta(s, cuenta);
  const propina = conPropina ? Math.round((base * s.config.propinaSugerida) / 100 / 100) * 100 : 0;
  const total = base + propina;
  const etapa = cuenta.tipo === "domicilio" ? etapaDomicilio(s, cuenta) : null;
  const recoger = paraRecoger(cuenta);
  // Lo que se recoge en el local se cobra al entregarlo en el mostrador; lo que va a casa, cuando sale.
  const sePuedeCobrar = esMesa || etapa === "en_camino" || (recoger && etapa === "listo");
  const pendientesCocina = comandasDe(s, cuenta.id).some((k) => k.estado !== "entregado" && k.estado !== "listo");

  return (
    <div className="cobro">
      <h2>{titulo}</h2>
      {cuenta.cliente && (
        <p className="cobro__cliente">{cuenta.cliente.nombre} · {cuenta.cliente.telefono}<br />{cuenta.cliente.direccion}<br />Paga con {cuenta.cliente.pago}</p>
      )}
      <Cuenta s={s} cuenta={cuenta} />
      {costoEnvio(s, cuenta) > 0 && <p className="cuenta__total"><span>Incluye domicilio</span><span>{pesos(costoEnvio(s, cuenta))}</span></p>}
      {cuenta.cupon && <p className="cuenta__total"><span>Incluye cupón {cuenta.cupon.codigo}</span><span>−{pesos(cuenta.cupon.descuento)}</span></p>}

      {etapa === "listo" && !recoger && <button className="boton boton--ancho" type="button" onClick={() => despachar(cuenta.id)}>Despachar con el domiciliario</button>}
      {etapa && !sePuedeCobrar && etapa !== "listo" && <p className="pista">{recoger ? "Se cobra cuando el pedido esté listo y lo recojan." : "Se cobra cuando el domicilio esté en camino."}</p>}

      {sePuedeCobrar && (
        <>
          {esMesa && (
            <label className="interruptor">
              <input type="checkbox" checked={conPropina} onChange={(e) => setConPropina(e.target.checked)} />
              <span>Propina sugerida {s.config.propinaSugerida}% · {pesos(propina)}</span>
            </label>
          )}
          <fieldset className="opciones">
            <legend>Medio de pago</legend>
            {METODOS.map(([v, t]) => <button key={v} type="button" className="chip" aria-pressed={metodo === v} onClick={() => setMetodo(v)}>{t}</button>)}
          </fieldset>
          {esMesa && (
            <div className="dividir">
              <span>Dividir entre</span>
              <span className="cantidad">
                <button type="button" onClick={() => setPersonas(Math.max(1, personas - 1))} aria-label="Una persona menos">−</button>
                <b>{personas}</b>
                <button type="button" onClick={() => setPersonas(personas + 1)} aria-label="Una persona más">+</button>
              </span>
              {personas > 1 && <span>{pesos(Math.ceil(total / personas / 100) * 100)} c/u</span>}
            </div>
          )}
          {pendientesCocina && esMesa && <p className="pista">Ojo: esta mesa aún tiene platos en cocina.</p>}
          <motion.button className="boton boton--ancho" type="button" whileTap={{ scale: 0.97 }}
            onClick={() => { cobrar(cuenta.id, { metodo, propina }); onCobrada(); }}>
            Cobrar {pesos(total)}{etapa === "en_camino" ? " y cerrar domicilio" : recoger ? " y entregar" : ""}
          </motion.button>
        </>
      )}
    </div>
  );
}

function Resumen({ s }) {
  const inicioDia = new Date().setHours(0, 0, 0, 0);
  const pagadas = s.cuentas.filter((c) => c.pagada && c.pagada.en >= inicioDia);
  const total = pagadas.reduce((a, c) => a + c.pagada.total, 0);
  const propinas = pagadas.reduce((a, c) => a + c.pagada.propina, 0);
  const porMetodo = METODOS.map(([v, t]) => [t, pagadas.filter((c) => c.pagada.metodo === v).reduce((a, c) => a + c.pagada.total, 0)]).filter(([, v]) => v > 0);
  const max = Math.max(1, ...porMetodo.map(([, v]) => v));
  return (
    <section className="resumen">
      <div><small>Ventas de hoy</small><motion.strong key={total} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }}>{pesos(total)}</motion.strong></div>
      <div><small>Cuentas cerradas</small><strong>{pagadas.length}</strong></div>
      <div><small>Propinas</small><strong>{pesos(propinas)}</strong></div>
      <ul className="resumen__metodos">
        {porMetodo.map(([t, v]) => (
          <li key={t}><span>{t}</span><span className="resumen__barra"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: v / max }} /></span><span>{pesos(v)}</span></li>
        ))}
      </ul>
    </section>
  );
}
