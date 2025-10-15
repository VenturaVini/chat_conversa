const { Message, User } = require('../models');
const { Op } = require('sequelize');

/**
 * Obter histórico de mensagens com um usuário específico
 * GET /api/chats/:userId/messages
 */
const getMessages = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Buscar mensagens trocadas entre os dois usuários
    const allMessages = await Message.findAll({
      where: {
        [Op.or]: [
          {
            senderId: currentUserId,
            receiverId: userId
          },
          {
            senderId: userId,
            receiverId: currentUserId
          }
        ]
      },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'avatar']
        }
      ],
      order: [['createdAt', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Filtrar mensagens que não foram excluídas para o usuário atual
    const messages = allMessages.filter(msg => {
      // Se foi excluída para todos, não mostrar
      if (msg.deletedForEveryone) return false;

      // Se sou o remetente e excluí para mim, não mostrar
      if (msg.senderId === currentUserId && msg.deletedForSender) return false;

      // Se sou o destinatário e excluí para mim, não mostrar
      if (msg.receiverId === currentUserId && msg.deletedForReceiver) return false;

      return true;
    });

    res.status(200).json({
      success: true,
      data: {
        messages,
        count: messages.length
      }
    });
  } catch (error) {
    console.error('Erro ao buscar mensagens:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar mensagens',
      error: error.message
    });
  }
};

/**
 * Marcar mensagens como lidas
 * PUT /api/chats/:userId/read
 */
const markAsRead = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { userId } = req.params;

    // Atualizar todas as mensagens não lidas do outro usuário
    await Message.update(
      {
        read: true,
        readAt: new Date()
      },
      {
        where: {
          senderId: userId,
          receiverId: currentUserId,
          read: false
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Mensagens marcadas como lidas'
    });
  } catch (error) {
    console.error('Erro ao marcar mensagens como lidas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao marcar mensagens como lidas',
      error: error.message
    });
  }
};

/**
 * Obter lista de conversas (últimas mensagens com cada usuário)
 * GET /api/chats
 */
const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // Buscar todas as mensagens do usuário
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { senderId: currentUserId },
          { receiverId: currentUserId }
        ]
      },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar', 'isOnline']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'avatar', 'isOnline']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Agrupar por usuário e pegar última mensagem
    const conversationsMap = new Map();

    messages.forEach(message => {
      const otherUserId = message.senderId === currentUserId
        ? message.receiverId
        : message.senderId;

      if (!conversationsMap.has(otherUserId)) {
        const otherUser = message.senderId === currentUserId
          ? message.receiver
          : message.sender;

        conversationsMap.set(otherUserId, {
          user: otherUser,
          lastMessage: message,
          unreadCount: 0
        });
      }

      // Contar mensagens não lidas
      if (message.receiverId === currentUserId && !message.read) {
        const conversation = conversationsMap.get(otherUserId);
        conversation.unreadCount++;
      }
    });

    // Converter para array
    const conversations = Array.from(conversationsMap.values());

    res.status(200).json({
      success: true,
      data: {
        conversations
      }
    });
  } catch (error) {
    console.error('Erro ao buscar conversas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar conversas',
      error: error.message
    });
  }
};

/**
 * Upload de imagem para o chat
 * POST /api/chats/upload
 */
const uploadImage = async (req, res) => {
  try {
    // Verificar se arquivo foi enviado
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo enviado'
      });
    }

    // Caminho do arquivo
    const imageUrl = `/uploads/${req.file.filename}`;

    res.status(200).json({
      success: true,
      message: 'Imagem enviada com sucesso',
      data: {
        imageUrl
      }
    });
  } catch (error) {
    console.error('Erro ao fazer upload de imagem:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao fazer upload de imagem',
      error: error.message
    });
  }
};

/**
 * Editar mensagem (até 10 minutos após envio)
 * PUT /api/chats/messages/:messageId
 */
const editMessage = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { messageId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Conteúdo da mensagem não pode ser vazio'
      });
    }

    // Buscar mensagem
    const message = await Message.findByPk(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Mensagem não encontrada'
      });
    }

    // Verificar se o usuário é o remetente
    if (message.senderId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para editar esta mensagem'
      });
    }

    // Verificar se a mensagem foi enviada há menos de 10 minutos
    const now = new Date();
    const messageTime = new Date(message.createdAt);
    const diffMinutes = (now - messageTime) / 1000 / 60;

    if (diffMinutes > 10) {
      return res.status(403).json({
        success: false,
        message: 'Mensagens só podem ser editadas em até 10 minutos após o envio'
      });
    }

    // Atualizar mensagem
    await message.update({
      content: content.trim(),
      edited: true,
      editedAt: new Date()
    });

    // Buscar mensagem atualizada com dados dos usuários
    const updatedMessage = await Message.findByPk(messageId, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'avatar']
        }
      ]
    });

    res.status(200).json({
      success: true,
      message: 'Mensagem editada com sucesso',
      data: {
        message: updatedMessage
      }
    });
  } catch (error) {
    console.error('Erro ao editar mensagem:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao editar mensagem',
      error: error.message
    });
  }
};

/**
 * Excluir mensagem para todos (até 10 minutos)
 * DELETE /api/chats/messages/:messageId/everyone
 */
const deleteMessageForEveryone = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { messageId } = req.params;

    // Buscar mensagem
    const message = await Message.findByPk(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Mensagem não encontrada'
      });
    }

    // Verificar se o usuário é o remetente
    if (message.senderId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para excluir esta mensagem'
      });
    }

    // Verificar se a mensagem foi enviada há menos de 10 minutos
    const now = new Date();
    const messageTime = new Date(message.createdAt);
    const diffMinutes = (now - messageTime) / 1000 / 60;

    if (diffMinutes > 10) {
      return res.status(403).json({
        success: false,
        message: 'Mensagens só podem ser excluídas para todos em até 10 minutos após o envio'
      });
    }

    // Marcar como excluída para todos
    await message.update({
      deletedForEveryone: true,
      content: null,
      imageUrl: null
    });

    res.status(200).json({
      success: true,
      message: 'Mensagem excluída para todos'
    });
  } catch (error) {
    console.error('Erro ao excluir mensagem:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao excluir mensagem',
      error: error.message
    });
  }
};

/**
 * Excluir mensagem só para mim (sem limite de tempo)
 * DELETE /api/chats/messages/:messageId/me
 */
const deleteMessageForMe = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { messageId } = req.params;

    // Buscar mensagem
    const message = await Message.findByPk(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Mensagem não encontrada'
      });
    }

    // Verificar se o usuário está na conversa
    if (message.senderId !== currentUserId && message.receiverId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para excluir esta mensagem'
      });
    }

    // Marcar como excluída para o usuário
    if (message.senderId === currentUserId) {
      await message.update({ deletedForSender: true });
    } else {
      await message.update({ deletedForReceiver: true });
    }

    res.status(200).json({
      success: true,
      message: 'Mensagem excluída para você'
    });
  } catch (error) {
    console.error('Erro ao excluir mensagem:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao excluir mensagem',
      error: error.message
    });
  }
};

/**
 * Limpar conversa inteira (só para mim)
 * DELETE /api/chats/:userId/clear
 */
const clearConversation = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { userId } = req.params;

    // Buscar todas as mensagens da conversa
    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { senderId: currentUserId, receiverId: userId },
          { senderId: userId, receiverId: currentUserId }
        ]
      }
    });

    // Marcar todas como excluídas para o usuário atual
    for (const message of messages) {
      if (message.senderId === currentUserId) {
        await message.update({ deletedForSender: true });
      } else {
        await message.update({ deletedForReceiver: true });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Conversa limpa com sucesso'
    });
  } catch (error) {
    console.error('Erro ao limpar conversa:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao limpar conversa',
      error: error.message
    });
  }
};

module.exports = {
  getMessages,
  markAsRead,
  getConversations,
  uploadImage,
  editMessage,
  deleteMessageForEveryone,
  deleteMessageForMe,
  clearConversation
};
