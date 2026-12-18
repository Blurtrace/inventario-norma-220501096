import express from 'express';
import { fileURLToPath } from 'node:url';
import { crearRepoUsuarios } from './repositorios/usuarios.js';
import { crearRepoProductos } from './repositorios/productos.js';
import { crearRepoMovimientos } from './repositorios/movimientos.js';
import { crearServicioAutenticacion } from './servicios/autenticacion.js';
import { crearServicioInventario } from './servicios/inventario.js';
import { crearControladorSesion } from './controladores/sesion.js';
import { crearControladorInventario } from './controladores/inventario.js';
import { cabecerasSeguras, exigirRol, exigirSesion } from './middlewares/seguridad.js';
import { manejarErrores } from './middlewares/errores.js';
import { ErrorNegocio } from './errores.js';

// Arma la aplicación: cada capa recibe la de abajo como parámetro (inyección de dependencias).
export function crearApp(bd, config) {
  const autenticacion = crearServicioAutenticacion(crearRepoUsuarios(bd), config.horasSesion);
  const inventario = crearServicioInventario({
    bd, productos: crearRepoProductos(bd), movimientos: crearRepoMovimientos(bd),
  });
  const sesion = crearControladorSesion(autenticacion, config.horasSesion);
  const control = crearControladorInventario(inventario);
  const soloAdmin = exigirRol('admin');

  const api = express.Router();
  api.post('/sesion', sesion.ingresar);
  api.use(exigirSesion(autenticacion)); // Desde aquí, todo exige haber iniciado sesión.
  api.get('/sesion', sesion.actual);
  api.delete('/sesion', sesion.salir);
  api.get('/resumen', control.resumen);
  api.get('/productos', control.listar);
  api.post('/productos', soloAdmin, control.crear);
  api.put('/productos/:id', soloAdmin, control.actualizar);
  api.delete('/productos/:id', soloAdmin, control.retirar);
  api.get('/movimientos', control.historial);
  api.post('/movimientos', control.registrarMovimiento);
  api.use((req, res, next) => next(new ErrorNegocio(404, 'Ruta no encontrada')));

  const app = express();
  app.disable('x-powered-by');
  app.use(cabecerasSeguras);
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', api);
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  app.use(manejarErrores);
  return app;
}
