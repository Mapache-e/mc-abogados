// Las fotografías locales se guardan como datos en PostgreSQL. No se aceptan SVG ni rutas locales.
const MAX_BYTES = 512 * 1024;
function fotoValida(valor) {
    if (valor == null || valor === '') return true;
    if (typeof valor !== 'string') return false;
    if (/^https?:\/\/[^\s<>"'`\\]+$/i.test(valor) && valor.length <= 2048) {
        try { const url = new URL(valor); return !!url.hostname && !url.username && !url.password; } catch { return false; }
    }
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(valor);
    if (!m || m[2].length > Math.ceil(MAX_BYTES / 3) * 4 || m[2].length % 4) return false;
    const b = Buffer.from(m[2], 'base64');
    if (!b.length || b.length > MAX_BYTES || b.toString('base64') !== m[2]) return false;
    if (m[1] === 'jpeg') return b.length > 3 && b[0] === 255 && b[1] === 216 && b[2] === 255;
    if (m[1] === 'png') return b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    return b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
}
module.exports = function(req, res, next) {
    if (req.body && Object.hasOwn(req.body, 'fotoUrl') && !fotoValida(req.body.fotoUrl)) {
        return res.status(400).json({ mensaje: 'Fotografía inválida. Usa JPG, PNG o WebP (hasta 512 KB después de optimizar) o una URL HTTP/HTTPS válida.' });
    }
    next();
};
module.exports.fotoValida = fotoValida;
