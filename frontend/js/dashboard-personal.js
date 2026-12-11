// Panel personal para Abogado y Practicante.
// La página indica su rol en <body data-rol="..."> y este script carga solo los datos de esa persona.
const ROL_PAGINA = document.body.dataset.rol;

const logoutButton = document.getElementById('logoutButton');
const mobileMenu = document.getElementById('mobileMenu');
const sidebar = document.querySelector('.sidebar');
const globalSearch = document.getElementById('globalSearch');

document.addEventListener('DOMContentLoaded', async () => {
    const sesion = verificarSesion();

    if (!sesion) {
        return;
    }

    cargarFecha();
    await cargarPanel(sesion.token);
});

function obtenerSesion() {
    const token = localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token');
    const usuarioGuardado = localStorage.getItem('mc_usuario') || sessionStorage.getItem('mc_usuario');

    if (!token || !usuarioGuardado) {
        return null;
    }

    try {
        return { token, usuario: JSON.parse(usuarioGuardado) };
    } catch (error) {
        return null;
    }
}

function verificarSesion() {
    const sesion = obtenerSesion();

    if (!sesion) {
        window.location.href = '../../index.html';
        return null;
    }

    if (sesion.usuario.rol !== ROL_PAGINA) {
        redirigirSegunRol(sesion.usuario.rol);
        return null;
    }

    mostrarUsuario(sesion.usuario);
    return sesion;
}

function mostrarUsuario(usuario) {
    const nombre = usuario.nombre || 'Usuario';

    document.getElementById('userName').textContent = nombre;
    document.getElementById('userRole').textContent = usuario.rol;
    document.getElementById('welcomeName').textContent = nombre.trim().split(/\s+/)[0] || 'Usuario';
    document.getElementById('userAvatar').textContent = obtenerIniciales(nombre);
    document.getElementById('greeting').textContent = saludo();

    if (window.MCUI) {
        MCUI.encabezado(usuario);
    }
}

function saludo() {
    const hora = new Date().getHours();

    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
}

function obtenerIniciales(nombre) {
    const partes = nombre.trim().split(/\s+/).filter(Boolean);

    if (partes.length === 0) return 'MC';
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();

    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

function cargarFecha() {
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

function escapar(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));
}

async function cargarPanel(token) {
    try {
        const respuesta = await fetch('/api/dashboard/personal', {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (respuesta.status === 401) {
            cerrarSesion();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(`HTTP ${respuesta.status}`);
        }

        const datos = await respuesta.json();

        mostrarResumen(datos.resumen);
        renderizarTareas(datos.tareas);
        renderizarAudiencias(datos.audiencias);
        renderizarExpedientes(datos.expedientes);
        activarBuscador();
    } catch (error) {
        console.error('Error cargando el panel:', error);
        mostrarError();
    }
}

function mostrarResumen(resumen) {
    document.getElementById('myCases').textContent = resumen.expedientes;
    document.getElementById('myHearings').textContent = resumen.audienciasProximas;
    document.getElementById('myTasks').textContent = resumen.tareasPendientes;

    const reviewTasks = document.getElementById('reviewTasks');
    const dueSoon = document.getElementById('dueSoon');

    if (reviewTasks) reviewTasks.textContent = resumen.porRevisar;
    if (dueSoon) dueSoon.textContent = resumen.porVencer;
}

function mostrarError() {
    const mensaje = '<div class="dp-empty error"><span>!</span>No se pudo cargar la información. Intenta recargar la página.</div>';

    document.getElementById('tasksList').innerHTML = mensaje;
    document.getElementById('hearingsList').innerHTML = mensaje;
    document.getElementById('casesWrap').innerHTML = mensaje;

    ['myCases', 'myHearings', 'myTasks', 'reviewTasks', 'dueSoon'].forEach(id => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = '--';
    });
}

function claseNivel(nivel) {
    return String(nivel || 'Media')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function textoVencimiento(tarea) {
    if (tarea.dias < 0) return { texto: `Venció el ${tarea.fechaLimite}`, clase: 'vencida' };
    if (tarea.dias === 0) return { texto: 'Vence hoy', clase: 'vencida' };
    if (tarea.dias === 1) return { texto: 'Vence mañana', clase: 'pronto' };
    if (tarea.dias <= 3) return { texto: `Vence ${tarea.fechaLimite}`, clase: 'pronto' };

    return { texto: `Vence ${tarea.fechaLimite}`, clase: '' };
}

function renderizarTareas(tareas) {
    const contenedor = document.getElementById('tasksList');

    if (!tareas || tareas.length === 0) {
        contenedor.innerHTML = '<div class="dp-empty"><span>✓</span>No tienes tareas pendientes.</div>';
        return;
    }

    contenedor.innerHTML = tareas.map(tarea => {
        const vencimiento = textoVencimiento(tarea);
        const detalle = [tarea.codigo, tarea.expediente, tarea.cliente, tarea.estado]
            .filter(Boolean)
            .map(escapar)
            .join(' · ');

        return `
            <div class="dp-row dp-searchable">
                <div class="dp-main">
                    <h4>${escapar(tarea.tarea)}</h4>
                    <p>${detalle}</p>
                </div>
                <span class="dp-badge ${claseNivel(tarea.prioridad)}">${escapar(tarea.prioridad)}</span>
                <span class="dp-due ${vencimiento.clase}">${escapar(vencimiento.texto)}</span>
            </div>
        `;
    }).join('');
}

function renderizarAudiencias(audiencias) {
    const contenedor = document.getElementById('hearingsList');

    if (!audiencias || audiencias.length === 0) {
        contenedor.innerHTML = '<div class="dp-empty"><span>□</span>No tienes audiencias próximas.</div>';
        return;
    }

    contenedor.innerHTML = audiencias.map(audiencia => `
        <div class="hearing-item">
            <div class="hearing-date">
                <strong>${escapar(audiencia.dia)}</strong>
                <span>${escapar(audiencia.mes)}</span>
            </div>
            <div class="hearing-information">
                <h4>${escapar(audiencia.titulo)}</h4>
                <p>${escapar(audiencia.hora)} · ${escapar(audiencia.ubicacion)}</p>
            </div>
        </div>
    `).join('');
}

function renderizarExpedientes(expedientes) {
    const contenedor = document.getElementById('casesWrap');

    if (!expedientes || expedientes.length === 0) {
        contenedor.innerHTML = '<div class="dp-empty"><span>▣</span>No tienes expedientes activos.</div>';
        return;
    }

    contenedor.innerHTML = `
        <table class="dp-table">
            <thead>
                <tr>
                    <th>Expediente</th>
                    <th>Cliente</th>
                    <th>Materia</th>
                    <th>Estado</th>
                    <th>Urgencia</th>
                    <th>Próximo hito</th>
                </tr>
            </thead>
            <tbody>
                ${expedientes.map(expediente => `
                    <tr class="dp-searchable">
                        <td class="codigo">${escapar(expediente.codigo)}</td>
                        <td>${escapar(expediente.cliente)}</td>
                        <td>${escapar(expediente.materia)}</td>
                        <td><span class="dp-badge estado">${escapar(expediente.estado)}</span></td>
                        <td><span class="dp-badge ${claseNivel(expediente.urgencia)}">${escapar(expediente.urgencia)}</span></td>
                        <td>
                            ${expediente.proximoHito ? escapar(expediente.proximoHito) : '—'}
                            ${expediente.fechaHito ? `<small>${escapar(expediente.fechaHito)}</small>` : ''}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div class="dp-nomatch" id="casesNoMatch" hidden>Ningún expediente coincide con la búsqueda.</div>
    `;
}

// El buscador de la barra superior filtra las tareas y los expedientes visibles.
function activarBuscador() {
    globalSearch.addEventListener('input', () => {
        const termino = globalSearch.value.trim().toLowerCase();

        document.querySelectorAll('.dp-searchable').forEach(fila => {
            fila.hidden = termino !== '' && !fila.textContent.toLowerCase().includes(termino);
        });

        const sinCoincidencias = document.getElementById('casesNoMatch');

        if (sinCoincidencias) {
            const filas = [...document.querySelectorAll('.dp-table tbody tr')];
            sinCoincidencias.hidden = filas.length === 0 || filas.some(fila => !fila.hidden);
        }
    });
}

function cerrarSesion() {
    localStorage.removeItem('mc_token');
    localStorage.removeItem('mc_usuario');
    sessionStorage.removeItem('mc_token');
    sessionStorage.removeItem('mc_usuario');

    window.location.href = '../../index.html';
}

function redirigirSegunRol(rol) {
    if (rol === 'Administrador') {
        window.location.href = '../admin/dashboard.html';
        return;
    }

    if (rol === 'Abogado') {
        window.location.href = '../abogado/dashboard.html';
        return;
    }

    if (rol === 'Practicante') {
        window.location.href = '../practicante/dashboard.html';
        return;
    }

    cerrarSesion();
}

// Resalta en el menú la sección a la que se navega.
function marcarMenuActivo() {
    const hash = window.location.hash || '';

    document.querySelectorAll('.sidebar-nav .nav-item').forEach(enlace => {
        const destino = enlace.getAttribute('href');
        const esInicio = destino === './dashboard.html';

        enlace.classList.toggle('active', hash ? destino === hash : esInicio);
    });
}

window.addEventListener('hashchange', marcarMenuActivo);
marcarMenuActivo();

logoutButton.addEventListener('click', cerrarSesion);

mobileMenu.addEventListener('click', () => {
    sidebar.classList.toggle('open');
});

sidebar.addEventListener('click', event => {
    if (event.target.closest('a')) {
        sidebar.classList.remove('open');
    }
});

document.addEventListener('click', event => {
    if (window.innerWidth > 850) {
        return;
    }

    if (!sidebar.contains(event.target) && !mobileMenu.contains(event.target)) {
        sidebar.classList.remove('open');
    }
});
