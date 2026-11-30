// La web del restaurante: portada, categorías, producto de la semana, bebidas, cupones, menú y
// carrito. El cliente elige recoger o domicilio, aplica un cupón y sigue su pedido en vivo.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { aplicarCupon, crearDomicilio, etapaDomicilio, paraRecoger, pesos, useTienda } from "../tienda.js";
import { Lineas, Menu, totalLineas, usePedido } from "../componentes.jsx";
import { Aparece, Categorias, Cupones, Franja, Portada, Precio } from "./cliente/Secciones.jsx";
import { Destacado } from "./cliente/Destacado.jsx";
import { Bebidas } from "./cliente/Bebidas.jsx";

const MIO = "comanda-mi-pedido";

export default function Cliente() {
  const s = useTienda();
  const [miPedido, setMiPedido] = useState(() => localStorage.getItem(MIO));
  const cuenta = s.cuentas.find((c) => c.id === miPedido);

  if (cuenta) return <Seguimiento s={s} cuenta={cuenta} onNuevo={() => { localStorage.removeItem(MIO); setMiPedido(null); }} />;
  return <Pedir s={s} onPedido={(id) => { localStorage.setItem(MIO, id); setMiPedido(id); window.scrollTo({ top: 0 }); }} />;
}

const irA = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

function Pedir({ s, onPedido }) {
  const pedido = usePedido();
  const [categoria, setCategoria] = useState(s.menu[0]?.categoria);
  const [modalidad, setModalidad] = useState(s.config.domicilios ? "domicilio" : "recoger");
  const [cupon, setCupon] = useState("");
  const [cuponAplicado, setCuponAplicado] = useState("");
  const [datos, setDatos] = useState({ nombre: "", telefono: "", direccion: "", pago: "efectivo" });
  const [error, setError] = useState("");
  const [agregado, setAgregado] = useState(0);

  const domicilio = modalidad === "domicilio";
  const subtotal = totalLineas(s, pedido.lineas);
  const envio = domicilio ? s.config.costoDomicilio : 0;
  const resultadoCupon = cuponAplicado ? aplicarCupon(s, cuponAplicado, subtotal, modalidad) : null;
  const descuento = resultadoCupon?.descuento ?? 0;
  const unidades = pedido.lineas.reduce((a, l) => a + l.cantidad, 0);
  const campo = (k) => ({ value: datos[k], onChange: (e) => setDatos({ ...datos, [k]: e.target.value }) });
  const destacado = s.menu.find((p) => p.nombre === "Doble Fogón") ?? s.menu.find((p) => p.categoria === "Hamburguesas");

  const agregar = (platoId) => { pedido.agregar(platoId); setAgregado((n) => n + 1); };
  const usarCupon = (codigo) => { setCupon(codigo); setCuponAplicado(codigo); setError(""); };
  const elegirModalidad = (m) => { setModalidad(m); irA("menu"); };

  const [enviando, setEnviando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    if (resultadoCupon?.error) { setError(resultadoCupon.error); return; }
    setEnviando(true);
    try {
      onPedido(await crearDomicilio({ cliente: { ...datos, modalidad, direccion: domicilio ? datos.direccion : "" }, items: pedido.lineas, codigoCupon: cuponAplicado || undefined }));
    } catch (err) { setError(err.message); } finally { setEnviando(false); }
  };

  return (
    <div className="cliente">
      <Portada s={s} onModalidad={elegirModalidad} />
      <Franja s={s} />
      <Categorias s={s} onElegir={(c) => { setCategoria(c); irA("menu"); }} />
      <Destacado plato={destacado} onAgregar={agregar} />
      <Bebidas s={s} onAgregar={agregar} />
      <Cupones s={s} onUsar={(c) => { usarCupon(c); setTimeout(() => irA("carrito"), 700); }} usado={cuponAplicado} />

      <section className="cliente__cuerpo" id="menu">
        <div>
          <Aparece as="h2" className="seccion-cli__titulo">El menú</Aparece>
          <Menu menu={s.menu} onAgregar={agregar} categoria={categoria} onCategoria={setCategoria} />
        </div>
        <aside className="carrito" id="carrito" aria-label="Tu pedido">
          <h2>Tu pedido {unidades > 0 && <motion.span key={agregado} className="burbuja" initial={{ scale: 1.8 }} animate={{ scale: 1 }}>{unidades}</motion.span>}</h2>
          <div className="modalidad" role="radiogroup" aria-label="Cómo quieres tu pedido">
            {[["recoger", "Recoger"], ["domicilio", "Domicilio"]].map(([v, t]) => (
              <button key={v} type="button" role="radio" aria-checked={modalidad === v} disabled={v === "domicilio" && !s.config.domicilios}
                onClick={() => setModalidad(v)}>
                {modalidad === v && <motion.span className="modalidad__fondo" layoutId="modalidad" />}
                <span>{t}</span>
              </button>
            ))}
          </div>
          {!s.config.domicilios && <p className="pista">Hoy solo atendemos para recoger en el local.</p>}
          <Lineas s={s} pedido={pedido} />
          {pedido.lineas.length > 0 && (
            <form className="formulario" onSubmit={enviar}>
              <div className="cupon-campo">
                <input placeholder="Código de cupón" value={cupon} onChange={(e) => setCupon(e.target.value.toUpperCase())} aria-label="Código de cupón" />
                <button type="button" className="boton boton--fantasma" onClick={() => usarCupon(cupon)}>Aplicar</button>
              </div>
              <AnimatePresence>
                {resultadoCupon?.error && <motion.p className="error" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>{resultadoCupon.error}</motion.p>}
              </AnimatePresence>
              <dl className="totales">
                <div><dt>Platos</dt><dd><Precio valor={subtotal} /></dd></div>
                {domicilio && <div><dt>Domicilio</dt><dd>{pesos(envio)}</dd></div>}
                <AnimatePresence>
                  {descuento > 0 && (
                    <motion.div className="totales__descuento" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                      <dt>Cupón {cuponAplicado}</dt><dd>−{pesos(descuento)}</dd>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="totales__total"><dt>Total</dt><dd><Precio valor={subtotal + envio - descuento} /></dd></div>
              </dl>
              <label>Nombre<input required {...campo("nombre")} autoComplete="name" /></label>
              <label>Teléfono<input required {...campo("telefono")} inputMode="tel" autoComplete="tel" /></label>
              <AnimatePresence initial={false}>
                {domicilio && (
                  <motion.label initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    Dirección<input required {...campo("direccion")} autoComplete="street-address" placeholder="Calle, número, apto o barrio" />
                  </motion.label>
                )}
              </AnimatePresence>
              <fieldset className="opciones">
                <legend>{domicilio ? "Pagas al recibir con" : "Pagas al recoger con"}</legend>
                {[["efectivo", "Efectivo"], ["transferencia", "Transferencia"], ["datafono", "Tarjeta"]].map(([v, t]) => (
                  <label key={v} className="chip"><input type="radio" name="pago" value={v} checked={datos.pago === v} onChange={campo("pago").onChange} />{t}</label>
                ))}
              </fieldset>
              {error && <p className="error">{error}</p>}
              <motion.button className="boton" type="submit" whileTap={{ scale: 0.97 }} disabled={enviando}>{enviando ? "Enviando…" : domicilio ? "Pedir a domicilio" : "Pedir para recoger"}</motion.button>
            </form>
          )}
        </aside>
      </section>

      <AnimatePresence>
        {unidades > 0 && (
          <motion.button type="button" className="carrito-flotante" onClick={() => irA("carrito")}
            initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}>
            <motion.span key={agregado} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="burbuja">{unidades}</motion.span>
            Ver mi pedido · {pesos(subtotal + envio - descuento)}
          </motion.button>
        )}
      </AnimatePresence>
      <p className="cliente__creditos">Fotos de referencia de Unsplash. Un restaurante real sube las suyas.</p>
    </div>
  );
}

function Seguimiento({ s, cuenta, onNuevo }) {
  const recoger = paraRecoger(cuenta);
  const ETAPAS = [
    ["recibido", "Recibido", "El restaurante tiene tu pedido."],
    ["en_cocina", "En cocina", "Están preparando tus platos."],
    ["listo", recoger ? "Listo para recoger" : "Listo", recoger ? "Pasa por el mostrador, te está esperando." : "Empacado, esperando al domiciliario."],
    ...(recoger ? [] : [["en_camino", "En camino", "Va para tu dirección."]]),
    ["entregado", "Entregado", "¡Buen provecho!"],
  ];
  const etapa = etapaDomicilio(s, cuenta);
  const actual = Math.max(0, ETAPAS.findIndex(([e]) => e === etapa));
  return (
    <div className="seguimiento">
      <p className="seguimiento__numero">Pedido #{cuenta.numero} · {recoger ? "para recoger" : "a domicilio"}</p>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.h1 key={etapa} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>{ETAPAS[actual][1]}</motion.h1>
      </AnimatePresence>
      <p>{ETAPAS[actual][2]}</p>
      <ol className="etapas" style={{ gridTemplateColumns: `repeat(${ETAPAS.length}, 1fr)` }}>
        {ETAPAS.map(([e, t], i) => (
          <li key={e} className={i <= actual ? "hecha" : ""}>
            <motion.span className="etapas__punto" animate={{ scale: i === actual ? [1, 1.25, 1] : 1 }} transition={{ repeat: i === actual && etapa !== "entregado" ? Infinity : 0, duration: 1.4 }} />
            {t}
          </li>
        ))}
      </ol>
      <motion.div className="etapas__barra" initial={false} animate={{ scaleX: actual / (ETAPAS.length - 1) }} />
      {cuenta.cupon && <p className="pista">Cupón {cuenta.cupon.codigo} aplicado: ahorraste {pesos(cuenta.cupon.descuento)}.</p>}
      <AnimatePresence>
        {etapa === "entregado" && (
          <motion.button className="boton" type="button" onClick={onNuevo} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Hacer otro pedido</motion.button>
        )}
      </AnimatePresence>
      <p className="pista">Abre <a href="#/cocina" target="_blank">Cocina</a> y <a href="#/caja" target="_blank">Caja</a> en otras pestañas y mueve el pedido: aquí verás cada paso al instante.</p>
    </div>
  );
}

