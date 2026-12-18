const CAMPOS = ['codigo', 'nombre', 'precio', 'demanda_diaria', 'dias_entrega',
  'stock_seguridad', 'stock_maximo'];
const valores = (p) => CAMPOS.map((campo) => p[campo]);

// Acceso a datos de productos. Los parámetros (?) evitan la inyección SQL.
export function crearRepoProductos(bd) {
  return {
    listar: () => bd.prepare('SELECT * FROM productos WHERE activo = 1 ORDER BY nombre').all(),
    buscar: (id) => bd.prepare('SELECT * FROM productos WHERE id = ? AND activo = 1').get(id),
    buscarPorCodigo: (codigo) =>
      bd.prepare('SELECT * FROM productos WHERE codigo = ?').get(codigo),
    crear: (p) => Number(bd.prepare(
      `INSERT INTO productos (${CAMPOS.join(', ')}) VALUES (${CAMPOS.map(() => '?').join(', ')})`,
    ).run(...valores(p)).lastInsertRowid),
    actualizar: (id, p) => bd.prepare(
      `UPDATE productos SET ${CAMPOS.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    ).run(...valores(p), id),
    desactivar: (id) => bd.prepare('UPDATE productos SET activo = 0 WHERE id = ?').run(id),
    cambiarStock: (id, stock) =>
      bd.prepare('UPDATE productos SET stock = ? WHERE id = ?').run(stock, id),
  };
}
