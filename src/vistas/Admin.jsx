// Administración: cómo trabaja el restaurante, su menú, sus mesas y quién entra a qué.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  cambiarConfig, guardarCupon, guardarMesa, guardarPlato, guardarUsuario, quitarMesa, quitarPlato, quitarUsuario, useTienda,
} from "../tienda.js";

const PESTANAS = ["Opciones", "Menú", "Mesas", "Perfiles", "Cupones"];
const ROLES = {
  mesero: { nombre: "Mesero", vistas: "Mesero (celular) y Estación" },
  cocina: { nombre: "Cocina", vistas: "Cocina" },
  caja: { nombre: "Caja", vistas: "Caja y Estación" },
  admin: { nombre: "Administrador", vistas: "Todas" },
};

export default function Admin() {
  const s = useTienda();
  const [tab, setTab] = useState(PESTANAS[0]);
  return (
    <div className="admin">
      <h1>Administración</h1>
      <div className="pestanas" role="tablist">
        {PESTANAS.map((p) => (
          <button key={p} role="tab" aria-selected={p === tab} onClick={() => setTab(p)}>
            {p}{p === tab && <motion.span className="pestanas__linea" layoutId="pestana" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {tab === "Opciones" && <Opciones s={s} />}
          {tab === "Menú" && <MenuAdmin s={s} />}
          {tab === "Mesas" && <MesasAdmin s={s} />}
          {tab === "Perfiles" && <Perfiles s={s} />}
          {tab === "Cupones" && <Cupones s={s} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Interruptor({ campo, s, titulo, children }) {
  return (
    <label className="ajuste">
      <span><strong>{titulo}</strong><small>{children}</small></span>
      <span className="switch">
        <input type="checkbox" role="switch" checked={!!s.config[campo]} onChange={(e) => cambiarConfig(campo, e.target.checked)} />
        <i aria-hidden="true" />
      </span>
    </label>
  );
}

function Opciones({ s }) {
  return (
    <div className="ajustes">
      <label className="ajuste">
        <span><strong>Nombre del restaurante</strong><small>Sale en la web del cliente y en la barra.</small></span>
        <input value={s.config.nombre} onChange={(e) => cambiarConfig("nombre", e.target.value)} />
      </label>
      <Interruptor s={s} campo="meseroCelular" titulo="Meseros con celular">
        Apagado, los pedidos se toman solo en la estación de mesero (un computador o tablet fijo).
      </Interruptor>
      <Interruptor s={s} campo="domicilios" titulo="Pedidos a domicilio">
        Apagado, la web del cliente avisa que hoy no hay domicilios.
      </Interruptor>
      {s.config.domicilios && (
        <label className="ajuste">
          <span><strong>Costo del domicilio</strong><small>Se suma a cada pedido a domicilio.</small></span>
          <input type="number" min="0" step="500" value={s.config.costoDomicilio} onChange={(e) => cambiarConfig("costoDomicilio", Number(e.target.value))} />
        </label>
      )}
      <Interruptor s={s} campo="cajaAntesDeCocina" titulo="Caja aprueba antes de cocina">
        Prendido, cada pedido espera a que caja lo apruebe (útil si se paga por adelantado).
      </Interruptor>
      <label className="ajuste">
        <span><strong>Propina sugerida</strong><small>Porcentaje que caja ofrece en las mesas.</small></span>
        <input type="number" min="0" max="30" value={s.config.propinaSugerida} onChange={(e) => cambiarConfig("propinaSugerida", Number(e.target.value))} />
      </label>
    </div>
  );
}

function MenuAdmin({ s }) {
  const [nuevo, setNuevo] = useState({ nombre: "", categoria: "Platos fuertes", precio: 20000, icono: "🍽️" });
  const categorias = [...new Set(s.menu.map((p) => p.categoria))];
  return (
    <div>
      <table className="tabla">
        <thead><tr><th>Plato</th><th>Categoría</th><th>Precio</th><th>Disponible</th><th /></tr></thead>
        <tbody>
          <AnimatePresence initial={false}>
            {s.menu.map((p) => (
              <motion.tr key={p.id} layout exit={{ opacity: 0 }}>
                <td>{p.icono} <input className="tabla__texto" value={p.nombre} onChange={(e) => guardarPlato({ id: p.id, nombre: e.target.value })} aria-label="Nombre" /></td>
                <td>{p.categoria}</td>
                <td><input className="tabla__numero" type="number" step="500" value={p.precio} onChange={(e) => guardarPlato({ id: p.id, precio: Number(e.target.value) })} aria-label={`Precio de ${p.nombre}`} /></td>
                <td>
                  <span className="switch"><input type="checkbox" role="switch" checked={!p.agotado} onChange={(e) => guardarPlato({ id: p.id, agotado: !e.target.checked })} aria-label={`${p.nombre} disponible`} /><i aria-hidden="true" /></span>
                </td>
                <td><button type="button" className="enlace" onClick={() => quitarPlato(p.id)}>Quitar</button></td>
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
      <form className="agregar" onSubmit={(e) => { e.preventDefault(); if (nuevo.nombre.trim()) { guardarPlato(nuevo); setNuevo({ ...nuevo, nombre: "" }); } }}>
        <input placeholder="Nombre del plato nuevo" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
        <select value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}>{categorias.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="number" step="500" value={nuevo.precio} onChange={(e) => setNuevo({ ...nuevo, precio: Number(e.target.value) })} aria-label="Precio" />
        <button className="boton" type="submit">Agregar plato</button>
      </form>
      <p className="pista">Si apagas un plato, sale como agotado en el celular, la estación y la web al instante, sin recargar.</p>
    </div>
  );
}

function MesasAdmin({ s }) {
  const [error, setError] = useState("");
  return (
    <div>
      <ul className="mesas-admin">
        <AnimatePresence initial={false}>
          {s.mesas.map((m) => (
            <motion.li key={m.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
              <strong>Mesa {m.numero}</strong>
              <span className="cantidad">
                <button type="button" onClick={() => guardarMesa({ id: m.id, sillas: Math.max(1, m.sillas - 1) })} aria-label="Una silla menos">−</button>
                <b>{m.sillas}</b>
                <button type="button" onClick={() => guardarMesa({ id: m.id, sillas: Math.min(20, m.sillas + 1) })} aria-label="Una silla más">+</button>
              </span>
              <span>sillas</span>
              <select value={m.zona} onChange={(e) => guardarMesa({ id: m.id, zona: e.target.value })} aria-label="Zona">
                <option>Salón</option><option>Terraza</option><option>Segundo piso</option>
              </select>
              <button type="button" className="enlace" onClick={async () => { try { await quitarMesa(m.id); setError(""); } catch (e) { setError(`Mesa ${m.numero}: ${e.message}`); } }}>Quitar</button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {error && <p className="error">{error}</p>}
      <button className="boton" type="button" onClick={() => guardarMesa({})}>Agregar mesa</button>
    </div>
  );
}

function Perfiles({ s }) {
  const [nuevo, setNuevo] = useState({ nombre: "", rol: "mesero", pin: "" });
  return (
    <div>
      <table className="tabla">
        <thead><tr><th>Nombre</th><th>Perfil</th><th>Ve</th><th>PIN</th><th /></tr></thead>
        <tbody>
          {s.usuarios.map((u) => (
            <tr key={u.id}>
              <td><input className="tabla__texto" value={u.nombre} onChange={(e) => guardarUsuario({ id: u.id, nombre: e.target.value })} aria-label="Nombre" /></td>
              <td>
                <select value={u.rol} onChange={(e) => guardarUsuario({ id: u.id, rol: e.target.value })} aria-label={`Perfil de ${u.nombre}`}>
                  {Object.entries(ROLES).map(([v, r]) => <option key={v} value={v}>{r.nombre}</option>)}
                </select>
              </td>
              <td>{ROLES[u.rol].vistas}</td>
              <td><input className="tabla__numero" inputMode="numeric" maxLength={4} value={u.pin} onChange={(e) => guardarUsuario({ id: u.id, pin: e.target.value.replace(/\D/g, "") })} aria-label={`PIN de ${u.nombre}`} /></td>
              <td>{u.rol !== "admin" && <button type="button" className="enlace" onClick={() => quitarUsuario(u.id)}>Quitar</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="agregar" onSubmit={(e) => { e.preventDefault(); if (nuevo.nombre.trim() && nuevo.pin.length === 4) { guardarUsuario(nuevo); setNuevo({ nombre: "", rol: "mesero", pin: "" }); } }}>
        <input placeholder="Nombre" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
        <select value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value })}>{Object.entries(ROLES).map(([v, r]) => <option key={v} value={v}>{r.nombre}</option>)}</select>
        <input placeholder="PIN de 4 dígitos" inputMode="numeric" maxLength={4} value={nuevo.pin} onChange={(e) => setNuevo({ ...nuevo, pin: e.target.value.replace(/\D/g, "") })} />
        <button className="boton" type="submit">Agregar persona</button>
      </form>
      <p className="pista">Los meseros nuevos aparecen de una vez en el celular para entrar con su PIN.</p>
    </div>
  );
}

function Cupones({ s }) {
  const [nuevo, setNuevo] = useState({ codigo: "", tipo: "porcentaje", valor: 10, descripcion: "" });
  return (
    <div>
      <table className="tabla">
        <thead><tr><th>Código</th><th>Descuento</th><th>Lo que ve el cliente</th><th>Activo</th></tr></thead>
        <tbody>
          {s.cupones.map((c) => (
            <tr key={c.codigo}>
              <td><strong>{c.codigo}</strong></td>
              <td>{c.tipo === "domicilio" ? "Domicilio gratis" : `${c.valor}%`}</td>
              <td><input className="tabla__texto" value={c.descripcion} onChange={(e) => guardarCupon({ codigo: c.codigo, descripcion: e.target.value })} aria-label={`Descripción de ${c.codigo}`} /></td>
              <td><span className="switch"><input type="checkbox" role="switch" checked={c.activo} onChange={(e) => guardarCupon({ codigo: c.codigo, activo: e.target.checked })} aria-label={`${c.codigo} activo`} /><i aria-hidden="true" /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="agregar" onSubmit={(e) => { e.preventDefault(); if (nuevo.codigo.trim()) { guardarCupon(nuevo); setNuevo({ ...nuevo, codigo: "", descripcion: "" }); } }}>
        <input placeholder="CÓDIGO" value={nuevo.codigo} onChange={(e) => setNuevo({ ...nuevo, codigo: e.target.value.toUpperCase().replace(/s/g, "") })} />
        <select value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })} aria-label="Tipo de cupón">
          <option value="porcentaje">Porcentaje</option><option value="domicilio">Domicilio gratis</option>
        </select>
        {nuevo.tipo === "porcentaje" && <input type="number" min="1" max="90" value={nuevo.valor} onChange={(e) => setNuevo({ ...nuevo, valor: Number(e.target.value) })} aria-label="Porcentaje" />}
        <input placeholder="Descripción para el cliente" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} />
        <button className="boton" type="submit">Crear cupón</button>
      </form>
      <p className="pista">Los cupones activos aparecen en la web del cliente y se aplican solo a domicilios.</p>
    </div>
  );
}
