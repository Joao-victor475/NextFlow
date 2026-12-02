(() => {
  const lista = document.getElementById('completedSalesList');
  const contador = document.getElementById('salesCount');
  const descricao = document.getElementById('salesListDescription');
  const moedaBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const dataBR = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const horaBR = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  const criarExemplos = () => {
    const agora = new Date();
    const dataVenda = (hora, minuto) => {
      const data = new Date(agora);
      data.setHours(hora, minuto, 0, 0);
      return data.toISOString();
    };

    return [
      {
        id: '#00482915',
        dataHora: dataVenda(15, 10),
        pagamento: 'PIX',
        total: 28.5,
        itens: [
          { nome: 'Refrigerante Cola 350ml', quantidade: 2, precoUnitario: 4.5, subtotal: 9 },
          { nome: 'Chocolate ao Leite Barra 90g', quantidade: 1, precoUnitario: 7.5, subtotal: 7.5 },
          { nome: 'Salgadinho de Milho 140g', quantidade: 1, precoUnitario: 12, subtotal: 12 }
        ]
      },
      {
        id: '#00482916',
        dataHora: dataVenda(14, 25),
        pagamento: 'Cartão de Crédito',
        total: 19.9,
        itens: [
          { nome: 'Água Mineral sem Gás 500ml', quantidade: 2, precoUnitario: 2.5, subtotal: 5 },
          { nome: 'Suco de Laranja 1L', quantidade: 1, precoUnitario: 8.9, subtotal: 8.9 },
          { nome: 'Biscoito Recheado 120g', quantidade: 1, precoUnitario: 6, subtotal: 6 }
        ]
      }
    ];
  };

  const adicionarCelula = (linha, texto, classe = '') => {
    const celula = document.createElement('td');
    celula.className = classe;
    celula.textContent = texto;
    linha.appendChild(celula);
  };

  const criarDetalhes = (venda) => {
    const detalhes = document.createElement('div');
    detalhes.className = 'mt-3 pt-3 border-top';
    detalhes.hidden = true;

    const responsivo = document.createElement('div');
    responsivo.className = 'table-responsive';
    const tabela = document.createElement('table');
    tabela.className = 'table table-sm align-middle mb-2';

    const thead = document.createElement('thead');
    const cabecalho = document.createElement('tr');
    ['Produto', 'Quantidade', 'Preço unitário', 'Subtotal'].forEach((titulo) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = titulo;
      cabecalho.appendChild(th);
    });
    thead.appendChild(cabecalho);

    const tbody = document.createElement('tbody');
    venda.itens.forEach((item) => {
      const linha = document.createElement('tr');
      adicionarCelula(linha, item.nome);
      adicionarCelula(linha, String(item.quantidade));
      adicionarCelula(linha, moedaBRL.format(item.precoUnitario));
      adicionarCelula(linha, moedaBRL.format(item.quantidade * item.precoUnitario));
      tbody.appendChild(linha);
    });

    const tfoot = document.createElement('tfoot');
    const totalLinha = document.createElement('tr');
    const tituloTotal = document.createElement('th');
    tituloTotal.scope = 'row';
    tituloTotal.colSpan = 3;
    tituloTotal.textContent = 'Total da venda';
    totalLinha.appendChild(tituloTotal);
    adicionarCelula(totalLinha, moedaBRL.format(venda.total), 'fw-bold');
    tfoot.appendChild(totalLinha);

    tabela.append(thead, tbody, tfoot);
    responsivo.appendChild(tabela);
    detalhes.appendChild(responsivo);
    return detalhes;
  };

  const criarCardVenda = (venda) => {
    const card = document.createElement('article');
    card.className = 'panel p-3 p-md-4';

    const cabecalho = document.createElement('div');
    cabecalho.className = 'd-flex flex-column flex-lg-row justify-content-between gap-3';

    const identificacao = document.createElement('div');
    identificacao.className = 'd-flex flex-column gap-2';
    const titulo = document.createElement('h3');
    titulo.className = 'h5 fw-bold mb-0';
    const icone = document.createElement('i');
    icone.className = 'bi bi-receipt me-2';
    titulo.append(icone, document.createTextNode(`Venda ${venda.id}`));

    const pagamento = document.createElement('span');
    pagamento.className = 'badge rounded-pill text-bg-light border align-self-start';
    const iconePagamento = document.createElement('i');
    iconePagamento.className = 'bi bi-credit-card me-1';
    pagamento.append(iconePagamento, document.createTextNode(venda.pagamento));

    const data = document.createElement('time');
    data.className = 'text-secondary small';
    data.dateTime = venda.dataHora;
    const dataVenda = new Date(venda.dataHora);
    data.textContent = `${dataBR.format(dataVenda)} ${horaBR.format(dataVenda)}`;
    identificacao.append(titulo, pagamento, data);

    const acao = document.createElement('div');
    acao.className = 'd-flex flex-column flex-sm-row align-items-sm-center gap-3';
    const total = document.createElement('strong');
    total.className = 'fs-5 text-nowrap';
    total.textContent = moedaBRL.format(venda.total);

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn btn-primary-store btn-sm text-nowrap';
    botao.setAttribute('aria-expanded', 'false');
    const iconeBotao = document.createElement('i');
    iconeBotao.className = 'bi bi-eye me-1';
    botao.append(iconeBotao, document.createTextNode('Ver produtos'));

    const detalhes = criarDetalhes(venda);
    botao.addEventListener('click', () => {
      const expandido = botao.getAttribute('aria-expanded') === 'true';
      detalhes.hidden = expandido;
      botao.setAttribute('aria-expanded', String(!expandido));
      iconeBotao.className = expandido ? 'bi bi-eye me-1' : 'bi bi-eye-slash me-1';
      botao.lastChild.textContent = expandido ? 'Ver produtos' : 'Ocultar produtos';
    });

    acao.append(total, botao);
    cabecalho.append(identificacao, acao);
    card.append(cabecalho, detalhes);
    return card;
  };

  const renderizarVendas = () => {
    try {
      const vendasSalvas = window.NextFlowSales.listar();
      const vendas = vendasSalvas.length ? vendasSalvas : criarExemplos();
      vendas.sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora));
      lista.replaceChildren(...vendas.map(criarCardVenda));
      contador.textContent = `${vendas.length} ${vendas.length === 1 ? 'venda' : 'vendas'}`;
      descricao.textContent = vendasSalvas.length
        ? 'Vendas registradas no caixa.'
        : 'Exemplos de demonstração — serão substituídos quando houver vendas reais.';
    } catch (error) {
      console.error('Não foi possível carregar a lista de vendas.', error);
      lista.replaceChildren();
      const aviso = document.createElement('div');
      aviso.className = 'alert alert-danger mb-0';
      aviso.textContent = 'Não foi possível carregar as vendas salvas neste navegador.';
      lista.appendChild(aviso);
      contador.textContent = 'Erro ao carregar';
    }
  };

  renderizarVendas();
  window.addEventListener('storage', (event) => {
    if (event.key === window.NextFlowSales.storageKey || event.key === null) renderizarVendas();
  });
})();
