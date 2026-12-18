import { createHash, randomBytes } from 'node:crypto';
import { ErrorNegocio } from '../errores.js';
import { cifrarClave, claveCorrecta } from './claves.js';

const huella = (token) => createHash('sha256').update(token).digest('hex');
// Si el usuario no existe se compara contra esta huella, para tardar lo mismo en ambos casos.
const HUELLA_FALSA = cifrarClave(randomBytes(16).toString('hex'));

export function crearServicioAutenticacion(repo, horasSesion) {
  return {
    ingresar(usuario, clave) {
      const encontrado = repo.buscarPorUsuario(String(usuario ?? '').trim().toLowerCase());
      const correcta = claveCorrecta(String(clave ?? ''), encontrado?.clave_hash ?? HUELLA_FALSA);
      if (!encontrado || !correcta) {
        throw new ErrorNegocio(401, 'Usuario o clave incorrectos');
      }
      const ahora = Date.now();
      repo.borrarVencidas(ahora);
      const token = randomBytes(32).toString('hex');
      repo.guardarSesion(huella(token), encontrado.id, ahora + horasSesion * 3600_000);
      const { id, nombre, rol } = encontrado;
      return { token, usuario: { id, usuario: encontrado.usuario, nombre, rol } };
    },
    usuarioDeSesion: (token) => (token ? repo.buscarSesion(huella(token), Date.now()) : undefined),
    salir: (token) => token && repo.borrarSesion(huella(token)),
  };
}
