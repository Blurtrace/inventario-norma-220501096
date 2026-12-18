// Acceso a datos de usuarios y sesiones. Solo SQL, sin reglas de negocio.
export function crearRepoUsuarios(bd) {
  return {
    buscarPorUsuario: (usuario) =>
      bd.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(usuario),
    guardarSesion: (tokenHash, usuarioId, expiraEn) =>
      bd.prepare('INSERT INTO sesiones VALUES (?, ?, ?)').run(tokenHash, usuarioId, expiraEn),
    buscarSesion: (tokenHash, ahora) =>
      bd.prepare(`SELECT u.id, u.usuario, u.nombre, u.rol
                  FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
                  WHERE s.token_hash = ? AND s.expira_en > ?`).get(tokenHash, ahora),
    borrarSesion: (tokenHash) =>
      bd.prepare('DELETE FROM sesiones WHERE token_hash = ?').run(tokenHash),
    borrarVencidas: (ahora) =>
      bd.prepare('DELETE FROM sesiones WHERE expira_en <= ?').run(ahora),
  };
}
