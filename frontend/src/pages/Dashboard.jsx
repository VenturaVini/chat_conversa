import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { getCurrentUser } from '../utils/auth';
import ContactList from '../components/ContactList';
import ChatRoom from '../components/ChatRoom';
import Settings from '../components/Settings';
import './Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('contacts'); // contacts, chat, settings
  const [selectedUser, setSelectedUser] = useState(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    // Verificar autenticação
    const user = getCurrentUser();
    if (!user) {
      navigate('/login');
      return;
    }

    setCurrentUser(user);

    // Conectar ao Socket.io
    connectSocket();

    // Buscar dados atualizados do usuário
    fetchUserData();

    // Cleanup ao desmontar
    return () => {
      disconnectSocket();
    };
  }, [navigate]);

  const fetchUserData = async () => {
    try {
      const response = await userService.getMe();
      if (response.success) {
        setCurrentUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error('Erro ao buscar dados do usuário:', error);
    }
  };

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setActiveTab('chat');
    setShowMobileMenu(false);
  };

  const handleBack = () => {
    setSelectedUser(null);
    setActiveTab('contacts');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setShowMobileMenu(false);
    if (tab !== 'chat') {
      setSelectedUser(null);
    }
  };

  const handleLogout = () => {
    // Desconectar socket
    disconnectSocket();

    // Limpar localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    // Redirecionar para login
    navigate('/login');
  };

  if (!currentUser) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Carregando...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <h1 className="header-title">VenturaChat</h1>
          <div className="header-user" style={{ position: 'relative' }}>
            <span className="user-name">{currentUser.name}</span>
            <div
              className="user-avatar-container"
              onClick={() => setShowUserMenu(!showUserMenu)}
              style={{ cursor: 'pointer' }}
            >
              {currentUser.avatar ? (
                <img
                  src={`${process.env.REACT_APP_API_URL}${currentUser.avatar}`}
                  alt={currentUser.name}
                  className="avatar"
                />
              ) : (
                <div className="avatar">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="online-indicator"></span>
            </div>

            {/* Menu Dropdown */}
            {showUserMenu && (
              <div className="user-menu-dropdown">
                <div
                  className="user-menu-item"
                  onClick={() => {
                    setShowUserMenu(false);
                    handleTabChange('settings');
                  }}
                >
                  ⚙️ Configurações
                </div>
                <div
                  className="user-menu-item user-menu-logout"
                  onClick={handleLogout}
                >
                  🚪 Sair
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="dashboard-content">
        {/* Sidebar - Desktop */}
        <aside className={`dashboard-sidebar ${showMobileMenu ? 'show' : ''}`}>
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === 'contacts' ? 'active' : ''}`}
              onClick={() => handleTabChange('contacts')}
            >
              <span className="nav-icon">👥</span>
              <span className="nav-label">Contatos</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => handleTabChange('settings')}
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-label">Configurações</span>
            </button>
          </nav>
        </aside>

        {/* Main Area */}
        <main className="dashboard-main">
          {/* ContactList sempre montado - apenas oculto visualmente */}
          <div style={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            visibility: activeTab === 'contacts' && !selectedUser ? 'visible' : 'hidden',
            height: activeTab === 'contacts' && !selectedUser ? 'auto' : '0',
            overflow: 'hidden',
            position: activeTab === 'contacts' && !selectedUser ? 'relative' : 'absolute'
          }}>
            <ContactList onSelectUser={handleSelectUser} />
          </div>

          {activeTab === 'chat' && selectedUser && (
            <ChatRoom
              selectedUser={selectedUser}
              currentUser={currentUser}
              onBack={handleBack}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              currentUser={currentUser}
              onUpdateUser={setCurrentUser}
            />
          )}

          {!selectedUser && activeTab === 'chat' && (
            <div className="no-chat-selected">
              <p>Selecione um contato para iniciar uma conversa</p>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Menu Toggle */}
      <button
        className="mobile-menu-toggle"
        onClick={() => setShowMobileMenu(!showMobileMenu)}
      >
        {showMobileMenu ? '✕' : '☰'}
      </button>
    </div>
  );
};

export default Dashboard;
