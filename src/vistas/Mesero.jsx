// El mesero con su celular: entra con su PIN, elige la mesa, toma el pedido y lo envía.
// El administrador puede apagar esta vista si el restaurante trabaja solo con la estación.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cuentaAbiertaDeMesa, useTienda } from "../tienda.js";
import { Aviso, useReloj } from "../componentes.jsx";
import { Cuenta, Listos, Mesas, TomarPedido } from "./Estacion.jsx";

const SESION = "comanda-mesero";

export default function Mesero() {
  const s = useTienda();
  useReloj();
  const [quien, setQuien] = useState(() => sessionStorage.getItem(SESION));
  const [mesaId, setMesaId] = useState(null);
  const [enviado, setEnviado] = useState(false);
  const mesero = s.usuarios.find((u) => u.id === quien && u.rol === "mesero");

  if (!s.config.meseroCelular) {
    return <Aviso titulo="Pedidos desde el celular apagados">
      <p>El administrador configuró el restaurante para tomar pedidos solo en la <a href="#/estacion">estación de mesero</a>. Se puede volver a prender en <a href="#/admin">Administrador</a>.</p>
    </Aviso>;
  }

  const mesa = s.mesas.find((m) => m.id === mesaId);
  const cuenta = mesa && cuentaAbiertaDeMesa(s, mesa.id);

  return (
    <div className="telefono">
      <div className="telefono__pantalla">
        <AnimatePresence mode="popLayout" initial={false}>
          {!mesero ? (
            <motion.div key="entrar" {...pasar}><Entrar s={s} onEntrar={(id) => { sessionStorage.setItem(SESION, id); setQuien(id); }} /></motion.div>
          ) : !mesa ? (
            <motion.div key="mesas" {...pasar}>
              <div className="telefono__cabeza">
                <span>Hola, {mesero.nombre.split(" ")[0]}</span>
                <button type="button" className="enlace" onClick={() => { sessionStorage.removeItem(SESION); setQuien(null); }}>Salir</button>
              </div>
              <AnimatePresence>{enviado && <motion.p className="exito" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>Pedido enviado a {s.config.cajaAntesDeCocina ? "caja" : "cocina"}</motion.p>}</AnimatePresence>
              <Listos s={s} />
              <Mesas s={s} compacto onElegir={(id) => { setMesaId(id); setEnviado(false); }} />
            </motion.div>
          ) : (
            <motion.div key={mesa.id} {...pasar}>
              <div className="telefono__cabeza">
                <button type="button" className="enlace" onClick={() => setMesaId(null)}>← Mesas</button>
                <strong>Mesa {mesa.numero} · {mesa.sillas} sillas</strong>
              </div>
              {cuenta && <details className="telefono__cuenta"><summary>Lo que ya pidió la mesa</summary><Cuenta s={s} cuenta={cuenta} /></details>}
              <TomarPedido s={s} mesaId={mesa.id} mesero={mesero.nombre} usuarioId={mesero.id} compacto onEnviado={() => { setMesaId(null); setEnviado(true); }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const pasar = { initial: { opacity: 0, x: 30 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -30 }, transition: { duration: 0.2 } };

function Entrar({ s, onEntrar }) {
  const meseros = s.usuarios.filter((u) => u.rol === "mesero");
  const [elegido, setElegido] = useState(meseros[0]?.id);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const usuario = meseros.find((m) => m.id === elegido);
  const entrar = (e) => {
    e.preventDefault();
    if (usuario?.pin === pin) onEntrar(usuario.id);
    else { setError(true); setPin(""); }
  };
  return (
    <form className="entrar" onSubmit={entrar}>
      <h1>¿Quién atiende?</h1>
      <div className="entrar__quien">
        {meseros.map((m) => <button key={m.id} type="button" className="chip" aria-pressed={m.id === elegido} onClick={() => setElegido(m.id)}>{m.nombre}</button>)}
      </div>
      <motion.label animate={error ? { x: [0, -8, 8, -6, 6, 0] } : {}} onAnimationComplete={() => setError(false)}>
        PIN
        <input inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} autoComplete="off" />
      </motion.label>
      <p className="pista">En la demo, el PIN de {usuario?.nombre.split(" ")[0]} es {usuario?.pin}.</p>
      <button className="boton boton--ancho" type="submit">Entrar</button>
    </form>
  );
}
