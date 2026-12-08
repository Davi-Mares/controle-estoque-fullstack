// =====================================================================
// Horizonte — Controle de Estoque (frontend)
// =====================================================================

// Endereço da API. Se a API rodar em outra porta, mude aqui.
const API_URL = 'http://localhost:3000';

// Elementos da página usados pelo JavaScript
const elementos = {
  lista: document.querySelector('#lista-produtos'),
  resumoProdutos: document.querySelector('#resumo-produtos'),
  resumoAlerta: document.querySelector('#resumo-alerta'),
  resumoValor: document.querySelector('#resumo-valor'),
};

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
      <td class="text-end requer-login d-none"></td>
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

// ---------- Comunicação com a API ----------

const carregarProdutos = async () => {
  mostrarEstado(`
    <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
    Carregando produtos…`);

  try {
    const resposta = await fetch(`${API_URL}/produtos`);
    if (!resposta.ok) {
      throw new Error(`A API respondeu com status ${resposta.status}`);
    }
    const produtos = await resposta.json();
    renderizarProdutos(produtos);
  } catch (erro) {
    console.error(erro);
    mostrarEstado(`
      Não foi possível carregar o estoque.<br>
      Confira se a API está ligada (<code>npm run dev</code> na pasta backend) e recarregue a página.`);
  }
};

// ---------- Início ----------

carregarProdutos();
