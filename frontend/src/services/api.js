import axios from 'axios';

/**
 * Instância do Axios configurada para a API
 */
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Interceptor para adicionar token JWT às requisições
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Interceptor para tratamento de erros
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Token expirado ou inválido
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Serviços de autenticação
 */
export const authService = {
  register: async (name, email, password) => {
    const response = await api.post('/api/auth/register', { name, email, password });
    return response.data;
  },

  login: async (email, password) => {
    const response = await api.post('/api/auth/login', { email, password });
    if (response.data.success) {
      localStorage.setItem('token', response.data.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    return response.data;
  },

  verifyToken: async () => {
    const response = await api.get('/api/auth/verify');
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  },

  checkEmail: async (email) => {
    const response = await api.get(`/api/auth/check-email?email=${encodeURIComponent(email)}`);
    return response.data;
  }
};

/**
 * Serviços de usuários
 */
export const userService = {
  getAllUsers: async () => {
    const response = await api.get('/api/users');
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/api/users/me');
    return response.data;
  },

  updateMe: async (data) => {
    const response = await api.put('/api/users/me', data);
    return response.data;
  },

  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await api.post('/api/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  getUserById: async (userId) => {
    const response = await api.get(`/api/users/${userId}`);
    return response.data;
  },

  changePassword: async (data) => {
    const response = await api.put('/api/users/change-password', data);
    return response.data;
  }
};

/**
 * Serviços de chat
 */
export const chatService = {
  getConversations: async () => {
    const response = await api.get('/api/chats');
    return response.data;
  },

  getMessages: async (userId, limit = 50, offset = 0) => {
    const response = await api.get(`/api/chats/${userId}/messages`, {
      params: { limit, offset }
    });
    return response.data;
  },

  markAsRead: async (userId) => {
    const response = await api.put(`/api/chats/${userId}/read`);
    return response.data;
  },

  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/api/chats/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  editMessage: async (messageId, content) => {
    const response = await api.put(`/api/chats/messages/${messageId}`, { content });
    return response.data;
  },

  deleteMessageForEveryone: async (messageId) => {
    const response = await api.delete(`/api/chats/messages/${messageId}/everyone`);
    return response.data;
  },

  deleteMessageForMe: async (messageId) => {
    const response = await api.delete(`/api/chats/messages/${messageId}/me`);
    return response.data;
  },

  clearConversation: async (userId) => {
    const response = await api.delete(`/api/chats/${userId}/clear`);
    return response.data;
  }
};

/**
 * Serviços de administração
 */
export const adminService = {
  getStats: async () => {
    const response = await api.get('/api/admin/stats');
    return response.data;
  },

  getAllUsers: async (params = {}) => {
    const response = await api.get('/api/admin/users', { params });
    return response.data;
  },

  createUser: async (userData) => {
    const response = await api.post('/api/admin/users', userData);
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await api.put(`/api/admin/users/${userId}`, userData);
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/api/admin/users/${userId}`);
    return response.data;
  },

  resetPassword: async (userId, newPassword) => {
    const response = await api.post(`/api/admin/users/${userId}/reset-password`, { newPassword });
    return response.data;
  }
};

export default api;
