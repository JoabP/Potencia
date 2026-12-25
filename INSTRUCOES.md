# Sistema Potencia - Igreja (Armazenamento Online)

Este sistema agora salva os dados em um **servidor online** (banco SQLite), não no navegador. Todos os usuários que acessarem verão os mesmos dados atualizados em tempo real.

## Arquivos criados

| Arquivo | Função |
|---------|--------|
| `server.js` | Servidor backend (Node.js + Express + SQLite) |
| `package.json` | Dependências do projeto |
| `script.js` | Frontend atualizado para consumir a API online |
| `database.sqlite` | Banco de dados (criado automaticamente ao iniciar) |

## Como rodar

### 1. Instale o Node.js
Se não tiver, baixe em: https://nodejs.org/

### 2. Instale as dependências
No terminal, na pasta do projeto (`/Users/joab/site-igreja/`), execute:

```bash
npm install
```

### 3. Inicie o servidor
```bash
npm start
```

O servidor ficará rodando em:
```
http://localhost:3000
```

### 4. Acesse o site
Abra o navegador em:
```
http://localhost:3000
```

## Login

O usuário **JOAB** já vem pré-cadastrado como **Super Administrador** automaticamente no primeiro acesso.

- Digite **JOAB** no campo de nome
- Clique em **Entrar**

## Hospedagem online (opcional)

Para acessar de qualquer lugar (celular fora do Wi-Fi local, etc.), você pode hospedar o servidor em serviços como:

- **Render** (render.io) - gratuito
- **Railway** (railway.app) - gratuito/pago
- **Heroku** (heroku.com) - pago

Basta fazer upload dos arquivos (`server.js`, `package.json`, `script.js`, HTMLs e CSS) e configurar a variável de ambiente `PORT` conforme exigido pelo serviço.

## Observações importantes

- Os dados ficam salvos no arquivo `database.sqlite` na pasta do servidor.
- Se excluir esse arquivo, todos os dados serão perdidos.
- O login usa sessão em memória; se reiniciar o servidor, será necessário fazer login novamente.
- Para acessar de outros dispositivos na mesma rede, use o IP do computador (ex: `http://192.168.x.x:3000`) em vez de `localhost`.
