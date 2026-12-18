// Configuración central: todo lo que cambia entre equipos llega por variables de entorno.
export const config = {
  puerto: Number(process.env.PUERTO ?? 3000),
  rutaBd: process.env.RUTA_BD ?? 'datos/inventario.db',
  claveAdmin: process.env.CLAVE_ADMIN ?? 'Admin2026',
  claveOperador: process.env.CLAVE_OPERADOR ?? 'Bodega2026',
  datosDemo: (process.env.DATOS_DEMO ?? 'si') === 'si',
  horasSesion: 8,
};
