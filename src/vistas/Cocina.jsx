// La pantalla de cocina: comandas en tres columnas, la más vieja arriba.
import { AnimatePresence, motion } from "motion/react";
import { empezarComanda, minutosDesde, plato, terminarComanda, useTienda } from "../tienda.js";
import { useReloj } from "../componentes.jsx";

const COLUMNAS = [
  ["pendiente", "En cola", "Empezar", empezarComanda],
  ["preparando", "Preparando", "Listo", terminarComanda],
  ["listo", "Listos para salir", null, null],
];

export default function Cocina() {
  const s = useTienda();
  useReloj(15_000);
  const origen = (k) => {
    const c = s.cuentas.find((x) => x.id === k.cuentaId);
    if (!c) return "";
    return c.tipo === "domicilio" ? `Domicilio #${c.numero}` : `Mesa ${s.mesas.find((m) => m.id === c.mesaId)?.numero ?? "?"}`;
  };

  return (
    <div className="cocina">
      {COLUMNAS.map(([estado, titulo, accion, hacer]) => {
        const lista = s.comandas.filter((k) => k.estado === estado && (estado !== "listo" || minutosDesde(k.lista ?? k.creada) < 20))
          .sort((a, b) => a.creada - b.creada);
        return (
          <section key={estado} className={`cocina__columna cocina__columna--${estado}`}>
            <h2>{titulo} <span className="burbuja">{lista.length}</span></h2>
            <AnimatePresence initial={false} mode="popLayout">
              {lista.map((k) => {
                const espera = minutosDesde(k.creada);
                const urgencia = estado === "listo" ? "" : espera >= 20 ? "tarde" : espera >= 10 ? "atento" : "";
                return (
                  <motion.article key={k.id} layout layoutId={k.id} className={`ticket ticket--${urgencia}`}
                    initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}>
                    <header><strong>{origen(k)}</strong><span>{espera} min</span></header>
                    <ul>
                      {k.items.map((i, j) => (
                        <li key={j}><b>{i.cantidad}×</b> {plato(s, i.platoId)?.nombre}{i.nota && <em>{i.nota}</em>}</li>
                      ))}
                    </ul>
                    <footer>
                      <small>{k.mesero}</small>
                      {accion && <motion.button type="button" className="boton boton--pequeno" whileTap={{ scale: 0.92 }} onClick={() => hacer(k.id)}>{accion}</motion.button>}
                    </footer>
                  </motion.article>
                );
              })}
            </AnimatePresence>
            {lista.length === 0 && <p className="vacio">Nada aquí.</p>}
          </section>
        );
      })}
    </div>
  );
}
