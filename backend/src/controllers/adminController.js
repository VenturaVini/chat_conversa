const { User, Message } = require('../models');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');

/**
 * Obter estatísticas gerais do sistema
 * GET /api/admin/stats
 */
const getStats = async (req, res) => {
  try {
    // Total de usuários
    const totalUsers = await User.count();

    // Usuários online
    const onlineUsers = await User.count({
      where: { isOnline: true }
    });

    // Total de mensagens
    const totalMessages = await Message.count();

    // Mensagens hoje
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const messagesToday = await Message.count({
      where: {
        createdAt: {
          [Op.gte]: today
        }
      }
    });

    // Usuários criados nos últimos 7 dias
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const newUsersThisWeek = await User.count({
      where: {
        createdAt: {
          [Op.gte]: weekAgo
        }
      }
    });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        onlineUsers,
        totalMessages,
        messagesToday,
        newUsersThisWeek
      }
    });
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar estatísticas',
      error: error.message
    });
  }
};

/**
 * Listar todos os usuários (incluindo admins)
 * GET /api/admin/users
 */
const getAllUsers = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;

    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: ['id', 'name', 'email', 'avatar', 'isOnline', 'lastSeen', 'isAdmin', 'createdAt', 'updatedAt'],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.status(200).json({
      success: true,
      data: {
        users: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuários',
      error: error.message
    });
  }
};

/**
 * Criar novo usuário (admin pode criar com senha padrão)
 * POST /api/admin/users
 */
const createUser = async (req, res) => {
  try {
    const { name, email, password, isAdmin = false } = req.body;

    // Validar campos obrigatórios
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nome, email e senha são obrigatórios'
      });
    }

    // Verificar se email já existe
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Este email já está cadastrado'
      });
    }

    // Criar usuário
    const user = await User.create({
      name,
      email,
      password,
      isAdmin
    });

    res.status(201).json({
      success: true,
      message: 'Usuário criado com sucesso',
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar usuário',
      error: error.message
    });
  }
};

/**
 * Atualizar usuário
 * PUT /api/admin/users/:id
 */
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, isAdmin } = req.body;

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Atualizar campos
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) {
      // Verificar se email já existe em outro usuário
      const existingUser = await User.findOne({
        where: {
          email,
          id: { [Op.ne]: id }
        }
      });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Este email já está cadastrado'
        });
      }
      updateData.email = email;
    }
    if (password !== undefined && password.trim() !== '') {
      updateData.password = password;
    }
    if (isAdmin !== undefined) updateData.isAdmin = isAdmin;

    await user.update(updateData);

    res.status(200).json({
      success: true,
      message: 'Usuário atualizado com sucesso',
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar usuário',
      error: error.message
    });
  }
};

/**
 * Deletar usuário
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Não permitir admin deletar a si mesmo
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Você não pode deletar sua própria conta'
      });
    }

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Deletar mensagens do usuário
    await Message.destroy({
      where: {
        [Op.or]: [
          { senderId: id },
          { receiverId: id }
        ]
      }
    });

    // Deletar usuário
    await user.destroy();

    res.status(200).json({
      success: true,
      message: 'Usuário deletado com sucesso'
    });
  } catch (error) {
    console.error('Erro ao deletar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao deletar usuário',
      error: error.message
    });
  }
};

/**
 * Resetar senha de um usuário
 * POST /api/admin/users/:id/reset-password
 */
const resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nova senha deve ter no mínimo 6 caracteres'
      });
    }

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Senha resetada com sucesso'
    });
  } catch (error) {
    console.error('Erro ao resetar senha:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao resetar senha',
      error: error.message
    });
  }
};

module.exports = {
  getStats,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword
};
