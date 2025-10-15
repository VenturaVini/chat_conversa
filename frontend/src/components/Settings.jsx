import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService, authService } from '../services/api';
import './Settings.css';

const Settings = ({ currentUser, onUpdateUser }) => {
  const navigate = useNavigate();
  const [name, setName] = useState(currentUser.name);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSectionOpen, setPasswordSectionOpen] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const fileInputRef = useRef(null);

  const handleUpdateName = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Nome não pode ser vazio' });
      return;
    }

    try {
      setSaving(true);
      setMessage({ type: '', text: '' });

      const response = await userService.updateMe({ name: name.trim() });

      if (response.success) {
        onUpdateUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        setMessage({ type: 'success', text: 'Nome atualizado com sucesso!' });
      }
    } catch (error) {
      console.error('Erro ao atualizar nome:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Erro ao atualizar nome'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Por favor, selecione apenas imagens' });
      return;
    }

    // Validar tamanho (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'A imagem deve ter no máximo 5MB' });
      return;
    }

    try {
      setUploading(true);
      setMessage({ type: '', text: '' });

      const response = await userService.uploadAvatar(file);

      if (response.success) {
        onUpdateUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        setMessage({ type: 'success', text: 'Foto atualizada com sucesso!' });
      }
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Erro ao fazer upload da foto'
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    // Validações
    if (!passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Preencha todos os campos' });
      return;
    }

    if (passwords.newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'A nova senha deve ter no mínimo 6 caracteres' });
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'As senhas não coincidem' });
      return;
    }

    try {
      setChangingPassword(true);
      setPasswordMessage({ type: '', text: '' });

      const response = await userService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });

      if (response.success) {
        setPasswordMessage({ type: 'success', text: 'Senha alterada com sucesso!' });
        setPasswords({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
      }
    } catch (error) {
      console.error('Erro ao trocar senha:', error);
      setPasswordMessage({
        type: 'error',
        text: error.response?.data?.message || 'Erro ao trocar senha'
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Tem certeza que deseja sair?')) {
      authService.logout();
      navigate('/login');
    }
  };

  return (
    <div className="settings">
      <div className="settings-header">
        <h2>Configurações</h2>
      </div>

      <div className="settings-content">
        {message.text && (
          <div className={`alert alert-${message.type}`}>
            {message.text}
          </div>
        )}

        {/* Foto de Perfil */}
        <div className="settings-section card">
          <h3 className="section-title">Foto de Perfil</h3>

          <div className="avatar-section">
            <div className="avatar-preview">
              {currentUser.avatar ? (
                <img
                  src={`${process.env.REACT_APP_API_URL}${currentUser.avatar}`}
                  alt={currentUser.name}
                  className="avatar avatar-lg"
                />
              ) : (
                <div className="avatar avatar-lg">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="avatar-actions">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn btn-primary"
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <span className="spinner"></span>
                    Enviando...
                  </>
                ) : (
                  'Alterar Foto'
                )}
              </button>
              <p className="help-text">PNG, JPG, GIF ou WebP (máx. 5MB)</p>
            </div>
          </div>
        </div>

        {/* Informações Pessoais */}
        <div className="settings-section card">
          <h3 className="section-title">Informações Pessoais</h3>

          <form onSubmit={handleUpdateName}>
            <div className="form-group">
              <label className="label">Nome</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Seu nome"
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Email</label>
              <input
                type="email"
                value={currentUser.email}
                className="input"
                disabled
              />
              <p className="help-text">O email não pode ser alterado</p>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || name === currentUser.name}
            >
              {saving ? (
                <>
                  <span className="spinner"></span>
                  Salvando...
                </>
              ) : (
                'Salvar Alterações'
              )}
            </button>
          </form>
        </div>

        {/* Trocar Senha - Accordion */}
        <div className="settings-section card">
          <div
            className="accordion-header"
            onClick={() => setPasswordSectionOpen(!passwordSectionOpen)}
          >
            <h3 className="section-title">Trocar Senha</h3>
            <span className={`accordion-icon ${passwordSectionOpen ? 'open' : ''}`}>
              ▼
            </span>
          </div>

          {passwordSectionOpen && (
            <div className="accordion-content">
              {passwordMessage.text && (
                <div className={`alert alert-${passwordMessage.type}`}>
                  {passwordMessage.text}
                </div>
              )}

              <form onSubmit={handleChangePassword}>
                <div className="form-group">
                  <label className="label">Senha Atual</label>
                  <input
                    type="password"
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                    className="input"
                    placeholder="Digite sua senha atual"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="label">Nova Senha</label>
                  <input
                    type="password"
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    className="input"
                    placeholder="Digite a nova senha (mín. 6 caracteres)"
                    required
                    minLength={6}
                  />
                </div>

                <div className="form-group">
                  <label className="label">Confirmar Nova Senha</label>
                  <input
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    className="input"
                    placeholder="Digite a nova senha novamente"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={changingPassword}
                >
                  {changingPassword ? (
                    <>
                      <span className="spinner"></span>
                      Alterando...
                    </>
                  ) : (
                    'Alterar Senha'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Conta */}
        <div className="settings-section card">
          <h3 className="section-title">Conta</h3>

          <button onClick={handleLogout} className="btn btn-secondary">
            Sair
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
