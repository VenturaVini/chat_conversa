/**
 * Migration para adicionar campo isAdmin na tabela users
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('users', 'isAdmin', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: false
    });

    console.log('✅ Campo isAdmin adicionado à tabela users');
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('users', 'isAdmin');
    console.log('❌ Campo isAdmin removido da tabela users');
  }
};
