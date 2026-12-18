# Control de inventario

Aplicación web para registrar productos, entradas y salidas de bodega, y saber qué pedir y cuánto.

Requiere Node.js 22.13 o superior.

```
npm install
npm start
```

Abre http://localhost:3000. Los usuarios iniciales (`admin` y `operador`) y sus claves están en
`.env.example`. Para cambiarlas, copia ese archivo como `.env` **antes** del primer arranque.

Pruebas automáticas: `npm test`

El esquema de la base de datos está en `src/db/esquema.sql` y se crea solo al arrancar.
