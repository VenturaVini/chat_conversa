import { io } from 'socket.io-client';

/**
 * URL do servidor Socket.io
 */
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

/**
 * Instância do Socket.io
 */
let socket = null;

/**
 * Conectar ao Socket.io
 */
export const connectSocket = () => {
  const token = localStorage.getItem('token');

  if (!token) {
    console.error('Token não encontrado');
    return null;
  }

  if (socket && socket.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: {
      token
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5
  });

  socket.on('connect', () => {
    console.log('✅ Conectado ao Socket.io:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Erro ao conectar:', error.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ Desconectado:', reason);
  });

  return socket;
};

/**
 * Desconectar do Socket.io
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('🔌 Socket desconectado');
  }
};

/**
 * Obter instância do socket
 */
export const getSocket = () => {
  return socket;
};

/**
 * Entrar numa sala de chat
 */
export const joinRoom = (userId) => {
  if (socket) {
    socket.emit('join', { userId });
  }
};

/**
 * Sair de uma sala de chat
 */
export const leaveRoom = (userId) => {
  if (socket) {
    socket.emit('leave', { userId });
  }
};

/**
 * Enviar mensagem de texto
 */
export const sendMessage = (receiverId, content) => {
  if (socket) {
    socket.emit('message', {
      receiverId,
      content
    });
  }
};

/**
 * Enviar mensagem com imagem
 */
export const sendImageMessage = (receiverId, imageUrl) => {
  if (socket) {
    socket.emit('imageMessage', {
      receiverId,
      imageUrl
    });
  }
};

/**
 * Indicar que está digitando
 */
export const sendTyping = (receiverId, isTyping) => {
  if (socket) {
    socket.emit('typing', {
      receiverId,
      isTyping
    });
  }
};

/**
 * Marcar mensagens como lidas
 */
export const markMessagesAsRead = (senderId) => {
  if (socket) {
    socket.emit('markAsRead', {
      senderId
    });
  }
};

/**
 * Listener para novas mensagens
 */
export const onMessage = (callback) => {
  if (socket) {
    socket.on('message', callback);
  }
};

/**
 * Listener para indicador de digitação
 */
export const onTyping = (callback) => {
  if (socket) {
    socket.on('typing', callback);
  }
};

/**
 * Listener para usuário online
 */
export const onUserOnline = (callback) => {
  if (socket) {
    socket.on('userOnline', callback);
  }
};

/**
 * Listener para usuário offline
 */
export const onUserOffline = (callback) => {
  if (socket) {
    socket.on('userOffline', callback);
  }
};

/**
 * Listener para mensagens lidas
 */
export const onMessagesRead = (callback) => {
  if (socket) {
    socket.on('messagesRead', callback);
  }
};

/**
 * Editar mensagem
 */
export const editMessage = (messageId, content, receiverId) => {
  if (socket) {
    socket.emit('editMessage', {
      messageId,
      content,
      receiverId
    });
  }
};

/**
 * Excluir mensagem para todos
 */
export const deleteMessageForEveryone = (messageId, receiverId) => {
  if (socket) {
    socket.emit('deleteMessageForEveryone', {
      messageId,
      receiverId
    });
  }
};

/**
 * Excluir mensagem só para mim
 */
export const deleteMessageForMe = (messageId) => {
  if (socket) {
    socket.emit('deleteMessageForMe', {
      messageId
    });
  }
};

/**
 * Listener para mensagem editada
 */
export const onMessageEdited = (callback) => {
  if (socket) {
    socket.on('messageEdited', callback);
  }
};

/**
 * Listener para mensagem excluída para todos
 */
export const onMessageDeletedForEveryone = (callback) => {
  if (socket) {
    socket.on('messageDeletedForEveryone', callback);
  }
};

/**
 * Listener para mensagem excluída para mim
 */
export const onMessageDeletedForMe = (callback) => {
  if (socket) {
    socket.on('messageDeletedForMe', callback);
  }
};

/**
 * Remover listener
 */
export const offEvent = (event) => {
  if (socket) {
    socket.off(event);
  }
};

export default {
  connectSocket,
  disconnectSocket,
  getSocket,
  joinRoom,
  leaveRoom,
  sendMessage,
  sendImageMessage,
  sendTyping,
  markMessagesAsRead,
  editMessage,
  deleteMessageForEveryone,
  deleteMessageForMe,
  onMessage,
  onTyping,
  onUserOnline,
  onUserOffline,
  onMessagesRead,
  onMessageEdited,
  onMessageDeletedForEveryone,
  onMessageDeletedForMe,
  offEvent
};
