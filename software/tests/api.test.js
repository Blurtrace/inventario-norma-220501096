import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { abrirBd } from '../src/db/conexion.js';
import { cargarDatosIniciales } from '../src/db/datosIniciales.js';
import { crearApp } from '../src/app.js';

const config = { claveAdmin: 'Prueba-Admin1', claveOperador: 'Prueba-Oper1', datosDemo: false, horasSesion: 1 };
const producto = {
  codigo: 'cem-900', nombre: 'Cemento', precio: 30000,
  demanda_diaria: 10, dias_entrega: 3, stock_seguridad: 20, stock_maximo: 200,
};
const bd = abrirBd(':memory:'); // Base de datos temporal: las pruebas no tocan los datos reales.
let servidor; let admin; let operador; let id;

async function pedir(ruta, { metodo = 'GET', cookie = '', cuerpo } = {}) {
  const r = await fetch(`http://127.0.0.1:${servidor.address().port}/api/${ruta}`, {
    method: metodo, headers: { cookie, 'Content-Type': 'application/json' },
    body: cuerpo && (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
  });
  return { estado: r.status, cookie: r.headers.get('set-cookie'), datos: r.status === 204 ? null : await r.json() };
}
const ingresar = async (usuario, clave) =>
  (await pedir('sesion', { metodo: 'POST', cuerpo: { usuario, clave } })).cookie.split(';')[0];
const mover = (tipo, cantidad, cookie = operador) =>
  pedir('movimientos', { metodo: 'POST', cookie, cuerpo: { producto_id: id, tipo, cantidad } });

before(async () => {
  cargarDatosIniciales(bd, config);
  servidor = crearApp(bd, config).listen(0, '127.0.0.1');
  await new Promise((listo) => { servidor.once('listening', listo); });
  admin = await ingresar('admin', config.claveAdmin);
  operador = await ingresar('operador', config.claveOperador);
});
after(() => { servidor.close(); bd.close(); });

test('sin sesión no se accede a los datos', async () => {
  assert.equal((await pedir('productos')).estado, 401);
});
test('clave incorrecta y usuario inexistente reciben el mismo mensaje', async () => {
  const mala = await pedir('sesion', { metodo: 'POST', cuerpo: { usuario: 'admin', clave: 'x' } });
  const nadie = await pedir('sesion', { metodo: 'POST', cuerpo: { usuario: 'nadie', clave: 'x' } });
  assert.equal(mala.estado, 401);
  assert.deepEqual(mala.datos, nadie.datos);
});
test('la cookie de sesión es HttpOnly y SameSite=Strict', async () => {
  const { cookie } = await pedir('sesion', { metodo: 'POST', cuerpo: { usuario: 'admin', clave: config.claveAdmin } });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
});
test('las claves no se guardan en texto plano', () => {
  const fila = bd.prepare("SELECT clave_hash FROM usuarios WHERE usuario = 'admin'").get();
  assert.ok(!fila.clave_hash.includes(config.claveAdmin));
});
test('el operador no puede crear productos', async () => {
  assert.equal((await pedir('productos', { metodo: 'POST', cookie: operador, cuerpo: producto })).estado, 403);
});
test('el administrador crea un producto y el código se normaliza', async () => {
  const r = await pedir('productos', { metodo: 'POST', cookie: admin, cuerpo: producto });
  assert.equal(r.estado, 201);
  assert.equal(r.datos.codigo, 'CEM-900');
  assert.equal(r.datos.stock, 0);
  id = r.datos.id;
});
test('no acepta un código repetido', async () => {
  assert.equal((await pedir('productos', { metodo: 'POST', cookie: admin, cuerpo: producto })).estado, 409);
});
test('informa todos los errores de validación', async () => {
  const r = await pedir('productos', {
    metodo: 'POST', cookie: admin, cuerpo: { ...producto, codigo: '!', nombre: ' ', precio: -1 },
  });
  assert.equal(r.estado, 400);
  assert.equal(r.datos.detalles.length, 3);
});
test('el stock máximo debe superar el punto de reorden', async () => {
  const r = await pedir('productos', {
    metodo: 'POST', cookie: admin, cuerpo: { ...producto, codigo: 'XYZ-1', stock_maximo: 50 },
  });
  assert.equal(r.estado, 400);
});
test('una entrada suma y una salida resta', async () => {
  assert.equal((await mover('entrada', 100)).datos.stock, 100);
  const salida = await mover('salida', 50);
  assert.equal(salida.datos.stock, 50);
  assert.equal(salida.datos.cantidad_a_pedir, 150);
});
test('rechaza salidas sin stock y entradas sobre el máximo, sin dejar rastro', async () => {
  assert.equal((await mover('salida', 51)).estado, 409);
  assert.equal((await mover('entrada', 151)).estado, 409);
  assert.equal((await pedir('movimientos', { cookie: admin })).datos.length, 2);
  assert.equal((await pedir('productos', { cookie: admin })).datos[0].stock, 50);
});
test('rechaza cantidades inválidas', async () => {
  for (const cantidad of [0, -5, 1.5, '3', null]) {
    assert.equal((await mover('entrada', cantidad)).estado, 400);
  }
});
test('un texto con comillas SQL se guarda como texto', async () => {
  const nombre = "'); DROP TABLE productos; --";
  const r = await pedir(`productos/${id}`, { metodo: 'PUT', cookie: admin, cuerpo: { ...producto, nombre } });
  assert.equal(r.datos.nombre, nombre);
});
test('el resumen calcula unidades, valor y productos por pedir', async () => {
  const { datos } = await pedir('resumen', { cookie: operador });
  assert.equal(datos.unidades, 50);
  assert.equal(datos.valor, 1_500_000);
  assert.equal(datos.por_pedir.length, 1);
});
test('un JSON mal formado devuelve 400', async () => {
  assert.equal((await pedir('sesion', { metodo: 'POST', cuerpo: '{mal' })).estado, 400);
});
test('retirar oculta el producto y conserva el historial', async () => {
  assert.equal((await pedir(`productos/${id}`, { metodo: 'DELETE', cookie: admin })).estado, 204);
  assert.equal((await pedir('productos', { cookie: admin })).datos.length, 0);
  assert.equal((await pedir('movimientos', { cookie: admin })).datos.length, 2);
  assert.equal((await mover('entrada', 1)).estado, 404);
});
test('al salir, la sesión deja de servir', async () => {
  assert.equal((await pedir('sesion', { metodo: 'DELETE', cookie: admin })).estado, 204);
  assert.equal((await pedir('productos', { cookie: admin })).estado, 401);
});
