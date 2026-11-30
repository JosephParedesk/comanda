// Piezas compartidas entre vistas.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { pesos, plato, subtotal } from "./tienda.js";

/** El menú agrupado por categoría, con botón para agregar cada plato. */
export function Menu({ menu, onAgregar, compacto = false, categoria, onCategoria }) {
  const categorias = [...new Set(menu.map((p) => p.categoria))];
  const [catLocal, setCatLocal] = useState(categorias[0]);
  // La web del cliente controla la categoría desde afuera (las tarjetas de categorías la cambian).
  const cat = categoria ?? catLocal;
  const setCat = onCategoria ?? setCatLocal;
  return (
    <div className={`menu ${compacto ? "menu--compacto" : ""}`}>
      <div className="menu__categorias" role="tablist">
        {categorias.map((c) => (
          <button key={c} role="tab" aria-selected={c === cat} className="chip" onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <motion.ul className="menu__platos" layout>
        <AnimatePresence mode="popLayout">
          {menu.filter((p) => p.categoria === cat).map((p) => (
            <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className={`plato ${p.agotado ? "plato--agotado" : ""}`}>
              {p.foto && !compacto
                ? <img className="plato__foto" src={p.foto} alt="" loading="lazy" />
                : <span className="plato__icono" aria-hidden="true">{p.icono}</span>}
              <span className="plato__texto">
                <strong>{p.nombre}</strong>
                {!compacto && p.descripcion && <small>{p.descripcion}</small>}
                <span className="plato__precio">{p.agotado ? "Agotado" : pesos(p.precio)}</span>
              </span>
              <motion.button type="button" className="plato__mas" disabled={p.agotado} whileTap={{ scale: 0.85 }}
                onClick={() => onAgregar(p.id)} aria-label={`Agregar ${p.nombre}`}>+</motion.button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}

/** Estado local de un pedido en armado: líneas con cantidad y nota. */
export function usePedido() {
  const [lineas, setLineas] = useState([]);
  const agregar = (platoId) => setLineas((ls) => {
    const i = ls.findIndex((l) => l.platoId === platoId && !l.nota);
    if (i < 0) return [...ls, { platoId, cantidad: 1, nota: "" }];
    return ls.map((l, j) => (j === i ? { ...l, cantidad: l.cantidad + 1 } : l));
  });
  const cambiar = (i, campo, valor) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)).filter((l) => l.cantidad > 0));
  return { lineas, agregar, cambiar, vaciar: () => setLineas([]) };
}

/** Las líneas del pedido en armado, con +/− y nota. */
export function Lineas({ s, pedido, notas = true }) {
  if (!pedido.lineas.length) return <p className="vacio">Toca + en un plato para agregarlo.</p>;
  return (
    <ul className="lineas">
      <AnimatePresence initial={false}>
        {pedido.lineas.map((l, i) => {
          const p = plato(s, l.platoId);
          return (
            <motion.li key={l.platoId + i} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <div className="linea">
                <span>{p.icono} {p.nombre}</span>
                <span className="cantidad">
                  <button type="button" onClick={() => pedido.cambiar(i, "cantidad", l.cantidad - 1)} aria-label="Quitar uno">−</button>
                  <b>{l.cantidad}</b>
                  <button type="button" onClick={() => pedido.cambiar(i, "cantidad", l.cantidad + 1)} aria-label="Agregar uno">+</button>
                </span>
                <span className="linea__precio">{pesos(p.precio * l.cantidad)}</span>
              </div>
              {notas && <input className="linea__nota" placeholder="Nota para cocina (opcional)" value={l.nota} onChange={(e) => pedido.cambiar(i, "nota", e.target.value)} />}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

export const totalLineas = (s, lineas) => subtotal(lineas.map((l) => ({ ...l, precio: plato(s, l.platoId).precio })));

const ETIQUETAS = { por_aprobar: "Por aprobar en caja", pendiente: "En cola", preparando: "Preparando", listo: "Listo", entregado: "Entregado" };
export const Estado = ({ estado }) => <span className={`estado estado--${estado}`}>{ETIQUETAS[estado] ?? estado}</span>;

/** Mensaje grande cuando una vista está apagada o vacía. */
export const Aviso = ({ titulo, children }) => (
  <motion.div className="aviso" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    <h2>{titulo}</h2>
    {children}
  </motion.div>
);

/** Fuerza un re-render periódico para que los minutos de espera avancen solos. */
export function useReloj(cadaMs = 30_000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((n) => n + 1), cadaMs); return () => clearInterval(t); }, [cadaMs]);
}
