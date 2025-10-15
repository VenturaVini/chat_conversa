const { Sequelize } = require('sequelize');

/**
 * Configuração da conexão com o banco de dados PostgreSQL
 */
const sequelize = new Sequelize({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'venturachat',
  username: process.env.DB_USER || 'venturachat',
  password: process.env.DB_PASSWORD || 'venturachat123',
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

/**
 * Testa a conexão com o banco de dados
 */
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexão com o banco de dados estabelecida com sucesso!');
    return true;
  } catch (error) {
    console.error('❌ Erro ao conectar no banco de dados:', error.message);
    return false;
  }
};

/**
 * Sincroniza os models com o banco de dados
 */
const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: true });
    console.log('✅ Banco de dados sincronizado!');
  } catch (error) {
    console.error('❌ Erro ao sincronizar banco de dados:', error.message);
  }
};

module.exports = {
  sequelize,
  testConnection,
  syncDatabase
};
