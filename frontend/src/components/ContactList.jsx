import React, { useState, useEffect, useMemo } from 'react';
import { userService, chatService } from '../services/api';
import { onUserOnline, onUserOffline, onMessage } from '../services/socket';
import { getCurrentUser } from '../utils/auth';
import { requestNotificationPermission, showMessageNotification, playNotificationSound } from '../utils/notifications';
import './ContactList.css';

const ContactList = ({ onSelectUser }) => {
  const [contacts, setContacts] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({}); // { userId: count }
  const [lastMessages, setLastMessages] = useState({}); // { userId: { text, timestamp } }
  const [favorites, setFavorites] = useState([]); // [userId1, userId2, ...]
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const currentUser = getCurrentUser();

  useEffect(() => {
    fetchContacts();
    fetchUnreadCounts();
    loadFavorites();

    // Solicitar permissão para notificações
    requestNotificationPermission();

    // Listeners de socket para status online/offline
    const handleOnline = (data) => handleUserOnline(data);
    const handleOffline = (data) => handleUserOffline(data);
    const handleMessage = (message) => handleNewMessage(message);

    onUserOnline(handleOnline);
    onUserOffline(handleOffline);
    onMessage(handleMessage);

    return () => {
      // Cleanup listeners
      const socket = require('../services/socket').getSocket();
      if (socket) {
        socket.off('userOnline', handleOnline);
        socket.off('userOffline', handleOffline);
        socket.off('message', handleMessage);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await userService.getAllUsers();

      if (response.success) {
        setContacts(response.data.users);
      }
    } catch (error) {
      console.error('Erro ao buscar contatos:', error);
      setError('Erro ao carregar contatos');
    } finally {
      setLoading(false);
    }
  };

  const handleUserOnline = ({ userId, user }) => {
    setContacts((prevContacts) =>
      prevContacts.map((contact) =>
        contact.id === userId ? { ...contact, isOnline: true } : contact
      )
    );
  };

  const handleUserOffline = ({ userId, lastSeen }) => {
    setContacts((prevContacts) =>
      prevContacts.map((contact) =>
        contact.id === userId
          ? { ...contact, isOnline: false, lastSeen }
          : contact
      )
    );
  };

  const fetchUnreadCounts = async () => {
    try {
      const response = await chatService.getConversations();
      if (response.success) {
        const counts = {};
        response.data.conversations.forEach((conv) => {
          if (conv.unreadCount > 0) {
            counts[conv.user.id] = conv.unreadCount;
          }
        });
        setUnreadCounts(counts);
      }
    } catch (error) {
      console.error('Erro ao buscar mensagens não lidas:', error);
    }
  };

  const handleNewMessage = (message) => {
    console.log('📨 ContactList recebeu mensagem:', message);
    console.log('👤 Current user:', currentUser.id);

    const otherUserId = message.senderId === currentUser.id ? message.receiverId : message.senderId;
    const isReceived = message.receiverId === currentUser.id && message.senderId !== currentUser.id;

    console.log('🔄 Atualizando última mensagem para usuário:', otherUserId);

    // Atualizar última mensagem (para qualquer mensagem, enviada ou recebida)
    setLastMessages((prev) => {
      const newMessages = {
        ...prev,
        [otherUserId]: {
          text: message.content || '📷 Imagem',
          timestamp: message.createdAt
        }
      };
      console.log('📝 Novas últimas mensagens:', newMessages);
      return newMessages;
    });

    // Se a mensagem é para mim (sou o receiver) e não sou eu que enviei
    if (isReceived) {
      console.log('✅ Mensagem recebida de:', message.senderId);

      // Incrementar contador de não lidas do remetente
      setUnreadCounts((prev) => {
        const newCounts = {
          ...prev,
          [message.senderId]: (prev[message.senderId] || 0) + 1
        };
        console.log('🔢 Novos contadores:', newCounts);
        return newCounts;
      });

      // Encontrar o contato que enviou a mensagem
      const sender = contacts.find(c => c.id === message.senderId);
      console.log('👤 Sender encontrado:', sender);

      if (sender) {
        // Mostrar notificação do navegador
        const avatarUrl = sender.avatar
          ? `${process.env.REACT_APP_API_URL}${sender.avatar}`
          : null;

        showMessageNotification(sender.name, message, avatarUrl);

        // Reproduzir som
        playNotificationSound();
      }
    } else {
      console.log('ℹ️ Mensagem enviada ou não é para mim');
    }
  };

  const handleSelectContact = (contact) => {
    // Zerar contador de não lidas para este contato
    setUnreadCounts((prev) => {
      const newCounts = { ...prev };
      delete newCounts[contact.id];
      return newCounts;
    });

    // Chamar callback do pai
    onSelectUser(contact);
  };

  const loadFavorites = () => {
    try {
      const stored = localStorage.getItem(`favorites_${currentUser.id}`);
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Erro ao carregar favoritos:', error);
    }
  };

  const toggleFavorite = (contactId) => {
    setFavorites((prev) => {
      const newFavorites = prev.includes(contactId)
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId];

      // Salvar no localStorage
      localStorage.setItem(`favorites_${currentUser.id}`, JSON.stringify(newFavorites));
      return newFavorites;
    });
  };

  const filteredContacts = useMemo(() => {
    console.log('🔄 Recalculando lista de contatos...');
    console.log('📊 Dependências:', {
      contacts: contacts.length,
      searchTerm,
      favorites: favorites.length,
      lastMessages: Object.keys(lastMessages).length
    });

    const filtered = contacts.filter((contact) =>
      contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Separar favoritos e não-favoritos
    const favoriteContacts = filtered.filter(c => favorites.includes(c.id));
    const normalContacts = filtered.filter(c => !favorites.includes(c.id));

    // Ordenar não-favoritos por última mensagem (mais recente primeiro)
    normalContacts.sort((a, b) => {
      const aTime = lastMessages[a.id]?.timestamp ? new Date(lastMessages[a.id].timestamp) : new Date(0);
      const bTime = lastMessages[b.id]?.timestamp ? new Date(lastMessages[b.id].timestamp) : new Date(0);
      return bTime - aTime;
    });

    const result = [...favoriteContacts, ...normalContacts];
    console.log('✅ Lista recalculada. Ordem:', result.map(c => c.name));

    // Retornar favoritos primeiro, depois os ordenados por mensagem
    return result;
  }, [contacts, searchTerm, favorites, lastMessages]);

  if (loading) {
    return (
      <div className="contact-list-loading">
        <div className="spinner"></div>
        <p>Carregando contatos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="contact-list-error">
        <p>{error}</p>
        <button onClick={fetchContacts} className="btn btn-primary">
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="contact-list">
      <div className="contact-list-header">
        <h2>Contatos</h2>
        <p className="contact-count">{filteredContacts.length} contatos</p>
      </div>

      <div className="contact-search">
        <input
          type="text"
          placeholder="Buscar contatos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input"
        />
      </div>

      <div className="contact-list-content">
        {filteredContacts.length === 0 ? (
          <div className="no-contacts">
            <p>Nenhum contato encontrado</p>
          </div>
        ) : (
          <div className="contacts">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className={`contact-item ${favorites.includes(contact.id) ? 'contact-favorite' : ''}`}
              >
                <div
                  className="contact-clickable"
                  onClick={() => handleSelectContact(contact)}
                >
                  <div className="contact-avatar-container">
                    {contact.avatar ? (
                      <img
                        src={`${process.env.REACT_APP_API_URL}${contact.avatar}`}
                        alt={contact.name}
                        className="avatar"
                      />
                    ) : (
                      <div className="avatar">
                        {contact.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    {contact.isOnline && <span className="online-indicator"></span>}
                  </div>

                  <div className="contact-info">
                    <div className="contact-header">
                      <h3 className="contact-name">{contact.name}</h3>
                      {favorites.includes(contact.id) && (
                        <span className="favorite-icon" title="Favorito">⭐</span>
                      )}
                    </div>
                    {lastMessages[contact.id] ? (
                      <p className="contact-last-message">
                        {lastMessages[contact.id].text}
                      </p>
                    ) : (
                      <p className="contact-status">
                        {contact.isOnline ? 'Online' : 'Offline'}
                      </p>
                    )}
                  </div>

                  <div className="contact-actions">
                    {unreadCounts[contact.id] > 0 && (
                      <span className="unread-badge">
                        {unreadCounts[contact.id]}
                      </span>
                    )}
                    <span className="contact-arrow">›</span>
                  </div>
                </div>

                <button
                  className="btn-favorite"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(contact.id);
                  }}
                  title={favorites.includes(contact.id) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                >
                  {favorites.includes(contact.id) ? '⭐' : '☆'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactList;
