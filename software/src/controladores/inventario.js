// Traduce HTTP a llamadas del servicio. Aquí no hay reglas de negocio ni SQL.
export function crearControladorInventario(inventario) {
  return {
    resumen: (req, res) => res.json(inventario.resumen()),
    listar: (req, res) => res.json(inventario.listar()),
    crear: (req, res) => res.status(201).json(inventario.crear(req.body)),
    actualizar: (req, res) => res.json(inventario.actualizar(Number(req.params.id), req.body)),
    retirar(req, res) {
      inventario.retirar(Number(req.params.id));
      res.status(204).end();
    },
    historial: (req, res) => res.json(inventario.historial()),
    registrarMovimiento: (req, res) =>
      res.status(201).json(inventario.registrarMovimiento(req.body, req.usuario.id)),
  };
}
