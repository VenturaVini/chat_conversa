const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getMe,
  updateMe,
  uploadAvatar,
  getUserById,
  changePassword
} = require('../controllers/userController');
const { authenticateJWT } = require('../middleware/auth');
const { uploadAvatar: uploadAvatarMiddleware } = require('../utils/upload');

/**
 * Rotas de usuários (todas protegidas)
 */

// GET /api/users - Listar todos os usuários
router.get('/', authenticateJWT, getAllUsers);

// GET /api/users/me - Obter dados do usuário logado
router.get('/me', authenticateJWT, getMe);

// PUT /api/users/me - Atualizar perfil
router.put('/me', authenticateJWT, updateMe);

// PUT /api/users/change-password - Alterar senha
router.put('/change-password', authenticateJWT, changePassword);

// POST /api/users/me/avatar - Upload de avatar
router.post('/me/avatar', authenticateJWT, uploadAvatarMiddleware, uploadAvatar);

// GET /api/users/:id - Buscar usuário por ID
router.get('/:id', authenticateJWT, getUserById);

module.exports = router;
