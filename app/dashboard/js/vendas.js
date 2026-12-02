(() => {
  const STORAGE_KEY = 'nextflow:vendas';
  const METODOS_PAGAMENTO = new Set([
    'PIX',
    'Cartão de Crédito',
    'Cartão de Débito',
    'Vale-Alimentação'
  ]);
  const meses = [
    { month: 'Jan', fullMonth: 'Janeiro' },
    { month: 'Fev', fullMonth: 'Fevereiro' },
    { month: 'Mar', fullMonth: 'Março' },
    { month: 'Abr', fullMonth: 'Abril' },
    { month: 'Mai', fullMonth: 'Maio' },
    { month: 'Jun', fullMonth: 'Junho' },
    { month: 'Jul', fullMonth: 'Julho' },
    { month: 'Ago', fullMonth: 'Agosto' },
    { month: 'Set', fullMonth: 'Setembro' },
    { month: 'Out', fullMonth: 'Outubro' },
    { month: 'Nov', fullMonth: 'Novembro' },
    { month: 'Dez', fullMonth: 'Dezembro' }
  ];

  const normalizarVenda = (venda) => {
    if (!venda || typeof venda !== 'object') {
      throw new Error('Uma venda salva está em formato inválido.');
    }

    const dataHora = venda.dataHora || venda.createdAt;
    const pagamento = venda.pagamento || venda.paymentMethod;
    const itensOriginais = venda.itens || venda.items;
    const total = Number(venda.total);
    if (!venda.id || !dataHora || !METODOS_PAGAMENTO.has(pagamento) ||
        !Number.isFinite(total) || total < 0 || !Array.isArray(itensOriginais)) {
      throw new Error('Uma venda salva está incompleta.');
    }

    const itens = itensOriginais.map((item) => {
      if (!item || typeof item !== 'object') {
        throw new Error('Um produto de uma venda salva está em formato inválido.');
      }
      const quantidade = Number(item.quantidade);
      const precoUnitario = Number(item.precoUnitario);
      if (!item.nome || !Number.isFinite(quantidade) || quantidade <= 0 ||
          !Number.isFinite(precoUnitario) || precoUnitario < 0) {
        throw new Error('Um produto de uma venda salva está em formato inválido.');
      }
      return {
        nome: item.nome,
        quantidade,
        precoUnitario,
        subtotal: quantidade * precoUnitario
      };
    });

    const data = new Date(dataHora);
    if (Number.isNaN(data.getTime())) {
      throw new Error('A data de uma venda salva está em formato inválido.');
    }

    return {
      id: String(venda.id).startsWith('#') ? String(venda.id) : `#${venda.id}`,
      dataHora: data.toISOString(),
      pagamento,
      total,
      itens
    };
  };

  const listar = () => {
    const vendas = localStorage.getItem(STORAGE_KEY);
    if (!vendas) return [];

    const parsed = JSON.parse(vendas);
    if (!Array.isArray(parsed)) {
      throw new Error('Os dados salvos das vendas estão em formato inválido.');
    }
    return parsed.map(normalizarVenda);
  };

  const salvar = (venda) => {
    const vendaNormalizada = normalizarVenda(venda);
    const vendas = listar();
    if (vendas.some((item) => item.id === vendaNormalizada.id)) {
      throw new Error(`Já existe uma venda com o identificador ${vendaNormalizada.id}.`);
    }
    vendas.push(vendaNormalizada);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendas));
  };

  const anosDisponiveis = () => {
    const anos = new Set([String(new Date().getFullYear())]);
    listar().forEach((venda) => {
      const data = new Date(venda.dataHora);
      if (!Number.isNaN(data.getTime())) anos.add(String(data.getFullYear()));
    });
    return Array.from(anos).sort((a, b) => Number(b) - Number(a));
  };

  const dadosDoAno = (ano, metaMensal = 80000) => {
    const vendasPorMes = new Array(12).fill(0);
    listar().forEach((venda) => {
      const data = new Date(venda.dataHora);
      if (Number.isNaN(data.getTime()) || data.getFullYear() !== Number(ano)) return;
      const total = Number(venda.total);
      if (Number.isFinite(total) && total >= 0) {
        vendasPorMes[data.getMonth()] += total;
      }
    });

    return meses.map((mes, index) => ({
      ...mes,
      sales: vendasPorMes[index],
      target: metaMensal
    }));
  };

  window.NextFlowSales = Object.freeze({
    storageKey: STORAGE_KEY,
    listar,
    salvar,
    anosDisponiveis,
    dadosDoAno
  });
})();
