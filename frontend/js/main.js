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
};

const modalLogin = bootstrap.Modal.getOrCreateInstance('#modal-login');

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

// Chamado quando a API responde 401 numa rota protegida: volta para o login
const sessaoExpirada = () => {
  encerrarSessao();
  atualizarTelaSessao();
  mostrarAviso('Sua sessão expirou. Entre novamente para continuar.', 'erro');
  modalLogin.show();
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
      <td class="text-end requer-login ${sessao ? '' : 'd-none'}"></td>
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

const renderizarProdutos = (produtos) => {
  atualizarResumo(produtos);

  if (produtos.length === 0) {
    mostrarEstado('Nenhum produto encontrado.');
    return;
  }

  elementos.lista.innerHTML = produtos.map(montarLinha).join('');
};

const carregarProdutos = async () => {
  mostrarEstado(`
    <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
    Carregando produtos…`);

  try {
    renderizarProdutos(await requisicao('/produtos'));
  } catch (erro) {
    mostrarEstado(`
      Não foi possível carregar o estoque.<br>
      ${escaparHtml(erro.message)}`);
  }
};

// ---------- Login e logout ----------

const mostrarErroLogin = (mensagem) => {
  elementos.loginErro.textContent = mensagem;
  elementos.loginErro.classList.toggle('d-none', !mensagem);
};

const fazerLogin = async (evento) => {
  evento.preventDefault();
  const form = elementos.formLogin;
  mostrarErroLogin('');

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
    mostrarErroLogin(erro.message);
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

// ---------- Eventos ----------

elementos.formLogin.addEventListener('submit', fazerLogin);
elementos.btnSair.addEventListener('click', sair);

// Coloca o cursor no campo de e-mail quando o modal de login abre
document.querySelector('#modal-login').addEventListener('shown.bs.modal', () => {
  elementos.formLogin.elements.email.focus();
});

// ---------- Início ----------

atualizarTelaSessao();
conferirSessaoSalva();
carregarProdutos();
