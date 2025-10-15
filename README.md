# 💬 VenturaChat

Sistema de chat em tempo real inspirado no WhatsApp, com suporte a mensagens de texto, imagens, edição/exclusão de mensagens, favoritos e painel administrativo.

## 🚀 Início Rápido

```bash
# Clonar e acessar pasta
git clone <seu-repositorio>
cd chat_conversa

# Subir com Docker
docker-compose up --build

# Acessar
# Frontend: http://localhost:5702
# Backend: http://localhost:5701
```

## ✨ Funcionalidades

### 👤 Autenticação
- ✅ Cadastro com validação de email em tempo real
- ✅ Login com JWT
- ✅ Proteção de rotas
- ✅ Troca de senha (accordion)

### 💬 Chat em Tempo Real
- ✅ Mensagens de texto e imagens
- ✅ Editar mensagens (até 10 min)
- ✅ Deletar mensagens para todos/para mim (até 10 min)
- ✅ Indicador "Mensagem Apagada"
- ✅ Histórico completo de conversas
- ✅ Scroll automático para última mensagem

### 📱 Contatos
- ✅ Lista de contatos com busca
- ✅ **Favoritos** ⭐ (fixar contatos no topo)
- ✅ Contador de mensagens não lidas
- ✅ Última mensagem exibida
- ✅ Contatos sobem para topo ao receber mensagem
- ✅ Status online/offline

### 🔔 Notificações
- ✅ Notificações do navegador (tipo WhatsApp Web)
- ✅ Som de notificação
- ✅ Somente quando janela não está em foco

### ⚙️ Configurações
- ✅ Editar nome
- ✅ Upload de foto de perfil
- ✅ Trocar senha (com verificação)
- ✅ Menu dropdown com logout

### 👑 Painel Admin
- ✅ Estatísticas do sistema
- ✅ Gerenciar usuários (CRUD completo)
- ✅ Resetar senhas
- ✅ Promover/rebaixar admins
- ✅ Busca e paginação

---

## 🛠️ Tecnologias

**Backend:**
- Node.js + Express
- Socket.io (tempo real)
- PostgreSQL + Sequelize
- JWT + Bcrypt
- Multer (uploads)

**Frontend:**
- React 18
- Socket.io Client
- Axios
- CSS Modules

**Infraestrutura:**
- Docker + Docker Compose
- Portas: 5701 (backend), 5702 (frontend), 5703 (postgres)

---

## 📚 Documentação

### Arquivos Importantes

1. **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - Todos os endpoints da API
2. **[CORRECOES_TEMPO_REAL_E_ACCORDION.md](CORRECOES_TEMPO_REAL_E_ACCORDION.md)** - Como funciona o tempo real e accordion
3. **[PAINEL_ADMIN_IMPLEMENTADO.md](PAINEL_ADMIN_IMPLEMENTADO.md)** - Guia completo do painel admin

---

## 🔧 Configuração

### Criar Primeiro Admin

```bash
# Acessar PostgreSQL
docker exec -it chat_conversa-database-1 psql -U postgres -d venturachat_db

# Adicionar coluna isAdmin (se não existir)
ALTER TABLE users ADD COLUMN "isAdmin" BOOLEAN DEFAULT false NOT NULL;

# Promover usuário a admin
UPDATE users SET "isAdmin" = true WHERE email = 'seu-email@example.com';

# Verificar
SELECT name, email, "isAdmin" FROM users;

# Sair
\q
```

---

## 📡 API Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Cadastrar usuário |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/verify` | Verificar token |
| GET | `/api/auth/check-email` | Verificar se email existe |

### Usuários
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/users` | Listar contatos |
| GET | `/api/users/me` | Dados do usuário logado |
| PUT | `/api/users/me` | Atualizar perfil |
| PUT | `/api/users/change-password` | Trocar senha |
| POST | `/api/users/me/avatar` | Upload de avatar |

### Chat
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/chats/:userId/messages` | Histórico de mensagens |
| PUT | `/api/chats/messages/:id` | Editar mensagem |
| DELETE | `/api/chats/messages/:id/everyone` | Deletar para todos |
| DELETE | `/api/chats/messages/:id/me` | Deletar para mim |
| POST | `/api/chats/upload` | Upload de imagem |

### Admin (requer `isAdmin: true`)
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/admin/stats` | Estatísticas |
| GET | `/api/admin/users` | Listar usuários |
| POST | `/api/admin/users` | Criar usuário |
| PUT | `/api/admin/users/:id` | Atualizar usuário |
| DELETE | `/api/admin/users/:id` | Deletar usuário |
| POST | `/api/admin/users/:id/reset-password` | Resetar senha |

---

## 🔌 Eventos Socket.io

### Cliente → Servidor
- `join` - Entrar em sala de chat
- `leave` - Sair de sala
- `message` - Enviar mensagem texto
- `imageMessage` - Enviar imagem
- `editMessage` - Editar mensagem
- `deleteMessageForEveryone` - Deletar para todos
- `deleteMessageForMe` - Deletar para mim
- `typing` - Indicar digitação
- `markAsRead` - Marcar como lida

### Servidor → Cliente
- `message` - Nova mensagem
- `messageEdited` - Mensagem editada
- `messageDeletedForEveryone` - Mensagem deletada
- `typing` - Indicador de digitação
- `userOnline` - Usuário online
- `userOffline` - Usuário offline
- `messagesRead` - Mensagens lidas

---

## 🐳 Comandos Docker

```bash
# Subir containers
docker-compose up -d

# Ver logs
docker-compose logs -f

# Parar containers
docker-compose down

# Reconstruir
docker-compose up --build

# Limpar tudo (apaga banco)
docker-compose down -v

# Acessar bash do container
docker-compose exec backend sh
docker-compose exec frontend sh
```

---

## 📊 Estrutura do Banco

### Users
```sql
id          UUID PRIMARY KEY
name        VARCHAR(100)
email       VARCHAR(255) UNIQUE
password    VARCHAR(255) -- bcrypt hash
avatar      VARCHAR(255)
isOnline    BOOLEAN DEFAULT false
lastSeen    TIMESTAMP
isAdmin     BOOLEAN DEFAULT false
createdAt   TIMESTAMP
updatedAt   TIMESTAMP
```

### Messages
```sql
id                      UUID PRIMARY KEY
content                 TEXT
imageUrl                VARCHAR(255)
senderId                UUID → users(id)
receiverId              UUID → users(id)
read                    BOOLEAN DEFAULT false
readAt                  TIMESTAMP
edited                  BOOLEAN DEFAULT false
editedAt                TIMESTAMP
deletedForEveryone      BOOLEAN DEFAULT false
deletedForSender        BOOLEAN DEFAULT false
deletedForReceiver      BOOLEAN DEFAULT false
createdAt               TIMESTAMP
updatedAt               TIMESTAMP
```

---

## 🎯 Recursos Especiais

### 1. Validação de Email em Tempo Real
- Verifica se email já existe enquanto usuário digita
- Debounce de 500ms
- Feedback visual instantâneo (verde/vermelho)

### 2. Sistema de Favoritos
- Marcar contatos como favoritos (⭐)
- Favoritos fixados no topo da lista
- Persistido no localStorage

### 3. Tempo Real 100% Funcional
- Mensagens aparecem instantaneamente
- Contador de não lidas atualiza em tempo real
- Contatos sobem para topo automaticamente
- Emissão dupla (sala + socket direto)

### 4. Notificações Inteligentes
- Somente quando janela não está em foco
- Som customizado (Web Audio API)
- Avatar do remetente na notificação

### 5. Accordion de Troca de Senha
- Interface limpa que abre/fecha
- Animação suave
- Validação completa

---

## 🧪 Testando

### Teste 1: Email Duplicado
1. Acesse `/register`
2. Digite email existente → Erro vermelho
3. Digite email novo → Sucesso verde

### Teste 2: Tempo Real
1. Abra 2 navegadores
2. Login com usuários diferentes
3. Envie mensagem de um
4. Veja aparecer instantaneamente no outro (sem F5)

### Teste 3: Favoritos
1. Click na estrela ☆ ao lado do contato
2. Contato sobe para o topo com ⭐
3. Recarregue a página → Favorito persiste

### Teste 4: Admin API
```bash
# Login como admin
curl -X POST http://localhost:5701/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"senha123"}'

# Estatísticas
curl http://localhost:5701/api/admin/stats \
  -H "Authorization: Bearer SEU_TOKEN"
```

---

## 🚀 Próximas Melhorias

- [ ] Interface visual do AdminPanel
- [ ] Grupos de chat
- [ ] Chamadas de voz/vídeo
- [ ] Busca de mensagens
- [ ] Backup de conversas
- [ ] Criptografia E2E
- [ ] Status (stories)
- [ ] Emojis e GIFs

---

## 📝 Licença

MIT

---

## 👨‍💻 Desenvolvido por

Vinicius Ventura
