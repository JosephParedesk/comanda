// Conexión con comanda-backend. Si la web se compiló con VITE_API_URL, cada visitante trabaja en
// una "sala" del servidor: los datos viven en PostgreSQL y los cambios llegan a todos los aparatos
// por WebSocket. Sin servidor (o si no responde) tienda.js sigue con la demo en el navegador.

const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const CLAVE_SALA = "comanda-sala";
const ESPERA_MAXIMA_MS = 90_000; // el plan gratis duerme el servidor; despertarlo tarda cerca de un minuto
const AVISO_DESPERTANDO_MS = 3_500;

let remoto = null; // la sala tal como la mandó el servidor
let sala = null;
let conexion = { estado: API ? "conectando" : "local", sala: null };
let avisar = () => {};
let socket = null;
let reintentos = 0;
let latido = null;

export const hayServidor = Boolean(API);
export const enVivo = () => remoto != null;
export const estadoRemoto = () => remoto;
export const estadoConexion = () => conexion;

function ponerConexion(cambios) {
  conexion = { ...conexion, ...cambios };
  avisar();
}

function errorDeComanda(mensaje) {
  const e = new Error(mensaje);
  e.deComanda = true; // App muestra estos errores si nadie más los atrapa
  return e;
}

/** Arranca la conexión: retoma la sala de la URL o la guardada, o crea una nueva. */
export async function iniciar(alCambiar) {
  avisar = alCambiar;
  if (!API) return;
  const deLaUrl = new URLSearchParams(location.search).get("sala");
  sala = (deLaUrl || localStorage.getItem(CLAVE_SALA) || "").toUpperCase() || null;
  await conectar();
}

export async function reintentar() {
  ponerConexion({ estado: "conectando" });
  await conectar();
}

async function conectar() {
  const aviso = setTimeout(() => conexion.estado === "conectando" && ponerConexion({ estado: "despertando" }), AVISO_DESPERTANDO_MS);
  try {
    let datos = sala ? await pedir("GET", `/api/salas/${sala}`, null, true) : null;
    if (!datos) {
      const nueva = await pedir("POST", "/api/salas");
      sala = nueva.codigo;
      datos = await pedir("GET", `/api/salas/${sala}`);
    }
    usarSala(sala);
    remoto = datos;
    ponerConexion({ estado: "en_vivo", sala });
    abrirSocket();
  } catch {
    ponerConexion({ estado: "sin_servidor" });
  } finally {
    clearTimeout(aviso);
  }
}

/** Entra a otra sala (la de otro aparato) o crea una nueva si el código va vacío. */
export async function cambiarDeSala(codigo) {
  cerrarSocket();
  remoto = null;
  sala = codigo ? codigo.trim().toUpperCase() : null;
  if (!sala) localStorage.removeItem(CLAVE_SALA);
  ponerConexion({ estado: "conectando", sala });
  await conectar();
  if (codigo && conexion.sala !== codigo.trim().toUpperCase()) throw errorDeComanda("No existe una sala con ese código.");
}

function usarSala(codigo) {
  localStorage.setItem(CLAVE_SALA, codigo);
  const url = new URL(location.href);
  if (url.searchParams.get("sala") !== codigo) {
    url.searchParams.set("sala", codigo);
    history.replaceState(null, "", url);
  }
}

/** El enlace que abre esta sala en otro aparato, directo en una vista. */
export const enlaceDeSala = (vista = "mesero") => `${location.origin}/?sala=${sala}#/${vista}`;

/* ---------- WebSocket ---------- */

function abrirSocket() {
  cerrarSocket();
  const ws = new WebSocket(`${API.replace(/^http/, "ws")}/ws/salas/${sala}`);
  socket = ws;
  ws.onopen = () => {
    reintentos = 0;
    latido = setInterval(() => ws.readyState === 1 && ws.send("ping"), 25_000);
    if (conexion.estado !== "en_vivo") ponerConexion({ estado: "en_vivo" });
  };
  ws.onmessage = (m) => {
    if (m.data === "pong") return;
    remoto = JSON.parse(m.data);
    avisar();
  };
  ws.onclose = () => {
    clearInterval(latido);
    if (socket !== ws) return; // se cerró a propósito
    ponerConexion({ estado: "reconectando" });
    // Reintenta cada vez más espaciado (hasta 15 s); al volver, el servidor manda la sala completa.
    setTimeout(abrirSocket, Math.min(15_000, 1_000 * 2 ** reintentos++));
  };
}

function cerrarSocket() {
  const ws = socket;
  socket = null;
  clearInterval(latido);
  ws?.close();
}

/* ---------- HTTP ---------- */

async function pedir(metodo, ruta, cuerpo, nuloSi404 = false) {
  const control = new AbortController();
  const corte = setTimeout(() => control.abort(), ESPERA_MAXIMA_MS);
  try {
    const r = await fetch(API + ruta, {
      method: metodo,
      headers: cuerpo ? { "Content-Type": "application/json" } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: control.signal,
    });
    if (nuloSi404 && r.status === 404) return null;
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) throw errorDeComanda(datos.mensaje ?? "El servidor no pudo hacer ese cambio.");
    return datos;
  } catch (e) {
    if (e.deComanda) throw e;
    throw errorDeComanda("No hay conexión con el servidor. Revisa tu internet.");
  } finally {
    clearTimeout(corte);
  }
}

/** Una acción sobre la sala: el servidor responde con la sala actualizada y su id si creó algo. */
async function accion(metodo, ruta, cuerpo) {
  const datos = await pedir(metodo, `/api/salas/${sala}${ruta}`, cuerpo);
  if (datos.estado) {
    remoto = datos.estado;
    avisar();
  }
  return datos.id;
}

/**
 * Para lo que se escribe tecla a tecla (nombres, precios): se ve al instante en pantalla y se
 * envía al servidor cuando la persona deja de escribir, uno por campo.
 */
const pendientes = new Map();
function editarEnVivo(clave, aplicar, enviar) {
  const copia = structuredClone(remoto);
  aplicar(copia);
  remoto = copia;
  avisar();
  clearTimeout(pendientes.get(clave));
  pendientes.set(clave, setTimeout(() => { pendientes.delete(clave); enviar(remoto).catch(mostrar); }, 450));
}
const mostrar = (e) => window.dispatchEvent(new CustomEvent("comanda-error", { detail: e.message }));

/* ---------- Acciones ---------- */

const items = (lista) => lista.map((i) => ({ platoId: i.platoId, cantidad: i.cantidad, nota: i.nota ?? "" }));

export function enviarComanda({ mesaId, items: lista, usuarioId }) {
  const pin = usuarioId ? remoto.usuarios.find((u) => u.id === usuarioId)?.pin : undefined;
  return accion("POST", "/comandas", { mesaId, items: items(lista), usuarioId, pin });
}
export const crearDomicilio = ({ cliente, items: lista, codigoCupon }) =>
  accion("POST", "/pedidos", { cliente, items: items(lista), codigoCupon });
export const moverComanda = (comandaId, accionCocina) => accion("POST", `/comandas/${comandaId}/${accionCocina}`);
export const pedirCuenta = (cuentaId) => accion("POST", `/cuentas/${cuentaId}/pedir-cuenta`);
export const despachar = (cuentaId) => accion("POST", `/cuentas/${cuentaId}/despachar`);
export const cobrar = (cuentaId, pago) => accion("POST", `/cuentas/${cuentaId}/cobrar`, pago);
export const reiniciar = () => accion("POST", "/reiniciar");

export const cambiarConfig = (campo, valor) => editarEnVivo("config", (s) => { s.config[campo] = valor; },
  (s) => accion("PUT", "/config", s.config));

export function guardarPlato(p) {
  if (!p.id) return accion("PUT", "/platos", p);
  editarEnVivo(`plato-${p.id}`, (s) => { Object.assign(s.menu.find((x) => x.id === p.id), p); },
    (s) => accion("PUT", "/platos", s.menu.find((x) => x.id === p.id)));
}
export const quitarPlato = (id) => accion("DELETE", `/platos/${id}`);

export function guardarMesa(m) {
  if (!m.id) return accion("PUT", "/mesas", m);
  editarEnVivo(`mesa-${m.id}`, (s) => { Object.assign(s.mesas.find((x) => x.id === m.id), m); },
    (s) => accion("PUT", "/mesas", s.mesas.find((x) => x.id === m.id)));
}
export const quitarMesa = (id) => accion("DELETE", `/mesas/${id}`);

export function guardarUsuario(u) {
  if (!u.id) return accion("PUT", "/usuarios", u);
  editarEnVivo(`usuario-${u.id}`, (s) => { Object.assign(s.usuarios.find((x) => x.id === u.id), u); },
    (s) => accion("PUT", "/usuarios", s.usuarios.find((x) => x.id === u.id)));
}
export const quitarUsuario = (id) => accion("DELETE", `/usuarios/${id}`);

export function guardarCupon(c) {
  const codigo = c.codigo.trim().toUpperCase();
  const existente = remoto.cupones.find((x) => x.codigo === codigo);
  if (!existente) return accion("PUT", "/cupones", { activo: true, ...c, codigo });
  editarEnVivo(`cupon-${codigo}`, (s) => { Object.assign(s.cupones.find((x) => x.codigo === codigo), c, { codigo }); },
    (s) => accion("PUT", "/cupones", s.cupones.find((x) => x.codigo === codigo)));
}
