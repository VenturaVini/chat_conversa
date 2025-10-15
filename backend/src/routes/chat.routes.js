const express = require('express');
const router = express.Router();
const {
  getMessages,
  markAsRead,
  getConversations,
  uploadImage,
  editMessage,
  deleteMessageForEveryone,
  deleteMessageForMe,
  clearConversation
} = require('../controllers/chatController');
const { authenticateJWT } = require('../middleware/auth');
const { uploadChatImage } = require('../utils/upload');

/**
 * Rotas de chat (todas protegidas)
 */

// GET /api/chats - Obter lista de conversas
router.get('/', authenticateJWT, getConversations);

// GET /api/chats/:userId/messages - Obter mensagens com um usuário
router.get('/:userId/messages', authenticateJWT, getMessages);

// PUT /api/chats/:userId/read - Marcar mensagens como lidas
router.put('/:userId/read', authenticateJWT, markAsRead);

// DELETE /api/chats/:userId/clear - Limpar conversa (só para mim)
router.delete('/:userId/clear', authenticateJWT, clearConversation);

// POST /api/chats/upload - Upload de imagem
router.post('/upload', authenticateJWT, uploadChatImage, uploadImage);

// PUT /api/chats/messages/:messageId - Editar mensagem (até 10 min)
router.put('/messages/:messageId', authenticateJWT, editMessage);

// DELETE /api/chats/messages/:messageId/everyone - Excluir para todos (até 10 min)
router.delete('/messages/:messageId/everyone', authenticateJWT, deleteMessageForEveryone);

// DELETE /api/chats/messages/:messageId/me - Excluir só para mim (sem limite)
router.delete('/messages/:messageId/me', authenticateJWT, deleteMessageForMe);

module.exports = router;
