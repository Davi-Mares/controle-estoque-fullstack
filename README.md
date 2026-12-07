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

_Em construção — será preenchido conforme o projeto avança._

## Endpoints da API

_Em construção._

## Autenticação

Foi escolhida a **Opção A — JWT**: login com e-mail e senha consultados no banco (senha guardada com hash).
