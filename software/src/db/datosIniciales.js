import { cifrarClave } from '../servicios/claves.js';
import { enTransaccion } from './conexion.js';

const PRODUCTOS = [
  // código, nombre, precio, stock, demanda diaria, días entrega, seguridad, máximo
  ['CEM-001', 'Cemento gris 50 kg', 32000, 45, 10, 3, 20, 200],
  ['VAR-012', 'Varilla corrugada 1/2"', 28500, 180, 12, 4, 30, 300],
  ['PIN-101', 'Pintura blanca tipo 1 galón', 68000, 14, 2, 5, 6, 60],
  ['TUB-034', 'Tubo PVC 3/4" x 6 m', 15900, 95, 6, 3, 15, 150],
  ['TOR-220', 'Tornillo drywall 6x1 (caja)', 12500, 60, 4, 2, 10, 100],
];

// Crea usuarios (y productos de ejemplo) solo cuando la base de datos está vacía.
export function cargarDatosIniciales(bd, config) {
  if (bd.prepare('SELECT COUNT(*) AS n FROM usuarios').get().n > 0) return;

  enTransaccion(bd, () => {
    const usuario = bd.prepare(
      'INSERT INTO usuarios (usuario, nombre, clave_hash, rol) VALUES (?, ?, ?, ?)');
    const { lastInsertRowid: adminId } = usuario.run(
      'admin', 'Administrador', cifrarClave(config.claveAdmin), 'admin');
    usuario.run('operador', 'Operador de bodega', cifrarClave(config.claveOperador), 'operador');

    if (!config.datosDemo) return;
    const producto = bd.prepare(`INSERT INTO productos
      (codigo, nombre, precio, stock, demanda_diaria, dias_entrega, stock_seguridad, stock_maximo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const inicial = bd.prepare(`INSERT INTO movimientos (producto_id, usuario_id, tipo, cantidad, nota)
      VALUES (?, ?, 'entrada', ?, 'Inventario inicial')`);
    for (const fila of PRODUCTOS) {
      const { lastInsertRowid } = producto.run(...fila);
      inicial.run(lastInsertRowid, adminId, fila[3]);
    }
  });
}
