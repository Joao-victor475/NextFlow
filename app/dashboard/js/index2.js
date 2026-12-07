(() => {
  const STORAGE_KEY = 'mercado_bom_preco_estoque';
  const formatBRL = (valor) =>
    Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const parseBRL = (texto) => {
    const limpo = String(texto || '')
      .replace(/[^\d,.-]/g, '')
      .replace(',', '.');
    const num = parseFloat(limpo);
    return Number.isNaN(num) ? 0 : num;
  };

  const produtosIniciais = [
    { id: 'produto-7891000500509', codigo_barras: '7891000500509', nome: 'Refrigerante Cola 350ml', preco: 4.50, quantidade: 20, emoji: '🥤', cor_fundo: '#F4DCDC' },
    { id: 'produto-7891001001009', codigo_barras: '7891001001009', nome: 'Chocolate ao Leite Barra 90g', preco: 7.50, quantidade: 20, emoji: '🍫', cor_fundo: '#EBDDD3' },
    { id: 'produto-7891002002002', codigo_barras: '7891002002002', nome: 'Salgadinho de Milho 140g', preco: 12.00, quantidade: 20, emoji: '🍿', cor_fundo: '#FBEFC6' },
    { id: 'produto-7891003003003', codigo_barras: '7891003003003', nome: 'Água Mineral sem Gás 500ml', preco: 2.50, quantidade: 20, emoji: '💧', cor_fundo: '#DCEBF4' },
    { id: 'produto-7891004004004', codigo_barras: '7891004004004', nome: 'Biscoito Recheado 120g', preco: 3.99, quantidade: 20, emoji: '🍪', cor_fundo: '#F6EBD9' },
    { id: 'produto-7891005005005', codigo_barras: '7891005005005', nome: 'Suco de Laranja 1L', preco: 8.90, quantidade: 20, emoji: '🍊', cor_fundo: '#FCE5C8' }
  ];

  const codigoInput = document.getElementById('codigo');
  const addBtn = document.querySelector('#caixa .scan-wrap .btn');
  const catalogContainer = document.querySelector('#caixa .row.row-cols-2.row-cols-md-3.g-3');
  const cartList = document.querySelector('#caixa .col-xl-6:last-child .panel .d-flex.flex-column.gap-3');
  const summaryEl = document.querySelector('#caixa .summary');
  const qtdTotalEl = summaryEl ? summaryEl.querySelector('.d-flex strong') : null;
  const totalValueEl = summaryEl ? summaryEl.querySelector('.total-value') : null;
  const cancelarLink = summaryEl ? summaryEl.querySelector('.btn-cancel') : null;
  const finalizarLink = summaryEl ? summaryEl.querySelector('.btn-primary-store') : null;
  const payValorEl = document.querySelector('#pagamento .topbar-pay .valor');
  const telaMaqEl = document.querySelector('#pagamento .tela-maq');
  const confirmarPagLink = document.querySelector('#pagamento a[href="#concluido"]');
  const reciboEl = document.querySelector('#concluido .recibo');
  const novaCompraLink = document.querySelector('#concluido a[href="#inicio"]');

  const persistirEstoque = (products) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  };

  const validarProdutos = (products) => {
    if (!Array.isArray(products) || products.some((product) =>
      !product || typeof product.id !== 'string' || typeof product.nome !== 'string' ||
      typeof product.codigo_barras !== 'string' || !Number.isFinite(Number(product.preco)) ||
      Number(product.preco) < 0 || !Number.isInteger(Number(product.quantidade)) ||
      Number(product.quantidade) < 0
    )) {
      throw new TypeError('Os dados do estoque estão inválidos.');
    }
    return products;
  };

  const carregarEstoque = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      persistirEstoque(produtosIniciais);
      return produtosIniciais.map((product) => ({ ...product }));
    }
    return validarProdutos(JSON.parse(stored));
  };

  let catalogo = [];
  try {
    catalogo = carregarEstoque();
  } catch (error) {
    console.error('Não foi possível carregar o estoque do PDV.', error);
    window.alert('Não foi possível carregar o estoque. Verifique o armazenamento do navegador e tente novamente.');
  }

  const catalogProductForCartItem = (item) =>
    catalogo.find((product) => product.id === item.id || product.codigo_barras === item.codigo || product.nome === item.nome);

  const lerCarrinhoInicial = () => {
    if (!cartList) return [];
    return Array.from(cartList.querySelectorAll('.cart-item')).map((item) => {
      const thumbEl = item.querySelector('.thumb');
      const nome = (item.querySelector('.nm')?.textContent || '').trim();
      const precoUnitario = parseBRL(item.querySelector('.nm + div')?.textContent);
      const quantidade = parseInt(item.querySelector('.qty strong')?.textContent || '1', 10) || 1;
      const emoji = (thumbEl?.textContent || '🛒').trim();
      const cor = thumbEl?.style.getPropertyValue('--c') || '#EEE';
      const prodCatalogo = catalogo.find((product) => product.nome === nome);
      return {
        id: prodCatalogo ? prodCatalogo.id : '',
        codigo: prodCatalogo ? prodCatalogo.codigo_barras : nome,
        nome,
        precoUnitario: prodCatalogo ? Number(prodCatalogo.preco) : precoUnitario,
        quantidade,
        emoji: prodCatalogo ? prodCatalogo.emoji || emoji : emoji,
        cor: prodCatalogo ? prodCatalogo.cor_fundo || cor : cor
      };
    });
  };

  const itensIniciais = lerCarrinhoInicial();
  let carrinho = itensIniciais.map((item) => ({ ...item }));

  const calcularTotais = () => {
    let qtdTotal = 0;
    let valorTotal = 0;
    for (const item of carrinho) {
      qtdTotal += item.quantidade;
      valorTotal += item.quantidade * item.precoUnitario;
    }
    return { qtdTotal, valorTotal };
  };

  const sincronizarPagamentoEResumo = (qtdTotal, valorTotal) => {
    const formatado = formatBRL(valorTotal);
    if (qtdTotalEl) qtdTotalEl.textContent = String(qtdTotal);
    if (totalValueEl) totalValueEl.textContent = formatado;
    if (payValorEl) payValorEl.textContent = formatado;
    if (telaMaqEl) telaMaqEl.innerHTML = `${formatado}<br>Aproxime ou insira`;
  };

  const renderCatalogo = () => {
    if (!catalogContainer) return;
    catalogContainer.replaceChildren();
    catalogo.forEach((product) => {
      const col = document.createElement('div');
      col.className = 'col';
      const card = document.createElement('a');
      card.href = '#caixa';
      card.className = 'prod';
      card.dataset.productId = product.id;

      const thumb = document.createElement('div');
      thumb.className = 'thumb';
      thumb.style.setProperty('--c', product.cor_fundo || '#EEE');
      thumb.textContent = product.emoji || '🛒';
      const name = document.createElement('div');
      name.className = 'nm';
      name.textContent = product.nome;
      const code = document.createElement('div');
      code.className = 'cod';
      code.textContent = `Código: ${product.codigo_barras}`;
      const price = document.createElement('div');
      price.className = 'pr';
      price.textContent = formatBRL(Number(product.preco));
      const stock = document.createElement('div');
      stock.className = 'small fw-bold mt-1';
      stock.textContent = Number(product.quantidade) > 0
        ? `Disponível: ${product.quantidade}`
        : 'Esgotado';
      if (Number(product.quantidade) <= 0) {
        card.classList.add('opacity-50');
        card.setAttribute('aria-disabled', 'true');
      }

      card.append(thumb, name, code, price, stock);
      col.appendChild(card);
      catalogContainer.appendChild(col);
    });
  };

  const renderCarrinho = () => {
    if (!cartList) return;
    cartList.replaceChildren();

    if (carrinho.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'text-center py-4 opacity-75 fs-5';
      vazio.textContent = 'Seu carrinho está vazio. Passe um código de barras ou toque em um produto.';
      cartList.appendChild(vazio);
    } else {
      carrinho.forEach((item, idx) => {
        const subtotal = item.quantidade * item.precoUnitario;
        const row = document.createElement('div');
        row.className = 'cart-item';

        const thumb = document.createElement('div');
        thumb.className = 'thumb';
        thumb.style.setProperty('--c', item.cor);
        thumb.textContent = item.emoji;

        const info = document.createElement('div');
        const nm = document.createElement('div');
        nm.className = 'nm';
        nm.textContent = item.nome;
        const unit = document.createElement('div');
        unit.className = 'opacity-75';
        unit.textContent = `${formatBRL(item.precoUnitario)} cada`;
        info.append(nm, unit);

        const trashBtn = document.createElement('button');
        trashBtn.type = 'button';
        trashBtn.className = 'btn-trash';
        trashBtn.setAttribute('aria-label', 'Remover item');
        trashBtn.innerHTML = '<i class="bi bi-trash3"></i>';
        trashBtn.addEventListener('click', () => {
          carrinho.splice(idx, 1);
          renderCarrinho();
        });

        const qtyBox = document.createElement('div');
        qtyBox.className = 'qty';
        qtyBox.style.gridColumn = '2';
        const minusBtn = document.createElement('button');
        minusBtn.type = 'button';
        minusBtn.className = 'btn';
        minusBtn.setAttribute('aria-label', 'Diminuir');
        minusBtn.textContent = '−';
        minusBtn.addEventListener('click', () => {
          if (item.quantidade > 1) item.quantidade -= 1;
          else carrinho.splice(idx, 1);
          renderCarrinho();
        });
        const qtdStrong = document.createElement('strong');
        qtdStrong.textContent = String(item.quantidade);
        const plusBtn = document.createElement('button');
        plusBtn.type = 'button';
        plusBtn.className = 'btn';
        plusBtn.setAttribute('aria-label', 'Aumentar');
        plusBtn.textContent = '+';
        const product = catalogProductForCartItem(item);
        const available = product ? Number(product.quantidade) : 0;
        plusBtn.disabled = !product || item.quantidade >= available;
        plusBtn.title = plusBtn.disabled ? 'Não há mais unidades disponíveis' : 'Aumentar quantidade';
        plusBtn.addEventListener('click', () => {
          let currentProduct;
          try {
            catalogo = carregarEstoque();
            currentProduct = catalogProductForCartItem(item);
          } catch (error) {
            console.error('Não foi possível validar o estoque do produto.', error);
            window.alert('Não foi possível validar o estoque. Tente novamente.');
            return;
          }
          if (!currentProduct || item.quantidade >= Number(currentProduct.quantidade)) {
            renderCatalogo();
            renderCarrinho();
            window.alert('Não há unidades suficientes deste produto em estoque.');
            return;
          }
          renderCatalogo();
          item.quantidade += 1;
          renderCarrinho();
        });
        qtyBox.append(minusBtn, qtdStrong, plusBtn);

        const subEl = document.createElement('div');
        subEl.className = 'fs-4 fw-bold text-end';
        subEl.textContent = formatBRL(subtotal);
        row.append(thumb, info, trashBtn, qtyBox, subEl);
        cartList.appendChild(row);
      });
    }

    const { qtdTotal, valorTotal } = calcularTotais();
    sincronizarPagamentoEResumo(qtdTotal, valorTotal);
  };

  const adicionarProdutoAoCarrinho = (product) => {
    if (!product) return;
    let freshInventory;
    try {
      freshInventory = carregarEstoque();
    } catch (error) {
      console.error('Não foi possível validar o estoque do produto.', error);
      window.alert('Não foi possível validar o estoque. Tente novamente.');
      return;
    }
    catalogo = freshInventory;
    renderCatalogo();
    const currentProduct = freshInventory.find((item) => item.id === product.id);
    if (!currentProduct || Number(currentProduct.quantidade) <= 0) {
      renderCarrinho();
      window.alert('Este produto está esgotado ou não está mais disponível.');
      return;
    }
    const existente = carrinho.find((item) => item.id === currentProduct.id);
    const quantidadeNoCarrinho = existente ? existente.quantidade : 0;
    if (quantidadeNoCarrinho >= Number(currentProduct.quantidade)) {
      renderCarrinho();
      window.alert(`Estoque insuficiente. Disponíveis: ${currentProduct.quantidade} unidade(s).`);
      return;
    }
    if (existente) {
      existente.quantidade += 1;
      existente.precoUnitario = Number(currentProduct.preco);
      existente.nome = currentProduct.nome;
      existente.emoji = currentProduct.emoji || '🛒';
      existente.cor = currentProduct.cor_fundo || '#EEE';
    } else {
      carrinho.push({
        id: currentProduct.id,
        codigo: currentProduct.codigo_barras,
        nome: currentProduct.nome,
        precoUnitario: Number(currentProduct.preco),
        quantidade: 1,
        emoji: currentProduct.emoji || '🛒',
        cor: currentProduct.cor_fundo || '#EEE'
      });
    }
    renderCarrinho();
  };

  const buscarEAdicionarPorCodigo = () => {
    if (!codigoInput) return;
    const raw = codigoInput.value.trim();
    if (!raw) {
      codigoInput.focus();
      return;
    }
    try {
      catalogo = carregarEstoque();
      renderCatalogo();
    } catch (error) {
      console.error('Não foi possível carregar o catálogo do estoque.', error);
      window.alert('Não foi possível carregar o estoque. Tente novamente.');
      return;
    }
    const digits = raw.replace(/\D+/g, '');
    const encontrado = catalogo.find((product) =>
      (digits && product.codigo_barras === digits) ||
      product.codigo_barras === raw ||
      product.nome.toLowerCase().includes(raw.toLowerCase())
    );
    if (encontrado) {
      adicionarProdutoAoCarrinho(encontrado);
      codigoInput.value = '';
    } else {
      codigoInput.select();
      window.alert('Produto não encontrado no estoque.');
    }
    codigoInput.focus();
  };

  if (catalogContainer) {
    catalogContainer.addEventListener('click', (event) => {
      const card = event.target.closest('.prod');
      if (!card) return;
      event.preventDefault();
      adicionarProdutoAoCarrinho(catalogo.find((product) => product.id === card.dataset.productId));
      if (codigoInput) codigoInput.focus();
    });
  }

  if (addBtn) addBtn.addEventListener('click', buscarEAdicionarPorCodigo);
  if (codigoInput) {
    codigoInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        buscarEAdicionarPorCodigo();
      }
    });
  }

  if (finalizarLink) {
    finalizarLink.addEventListener('click', (event) => {
      if (carrinho.length === 0) {
        event.preventDefault();
        if (codigoInput) codigoInput.focus();
      }
    });
  }

  const obterMetodoSelecionado = () => {
    const checked = document.querySelector('input[name="pagamento"]:checked');
    if (!checked) return { id: 'pm-pix', label: 'PIX', cls: 'met-pix' };
    const mapa = {
      'pm-pix': { id: 'pm-pix', label: 'PIX', cls: 'met-pix' },
      'pm-credito': { id: 'pm-credito', label: 'Cartão de Crédito', cls: 'met-credito' },
      'pm-debito': { id: 'pm-debito', label: 'Cartão de Débito', cls: 'met-debito' },
      'pm-vale': { id: 'pm-vale', label: 'Vale-Alimentação', cls: 'met-vale' }
    };
    return mapa[checked.id] || mapa['pm-pix'];
  };

  let vendaRegistrada = false;
  let numeroVendaAtual = '';

  const prepararBaixaEstoque = () => {
    const estoqueAnterior = localStorage.getItem(STORAGE_KEY);
    if (estoqueAnterior === null) throw new Error('O estoque não foi inicializado.');
    const currentInventory = validarProdutos(JSON.parse(estoqueAnterior));
    const quantitiesById = new Map();
    carrinho.forEach((item) => {
      const product = currentInventory.find((entry) =>
        entry.id === item.id || entry.codigo_barras === item.codigo
      );
      if (!product) throw new Error(`O produto "${item.nome}" não está mais cadastrado.`);
      quantitiesById.set(product.id, (quantitiesById.get(product.id) || 0) + item.quantidade);
    });
    currentInventory.forEach((product) => {
      const requested = quantitiesById.get(product.id) || 0;
      if (requested > Number(product.quantidade)) {
        throw new Error(`Estoque insuficiente para "${product.nome}". Disponíveis: ${product.quantidade}; no carrinho: ${requested}.`);
      }
    });
    const updatedInventory = currentInventory.map((product) => ({
      ...product,
      quantidade: Number(product.quantidade) - (quantitiesById.get(product.id) || 0)
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedInventory));
    return { estoqueAnterior, updatedInventory };
  };

  const atualizarRecibo = () => {
    if (!reciboEl) return;
    const { valorTotal } = calcularTotais();
    const metodo = obterMetodoSelecionado();
    if (!vendaRegistrada) {
      if (!window.NextFlowSales) throw new Error('O armazenamento de vendas não foi carregado.');
      numeroVendaAtual = `#${String(Math.floor(10000000 + Math.random() * 90000000))}`;
      const baixa = prepararBaixaEstoque();
      try {
        window.NextFlowSales.salvar({
          id: numeroVendaAtual,
          dataHora: new Date().toISOString(),
          pagamento: metodo.label,
          total: valorTotal,
          itens: carrinho.map((item) => ({
            nome: item.nome,
            quantidade: item.quantidade,
            precoUnitario: item.precoUnitario,
            subtotal: item.quantidade * item.precoUnitario
          }))
        });
      } catch (error) {
        try {
          localStorage.setItem(STORAGE_KEY, baixa.estoqueAnterior);
        } catch (rollbackError) {
          console.error('Não foi possível restaurar o estoque após falha no registro da venda.', rollbackError);
        }
        throw error;
      }
      catalogo = baixa.updatedInventory;
      vendaRegistrada = true;
      renderCatalogo();
    }

    reciboEl.replaceChildren();
    const addLinha = (esq, dir, extraClass = '') => {
      const linha = document.createElement('div');
      linha.className = extraClass ? `l ${extraClass}` : 'l';
      const left = document.createElement('span');
      left.textContent = esq;
      const right = document.createElement('span');
      if (typeof dir === 'string') right.textContent = dir;
      else right.appendChild(dir);
      linha.append(left, right);
      reciboEl.appendChild(linha);
    };

    const vendaStrong = document.createElement('strong');
    vendaStrong.textContent = numeroVendaAtual;
    addLinha('Venda', vendaStrong);
    carrinho.forEach((item) => {
      addLinha(`${item.quantidade}x ${item.nome}`, formatBRL(item.quantidade * item.precoUnitario));
    });
    const pagStrong = document.createElement('strong');
    const badge = document.createElement('span');
    badge.className = `met ${metodo.cls}`;
    badge.textContent = metodo.label;
    pagStrong.appendChild(badge);
    addLinha('Pagamento', pagStrong);
    addLinha('Total', formatBRL(valorTotal), 'tot');
  };

  if (confirmarPagLink) {
    confirmarPagLink.addEventListener('click', (event) => {
      concluirPagamento(event);
    });
  }

  const concluirPagamento = (event) => {
    try {
      atualizarRecibo();
    } catch (error) {
      if (event) event.preventDefault();
      else if (window.location.hash === '#concluido') window.history.replaceState(null, '', '#pagamento');
      console.error('Não foi possível concluir a venda.', error);
      window.alert(error instanceof Error ? error.message : 'Não foi possível registrar a venda. Verifique o armazenamento e tente novamente.');
    }
  };

  const resetarVenda = () => {
    carrinho = [];
    vendaRegistrada = false;
    numeroVendaAtual = '';
    if (codigoInput) codigoInput.value = '';
    const pixRadio = document.getElementById('pm-pix');
    if (pixRadio) pixRadio.checked = true;
    renderCarrinho();
  };

  if (cancelarLink) cancelarLink.addEventListener('click', resetarVenda);
  if (novaCompraLink) novaCompraLink.addEventListener('click', resetarVenda);

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    try {
      catalogo = event.newValue === null
        ? []
        : validarProdutos(JSON.parse(event.newValue));
      renderCatalogo();
      renderCarrinho();
    } catch (error) {
      console.error('Não foi possível sincronizar o estoque do PDV.', error);
      window.alert('O estoque foi atualizado com dados inválidos. Recarregue o PDV e verifique o cadastro.');
    }
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#concluido' && !vendaRegistrada) concluirPagamento();
    if (window.location.hash === '#caixa' && codigoInput) {
      setTimeout(() => codigoInput.focus(), 50);
    }
  });

  renderCatalogo();
  renderCarrinho();
})();
