// Acceso a datos del historial de entradas y salidas.
export function crearRepoMovimientos(bd) {
  return {
    crear: (m) => bd.prepare(`INSERT INTO movimientos
      (producto_id, usuario_id, tipo, cantidad, nota) VALUES (?, ?, ?, ?, ?)`)
      .run(m.productoId, m.usuarioId, m.tipo, m.cantidad, m.nota),
    listar: (limite) => bd.prepare(`
      SELECT m.id, m.tipo, m.cantidad, m.nota, m.fecha,
             p.codigo, p.nombre AS producto, u.nombre AS usuario
      FROM movimientos m
      JOIN productos p ON p.id = m.producto_id
      JOIN usuarios u ON u.id = m.usuario_id
      ORDER BY m.id DESC LIMIT ?`).all(limite),
  };
}
