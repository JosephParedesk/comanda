import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IndicadorSala } from "./Sala.jsx";
import { reiniciar, useTienda } from "./tienda.js";
import Inicio from "./vistas/Inicio.jsx";
import Cliente from "./vistas/Cliente.jsx";
import Mesero from "./vistas/Mesero.jsx";
import Estacion from "./vistas/Estacion.jsx";
import Cocina from "./vistas/Cocina.jsx";
import Caja from "./vistas/Caja.jsx";
import Admin from "./vistas/Admin.jsx";

export const VISTAS = [
  { ruta: "cliente", nombre: "Cliente", detalle: "Pide a domicilio desde su casa", C: Cliente },
  { ruta: "mesero", nombre: "Mesero", detalle: "Toma el pedido desde el celular", C: Mesero },
  { ruta: "estacion", nombre: "Estación", detalle: "Plano de mesas y cuentas", C: Estacion },
  { ruta: "cocina", nombre: "Cocina", detalle: "Comandas por tiempo de espera", C: Cocina },
  { ruta: "caja", nombre: "Caja", detalle: "Cobros, propinas y cierre del día", C: Caja },
  { ruta: "admin", nombre: "Administrador", detalle: "Menú, mesas, perfiles y opciones", C: Admin },
];

function useRuta() {
  const leer = () => location.hash.replace(/^#\/?/, "");
  const [ruta, setRuta] = useState(leer);
  useEffect(() => {
    const f = () => { setRuta(leer()); window.scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return ruta;
}

/**
 * Los errores del servidor que ninguna vista atrapó (cocina mueve un pedido que otra pantalla ya
 * movió, se cae la señal) salen aquí como un aviso que se va solo.
 */
function Avisos() {
  const [avisos, setAvisos] = useState([]);
  useEffect(() => {
    const poner = (texto) => {
      const id = Math.random();
      setAvisos((a) => [...a, { id, texto }]);
      setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4500);
    };
    const sinAtrapar = (e) => { if (e.reason?.deComanda) { e.preventDefault(); poner(e.reason.message); } };
    const deServidor = (e) => poner(e.detail);
    addEventListener("unhandledrejection", sinAtrapar);
    addEventListener("comanda-error", deServidor);
    return () => { removeEventListener("unhandledrejection", sinAtrapar); removeEventListener("comanda-error", deServidor); };
  }, []);
  return (
    <div className="avisos" role="status" aria-live="polite">
      <AnimatePresence>
        {avisos.map((a) => (
          <motion.p key={a.id} className="avisos__uno" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{a.texto}</motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const ruta = useRuta();
  const s = useTienda();
  const vista = VISTAS.find((v) => v.ruta === ruta);
  const Vista = vista?.C ?? Inicio;

  useEffect(() => {
    document.title = vista ? `${vista.nombre} · Comanda` : "Comanda · Sistema para restaurantes";
  }, [vista]);

  return (
    <>
      <header className="barra">
        <a className="barra__marca" href="#/">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Comanda</span>
          <small>{s.config.nombre}</small>
        </a>
        <nav className="barra__vistas" aria-label="Vistas de la demo">
          {VISTAS.map((v) => (
            <a key={v.ruta} href={`#/${v.ruta}`} aria-current={v.ruta === ruta ? "page" : undefined}>
              {v.nombre}
            </a>
          ))}
        </nav>
        <IndicadorSala />
        <button className="boton boton--fantasma barra__reiniciar" type="button"
          onClick={() => { if (confirm("¿Volver a los datos de ejemplo? Se borran los pedidos que hiciste.")) reiniciar(); }}>
          Reiniciar demo
        </button>
      </header>
      <Avisos />
      {/* Sin esperar animaciones de salida: la vista nueva se monta de una vez aunque el navegador pause las animaciones. */}
      <motion.main key={ruta || "inicio"} className={`vista vista--${ruta || "inicio"}`}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Vista />
      </motion.main>
    </>
  );
}
