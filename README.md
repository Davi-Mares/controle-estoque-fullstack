# Controle de Estoque — Aplicação Full-Stack

> 🚧 Projeto em desenvolvimento — Avaliação Final da disciplina **Desenvolvimento Web** (UNEMAT — Campus Sinop, 2026/2).

## Integrantes

- **Davi Alves Mares**

## Tema e descrição

Sistema web para **controle de estoque de peças**. O usuário faz login e pode cadastrar, editar, buscar,
ordenar e excluir produtos do estoque (código, nome, categoria, quantidade, estoque mínimo, localização
na prateleira e preço). Cada produto fica vinculado ao usuário que o cadastrou.

## Tecnologias

- **Frontend:** HTML5 semântico, CSS3, Bootstrap 5 e JavaScript (fetch + async/await)
- **Backend:** Node.js, Express (ES Modules)
- **Banco de dados:** MySQL (`mysql2/promise`)
- **Autenticação:** JWT (opção A)

## Estrutura do repositório

```
controle-estoque-fullstack/
├── README.md
├── .gitignore
├── frontend/   ← interface no navegador
└── backend/    ← API REST em Node.js/Express
```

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
- Nas rotas protegidas, o frontend envia o token no cabeçalho `Authorization: Bearer <token>`.
