const pool = require('../config/database');

// Ventanas de aviso: audiencias de los próximos 7 días y tareas que vencen en 3 días o ya vencidas.
const DIAS_AUDIENCIAS = 7;
const DIAS_TAREAS = 3;

// Un administrador ve las audiencias de todo el estudio; el resto, solo las suyas.
const obtenerAudienciasPorVenir = async ({ rol, personaId }) => {
    const soloPropias = rol !== 'Administrador';
    const parametros = [DIAS_AUDIENCIAS];

    if (soloPropias) {
        parametros.push(personaId);
    }

    const consulta = `
        SELECT
            au.id_audiencia,
            au.titulo,
            to_char(au.fecha, 'YYYY-MM-DD') AS fecha,
            (au.fecha - CURRENT_DATE) AS dias,
            au.hora_inicio,
            COALESCE(au.ubicacion, au.juzgado_sala, au.enlace_virtual) AS ubicacion
        FROM mc_abogados.audiencias au
        WHERE au.estado = 'Programada'
        AND au.fecha >= CURRENT_DATE
        AND au.fecha <= CURRENT_DATE + $1::int
        ${soloPropias ? `AND (
            au.responsable_id = $2::int
            OR EXISTS (
                SELECT 1
                FROM mc_abogados.audiencia_participantes ap
                WHERE ap.audiencia_id = au.id_audiencia
                AND ap.persona_id = $2::int
            )
        )` : ''}
        ORDER BY au.fecha ASC, au.hora_inicio ASC
        LIMIT 10;
    `;

    const resultado = await pool.query(consulta, parametros);
    return resultado.rows;
};

// Un administrador ve las tareas de todo el estudio; el resto, solo las que tiene asignadas.
const obtenerTareasPorVencer = async ({ rol, personaId }) => {
    const soloPropias = rol !== 'Administrador';
    const parametros = [DIAS_TAREAS];

    if (soloPropias) {
        parametros.push(personaId);
    }

    const consulta = `
        SELECT
            t.id_tarea,
            t.codigo,
            t.tarea,
            t.prioridad,
            to_char(t.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
            (t.fecha_limite - CURRENT_DATE) AS dias
        FROM mc_abogados.tareas t
        WHERE t.estado NOT IN ('Completada', 'Cancelada')
        AND t.fecha_limite IS NOT NULL
        AND t.fecha_limite <= CURRENT_DATE + $1::int
        ${soloPropias ? 'AND t.responsable_id = $2' : ''}
        ORDER BY t.fecha_limite ASC, t.id_tarea ASC
        LIMIT 10;
    `;

    const resultado = await pool.query(consulta, parametros);
    return resultado.rows;
};

module.exports = {
    obtenerAudienciasPorVenir,
    obtenerTareasPorVencer
};
