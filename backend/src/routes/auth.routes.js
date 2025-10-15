const express = require('express');
const router = express.Router();
const { register, login, verifyToken, checkEmail } = require('../controllers/authController');
const { authenticateJWT } = require('../middleware/auth');

/**
 * Rotas de autenticação
 */

// POST /api/auth/register - Registrar novo usuário
router.post('/register', register);

// POST /api/auth/login - Login
router.post('/login', login);

// GET /api/auth/verify - Verificar token (protegida)
router.get('/verify', authenticateJWT, verifyToken);

// GET /api/auth/check-email - Verificar se email já existe
router.get('/check-email', checkEmail);

module.exports = router;
