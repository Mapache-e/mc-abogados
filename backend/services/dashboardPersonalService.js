const pool = require('../config/database');

// Expedientes "míos": los que tengo a cargo, más aquellos donde tengo tareas abiertas
// o audiencias programadas como responsable o participante.
const AUDIENCIA_MIA = `(
    au.responsable_id = $1::int
    OR EXISTS (
        SELECT 1
        FROM mc_abogados.audiencia_participantes ap
        WHERE ap.audiencia_id = au.id_audiencia
        AND ap.persona_id = $1::int
    )
)`;

const MIS_ASUNTOS = `
    WITH mis_asuntos AS (
        SELECT a.id_asunto
        FROM mc_abogados.asuntos a
        WHERE a.responsable_id = $1::int

        UNION

        SELECT t.asunto_id
        FROM mc_abogados.tareas t
        WHERE t.responsable_id = $1::int
        AND t.estado NOT IN ('Completada', 'Cancelada')

        UNION

        SELECT au.asunto_id
        FROM mc_abogados.audiencias au
        WHERE au.fecha >= CURRENT_DATE
        AND au.estado = 'Programada'
        AND ${AUDIENCIA_MIA}
    )
`;

const obtenerResumenPersonal = async (personaId) => {
    const consulta = `
        ${MIS_ASUNTOS}
        SELECT
            (
                SELECT COUNT(*)
                FROM mc_abogados.asuntos a
                WHERE a.id_asunto IN (SELECT id_asunto FROM mis_asuntos)
                AND a.estado NOT IN ('Cerrado', 'Archivado')
            ) AS expedientes,

            (
                SELECT COUNT(*)
                FROM mc_abogados.audiencias au
                WHERE au.fecha >= CURRENT_DATE
                AND au.estado = 'Programada'
                AND ${AUDIENCIA_MIA}
            ) AS audiencias_proximas,

            (
                SELECT COUNT(*)
                FROM mc_abogados.tareas t
                WHERE t.responsable_id = $1::int
                AND t.estado NOT IN ('Completada', 'Cancelada')
            ) AS tareas_pendientes,

            (
                SELECT COUNT(*)
                FROM mc_abogados.tareas t
                WHERE t.responsable_id = $1::int
                AND t.estado NOT IN ('Completada', 'Cancelada')
                AND t.fecha_limite <= CURRENT_DATE + 3
            ) AS por_vencer,

            (
                SELECT COUNT(*)
                FROM mc_abogados.tareas t
                JOIN mc_abogados.asuntos a ON a.id_asunto = t.asunto_id
                WHERE a.responsable_id = $1::int
                AND t.requiere_revision_abogado = 'Sí'
                AND t.estado NOT IN ('Completada', 'Cancelada')
            ) AS por_revisar;
    `;

    const resultado = await pool.query(consulta, [personaId]);
    return resultado.rows[0];
};

const obtenerMisTareas = async (personaId) => {
    const consulta = `
        SELECT
            t.id_tarea,
            t.codigo,
            t.tarea,
            t.prioridad::text AS prioridad,
            t.estado::text AS estado,
            to_char(t.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
            (t.fecha_limite - CURRENT_DATE) AS dias,
            a.codigo AS expediente,
            c.nombre_cliente AS cliente
        FROM mc_abogados.tareas t
        JOIN mc_abogados.asuntos a ON a.id_asunto = t.asunto_id
        LEFT JOIN mc_abogados.clientes c ON c.id_cliente = a.cliente_id
        WHERE t.responsable_id = $1::int
        AND t.estado NOT IN ('Completada', 'Cancelada')
        ORDER BY
            t.fecha_limite ASC,
            CASE t.prioridad::text
                WHEN 'Crítica' THEN 0
                WHEN 'Alta' THEN 1
                WHEN 'Media' THEN 2
                ELSE 3
            END
        LIMIT 8;
    `;

    const resultado = await pool.query(consulta, [personaId]);
    return resultado.rows;
};

const obtenerMisAudiencias = async (personaId) => {
    const consulta = `
        SELECT
            au.id_audiencia,
            au.titulo,
            to_char(au.fecha, 'YYYY-MM-DD') AS fecha,
            au.hora_inicio,
            COALESCE(
                au.ubicacion,
                au.juzgado_sala,
                au.enlace_virtual,
                'Ubicación pendiente'
            ) AS ubicacion,
            a.codigo AS expediente
        FROM mc_abogados.audiencias au
        JOIN mc_abogados.asuntos a ON a.id_asunto = au.asunto_id
        WHERE au.fecha >= CURRENT_DATE
        AND au.estado = 'Programada'
        AND ${AUDIENCIA_MIA}
        ORDER BY au.fecha ASC, au.hora_inicio ASC
        LIMIT 5;
    `;

    const resultado = await pool.query(consulta, [personaId]);
    return resultado.rows;
};

const obtenerMisExpedientes = async (personaId) => {
    const consulta = `
        ${MIS_ASUNTOS}
        SELECT
            a.id_asunto,
            a.codigo,
            c.nombre_cliente AS cliente,
            COALESCE(m.nombre, 'Sin clasificar') AS materia,
            a.estado::text AS estado,
            a.urgencia::text AS urgencia,
            a.proximo_hito,
            to_char(a.fecha_hito, 'YYYY-MM-DD') AS fecha_hito
        FROM mc_abogados.asuntos a
        JOIN mc_abogados.clientes c ON c.id_cliente = a.cliente_id
        LEFT JOIN mc_abogados.materias m ON m.id_materia = a.materia_id
        WHERE a.id_asunto IN (SELECT id_asunto FROM mis_asuntos)
        AND a.estado NOT IN ('Cerrado', 'Archivado')
        ORDER BY
            CASE a.urgencia::text
                WHEN 'Crítica' THEN 0
                WHEN 'Alta' THEN 1
                WHEN 'Media' THEN 2
                ELSE 3
            END,
            a.fecha_hito ASC NULLS LAST
        LIMIT 8;
    `;

    const resultado = await pool.query(consulta, [personaId]);
    return resultado.rows;
};

module.exports = {
    obtenerResumenPersonal,
    obtenerMisTareas,
    obtenerMisAudiencias,
    obtenerMisExpedientes
};
