# Comanda

Sistema para restaurantes: pedidos a domicilio, meseros con celular, estación de mesas, pantalla de cocina, caja y administración. Esta es la versión de demostración: corre entera en el navegador, sin servidor.

**Demo:** https://comanda-joseph.vercel.app

## Las vistas

| Vista | Quién la usa | Qué hace |
|---|---|---|
| Cliente | El cliente desde su casa | Web del local: portada con foto, categorías, hamburguesa de la semana que se arma con el scroll, bebidas que giran, cupones, menú y carrito para recoger o a domicilio con seguimiento en vivo |
| Mesero | Cada mesero en su celular | Entra con su PIN, elige la mesa, toma el pedido con notas y lo envía; recibe aviso cuando un plato está listo |
| Estación | Un computador o tablet fijo | Plano de mesas (libre, ocupada, pidió la cuenta) con sus sillas y el pedido general de cada mesa |
| Cocina | La pantalla de cocina | Comandas por tiempo de espera: en cola → preparando → listo |
| Caja | Quien cobra | Aprueba pedidos si se configura, cobra con propina y medio de pago, divide la cuenta, despacha domicilios y muestra las ventas del día |
| Administrador | El dueño | Prende o apaga los celulares de meseros, los domicilios y la aprobación en caja; edita menú, mesas, perfiles con PIN y cupones |

Para mostrarla, abre dos vistas en pestañas distintas (por ejemplo Mesero y Cocina): los datos viven en `localStorage` y el evento `storage` sincroniza las pestañas, así que lo que envía el mesero aparece en cocina al instante.

## Correr en local

```bash
npm install
npm run dev
```

## Código

- `src/tienda.js`: los datos, las reglas (cuentas, comandas y sus estados) y la sincronización entre pestañas.
- `src/vistas/`: una vista por perfil.
- `src/componentes.jsx`: el menú, las líneas del pedido y piezas compartidas.

## Con servidor en tiempo real

Si se compila con `VITE_API_URL`, la web usa [comanda-backend](https://github.com/JosephParedesk/comanda-backend) (Spring Boot, PostgreSQL y WebSocket): cada visitante recibe su propia sala, la barra muestra si está «En vivo» y un código QR abre la misma sala en el celular, así el mesero pide desde su teléfono y el pedido aparece al instante en la cocina del computador. `src/servidor.js` es la conexión y `tienda.js` decide: con sala en el servidor, las acciones van allá; sin servidor (o si no responde) sigue la demo en el navegador.

```bash
VITE_API_URL=http://localhost:8080 npm run dev
```

El restaurante «Fogón de la 10» y todos sus datos son ficticios. Las fotos son de referencia, de [Unsplash](https://unsplash.com) (licencia libre); un restaurante real sube las suyas.
