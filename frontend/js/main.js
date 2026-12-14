// =====================================================================
// Horizonte — Controle de Estoque (frontend)
// =====================================================================

// Endereço da API. Se a API rodar em outra porta, mude aqui.
const API_URL = 'http://localhost:3000';

// Chave usada para guardar a sessão (token + usuário) no navegador
const CHAVE_SESSAO = 'horizonte.sessao';

// Elementos da página usados pelo JavaScript
const elementos = {
  lista: document.querySelector('#lista-produtos'),
  tabela: document.querySelector('#tabela-produtos'),
  formFiltros: document.querySelector('#form-filtros'),
  campoBusca: document.querySelector('#campo-busca'),
  campoOrdenar: document.querySelector('#campo-ordenar'),
  campoOrdem: document.querySelector('#campo-ordem'),
  resumoProdutos: document.querySelector('#resumo-produtos'),
  resumoAlerta: document.querySelector('#resumo-alerta'),
  resumoValor: document.querySelector('#resumo-valor'),
  btnEntrar: document.querySelector('#btn-entrar'),
  sessaoLogado: document.querySelector('#sessao-logado'),
  usuarioIniciais: document.querySelector('#usuario-iniciais'),
  usuarioNome: document.querySelector('#usuario-nome'),
  usuarioEmail: document.querySelector('#usuario-email'),
  btnSair: document.querySelector('#btn-sair'),
  formLogin: document.querySelector('#form-login'),
  loginErro: document.querySelector('#login-erro'),
  btnLogin: document.querySelector('#btn-login'),
  avisos: document.querySelector('#avisos'),
  btnNovo: document.querySelector('#btn-novo'),
  formProduto: document.querySelector('#form-produto'),
  tituloProduto: document.querySelector('#titulo-produto'),
  produtoErro: document.querySelector('#produto-erro'),
  btnSalvarProduto: document.querySelector('#btn-salvar-produto'),
  listaCategorias: document.querySelector('#lista-categorias'),
  excluirNome: document.querySelector('#excluir-nome'),
  excluirCodigo: document.querySelector('#excluir-codigo'),
  btnConfirmarExcluir: document.querySelector('#btn-confirmar-excluir'),
};

const modalLogin = bootstrap.Modal.getOrCreateInstance('#modal-login');
const modalProduto = bootstrap.Modal.getOrCreateInstance('#modal-produto');
const modalExcluir = bootstrap.Modal.getOrCreateInstance('#modal-excluir');

// Produtos que estão na tabela agora (usado para achar o produto de cada botão)
let produtosNaTela = [];

// Produto escolhido para excluir, enquanto o modal de confirmação está aberto
let produtoParaExcluir = null;

// ---------- Funções de apoio ----------

const formatarMoeda = (valor) =>
  Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Troca caracteres especiais antes de colocar texto dentro do HTML.
// Sem isso, um produto chamado "<img onerror=...>" viraria código na página.
const escaparHtml = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

const abaixoDoMinimo = (produto) => produto.quantidade < produto.estoque_minimo;

// Primeira letra das duas primeiras palavras do nome: "Davi Mares" → "DM"
const iniciais = (nome) =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((parte) => parte[0].toUpperCase()).join('');

// Mostra um aviso (toast do Bootstrap) no canto da tela
const mostrarAviso = (mensagem, tipo = 'sucesso') => {
  const aviso = document.createElement('div');
  aviso.className = `toast aviso aviso-${tipo}`;
  aviso.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  aviso.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escaparHtml(mensagem)}</div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar aviso"></button>
    </div>`;
  elementos.avisos.append(aviso);
  aviso.addEventListener('hidden.bs.toast', () => aviso.remove());
  bootstrap.Toast.getOrCreateInstance(aviso, { delay: 4500 }).show();
};

// Mostra (ou esconde, com mensagem vazia) o alerta de erro dentro de um modal
const mostrarErroNoModal = (alerta, mensagem) => {
  alerta.textContent = mensagem;
  alerta.classList.toggle('d-none', !mensagem);
};

// ---------- Sessão (login guardado no navegador) ----------

const lerSessaoSalva = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SESSAO));
  } catch {
    return null;
  }
};

let sessao = lerSessaoSalva(); // { token, usuario } ou null

const salvarSessao = (novaSessao) => {
  sessao = novaSessao;
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao));
};

const encerrarSessao = () => {
  sessao = null;
  localStorage.removeItem(CHAVE_SESSAO);
};

// Mostra/esconde tudo que depende de login
const atualizarTelaSessao = () => {
  const logado = Boolean(sessao);

  elementos.btnEntrar.classList.toggle('d-none', logado);
  elementos.sessaoLogado.classList.toggle('d-none', !logado);
  document.querySelectorAll('.requer-login').forEach((el) => el.classList.toggle('d-none', !logado));

  if (logado) {
    elementos.usuarioIniciais.textContent = iniciais(sessao.usuario.nome);
    elementos.usuarioNome.textContent = sessao.usuario.nome;
    elementos.usuarioEmail.textContent = sessao.usuario.email;
  }
};

// Chamado quando a API responde 401 numa rota protegida: volta para o login.
// Se outro modal estiver aberto (ex.: formulário), fecha ele antes de abrir o login.
const sessaoExpirada = () => {
  encerrarSessao();
  atualizarTelaSessao();
  mostrarAviso('Sua sessão expirou. Entre novamente para continuar.', 'erro');

  const modalAberto = document.querySelector('.modal.show');
  if (!modalAberto) {
    modalLogin.show();
    return;
  }
  modalAberto.addEventListener('hidden.bs.modal', () => modalLogin.show(), { once: true });
  bootstrap.Modal.getInstance(modalAberto).hide();
};

// ---------- Comunicação com a API ----------

class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

// Faz uma requisição à API e devolve o JSON da resposta.
// Envia o token automaticamente e transforma respostas de erro em ErroApi.
const requisicao = async (caminho, { metodo = 'GET', corpo } = {}) => {
  const cabecalhos = {};
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (sessao) cabecalhos.Authorization = `Bearer ${sessao.token}`;

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi('Não foi possível conectar à API. Confira se ela está ligada (npm run dev).', 0);
  }

  const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null);

  if (!resposta.ok) {
    if (resposta.status === 401 && caminho !== '/auth/login') {
      sessaoExpirada();
    }
    throw new ErroApi(dados?.erro ?? `Erro inesperado (status ${resposta.status})`, resposta.status);
  }
  return dados;
};

// ---------- Tabela ----------

// Mostra uma única linha de aviso na tabela (carregando, vazio, erro)
const mostrarEstado = (html) => {
  elementos.lista.innerHTML = `<tr><td colspan="7" class="estado">${html}</td></tr>`;
};

const montarLinha = (produto) => {
  const alerta = abaixoDoMinimo(produto);
  return `
    <tr class="${alerta ? 'linha-alerta' : ''}">
      <td class="col-codigo">${escaparHtml(produto.codigo)}</td>
      <td>
        ${escaparHtml(produto.nome)}
        ${alerta ? '<span class="selo-repor">Repor</span>' : ''}
      </td>
      <td class="d-none d-md-table-cell texto-secundario">${escaparHtml(produto.categoria)}</td>
      <td class="text-end numero">
        <span class="quantidade-atual">${produto.quantidade}</span>
        <span class="minimo">/ mín. ${produto.estoque_minimo}</span>
      </td>
      <td class="d-none d-lg-table-cell texto-secundario">${escaparHtml(produto.localizacao ?? '—')}</td>
      <td class="text-end numero d-none d-sm-table-cell">${formatarMoeda(produto.preco_unitario)}</td>
      <td class="text-end requer-login ${sessao ? '' : 'd-none'}">
        <div class="acoes">
          <button type="button" class="btn btn-acao" data-acao="editar" data-id="${produto.id}"
                  aria-label="Editar ${escaparHtml(produto.nome)}">
            <i class="bi bi-pencil" aria-hidden="true"></i> Editar
          </button>
          <button type="button" class="btn btn-acao excluir" data-acao="excluir" data-id="${produto.id}"
                  aria-label="Excluir ${escaparHtml(produto.nome)}">
            <i class="bi bi-trash3" aria-hidden="true"></i> Excluir
          </button>
        </div>
      </td>
    </tr>`;
};

// Atualiza os números do topo usando os produtos recebidos
const atualizarResumo = (produtos) => {
  const emAlerta = produtos.filter(abaixoDoMinimo).length;
  const valorTotal = produtos.reduce(
    (soma, produto) => soma + produto.quantidade * produto.preco_unitario,
    0,
  );

  elementos.resumoProdutos.textContent = produtos.length;
  elementos.resumoAlerta.textContent = emAlerta;
  elementos.resumoAlerta.classList.toggle('tem-alerta', emAlerta > 0);
  elementos.resumoValor.textContent = formatarMoeda(valorTotal);
};

// Sugestões do campo "Categoria" no formulário, sem repetir e em ordem alfabética
const atualizarCategorias = (produtos) => {
  const categorias = [...new Set(produtos.map((produto) => produto.categoria))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'));
  elementos.listaCategorias.innerHTML = categorias
    .map((categoria) => `<option value="${escaparHtml(categoria)}"></option>`)
    .join('');
};

const renderizarProdutos = (produtos) => {
  produtosNaTela = produtos;
  atualizarResumo(produtos);
  atualizarCategorias(produtos);

  if (produtos.length === 0) {
    const busca = elementos.campoBusca.value.trim();
    if (busca) {
      mostrarEstado(`Nenhum produto encontrado para “${escaparHtml(busca)}”.`);
    } else {
      mostrarEstado(sessao
        ? 'Nenhum produto cadastrado ainda. Clique em <strong>Novo produto</strong> para começar.'
        : 'Nenhum produto cadastrado ainda. Entre para cadastrar o primeiro.');
    }
    return;
  }

  elementos.lista.innerHTML = produtos.map(montarLinha).join('');
};

// Monta a URL da lista com a busca e a ordenação escolhidas na tela.
// O filtro e a ordenação são feitos pela API, no SQL.
const montarConsultaProdutos = () => {
  const parametros = new URLSearchParams({
    ordenar: elementos.campoOrdenar.value,
    ordem: elementos.campoOrdem.value,
  });
  const busca = elementos.campoBusca.value.trim();
  if (busca) parametros.set('busca', busca);
  return `/produtos?${parametros}`;
};

// Conta os pedidos de lista: se uma resposta antiga chegar depois de uma nova
// (o usuário digitou rápido), ela é ignorada e a tabela não "volta no tempo".
let ultimoPedidoLista = 0;

const carregarProdutos = async () => {
  const pedido = ++ultimoPedidoLista;
  elementos.tabela.setAttribute('aria-busy', 'true');

  // Na primeira carga mostra "Carregando…"; depois só esmaece a tabela atual
  if (produtosNaTela.length === 0) {
    mostrarEstado(`
      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
      Carregando produtos…`);
  } else {
    elementos.tabela.classList.add('atualizando');
  }

  try {
    const produtos = await requisicao(montarConsultaProdutos());
    if (pedido !== ultimoPedidoLista) return;
    renderizarProdutos(produtos);
  } catch (erro) {
    if (pedido !== ultimoPedidoLista) return;
    produtosNaTela = [];
    mostrarEstado(`
      Não foi possível carregar o estoque.<br>
      ${escaparHtml(erro.message)}`);
  } finally {
    if (pedido === ultimoPedidoLista) {
      elementos.tabela.classList.remove('atualizando');
      elementos.tabela.setAttribute('aria-busy', 'false');
    }
  }
};

// Espera o usuário parar de digitar (300 ms) antes de consultar a API
let esperaBusca;
const agendarBusca = () => {
  clearTimeout(esperaBusca);
  esperaBusca = setTimeout(carregarProdutos, 300);
};

// ---------- Login e logout ----------

const fazerLogin = async (evento) => {
  evento.preventDefault();
  const form = elementos.formLogin;
  mostrarErroNoModal(elementos.loginErro, '');

  // Validação no navegador antes de enviar (campos obrigatórios e formato do e-mail)
  if (!form.checkValidity()) {
    form.classList.add('was-validated');
    return;
  }

  elementos.btnLogin.disabled = true;
  elementos.btnLogin.textContent = 'Entrando…';

  try {
    const { token, usuario } = await requisicao('/auth/login', {
      metodo: 'POST',
      corpo: { email: form.elements.email.value.trim(), senha: form.elements.senha.value },
    });
    salvarSessao({ token, usuario });
    form.reset();
    form.classList.remove('was-validated');
    modalLogin.hide();
    atualizarTelaSessao();
    mostrarAviso(`Olá, ${usuario.nome}! Agora você pode cadastrar e editar produtos.`);
  } catch (erro) {
    mostrarErroNoModal(elementos.loginErro, erro.message);
  } finally {
    elementos.btnLogin.disabled = false;
    elementos.btnLogin.textContent = 'Entrar';
  }
};

const sair = () => {
  encerrarSessao();
  atualizarTelaSessao();
  mostrarAviso('Você saiu da sua conta.');
};

// Ao abrir a página com uma sessão salva, confere se o token ainda vale
const conferirSessaoSalva = async () => {
  if (!sessao) return;
  try {
    const usuario = await requisicao('/auth/perfil');
    salvarSessao({ ...sessao, usuario });
    atualizarTelaSessao();
  } catch (erro) {
    // 401 já é tratado em requisicao(); outros erros (API fora do ar) mantêm a sessão
    console.warn('Não foi possível conferir a sessão:', erro.message);
  }
};

// ---------- Cadastro e edição de produtos ----------

const CAMPOS_PRODUTO = ['codigo', 'nome', 'categoria', 'localizacao', 'quantidade', 'estoque_minimo', 'preco_unitario'];

// Prepara o modal: vazio para cadastrar, ou preenchido com o produto para editar
const abrirFormularioProduto = (produto = null) => {
  const form = elementos.formProduto;
  form.reset();
  form.classList.remove('was-validated');
  mostrarErroNoModal(elementos.produtoErro, '');

  form.elements.id.value = produto?.id ?? '';
  if (produto) {
    CAMPOS_PRODUTO.forEach((campo) => {
      form.elements[campo].value = produto[campo] ?? '';
    });
  }

  elementos.tituloProduto.textContent = produto ? `Editar ${produto.codigo}` : 'Novo produto';
  elementos.btnSalvarProduto.textContent = produto ? 'Salvar alterações' : 'Cadastrar produto';
  modalProduto.show();
};

// Busca o produto atualizado na API antes de abrir a edição
const editarProduto = async (id) => {
  try {
    abrirFormularioProduto(await requisicao(`/produtos/${id}`));
  } catch (erro) {
    mostrarAviso(erro.message, 'erro');
    if (erro.status === 404) carregarProdutos(); // alguém já excluiu: atualiza a lista
  }
};

// Lê os campos do formulário no formato que a API espera
const lerFormularioProduto = (form) => {
  const valor = (campo) => form.elements[campo].value.trim();
  return {
    codigo: valor('codigo'),
    nome: valor('nome'),
    categoria: valor('categoria'),
    localizacao: valor('localizacao'),
    quantidade: Number(valor('quantidade')),
    estoque_minimo: valor('estoque_minimo') === '' ? 0 : Number(valor('estoque_minimo')),
    preco_unitario: Number(valor('preco_unitario')),
  };
};

const salvarProduto = async (evento) => {
  evento.preventDefault();
  const form = elementos.formProduto;
  mostrarErroNoModal(elementos.produtoErro, '');

  // Validação no navegador antes de enviar
  if (!form.checkValidity()) {
    form.classList.add('was-validated');
    form.querySelector(':invalid')?.focus();
    return;
  }

  const id = form.elements.id.value;
  const textoBotao = elementos.btnSalvarProduto.textContent;
  elementos.btnSalvarProduto.disabled = true;
  elementos.btnSalvarProduto.textContent = 'Salvando…';

  try {
    const salvo = await requisicao(id ? `/produtos/${id}` : '/produtos', {
      metodo: id ? 'PUT' : 'POST',
      corpo: lerFormularioProduto(form),
    });
    modalProduto.hide();
    mostrarAviso(id ? `Produto ${salvo.codigo} atualizado.` : `Produto ${salvo.codigo} cadastrado.`);
    await carregarProdutos(); // a lista atualiza sem recarregar a página
  } catch (erro) {
    if (erro.status !== 401) mostrarErroNoModal(elementos.produtoErro, erro.message); // 401 já volta para o login
  } finally {
    elementos.btnSalvarProduto.disabled = false;
    elementos.btnSalvarProduto.textContent = textoBotao;
  }
};

// ---------- Exclusão (com confirmação) ----------

const pedirExclusao = (produto) => {
  produtoParaExcluir = produto;
  elementos.excluirNome.textContent = produto.nome;
  elementos.excluirCodigo.textContent = produto.codigo;
  modalExcluir.show();
};

const confirmarExclusao = async () => {
  const produto = produtoParaExcluir;
  if (!produto) return;

  elementos.btnConfirmarExcluir.disabled = true;
  try {
    await requisicao(`/produtos/${produto.id}`, { metodo: 'DELETE' });
    modalExcluir.hide();
    mostrarAviso(`Produto ${produto.codigo} excluído.`);
    await carregarProdutos(); // a lista atualiza sem recarregar a página
  } catch (erro) {
    if (erro.status === 401) return; // já voltou para o login
    modalExcluir.hide();
    mostrarAviso(erro.message, 'erro');
    if (erro.status === 404) carregarProdutos(); // já tinha sido excluído
  } finally {
    elementos.btnConfirmarExcluir.disabled = false;
  }
};

// Um único "ouvinte" na tabela atende os botões de todas as linhas
const tratarCliqueNaLista = (evento) => {
  const botao = evento.target.closest('button[data-acao]');
  if (!botao) return;

  const id = Number(botao.dataset.id);
  if (botao.dataset.acao === 'editar') editarProduto(id);
  if (botao.dataset.acao === 'excluir') {
    const produto = produtosNaTela.find((item) => item.id === id);
    if (produto) pedirExclusao(produto);
  }
};

// ---------- Eventos ----------

elementos.formLogin.addEventListener('submit', fazerLogin);
elementos.btnSair.addEventListener('click', sair);

elementos.campoBusca.addEventListener('input', agendarBusca);
elementos.campoOrdenar.addEventListener('change', carregarProdutos);
elementos.campoOrdem.addEventListener('change', carregarProdutos);
elementos.formFiltros.addEventListener('submit', (evento) => {
  evento.preventDefault(); // Enter no campo de busca não recarrega a página
  clearTimeout(esperaBusca);
  carregarProdutos();
});

elementos.btnNovo.addEventListener('click', () => abrirFormularioProduto());
elementos.formProduto.addEventListener('submit', salvarProduto);
elementos.lista.addEventListener('click', tratarCliqueNaLista);
elementos.btnConfirmarExcluir.addEventListener('click', confirmarExclusao);
document.querySelector('#modal-excluir').addEventListener('hidden.bs.modal', () => {
  produtoParaExcluir = null;
});

// Coloca o cursor no primeiro campo quando cada modal abre
document.querySelector('#modal-login').addEventListener('shown.bs.modal', () => {
  elementos.formLogin.elements.email.focus();
});
document.querySelector('#modal-produto').addEventListener('shown.bs.modal', () => {
  elementos.formProduto.elements.codigo.focus();
});

// ---------- Início ----------

atualizarTelaSessao();
conferirSessaoSalva();
carregarProdutos();
