const {
    obtenerResumenDashboard,
    obtenerDistribucionExpedientes,
    obtenerProximasAudiencias
} = require('../services/dashboardService');

const obtenerDashboardAdministrador = async (req, res) => {
    try {
        const [
            resumen,
            distribucion,
            audiencias
        ] = await Promise.all([
            obtenerResumenDashboard(),
            obtenerDistribucionExpedientes(),
            obtenerProximasAudiencias()
        ]);

        return res.status(200).json({
            resumen: {
                expedientesActivos: Number(resumen.expedientes_activos),
                clientesActivos: Number(resumen.clientes_activos),
                audienciasProximas: Number(resumen.audiencias_proximas),
                tareasPendientes: Number(resumen.tareas_pendientes)
            },

            distribucionExpedientes: distribucion.map(item => ({
                tipo: item.tipo,
                cantidad: Number(item.cantidad)
            })),

            proximasAudiencias: audiencias.map(audiencia => ({
                id: audiencia.id_audiencia,
                titulo: audiencia.titulo,
                dia: obtenerDia(audiencia.fecha),
                mes: obtenerMes(audiencia.fecha),
                hora: formatearHora(audiencia.hora_inicio),
                ubicacion: audiencia.ubicacion
            }))
        });
    } catch (error) {
        console.error('Error al obtener dashboard:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener la informacion del dashboard'
        });
    }
};

const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

// PostgreSQL puede entregar DATE como texto 'YYYY-MM-DD' o como objeto Date.
// Se extraen día y mes sin pasar por zonas horarias para evitar desfases.
function partesFecha(fecha) {
    if (fecha instanceof Date && !Number.isNaN(fecha.getTime())) {
        return { dia: fecha.getDate(), mes: fecha.getMonth() };
    }

    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fecha ?? ''));

    if (!coincidencia) {
        return null;
    }

    return { dia: Number(coincidencia[3]), mes: Number(coincidencia[2]) - 1 };
}

function obtenerDia(fecha) {
    const partes = partesFecha(fecha);
    return partes ? partes.dia : '--';
}

function obtenerMes(fecha) {
    const partes = partesFecha(fecha);
    return partes ? MESES_CORTOS[partes.mes] : '---';
}

function formatearHora(hora) {
    if (!hora) {
        return 'Hora pendiente';
    }

    return hora.substring(0, 5);
}

module.exports = {
    obtenerDashboardAdministrador
};