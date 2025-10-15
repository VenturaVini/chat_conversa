require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

// Importar configuração do banco
const { testConnection, syncDatabase } = require('./config/database');

// Importar rotas
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const chatRoutes = require('./routes/chat.routes');
const adminRoutes = require('./routes/admin.routes');

// Importar socket handlers
const { setupSocketHandlers } = require('./sockets/chatSocket');

/**
 * Inicializar Express
 */
const app = express();
const server = http.createServer(app);

/**
 * Configurar Socket.io com CORS
 */
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

/**
 * Middlewares
 */
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

/**
 * Rota de health check
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'VenturaChat API está rodando!',
    timestamp: new Date().toISOString()
  });
});

/**
 * Rotas da API
 */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/admin', adminRoutes);

/**
 * Rota 404
 */
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada'
  });
});

/**
 * Middleware de tratamento de erros
 */
app.use((err, req, res, next) => {
  console.error('Erro:', err);

  // Erro do Multer (upload)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Arquivo muito grande. Tamanho máximo: 5MB'
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Erro no upload do arquivo',
      error: err.message
    });
  }

  // Outros erros
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Erro interno do servidor'
  });
});

/**
 * Configurar handlers do Socket.io
 */
setupSocketHandlers(io);

/**
 * Inicializar servidor
 */
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Testar conexão com o banco
    console.log('🔄 Conectando ao banco de dados...');
    const isConnected = await testConnection();

    if (!isConnected) {
      console.error('❌ Não foi possível conectar ao banco de dados');
      process.exit(1);
    }

    // Sincronizar banco de dados
    console.log('🔄 Sincronizando banco de dados...');
    await syncDatabase();

    // Iniciar servidor
    server.listen(PORT, () => {
      console.log('');
      console.log('═══════════════════════════════════════════');
      console.log('🚀 VenturaChat Backend está rodando!');
      console.log('═══════════════════════════════════════════');
      console.log(`📡 Servidor HTTP: http://localhost:${PORT}`);
      console.log(`🔌 Socket.io: ws://localhost:${PORT}`);
      console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📊 Banco de dados: ${process.env.DB_NAME}`);
      console.log('═══════════════════════════════════════════');
      console.log('');
    });
  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    process.exit(1);
  }
};

// Iniciar servidor
startServer();

// Tratamento de erros não capturados
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled Rejection:', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

module.exports = { app, server, io };
