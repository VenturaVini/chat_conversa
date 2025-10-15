const express = require('express');
const router = express.Router();
const {
  getStats,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword
} = require('../controllers/adminController');
const { authenticateJWT, isAdmin } = require('../middleware/auth');

/**
 * Rotas de administração
 * Todas as rotas requerem autenticação E permissão de admin
 */

// GET /api/admin/stats - Estatísticas do sistema
router.get('/stats', authenticateJWT, isAdmin, getStats);

// GET /api/admin/users - Listar todos os usuários
router.get('/users', authenticateJWT, isAdmin, getAllUsers);

// POST /api/admin/users - Criar novo usuário
router.post('/users', authenticateJWT, isAdmin, createUser);

// PUT /api/admin/users/:id - Atualizar usuário
router.put('/users/:id', authenticateJWT, isAdmin, updateUser);

// DELETE /api/admin/users/:id - Deletar usuário
router.delete('/users/:id', authenticateJWT, isAdmin, deleteUser);

// POST /api/admin/users/:id/reset-password - Resetar senha
router.post('/users/:id/reset-password', authenticateJWT, isAdmin, resetPassword);

module.exports = router;
