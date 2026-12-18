// Regla de negocio: cuándo pedir y cuánto pedir.
// Punto de reorden = demanda diaria × días de entrega + stock de seguridad.
export function calcularReorden(producto) {
  const punto = producto.demanda_diaria * producto.dias_entrega + producto.stock_seguridad;
  const debePedir = producto.stock <= punto;
  return {
    punto_reorden: punto,
    debe_pedir: debePedir,
    cantidad_a_pedir: debePedir ? producto.stock_maximo - producto.stock : 0,
  };
}
