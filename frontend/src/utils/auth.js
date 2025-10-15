/**
 * Utilitários de autenticação
 */

/**
 * Verificar se usuário está autenticado
 */
export const isAuthenticated = () => {
  const token = localStorage.getItem('token');
  return !!token;
};

/**
 * Obter usuário do localStorage
 */
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch (error) {
      console.error('Erro ao parsear usuário:', error);
      return null;
    }
  }
  return null;
};

/**
 * Obter token do localStorage
 */
export const getToken = () => {
  return localStorage.getItem('token');
};

/**
 * Salvar usuário no localStorage
 */
export const saveUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

/**
 * Remover dados de autenticação
 */
export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export default {
  isAuthenticated,
  getCurrentUser,
  getToken,
  saveUser,
  clearAuth
};
