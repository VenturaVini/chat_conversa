const jwt = require('jsonwebtoken');
const { Message, User } = require('../models');

/**
 * Map para rastrear usuários conectados
 * Key: userId, Value: socketId
 */
const connectedUsers = new Map();

/**
 * Configuração dos eventos do Socket.io
 */
const setupSocketHandlers = (io) => {
  /**
   * Middleware de autenticação para Socket.io
   */
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Token não fornecido'));
      }

      // Verificar token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Buscar usuário
      const user = await User.findByPk(decoded.userId);

      if (!user) {
        return next(new Error('Usuário não encontrado'));
      }

      // Anexar usuário ao socket
      socket.user = user;
      next();
    } catch (error) {
      console.error('Erro na autenticação do socket:', error.message);
      next(new Error('Autenticação falhou'));
    }
  });

  /**
   * Evento de conexão
   */
  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    console.log(`✅ Usuário conectado: ${socket.user.name} (${userId})`);

    // Adicionar usuário à lista de conectados
    connectedUsers.set(userId, socket.id);

    // Atualizar status online no banco
    await User.update(
      { isOnline: true, lastSeen: new Date() },
      { where: { id: userId } }
    );

    // Notificar outros usuários que este usuário ficou online
    socket.broadcast.emit('userOnline', {
      userId,
      user: socket.user.toJSON()
    });

    /**
     * Entrar numa sala de chat privado
     */
    socket.on('join', ({ userId: otherUserId }) => {
      const roomId = [userId, otherUserId].sort().join('-');
      socket.join(roomId);
      console.log(`📥 ${socket.user.name} entrou na sala: ${roomId}`);
    });

    /**
     * Sair de uma sala de chat
     */
    socket.on('leave', ({ userId: otherUserId }) => {
      const roomId = [userId, otherUserId].sort().join('-');
      socket.leave(roomId);
      console.log(`📤 ${socket.user.name} saiu da sala: ${roomId}`);
    });

    /**
     * Enviar mensagem de texto
     */
    socket.on('message', async (data) => {
      try {
        const { content, receiverId } = data;

        // Criar mensagem no banco
        const message = await Message.create({
          content,
          senderId: userId,
          receiverId
        });

        // Buscar mensagem completa com dados dos usuários
        const fullMessage = await Message.findByPk(message.id, {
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

        // Enviar para a sala (ambos os usuários)
        const roomId = [userId, receiverId].sort().join('-');
        io.to(roomId).emit('message', fullMessage);

        // TAMBÉM enviar diretamente para o destinatário (caso não esteja na sala)
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          console.log(`📤 Enviando mensagem diretamente para socket ${receiverSocketId}`);
          io.to(receiverSocketId).emit('message', fullMessage);
        } else {
          console.log(`⚠️ Destinatário ${receiverId} não está online`);
        }

        console.log(`💬 Mensagem de ${socket.user.name} para ${receiverId}`);
      } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        socket.emit('error', {
          message: 'Erro ao enviar mensagem',
          error: error.message
        });
      }
    });

    /**
     * Enviar mensagem com imagem
     */
    socket.on('imageMessage', async (data) => {
      try {
        const { imageUrl, receiverId } = data;

        // Criar mensagem no banco
        const message = await Message.create({
          imageUrl,
          senderId: userId,
          receiverId
        });

        // Buscar mensagem completa
        const fullMessage = await Message.findByPk(message.id, {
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

        // Enviar para a sala
        const roomId = [userId, receiverId].sort().join('-');
        io.to(roomId).emit('message', fullMessage);

        // TAMBÉM enviar diretamente para o destinatário (caso não esteja na sala)
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          console.log(`📤 Enviando imagem diretamente para socket ${receiverSocketId}`);
          io.to(receiverSocketId).emit('message', fullMessage);
        } else {
          console.log(`⚠️ Destinatário ${receiverId} não está online`);
        }

        console.log(`🖼️ Imagem de ${socket.user.name} para ${receiverId}`);
      } catch (error) {
        console.error('Erro ao enviar imagem:', error);
        socket.emit('error', {
          message: 'Erro ao enviar imagem',
          error: error.message
        });
      }
    });

    /**
     * Indicador de digitação (typing)
     */
    socket.on('typing', ({ receiverId, isTyping }) => {
      const roomId = [userId, receiverId].sort().join('-');
      socket.to(roomId).emit('typing', {
        userId,
        isTyping
      });
    });

    /**
     * Marcar mensagens como lidas
     */
    socket.on('markAsRead', async ({ senderId }) => {
      try {
        await Message.update(
          {
            read: true,
            readAt: new Date()
          },
          {
            where: {
              senderId,
              receiverId: userId,
              read: false
            }
          }
        );

        // Notificar o remetente
        const senderSocketId = connectedUsers.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('messagesRead', {
            userId
          });
        }
      } catch (error) {
        console.error('Erro ao marcar como lidas:', error);
      }
    });

    /**
     * Editar mensagem
     */
    socket.on('editMessage', async (data) => {
      try {
        const { messageId, content, receiverId } = data;

        // Atualizar mensagem no banco
        const message = await Message.findByPk(messageId);

        if (!message || message.senderId !== userId) {
          socket.emit('error', {
            message: 'Você não tem permissão para editar esta mensagem'
          });
          return;
        }

        // Verificar tempo (10 minutos)
        const now = new Date();
        const messageTime = new Date(message.createdAt);
        const diffMinutes = (now - messageTime) / 1000 / 60;

        if (diffMinutes > 10) {
          socket.emit('error', {
            message: 'Mensagens só podem ser editadas em até 10 minutos'
          });
          return;
        }

        await message.update({
          content,
          edited: true,
          editedAt: new Date()
        });

        // Buscar mensagem atualizada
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

        // Enviar para a sala E para o próprio socket
        const roomId = [userId, receiverId].sort().join('-');
        io.to(roomId).emit('messageEdited', updatedMessage);

        // TAMBÉM enviar diretamente para o destinatário (caso não esteja na sala)
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('messageEdited', updatedMessage);
        }

        console.log(`✏️ Mensagem ${messageId} editada por ${socket.user.name}`);
      } catch (error) {
        console.error('Erro ao editar mensagem:', error);
        socket.emit('error', {
          message: 'Erro ao editar mensagem',
          error: error.message
        });
      }
    });

    /**
     * Excluir mensagem para todos
     */
    socket.on('deleteMessageForEveryone', async (data) => {
      try {
        const { messageId, receiverId } = data;

        // Buscar mensagem
        const message = await Message.findByPk(messageId);

        if (!message || message.senderId !== userId) {
          socket.emit('error', {
            message: 'Você não tem permissão para excluir esta mensagem'
          });
          return;
        }

        // Verificar tempo (10 minutos)
        const now = new Date();
        const messageTime = new Date(message.createdAt);
        const diffMinutes = (now - messageTime) / 1000 / 60;

        if (diffMinutes > 10) {
          socket.emit('error', {
            message: 'Mensagens só podem ser excluídas para todos em até 10 minutos'
          });
          return;
        }

        await message.update({
          deletedForEveryone: true,
          content: null,
          imageUrl: null
        });

        // Enviar para a sala (inclui quem deletou e o outro usuário)
        const roomId = [userId, receiverId].sort().join('-');
        io.to(roomId).emit('messageDeletedForEveryone', { messageId });

        // TAMBÉM enviar diretamente para o destinatário (caso não esteja na sala)
        const receiverSocketId = connectedUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('messageDeletedForEveryone', { messageId });
        }

        console.log(`🗑️ Mensagem ${messageId} excluída para todos por ${socket.user.name}`);
      } catch (error) {
        console.error('Erro ao excluir mensagem:', error);
        socket.emit('error', {
          message: 'Erro ao excluir mensagem',
          error: error.message
        });
      }
    });

    /**
     * Excluir mensagem só para mim
     */
    socket.on('deleteMessageForMe', async (data) => {
      try {
        const { messageId } = data;

        // Buscar mensagem
        const message = await Message.findByPk(messageId);

        if (!message) {
          socket.emit('error', {
            message: 'Mensagem não encontrada'
          });
          return;
        }

        // Marcar como excluída para o usuário
        if (message.senderId === userId) {
          await message.update({ deletedForSender: true });
        } else if (message.receiverId === userId) {
          await message.update({ deletedForReceiver: true });
        } else {
          socket.emit('error', {
            message: 'Você não tem permissão para excluir esta mensagem'
          });
          return;
        }

        // Apenas emitir para o próprio usuário
        socket.emit('messageDeletedForMe', { messageId });

        console.log(`🗑️ Mensagem ${messageId} excluída para ${socket.user.name}`);
      } catch (error) {
        console.error('Erro ao excluir mensagem:', error);
        socket.emit('error', {
          message: 'Erro ao excluir mensagem',
          error: error.message
        });
      }
    });

    /**
     * Evento de desconexão
     */
    socket.on('disconnect', async () => {
      console.log(`❌ Usuário desconectado: ${socket.user.name} (${userId})`);

      // Remover da lista de conectados
      connectedUsers.delete(userId);

      // Atualizar status offline no banco
      await User.update(
        { isOnline: false, lastSeen: new Date() },
        { where: { id: userId } }
      );

      // Notificar outros usuários
      socket.broadcast.emit('userOffline', {
        userId,
        lastSeen: new Date()
      });
    });
  });
};

module.exports = {
  setupSocketHandlers,
  connectedUsers
};
