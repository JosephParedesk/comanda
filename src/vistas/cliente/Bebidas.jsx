// Bebidas: el vaso gira mientras se baja (el hielo y la rodaja le dan la vuelta) sobre un fondo
// de salpicaduras del color de la bebida. Al cambiar de bebida el vaso se vuelve a llenar y salpica.
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { pesos } from "../../tienda.js";
import { Aparece } from "./Secciones.jsx";

// Color del líquido, del fondo y de la decoración, por nombre. Lo que no esté aquí usa el último.
const ESTILOS = [
  [/limonada/i, { liquido: "#f4ecd2", espuma: "#fffaf0", fondo: "#dff3e4", acento: "#7cc36b", adorno: "limon" }],
  [/mora/i, { liquido: "#7a1d4f", espuma: "#b04d84", fondo: "#f6dcea", acento: "#5b1238", adorno: "mora" }],
  [/cerveza/i, { liquido: "#e9a317", espuma: "#fff6dc", fondo: "#fbeccd", acento: "#b9780b", adorno: "nada" }],
  [/./, { liquido: "#4a2412", espuma: "#c79a7a", fondo: "#f1e2d7", acento: "#2f1409", adorno: "limon" }],
];
const estiloDe = (nombre) => ESTILOS.find(([re]) => re.test(nombre))[1];

export function Bebidas({ s, onAgregar }) {
  const bebidas = s.menu.filter((p) => p.categoria === "Bebidas");
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const reducir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const suave = useSpring(scrollYProgress, { stiffness: 80, damping: 20 });
  // Una vuelta y media completa del contenido del vaso a lo largo de la sección.
  const angulo = useTransform(suave, [0, 1], [0, Math.PI * 3]);
  const inclinacion = useTransform(suave, [0, 0.5, 1], [-14, 0, 14]);
  const fondoEscala = useTransform(suave, [0, 0.5, 1], [0.7, 1.1, 0.8]);
  if (!bebidas.length) return null;
  const bebida = bebidas[Math.min(i, bebidas.length - 1)];
  const e = estiloDe(bebida.nombre);

  return (
    <motion.section className="bebidas" ref={ref} animate={{ backgroundColor: e.fondo }} transition={{ duration: 0.6 }} aria-labelledby="t-bebidas">
      <Salpicaduras color={e.acento} escala={fondoEscala} reducir={reducir} />
      <div className="bebidas__cuerpo">
        <div className="bebidas__vaso">
          <AnimatePresence>
            <Explosion key={bebida.id} color={e.liquido} />
          </AnimatePresence>
          <motion.svg viewBox="0 0 300 420" style={{ rotate: reducir ? 0 : inclinacion }} role="img" aria-label={`Vaso de ${bebida.nombre}`}>
            <Vaso e={e} angulo={angulo} clave={bebida.id} reducir={reducir} />
          </motion.svg>
        </div>
        <div className="bebidas__texto">
          <Aparece as="p" className="destacado__etiqueta">Para acompañar</Aparece>
          <Aparece as="h2" id="t-bebidas">Bebidas bien frías</Aparece>
          <div className="bebidas__opciones" role="radiogroup" aria-label="Elige una bebida">
            {bebidas.map((b, k) => (
              <motion.button key={b.id} type="button" role="radio" aria-checked={k === i} className="chip" whileTap={{ scale: 0.94 }} onClick={() => setI(k)}>{b.nombre}</motion.button>
            ))}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={bebida.id} className="bebidas__detalle" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <h3>{bebida.nombre}</h3>
              {bebida.descripcion && <p>{bebida.descripcion}</p>}
              <div className="bebidas__compra">
                <strong>{pesos(bebida.precio)}</strong>
                <motion.button type="button" className="boton" whileTap={{ scale: 0.95 }} disabled={bebida.agotado} onClick={() => onAgregar(bebida.id)}>
                  {bebida.agotado ? "Agotada" : "Agregar"}
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}

/** El vaso: líquido con ola, hielo y rodaja que dan la vuelta según el ángulo, burbujas y pitillo. */
function Vaso({ e, angulo, clave, reducir }) {
  return (
    <g>
      <defs>
        <clipPath id="interior"><path d="M62 96 L84 380 q2 18 20 18 h92 q18 0 20 -18 L238 96 z" /></clipPath>
        <linearGradient id="brillo" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".25" stopColor="#fff" stopOpacity="0" /><stop offset=".8" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".3" /></linearGradient>
      </defs>
      {/* pitillo */}
      <path d="M188 30 L170 330" stroke={e.acento} strokeWidth="12" strokeLinecap="round" />
      <path d="M188 30 l34 -20" stroke={e.acento} strokeWidth="12" strokeLinecap="round" />
      <g clipPath="url(#interior)">
        {/* el líquido se llena de nuevo cada vez que cambia la bebida */}
        <motion.g key={clave} initial={{ y: 260 }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: [0.3, 0.8, 0.3, 1] }}>
          <motion.rect x="40" y="128" width="220" height="300" animate={{ fill: e.liquido }} />
          <Ola color={e.espuma} reducir={reducir} />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => <Burbuja key={k} k={k} reducir={reducir} />)}
        </motion.g>
        {[0, 1, 2].map((k) => <Hielo key={k} k={k} angulo={angulo} />)}
        {e.adorno === "mora" && [0, 1, 2].map((k) => <Mora key={k} k={k} angulo={angulo} />)}
      </g>
      {/* vidrio */}
      <path d="M62 96 L84 380 q2 18 20 18 h92 q18 0 20 -18 L238 96" fill="url(#brillo)" stroke="rgb(255 255 255 / .9)" strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="150" cy="96" rx="88" ry="10" fill="none" stroke="rgb(255 255 255 / .9)" strokeWidth="5" />
      {e.adorno === "limon" && <Rodaja angulo={angulo} />}
    </g>
  );
}

function Ola({ color, reducir }) {
  const d = "M0 132 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 v14 h-400 z";
  return (
    <motion.path d={d} fill={color} animate={reducir ? {} : { x: [-100, 0] }} transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }} />
  );
}

function Burbuja({ k, reducir }) {
  const x = 95 + ((k * 37) % 110);
  return (
    <motion.circle cx={x} cy={380} r={3 + (k % 3)} fill="rgb(255 255 255 / .55)"
      animate={reducir ? {} : { cy: [380, 150], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2.6 + (k % 3) * 0.6, delay: k * 0.45, ease: "easeIn" }} />
  );
}

/**
 * Un cubo de hielo que orbita dentro del vaso: x = cos(ángulo), y el tamaño crece cuando pasa
 * por delante. Así parece que el vaso gira sobre su eje aunque el dibujo es plano.
 */
function Hielo({ k, angulo }) {
  const fase = (k / 3) * Math.PI * 2;
  const x = useTransform(angulo, (a) => 150 + Math.cos(a + fase) * 52 - 22);
  const y = useTransform(angulo, (a) => 170 + k * 46 + Math.sin(a * 0.5 + fase) * 6);
  const escala = useTransform(angulo, (a) => 0.8 + (Math.sin(a + fase) + 1) * 0.15);
  const opacidad = useTransform(angulo, (a) => 0.55 + (Math.sin(a + fase) + 1) * 0.2);
  return (
    <motion.rect width="44" height="40" rx="8" fill="rgb(255 255 255 / .75)" stroke="rgb(255 255 255 / .95)" strokeWidth="2"
      style={{ x, y, scale: escala, opacity: opacidad, rotate: useTransform(angulo, (a) => (a * 30) % 360) }} />
  );
}

function Mora({ k, angulo }) {
  const fase = (k / 3) * Math.PI * 2 + 1;
  const cx = useTransform(angulo, (a) => 150 + Math.cos(a + fase) * 60);
  return <motion.circle r="13" cy={300 + k * 22} style={{ cx }} fill="#3d0b25" stroke="#5b1238" strokeWidth="3" />;
}

/** La rodaja de limón en el borde, que gira con el vaso. */
function Rodaja({ angulo }) {
  const rotate = useTransform(angulo, (a) => (a * 180) / Math.PI);
  return (
    <motion.g style={{ rotate, originX: "62px", originY: "96px" }}>
      <circle cx="62" cy="96" r="34" fill="#f6e04a" stroke="#d9b21b" strokeWidth="4" />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return <path key={k} d={`M62 96 L${62 + Math.cos(a) * 28} ${96 + Math.sin(a) * 28}`} stroke="#fff6b8" strokeWidth="3" />;
      })}
    </motion.g>
  );
}

/** Fondo de salpicaduras: manchas que respiran y gotas que flotan. */
function Salpicaduras({ color, escala, reducir }) {
  const gotas = [[8, 18, 22], [88, 12, 14], [78, 78, 26], [14, 82, 16], [50, 8, 10], [93, 52, 12], [4, 50, 9]];
  return (
    <div className="bebidas__fondo" aria-hidden="true">
      <motion.svg viewBox="0 0 600 600" className="bebidas__mancha" style={{ scale: escala }}>
        <motion.path animate={{ fill: color }} opacity=".18"
          d="M300 60 C380 70 400 140 470 150 C560 165 560 260 520 320 C490 370 540 440 480 490 C420 540 360 500 300 530 C230 565 160 540 130 480 C100 420 40 400 60 320 C75 260 30 200 90 150 C140 105 220 50 300 60 Z" />
        <motion.path animate={{ fill: color }} opacity=".14"
          d="M300 140 C350 150 360 190 410 210 C460 230 450 300 420 340 C395 375 400 420 350 430 C300 440 280 410 240 420 C190 430 160 390 170 340 C178 300 140 270 170 220 C200 170 250 130 300 140 Z" />
      </motion.svg>
      {gotas.map(([x, y, r], k) => (
        <motion.span key={k} className="bebidas__gota" style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2.4 }}
          animate={reducir ? { backgroundColor: color } : { backgroundColor: color, y: [0, -14, 0], rotate: [0, 8, 0] }}
          transition={{ duration: 3 + k * 0.4, repeat: Infinity, ease: "easeInOut" }} />
      ))}
    </div>
  );
}

/** Al cambiar de bebida, gotas que saltan desde el borde del vaso. */
function Explosion({ color }) {
  return (
    <div className="bebidas__explosion" aria-hidden="true">
      {Array.from({ length: 14 }, (_, k) => {
        const a = -Math.PI / 2 + ((k - 6.5) / 14) * Math.PI * 1.2;
        const d = 120 + (k % 4) * 30;
        return (
          <motion.i key={k} style={{ background: color }}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 60, scale: [0.4, 1.2, 0.6], opacity: [1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }} />
        );
      })}
    </div>
  );
}
