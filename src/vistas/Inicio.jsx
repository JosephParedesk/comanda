// La portada de la demo: qué es Comanda y cómo mostrarla.
import { motion } from "motion/react";
import { VISTAS } from "../App.jsx";
import { estadoMesa, useTienda } from "../tienda.js";
import { hayServidor } from "../servidor.js";
import { CompartirSala } from "../Sala.jsx";

export default function Inicio() {
  const s = useTienda();
  const ocupadas = s.mesas.filter((m) => estadoMesa(s, m.id) !== "libre").length;
  const enCocina = s.comandas.filter((k) => k.estado === "pendiente" || k.estado === "preparando").length;
  const domicilios = s.cuentas.filter((c) => c.tipo === "domicilio" && !c.pagada).length;

  return (
    <div className="inicio">
      <section className="inicio__portada">
        <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          Del celular del mesero a la cocina, sin papelitos.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          Comanda junta los pedidos de las mesas, los domicilios, la cocina y la caja de un restaurante. Cada persona ve solo lo suyo y todo se actualiza al instante.
        </motion.p>
        <motion.ul className="inicio__vivo" initial="o" animate="v" transition={{ staggerChildren: 0.1, delayChildren: 0.3 }}>
          {[[ocupadas, `de ${s.mesas.length} mesas ocupadas`], [enCocina, "pedidos en cocina"], [domicilios, "domicilios activos"]].map(([n, t]) => (
            <motion.li key={t} variants={{ o: { opacity: 0, y: 10 }, v: { opacity: 1, y: 0 } }}><strong>{n}</strong>{t}</motion.li>
          ))}
        </motion.ul>
      </section>

      {hayServidor ? (
        <section className="inicio__como inicio__como--servidor">
          <h2>Pruébala con tu celular</h2>
          <p>Tienes tu propio restaurante de prueba en el servidor. Escanea el código con el celular, entra como mesero (Ana, PIN 1111) y envía un pedido: aparece al instante en la <a href="#/cocina">cocina</a> de este computador. La sala se borra sola en 24 horas.</p>
          <CompartirSala />
        </section>
      ) : (
        <section className="inicio__como">
          <h2>Cómo probarla</h2>
          <p>Abre dos vistas en pestañas distintas, por ejemplo <a href="#/mesero" target="_blank">Mesero</a> y <a href="#/cocina" target="_blank">Cocina</a>, y ponlas lado a lado. Lo que envíe el mesero llega a cocina en el momento. Los datos son de ejemplo y se guardan solo en este navegador.</p>
        </section>
      )}

      <motion.ul className="inicio__vistas" initial="o" whileInView="v" viewport={{ once: true }} transition={{ staggerChildren: 0.07 }}>
        {VISTAS.map((v, i) => (
          <motion.li key={v.ruta} variants={{ o: { opacity: 0, y: 24 }, v: { opacity: 1, y: 0 } }} whileHover={{ y: -6 }}>
            <a href={`#/${v.ruta}`} className="tarjeta">
              <span className="tarjeta__n">{String(i + 1).padStart(2, "0")}</span>
              <strong>{v.nombre}</strong>
              <span>{v.detalle}</span>
            </a>
            <a href={`#/${v.ruta}`} target="_blank" className="tarjeta__pestana">Abrir en otra pestaña ↗</a>
          </motion.li>
        ))}
      </motion.ul>
      <p className="inicio__pie">Demo hecha por <a href="https://joseph-paredes.vercel.app">Joseph Paredes</a>. El restaurante y sus datos son ficticios.</p>
    </div>
  );
}
