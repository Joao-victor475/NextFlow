      (() => {
        const formatBRL = (valor) =>
          valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        const parseBRL = (texto) => {
          const limpo = String(texto || '')
            .replace(/[^\d,.-]/g, '')
            .replace(',', '.');
          const num = parseFloat(limpo);
          return Number.isNaN(num) ? 0 : num;
        };

        const codigoInput = document.getElementById('codigo');
        const addBtn = document.querySelector('#caixa .scan-wrap .btn');
        const catalogCards = Array.from(document.querySelectorAll('#caixa .prod'));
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

        const catalogo = catalogCards.map((card) => {
          const thumbEl = card.querySelector('.thumb');
          const nome = (card.querySelector('.nm')?.textContent || '').trim();
          const codigo = (card.querySelector('.cod')?.textContent || '').replace(/\D+/g, '').trim();
          const preco = parseBRL(card.querySelector('.pr')?.textContent);
          const emoji = (thumbEl?.textContent || '🛒').trim();
          const cor = thumbEl?.style.getPropertyValue('--c') || '#EEE';
          return { codigo, nome, preco, emoji, cor };
        });

        const lerCarrinhoInicial = () => {
          if (!cartList) return [];
          return Array.from(cartList.querySelectorAll('.cart-item')).map((item) => {
            const thumbEl = item.querySelector('.thumb');
            const nome = (item.querySelector('.nm')?.textContent || '').trim();
            const precoUnitario = parseBRL(item.querySelector('.nm + div')?.textContent);
            const quantidade = parseInt(item.querySelector('.qty strong')?.textContent || '1', 10) || 1;
            const emoji = (thumbEl?.textContent || '🛒').trim();
            const cor = thumbEl?.style.getPropertyValue('--c') || '#EEE';
            const prodCatalogo = catalogo.find((p) => p.nome === nome);
            return {
              codigo: prodCatalogo ? prodCatalogo.codigo : nome,
              nome,
              precoUnitario,
              quantidade,
              emoji,
              cor
            };
          });
        };

        const clonarItens = (lista) => lista.map((i) => ({ ...i }));
        const itensIniciais = lerCarrinhoInicial();
        let carrinho = clonarItens(itensIniciais);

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
          if (telaMaqEl) {
            telaMaqEl.innerHTML = `${formatado}<br>Aproxime ou insira`;
          }
        };

        const renderCarrinho = () => {
          if (!cartList) return;
          cartList.innerHTML = '';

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
              info.appendChild(nm);
              info.appendChild(unit);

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
                if (item.quantidade > 1) {
                  item.quantidade -= 1;
                } else {
                  carrinho.splice(idx, 1);
                }
                renderCarrinho();
              });

              const qtdStrong = document.createElement('strong');
              qtdStrong.textContent = String(item.quantidade);

              const plusBtn = document.createElement('button');
              plusBtn.type = 'button';
              plusBtn.className = 'btn';
              plusBtn.setAttribute('aria-label', 'Aumentar');
              plusBtn.textContent = '+';
              plusBtn.addEventListener('click', () => {
                item.quantidade += 1;
                renderCarrinho();
              });

              qtyBox.appendChild(minusBtn);
              qtyBox.appendChild(qtdStrong);
              qtyBox.appendChild(plusBtn);

              const subEl = document.createElement('div');
              subEl.className = 'fs-4 fw-bold text-end';
              subEl.textContent = formatBRL(subtotal);

              row.appendChild(thumb);
              row.appendChild(info);
              row.appendChild(trashBtn);
              row.appendChild(qtyBox);
              row.appendChild(subEl);

              cartList.appendChild(row);
            });
          }

          const { qtdTotal, valorTotal } = calcularTotais();
          sincronizarPagamentoEResumo(qtdTotal, valorTotal);
        };

        const adicionarProdutoAoCarrinho = (prod) => {
          if (!prod) return;
          const existente = carrinho.find(
            (i) => (i.codigo && prod.codigo && i.codigo === prod.codigo) || i.nome === prod.nome
          );
          if (existente) {
            existente.quantidade += 1;
          } else {
            carrinho.push({
              codigo: prod.codigo || prod.nome,
              nome: prod.nome,
              precoUnitario: prod.precoUnitario ?? prod.preco,
              quantidade: 1,
              emoji: prod.emoji || '🛒',
              cor: prod.cor || '#EEE'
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
          const digits = raw.replace(/\D+/g, '');
          const encontrado = catalogo.find(
            (p) =>
              (digits && p.codigo === digits) ||
              p.codigo === raw ||
              p.nome.toLowerCase().includes(raw.toLowerCase())
          );

          if (encontrado) {
            adicionarProdutoAoCarrinho(encontrado);
            codigoInput.value = '';
          } else {
            codigoInput.select();
          }
          codigoInput.focus();
        };

        catalogCards.forEach((card, index) => {
          card.addEventListener('click', (ev) => {
            ev.preventDefault();
            adicionarProdutoAoCarrinho(catalogo[index]);
            if (codigoInput) codigoInput.focus();
          });
        });

        if (addBtn) {
          addBtn.addEventListener('click', buscarEAdicionarPorCodigo);
        }
        if (codigoInput) {
          codigoInput.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') {
              ev.preventDefault();
              buscarEAdicionarPorCodigo();
            }
          });
        }

        if (finalizarLink) {
          finalizarLink.addEventListener('click', (ev) => {
            if (carrinho.length === 0) {
              ev.preventDefault();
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

        const atualizarRecibo = () => {
          if (!reciboEl) return;
          const { valorTotal } = calcularTotais();
          const metodo = obterMetodoSelecionado();
          if (!vendaRegistrada) {
            numeroVendaAtual = `#${String(Math.floor(10000000 + Math.random() * 90000000))}`;
            if (!window.NextFlowSales) {
              throw new Error('O armazenamento de vendas não foi carregado.');
            }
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
            vendaRegistrada = true;
          }

          reciboEl.innerHTML = '';

          const addLinha = (esq, dir, extraClass = '') => {
            const linha = document.createElement('div');
            linha.className = extraClass ? `l ${extraClass}` : 'l';
            if (typeof esq === 'string') {
              const s1 = document.createElement('span');
              s1.textContent = esq;
              linha.appendChild(s1);
            } else {
              linha.appendChild(esq);
            }
            if (typeof dir === 'string') {
              const s2 = document.createElement('span');
              s2.textContent = dir;
              linha.appendChild(s2);
            } else {
              linha.appendChild(dir);
            }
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
          confirmarPagLink.addEventListener('click', (ev) => {
            try {
              atualizarRecibo();
            } catch (error) {
              ev.preventDefault();
              console.error('Não foi possível registrar a venda.', error);
              alert('Não foi possível registrar a venda. Verifique o armazenamento do navegador e tente novamente.');
            }
          });
        }

        const resetarVenda = () => {
          carrinho = clonarItens(itensIniciais);
          vendaRegistrada = false;
          numeroVendaAtual = '';
          if (codigoInput) codigoInput.value = '';
          const pixRadio = document.getElementById('pm-pix');
          if (pixRadio) pixRadio.checked = true;
          renderCarrinho();
        };

        if (cancelarLink) {
          cancelarLink.addEventListener('click', resetarVenda);
        }
        if (novaCompraLink) {
          novaCompraLink.addEventListener('click', resetarVenda);
        }

        const aoMudarTela = () => {
          if (window.location.hash === '#caixa' && codigoInput) {
            setTimeout(() => codigoInput.focus(), 50);
          }
        };
        window.addEventListener('hashchange', aoMudarTela);

        renderCarrinho();
      })();
    
