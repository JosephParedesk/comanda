// Las secciones de la web del cliente: portada con foto grande, categorías y cupones.
import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { foto, pesos } from "../../tienda.js";

const EASE = [0.2, 0.7, 0.2, 1];

/** Aparece subiendo cuando entra en pantalla. */
export const Aparece = ({ as = "div", delay = 0, children, ...resto }) => {
  const M = motion[as];
  return (
    <M initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay }} {...resto}>
      {children}
    </M>
  );
};

const Tienda = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 10v10h16V10M2 10l2-6h16l2 6M2 10h20M9 20v-6h6v6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const Moto = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="5.5" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="18.5" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8.5 17h6l2-6h-5l-2-3H6M16.5 11l2 6M14 5h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/* ---------- Portada: la foto grande se acerca al bajar y el texto se va ---------- */
export function Portada({ s, onModalidad }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.3]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const palabras = "¿Lo recoges o te lo llevamos?".split(" ");

  return (
    <section className="portada-cli" ref={ref}>
      <motion.img className="portada-cli__foto" style={{ scale }} src={foto("photo-1561758033-d89a9ad46330", 2000)}
        alt="Hamburguesa doble con queso derretido junto a una porción de papas fritas" fetchPriority="high" />
      <div className="portada-cli__velo" />
      <motion.div className="portada-cli__texto" style={{ y, opacity }}>
        <motion.p className="portada-cli__local" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>{s.config.nombre}</motion.p>
        <h1 aria-label="¿Lo recoges o te lo llevamos?">
          {palabras.map((p, i) => (
            <span key={i} className="portada-cli__palabra" aria-hidden="true">
              <motion.span initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.07 }}>{p}</motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="portada-cli__botones" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <motion.button type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} onClick={() => onModalidad("recoger")}><Tienda />Recoger en el local</motion.button>
          {s.config.domicilios && (
            <motion.button type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} onClick={() => onModalidad("domicilio")}><Moto />A domicilio</motion.button>
          )}
        </motion.div>
      </motion.div>
      <motion.div className="portada-cli__sello" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -8 }} transition={{ type: "spring", delay: 1, stiffness: 200, damping: 12 }}>
        <strong>40</strong><span>minutos o menos</span>
      </motion.div>
      <motion.div className="portada-cli__bajar" animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} aria-hidden="true">↓</motion.div>
    </section>
  );
}

/* ---------- Categorías: tarjetas con foto que abren el menú en esa categoría ---------- */
export function Categorias({ s, onElegir }) {
  const categorias = [...new Set(s.menu.map((p) => p.categoria))].map((c) => {
    const platos = s.menu.filter((p) => p.categoria === c);
    return { nombre: c, cuantos: platos.length, foto: platos.find((p) => p.foto)?.foto, icono: platos[0]?.icono };
  });
  return (
    <section className="seccion-cli">
      <Aparece as="h2" className="seccion-cli__titulo">¿Qué se te antoja?</Aparece>
      <ul className="categorias-cli">
        {categorias.map((c, i) => (
          <Aparece as="li" key={c.nombre} delay={i * 0.06}>
            <motion.button type="button" className="categoria-cli" onClick={() => onElegir(c.nombre)} whileHover="encima" whileTap={{ scale: 0.97 }}>
              {c.foto
                ? <motion.img src={c.foto} alt="" loading="lazy" variants={{ encima: { scale: 1.12 } }} transition={{ duration: 0.5 }} />
                : <span className="categoria-cli__icono" aria-hidden="true">{c.icono}</span>}
              <span className="categoria-cli__texto"><strong>{c.nombre}</strong><small>{c.cuantos} opciones</small></span>
              <motion.span className="categoria-cli__flecha" aria-hidden="true" variants={{ encima: { x: 6 } }}>→</motion.span>
            </motion.button>
          </Aparece>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Cupones: tickets que se voltean para destapar el código ---------- */
export function Cupones({ s, onUsar, usado }) {
  const activos = s.cupones.filter((c) => c.activo);
  if (!activos.length) return null;
  return (
    <section className="seccion-cli cupones-cli" id="cupones">
      <Aparece as="h2" className="seccion-cli__titulo">Cupones de la semana</Aparece>
      <Aparece as="p" className="seccion-cli__bajada" delay={0.1}>Toca un cupón para destaparlo y úsalo en tu pedido.</Aparece>
      <ul className="cupones-cli__lista">
        {activos.map((c, i) => <Cupon key={c.codigo} c={c} i={i} onUsar={onUsar} usado={usado === c.codigo} costo={s.config.costoDomicilio} />)}
      </ul>
    </section>
  );
}

function Cupon({ c, i, onUsar, usado, costo }) {
  const [volteado, setVolteado] = useState(false);
  const [chispas, setChispas] = useState(0);
  const valor = c.tipo === "domicilio" ? "Envío gratis" : `${c.valor}%`;
  return (
    <Aparece as="li" delay={i * 0.1} className="cupon-cli">
      <motion.div className="cupon-cli__carta" animate={{ rotateY: volteado ? 180 : 0 }} transition={{ type: "spring", stiffness: 160, damping: 18 }}>
        <button type="button" className="cupon-cli__cara cupon-cli__frente" onClick={() => setVolteado(true)} aria-label={`Destapar cupón: ${c.descripcion}`} tabIndex={volteado ? -1 : 0}>
          <strong>{valor}</strong>
          <span>{c.descripcion}</span>
          {c.tipo === "domicilio" && <small>Ahorras {pesos(costo)}</small>}
          <em>Toca para destapar</em>
        </button>
        <div className="cupon-cli__cara cupon-cli__dorso" aria-hidden={!volteado}>
          <span>Tu código</span>
          <motion.code initial={false} animate={volteado ? { scale: [0.6, 1.15, 1] } : {}} transition={{ delay: 0.3 }}>{c.codigo}</motion.code>
          <button type="button" className="boton" tabIndex={volteado ? 0 : -1}
            onClick={() => { onUsar(c.codigo); setChispas((n) => n + 1); }}>{usado ? "Aplicado ✓" : "Usar en mi pedido"}</button>
          <button type="button" className="enlace" tabIndex={volteado ? 0 : -1} onClick={() => setVolteado(false)}>Volver</button>
        </div>
      </motion.div>
      <AnimatePresence>{chispas > 0 && <Confeti key={chispas} />}</AnimatePresence>
    </Aparece>
  );
}

/** Una explosión corta de papelitos de colores. */
function Confeti() {
  const colores = ["#f2c14e", "#881337", "#2f7d4f", "#ffffff", "#e8590c"];
  return (
    <div className="confeti" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => {
        const angulo = (i / 22) * Math.PI * 2;
        const d = 90 + (i % 5) * 22;
        return (
          <motion.i key={i} style={{ background: colores[i % colores.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(angulo) * d, y: Math.sin(angulo) * d + 40, opacity: 0, rotate: 360 + i * 20 }}
            transition={{ duration: 1.1, ease: "easeOut" }} />
        );
      })}
    </div>
  );
}

/** La franja que corre con frases del local. */
export function Franja({ s }) {
  const frases = [`Domicilio en 40 minutos`, `Comida hecha en casa`, `Pide para recoger sin filas`, `Cupones cada semana`, `${s.config.nombre}`];
  const fila = frases.map((f, i) => <span key={i}>{f}<i aria-hidden="true" /></span>);
  return (
    <div className="franja-cli" aria-hidden="true">
      <motion.div className="franja-cli__pista" animate={{ x: ["0%", "-50%"] }} transition={{ repeat: Infinity, duration: 28, ease: "linear" }}>
        {fila}{fila}
      </motion.div>
    </div>
  );
}

/** Precio que rebota cuando cambia. */
export const Precio = ({ valor }) => (
  <motion.span key={valor} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{pesos(valor)}</motion.span>
);

