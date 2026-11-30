// El producto de la semana: la hamburguesa se arma capa por capa mientras el cliente baja.
// La sección mide varias pantallas; adentro, la hamburguesa queda fija y cada tramo de scroll
// deja caer un ingrediente. Con "reducir movimiento" se muestra ya armada.
import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { pesos } from "../../tienda.js";

// De abajo hacia arriba. El texto es lo que se lee al lado mientras cae cada capa.
const CAPAS = [
  { nombre: "Pan brioche", Dibujo: PanAbajo },
  { nombre: "Lechuga fresca", Dibujo: Lechuga },
  { nombre: "Carne de res 150 g", Dibujo: (p) => <Carne y={282} {...p} /> },
  { nombre: "Cheddar derretido", Dibujo: (p) => <Queso y={276} {...p} /> },
  { nombre: "Otra carne de 150 g", Dibujo: (p) => <Carne y={244} {...p} /> },
  { nombre: "Más cheddar", Dibujo: (p) => <Queso y={238} {...p} /> },
  { nombre: "Tomate", Dibujo: Tomate },
  { nombre: "Cebolla morada", Dibujo: Cebolla },
  { nombre: "Pan con ajonjolí", Dibujo: PanArriba },
];

export function Destacado({ plato, onAgregar }) {
  const ref = useRef(null);
  const reducir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progreso = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const [puestas, setPuestas] = useState(reducir ? CAPAS.length : 0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!reducir) setPuestas(Math.min(CAPAS.length, Math.floor(v * 1.15 * CAPAS.length + 0.15)));
  });
  const completa = puestas >= CAPAS.length;
  if (!plato) return null;

  return (
    <section className="destacado" ref={ref} aria-labelledby="t-destacado">
      <div className="destacado__fijo">
        <div className="destacado__texto">
          <p className="destacado__etiqueta">El producto de la semana</p>
          <h2 id="t-destacado">{plato.nombre}</h2>
          <p>{plato.descripcion}</p>
          <ol className="destacado__capas">
            {CAPAS.map((c, i) => (
              <motion.li key={c.nombre} animate={{ opacity: i < puestas ? 1 : 0.3, x: i < puestas ? 0 : -8 }} transition={{ duration: 0.3 }}>
                <motion.span className="destacado__check" animate={{ scale: i < puestas ? 1 : 0 }} aria-hidden="true" />
                {c.nombre}
              </motion.li>
            ))}
          </ol>
          <motion.div className="destacado__compra" animate={{ opacity: completa ? 1 : 0.35, y: completa ? 0 : 10 }}>
            <strong>{pesos(plato.precio)}</strong>
            <motion.button type="button" className="boton" whileTap={{ scale: 0.95 }} onClick={() => onAgregar(plato.id)} disabled={plato.agotado}>
              {plato.agotado ? "Agotado hoy" : "Agregar al pedido"}
            </motion.button>
          </motion.div>
        </div>

        <div className="destacado__escena">
          <motion.div className="destacado__luz" animate={{ scale: completa ? 1.15 : 0.9, opacity: completa ? 1 : 0.6 }} transition={{ duration: 0.8 }} />
          <svg viewBox="0 0 420 420" className="destacado__burger" role="img" aria-label={`${plato.nombre} armada capa por capa`}>
            <defs>
              <linearGradient id="pan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0b456" /><stop offset="1" stopColor="#c7781f" /></linearGradient>
              <linearGradient id="carne" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b3820" /><stop offset="1" stopColor="#3e1d0f" /></linearGradient>
            </defs>
            <ellipse cx="210" cy="372" rx="170" ry="18" fill="rgb(0 0 0 / .25)" />
            {CAPAS.map(({ nombre, Dibujo }, i) => (
              <Capa key={nombre} progreso={progreso} i={i} total={CAPAS.length} reducir={reducir}><Dibujo /></Capa>
            ))}
            <Vapor visible={completa} />
          </svg>
          <motion.div className="destacado__precio" animate={{ scale: completa ? 1 : 0, rotate: completa ? 8 : -40 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
            <small>Solo</small><strong>{pesos(plato.precio)}</strong>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Cada capa baja desde arriba en su tramo del scroll y rebota un poco al caer. */
function Capa({ progreso, i, total, reducir, children }) {
  const tramo = 0.87 / total;
  const desde = i * tramo;
  const hasta = desde + tramo;
  const y = useTransform(progreso, [desde, hasta], [-380, 0]);
  const opacity = useTransform(progreso, [desde, desde + tramo * 0.25], [0, 1]);
  const rotate = useTransform(progreso, [desde, hasta], [i % 2 ? 8 : -8, 0]);
  if (reducir) return <g>{children}</g>;
  return <motion.g style={{ y, opacity, rotate, transformOrigin: "210px 300px" }}>{children}</motion.g>;
}

function PanAbajo() {
  return (
    <g>
      <path d="M66 318 h288 v12 q0 30 -34 30 h-220 q-34 0 -34 -30 z" fill="url(#pan)" />
      <rect x="66" y="314" width="288" height="10" rx="5" fill="#f7cf88" />
    </g>
  );
}

function Lechuga() {
  let d = "M52 316";
  for (let x = 52; x < 368; x += 24) d += ` q12 -16 24 0`;
  d += " v8 h-316 z";
  return <path d={d} fill="#5cae3f" stroke="#3f8a2b" strokeWidth="2" strokeLinejoin="round" />;
}

function Carne({ y }) {
  return (
    <g>
      <rect x="62" y={y} width="296" height="34" rx="17" fill="url(#carne)" />
      {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${100 + k * 42} ${y + 10} l16 10`} stroke="#2a1208" strokeWidth="4" strokeLinecap="round" opacity=".5" />)}
    </g>
  );
}

function Queso({ y }) {
  return (
    <path fill="#f7b928" stroke="#e39a12" strokeWidth="1.5" strokeLinejoin="round"
      d={`M58 ${y} h304 l-18 10 l-10 22 l-12 -22 l-56 0 l-8 30 l-10 -30 l-70 0 l-12 18 l-10 -18 l-60 0 l-14 14 l-8 -14 z`} />
  );
}

function Tomate() {
  return (
    <g>
      {[120, 210, 300].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="230" rx="52" ry="11" fill="#d93a2b" />
          <ellipse cx={x} cy="228" rx="40" ry="6" fill="#f06b4f" />
        </g>
      ))}
    </g>
  );
}

function Cebolla() {
  return (
    <g fill="none" stroke="#9b3d8f" strokeWidth="5">
      {[110, 170, 240, 305].map((x, k) => <ellipse key={x} cx={x} cy={220 - (k % 2) * 3} rx="34" ry="7" />)}
    </g>
  );
}

function PanArriba() {
  const semillas = [[140, 150, -20], [180, 132, 10], [222, 128, -5], [262, 140, 25], [300, 162, -15], [118, 178, 30], [196, 160, -30], [240, 168, 15], [282, 190, -10], [160, 188, 20]];
  return (
    <g>
      <path d="M62 222 q0 -118 148 -120 q148 2 148 120 z" fill="url(#pan)" />
      <path d="M92 196 q30 -70 118 -74" stroke="#fbe3b0" strokeWidth="10" strokeLinecap="round" fill="none" opacity=".45" />
      {semillas.map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx="6" ry="3" fill="#fdf0d2" transform={`rotate(${r} ${x} ${y})`} />)}
    </g>
  );
}

function Vapor({ visible }) {
  return (
    <g fill="none" stroke="rgb(255 255 255 / .7)" strokeWidth="5" strokeLinecap="round">
      {[160, 210, 260].map((x, k) => (
        <motion.path key={x} d={`M${x} 96 q-14 -20 0 -40 q14 -20 0 -40`}
          initial={{ opacity: 0, pathLength: 0 }}
          animate={visible ? { opacity: [0, 0.9, 0], pathLength: [0, 1, 1], y: [0, -16, -26] } : { opacity: 0 }}
          transition={visible ? { duration: 2.4, repeat: Infinity, delay: k * 0.5 } : { duration: 0.2 }} />
      ))}
    </g>
  );
}
