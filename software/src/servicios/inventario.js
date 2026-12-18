import { ErrorNegocio } from '../errores.js';
import { enTransaccion } from '../db/conexion.js';
import { calcularReorden } from './reorden.js';

const ENTEROS = {
  precio: 'El precio', demanda_diaria: 'La demanda diaria', dias_entrega: 'Los días de entrega',
  stock_seguridad: 'El stock de seguridad', stock_maximo: 'El stock máximo',
};

// Valida y normaliza los datos de un producto; informa todos los errores de una vez.
function validarProducto(datos) {
  const producto = {
    codigo: String(datos?.codigo ?? '').trim().toUpperCase(),
    nombre: String(datos?.nombre ?? '').trim(),
  };
  const errores = [];
  if (!/^[A-Z0-9-]{3,20}$/.test(producto.codigo)) {
    errores.push('El código debe tener de 3 a 20 letras, números o guiones');
  }
  if (!producto.nombre || producto.nombre.length > 100) {
    errores.push('El nombre es obligatorio (máximo 100 caracteres)');
  }
  for (const [campo, etiqueta] of Object.entries(ENTEROS)) {
    const valor = datos?.[campo];
    if (!Number.isInteger(valor) || valor < 0 || valor > 1_000_000_000) {
      errores.push(`${etiqueta} debe ser un número entero entre 0 y 1.000.000.000`);
    }
    producto[campo] = valor;
  }
  if (!errores.length && producto.stock_maximo <= calcularReorden({ ...producto, stock: 0 }).punto_reorden) {
    errores.push('El stock máximo debe ser mayor que el punto de reorden');
  }
  if (errores.length) throw new ErrorNegocio(400, 'Revisa los datos del producto', errores);
  return producto;
}

export function crearServicioInventario({ bd, productos, movimientos }) {
  const conReorden = (p) => ({ ...p, ...calcularReorden(p) });

  function obtener(id) {
    const producto = Number.isSafeInteger(id) ? productos.buscar(id) : undefined;
    if (!producto) throw new ErrorNegocio(404, 'El producto no existe');
    return producto;
  }

  function exigirCodigoLibre(codigo, idActual) {
    const otro = productos.buscarPorCodigo(codigo);
    if (otro && otro.id !== idActual) {
      const origen = otro.activo ? '' : ' por un producto retirado';
      throw new ErrorNegocio(409, `El código ${codigo} ya está en uso${origen}`);
    }
  }

  return {
    listar: () => productos.listar().map(conReorden),

    crear(datos) {
      const producto = validarProducto(datos);
      exigirCodigoLibre(producto.codigo);
      return conReorden(obtener(productos.crear(producto)));
    },

    actualizar(id, datos) {
      obtener(id);
      const producto = validarProducto(datos);
      exigirCodigoLibre(producto.codigo, id);
      productos.actualizar(id, producto);
      return conReorden(obtener(id));
    },

    // No se borra la fila: se desactiva para conservar el historial de movimientos.
    retirar(id) {
      obtener(id);
      productos.desactivar(id);
    },

    registrarMovimiento(datos, usuarioId) {
      const { producto_id: productoId, tipo, cantidad } = datos ?? {};
      const nota = String(datos?.nota ?? '').trim().slice(0, 200);
      if (!['entrada', 'salida'].includes(tipo)) {
        throw new ErrorNegocio(400, 'El tipo debe ser entrada o salida');
      }
      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new ErrorNegocio(400, 'La cantidad debe ser un número entero mayor que 0');
      }
      // Stock e historial cambian juntos: si algo falla, no se guarda ninguno.
      return enTransaccion(bd, () => {
        const producto = obtener(productoId);
        const stock = producto.stock + (tipo === 'entrada' ? cantidad : -cantidad);
        if (stock < 0) {
          throw new ErrorNegocio(409,
            `Stock insuficiente: hay ${producto.stock} unidades de ${producto.nombre}`);
        }
        if (stock > producto.stock_maximo) {
          throw new ErrorNegocio(409,
            `La entrada supera el stock máximo (${producto.stock_maximo}) de ${producto.nombre}`);
        }
        productos.cambiarStock(producto.id, stock);
        movimientos.crear({ productoId, usuarioId, tipo, cantidad, nota });
        return conReorden(obtener(productoId));
      });
    },

    historial: () => movimientos.listar(200),

    resumen() {
      const lista = productos.listar().map(conReorden);
      return {
        productos: lista.length,
        unidades: lista.reduce((suma, p) => suma + p.stock, 0),
        valor: lista.reduce((suma, p) => suma + p.stock * p.precio, 0),
        por_pedir: lista.filter((p) => p.debe_pedir),
      };
    },
  };
}
