// La sala del servidor: el indicador de conexión de la barra y la ventana para compartirla con
// un QR, así otro aparato (el celular del mesero) entra a la misma sala.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import * as servidor from "./servidor.js";
import { useConexion } from "./tienda.js";

const TEXTOS = {
  local: ["Demo local", "Los datos viven en este navegador."],
  conectando: ["Conectando…", "Buscando el servidor."],
  despertando: ["Despertando el servidor…", "El plan gratis lo duerme sin uso; tarda cerca de un minuto. Mientras tanto puedes usar la demo."],
  en_vivo: ["En vivo", "Conectado al servidor: lo que hagas aquí aparece al instante en los demás aparatos de esta sala."],
  reconectando: ["Reconectando…", "Se perdió la conexión en vivo; se recupera sola."],
  sin_servidor: ["Sin servidor", "No se pudo conectar. Estás usando la demo en este navegador."],
};

export function IndicadorSala() {
  const c = useConexion();
  const [abierta, setAbierta] = useState(false);
  if (c.estado === "local") return null;
  const [titulo] = TEXTOS[c.estado];
  return (
    <>
      <button type="button" className={`indicador indicador--${c.estado}`} onClick={() => setAbierta(true)}
        aria-label={`${titulo}${c.sala ? `, sala ${c.sala}` : ""}. Compartir sala`}>
        <motion.span className="indicador__punto" animate={c.estado === "en_vivo" ? { scale: [1, 1.5, 1], opacity: [1, 0.5, 1] } : {}}
          transition={{ repeat: Infinity, duration: 2 }} />
        <span>{titulo}</span>
        {c.sala && <code>{c.sala}</code>}
      </button>
      <AnimatePresence>{abierta && <VentanaSala onCerrar={() => setAbierta(false)} />}</AnimatePresence>
    </>
  );
}

export function VentanaSala({ onCerrar }) {
  return (
    <motion.div className="ventana-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCerrar}>
      <motion.div className="ventana" role="dialog" aria-modal="true" aria-labelledby="t-sala" onClick={(e) => e.stopPropagation()}
        initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }}>
        <button type="button" className="ventana__cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        <CompartirSala titulo />
      </motion.div>
    </motion.div>
  );
}

/** El QR y el código de la sala, más entrar a otra o crear una nueva. Se usa en la ventana y en el inicio. */
export function CompartirSala({ titulo = false }) {
  const c = useConexion();
  const [svg, setSvg] = useState("");
  const [vista, setVista] = useState("mesero");
  const [otra, setOtra] = useState("");
  const [error, setError] = useState("");
  const enlace = c.sala ? servidor.enlaceDeSala(vista) : "";

  useEffect(() => {
    if (!enlace) return;
    QRCode.toString(enlace, { type: "svg", margin: 1, color: { dark: "#1f1a17", light: "#ffffff" } }).then(setSvg);
  }, [enlace]);

  const [estadoTitulo, explicacion] = TEXTOS[c.estado];
  return (
    <div className="compartir">
      {titulo && <h2 id="t-sala">{c.sala ? `Sala ${c.sala}` : estadoTitulo}</h2>}
      <p className="pista">{explicacion}</p>
      {c.estado === "sin_servidor" && <button type="button" className="boton" onClick={() => servidor.reintentar()}>Reintentar</button>}
      {c.sala && (
        <>
          <div className="compartir__qr">
            <motion.div key={enlace} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} dangerouslySetInnerHTML={{ __html: svg }}
              role="img" aria-label={`Código QR para abrir la vista ${vista} de la sala ${c.sala}`} />
            <div>
              <p><strong>Escanéalo con tu celular</strong> y se abre esta misma sala.</p>
              <div className="compartir__vistas" role="radiogroup" aria-label="Qué vista abre el QR">
                {[["mesero", "Mesero"], ["cliente", "Cliente"], ["cocina", "Cocina"]].map(([v, t]) => (
                  <button key={v} type="button" role="radio" aria-checked={vista === v} className="chip" onClick={() => setVista(v)}>{t}</button>
                ))}
              </div>
              <p className="compartir__enlace"><a href={enlace} target="_blank" rel="noreferrer">{enlace.replace(/^https?:\/\//, "")}</a></p>
            </div>
          </div>
          <form className="compartir__otra" onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            try { await servidor.cambiarDeSala(otra); setOtra(""); } catch (err) { setError(err.message); }
          }}>
            <input placeholder="Código de otra sala" value={otra} maxLength={6} onChange={(e) => setOtra(e.target.value.toUpperCase())} aria-label="Código de otra sala" />
            <button type="submit" className="boton boton--fantasma" disabled={otra.length !== 6}>Entrar</button>
            <button type="button" className="enlace" onClick={() => servidor.cambiarDeSala("")}>Crear sala nueva</button>
          </form>
          {error && <p className="error">{error}</p>}
        </>
      )}
    </div>
  );
}
