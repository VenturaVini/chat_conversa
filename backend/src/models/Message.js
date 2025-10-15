const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Model de Mensagem
 * Representa uma mensagem trocada entre dois usuários
 */
const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      customValidator(value) {
        // Mensagem deve ter conteúdo OU imagem (exceto se for deletada para todos)
        if (!value && !this.imageUrl && !this.deletedForEveryone) {
          throw new Error('Mensagem deve ter conteúdo ou imagem');
        }
      }
    }
  },
  imageUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  receiverId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  read: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  readAt: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null
  },
  edited: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  editedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null
  },
  deletedForEveryone: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  deletedForSender: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  deletedForReceiver: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'messages',
  timestamps: true,
  indexes: [
    {
      fields: ['senderId', 'receiverId']
    },
    {
      fields: ['createdAt']
    }
  ]
});

module.exports = Message;
