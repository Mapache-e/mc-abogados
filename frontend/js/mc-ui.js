// Elementos comunes: tratamiento profesional, avatar y fotografía local.
window.MCUI = (() => {
    const fotos = new Map();
    const $ = id => document.getElementById(id);
    const iniciales = nombre => String(nombre || 'Usuario').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'MC';
    const urlFoto = valor => {
        if (typeof valor !== 'string') return '';
        if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(valor) && valor.length <= 700000) return valor;
        if (/^https?:\/\/[^\s<>"'`\\]+$/i.test(valor) && valor.length <= 2048) return valor;
        return '';
    };
    const titulo = u => {
        if (u.tratamiento === 'Dr.' || u.tratamiento === 'Dra.') return u.tratamiento;
        if (u.tratamiento === 'Automático') return u.genero === 'Masculino' ? 'Dr.' : u.genero === 'Femenino' ? 'Dra.' : '';
        return '';
    };
    const avatar = (el, foto, letras) => {
        if (!el) return;
        el.textContent = letras || 'MC';
        const url = urlFoto(foto);
        if (!url) return;
        const img = document.createElement('img');
        img.alt = 'Fotografía';
        img.className = 'mc-avatar-img';
        img.onerror = () => { if (el.contains(img)) el.textContent = letras || 'MC'; };
        img.src = url;
        el.replaceChildren(img);
    };
    const encabezado = u => {
        const nombre = u.nombre || u.nombreCompleto || 'Usuario';
        const t = titulo(u);
        const prefijo = document.querySelector('.professional-title');
        if (prefijo) { prefijo.textContent = t; prefijo.hidden = !t; }
        if ($('userName')) $('userName').textContent = prefijo || !t ? nombre : `${t} ${nombre}`;
        if ($('userRole')) $('userRole').textContent = u.rol || 'Usuario';
        avatar($('userAvatar'), u.fotoUrl, iniciales(nombre));
    };
    const actualizarSesion = perfil => {
        const storage = localStorage.getItem('mc_usuario') ? localStorage : sessionStorage;
        try {
            const u = JSON.parse(storage.getItem('mc_usuario') || '{}');
            storage.setItem('mc_usuario', JSON.stringify({...u, nombre: perfil.nombre, correo: perfil.correo, genero: perfil.genero, tratamiento: perfil.tratamiento, fotoUrl: perfil.fotoUrl}));
        } catch (err) { console.warn('No se pudo actualizar el perfil de la sesión.', err); }
    };
    const perfilPreview = perfil => {
        const nombre = perfil.nombre || 'Administrador';
        if ($('profilePreviewName')) $('profilePreviewName').textContent = [titulo(perfil), nombre].filter(Boolean).join(' ');
        avatar($('profileAvatar'), perfil.fotoUrl, iniciales(nombre));
    };
    const avatarHTML = (foto, letras) => {
        const url = urlFoto(foto);
        const safe = String(letras || 'MC').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3) || 'MC';
        return url ? `<img class="mc-avatar-img" src="${url.replace(/&/g,'&amp;')}" alt="Fotografía" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${safe}</span>` : safe;
    };
    const refrescarFoto = id => {
        const item = fotos.get(id);
        if (!item) return;
        const valor = $(id).value;
        avatar(item.preview, valor, 'MC');
        item.status.textContent = valor ? 'Fotografía seleccionada. Se guardará con el formulario.' : 'Sin fotografía. Selecciona una imagen de tu equipo.';
        item.remove.disabled = !valor;
    };
    async function optimizar(archivo) {
        if (!['image/jpeg','image/png','image/webp'].includes(archivo.type)) throw new Error('Selecciona un archivo JPG, PNG o WebP.');
        if (!archivo.size || archivo.size > 10 * 1024 * 1024) throw new Error('La imagen original debe pesar menos de 10 MB.');
        const blobURL = URL.createObjectURL(archivo);
        try {
            const img = new Image();
            await new Promise((ok, fail) => { img.onload = ok; img.onerror = () => fail(new Error('No se pudo abrir la imagen.')); img.src = blobURL; });
            if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 40000000) throw new Error('La resolución de la imagen es demasiado grande.');
            const escala = Math.min(1, 768 / Math.max(img.naturalWidth, img.naturalHeight));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.naturalWidth * escala)); c.height = Math.max(1, Math.round(img.naturalHeight * escala));
            const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,c.width,c.height); ctx.drawImage(img,0,0,c.width,c.height);
            for (const calidad of [0.88, 0.72, 0.52, 0.35]) {
                const data = c.toDataURL('image/jpeg', calidad);
                if (data.length <= 699000) return data;
            }
            throw new Error('No se pudo reducir la fotografía. Selecciona otra imagen.');
        } finally { URL.revokeObjectURL(blobURL); }
    }
    document.querySelectorAll('[data-photo-for]').forEach(el => {
        const id = el.dataset.photoFor, campo = $(id);
        if (!campo) return;
        const preview = document.createElement('div'); preview.className = 'mc-photo-preview';
        const controls = document.createElement('div'); controls.className = 'mc-photo-buttons';
        const file = document.createElement('input'); file.type = 'file'; file.id = id + 'File'; file.accept = 'image/jpeg,image/png,image/webp';
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'mc-photo-remove'; remove.textContent = 'Quitar foto';
        const status = document.createElement('small'); status.setAttribute('role','status');
        controls.append(file, remove, status); el.append(preview, controls);
        fotos.set(id, {preview,status,remove}); refrescarFoto(id);
        const notificar = () => { refrescarFoto(id); campo.dispatchEvent(new Event('input', {bubbles:true})); };
        remove.addEventListener('click', () => { campo.value = ''; file.value = ''; notificar(); });
        file.addEventListener('change', async () => {
            const archivo = file.files[0]; if (!archivo) return;
            const form = campo.closest('form'); const botones = [...(form?.querySelectorAll('button[type="submit"]') || [])];
            const prev = botones.map(b => b.disabled); botones.forEach(b => b.disabled = true); file.disabled = true; remove.disabled = true;
            status.textContent = 'Preparando fotografía...';
            try { campo.value = await optimizar(archivo); notificar(); }
            catch (err) { status.textContent = err.message; file.value = ''; }
            finally { file.disabled = false; remove.disabled = !campo.value; botones.forEach((b,i) => b.disabled = prev[i]); }
        });
    });
    if ($('profileForm')) {
        const vista = () => perfilPreview({nombre:$('profileName').value,genero:$('profileGender').value,tratamiento:$('profileTitle').value,fotoUrl:$('profilePhoto').value});
        ['profileName','profileGender','profileTitle','profilePhoto'].forEach(id => $(id)?.addEventListener('input',vista));
    }
    return {encabezado, actualizarSesion, perfilPreview, refrescarFoto, avatar, avatarHTML, urlFoto};
})();
