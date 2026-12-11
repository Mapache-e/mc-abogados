const express = require('express');
const { obtenerDashboardAdministrador } = require('../controllers/dashboardController');
const { obtenerDashboardPersonal } = require('../controllers/dashboardPersonalController');
const { verificarToken, permitirRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get(
    '/admin',
    verificarToken,
    permitirRoles('Administrador'),
    obtenerDashboardAdministrador
);

router.get(
    '/personal',
    verificarToken,
    permitirRoles('Abogado', 'Practicante'),
    obtenerDashboardPersonal
);

module.exports = router;