// La web del restaurante: el cliente arma su pedido, deja sus datos y sigue el domicilio en vivo.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { crearDomicilio, etapaDomicilio, pesos, useTienda } from "../tienda.js";
import { Aviso, Lineas, Menu, totalLineas, usePedido } from "../componentes.jsx";

const MIO = "comanda-mi-pedido";
const ETAPAS = [
  ["recibido", "Recibido", "El restaurante tiene tu pedido."],
  ["en_cocina", "En cocina", "Están preparando tus platos."],
  ["listo", "Listo", "Empacado, esperando al domiciliario."],
  ["en_camino", "En camino", "Va para tu dirección."],
  ["entregado", "Entregado", "¡Buen provecho!"],
];

export default function Cliente() {
  const s = useTienda();
  const [miPedido, setMiPedido] = useState(() => localStorage.getItem(MIO));
  const cuenta = s.cuentas.find((c) => c.id === miPedido);

  if (cuenta) return <Seguimiento s={s} cuenta={cuenta} onNuevo={() => { localStorage.removeItem(MIO); setMiPedido(null); }} />;
  if (!s.config.domicilios) {
    return <Aviso titulo="Hoy no estamos recibiendo domicilios">
      <p>{s.config.nombre} apagó los pedidos a domicilio desde el administrador. Puedes prenderlos en la vista Administrador.</p>
    </Aviso>;
  }
  return <Pedir s={s} onPedido={(id) => { localStorage.setItem(MIO, id); setMiPedido(id); }} />;
}

function Pedir({ s, onPedido }) {
  const pedido = usePedido();
  const [datos, setDatos] = useState({ nombre: "", telefono: "", direccion: "", pago: "efectivo" });
  const [error, setError] = useState("");
  const subtotal = totalLineas(s, pedido.lineas);
  const unidades = pedido.lineas.reduce((a, l) => a + l.cantidad, 0);
  const campo = (k) => ({ value: datos[k], onChange: (e) => setDatos({ ...datos, [k]: e.target.value }) });

  const enviar = (e) => {
    e.preventDefault();
    try { onPedido(crearDomicilio({ cliente: datos, items: pedido.lineas })); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="cliente">
      <section className="cliente__portada">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>{s.config.nombre}</motion.h1>
        <p>Comida colombiana hecha en casa. Domicilio por {pesos(s.config.costoDomicilio)} en 40 minutos o menos.</p>
      </section>
      <div className="cliente__cuerpo">
        <Menu menu={s.menu} onAgregar={pedido.agregar} />
        <aside className="carrito" aria-label="Tu pedido">
          <h2>Tu pedido {unidades > 0 && <motion.span key={unidades} className="burbuja" initial={{ scale: 1.6 }} animate={{ scale: 1 }}>{unidades}</motion.span>}</h2>
          <Lineas s={s} pedido={pedido} />
          {pedido.lineas.length > 0 && (
            <form className="formulario" onSubmit={enviar}>
              <dl className="totales">
                <div><dt>Platos</dt><dd>{pesos(subtotal)}</dd></div>
                <div><dt>Domicilio</dt><dd>{pesos(s.config.costoDomicilio)}</dd></div>
                <div className="totales__total"><dt>Total</dt><dd>{pesos(subtotal + s.config.costoDomicilio)}</dd></div>
              </dl>
              <label>Nombre<input required {...campo("nombre")} autoComplete="name" /></label>
              <label>Teléfono<input required {...campo("telefono")} inputMode="tel" autoComplete="tel" /></label>
              <label>Dirección<input required {...campo("direccion")} autoComplete="street-address" placeholder="Calle, número, apto o barrio" /></label>
              <fieldset className="opciones">
                <legend>Pagas al recibir con</legend>
                {[["efectivo", "Efectivo"], ["transferencia", "Transferencia"], ["datafono", "Tarjeta (datáfono)"]].map(([v, t]) => (
                  <label key={v} className="chip"><input type="radio" name="pago" value={v} checked={datos.pago === v} onChange={campo("pago").onChange} />{t}</label>
                ))}
              </fieldset>
              {error && <p className="error">{error}</p>}
              <motion.button className="boton" type="submit" whileTap={{ scale: 0.97 }}>Hacer el pedido</motion.button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function Seguimiento({ s, cuenta, onNuevo }) {
  const etapa = etapaDomicilio(s, cuenta);
  const actual = ETAPAS.findIndex(([e]) => e === etapa);
  return (
    <div className="seguimiento">
      <p className="seguimiento__numero">Pedido #{cuenta.numero}</p>
      <h1>{ETAPAS[actual][1]}</h1>
      <p>{ETAPAS[actual][2]}</p>
      <ol className="etapas">
        {ETAPAS.map(([e, t], i) => (
          <li key={e} className={i <= actual ? "hecha" : ""}>
            <motion.span className="etapas__punto" animate={{ scale: i === actual ? [1, 1.25, 1] : 1 }} transition={{ repeat: i === actual && etapa !== "entregado" ? Infinity : 0, duration: 1.4 }} />
            {t}
          </li>
        ))}
      </ol>
      <motion.div className="etapas__barra" initial={false} animate={{ scaleX: actual / (ETAPAS.length - 1) }} />
      <AnimatePresence>
        {etapa === "entregado" && (
          <motion.button className="boton" type="button" onClick={onNuevo} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Hacer otro pedido</motion.button>
        )}
      </AnimatePresence>
      <p className="pista">Abre <a href="#/cocina" target="_blank">Cocina</a> y <a href="#/caja" target="_blank">Caja</a> en otras pestañas y mueve el pedido: aquí verás cada paso al instante.</p>
    </div>
  );
}
