import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';
import './LoginPage.css';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [loading, setLoading] = useState(false);

  // Verificar email em tempo real
  useEffect(() => {
    const checkEmail = async () => {
      if (!formData.email || formData.email.length < 3) {
        setEmailError('');
        return;
      }

      // Validar formato de email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setEmailError('');
        return;
      }

      setCheckingEmail(true);
      try {
        const response = await authService.checkEmail(formData.email);
        if (response.data.exists) {
          setEmailError('Este email já está cadastrado');
        } else {
          setEmailError('');
        }
      } catch (error) {
        console.error('Erro ao verificar email:', error);
      } finally {
        setCheckingEmail(false);
      }
    };

    // Debounce - esperar 500ms após o usuário parar de digitar
    const timeoutId = setTimeout(() => {
      checkEmail();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.email]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Verificar se email já existe
    if (emailError) {
      setError(emailError);
      return;
    }

    // Validações
    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    if (formData.password.length < 6) {
      setError('A senha deve ter no mínimo 6 caracteres');
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register(
        formData.name,
        formData.email,
        formData.password
      );

      if (response.success) {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Erro ao cadastrar:', error);
      setError(error.response?.data?.message || 'Erro ao cadastrar usuário');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card card">
          <div className="login-header">
            <h1 className="login-title">Cadastre-se</h1>
            <p className="login-subtitle">Crie sua conta no VenturaChat</p>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label className="label">Nome</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="input"
                placeholder="Digite seu nome"
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="label">Email</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`input ${emailError ? 'input-error' : ''}`}
                  placeholder="Digite seu email"
                  required
                />
                {checkingEmail && (
                  <span style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '12px',
                    color: 'var(--text-secondary)'
                  }}>
                    Verificando...
                  </span>
                )}
              </div>
              {emailError && (
                <p style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  color: '#ef4444'
                }}>
                  {emailError}
                </p>
              )}
              {!emailError && formData.email && !checkingEmail && formData.email.includes('@') && (
                <p style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  color: '#10b981'
                }}>
                  ✓ Email disponível
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="label">Senha</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="input"
                placeholder="Digite sua senha"
                required
                minLength={6}
              />
            </div>

            <div className="form-group">
              <label className="label">Confirmar Senha</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input"
                placeholder="Confirme sua senha"
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Cadastrando...
                </>
              ) : (
                'Cadastrar'
              )}
            </button>
          </form>

          <div className="login-footer">
            <p>
              Já tem uma conta?{' '}
              <Link to="/login" className="link">
                Entrar
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
