const User = require('./User');
const Message = require('./Message');

/**
 * Definição dos relacionamentos entre os models
 */

// Um usuário pode enviar muitas mensagens
User.hasMany(Message, {
  foreignKey: 'senderId',
  as: 'sentMessages'
});

// Um usuário pode receber muitas mensagens
User.hasMany(Message, {
  foreignKey: 'receiverId',
  as: 'receivedMessages'
});

// Uma mensagem pertence a um remetente
Message.belongsTo(User, {
  foreignKey: 'senderId',
  as: 'sender'
});

// Uma mensagem pertence a um destinatário
Message.belongsTo(User, {
  foreignKey: 'receiverId',
  as: 'receiver'
});

module.exports = {
  User,
  Message
};
