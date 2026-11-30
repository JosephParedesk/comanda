// Estación de mesero: el plano de mesas y, al tocar una, su pedido general.
// Las piezas de abajo (Mesas, Cuenta, Listos) también las usa el celular del mesero.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  comandasDe, cuentaAbiertaDeMesa, entregarComanda, enviarComanda, estadoMesa, minutosDesde, pedirCuenta, pesos, plato, totalCuenta, useTienda,
} from "../tienda.js";
import { Estado, Lineas, Menu, totalLineas, usePedido, useReloj } from "../componentes.jsx";

const NOMBRE_ESTADO = { libre: "Libre", ocupada: "Ocupada", por_pagar: "Pidió la cuenta" };

export function Mesas({ s, elegida, onElegir, compacto = false }) {
  const zonas = [...new Set(s.mesas.map((m) => m.zona))];
  return zonas.map((z) => (
    <section key={z} className="zona">
      <h3>{z}</h3>
      <ul className={`mesas ${compacto ? "mesas--compacto" : ""}`}>
        {s.mesas.filter((m) => m.zona === z).map((m) => {
          const est = estadoMesa(s, m.id);
          const c = cuentaAbiertaDeMesa(s, m.id);
          const listos = c ? comandasDe(s, c.id).filter((k) => k.estado === "listo").length : 0;
          return (
            <li key={m.id}>
              <motion.button type="button" layout whileTap={{ scale: 0.96 }} aria-pressed={elegida === m.id}
                className={`mesa mesa--${est} ${elegida === m.id ? "mesa--elegida" : ""}`} onClick={() => onElegir(m.id)}>
                <span className="mesa__numero">Mesa {m.numero}</span>
                <span className="mesa__sillas" aria-label={`${m.sillas} sillas`}>
                  {Array.from({ length: m.sillas }, (_, i) => <i key={i} />)}
                </span>
                <span className="mesa__estado">{NOMBRE_ESTADO[est]}</span>
                {c && <span className="mesa__total">{pesos(totalCuenta(s, c))} · {minutosDesde(c.abierta)} min</span>}
                {listos > 0 && <motion.span className="mesa__aviso" initial={{ scale: 0 }} animate={{ scale: 1 }}>{listos} listo{listos > 1 ? "s" : ""}</motion.span>}
              </motion.button>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

/** El pedido general de una cuenta: todas sus comandas con el estado de cada una. */
export function Cuenta({ s, cuenta }) {
  const comandas = comandasDe(s, cuenta.id);
  return (
    <div className="cuenta">
      {comandas.map((k) => (
        <div key={k.id} className="cuenta__comanda">
          <div className="cuenta__cabeza"><span>{k.mesero} · hace {minutosDesde(k.creada)} min</span><Estado estado={k.estado} /></div>
          <ul>
            {k.items.map((i, j) => (
              <li key={j}><span>{i.cantidad} × {plato(s, i.platoId)?.nombre ?? "Plato retirado"}{i.nota && <em> — {i.nota}</em>}</span><span>{pesos(i.precio * i.cantidad)}</span></li>
            ))}
          </ul>
        </div>
      ))}
      <p className="cuenta__total"><span>{cuenta.tipo === "mesa" ? "Total de la mesa" : "Total a cobrar"}</span><strong>{pesos(totalCuenta(s, cuenta))}</strong></p>
    </div>
  );
}

/** Lo que cocina terminó y falta llevar a la mesa. */
export function Listos({ s }) {
  const listos = s.comandas.filter((k) => k.estado === "listo" && s.cuentas.find((c) => c.id === k.cuentaId)?.tipo === "mesa");
  return (
    <section className="listos" aria-live="polite">
      <h3>Para llevar a la mesa {listos.length > 0 && <span className="burbuja">{listos.length}</span>}</h3>
      {listos.length === 0 && <p className="vacio">Nada pendiente. Cuando cocina marque un pedido como listo, aparece aquí.</p>}
      <AnimatePresence initial={false}>
        {listos.map((k) => {
          const mesa = s.mesas.find((m) => m.id === s.cuentas.find((c) => c.id === k.cuentaId).mesaId);
          return (
            <motion.div key={k.id} className="listo" layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <span><strong>Mesa {mesa?.numero}</strong> · {k.items.map((i) => `${i.cantidad} ${plato(s, i.platoId)?.nombre}`).join(", ")}</span>
              <button type="button" className="boton boton--pequeno" onClick={() => entregarComanda(k.id)}>Entregado</button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>
  );
}

/** Agregar platos a una mesa: menú + líneas + enviar. */
export function TomarPedido({ s, mesaId, mesero, usuarioId, compacto, onEnviado }) {
  const pedido = usePedido();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  // Si el servidor rechaza el pedido (un plato se agotó, se cayó la señal), los platos no se pierden.
  const enviar = async () => {
    setEnviando(true);
    setError("");
    try {
      await enviarComanda({ mesaId, items: pedido.lineas, mesero, usuarioId });
      pedido.vaciar();
      onEnviado?.();
    } catch (e) { setError(e.message); } finally { setEnviando(false); }
  };
  return (
    <div className="tomar">
      <Menu menu={s.menu} onAgregar={pedido.agregar} compacto={compacto} />
      <Lineas s={s} pedido={pedido} />
      {error && <p className="error">{error}</p>}
      {pedido.lineas.length > 0 && (
        <motion.button className="boton boton--ancho" type="button" onClick={enviar} disabled={enviando} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.97 }}>
          {enviando ? "Enviando…" : `Enviar a ${s.config.cajaAntesDeCocina ? "caja" : "cocina"}`} · {pesos(totalLineas(s, pedido.lineas))}
        </motion.button>
      )}
    </div>
  );
}

export default function Estacion() {
  const s = useTienda();
  useReloj();
  const [elegida, setElegida] = useState(null);
  const [agregando, setAgregando] = useState(false);
  const mesa = s.mesas.find((m) => m.id === elegida);
  const cuenta = mesa && cuentaAbiertaDeMesa(s, mesa.id);
  const conteo = (e) => s.mesas.filter((m) => estadoMesa(s, m.id) === e).length;

  return (
    <div className="estacion">
      <div className="estacion__plano">
        <div className="estacion__resumen">
          <h1>Mesas</h1>
          <p><span className="punto punto--libre" /> {conteo("libre")} libres <span className="punto punto--ocupada" /> {conteo("ocupada")} ocupadas <span className="punto punto--por_pagar" /> {conteo("por_pagar")} por pagar</p>
        </div>
        <Mesas s={s} elegida={elegida} onElegir={(id) => { setElegida(id); setAgregando(false); }} />
        <Listos s={s} />
      </div>
      <aside className="estacion__panel">
        <AnimatePresence mode="popLayout" initial={false}>
          {!mesa ? (
            <motion.p key="nada" className="vacio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Toca una mesa para ver su pedido o abrirla.</motion.p>
          ) : (
            <motion.div key={mesa.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2>Mesa {mesa.numero} <small>{mesa.sillas} sillas · {mesa.zona}</small></h2>
              {cuenta && <Cuenta s={s} cuenta={cuenta} />}
              {agregando || !cuenta
                ? <TomarPedido s={s} mesaId={mesa.id} mesero="Estación" onEnviado={() => setAgregando(false)} />
                : (
                  <div className="acciones">
                    <button className="boton" type="button" onClick={() => setAgregando(true)}>Agregar platos</button>
                    {!cuenta.pidioCuenta && <button className="boton boton--fantasma" type="button" onClick={() => pedirCuenta(cuenta.id)}>Pedir la cuenta</button>}
                    {cuenta.pidioCuenta && <p className="pista">Caja ya tiene esta cuenta para cobrar.</p>}
                  </div>
                )}
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </div>
  );
}
