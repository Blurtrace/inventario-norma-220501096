import { ErrorNegocio } from '../errores.js';

// Único lugar que convierte errores en respuestas HTTP.
export function manejarErrores(error, req, res, _next) {
  if (error instanceof ErrorNegocio) {
    return res.status(error.estado).json({ error: error.message, detalles: error.detalles });
  }
  // Errores de la petición que detecta Express: JSON mal formado, cuerpo muy grande, etc.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'La petición no es válida', detalles: [] });
  }
  console.error(error); // El detalle técnico queda en el servidor, no se le muestra al usuario.
  return res.status(500).json({ error: 'Ocurrió un error interno', detalles: [] });
}
