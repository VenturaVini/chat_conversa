FROM node:18-alpine

# Diretório de trabalho
WORKDIR /app

# Copiar package.json e package-lock.json
COPY package*.json ./

# Instalar dependências
RUN npm install

# Copiar código fonte
COPY . .

# Criar pasta de uploads
RUN mkdir -p uploads

# Expor porta
EXPOSE 5000

# Comando para iniciar a aplicação
CMD ["npm", "run", "dev"]
