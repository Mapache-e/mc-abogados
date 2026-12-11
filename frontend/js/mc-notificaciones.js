// Campana de notificaciones compartida: audiencias próximas y tareas por vencer.
// Se activa sola en cualquier página que tenga un botón .notification-button.
(() => {
    const boton = document.querySelector('.notification-button');
    if (!boton) return;

    const CLAVE_LEIDAS = 'mc_notif_leidas';
    const REFRESCO_MS = 5 * 60 * 1000;

    const estilos = `
.mc-notif { position: relative; display: flex; align-items: center; }
.mc-notif .notification-button[aria-expanded="true"] { background: #f3eee6; }
.mc-notif .notification-dot[hidden] { display: none; }
.mc-notif-panel {
    position: absolute; top: calc(100% + 12px); right: -8px; z-index: 2000;
    width: 380px; max-width: calc(100vw - 24px);
    border: 1px solid #e6ded2; border-radius: 8px; background: #ffffff;
    box-shadow: 0 18px 40px rgba(11, 31, 58, 0.14);
    overflow: hidden; text-align: left;
}
.mc-notif-panel[hidden] { display: none; }
.mc-notif-head {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 15px 18px; border-bottom: 1px solid #e6ded2;
}
.mc-notif-head h3 {
    margin: 0; color: #0b1f3a; font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 21px; font-weight: 600; line-height: 1;
}
.mc-notif-head button {
    padding: 0; border: 0; background: transparent; color: #b08a55;
    font: 600 11px 'Inter', Arial, sans-serif; cursor: pointer;
}
.mc-notif-head button:hover { text-decoration: underline; }
.mc-notif-head button:disabled { color: #a9afb8; cursor: default; text-decoration: none; }
.mc-notif-list { max-height: 360px; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.mc-notif-item {
    display: grid; grid-template-columns: 34px minmax(0, 1fr) 8px; align-items: start; gap: 12px;
    padding: 13px 18px; border-bottom: 1px solid #eee9e1;
    color: inherit; text-decoration: none; transition: background .15s ease;
}
.mc-notif-list li:last-child .mc-notif-item { border-bottom: 0; }
.mc-notif-item:hover { background: #faf7f2; }
.mc-notif-icon {
    display: flex; align-items: center; justify-content: center;
    width: 34px; height: 34px; border-radius: 50%; background: #f3eee6; color: #0b1f3a;
}
.mc-notif-icon svg {
    width: 16px; height: 16px; fill: none; stroke: currentColor;
    stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round;
}
.mc-notif-item.urgente .mc-notif-icon { background: #f8e9e9; color: #a64b4b; }
.mc-notif-text strong {
    display: block; color: #172235; font: 600 13px/1.35 'Inter', Arial, sans-serif;
}
.mc-notif-text span {
    display: block; margin-top: 2px; color: #737b87; font: 400 12px/1.4 'Inter', Arial, sans-serif;
}
.mc-notif-item.leida .mc-notif-text strong { color: #737b87; font-weight: 500; }
.mc-notif-unread {
    width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: #b08a55;
}
.mc-notif-item.leida .mc-notif-unread { visibility: hidden; }
.mc-notif-empty {
    padding: 34px 20px; color: #737b87; text-align: center; font: 400 13px/1.5 'Inter', Arial, sans-serif;
}
.mc-notif-empty b { display: block; margin-bottom: 4px; color: #0b1f3a; font-weight: 600; }
.mc-notif-foot { padding: 11px 18px; border-top: 1px solid #e6ded2; background: #fbfaf7; text-align: center; }
.mc-notif-foot a { color: #b08a55; font: 600 12px 'Inter', Arial, sans-serif; text-decoration: none; }
.mc-notif-foot a:hover { text-decoration: underline; }
@media (max-width: 600px) {
    .mc-notif { position: static; }
    .mc-notif-panel { position: fixed; top: 76px; right: 12px; left: 12px; width: auto; max-width: none; }
}`;

    const style = document.createElement('style');
    style.textContent = estilos;
    document.head.appendChild(style);

    const punto = boton.querySelector('.notification-dot');
    const contenedor = document.createElement('div');
    contenedor.className = 'mc-notif';
    boton.parentNode.insertBefore(contenedor, boton);
    contenedor.appendChild(boton);

    const panel = document.createElement('div');
    panel.className = 'mc-notif-panel';
    panel.id = 'mcNotifPanel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Notificaciones');
    panel.innerHTML = `
        <div class="mc-notif-head">
            <h3>Notificaciones</h3>
            <button type="button" id="mcNotifLeerTodas">Marcar todas como leídas</button>
        </div>
        <ul class="mc-notif-list" id="mcNotifLista"></ul>
        <div class="mc-notif-foot"><a href="#"></a></div>`;
    contenedor.appendChild(panel);

    boton.setAttribute('aria-haspopup', 'dialog');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-controls', 'mcNotifPanel');

    const lista = panel.querySelector('#mcNotifLista');
    const btnLeerTodas = panel.querySelector('#mcNotifLeerTodas');

    let notificaciones = [];
    let estado = 'cargando'; // cargando | listo | error

    const escapar = texto => String(texto ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

    const obtenerToken = () => localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token');

    const obtenerUsuarioId = () => {
        try {
            const u = JSON.parse(localStorage.getItem('mc_usuario') || sessionStorage.getItem('mc_usuario') || '{}');
            return u.id || u.personaId || u.correo || 'anonimo';
        } catch (e) { return 'anonimo'; }
    };

    const obtenerRol = () => {
        try {
            const u = JSON.parse(localStorage.getItem('mc_usuario') || sessionStorage.getItem('mc_usuario') || '{}');
            return u.rol || 'Administrador';
        } catch (e) { return 'Administrador'; }
    };

    // Abogado y Practicante no usan las páginas del administrador: sus avisos llevan a su propio panel.
    const rol = obtenerRol();
    const esAdmin = rol === 'Administrador';
    const panelPropio = `/pages/${rol.toLowerCase()}/dashboard.html`;

    const enlaceDe = n => esAdmin
        ? n.enlace
        : `${panelPropio}#${n.tipo === 'audiencia' ? 'audiencias' : 'tareas'}`;

    const pie = panel.querySelector('.mc-notif-foot a');
    pie.href = esAdmin ? '/pages/admin/agenda-audiencias.html' : `${panelPropio}#audiencias`;
    pie.textContent = esAdmin ? 'Ver agenda completa' : 'Ver mis audiencias';

    const claveLeidas = () => `${CLAVE_LEIDAS}_${obtenerUsuarioId()}`;

    const leerLeidas = () => {
        try { return new Set(JSON.parse(localStorage.getItem(claveLeidas()) || '[]')); }
        catch (e) { return new Set(); }
    };

    const guardarLeidas = conjunto => {
        try {
            // Solo se conservan los ids vigentes para que la lista no crezca indefinidamente.
            const vigentes = notificaciones.map(n => n.id).filter(id => conjunto.has(id));
            localStorage.setItem(claveLeidas(), JSON.stringify(vigentes));
        } catch (e) { /* almacenamiento no disponible: se ignora */ }
    };

    const iconos = {
        audiencia: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 11h18"></path></svg>',
        tarea: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3 8-8"></path><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"></path></svg>'
    };

    const sinLeer = () => {
        const leidas = leerLeidas();
        return notificaciones.filter(n => !leidas.has(n.id)).length;
    };

    const actualizarIndicador = () => {
        const pendientes = estado === 'listo' ? sinLeer() : 0;
        if (punto) punto.hidden = pendientes === 0;
        boton.setAttribute('aria-label', pendientes > 0
            ? `Notificaciones: ${pendientes} sin leer`
            : 'Notificaciones');
        btnLeerTodas.disabled = pendientes === 0;
    };

    const dibujar = () => {
        if (estado === 'cargando') {
            lista.innerHTML = '<li class="mc-notif-empty">Cargando notificaciones...</li>';
        } else if (estado === 'error') {
            lista.innerHTML = '<li class="mc-notif-empty"><b>No se pudieron cargar</b>Intenta de nuevo en unos minutos.</li>';
        } else if (notificaciones.length === 0) {
            lista.innerHTML = '<li class="mc-notif-empty"><b>Todo al día</b>No tienes audiencias próximas ni tareas por vencer.</li>';
        } else {
            const leidas = leerLeidas();
            lista.innerHTML = notificaciones.map(n => `
                <li>
                    <a class="mc-notif-item ${n.urgente ? 'urgente' : ''} ${leidas.has(n.id) ? 'leida' : ''}"
                       href="${escapar(enlaceDe(n))}" data-id="${escapar(n.id)}">
                        <span class="mc-notif-icon">${iconos[n.tipo] || iconos.tarea}</span>
                        <span class="mc-notif-text">
                            <strong>${escapar(n.titulo)}</strong>
                            <span>${escapar(n.detalle)}</span>
                        </span>
                        <span class="mc-notif-unread" aria-hidden="true"></span>
                    </a>
                </li>`).join('');
        }
        actualizarIndicador();
    };

    const cargar = async () => {
        const token = obtenerToken();
        if (!token) return;

        try {
            const respuesta = await fetch('/api/notificaciones', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

            const datos = await respuesta.json();
            notificaciones = Array.isArray(datos.notificaciones) ? datos.notificaciones : [];
            estado = 'listo';
        } catch (error) {
            console.error('Notificaciones:', error.message);
            estado = 'error';
        }
        dibujar();
    };

    const abrir = () => {
        panel.hidden = false;
        boton.setAttribute('aria-expanded', 'true');
        dibujar();
        cargar();
    };

    const cerrar = () => {
        panel.hidden = true;
        boton.setAttribute('aria-expanded', 'false');
    };

    boton.addEventListener('click', event => {
        event.stopPropagation();
        panel.hidden ? abrir() : cerrar();
    });

    panel.addEventListener('click', event => {
        event.stopPropagation();

        const enlace = event.target.closest('.mc-notif-item');
        if (!enlace) return;

        // Al abrir una notificación se marca como leída; la navegación continúa normalmente.
        const leidas = leerLeidas();
        leidas.add(enlace.dataset.id);
        guardarLeidas(leidas);

        const destino = new URL(enlace.href, window.location.href);
        if (destino.pathname === window.location.pathname) {
            cerrar();
            dibujar();
        }
    });

    btnLeerTodas.addEventListener('click', () => {
        guardarLeidas(new Set(notificaciones.map(n => n.id)));
        dibujar();
    });

    document.addEventListener('click', () => { if (!panel.hidden) cerrar(); });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            cerrar();
            boton.focus();
        }
    });

    if (punto) punto.hidden = true; // se muestra solo cuando hay avisos sin leer
    cargar();
    setInterval(cargar, REFRESCO_MS);
})();
