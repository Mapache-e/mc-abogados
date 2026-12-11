const {
    obtenerAudienciasPorVenir,
    obtenerTareasPorVencer
} = require('../services/notificacionService');

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const textoFecha = (fecha) => {
    const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fecha || ''));
    return partes ? `${Number(partes[3])} ${MESES[Number(partes[2]) - 1]}` : '';
};

const textoDias = (dias) => {
    if (dias === 0) return 'Hoy';
    if (dias === 1) return 'Mañana';
    return `En ${dias} días`;
};

const formatearHora = (hora) => (hora ? String(hora).substring(0, 5) : null);

const construirNotificaciones = (audiencias, tareas) => {
    const deAudiencias = audiencias.map((audiencia) => {
        const dias = Number(audiencia.dias);
        const hora = formatearHora(audiencia.hora_inicio);
        const detalle = [
            dias <= 1 ? textoDias(dias) : textoFecha(audiencia.fecha),
            hora,
            audiencia.ubicacion
        ].filter(Boolean).join(' · ');

        return {
            id: `audiencia-${audiencia.id_audiencia}-${audiencia.fecha}`,
            tipo: 'audiencia',
            urgente: dias <= 1,
            titulo: audiencia.titulo,
            detalle,
            enlace: `/pages/admin/audiencia-detalle.html?id=${audiencia.id_audiencia}`,
            orden: audiencia.fecha
        };
    });

    const deTareas = tareas.map((tarea) => {
        const dias = Number(tarea.dias);
        const vencida = dias < 0;
        const detalle = vencida
            ? `Venció el ${textoFecha(tarea.fecha_limite)}`
            : `Vence: ${textoDias(dias).toLowerCase()} (${textoFecha(tarea.fecha_limite)})`;

        return {
            id: `tarea-${tarea.id_tarea}-${tarea.fecha_limite}`,
            tipo: 'tarea',
            urgente: vencida || dias === 0 || tarea.prioridad === 'Alta',
            vencida,
            titulo: tarea.tarea,
            detalle: tarea.codigo ? `${tarea.codigo} · ${detalle}` : detalle,
            enlace: `/pages/admin/tarea-detalle.html?id=${tarea.id_tarea}`,
            orden: tarea.fecha_limite
        };
    });

    return [...deTareas, ...deAudiencias]
        .sort((a, b) => String(a.orden).localeCompare(String(b.orden)))
        .map(({ orden, ...resto }) => resto);
};

const listarNotificaciones = async (req, res) => {
    try {
        const [audiencias, tareas] = await Promise.all([
            obtenerAudienciasPorVenir(req.usuario),
            obtenerTareasPorVencer(req.usuario)
        ]);

        const notificaciones = construirNotificaciones(audiencias, tareas);

        return res.status(200).json({
            total: notificaciones.length,
            notificaciones
        });
    } catch (error) {
        console.error('Error al obtener notificaciones:', error.message);

        return res.status(500).json({
            mensaje: 'No se pudieron cargar las notificaciones.'
        });
    }
};

module.exports = { listarNotificaciones };
