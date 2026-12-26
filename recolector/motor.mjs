// El motor: un grupo de agentes, cada uno con una sola tarea. Si uno falla, los demás siguen, y queda anotado qué hizo cada uno.
export const AGENTES = {
  estrenos: ['Cazador de estrenos', 'Revisa qué publicó cada artista que seguimos'], rankings: ['Rankings', 'Lee los puestos y las reproducciones de cada plataforma'], catalogo: ['Catálogo', 'Suma la discografía de más artistas'],
  fechas: ['Fechas', 'Verifica cuándo salió cada canción con más de una fuente'], oido: ['Oído', 'Escucha la muestra y calcula BPM y tonalidad'], perfil: ['Perfil', 'Mide energía, baile y ánimo, y de qué habla la letra'],
  electronica: ['Electrónica', 'Identifica a los artistas de cada subgénero'], tops: ['Billboard y premios', 'Arma los tops de la semana y de cada año'], dj: ['Versiones para DJ', 'Busca remixes, extended y mashups'], paises: ['Países', 'Lee qué suena en cada país'], avisos: ['Avisos', 'Manda las novedades al celular']
};
export function crearMotor({ previo = {}, corta = false, ahora = () => new Date().toISOString(), decir = console.log } = {}) {
  const A = Object.fromEntries(Object.entries(previo.agentes ?? {}).filter(([k]) => AGENTES[k]));
  return {
    corta,
    // f devuelve { hechas, nota }. Devuelve lo que dio f, o null si falló.
    async agente(id, f) {
      const n = AGENTES[id][0];
      try { const x = await f() ?? {}; A[id] = { ok: 1, cuando: ahora(), hechas: x.hechas ?? 0, nota: x.nota }; decir(`OK    ${n}: ${x.nota ?? x.hechas ?? 'listo'}`); return x; }
      catch (e) { A[id] = { ...A[id], ok: 0, fallo: ahora(), nota: 'No pudo terminar; prueba de nuevo en la próxima vuelta' }; decir(`FALLA ${n}: ${e.message}`); return null; }
    },
    anotar(id, x) { A[id] = { cuando: ahora(), ...x }; },
    resumen: () => ({ generado: ahora(), ronda: corta ? 'corta' : 'completa', agentes: Object.fromEntries(Object.entries(AGENTES).filter(([k]) => A[k]).map(([k, [n, que]]) => [k, { n, que, ...A[k] }])) })
  };
}
// En las vueltas cortas se revisa a un sexto de los artistas por vez, así en 12 horas pasan todos.
export const turno = (l, partes = 6, t = Date.now()) => l.filter((_, i) => i % partes === Math.floor(t / 72e5) % partes);
