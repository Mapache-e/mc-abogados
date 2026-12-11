const pool = require('../config/database');

const obtenerPracticantes = async () => {
    const consulta = `
        SELECT
            p.id_persona,
            p.nombre_completo,
            p.correo,
            p.telefono,
            p.numero_documento,
            p.direccion,
            p.foto_url,
            p.activo,
            p.materia_id,
            m.nombre AS materia,

            COUNT(DISTINCT a.id_asunto)
                FILTER (
                    WHERE a.estado NOT IN ('Cerrado', 'Archivado')
                ) AS expedientes_activos,

            COUNT(DISTINCT a.id_asunto) AS expedientes_totales,

            COUNT(DISTINCT t.id_tarea)
                FILTER (
                    WHERE t.estado = 'Pendiente'
                ) AS tareas_pendientes,

            COUNT(DISTINCT t.id_tarea)
                FILTER (
                    WHERE t.estado = 'En curso'
                ) AS tareas_en_curso

        FROM mc_abogados.personas p

        LEFT JOIN mc_abogados.materias m
            ON m.id_materia = p.materia_id

        LEFT JOIN mc_abogados.asuntos a
            ON a.responsable_id = p.id_persona

        LEFT JOIN mc_abogados.tareas t
            ON t.responsable_id = p.id_persona

        WHERE p.rol = 'Practicante'

        GROUP BY
            p.id_persona,
            p.nombre_completo,
            p.correo,
            p.telefono,
            p.numero_documento,
            p.direccion,
            p.foto_url,
            p.activo,
            p.materia_id,
            m.nombre

        ORDER BY
            p.activo DESC,
            p.nombre_completo ASC;
    `;

    const resultado = await pool.query(consulta);

    return resultado.rows;
};

const obtenerPracticantePorId = async idPracticante => {
    const consulta = `
        SELECT
            p.id_persona,
            p.nombre_completo,
            p.correo,
            p.telefono,
            p.numero_documento,
            p.direccion,
            p.foto_url,
            p.activo,
            p.materia_id,
            m.nombre AS materia

        FROM mc_abogados.personas p

        LEFT JOIN mc_abogados.materias m
            ON m.id_materia = p.materia_id

        WHERE p.id_persona = $1
          AND p.rol = 'Practicante'

        LIMIT 1;
    `;

    const resultado = await pool.query(
        consulta,
        [idPracticante]
    );

    return resultado.rows[0] || null;
};

const obtenerExpedientesPracticante = async idPracticante => {
    const consulta = `
        SELECT
            a.id_asunto,
            a.codigo,
            a.numero_expediente,
            a.titulo_asunto,
            a.estado,
            a.urgencia,
            a.proximo_hito,
            a.fecha_hito,

            m.nombre AS materia,

            c.id_cliente,
            c.nombre_cliente

        FROM mc_abogados.asuntos a

        LEFT JOIN mc_abogados.materias m
            ON m.id_materia = a.materia_id

        LEFT JOIN mc_abogados.clientes c
            ON c.id_cliente = a.cliente_id

        WHERE a.responsable_id = $1

        ORDER BY
            a.fecha_hito ASC NULLS LAST,
            a.id_asunto DESC;
    `;

    const resultado = await pool.query(
        consulta,
        [idPracticante]
    );

    return resultado.rows;
};

const obtenerTareasPracticante = async idPracticante => {
    const consulta = `
        SELECT
            t.id_tarea,
            t.codigo,
            t.tarea,
            t.prioridad,
            t.fecha_asignacion,
            t.fecha_limite,
            t.estado,
            t.requiere_revision_abogado,

            a.id_asunto,
            a.codigo AS codigo_expediente,
            a.numero_expediente,
            a.titulo_asunto,

            c.id_cliente,
            c.nombre_cliente

        FROM mc_abogados.tareas t

        LEFT JOIN mc_abogados.asuntos a
            ON a.id_asunto = t.asunto_id

        LEFT JOIN mc_abogados.clientes c
            ON c.id_cliente = a.cliente_id

        WHERE t.responsable_id = $1

        ORDER BY
            CASE
                WHEN t.estado = 'En curso' THEN 1
                WHEN t.estado = 'Pendiente' THEN 2
                WHEN t.estado = 'Bloqueada' THEN 3
                WHEN t.estado = 'Completada' THEN 4
                ELSE 5
            END,
            t.fecha_limite ASC NULLS LAST;
    `;

    const resultado = await pool.query(
        consulta,
        [idPracticante]
    );

    return resultado.rows;
};

const obtenerDisponibilidadPracticante = async idPracticante => {
    const consulta = `
        SELECT
            id_disponibilidad,
            fecha,
            hora_inicio,
            hora_fin,
            disponible,
            motivo

        FROM mc_abogados.disponibilidad_equipo

        WHERE persona_id = $1

        ORDER BY
            fecha ASC,
            hora_inicio ASC;
    `;

    const resultado = await pool.query(
        consulta,
        [idPracticante]
    );

    return resultado.rows;
};

const obtenerDetalleCompletoPracticante = async idPracticante => {
    const [
        practicante,
        expedientes,
        tareas,
        disponibilidad
    ] = await Promise.all([
        obtenerPracticantePorId(idPracticante),
        obtenerExpedientesPracticante(idPracticante),
        obtenerTareasPracticante(idPracticante),
        obtenerDisponibilidadPracticante(idPracticante)
    ]);

    if (!practicante) {
        return null;
    }

    return {
        practicante,
        expedientes,
        tareas,
        disponibilidad
    };
};

const obtenerMaterias = async () => (await pool.query(
    'SELECT id_materia, nombre FROM mc_abogados.materias ORDER BY nombre'
)).rows;

const guardarPracticante = async (id, datos) => {
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        const valores = [datos.nombre.trim(), datos.materiaId || null, datos.correo.trim(),
            datos.telefono || null, datos.activo !== false, datos.numeroDocumento || null,
            datos.direccion || null, datos.fotoUrl || null];
        const resultado = id == null ? await db.query(`
            INSERT INTO mc_abogados.personas
                (nombre_completo, rol, materia_id, correo, telefono, activo, numero_documento, direccion, foto_url)
            VALUES ($1, 'Practicante', $2, $3, $4, $5, $6, $7, $8)
            RETURNING id_persona`, valores) : await db.query(`
            UPDATE mc_abogados.personas SET nombre_completo=$1, materia_id=$2, correo=$3,
                telefono=$4, activo=$5, numero_documento=$6, direccion=$7, foto_url=$8
            WHERE id_persona=$9 AND rol='Practicante' RETURNING id_persona`, [...valores, id]);
        const persona = resultado.rows[0];
        if (!persona) { await db.query('ROLLBACK'); return null; }
        await db.query(`INSERT INTO mc_abogados.practicantes_perfil (persona_id)
            VALUES ($1) ON CONFLICT (persona_id) DO NOTHING`, [persona.id_persona]);
        await db.query('COMMIT');
        return persona;
    } catch (err) { await db.query('ROLLBACK'); throw err; }
    finally { db.release(); }
};
const crearPracticante = datos => guardarPracticante(null, datos);
const actualizarPracticante = (id, datos) => guardarPracticante(id, datos);

module.exports = {
    obtenerMaterias,
    crearPracticante,
    actualizarPracticante,
    obtenerPracticantes,
    obtenerPracticantePorId,
    obtenerExpedientesPracticante,
    obtenerTareasPracticante,
    obtenerDisponibilidadPracticante,
    obtenerDetalleCompletoPracticante
};