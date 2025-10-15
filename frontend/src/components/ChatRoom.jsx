import React, { useState, useEffect, useRef } from 'react';
import { chatService } from '../services/api';
import {
  joinRoom,
  leaveRoom,
  sendMessage,
  sendImageMessage,
  sendTyping,
  onMessage,
  onTyping,
  editMessage as socketEditMessage,
  deleteMessageForEveryone as socketDeleteForEveryone,
  deleteMessageForMe as socketDeleteForMe,
  onMessageEdited,
  onMessageDeletedForEveryone,
  onMessageDeletedForMe,
  offEvent
} from '../services/socket';
import { formatMessageDate } from '../utils/date';
import './ChatRoom.css';

const ChatRoom = ({ selectedUser, currentUser, onBack }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Estados para edição e menu
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedContent, setEditedContent] = useState('');
  const [messageMenuOpen, setMessageMenuOpen] = useState(null);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (selectedUser) {
      // Entrar na sala
      joinRoom(selectedUser.id);

      // Carregar mensagens
      loadMessages();

      // Criar referências aos handlers para poder remover depois
      const messageHandler = (message) => handleNewMessage(message);
      const typingHandler = (data) => handleTypingIndicator(data);
      const editedHandler = (data) => handleMessageEdited(data);
      const deletedEveryoneHandler = (data) => handleMessageDeletedForEveryone(data);
      const deletedMeHandler = (data) => handleMessageDeletedForMe(data);

      // Listeners de socket
      onMessage(messageHandler);
      onTyping(typingHandler);
      onMessageEdited(editedHandler);
      onMessageDeletedForEveryone(deletedEveryoneHandler);
      onMessageDeletedForMe(deletedMeHandler);

      // Garantir scroll para o final ao abrir conversa
      setTimeout(() => scrollToBottom(true), 200);

      return () => {
        if (selectedUser) {
          leaveRoom(selectedUser.id);
          
          // Remover listeners específicos
          const { getSocket } = require('../services/socket');
          const socket = getSocket();
          if (socket) {
            socket.off('message', messageHandler);
            socket.off('typing', typingHandler);
            socket.off('messageEdited', editedHandler);
            socket.off('messageDeletedForEveryone', deletedEveryoneHandler);
            socket.off('messageDeletedForMe', deletedMeHandler);
          }
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Scroll para o final quando o loading termina
  useEffect(() => {
    if (!loading && messages.length > 0) {
      // Pequeno delay para garantir que o DOM foi atualizado
      setTimeout(() => {
        scrollToBottom(true);
      }, 50);
    }
  }, [loading, messages.length]);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMessageMenuOpen(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const response = await chatService.getMessages(selectedUser.id);

      if (response.success) {
        setMessages(response.data.messages);
        // Marcar todas as mensagens como lidas
        await chatService.markAsRead(selectedUser.id);
      }
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
    } finally {
      setLoading(false);
      // Scroll para o final após carregar
      setTimeout(() => scrollToBottom(true), 100);
    }
  };

  const handleNewMessage = (message) => {
    // Verificar se a mensagem é da conversa atual
    if (
      (message.senderId === selectedUser.id && message.receiverId === currentUser.id) ||
      (message.senderId === currentUser.id && message.receiverId === selectedUser.id)
    ) {
      setMessages((prevMessages) => [...prevMessages, message]);

      // Se a mensagem foi enviada pelo outro usuário, marcar como lida imediatamente
      if (message.senderId === selectedUser.id) {
        chatService.markAsRead(selectedUser.id).catch((error) => {
          console.error('Erro ao marcar mensagem como lida:', error);
        });
      }
    }
  };

  const handleTypingIndicator = ({ userId, isTyping: typing }) => {
    if (userId === selectedUser.id) {
      setIsTyping(typing);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim()) return;

    try {
      setSending(true);
      sendMessage(selectedUser.id, newMessage.trim());
      setNewMessage('');
      sendTyping(selectedUser.id, false);
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
    } finally {
      setSending(false);
    }
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);

    // Indicador de digitação
    sendTyping(selectedUser.id, true);

    // Limpar timeout anterior
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Parar de digitar após 2 segundos
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(selectedUser.id, false);
    }, 2000);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione apenas imagens');
      return;
    }

    // Validar tamanho (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5MB');
      return;
    }

    try {
      setUploadingImage(true);

      // Upload da imagem
      const response = await chatService.uploadImage(file);

      if (response.success) {
        // Enviar mensagem com a imagem
        sendImageMessage(selectedUser.id, response.data.imageUrl);
      }
    } catch (error) {
      console.error('Erro ao enviar imagem:', error);
      alert('Erro ao enviar imagem');
    } finally {
      setUploadingImage(false);
      // Limpar input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const scrollToBottom = (instant = false) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: instant ? 'auto' : 'smooth',
        block: 'end'
      });
    }
  };

  // Handlers para edição e exclusão
  const handleMessageEdited = (updatedMessage) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === updatedMessage.id ? updatedMessage : msg))
    );
  };

  const handleMessageDeletedForEveryone = ({ messageId }) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? { ...msg, deletedForEveryone: true, content: null, imageUrl: null }
          : msg
      )
    );
  };

  const handleMessageDeletedForMe = ({ messageId }) => {
    setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
  };

  // Verificar se pode editar/excluir (< 10 minutos)
  const canEditOrDelete = (message) => {
    if (message.senderId !== currentUser.id) return false;
    const now = new Date();
    const messageTime = new Date(message.createdAt);
    const diffMinutes = (now - messageTime) / 1000 / 60;
    return diffMinutes <= 10;
  };

  // Abrir menu de opções
  const handleMessageLongPress = (message, e) => {
    e.preventDefault();
    setMessageMenuOpen({
      messageId: message.id,
      message: message,
      x: e.clientX || e.touches?.[0]?.clientX || 0,
      y: e.clientY || e.touches?.[0]?.clientY || 0
    });
  };

  // Editar mensagem
  const handleEditMessage = (message) => {
    setEditingMessageId(message.id);
    setEditedContent(message.content || '');
    setMessageMenuOpen(null);
  };

  const handleSaveEdit = () => {
    if (!editedContent.trim()) {
      alert('A mensagem não pode estar vazia');
      return;
    }

    socketEditMessage(editingMessageId, editedContent.trim(), selectedUser.id);
    setEditingMessageId(null);
    setEditedContent('');
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditedContent('');
  };

  // Excluir mensagem
  const handleDeleteForEveryone = async (messageId) => {
    if (!window.confirm('Excluir esta mensagem para todos?')) return;

    try {
      socketDeleteForEveryone(messageId, selectedUser.id);
      setMessageMenuOpen(null);
    } catch (error) {
      console.error('Erro ao excluir mensagem:', error);
      alert('Erro ao excluir mensagem');
    }
  };

  const handleDeleteForMe = async (messageId) => {
    if (!window.confirm('Excluir esta mensagem para você?')) return;

    try {
      socketDeleteForMe(messageId);
      setMessageMenuOpen(null);
    } catch (error) {
      console.error('Erro ao excluir mensagem:', error);
      alert('Erro ao excluir mensagem');
    }
  };

  // Limpar conversa
  const handleClearConversation = async () => {
    if (!window.confirm('Limpar toda a conversa? Isso não pode ser desfeito.')) return;

    try {
      await chatService.clearConversation(selectedUser.id);
      setMessages([]);
      alert('Conversa limpa com sucesso!');
    } catch (error) {
      console.error('Erro ao limpar conversa:', error);
      alert('Erro ao limpar conversa');
    }
  };

  const renderMessage = (message) => {
    const isOwn = message.senderId === currentUser.id;
    const hasContent = message.content && message.content.trim();
    const hasImage = message.imageUrl;
    const isEditing = editingMessageId === message.id;
    const isDeleted = message.deletedForEveryone;

    return (
      <div
        key={message.id}
        className={`message ${isOwn ? 'message-own' : 'message-other'}`}
      >
        {!isOwn && (
          <div className="message-avatar">
            {selectedUser.avatar ? (
              <img
                src={`${process.env.REACT_APP_API_URL}${selectedUser.avatar}`}
                alt={selectedUser.name}
                className="avatar avatar-sm"
              />
            ) : (
              <div className="avatar avatar-sm">
                {selectedUser.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        )}

        <div className="message-content-wrapper">
          {isEditing ? (
            // Modal de edição
            <div className="message-edit-container">
              <input
                type="text"
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="input message-edit-input"
                placeholder="Editar mensagem..."
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                  if (e.key === 'Escape') handleCancelEdit();
                }}
              />
              <div className="message-edit-actions">
                <button onClick={handleCancelEdit} className="btn btn-secondary btn-sm">
                  Cancelar
                </button>
                <button onClick={handleSaveEdit} className="btn btn-primary btn-sm">
                  Salvar
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                className={`message-bubble ${isOwn ? 'message-bubble-own' : ''} ${
                  isDeleted ? 'message-deleted' : ''
                }`}
                onContextMenu={(e) => handleMessageLongPress(message, e)}
                onTouchStart={(e) => {
                  const timeout = setTimeout(() => {
                    handleMessageLongPress(message, e);
                  }, 500);
                  e.currentTarget.dataset.timeout = timeout;
                }}
                onTouchEnd={(e) => {
                  const timeout = e.currentTarget.dataset.timeout;
                  if (timeout) clearTimeout(parseInt(timeout));
                }}
              >
                {isDeleted ? (
                  <div className="message-deleted-content">
                    <span className="deleted-icon">🚫</span>
                    <span className="deleted-text">Mensagem Apagada</span>
                  </div>
                ) : (
                  <>
                    {hasImage && (
                      <img
                        src={`${process.env.REACT_APP_API_URL}${message.imageUrl}`}
                        alt="Imagem enviada"
                        className="message-image"
                      />
                    )}
                    {hasContent && <p className="message-text">{message.content}</p>}
                    {message.edited && !isDeleted && (
                      <span className="edited-indicator" title={`Editada em ${formatMessageDate(message.editedAt)}`}>
                        Editada
                      </span>
                    )}
                  </>
                )}
              </div>
              <span className="message-time">
                {formatMessageDate(message.createdAt)}
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="chat-room">
      {/* Header */}
      <div className="chat-header">
        <button className="btn-back" onClick={onBack}>
          ‹
        </button>

        <div className="chat-header-user">
          <div className="chat-avatar-container">
            {selectedUser.avatar ? (
              <img
                src={`${process.env.REACT_APP_API_URL}${selectedUser.avatar}`}
                alt={selectedUser.name}
                className="avatar"
              />
            ) : (
              <div className="avatar">
                {selectedUser.name.charAt(0).toUpperCase()}
              </div>
            )}
            {selectedUser.isOnline && <span className="online-indicator"></span>}
          </div>

          <div className="chat-header-info">
            <h2 className="chat-user-name">{selectedUser.name}</h2>
            <p className="chat-user-status">
              {isTyping ? 'digitando...' : selectedUser.isOnline ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>

        <button
          className="btn-icon btn-clear-chat"
          onClick={handleClearConversation}
          title="Limpar conversa"
        >
          🗑️
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {loading ? (
          <div className="chat-loading">
            <div className="spinner"></div>
            <p>Carregando mensagens...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty">
            <p>Nenhuma mensagem ainda</p>
            <p className="text-sm text-secondary">Envie uma mensagem para iniciar a conversa</p>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map(renderMessage)}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <form className="chat-input" onSubmit={handleSendMessage}>
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleImageUpload}
          style={{ display: 'none' }}
        />

        <button
          type="button"
          className="btn-icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingImage}
          title="Enviar imagem"
        >
          {uploadingImage ? <span className="spinner"></span> : '📎'}
        </button>

        <input
          type="text"
          value={newMessage}
          onChange={handleInputChange}
          placeholder="Digite uma mensagem..."
          className="input chat-input-field"
          disabled={sending}
        />

        <button
          type="submit"
          className="btn-icon btn-send"
          disabled={!newMessage.trim() || sending}
          title="Enviar"
        >
          {sending ? <span className="spinner"></span> : '➤'}
        </button>
      </form>

      {/* Context Menu */}
      {messageMenuOpen && (
        <div
          ref={menuRef}
          className="message-menu"
          style={{
            position: 'fixed',
            top: `${messageMenuOpen.y}px`,
            left: `${messageMenuOpen.x}px`,
          }}
        >
          {messageMenuOpen.message.senderId === currentUser.id &&
            canEditOrDelete(messageMenuOpen.message) &&
            !messageMenuOpen.message.deletedForEveryone &&
            messageMenuOpen.message.content && (
              <div
                className="message-menu-item"
                onClick={() => handleEditMessage(messageMenuOpen.message)}
              >
                ✏️ Editar
              </div>
            )}

          {messageMenuOpen.message.senderId === currentUser.id &&
            canEditOrDelete(messageMenuOpen.message) &&
            !messageMenuOpen.message.deletedForEveryone && (
              <div
                className="message-menu-item"
                onClick={() => handleDeleteForEveryone(messageMenuOpen.messageId)}
              >
                🗑️ Excluir para todos
              </div>
            )}

          {!messageMenuOpen.message.deletedForEveryone && (
            <div
              className="message-menu-item"
              onClick={() => handleDeleteForMe(messageMenuOpen.messageId)}
            >
              🚫 Excluir para mim
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatRoom;
