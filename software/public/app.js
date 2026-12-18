const $ = (selector, base = document) => base.querySelector(selector);
const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat('es-CO');
const fecha = (texto) => new Date(`${texto.replace(' ', 'T')}Z`)
  .toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
let productos = [];
let seleccionado = null; // Producto que se está editando o retirando.

// Llama a la API y convierte cualquier respuesta de error en una excepción con mensaje claro.
async function api(ruta, metodo = 'GET', cuerpo) {
  let respuesta;
  try {
    respuesta = await fetch(`/api/${ruta}`, {
      method: metodo,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : {},
      body: cuerpo && JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error('No hay conexión con el servidor');
  }
  if (respuesta.status === 204) return null;
  const datos = await respuesta.json();
  if (!respuesta.ok) {
    if (respuesta.status === 401 && ruta !== 'sesion') mostrarIngreso();
    throw new Error([datos.error, ...datos.detalles].join('\n'));
  }
  return datos;
}

// Crea las filas con textContent: los datos del usuario nunca se interpretan como HTML.
function pintar(cuerpo, filas, vacio) {
  const contenido = filas.length ? filas : [[{ texto: vacio, ancho: 6 }]];
  cuerpo.replaceChildren(...contenido.map((celdas) => {
    const tr = document.createElement('tr');
    for (const celda of celdas) {
      const td = tr.insertCell();
      const { texto = celda, clase = '', ancho = 1, hijos } = celda;
      td.className = clase;
      td.colSpan = ancho;
      if (hijos) td.append(...hijos); else td.textContent = texto;
    }
    return tr;
  }));
}
const num = (valor, formato = numero) => ({ texto: formato.format(valor), clase: 'num' });

function boton(texto, producto, accion) {
  const b = document.createElement('button');
  b.textContent = texto;
  b.setAttribute('aria-label', `${texto} ${producto.nombre}`);
  b.onclick = accion;
  return b;
}

function avisar(texto) {
  $('#aviso').textContent = texto;
  $('#aviso').hidden = !texto;
}

// Une un formulario con su acción y muestra el error junto al formulario.
function alEnviar(id, accion) {
  const form = $(id);
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const enviar = $('button.principal', form);
    $('.error', form).textContent = '';
    enviar.disabled = true;
    try {
      await accion(form, Object.fromEntries(new FormData(form)));
    } catch (error) {
      $('.error', form).textContent = error.message;
    } finally {
      enviar.disabled = false;
    }
  });
}

const vistas = {
  async resumen() {
    const r = await api('resumen');
    $('#cifras').replaceChildren(...[
      ['Productos', numero.format(r.productos)], ['Unidades en bodega', numero.format(r.unidades)],
      ['Valor del inventario', pesos.format(r.valor)], ['Por pedir', numero.format(r.por_pedir.length)],
    ].map(([titulo, valor]) => {
      const div = document.createElement('div');
      div.append(Object.assign(document.createElement('dt'), { textContent: titulo }),
        Object.assign(document.createElement('dd'), { textContent: valor }));
      return div;
    }));
    pintar($('#por-pedir'), r.por_pedir.map((p) =>
      [p.codigo, p.nombre, num(p.stock), num(p.punto_reorden), num(p.cantidad_a_pedir)]),
    'No hay productos por pedir.');
  },
  async productos() {
    productos = await api('productos');
    pintarProductos();
  },
  async movimientos() {
    const [lista, historial] = await Promise.all([api('productos'), api('movimientos')]);
    $('[name=producto_id]').replaceChildren(...lista.map((p) =>
      new Option(`${p.codigo} · ${p.nombre} (${p.stock})`, p.id)));
    pintar($('#lista-movimientos'), historial.map((m) =>
      [fecha(m.fecha), `${m.codigo} · ${m.producto}`, m.tipo === 'entrada' ? 'Entrada' : 'Salida',
        num(m.cantidad), m.nota, m.usuario]), 'Todavía no hay movimientos.');
  },
};

function pintarProductos() {
  const texto = $('#buscar').value.trim().toLowerCase();
  const filtrados = productos.filter((p) => `${p.codigo} ${p.nombre}`.toLowerCase().includes(texto));
  pintar($('#lista-productos'), filtrados.map((p) => [
    p.codigo, p.nombre, num(p.precio, pesos), num(p.stock),
    p.debe_pedir ? { texto: `Pedir ${numero.format(p.cantidad_a_pedir)}`, clase: 'pedir' } : 'Suficiente',
    { clase: 'solo-admin', hijos: [boton('Editar', p, () => abrirProducto(p)), boton('Retirar', p, () => abrirRetiro(p))] },
  ]), texto ? 'Ningún producto coincide con la búsqueda.' : 'Todavía no hay productos.');
}

async function mostrarVista(nombre) {
  avisar('');
  for (const b of document.querySelectorAll('[data-vista]')) {
    const activa = b.dataset.vista === nombre;
    if (activa) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    $(`#vista-${b.dataset.vista}`).hidden = !activa;
  }
  try { await vistas[nombre](); } catch (error) { avisar(error.message); }
}

function abrirProducto(producto) {
  const form = $('#form-producto');
  seleccionado = producto;
  form.reset();
  $('.error', form).textContent = '';
  $('h2', form).textContent = producto ? 'Editar producto' : 'Nuevo producto';
  if (producto) for (const campo of form.querySelectorAll('input')) campo.value = producto[campo.name];
  $('#dialogo-producto').showModal();
}

function abrirRetiro(producto) {
  seleccionado = producto;
  $('#form-retirar .explica').textContent =
    `${producto.nombre} dejará de aparecer en el inventario. Su historial de movimientos se conserva.`;
  $('#form-retirar .error').textContent = '';
  $('#dialogo-retirar').showModal();
}

function mostrarIngreso() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('#aplicacion').hidden = true;
  $('#ingreso').hidden = false;
}

function mostrarAplicacion(usuario) {
  document.body.className = usuario.rol;
  $('#quien').textContent = usuario.nombre;
  $('#ingreso').hidden = true;
  $('#aplicacion').hidden = false;
  return mostrarVista('resumen');
}

alEnviar('#form-ingreso', async (form, datos) => {
  const usuario = await api('sesion', 'POST', datos);
  form.reset();
  await mostrarAplicacion(usuario);
});

alEnviar('#form-producto', async (form, datos) => {
  for (const campo of form.querySelectorAll('[type=number]')) datos[campo.name] = Number(campo.value);
  await api(seleccionado ? `productos/${seleccionado.id}` : 'productos', seleccionado ? 'PUT' : 'POST', datos);
  $('#dialogo-producto').close();
  await mostrarVista('productos');
  avisar('Producto guardado.');
});

alEnviar('#form-retirar', async () => {
  await api(`productos/${seleccionado.id}`, 'DELETE');
  $('#dialogo-retirar').close();
  await mostrarVista('productos');
  avisar('Producto retirado.');
});

alEnviar('#form-movimiento', async (form, datos) => {
  const p = await api('movimientos', 'POST',
    { ...datos, producto_id: Number(datos.producto_id), cantidad: Number(datos.cantidad) });
  form.reset();
  await mostrarVista('movimientos');
  avisar(`Movimiento registrado. ${p.nombre}: ${numero.format(p.stock)} unidades.`
    + (p.debe_pedir ? ` Está en el punto de reorden o por debajo: pide ${numero.format(p.cantidad_a_pedir)}.` : ''));
});

document.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => mostrarVista(b.dataset.vista); });
document.querySelectorAll('[data-cerrar]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
$('#nuevo').onclick = () => abrirProducto(null);
$('#buscar').oninput = pintarProductos;
$('#salir').onclick = async () => {
  try { await api('sesion', 'DELETE'); mostrarIngreso(); } catch (error) { avisar(error.message); }
};

api('sesion').then(mostrarAplicacion, mostrarIngreso);
