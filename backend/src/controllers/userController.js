const { User } = require('../models');
const { Op } = require('sequelize');

/**
 * Listar todos os usuários (contatos)
 * GET /api/users
 */
const getAllUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // Buscar todos os usuários exceto o atual
    const users = await User.findAll({
      where: {
        id: {
          [Op.ne]: currentUserId
        }
      },
      attributes: ['id', 'name', 'email', 'avatar', 'isOnline', 'lastSeen', 'createdAt'],
      order: [['name', 'ASC']]
    });

    res.status(200).json({
      success: true,
      data: {
        users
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
 * Obter dados do usuário logado
 * GET /api/users/me
 */
const getMe = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: req.user.toJSON()
      }
    });
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuário'
    });
  }
};

/**
 * Atualizar perfil do usuário logado
 * PUT /api/users/me
 */
const updateMe = async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user.id;

    // Campos permitidos para atualização
    const updateData = {};
    if (name) updateData.name = name;

    // Atualizar usuário
    await User.update(updateData, {
      where: { id: userId }
    });

    // Buscar usuário atualizado
    const updatedUser = await User.findByPk(userId);

    res.status(200).json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      data: {
        user: updatedUser.toJSON()
      }
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar perfil',
      error: error.message
    });
  }
};

/**
 * Upload de avatar
 * POST /api/users/me/avatar
 */
const uploadAvatar = async (req, res) => {
  try {
    const userId = req.user.id;

    // Verificar se arquivo foi enviado
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo enviado'
      });
    }

    // Caminho do arquivo
    const avatarUrl = `/uploads/${req.file.filename}`;

    // Atualizar usuário
    await User.update(
      { avatar: avatarUrl },
      { where: { id: userId } }
    );

    // Buscar usuário atualizado
    const updatedUser = await User.findByPk(userId);

    res.status(200).json({
      success: true,
      message: 'Avatar atualizado com sucesso',
      data: {
        user: updatedUser.toJSON()
      }
    });
  } catch (error) {
    console.error('Erro ao fazer upload de avatar:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao fazer upload de avatar',
      error: error.message
    });
  }
};

/**
 * Buscar usuário por ID
 * GET /api/users/:id
 */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: ['id', 'name', 'email', 'avatar', 'isOnline', 'lastSeen', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuário',
      error: error.message
    });
  }
};

/**
 * Alterar senha do usuário logado
 * PUT /api/users/change-password
 */
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Validar campos obrigatórios
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Senha atual e nova senha são obrigatórias'
      });
    }

    // Validar tamanho da nova senha
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'A nova senha deve ter no mínimo 6 caracteres'
      });
    }

    // Buscar usuário com senha (não está nos atributos padrão)
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Verificar senha atual
    const isValidPassword = await user.validatePassword(currentPassword);
    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        message: 'Senha atual incorreta'
      });
    }

    // Atualizar senha (será hasheada pelo beforeUpdate hook do modelo)
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Senha alterada com sucesso'
    });
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao alterar senha',
      error: error.message
    });
  }
};

module.exports = {
  getAllUsers,
  getMe,
  updateMe,
  uploadAvatar,
  getUserById,
  changePassword
};
