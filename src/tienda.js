// Los datos del restaurante y todo lo que se puede hacer con ellos. Viven en localStorage y
// el evento "storage" avisa a las demás pestañas, así que un pedido enviado desde el celular
// del mesero aparece en cocina al instante si cocina está abierta en otra pestaña.
//
// Modelo:
//   cuenta   = lo que se le cobra a una mesa o a un domicilio. Se abre con el primer pedido.
//   comanda  = cada tanda de platos que se envía a cocina. Una cuenta tiene una o varias.
//   comanda.estado: por_aprobar → pendiente → preparando → listo → entregado
//   cuenta de domicilio: entrega = recibido → en_camino → entregado
import { useSyncExternalStore } from "react";
import * as servidor from "./servidor.js";

const CLAVE = "comanda-demo-v2";
const MIN = 60_000;

/** Foto de referencia de Unsplash (licencia libre). Un restaurante real sube las suyas desde el administrador. */
export const foto = (id, ancho = 800) => `https://images.unsplash.com/${id}?w=${ancho}&q=70&auto=format&fit=crop`;

const MENU = [
  ["Hamburguesas", "Doble Fogón", "🍔", 29000, "Doble carne, doble queso cheddar, tomate, cebolla morada y lechuga en pan brioche.", "photo-1553979459-d2229ba7433b"],
  ["Hamburguesas", "Hamburguesa de la casa", "🍔", 22000, "Carne de res, queso, tocineta y papas.", "photo-1568901346375-23c9450c58cd"],
  ["Hamburguesas", "Criolla", "🍔", 25000, "Carne, chorizo, hogao, queso costeño y papas en canasta.", "photo-1594212699903-ec8a3eca50f5"],
  ["Entradas", "Empanadas (3)", "🥟", 8000, "De pipián, con ají de la casa.", "photo-1548228586-171fb0887ac0"],
  ["Entradas", "Patacón con hogao", "🫓", 12000, "Patacón grande, hogao y queso costeño."],
  ["Entradas", "Arepa con queso", "🧀", 7000, "Arepa de maíz asada con quesito."],
  ["Platos fuertes", "Bandeja paisa", "🍛", 32000, "Fríjoles, arroz, chicharrón, carne molida, huevo, maduro y arepa."],
  ["Platos fuertes", "Ajiaco santafereño", "🍲", 26000, "Con pollo, mazorca, crema y alcaparras."],
  ["Platos fuertes", "Sancocho de gallina", "🥘", 24000, "Con yuca, papa, plátano y arroz aparte."],
  ["Platos fuertes", "Churrasco", "🥩", 38000, "350 g a la parrilla, papa salada y chimichurri.", "photo-1432139555190-58524dae6a55"],
  ["Platos fuertes", "Mojarra frita", "🐟", 34000, "Con patacón, arroz con coco y ensalada."],
  ["Bebidas", "Limonada de coco", "🥥", 9000, "Cremosa, con coco rallado.", "photo-1513558003720-343f3a99d97b"],
  ["Bebidas", "Jugo de mora", "🍹", 6000, "En agua o en leche."],
  ["Bebidas", "Gaseosa", "🥤", 4500, ""],
  ["Bebidas", "Cerveza", "🍺", 6500, ""],
  ["Postres", "Arroz con leche", "🍮", 7000, ""],
  ["Postres", "Brownie con helado", "🍫", 11000, "Tibio, con helado de vainilla y arequipe.", "photo-1551024506-0bccd828d307"],
];

function semilla() {
  const ahora = Date.now();
  const menu = MENU.map(([categoria, nombre, icono, precio, descripcion, fotoId], i) => ({ id: `p${i + 1}`, categoria, nombre, icono, precio, descripcion, agotado: false, foto: fotoId ? foto(fotoId, 600) : undefined }));
  const plato = (nombre) => menu.find((p) => p.nombre === nombre).id;
  const mesas = [2, 4, 4, 6, 2, 4, 8, 4].map((sillas, i) => ({ id: `m${i + 1}`, numero: i + 1, sillas, zona: i < 6 ? "Salón" : "Terraza" }));
  const usuarios = [
    { id: "u1", nombre: "Ana Gómez", rol: "mesero", pin: "1111" },
    { id: "u2", nombre: "Carlos Ruiz", rol: "mesero", pin: "2222" },
    { id: "u3", nombre: "Luis Peña", rol: "cocina", pin: "3333" },
    { id: "u4", nombre: "Marta Díaz", rol: "caja", pin: "4444" },
    { id: "u5", nombre: "Administración", rol: "admin", pin: "0000" },
  ];
  const items = (lista, estado) => lista.map(([n, cantidad, nota = ""]) => ({ platoId: plato(n), cantidad, nota, precio: menu.find((p) => p.id === plato(n)).precio, estado }));
  const cuentas = [
    { id: "c1", numero: 101, tipo: "mesa", mesaId: "m1", abierta: ahora - 14 * MIN },
    { id: "c2", numero: 102, tipo: "mesa", mesaId: "m3", abierta: ahora - 52 * MIN, pidioCuenta: true },
    { id: "c3", numero: 103, tipo: "mesa", mesaId: "m6", abierta: ahora - 3 * MIN },
    { id: "c4", numero: 104, tipo: "domicilio", abierta: ahora - 11 * MIN, entrega: "recibido",
      cliente: { nombre: "Valentina Rojas", telefono: "300 555 0101", direccion: "Calle 10 # 4-21, apto 302", pago: "efectivo" } },
    ...[[180, 86500, "tarjeta"], [130, 54000, "efectivo"], [95, 122000, "nequi"], [70, 41000, "efectivo"]].map(([hace, total, metodo], i) => (
      { id: `h${i}`, numero: 90 + i, tipo: i === 2 ? "domicilio" : "mesa", mesaId: i === 2 ? undefined : `m${i + 2}`, abierta: ahora - hace * MIN,
        pagada: { en: ahora - (hace - 40) * MIN, metodo, propina: Math.round(total * 0.1), total } })),
  ];
  const comandas = [
    { id: "k1", cuentaId: "c1", mesero: "Ana Gómez", creada: ahora - 9 * MIN, estado: "preparando", items: items([["Bandeja paisa", 2], ["Limonada de coco", 2]], "preparando") },
    { id: "k2", cuentaId: "c2", mesero: "Carlos Ruiz", creada: ahora - 48 * MIN, estado: "entregado", items: items([["Ajiaco santafereño", 2, "Crema aparte"], ["Jugo de mora", 2]], "entregado") },
    { id: "k3", cuentaId: "c2", mesero: "Carlos Ruiz", creada: ahora - 20 * MIN, estado: "entregado", items: items([["Arroz con leche", 2]], "entregado") },
    { id: "k4", cuentaId: "c3", mesero: "Ana Gómez", creada: ahora - 2 * MIN, estado: "pendiente", items: items([["Churrasco", 1, "Término medio"], ["Patacón con hogao", 1], ["Cerveza", 2]], "pendiente") },
    { id: "k5", cuentaId: "c4", mesero: "Domicilio", creada: ahora - 10 * MIN, estado: "preparando", items: items([["Hamburguesa de la casa", 2, "Una sin cebolla"], ["Gaseosa", 2]], "preparando") },
  ];
  return {
    config: { nombre: "Fogón de la 10", meseroCelular: true, domicilios: true, costoDomicilio: 5000, cajaAntesDeCocina: false, propinaSugerida: 10 },
    menu, mesas, usuarios, cuentas, comandas, siguiente: 105,
    cupones: [
      { codigo: "BIENVENIDO15", tipo: "porcentaje", valor: 15, activo: true, descripcion: "15% de descuento en tu primer pedido" },
      { codigo: "DOMIGRATIS", tipo: "domicilio", valor: 0, activo: true, descripcion: "El domicilio va por nuestra cuenta" },
      { codigo: "MARTESBURGER", tipo: "porcentaje", valor: 25, activo: true, descripcion: "25% los martes en todo el pedido" },
    ],
  };
}

/* ---------- El almacén ---------- */
let estado = cargar();
const oyentes = new Set();

function cargar() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    // Lo guardado manda; lo que no existía cuando se guardó (por ejemplo los cupones) sale de la semilla.
    return guardado ? { ...semilla(), ...guardado } : semilla();
  } catch { return semilla(); }
}
function emitir() { oyentes.forEach((f) => f()); }
function guardar(nuevo) {
  estado = nuevo;
  localStorage.setItem(CLAVE, JSON.stringify(estado));
  emitir();
}
window.addEventListener("storage", (e) => {
  if (e.key !== CLAVE) return;
  estado = e.newValue ? JSON.parse(e.newValue) : semilla();
  emitir();
});

// Con servidor y una sala viva, las pantallas leen la sala del servidor; si no, la del navegador.
const actual = () => servidor.estadoRemoto() ?? estado;
servidor.iniciar(emitir);

export function useTienda() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, actual);
}

let conexionVista = servidor.estadoConexion();
/** Cómo va la conexión con el servidor: local, conectando, despertando, en_vivo, reconectando, sin_servidor. */
export function useConexion() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => {
    const c = servidor.estadoConexion();
    if (c.estado !== conexionVista.estado || c.sala !== conexionVista.sala) conexionVista = c;
    return conexionVista;
  });
}

/** Si hay sala en el servidor, la acción va allá; si no, se resuelve aquí mismo en el navegador. */
const segun = (remota, local) => (...args) => (servidor.enVivo() ? remota(...args) : local(...args));

/** Aplica un cambio sobre una copia y la guarda; las demás pestañas se enteran solas. */
function cambiar(fn) {
  const copia = structuredClone(estado);
  const resultado = fn(copia);
  guardar(copia);
  return resultado;
}

export const reiniciar = segun(servidor.reiniciar, () => guardar(semilla()));
const id = () => Math.random().toString(36).slice(2, 9);

/* ---------- Lecturas ---------- */
export const plato = (s, platoId) => s.menu.find((p) => p.id === platoId);
export const comandasDe = (s, cuentaId) => s.comandas.filter((k) => k.cuentaId === cuentaId);
export const cuentaAbiertaDeMesa = (s, mesaId) => s.cuentas.find((c) => c.mesaId === mesaId && !c.pagada);
export const subtotal = (items) => items.reduce((a, i) => a + i.precio * i.cantidad, 0);

export const paraRecoger = (cuenta) => cuenta.cliente?.modalidad === "recoger";
/** Costo de envío de una cuenta: solo los domicilios que se llevan a casa lo pagan. */
export const costoEnvio = (s, cuenta) => (cuenta.tipo === "domicilio" && !paraRecoger(cuenta) ? s.config.costoDomicilio : 0);

export function totalCuenta(s, cuenta) {
  const platos = comandasDe(s, cuenta.id).reduce((a, k) => a + subtotal(k.items), 0);
  return platos + costoEnvio(s, cuenta) - (cuenta.cupon?.descuento ?? 0);
}

/** Cómo se nombra una cuenta en cocina y caja. */
export function nombreCuenta(s, cuenta) {
  if (cuenta.tipo === "mesa") return `Mesa ${s.mesas.find((m) => m.id === cuenta.mesaId)?.numero ?? "?"}`;
  return `${paraRecoger(cuenta) ? "Para recoger" : "Domicilio"} #${cuenta.numero}`;
}

export function estadoMesa(s, mesaId) {
  const c = cuentaAbiertaDeMesa(s, mesaId);
  if (!c) return "libre";
  return c.pidioCuenta ? "por_pagar" : "ocupada";
}

/** Dónde va un domicilio, tal como lo ve el cliente. */
export function etapaDomicilio(s, cuenta) {
  if (cuenta.pagada || cuenta.entrega === "entregado") return "entregado";
  if (cuenta.entrega === "en_camino") return "en_camino";
  const estados = comandasDe(s, cuenta.id).map((k) => k.estado);
  if (estados.length && estados.every((e) => e === "listo" || e === "entregado")) return "listo";
  if (estados.some((e) => e === "preparando" || e === "listo")) return "en_cocina";
  return "recibido";
}

export const minutosDesde = (t) => Math.max(0, Math.floor((Date.now() - t) / MIN));
export const pesos = (n) => "$" + Math.round(n).toLocaleString("es-CO");

/* ---------- Acciones ---------- */

/** El mesero (celular o estación) envía platos de una mesa. Abre la cuenta si la mesa estaba libre. */
function enviarComandaLocal({ mesaId, items, mesero }) {
  return cambiar((s) => {
    let cuenta = cuentaAbiertaDeMesa(s, mesaId);
    if (!cuenta) {
      cuenta = { id: id(), numero: s.siguiente++, tipo: "mesa", mesaId, abierta: Date.now() };
      s.cuentas.push(cuenta);
    }
    cuenta.pidioCuenta = false;
    nuevaComanda(s, cuenta.id, items, mesero);
    return cuenta.id;
  });
}

export const enviarComanda = segun(servidor.enviarComanda, enviarComandaLocal);

/** Cuánto descuenta un cupón sobre un pedido a domicilio, o por qué no aplica. */
export function aplicarCupon(s, codigo, subtotalPlatos, modalidad = "domicilio") {
  const cupon = s.cupones.find((c) => c.codigo === codigo.trim().toUpperCase());
  if (!cupon) return { error: "Ese cupón no existe." };
  if (!cupon.activo) return { error: "Ese cupón ya no está activo." };
  if (cupon.tipo === "domicilio" && modalidad === "recoger") return { error: "Ese cupón es para domicilios; si recoges no pagas envío." };
  const descuento = cupon.tipo === "domicilio" ? s.config.costoDomicilio : Math.round((subtotalPlatos * cupon.valor) / 100);
  return { cupon, descuento };
}

/** El cliente pide desde su casa. Devuelve la cuenta para seguir el pedido. */
function crearDomicilioLocal({ cliente, items, codigoCupon }) {
  return cambiar((s) => {
    if (!s.config.domicilios) throw new Error("El local no está recibiendo domicilios ahora.");
    const cuenta = { id: id(), numero: s.siguiente++, tipo: "domicilio", abierta: Date.now(), entrega: "recibido", cliente };
    if (codigoCupon) {
      const platos = items.reduce((t, i) => t + plato(s, i.platoId).precio * i.cantidad, 0);
      const { cupon, descuento, error } = aplicarCupon(s, codigoCupon, platos, cliente.modalidad);
      if (error) throw new Error(error);
      cuenta.cupon = { codigo: cupon.codigo, descuento };
    }
    s.cuentas.push(cuenta);
    nuevaComanda(s, cuenta.id, items, cliente.modalidad === "recoger" ? "Para recoger" : "Domicilio");
    return cuenta.id;
  });
}

export const crearDomicilio = segun(servidor.crearDomicilio, crearDomicilioLocal);

function nuevaComanda(s, cuentaId, items, mesero) {
  const estadoInicial = s.config.cajaAntesDeCocina ? "por_aprobar" : "pendiente";
  s.comandas.push({
    id: id(), cuentaId, mesero, creada: Date.now(), estado: estadoInicial,
    items: items.map((i) => ({ platoId: i.platoId, cantidad: i.cantidad, nota: i.nota ?? "", precio: plato(s, i.platoId).precio, estado: estadoInicial })),
  });
}

function ponerEstado(s, comandaId, nuevo) {
  const k = s.comandas.find((x) => x.id === comandaId);
  if (!k) return;
  k.estado = nuevo;
  k.items.forEach((i) => { i.estado = nuevo; });
  if (nuevo === "listo") k.lista = Date.now();
}

export const aprobarComanda = segun((id) => servidor.moverComanda(id, "aprobar"), (comandaId) => cambiar((s) => ponerEstado(s, comandaId, "pendiente")));
export const rechazarComanda = segun((id) => servidor.moverComanda(id, "rechazar"), (comandaId) => cambiar((s) => {
  const k = s.comandas.find((x) => x.id === comandaId);
  s.comandas = s.comandas.filter((x) => x.id !== comandaId);
  // Si la cuenta se quedó sin pedidos (un domicilio rechazado), se cierra.
  if (k && !s.comandas.some((x) => x.cuentaId === k.cuentaId)) s.cuentas = s.cuentas.filter((c) => c.id !== k.cuentaId);
}));
export const empezarComanda = segun((id) => servidor.moverComanda(id, "empezar"), (comandaId) => cambiar((s) => ponerEstado(s, comandaId, "preparando")));
export const terminarComanda = segun((id) => servidor.moverComanda(id, "terminar"), (comandaId) => cambiar((s) => ponerEstado(s, comandaId, "listo")));
export const entregarComanda = segun((id) => servidor.moverComanda(id, "entregar"), (comandaId) => cambiar((s) => ponerEstado(s, comandaId, "entregado")));

export const pedirCuenta = segun(servidor.pedirCuenta, (cuentaId) => cambiar((s) => { s.cuentas.find((c) => c.id === cuentaId).pidioCuenta = true; }));

export const despachar = segun(servidor.despachar, (cuentaId) => cambiar((s) => {
  const c = s.cuentas.find((x) => x.id === cuentaId);
  c.entrega = "en_camino";
  comandasDe(s, cuentaId).forEach((k) => ponerEstado(s, k.id, "entregado"));
}));

/** Cobra la cuenta: libera la mesa o cierra el domicilio. */
export const cobrar = segun(servidor.cobrar, (cuentaId, { metodo, propina }) => cambiar((s) => {
  const c = s.cuentas.find((x) => x.id === cuentaId);
  c.pagada = { en: Date.now(), metodo, propina, total: totalCuenta(s, c) + propina };
  if (c.tipo === "domicilio") c.entrega = "entregado";
}));

/* ---------- Administración ---------- */
export const cambiarConfig = segun(servidor.cambiarConfig, (campo, valor) => cambiar((s) => { s.config[campo] = valor; }));

export const guardarPlato = segun(servidor.guardarPlato, (p) => cambiar((s) => {
  const i = s.menu.findIndex((x) => x.id === p.id);
  if (i >= 0) s.menu[i] = { ...s.menu[i], ...p };
  else s.menu.push({ agotado: false, descripcion: "", icono: "🍽️", ...p, id: id() });
}));
export const quitarPlato = segun(servidor.quitarPlato, (platoId) => cambiar((s) => { s.menu = s.menu.filter((p) => p.id !== platoId); }));

export const guardarMesa = segun(servidor.guardarMesa, (m) => cambiar((s) => {
  const i = s.mesas.findIndex((x) => x.id === m.id);
  if (i >= 0) s.mesas[i] = { ...s.mesas[i], ...m };
  else s.mesas.push({ zona: "Salón", sillas: 4, ...m, id: id(), numero: Math.max(0, ...s.mesas.map((x) => x.numero)) + 1 });
}));
export const quitarMesa = segun(servidor.quitarMesa, (mesaId) => cambiar((s) => {
  if (cuentaAbiertaDeMesa(s, mesaId)) throw new Error("La mesa tiene una cuenta abierta.");
  s.mesas = s.mesas.filter((m) => m.id !== mesaId);
}));

export const guardarUsuario = segun(servidor.guardarUsuario, (u) => cambiar((s) => {
  const i = s.usuarios.findIndex((x) => x.id === u.id);
  if (i >= 0) s.usuarios[i] = { ...s.usuarios[i], ...u };
  else s.usuarios.push({ ...u, id: id() });
}));
export const quitarUsuario = segun(servidor.quitarUsuario, (usuarioId) => cambiar((s) => { s.usuarios = s.usuarios.filter((u) => u.id !== usuarioId); }));

export const guardarCupon = segun(servidor.guardarCupon, (c) => cambiar((s) => {
  const codigo = c.codigo.trim().toUpperCase();
  const i = s.cupones.findIndex((x) => x.codigo === codigo);
  if (i >= 0) s.cupones[i] = { ...s.cupones[i], ...c, codigo };
  else s.cupones.push({ activo: true, ...c, codigo });
}));
