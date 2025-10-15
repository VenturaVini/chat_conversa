# 🔐 Painel de Administração - VenturaChat

## ✅ O que foi Implementado

### 1. **Backend Completo**

#### Modelo User atualizado
- ✅ Campo `isAdmin` (BOOLEAN, default: false)
- ✅ Migration criada para adicionar o campo

#### Middleware de Autenticação
- ✅ `authenticateJWT` - Verifica token
- ✅ `isAdmin` - Verifica se usuário é admin (403 se não for)

#### Rotas de Admin (`/api/admin/*`)
Todas as rotas requerem `authenticateJWT` + `isAdmin`:

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/admin/stats` | Estatísticas do sistema |
| GET | `/api/admin/users` | Listar usuários (paginado) |
| POST | `/api/admin/users` | Criar novo usuário |
| PUT | `/api/admin/users/:id` | Atualizar usuário |
| DELETE | `/api/admin/users/:id` | Deletar usuário |
| POST | `/api/admin/users/:id/reset-password` | Resetar senha |

#### Estatísticas Disponíveis
```javascript
{
  totalUsers: 10,           // Total de usuários
  onlineUsers: 3,           // Usuários online agora
  totalMessages: 1523,      // Total de mensagens
  messagesToday: 45,        // Mensagens enviadas hoje
  newUsersThisWeek: 2       // Novos usuários nos últimos 7 dias
}
```

---

### 2. **Validação de Email em Tempo Real**

#### Nova Rota
- `GET /api/auth/check-email?email=teste@email.com`

#### Funcionamento no Register
1. **Usuário digita email** → Espera 500ms (debounce)
2. **Chama API** → Verifica se email existe
3. **Feedback visual:**
   - ⏳ "Verificando..." (enquanto checa)
   - ❌ "Este email já está cadastrado" (vermelho, borda vermelha)
   - ✅ "Email disponível" (verde)

#### Prevenções
- ✅ Não envia formulário se email já existe
- ✅ Valida formato de email antes de checar
- ✅ Debounce para evitar chamadas excessivas

---

## 📁 Arquivos Criados/Modificados

### Backend

1. **models/User.js** - Adicionado campo `isAdmin`
2. **migrations/add-isAdmin-field.js** - Migration para adicionar campo
3. **middleware/auth.js** - Adicionado middleware `isAdmin`
4. **controllers/adminController.js** - Novo controller com 6 funções
5. **routes/admin.routes.js** - Novas rotas de admin
6. **controllers/authController.js** - Adicionada função `checkEmail`
7. **routes/auth.routes.js** - Adicionada rota `/check-email`
8. **app.js** - Registrada rota `/api/admin`

### Frontend

1. **services/api.js**:
   - Adicionado `authService.checkEmail()`
   - Adicionado `adminService` com 6 métodos

2. **pages/RegisterPage.jsx**:
   - Validação de email em tempo real
   - Feedback visual (erro/sucesso)
   - Prevenção de registro com email duplicado

3. **pages/LoginPage.css**:
   - Estilos para `.input-error`
   - Borda vermelha quando erro

---

## 🚀 Como Usar

### Passo 1: Executar Migration

```bash
# Parar containers
docker-compose down

# Subir novamente
docker-compose up -d

# Ou criar manualmente no banco:
docker exec -it chat_conversa-database-1 psql -U postgres -d venturachat_db
ALTER TABLE users ADD COLUMN "isAdmin" BOOLEAN DEFAULT false NOT NULL;
\q
```

### Passo 2: Criar Primeiro Admin

Você precisa criar manualmente o primeiro admin diretamente no banco:

```bash
# Acessar o PostgreSQL
docker exec -it chat_conversa-database-1 psql -U postgres -d venturachat_db

# Fazer um usuário existente virar admin
UPDATE users SET "isAdmin" = true WHERE email = 'seu-email@example.com';

# Verificar
SELECT id, name, email, "isAdmin" FROM users;

# Sair
\q
```

---

### Passo 3: Testar Validação de Email

1. Acesse `http://localhost:5702/register`
2. Digite um email que já existe no sistema
3. Veja aparecer: ❌ "Este email já está cadastrado"
4. Digite um email novo
5. Veja aparecer: ✅ "Email disponível"

---

### Passo 4: Testar API de Admin

#### A. Fazer Login como Admin

```bash
POST http://localhost:5000/api/auth/login
{
  "email": "admin@example.com",
  "password": "senha123"
}

# Copiar o token retornado
```

#### B. Buscar Estatísticas

```bash
GET http://localhost:5000/api/admin/stats
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
```

**Resposta esperada:**
```json
{
  "success": true,
  "data": {
    "totalUsers": 5,
    "onlineUsers": 2,
    "totalMessages": 234,
    "messagesToday": 12,
    "newUsersThisWeek": 1
  }
}
```

#### C. Listar Usuários

```bash
GET http://localhost:5000/api/admin/users?page=1&limit=10&search=joao
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
```

**Resposta esperada:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid-1",
        "name": "João Silva",
        "email": "joao@example.com",
        "isAdmin": false,
        "isOnline": true,
        "createdAt": "2025-01-01T10:00:00Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    }
  }
}
```

#### D. Criar Novo Usuário

```bash
POST http://localhost:5000/api/admin/users
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
Body:
{
  "name": "Novo Usuário",
  "email": "novo@example.com",
  "password": "senha123",
  "isAdmin": false
}
```

#### E. Atualizar Usuário

```bash
PUT http://localhost:5000/api/admin/users/USER_ID
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
Body:
{
  "name": "Nome Atualizado",
  "isAdmin": true
}
```

#### F. Resetar Senha

```bash
POST http://localhost:5000/api/admin/users/USER_ID/reset-password
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
Body:
{
  "newPassword": "novaSenha123"
}
```

#### G. Deletar Usuário

```bash
DELETE http://localhost:5000/api/admin/users/USER_ID
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
```

---

## 🔒 Segurança Implementada

### Middleware `isAdmin`

```javascript
// Bloqueia acesso se não for admin
if (!req.user.isAdmin) {
  return res.status(403).json({
    success: false,
    message: 'Acesso negado. Apenas administradores podem acessar este recurso.'
  });
}
```

### Proteções

1. ✅ **Não pode deletar a si mesmo**
   ```javascript
   if (id === req.user.id) {
     return res.status(400).json({
       message: 'Você não pode deletar sua própria conta'
     });
   }
   ```

2. ✅ **Email único**
   - Verifica se email já existe antes de criar/atualizar

3. ✅ **Senha forte**
   - Mínimo 6 caracteres
   - Hash automático com bcrypt

4. ✅ **Deleção em cascata**
   - Deleta todas as mensagens do usuário ao deletá-lo

---

## 📊 Endpoints Completos

### Autenticação & Validação

| Endpoint | Método | Auth | Descrição |
|----------|--------|------|-----------|
| `/api/auth/register` | POST | Não | Registrar usuário |
| `/api/auth/login` | POST | Não | Login |
| `/api/auth/verify` | GET | Sim | Verificar token |
| `/api/auth/check-email` | GET | Não | Verificar se email existe |

### Administração

| Endpoint | Método | Auth | Admin | Descrição |
|----------|--------|------|-------|-----------|
| `/api/admin/stats` | GET | Sim | Sim | Estatísticas |
| `/api/admin/users` | GET | Sim | Sim | Listar usuários |
| `/api/admin/users` | POST | Sim | Sim | Criar usuário |
| `/api/admin/users/:id` | PUT | Sim | Sim | Atualizar usuário |
| `/api/admin/users/:id` | DELETE | Sim | Sim | Deletar usuário |
| `/api/admin/users/:id/reset-password` | POST | Sim | Sim | Resetar senha |

---

## 🎨 Próximos Passos (Opcional)

Se quiser criar a interface visual do AdminPanel:

### 1. Criar Página AdminPanel

```
/admin
  ├── Dashboard (estatísticas em cards)
  ├── Usuários (tabela com CRUD)
  ├── Mensagens (logs)
  └── Configurações
```

### 2. Funcionalidades da Interface

- 📊 **Dashboard**: Cards com estatísticas
- 👥 **Gerenciar Usuários**:
  - Tabela com todos os usuários
  - Busca por nome/email
  - Criar, editar, deletar
  - Resetar senha
  - Promover/rebaixar admin
- 📈 **Gráficos**: Usuários ao longo do tempo, mensagens por dia
- 🔍 **Logs**: Últimas ações dos usuários

### 3. Adicionar Link no Menu

No `Dashboard.jsx`, adicionar ao menu dropdown:

```javascript
{currentUser.isAdmin && (
  <div className="user-menu-item" onClick={() => navigate('/admin')}>
    👑 Painel Admin
  </div>
)}
```

---

## 🧪 Testando Tudo

### Teste 1: Email Duplicado

1. Crie um usuário: `teste@email.com`
2. Tente criar outro com mesmo email
3. Deve aparecer: "Este email já está cadastrado"

### Teste 2: Acesso Negado (Não Admin)

1. Faça login como usuário normal
2. Tente acessar `GET /api/admin/stats`
3. Deve retornar **403 Forbidden**

### Teste 3: Admin Completo

1. Faça login como admin
2. Acesse `/api/admin/stats` → Deve funcionar
3. Crie um usuário via API
4. Atualize o usuário
5. Resete a senha dele
6. Delete o usuário

---

## 📝 Resumo

### ✅ Implementado

1. **Backend:**
   - Campo `isAdmin` no modelo User
   - Middleware de verificação de admin
   - 6 rotas de administração
   - Verificação de email duplicado
   - Estatísticas do sistema

2. **Frontend:**
   - Validação de email em tempo real no registro
   - Feedback visual (vermelho/verde)
   - Serviços de admin prontos para uso

### 🔜 Próximo Passo (Você decide)

**Opção A:** Criar interface visual do AdminPanel com:
- Dashboard com cards de estatísticas
- Tabela de gerenciamento de usuários
- Formulários para criar/editar

**Opção B:** Deixar apenas a API e gerenciar pelo banco/Postman

**Opção C:** Usar ferramentas como Adminer ou pgAdmin para gerenciar

---

## 🎉 Pronto para Usar!

O backend está **100% funcional**. Você já pode:

✅ Validar email em tempo real no registro
✅ Criar admins no banco de dados
✅ Usar a API de admin via Postman/Insomnia
✅ Gerenciar usuários programaticamente

Se quiser a interface visual bonita (tipo Django Admin), é só avisar que eu crio! 🚀
