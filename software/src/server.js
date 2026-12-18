import { config } from './config.js';
import { abrirBd } from './db/conexion.js';
import { cargarDatosIniciales } from './db/datosIniciales.js';
import { crearApp } from './app.js';

const bd = abrirBd(config.rutaBd);
cargarDatosIniciales(bd, config);

// Solo escucha en este equipo (127.0.0.1); no queda expuesto a la red.
crearApp(bd, config).listen(config.puerto, '127.0.0.1', (error) => {
  if (error) {
    console.error(`No se pudo iniciar en el puerto ${config.puerto}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Inventario listo en http://localhost:${config.puerto}`);
});
