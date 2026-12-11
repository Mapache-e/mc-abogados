// Configuración de la cuenta para Abogado y Practicante: solo el perfil propio.
// La página indica su rol en <body data-rol="..."> y usa la misma API de perfil que el administrador.
const API_URL = '/api';
const ROL_PAGINA = document.body.dataset.rol;

const obtenerSesion = () => {
    const token = localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token');
    const usuarioGuardado = localStorage.getItem('mc_usuario') || sessionStorage.getItem('mc_usuario');

    if (!token || !usuarioGuardado) {
        window.location.href = '../../index.html';
        return null;
    }

    try {
        return { token, usuario: JSON.parse(usuarioGuardado) };
    } catch (error) {
        cerrarSesion();
        return null;
    }
};

const cerrarSesion = () => {
    localStorage.removeItem('mc_token');
    localStorage.removeItem('mc_usuario');
    sessionStorage.removeItem('mc_token');
    sessionStorage.removeItem('mc_usuario');

    window.location.href = '../../index.html';
};

const rutaPorRol = rol => ({
    Administrador: '../admin/configuracion.html',
    Abogado: '../abogado/configuracion.html',
    Practicante: '../practicante/configuracion.html'
}[rol]);

const obtenerIniciales = nombre => {
    const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);

    if (partes.length === 0) return 'MC';
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();

    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
};

const mostrarUsuario = usuario => {
    document.getElementById('userName').textContent = usuario.nombre || 'Usuario';
    document.getElementById('userRole').textContent = usuario.rol || ROL_PAGINA;
    document.getElementById('userAvatar').textContent = obtenerIniciales(usuario.nombre);
    MCUI.encabezado(usuario);
};

let temporizadorMensaje;

const mostrarMensaje = (texto, tipo = 'success') => {
    const message = document.getElementById('message');

    message.textContent = texto;
    message.className = `message ${tipo}`;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    clearTimeout(temporizadorMensaje);
    temporizadorMensaje = setTimeout(() => message.classList.add('hidden'), 3500);
};

const campo = id => document.getElementById(id);

const cargarPerfil = async sesion => {
    try {
        const respuesta = await fetch(`${API_URL}/configuracion/perfil`, {
            headers: { Authorization: `Bearer ${sesion.token}` }
        });

        if (respuesta.status === 401) {
            cerrarSesion();
            return;
        }

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || 'No se pudo cargar el perfil.');
        }

        const perfil = datos.perfil;

        campo('profileName').value = perfil.nombre || '';
        campo('profileEmail').value = perfil.correo || '';
        campo('profilePhone').value = perfil.telefono || '';
        campo('profileDocument').value = perfil.numeroDocumento || '';
        campo('profileAddress').value = perfil.direccion || '';
        campo('profilePhoto').value = perfil.fotoUrl || '';
        campo('profileGender').value = perfil.genero || 'No especificado';
        campo('profileTitle').value = perfil.tratamiento || 'Sin tratamiento';

        MCUI.refrescarFoto('profilePhoto');
        MCUI.actualizarSesion(perfil);
        mostrarUsuario({ ...sesion.usuario, ...perfil });
        MCUI.perfilPreview(perfil);
    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }
};

const guardarPerfil = async (event, sesion) => {
    event.preventDefault();

    const boton = event.target.querySelector('button[type="submit"]');
    boton.disabled = true;

    try {
        const respuesta = await fetch(`${API_URL}/configuracion/perfil`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${sesion.token}`
            },
            body: JSON.stringify({
                nombre: campo('profileName').value.trim(),
                correo: campo('profileEmail').value.trim(),
                telefono: campo('profilePhone').value.trim(),
                numeroDocumento: campo('profileDocument').value.trim(),
                direccion: campo('profileAddress').value.trim(),
                fotoUrl: campo('profilePhoto').value.trim(),
                genero: campo('profileGender').value,
                tratamiento: campo('profileTitle').value
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje);
        }

        MCUI.actualizarSesion(datos.perfil);
        mostrarUsuario({ ...sesion.usuario, ...datos.perfil });
        MCUI.perfilPreview(datos.perfil);

        mostrarMensaje(datos.mensaje);
    } catch (error) {
        mostrarMensaje(error.message || 'No se pudo actualizar el perfil.', 'error');
    } finally {
        boton.disabled = false;
    }
};

const iniciarPagina = () => {
    const sesion = obtenerSesion();

    if (!sesion) return;

    // Si entra alguien con otro rol, se le envía a su propia página de configuración.
    if (sesion.usuario.rol !== ROL_PAGINA) {
        const destino = rutaPorRol(sesion.usuario.rol);

        if (destino) {
            window.location.href = destino;
        } else {
            cerrarSesion();
        }

        return;
    }

    campo('profileRole').textContent = sesion.usuario.rol;
    mostrarUsuario(sesion.usuario);

    campo('profileForm').addEventListener('submit', event => guardarPerfil(event, sesion));
    campo('logoutButton').addEventListener('click', cerrarSesion);

    const sidebar = document.querySelector('.sidebar');
    const mobileMenu = campo('mobileMenu');

    mobileMenu.addEventListener('click', () => sidebar.classList.toggle('open'));

    document.addEventListener('click', event => {
        if (window.innerWidth > 850) return;

        if (!sidebar.contains(event.target) && !mobileMenu.contains(event.target)) {
            sidebar.classList.remove('open');
        }
    });

    cargarPerfil(sesion);
};

iniciarPagina();
