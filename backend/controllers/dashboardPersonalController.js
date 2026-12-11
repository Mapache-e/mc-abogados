const {
    obtenerResumenPersonal,
    obtenerMisTareas,
    obtenerMisAudiencias,
    obtenerMisExpedientes
} = require('../services/dashboardPersonalService');

const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

const partesFecha = (fecha) => {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fecha ?? ''));

    if (!coincidencia) {
        return null;
    }

    return { dia: Number(coincidencia[3]), mes: Number(coincidencia[2]) - 1 };
};

const formatearHora = (hora) => (hora ? String(hora).substring(0, 5) : '--:--');

const obtenerDashboardPersonal = async (req, res) => {
    try {
        const { personaId } = req.usuario;

        if (!personaId) {
            return res.status(403).json({
                mensaje: 'Tu cuenta no está asociada a un perfil del equipo.'
            });
        }

        const [resumen, tareas, audiencias, expedientes] = await Promise.all([
            obtenerResumenPersonal(personaId),
            obtenerMisTareas(personaId),
            obtenerMisAudiencias(personaId),
            obtenerMisExpedientes(personaId)
        ]);

        return res.status(200).json({
            resumen: {
                expedientes: Number(resumen.expedientes),
                audienciasProximas: Number(resumen.audiencias_proximas),
                tareasPendientes: Number(resumen.tareas_pendientes),
                porVencer: Number(resumen.por_vencer),
                porRevisar: Number(resumen.por_revisar)
            },

            tareas: tareas.map((tarea) => {
                const partes = partesFecha(tarea.fecha_limite);

                return {
                    id: tarea.id_tarea,
                    codigo: tarea.codigo,
                    tarea: tarea.tarea,
                    prioridad: tarea.prioridad,
                    estado: tarea.estado,
                    dias: Number(tarea.dias),
                    fechaLimite: partes ? `${partes.dia} ${MESES_CORTOS[partes.mes].toLowerCase()}` : '',
                    expediente: tarea.expediente,
                    cliente: tarea.cliente
                };
            }),

            audiencias: audiencias.map((audiencia) => {
                const partes = partesFecha(audiencia.fecha);

                return {
                    id: audiencia.id_audiencia,
                    titulo: audiencia.titulo,
                    dia: partes ? partes.dia : '--',
                    mes: partes ? MESES_CORTOS[partes.mes] : '---',
                    hora: formatearHora(audiencia.hora_inicio),
                    ubicacion: audiencia.ubicacion,
                    expediente: audiencia.expediente
                };
            }),

            expedientes: expedientes.map((expediente) => {
                const partes = partesFecha(expediente.fecha_hito);

                return {
                    id: expediente.id_asunto,
                    codigo: expediente.codigo,
                    cliente: expediente.cliente,
                    materia: expediente.materia,
                    estado: expediente.estado,
                    urgencia: expediente.urgencia,
                    proximoHito: expediente.proximo_hito,
                    fechaHito: partes ? `${partes.dia} ${MESES_CORTOS[partes.mes].toLowerCase()}` : ''
                };
            })
        });
    } catch (error) {
        console.error('Error al cargar el panel personal:', error.message);

        return res.status(500).json({
            mensaje: 'No se pudo cargar tu panel.'
        });
    }
};

module.exports = { obtenerDashboardPersonal };
