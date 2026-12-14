# Horizonte — Controle de Estoque

Aplicação full-stack (frontend + API + banco de dados) desenvolvida para a Avaliação Final da disciplina
**Desenvolvimento Web** (UNEMAT — Campus Sinop, 2026/2).

## Integrantes

- **Davi Alves Mares**

## Tema e descrição

Sistema web para **controle de estoque de peças**. O usuário faz login e pode cadastrar, editar, buscar,
ordenar e excluir produtos do estoque (código, nome, categoria, quantidade, estoque mínimo, localização
na prateleira e preço). Cada produto fica vinculado ao usuário que o cadastrou.

## Funcionalidades

- **Listagem do estoque** em tabela, com estado de "carregando", mensagem de lista vazia e destaque
  **"Repor"** para peças com quantidade abaixo do estoque mínimo.
- **Resumo** no topo: quantidade de produtos, quantos estão abaixo do mínimo e valor total em estoque.
- **Busca** por nome, código ou categoria e **ordenação** por nome, código, categoria, quantidade ou preço
  (feitas no SQL pela API, via query string).
- **Login com JWT**: usuário logado aparece no topo, com botão de sair; cadastrar, editar e excluir só aparecem
  para quem está logado.
- **Cadastro e edição** no mesmo formulário (modal), com validação dos campos antes do envio.
- **Exclusão com confirmação**.
- A lista **atualiza sem recarregar a página** e os erros da API (400, 401, 404, 500) aparecem na tela;
  token vencido (401) leva de volta ao login.
- Layout **responsivo** (celular e desktop) com identidade visual própria (tema "buraco negro"), foco visível,
  rótulos em todos os campos e respeito à preferência de menos animação.

## Tecnologias

- **Frontend:** HTML5 semântico, CSS3, Bootstrap 5, Bootstrap Icons e JavaScript (fetch + async/await)
- **Backend:** Node.js, Express 4 (ES Modules), cors, dotenv, nodemon
- **Banco de dados:** MySQL 8 (`mysql2/promise`, pool de conexões)
- **Autenticação:** JWT (opção A) com `jsonwebtoken` e senha com hash `bcryptjs`

## Estrutura do repositório

```
controle-estoque-fullstack/
├── README.md
├── .gitignore               ← node_modules/, .env e chaves fora do Git
├── frontend/
│   ├── index.html           ← página única com Bootstrap
│   ├── css/style.css        ← identidade visual
│   └── js/main.js           ← fetch + async/await + DOM
└── backend/
    ├── package.json         ← "type": "module" e script "dev" com nodemon
    ├── server.js            ← middlewares + rotas + listen
    ├── .env.example         ← nomes das variáveis (sem valores reais)
    ├── banco.sql            ← CREATE TABLE + dados de exemplo
    ├── db/mysql.js          ← pool de conexões
    ├── middlewares/
    │   ├── auth.js          ← exigirLogin (valida o JWT)
    │   └── erros.js         ← 404 e tratamento de erros
    ├── routes/              ← auth.js e produtos.js (express.Router)
    └── controllers/         ← regras e SQL de auth e produtos
```

**Banco de dados:** tabelas `usuarios` e `produtos`, ligadas pela chave estrangeira
`produtos.usuario_id → usuarios.id` (quem cadastrou o produto).

## Como criar o banco e executar

**Pré-requisitos:** Node.js 18 ou superior e MySQL 8.

1. **Criar o banco** — execute o script `backend/banco.sql`:
   - **MySQL Workbench:** *File → Open SQL Script…* → escolha `backend/banco.sql` → clique no raio ⚡ (executar tudo).
   - **ou pelo terminal** (Prompt de Comando/cmd ou Linux — no PowerShell o `<` não funciona):
     ```bash
     mysql -u root -p < backend/banco.sql
     ```

2. **Configurar o backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env     # no Windows: copy .env.example .env
   ```
   Abra o `.env` e preencha a senha do seu MySQL em `DB_PASSWORD`.
   Em `JWT_SECRET`, coloque uma frase longa e aleatória (é o segredo que assina os tokens de login).

3. **Rodar a API:**
   ```bash
   npm run dev
   ```
   O terminal deve mostrar `API rodando em http://localhost:3000` e `Conectado ao MySQL`.

4. **Abrir o frontend** (com a API ligada):
   - abra o arquivo `frontend/index.html` direto no navegador (duplo clique), **ou**
   - no VS Code, clique com o botão direito em `frontend/index.html` → **Open with Live Server**.

   O frontend acessa a API em `http://localhost:3000` (configurado no início de `frontend/js/main.js`).

**Usuário de teste:** `admin@estoque.com` / senha `123456`

## Endpoints da API

Base: `http://localhost:3000`

| Método | Rota | Função | Status |
|---|---|---|---|
| POST | `/auth/login` | Confere e-mail e senha e devolve `{ token, usuario }` | 200, 400, 401 |
| GET | `/auth/perfil` 🔒 | Devolve os dados do usuário logado (do token) | 200, 401 |
| GET | `/produtos` | Lista os produtos (com busca e ordenação) | 200 |
| GET | `/produtos/:id` | Busca um produto pelo id | 200, 400, 404 |
| POST | `/produtos` 🔒 | Cadastra um produto — o dono vem do token | 201, 400, 401 |
| PUT | `/produtos/:id` 🔒 | Atualiza um produto | 200, 400, 401, 404 |
| DELETE | `/produtos/:id` 🔒 | Exclui um produto | 204, 400, 401, 404 |

🔒 = exige o cabeçalho `Authorization: Bearer <token>` (sem token ou com token inválido → **401**).

**Parâmetros de busca e ordenação** (query string, executados no SQL):

| Parâmetro | Valores | Exemplo |
|---|---|---|
| `busca` | texto procurado no nome, código ou categoria | `/produtos?busca=correia` |
| `ordenar` | `nome` (padrão), `codigo`, `categoria`, `quantidade`, `preco` | `/produtos?ordenar=quantidade` |
| `ordem` | `asc` (padrão) ou `desc` | `/produtos?ordenar=preco&ordem=desc` |

**Corpo (JSON) do POST e do PUT:**

```json
{
  "codigo": "FIL-HF35",
  "nome": "Filtro hidráulico HF-35",
  "categoria": "Filtros",
  "quantidade": 25,
  "estoque_minimo": 10,
  "localizacao": "F1-P2",
  "preco_unitario": 48.90
}
```

| Campo | Regra |
|---|---|
| `codigo` | obrigatório, até 30 caracteres, único (salvo em maiúsculas) |
| `nome` | obrigatório, até 120 caracteres |
| `categoria` | obrigatório, até 60 caracteres |
| `quantidade` | obrigatório, inteiro de 0 a 1.000.000 |
| `estoque_minimo` | opcional (padrão 0), inteiro de 0 a 1.000.000 |
| `localizacao` | opcional, até 30 caracteres |
| `preco_unitario` | obrigatório, número de 0 a 1.000.000 |

Erros de validação respondem **400** no formato `{ "erro": "mensagem", "erros": ["...", "..."] }`.

## Autenticação

Foi escolhida a **Opção A — JWT**:

- O login (`POST /auth/login`) consulta o usuário no banco e compara a senha com o hash salvo,
  usando o pacote **bcryptjs** (a senha nunca é guardada em texto puro).
- Se estiver certo, a API devolve um token assinado com `jwt.sign` usando o segredo `JWT_SECRET` do `.env`,
  com validade definida em `JWT_EXPIRES_IN`.
- O middleware `exigirLogin` (`backend/middlewares/auth.js`) protege as rotas de escrita: sem token ou com
  token inválido/expirado a API responde **401**. O dono de um produto novo vem do token (`req.usuario.id`),
  nunca do corpo da requisição.
- No frontend, o token fica salvo no `localStorage` e é enviado no cabeçalho `Authorization: Bearer <token>`
  em toda requisição. Ao abrir a página, a sessão salva é conferida em `GET /auth/perfil`.

## Segurança

- Todas as consultas usam os marcadores `?` do `mysql2` (sem concatenar texto no SQL). A ordenação usa uma
  lista fechada de colunas.
- Segredos (`DB_PASSWORD`, `JWT_SECRET`) ficam só no `.env`, que está no `.gitignore`; o `.env.example`
  traz apenas os nomes das variáveis.
- Senhas guardadas com hash bcrypt; o frontend escapa os textos antes de colocá-los no HTML.

## Problemas comuns

| Mensagem | Solução |
|---|---|
| `Access denied for user 'root'` | Confira `DB_USER` e `DB_PASSWORD` no `.env`. |
| `Unknown database 'controle_estoque'` | Execute o `backend/banco.sql` antes de rodar a API. |
| `connect ECONNREFUSED 127.0.0.1:3306` | O serviço do MySQL está desligado. |
| `npm.ps1 não pode ser carregado` | No terminal do VS Code, use o **Command Prompt** em vez do PowerShell. |
| Frontend mostra "Não foi possível conectar à API" | Ligue a API com `npm run dev` na pasta `backend`. |

O login `caching_sha2_password` do MySQL 8 já é tratado em `db/mysql.js` (`allowPublicKeyRetrieval` liberado
apenas para banco local).
