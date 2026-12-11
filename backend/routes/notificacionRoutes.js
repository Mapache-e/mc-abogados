const express = require('express');
const router = express.Router();

const { listarNotificaciones } = require('../controllers/notificacionController');
const { verificarToken, permitirRoles } = require('../middlewares/authMiddleware');

router.use(verificarToken);

router.get(
    '/',
    permitirRoles('Administrador', 'Abogado', 'Practicante'),
    listarNotificaciones
);

module.exports = router;
