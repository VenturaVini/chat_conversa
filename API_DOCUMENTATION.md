# Documentação da API - VenturaChat

## URL Base
```
http://localhost:5000
```

## Autenticação

A maioria dos endpoints requer autenticação via JWT. O token deve ser enviado no header `Authorization`:

```
Authorization: Bearer {seu_token_jwt}
```

---

## Endpoints

### Autenticação

#### Registrar novo usuário
```http
POST /api/auth/register
```

**Body:**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "senha123"
}
```

**Resposta de sucesso (201):**
```json
{
  "success": true,
  "message": "Usuário cadastrado com sucesso",
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com",
      "avatar": null,
      "isOnline": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login
```http
POST /api/auth/login
```

**Body:**
```json
{
  "email": "joao@example.com",
  "password": "senha123"
}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "message": "Login realizado com sucesso",
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com",
      "avatar": null,
      "isOnline": true
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Verificar Token
```http
GET /api/auth/verify
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com",
      "avatar": null,
      "isOnline": true
    }
  }
}
```

---

### Usuários

#### Listar todos os usuários (contatos)
```http
GET /api/users
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "name": "Maria Santos",
        "email": "maria@example.com",
        "avatar": "/uploads/avatar-123.jpg",
        "isOnline": true,
        "lastSeen": "2023-10-15T14:30:00.000Z"
      }
    ]
  }
}
```

#### Obter dados do usuário logado
```http
GET /api/users/me
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com",
      "avatar": null,
      "isOnline": true
    }
  }
}
```

#### Atualizar perfil
```http
PUT /api/users/me
```

**Headers:**
```
Authorization: Bearer {token}
```

**Body:**
```json
{
  "name": "João Pedro Silva"
}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "message": "Perfil atualizado com sucesso",
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Pedro Silva",
      "email": "joao@example.com",
      "avatar": null
    }
  }
}
```

#### Upload de avatar
```http
POST /api/users/me/avatar
```

**Headers:**
```
Authorization: Bearer {token}
Content-Type: multipart/form-data
```

**Body (FormData):**
```
avatar: [arquivo de imagem]
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "message": "Avatar atualizado com sucesso",
  "data": {
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com",
      "avatar": "/uploads/avatar-456.jpg"
    }
  }
}
```

#### Buscar usuário por ID
```http
GET /api/users/:id
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "Maria Santos",
      "email": "maria@example.com",
      "avatar": "/uploads/avatar-123.jpg",
      "isOnline": false,
      "lastSeen": "2023-10-15T14:30:00.000Z"
    }
  }
}
```

---

### Chat

#### Obter lista de conversas
```http
GET /api/chats
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "user": {
          "id": "uuid",
          "name": "Maria Santos",
          "email": "maria@example.com",
          "avatar": "/uploads/avatar-123.jpg",
          "isOnline": true
        },
        "lastMessage": {
          "id": "uuid",
          "content": "Oi, tudo bem?",
          "senderId": "uuid",
          "receiverId": "uuid",
          "createdAt": "2023-10-15T14:30:00.000Z"
        },
        "unreadCount": 2
      }
    ]
  }
}
```

#### Obter histórico de mensagens com um usuário
```http
GET /api/chats/:userId/messages?limit=50&offset=0
```

**Headers:**
```
Authorization: Bearer {token}
```

**Query Parameters:**
- `limit` (opcional): número de mensagens (padrão: 50)
- `offset` (opcional): pular N mensagens (padrão: 0)

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "uuid",
        "content": "Olá!",
        "imageUrl": null,
        "senderId": "uuid",
        "receiverId": "uuid",
        "read": true,
        "createdAt": "2023-10-15T14:25:00.000Z",
        "sender": {
          "id": "uuid",
          "name": "João Silva",
          "avatar": null
        },
        "receiver": {
          "id": "uuid",
          "name": "Maria Santos",
          "avatar": "/uploads/avatar-123.jpg"
        }
      }
    ],
    "count": 10
  }
}
```

#### Marcar mensagens como lidas
```http
PUT /api/chats/:userId/read
```

**Headers:**
```
Authorization: Bearer {token}
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "message": "Mensagens marcadas como lidas"
}
```

#### Upload de imagem para chat
```http
POST /api/chats/upload
```

**Headers:**
```
Authorization: Bearer {token}
Content-Type: multipart/form-data
```

**Body (FormData):**
```
image: [arquivo de imagem]
```

**Resposta de sucesso (200):**
```json
{
  "success": true,
  "message": "Imagem enviada com sucesso",
  "data": {
    "imageUrl": "/uploads/image-789.jpg"
  }
}
```

---

## Eventos Socket.io

### Autenticação do Socket

Ao conectar, envie o token JWT:

```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: 'seu_token_jwt'
  }
});
```

### Eventos do Cliente para Servidor

#### `join` - Entrar numa sala de chat
```javascript
socket.emit('join', {
  userId: 'uuid-do-outro-usuario'
});
```

#### `leave` - Sair de uma sala de chat
```javascript
socket.emit('leave', {
  userId: 'uuid-do-outro-usuario'
});
```

#### `message` - Enviar mensagem de texto
```javascript
socket.emit('message', {
  receiverId: 'uuid-do-destinatario',
  content: 'Olá, tudo bem?'
});
```

#### `imageMessage` - Enviar mensagem com imagem
```javascript
socket.emit('imageMessage', {
  receiverId: 'uuid-do-destinatario',
  imageUrl: '/uploads/image-789.jpg'
});
```

#### `typing` - Indicar que está digitando
```javascript
socket.emit('typing', {
  receiverId: 'uuid-do-destinatario',
  isTyping: true // ou false
});
```

#### `markAsRead` - Marcar mensagens como lidas
```javascript
socket.emit('markAsRead', {
  senderId: 'uuid-do-remetente'
});
```

### Eventos do Servidor para Cliente

#### `message` - Receber nova mensagem
```javascript
socket.on('message', (message) => {
  console.log('Nova mensagem:', message);
  // message tem a estrutura completa com sender e receiver
});
```

#### `typing` - Receber indicação de digitação
```javascript
socket.on('typing', ({ userId, isTyping }) => {
  console.log(`Usuário ${userId} está ${isTyping ? 'digitando' : 'parou de digitar'}`);
});
```

#### `userOnline` - Usuário ficou online
```javascript
socket.on('userOnline', ({ userId, user }) => {
  console.log(`Usuário ${user.name} ficou online`);
});
```

#### `userOffline` - Usuário ficou offline
```javascript
socket.on('userOffline', ({ userId, lastSeen }) => {
  console.log(`Usuário ${userId} ficou offline em ${lastSeen}`);
});
```

#### `messagesRead` - Mensagens foram lidas
```javascript
socket.on('messagesRead', ({ userId }) => {
  console.log(`Usuário ${userId} leu suas mensagens`);
});
```

#### `error` - Erro no socket
```javascript
socket.on('error', ({ message, error }) => {
  console.error('Erro:', message, error);
});
```

---

## Códigos de Status HTTP

### Sucesso
- `200 OK` - Requisição bem-sucedida
- `201 Created` - Recurso criado com sucesso

### Erro do Cliente
- `400 Bad Request` - Dados inválidos
- `401 Unauthorized` - Token não fornecido ou inválido
- `404 Not Found` - Recurso não encontrado

### Erro do Servidor
- `500 Internal Server Error` - Erro interno do servidor

---

## Formato de Erro Padrão

```json
{
  "success": false,
  "message": "Descrição do erro"
}
```

---

## Limites

- **Tamanho máximo de imagem:** 5MB
- **Formatos de imagem permitidos:** JPEG, PNG, GIF, WebP
- **Timeout de requisições:** 10 segundos (cliente)
- **Timeout de socket:** 2 minutos (servidor)
