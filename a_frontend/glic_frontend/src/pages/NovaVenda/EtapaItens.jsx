import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Car, Check, CircleCheck, Minus, Pencil, Plus, Search, SlidersHorizontal, StickyNote, Trash2, User } from "lucide-react";
import { codigoProduto, salvarOrcamento } from "../../services/vendasService";
import { precoServico, servicosInstalacao, tiposVeiculo } from "../../constants/vendas";
import ModalVenda from "../../components/vendas/ModalVenda";
import { moeda } from "./pagamento";
import { IconeProduto, centavos, iconesServico, lerValor, normalizar, novoId } from "./utilitarios";
import ModalCliente from "./ModalCliente";

const LIMITE_CATALOGO = 8;
const dois = n => String(n).padStart(2, "0");
const unidades = (quantidade, unidade) => quantidade + " " + (unidade || "un.") + (quantidade === 1 ? " disponível" : " disponíveis");

export default function EtapaItens({ estado, atualizar, produtos, carregando, usuario, numero, totais, onAviso }) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [modal, setModal] = useState(null);
  const [mostrarObservacao, setMostrarObservacao] = useState(Boolean(estado.observacao));
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState(null);
  const buscaRef = useRef(null);
  const { itens } = estado;

  useEffect(() => {
    const atalho = evento => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  const categorias = useMemo(() => [...new Set(produtos.map(p => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")), [produtos]);
  const disponiveis = produtos.filter(p => p.quantidade > 0).length;
  const filtrados = useMemo(() => {
    const termo = normalizar(busca.trim());
    return produtos.filter(p => (!categoria || p.categoria === categoria)
      && (!termo || normalizar([p.nome, p.categoria, p.marca, codigoProduto(p)].join(" ")).includes(termo)));
  }, [produtos, busca, categoria]);
  const visiveis = mostrarTodos || busca || categoria ? filtrados : filtrados.slice(0, LIMITE_CATALOGO);

  function limparMensagem() { setMensagem(null); onAviso(""); }
  const noCarrinho = produtoId => itens.find(i => i.tipo === "produto" && i.produtoId === produtoId);

  function alternarProduto(produto) {
    limparMensagem();
    const existente = noCarrinho(produto.id);
    if (existente) { atualizar({ itens: itens.filter(i => i.id !== existente.id) }); return; }
    if (produto.quantidade < 1) return;
    atualizar({ itens: [...itens, { id: novoId(), tipo: "produto", produtoId: produto.id, codigo: codigoProduto(produto), nome: produto.nome, detalhe: codigoProduto(produto) + (produto.marca ? " · " + produto.marca : ""), categoria: produto.categoria, unidade: produto.unidade, quantidade: 1, preco: produto.preco }] });
  }
  function alterarQuantidade(item, delta) {
    limparMensagem();
    const estoque = produtos.find(p => p.id === item.produtoId)?.quantidade ?? item.quantidade;
    const quantidade = Math.min(Math.max(1, item.quantidade + delta), item.tipo === "produto" ? estoque : 99);
    atualizar({ itens: itens.map(i => (i.id === item.id ? { ...i, quantidade } : i)) });
  }
  const remover = item => { limparMensagem(); atualizar({ itens: itens.filter(i => i.id !== item.id) }); };

  // ----- Serviço de instalação -----
  const servico = estado.servico;
  const definicao = servicosInstalacao.find(s => s.valor === servico?.valor);
  const precoAtual = servico ? precoServico(servico.valor, servico.tipoVeiculo) : null;
  const detalheServico = servico ? [servico.tipoVeiculo, servico.area].filter(Boolean).join(" · ") : "";
  const servicoNaVenda = servico && itens.some(i => i.tipo === "servico" && i.servico?.valor === servico.valor && i.servico?.tipoVeiculo === servico.tipoVeiculo && i.servico?.area === servico.area);

  function escolherServico(valor) {
    limparMensagem();
    const def = servicosInstalacao.find(s => s.valor === valor);
    atualizar({ servico: { valor, tipoVeiculo: servico?.tipoVeiculo || tiposVeiculo[0].valor, area: def.areas[0] } });
  }
  function adicionarServico() {
    if (!servico || precoAtual == null || servicoNaVenda) return;
    limparMensagem();
    atualizar({ itens: [...itens, { id: novoId(), tipo: "servico", nome: definicao.nome, detalhe: detalheServico, quantidade: 1, preco: precoAtual, servico: { ...servico } }] });
  }

  // ----- Avulso / observação / orçamento -----
  function adicionarAvulso({ nome, preco }) {
    atualizar({ itens: [...itens, { id: novoId(), tipo: "servico", nome, detalhe: "Serviço avulso", quantidade: 1, preco, servico: null }] });
    setModal(null);
  }
  async function salvar() {
    if (salvando) return;
    setSalvando(true); limparMensagem();
    try {
      const orcamento = await salvarOrcamento({ id: estado.orcamentoId, cliente: estado.cliente, veiculo: estado.veiculo, itens, desconto: totais.desconto, observacao: estado.observacao }, usuario);
      atualizar({ orcamentoId: orcamento.id });
      setMensagem({ tipo: "sucesso", texto: "Orçamento " + orcamento.id + " salvo. Ele aparece em Vendas como “Aguardando aprovação”." });
    } catch (erro) {
      setMensagem({ tipo: "erro", texto: erro.message });
    } finally {
      setSalvando(false);
    }
  }

  const { subtotal, descontoValido, total } = totais;
  const cliente = estado.cliente;
  const veiculo = estado.veiculo;
  const temCliente = Boolean(cliente.nome || cliente.telefone);
  const temVeiculo = Boolean(veiculo.modelo || veiculo.placa || veiculo.ano || veiculo.cor);
  const pendencia = !itens.length ? "Adicione produtos ou serviços para continuar." : !descontoValido ? "O desconto deve ficar entre zero e o subtotal." : "";

  return <div className="nv-grade">
    <div className="nv-coluna">
      {/* Cliente e veículo */}
      <section className="vd-cartao nv-cliente" aria-label="Cliente e veículo">
        <div className="nv-cliente__bloco">
          <span className="nv-cliente__rotulo"><User size={16} aria-hidden="true" />Cliente</span>
          {temCliente ? <><strong className="nv-cliente__nome">{cliente.nome || "Nome não informado"}</strong><span className="nv-cliente__extra">{cliente.telefone || "Telefone não informado"}</span></>
            : <><strong className="nv-cliente__nome nv-cliente__nome--vazio">Cliente não informado</strong><span className="nv-cliente__extra">Opcional, aparece no comprovante</span></>}
        </div>
        <div className="nv-cliente__bloco">
          <span className="nv-cliente__rotulo"><Car size={16} aria-hidden="true" />Veículo</span>
          {temVeiculo ? <><strong className="nv-cliente__nome">{veiculo.modelo || "Modelo não informado"}</strong>
            <span className="nv-cliente__extra">{[veiculo.ano, veiculo.cor].filter(Boolean).join(" · ") || "Ano e cor não informados"}{veiculo.placa && <span className="nv-placa">{veiculo.placa}</span>}</span></>
            : <><strong className="nv-cliente__nome nv-cliente__nome--vazio">Veículo não informado</strong><span className="nv-cliente__extra">Modelo, ano, cor e placa</span></>}
        </div>
        <div className="nv-cliente__lado">
          <button type="button" className="vd-botao vd-botao--contorno vd-botao--pequeno" onClick={() => setModal("cliente")}><Pencil size={16} aria-hidden="true" />{temCliente || temVeiculo ? "Alterar" : "Informar"}</button>
          <span className="nv-cliente__vendedor">Vendedor: {usuario?.nome || "—"}</span>
        </div>
      </section>

      {/* Configure o serviço */}
      <section className="vd-cartao nv-secao" aria-labelledby="nv-servico-titulo">
        <div className="nv-secao__topo">
          <h3 id="nv-servico-titulo">Configure o serviço</h3>
          <p>Instalação vinculada ao veículo do cliente</p>
        </div>
        <div className="nv-servicos" role="radiogroup" aria-labelledby="nv-servico-titulo">
          {servicosInstalacao.map(opcao => {
            const Icone = iconesServico[opcao.valor];
            const ativo = servico?.valor === opcao.valor;
            return <label key={opcao.valor} className={"nv-servico" + (ativo ? " nv-servico--ativo" : "")}>
              <input type="radio" name="nv-servico" className="vd-sr" value={opcao.valor} checked={ativo} onChange={() => escolherServico(opcao.valor)} />
              <Icone size={22} aria-hidden="true" />
              <span><strong>{opcao.rotulo}</strong><small>{opcao.descricao}</small></span>
              {ativo && <CircleCheck className="nv-servico__marca" size={20} aria-hidden="true" />}
            </label>;
          })}
        </div>
        <div className="nv-linha-2">
          <label className="vd-campo">
            <span>Tipo de veículo</span>
            <select className="vd-entrada" value={servico?.tipoVeiculo || ""} disabled={!servico} onChange={e => atualizar({ servico: { ...servico, tipoVeiculo: e.target.value } })}>
              {!servico && <option value="">Escolha um serviço</option>}
              {tiposVeiculo.map(t => <option key={t.valor} value={t.valor}>{t.valor}</option>)}
            </select>
          </label>
          <label className="vd-campo">
            <span>Área de aplicação</span>
            <select className="vd-entrada" value={servico?.area || ""} disabled={!servico} onChange={e => atualizar({ servico: { ...servico, area: e.target.value } })}>
              {!servico && <option value="">Escolha um serviço</option>}
              {(definicao?.areas || []).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        </div>
        <div className="nv-servico-resumo">
          <span>{servico ? definicao.nome + " · " + moeda(precoAtual) : "Selecione um serviço para ver o valor da instalação."}</span>
          {servico && (servicoNaVenda
            ? <span className="nv-servico-resumo__ok"><Check size={16} aria-hidden="true" />Adicionada à venda</span>
            : <button type="button" className="vd-botao vd-botao--contorno vd-botao--pequeno" onClick={adicionarServico}><Plus size={16} aria-hidden="true" />Adicionar à venda</button>)}
        </div>
      </section>

      {/* Produtos */}
      <section className="vd-cartao nv-secao" aria-labelledby="nv-produtos-titulo">
        <div className="nv-secao__topo">
          <h3 id="nv-produtos-titulo">Produtos</h3>
          <p>{carregando ? "Carregando…" : disponiveis + (disponiveis === 1 ? " produto disponível" : " produtos disponíveis")}</p>
        </div>
        <div className="nv-filtros">
          <label className="nv-busca">
            <Search size={18} aria-hidden="true" />
            <span className="vd-sr">Buscar produto</span>
            <input ref={buscaRef} type="search" value={busca} placeholder="Buscar por nome, código ou categoria" onChange={e => setBusca(e.target.value)} />
            <kbd aria-hidden="true">Ctrl K</kbd>
          </label>
          <label className="nv-categoria">
            <SlidersHorizontal size={18} aria-hidden="true" />
            <span className="vd-sr">Categoria</span>
            <select value={categoria} onChange={e => setCategoria(e.target.value)}>
              <option value="">Todas as categorias</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="nv-catalogo__legenda" aria-hidden="true"><span>Catálogo da loja</span><span>Preço unitário</span></div>
        {carregando ? <p className="nv-vazio" role="status">Carregando produtos do estoque…</p>
          : !filtrados.length ? <p className="nv-vazio">{produtos.length ? "Nenhum produto encontrado para esta busca." : "Nenhum produto cadastrado no estoque."}</p>
          : <ul className="nv-catalogo">
            {visiveis.map(produto => {
              const item = noCarrinho(produto.id);
              const esgotado = produto.quantidade < 1;
              return <li key={produto.id} className={"nv-produto" + (item ? " nv-produto--selecionado" : "") + (esgotado ? " nv-produto--esgotado" : "")}>
                <span className="nv-produto__icone">{produto.imagem ? <img src={produto.imagem} alt="" /> : <IconeProduto produto={produto} />}</span>
                <span className="nv-produto__dados">
                  <strong>{produto.nome}</strong>
                  <small>{codigoProduto(produto)} · {esgotado ? "Sem estoque" : unidades(produto.quantidade, produto.unidade)}</small>
                  <span className="nv-produto__preco">{moeda(produto.preco)}</span>
                </span>
                <button type="button" className={"nv-produto__acao" + (item ? " nv-produto__acao--ok" : "")} disabled={esgotado && !item} aria-pressed={Boolean(item)} aria-label={(item ? "Remover " : "Adicionar ") + produto.nome + (item ? " da venda" : " à venda")} onClick={() => alternarProduto(produto)}>
                  {item ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                </button>
              </li>;
            })}
          </ul>}
        {!busca && !categoria && filtrados.length > LIMITE_CATALOGO && <button type="button" className="vd-botao vd-botao--texto nv-mais" onClick={() => setMostrarTodos(v => !v)}>{mostrarTodos ? "Mostrar menos" : "Mostrar todos os " + filtrados.length + " produtos"}</button>}
      </section>
    </div>

    {/* Resumo */}
    <aside className="vd-cartao nv-resumo" aria-labelledby="nv-resumo-titulo">
      <div className="nv-resumo__topo">
        <div>
          <h3 id="nv-resumo-titulo">Resumo da venda</h3>
          <p>{(estado.orcamentoId ? "Orçamento " + estado.orcamentoId : "Pedido " + (numero || "novo")) + " · Atendimento no balcão"}</p>
        </div>
        <span className="nv-contador" aria-label={itens.length + " itens"}>{dois(itens.length)}</span>
      </div>

      {itens.length ? <ul className="nv-itens">
        {itens.map(item => {
          const produto = item.tipo === "produto" ? produtos.find(p => p.id === item.produtoId) : null;
          const Icone = item.tipo === "servico" ? (iconesServico[item.servico?.valor] || Plus) : null;
          return <li key={item.id} className="nv-item">
            <span className="nv-item__icone">{Icone ? <Icone size={18} aria-hidden="true" /> : <IconeProduto produto={produto || item} tamanho={18} />}</span>
            <div className="nv-item__corpo">
              <div className="nv-item__linha">
                <strong>{item.nome}</strong>
                <button type="button" className="vd-icone-botao nv-item__remover" aria-label={"Remover " + item.nome} onClick={() => remover(item)}><Trash2 size={16} aria-hidden="true" /></button>
              </div>
              {item.detalhe && <small>{item.detalhe}</small>}
              <div className="nv-item__linha">
                {item.tipo === "produto" ? <div className="nv-quantidade" role="group" aria-label={"Quantidade de " + item.nome}>
                  <button type="button" aria-label="Diminuir" disabled={item.quantidade <= 1} onClick={() => alterarQuantidade(item, -1)}><Minus size={14} aria-hidden="true" /></button>
                  <span aria-live="polite">{item.quantidade}</span>
                  <button type="button" aria-label="Aumentar" disabled={item.quantidade >= (produto?.quantidade ?? item.quantidade)} onClick={() => alterarQuantidade(item, 1)}><Plus size={14} aria-hidden="true" /></button>
                </div> : <span className="vd-selo vd-selo--neutro">Serviço</span>}
                <strong className="nv-item__valor">{moeda((centavos(item.preco) * item.quantidade) / 100)}</strong>
              </div>
            </div>
          </li>;
        })}
      </ul> : <p className="nv-resumo__vazio">Nenhum item ainda. Escolha produtos do catálogo ou configure um serviço.</p>}

      <button type="button" className="vd-botao vd-botao--contorno vd-botao--bloco" onClick={() => setModal("avulso")}><Plus size={18} aria-hidden="true" />Adicionar serviço avulso</button>
      {mostrarObservacao ? <label className="vd-campo nv-observacao">
        <span>Observação do pedido</span>
        <textarea className="vd-entrada" maxLength={300} rows={3} autoFocus={!estado.observacao} value={estado.observacao} placeholder="Ex.: cliente volta às 15h para retirar." onChange={e => atualizar({ observacao: e.target.value })} />
      </label> : <button type="button" className="nv-observacao-botao" onClick={() => setMostrarObservacao(true)}><StickyNote size={16} aria-hidden="true" />Adicionar observação ao pedido</button>}

      <dl className="nv-totais">
        <div><dt>Subtotal</dt><dd>{moeda(subtotal)}</dd></div>
        <div className="nv-totais__desconto">
          <dt><label htmlFor="nv-desconto">Desconto</label></dt>
          <dd>
            <span className="vd-entrada-moeda" aria-invalid={!descontoValido || undefined}><span>R$</span><input id="nv-desconto" inputMode="decimal" autoComplete="off" placeholder="0,00" value={estado.desconto} aria-invalid={!descontoValido || undefined} aria-describedby={!descontoValido ? "nv-desconto-erro" : undefined} onChange={e => atualizar({ desconto: e.target.value.replace(/[^\d.,]/g, "") })} /></span>
          </dd>
        </div>
        {!descontoValido && <p className="vd-erro-campo" id="nv-desconto-erro">O desconto deve ficar entre R$ 0,00 e {moeda(subtotal)}.</p>}
        <div className="nv-totais__total"><dt>Total da venda</dt><dd>{total === null ? "—" : moeda(total)}</dd></div>
      </dl>
      <p className="nv-resumo__nota">Pagamento definido na próxima etapa</p>

      {mensagem && <p className={"vd-aviso vd-aviso--" + mensagem.tipo} role={mensagem.tipo === "erro" ? "alert" : "status"}>{mensagem.texto}</p>}
      <div className="nv-resumo__acoes">
        <button type="button" className="vd-botao vd-botao--primario vd-botao--bloco" disabled={Boolean(pendencia) || carregando} onClick={() => { limparMensagem(); atualizar(atual => ({ etapa: 2, pagamento: { ...atual.pagamento, confirmado: false } })); }}><ArrowRight size={18} aria-hidden="true" />Ir para pagamento</button>
        <button type="button" className="vd-botao vd-botao--contorno vd-botao--bloco" disabled={Boolean(pendencia) || salvando} onClick={salvar}>{salvando ? "Salvando…" : estado.orcamentoId ? "Atualizar orçamento" : "Salvar orçamento"}</button>
        {pendencia && <p className="nv-resumo__pendencia">{pendencia}</p>}
      </div>
    </aside>

    {modal === "cliente" && <ModalCliente cliente={cliente} veiculo={veiculo} onFechar={() => setModal(null)} onSalvar={dados => { atualizar(dados); setModal(null); }} />}
    {modal === "avulso" && <ModalAvulso onFechar={() => setModal(null)} onSalvar={adicionarAvulso} />}
  </div>;
}

function ModalAvulso({ onFechar, onSalvar }) {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [tentou, setTentou] = useState(false);
  const preco = lerValor(valor);
  const nomeValido = nome.trim().length >= 3;
  const precoValido = valor.trim() !== "" && Number.isFinite(preco) && preco > 0 && preco <= 100000;
  function enviar(evento) {
    evento.preventDefault();
    setTentou(true);
    if (nomeValido && precoValido) onSalvar({ nome: nome.trim(), preco: centavos(preco) / 100 });
  }
  return <ModalVenda titulo="Adicionar serviço avulso" descricao="Use para serviços fora do catálogo, como mão de obra extra." onFechar={onFechar}>
    <form className="vd-modal__grade" onSubmit={enviar} noValidate>
      <label className="vd-campo vd-campo--largo">
        <span>Descrição do serviço</span>
        <input className="vd-entrada" maxLength={80} value={nome} aria-invalid={tentou && !nomeValido || undefined} placeholder="Ex.: Regulagem de faróis" onChange={e => setNome(e.target.value)} />
        {tentou && !nomeValido && <span className="vd-erro-campo">Informe ao menos 3 caracteres.</span>}
      </label>
      <label className="vd-campo vd-campo--largo">
        <span>Valor (R$)</span>
        <input className="vd-entrada" inputMode="decimal" value={valor} aria-invalid={tentou && !precoValido || undefined} placeholder="0,00" onChange={e => setValor(e.target.value.replace(/[^\d.,]/g, ""))} />
        {tentou && !precoValido && <span className="vd-erro-campo">Informe um valor maior que zero.</span>}
      </label>
      <div className="vd-modal__acoes vd-campo--largo">
        <button type="button" className="vd-botao vd-botao--contorno" onClick={onFechar}>Cancelar</button>
        <button type="submit" className="vd-botao vd-botao--escuro">Adicionar à venda</button>
      </div>
    </form>
  </ModalVenda>;
}
