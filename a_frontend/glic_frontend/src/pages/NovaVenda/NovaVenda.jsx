import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Banknote, Check, CheckCircle2, CreditCard, FileText, Package, Plus, Search, ShieldCheck, ShoppingBag, Trash2, UserRound, CarFront, Film, Monitor, Wrench } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { listarProdutos } from "../../services/estoqueService";
import { listarServicos } from "../../services/servicosService";
import { obterRascunho, registrarVenda, salvarRascunho } from "../../services/vendasService";
import { configuracaoVazia } from "../../constants/vendas";
import { rotas } from "../../constants/rotas";
import Botao from "../../components/ui/Botao/Botao";
import Alerta from "../../components/ui/Alerta/Alerta";
import AcoesCabecalho from "../../components/layout/AcoesCabecalho/AcoesCabecalho";
import DialogoVenda from "../../components/vendas/DialogoVenda";
import "./NovaVenda.css";

const moeda = v => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const resumoConfig = c => [c?.servico, c?.tipoVeiculo, c?.area].filter(Boolean).join(" Â· ");
const novoToken = () => crypto.randomUUID();
const pagamentos = [
  { id: "PIX", nome: "Pix", Icon: ShieldCheck },
  { id: "CARTAO_CREDITO", nome: "CrÃ©dito", Icon: CreditCard },
  { id: "CARTAO_DEBITO", nome: "DÃ©bito", Icon: CreditCard },
  { id: "DINHEIRO", nome: "Dinheiro", Icon: Banknote }
];

function Etapas({ atual }) {
  const nomes = ["Itens e serviÃ§os", "Pagamento", "ConclusÃ£o"];
  return <ol className="venda-etapas" aria-label="Etapas da venda">{nomes.map((nome, index) => {
    const passo = index + 1;
    return <li key={nome} className={passo === atual ? "is-atual" : passo < atual ? "is-concluida" : ""} aria-current={passo === atual ? "step" : undefined}>
      <span className="venda-etapas__numero">{passo < atual ? <Check size={13} /> : passo}</span><span>{nome}</span>{passo < nomes.length && <span className="venda-etapas__linha" aria-hidden="true" />}
    </li>;
  })}</ol>;
}

export default function NovaVenda() {
  const { usuario } = useAuth();
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const idSolicitado = parametros.get("rascunho");
  const [produtos, setProdutos] = useState([]);
  const [servicos, setServicos] = useState([]);
  const [cliente, setCliente] = useState({ nome: "", telefone: "", veiculo: "", placa: "", tipoVeiculo: "Hatch / Sedan", area: "Vidros laterais + traseiro" });
  const [categoriaServico, setCategoriaServico] = useState("Insulfilm");
  const [servicoSelecionado, setServicoSelecionado] = useState("");
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todas as categorias");
  const [carrinho, setCarrinho] = useState([]);
  const [configuracao, setConfiguracao] = useState(configuracaoVazia);
  const [desconto, setDesconto] = useState("0");
  const [rascunhoId, setRascunhoId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [concluida, setConcluida] = useState(null);
  const [modal, setModal] = useState(null);
  const [etapa, setEtapa] = useState(1);
  const [pagamento, setPagamento] = useState("");
  const [tipoCartao, setTipoCartao] = useState("");
  const [recebimentoConfirmado, setRecebimentoConfirmado] = useState(false);
  const operacao = useRef(novoToken());
  const ocupado = useRef(false);
  const bloqueado = carregando || salvando || Boolean(concluida);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    Promise.all([listarProdutos(), listarServicos(), idSolicitado ? obterRascunho(idSolicitado, usuario) : Promise.resolve(null)]).then(([lista, listaServicos, rascunho]) => {
      if (!ativo) return;
      setProdutos(lista.map(p => ({ ...p })));
      setServicos(listaServicos);
      setCarrinho(rascunho?.itens || []);
      if (rascunho) setCliente({ nome: rascunho.cliente || "", telefone: rascunho.telefoneCliente || "", veiculo: rascunho.veiculo || "", placa: rascunho.placa || "", tipoVeiculo: rascunho.configuracao?.tipoVeiculo || "Hatch / Sedan", area: rascunho.configuracao?.area || "Vidros laterais + traseiro" });
      setConfiguracao(rascunho?.configuracao || configuracaoVazia());
      setDesconto(String(rascunho?.desconto ?? 0));
      setRascunhoId(rascunho?.id || null);
      operacao.current = rascunho?.operacaoId || novoToken();
      setAviso(rascunho ? `Rascunho ${rascunho.id} retomado. O estoque serÃ¡ conferido ao finalizar.` : "");
      setConcluida(null);
    }).catch(e => { if (ativo) setErro(e.message); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [idSolicitado, usuario]);

  const subtotal = carrinho.reduce((s, item) => s + Math.round(item.preco * 100) * item.quantidade, 0) / 100;
  const descontoNumero = Number(desconto);
  const descontoValido = desconto !== "" && Number.isFinite(descontoNumero) && descontoNumero >= 0 && descontoNumero <= subtotal;
  const total = descontoValido ? (Math.round(subtotal * 100) - Math.round(descontoNumero * 100)) / 100 : null;
  const preenchida = carrinho.length > 0 || Object.values(cliente).some(Boolean) || desconto !== "0";
  const categorias = useMemo(() => ["Todas as categorias", ...new Set(produtos.map(p => p.categoria).filter(Boolean))], [produtos]);
  const disponiveis = produtos.filter(p => (categoria === "Todas as categorias" || p.categoria === categoria) && (p.nome + " " + p.marca + " " + p.categoria).toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR")));
  const itemCount = carrinho.reduce((s, item) => s + item.quantidade, 0);

  useEffect(() => {
    const avisar = evento => { if (preenchida && !concluida) { evento.preventDefault(); evento.returnValue = ""; } };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [preenchida, concluida]);

  function editar() { setErro(""); setAviso(""); }
  function adicionar(produto) {
    if (bloqueado) return;
    editar();
    const quantidade = carrinho.filter(i => i.produtoId === produto.id).reduce((s, i) => s + i.quantidade, 0);
    if (quantidade >= produto.quantidade) { setErro(`Estoque disponÃ­vel de ${produto.nome}: ${produto.quantidade}.`); return; }
    const existente = carrinho.find(i => i.produtoId === produto.id && resumoConfig(i.configuracao) === resumoConfig(configuracao));
    setCarrinho(existente ? carrinho.map(i => i.id === existente.id ? { ...i, quantidade: i.quantidade + 1 } : i) : [...carrinho, { id: novoToken(), produtoId: produto.id, nome: produto.nome, categoria: produto.categoria, preco: produto.preco, quantidade: 1, unidade: produto.unidade, configuracao: { ...configuracao } }]);
  }
  function adicionarServico() {
    const servico = servicos.find(item => item.id === servicoSelecionado);
    if (!servico) return;
    setCarrinho(atual => [...atual, { id: novoToken(), produtoId: null, servicoId: servico.id, nome: servico.nome, categoria: servico.categoria, preco: servico.preco, quantidade: 1, unidade: "serviÃ§o", configuracao: { servico: servico.nome, tipoVeiculo: cliente.tipoVeiculo, area: cliente.area } }]);
    setConfiguracao({ servico: servico.nome, tipoVeiculo: cliente.tipoVeiculo, area: cliente.area });
    editar();
  }
  function alterarQuantidade(item, valor) {
    if (bloqueado) return;
    const numero = Number(valor);
    if (!Number.isSafeInteger(numero) || numero < 1) { setErro("Informe uma quantidade inteira maior que zero. Para excluir, use Remover."); return; }
    if (item.servicoId) return;
    const outros = carrinho.filter(i => i.produtoId === item.produtoId && i.id !== item.id).reduce((s, i) => s + i.quantidade, 0);
    const produto = produtos.find(p => p.id === item.produtoId);
    if (!produto || numero + outros > produto.quantidade) { setErro(`Quantidade total superior ao estoque disponÃ­vel para ${item.nome}.`); return; }
    editar(); setCarrinho(carrinho.map(i => i.id === item.id ? { ...i, quantidade: numero } : i));
  }
  function limpar() {
    setCarrinho([]); setConfiguracao(configuracaoVazia()); setDesconto("0"); setRascunhoId(null); setCliente({ nome: "", telefone: "", veiculo: "", placa: "", tipoVeiculo: "Hatch / Sedan", area: "Vidros laterais + traseiro" });
    setConcluida(null); setModal(null); setBusca(""); setEtapa(1); setPagamento(""); setTipoCartao(""); setRecebimentoConfirmado(false); editar(); operacao.current = novoToken();
  }
  function solicitarSaida() { if (preenchida) setModal("sair"); else navegar(rotas.vendas); }
  function sairSemSalvar() { setModal(null); navegar(rotas.vendas); }
  async function persistir(finalizar) {
    if (ocupado.current || concluida || carregando) return;
    ocupado.current = true; setSalvando(true); setModal(null); editar();
    try {
      if (finalizar) {
        const venda = await registrarVenda(carrinho, usuario, desconto, { operacaoId: operacao.current, rascunhoId, configuracao: { ...configuracao, tipoVeiculo: cliente.tipoVeiculo, area: cliente.area }, pagamento, cliente: cliente.nome, telefoneCliente: cliente.telefone, veiculo: cliente.veiculo, placa: cliente.placa });
        setConcluida(venda); setEtapa(3);
        try { setProdutos((await listarProdutos()).map(p => ({ ...p }))); }
        catch { setAviso("Venda registrada. NÃ£o foi possÃ­vel atualizar a disponibilidade do catÃ¡logo agora."); }
      } else {
        const rascunho = await salvarRascunho({ id: rascunhoId, operacaoId: operacao.current, itens: carrinho, desconto, configuracao: { ...configuracao, tipoVeiculo: cliente.tipoVeiculo, area: cliente.area }, cliente: cliente.nome, telefoneCliente: cliente.telefone, veiculo: cliente.veiculo, placa: cliente.placa }, usuario);
        setRascunhoId(rascunho.id);
        setAviso(`Rascunho ${rascunho.id} salvo. Retome em Vendas. Nenhum estoque ou lanÃ§amento financeiro foi alterado.`);
      }
    } catch (e) { setErro(e.message || "NÃ£o foi possÃ­vel salvar a venda."); }
    finally { ocupado.current = false; setSalvando(false); }
  }
  const servicosCategoria = servicos.filter(servico => servico.categoria === categoriaServico);
  const aside = <aside className="venda-resumo" aria-label="Resumo da venda">
    <div className="venda-resumo__topo"><div><h2>{etapa === 3 ? "Resumo da venda" : etapa === 2 ? "Resumo do pagamento" : "Resumo da venda"}</h2><p>{concluida ? `Pedido ${concluida.id} Â· ${itemCount} itens` : `${rascunhoId ? `Pedido ${rascunhoId}` : "Pedido em andamento"} Â· ${itemCount} itens`}</p></div><span className="venda-resumo__contador">{itemCount.toString().padStart(2, "0")}</span></div>
    {!carrinho.length ? <div className="venda-resumo__vazio"><ShoppingBag size={22} /><p>Adicione produtos para comeÃ§ar.</p></div> : <ul className="venda-resumo__itens">{carrinho.map(item => <li key={item.id}><div className="venda-resumo__item"><Package size={17} /><div><strong>{item.nome}</strong><small>{item.quantidade} {item.unidade || "un."}{resumoConfig(item.configuracao) ? ` Â· ${resumoConfig(item.configuracao)}` : ""}</small></div>{etapa === 1 && <button type="button" disabled={bloqueado} aria-label={`Remover ${item.nome}`} onClick={() => { editar(); setCarrinho(carrinho.filter(i => i.id !== item.id)); }}><Trash2 size={14} /></button>}</div>{etapa === 1 && <div className="venda-resumo__quantidade"><label>Qtd. <input type="number" min="1" step="1" value={item.quantidade} disabled={bloqueado} onChange={e => alterarQuantidade(item, e.target.value)} aria-label={`Quantidade de ${item.nome}`} /></label><strong>{moeda(item.preco * item.quantidade)}</strong></div>}{etapa !== 1 && <div className="venda-resumo__preco"><span>{item.quantidade} un.</span><strong>{moeda(item.preco * item.quantidade)}</strong></div>}</li>)}</ul>}
    <div className="venda-resumo__valores"><div><span>Subtotal</span><strong>{moeda(subtotal)}</strong></div>{etapa === 1 && <label>Desconto<input aria-label="Desconto em reais" type="number" min="0" max={subtotal} step="0.01" value={desconto} disabled={bloqueado} aria-invalid={!descontoValido} onChange={e => { editar(); setDesconto(e.target.value); }} /></label>}{descontoNumero > 0 && <div className="venda-resumo__desconto"><span>Desconto</span><strong>âˆ’ {moeda(descontoNumero)}</strong></div>}<div className="venda-resumo__total"><span>{etapa === 3 ? "Total recebido" : "Total a receber"}</span><strong>{total === null ? "â€”" : moeda(total)}</strong></div></div>
    {etapa === 2 && pagamento && <div className="venda-resumo__metodo"><CreditCard size={15} />{pagamento.startsWith("CARTAO_") ? pagamentos.find(p => p.id === pagamento)?.nome : pagamentos.find(p => p.id === pagamento)?.nome} Â· A confirmar</div>}
    {etapa === 2 && <p className="venda-resumo__nota"><ShieldCheck size={13} />O estoque serÃ¡ atualizado ao confirmar a venda.</p>}
    {etapa === 1 && <div className="venda-resumo__acoes"><Botao variante="terciario" desabilitado={bloqueado || !carrinho.length || !descontoValido} onClick={() => persistir(false)}>Salvar orÃ§amento</Botao><Botao desabilitado={bloqueado || !carrinho.length || !descontoValido} onClick={() => { setErro(""); setEtapa(2); }}>Ir para pagamento <ArrowRight size={15} /></Botao></div>}
    {etapa === 2 && <div className="venda-resumo__acoes"><Botao variante="terciario" desabilitado={bloqueado} onClick={() => setEtapa(1)}><ArrowLeft size={15} />Voltar para a venda</Botao><Botao desabilitado={bloqueado || !pagamento || !recebimentoConfirmado || !descontoValido} onClick={() => persistir(true)}>{salvando ? "Confirmandoâ€¦" : "Confirmar recebimento"}</Botao></div>}
    {etapa === 3 && concluida && <div className="venda-resumo__acoes"><Link className="ui-botao ui-botao--primario ui-botao--medio" to={rotas.comprovanteVenda(concluida.id)} state={{ origemVendas: {} }}><FileText size={15} />Visualizar comprovante</Link><Link className="venda-resumo__link" to={rotas.vendas}>Voltar para vendas</Link></div>}
  </aside>;

  return <section className={`pagina-nova-venda${etapa === 3 ? " pagina-nova-venda--concluida" : ""}`} aria-label="Fluxo de venda">
    <AcoesCabecalho><div className="nova-venda__acoes-cabecalho"><Botao variante="terciario" onClick={solicitarSaida} desabilitado={salvando}>Voltar para vendas</Botao>{etapa === 1 && <Botao variante="secundario" onClick={() => setModal("orcamento")} desabilitado={carregando}>Ver orÃ§amento</Botao>}</div></AcoesCabecalho>
    {erro && <Alerta variante="erro">{erro}</Alerta>}{aviso && <Alerta>{aviso} {rascunhoId && <Link to={rotas.comprovanteVenda(rascunhoId)}>Visualizar orÃ§amento</Link>} <Link to={rotas.vendas}>Ver vendas</Link></Alerta>}
    {etapa < 3 && <><header className="nova-venda__titulo"><div><h1>{etapa === 1 ? "Nova venda" : "Pagamento"}</h1><p>{etapa === 1 ? "Monte o pedido e organize a instalaÃ§Ã£o em um sÃ³ lugar." : "Confira os valores e registre o recebimento para concluir a venda."}</p></div>{rascunhoId && <span>VENDA {rascunhoId}</span>}</header><Etapas atual={etapa} /></>}
    {etapa === 1 && <div className="nova-venda__grade">
      <div className="nova-venda__catalogo">
        <section className="venda-card venda-identificacao"><div className="venda-card__cabecalho"><div><h2>Cliente e veÃ­culo</h2><p>Informe os dados que aparecerÃ£o no documento da venda.</p></div></div><div className="venda-identificacao__grade"><label>Nome do cliente<input value={cliente.nome} onChange={e => setCliente({ ...cliente, nome: e.target.value })} placeholder="Nome completo" /></label><label>Telefone<input value={cliente.telefone} onChange={e => setCliente({ ...cliente, telefone: e.target.value })} placeholder="(11) 99999-0000" /></label><label>Marca e modelo<input value={cliente.veiculo} onChange={e => setCliente({ ...cliente, veiculo: e.target.value })} placeholder="Ex.: Volkswagen Polo" /></label><label>Placa<input value={cliente.placa} onChange={e => setCliente({ ...cliente, placa: e.target.value.toUpperCase() })} placeholder="ABC1D23" maxLength="8" /></label></div></section>
        <section className="venda-card venda-config-card"><div className="venda-card__cabecalho"><div><h2>Configure o serviÃ§o</h2><p>Escolha a categoria, o tipo de veÃ­culo e a Ã¡rea de aplicaÃ§Ã£o.</p></div></div><div className="venda-config__opcoes">{[["Insulfilm", Film, "PelÃ­culas e proteÃ§Ã£o"], ["MultimÃ­dia", Monitor, "Ãudio e conectividade"], ["AcessÃ³rios", Wrench, "Conforto e seguranÃ§a"]].map(([nome, Icon, descricao]) => <button key={nome} className="venda-config__categoria" type="button" aria-pressed={categoriaServico === nome} onClick={() => { setCategoriaServico(nome); setServicoSelecionado(""); }}><Icon size={17}/><span><strong>{nome}</strong><small>{descricao}</small></span>{categoriaServico === nome && <Check size={14}/>}</button>)}</div><div className="venda-config__seletores"><label>Tipo de veÃ­culo<select value={cliente.tipoVeiculo} onChange={e => setCliente({ ...cliente, tipoVeiculo: e.target.value })}><option>Hatch / Sedan</option><option>SUV</option><option>Picape</option><option>UtilitÃ¡rio</option></select></label><label>Ãrea de aplicaÃ§Ã£o<select value={cliente.area} onChange={e => setCliente({ ...cliente, area: e.target.value })}><option>Vidros laterais</option><option>Vidro traseiro</option><option>Vidros laterais + traseiro</option><option>Para-brisa</option><option>AplicaÃ§Ã£o completa</option></select></label></div><div className="venda-config__adicionar"><label>ServiÃ§o do catÃ¡logo<select value={servicoSelecionado} onChange={e => setServicoSelecionado(e.target.value)}><option value="">Selecione um serviÃ§o</option>{servicosCategoria.map(s => <option key={s.id} value={s.id}>{s.nome} Â· {moeda(s.preco)}</option>)}</select></label><Botao variante="secundario" desabilitado={!servicoSelecionado || bloqueado} onClick={adicionarServico}><Plus size={14}/>Adicionar serviÃ§o</Botao></div></section>
        <section className="venda-card venda-produtos"><div className="venda-card__cabecalho"><div><h2>Produtos</h2><p>{carregando ? "Carregando catÃ¡logoâ€¦" : `${disponiveis.length} produtos disponÃ­veis`}</p></div></div><div className="venda-produtos__filtros"><label className="venda-produtos__busca"><Search size={15} /><span className="venda-sr-only">Buscar produto</span><input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por nome, marca ou categoria" /></label><label className="venda-produtos__categoria"><span className="venda-sr-only">Categoria</span><select value={categoria} onChange={e => setCategoria(e.target.value)}>{categorias.map(c => <option key={c}>{c}</option>)}</select></label></div>
          {carregando ? <p className="venda-produtos__estado" role="status">Carregando produtosâ€¦</p> : <div className="venda-produtos__lista">{disponiveis.map(p => { const selecionado = carrinho.some(i => i.produtoId === p.id); return <button className="venda-produtos__produto" key={p.id} type="button" aria-label={`${selecionado ? "Adicionar mais" : "Adicionar"} ${p.nome}`} aria-pressed={selecionado} disabled={bloqueado || p.quantidade < 1} onClick={() => adicionar(p)}><span className="venda-produtos__icone"><Package size={18} /></span><span className="venda-produtos__dados"><strong>{p.nome}</strong><small>{p.categoria} Â· {p.quantidade} {p.unidade} disponÃ­veis</small><b>{moeda(p.preco)}</b></span><span className="venda-produtos__adicionar">{selecionado ? <Check size={16} /> : <Plus size={16} />}</span></button>; })}</div>}
          {!carregando && !disponiveis.length && <p className="venda-produtos__estado">Nenhum produto encontrado para esta busca.</p>}
        </section>
      </div>{aside}
    </div>}
    {etapa === 2 && <div className="nova-venda__grade nova-venda__grade--pagamento"><div className="nova-venda__catalogo"><section className="venda-card venda-pagamento"><div className="venda-card__cabecalho"><div><h2>Forma de pagamento</h2><p>Selecione como o valor foi recebido.</p></div></div><div className="venda-pagamento__opcoes" role="group" aria-label="Forma de pagamento">{pagamentos.map(({ id, nome, Icon }) => { const selecionado = pagamento === id && (id !== "CARTAO" || tipoCartao === nome); return <button key={nome} type="button" className="venda-pagamento__opcao" aria-pressed={selecionado} onClick={() => { setPagamento(id); if (id === "CARTAO") setTipoCartao(nome); setRecebimentoConfirmado(false); }}><Icon size={17} /><span>{nome}</span>{selecionado && <Check size={15} />}</button>; })}</div>
          {pagamento && <div className="venda-pagamento__detalhes"><h3>Recebimento via {pagamento.startsWith("CARTAO_") ? pagamentos.find(p => p.id === pagamento)?.nome : pagamentos.find(p => p.id === pagamento)?.nome}</h3><p>Confira o valor recebido antes de registrar a venda.</p><div className="venda-pagamento__valor"><span>Valor a receber</span><strong>{moeda(total || 0)}</strong></div><label className="venda-pagamento__confirmacao"><input type="checkbox" checked={recebimentoConfirmado} onChange={e => setRecebimentoConfirmado(e.target.checked)} /><span>Confirmo que recebi {moeda(total || 0)}.</span></label></div>}
        </section><section className="venda-card venda-instalacao"><span className="venda-instalacao__icone"><Package size={17} /></span><div><strong>{configuracao.servico || "InstalaÃ§Ã£o a combinar"}</strong><p>{[configuracao.tipoVeiculo, configuracao.area].filter(Boolean).join(" Â· ") || "Os detalhes de instalaÃ§Ã£o nÃ£o foram informados."}</p><small>O agendamento deverÃ¡ ser combinado apÃ³s a confirmaÃ§Ã£o da venda.</small></div></section></div>{aside}</div>}
    {etapa === 3 && concluida && <div className="venda-conclusao"><div className="venda-conclusao__cabecalho"><span><CheckCircle2 size={22} /></span><small>PAGAMENTO CONFIRMADO</small><h1>Venda concluÃ­da!</h1><p>O recebimento foi registrado e o estoque foi atualizado.</p></div><div className="venda-conclusao__dados"><div><small>PEDIDO</small><strong>#{concluida.id}</strong><span>{new Date(concluida.data).toLocaleDateString("pt-BR")} Â· Vendedor: {concluida.usuarioNome || usuario?.nome}</span></div><div><small>CLIENTE E VEÃCULO</small><strong>NÃ£o informados</strong><span>O cadastro de cliente e veÃ­culo nÃ£o estÃ¡ disponÃ­vel neste fluxo.</span></div></div><h2>Itens da venda</h2><ul className="venda-conclusao__itens">{concluida.itens.map(item => <li key={item.id}><span>{item.quantidade} Ã— {item.nome}</span><strong>{moeda(item.preco * item.quantidade)}</strong></li>)}</ul><div className="venda-conclusao__total"><div><span>Total recebido via {concluida.pagamento === "PIX" ? "Pix" : concluida.pagamento === "CARTAO_CREDITO" ? "Crédito" : concluida.pagamento === "CARTAO_DEBITO" ? "Débito" : "Dinheiro"}</span><strong>{moeda(concluida.total)}</strong></div>{concluida.desconto > 0 && <small>Desconto de {moeda(concluida.desconto)} aplicado</small>}</div><Link className="ui-botao ui-botao--primario ui-botao--medio" to={rotas.comprovanteVenda(concluida.id)}><FileText size={15} />Visualizar comprovante</Link><p className="venda-conclusao__rodape">InstalaÃ§Ã£o a combinar com o cliente.</p></div>}
    {modal && <DialogoVenda classe={modal === "finalizar" ? "nova-venda__confirmacao" : ""} titulo={modal === "limpar" ? "Limpar venda?" : modal === "finalizar" ? "Confirmar venda?" : modal === "sair" ? "Sair da nova venda?" : "OrÃ§amento da venda"} onFechar={() => setModal(null)}>
      {modal === "limpar" ? <><p>Descartar os itens e as seleÃ§Ãµes desta tela? O estoque e o financeiro nÃ£o serÃ£o alterados.{rascunhoId && " O rascunho jÃ¡ salvo continuarÃ¡ no histÃ³rico."}</p><div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModal(null)}>Continuar editando</Botao><Botao onClick={limpar}>Confirmar limpeza</Botao></div></> : modal === "sair" ? <><p>HÃ¡ alteraÃ§Ãµes nÃ£o salvas. Ao sair, os itens e seleÃ§Ãµes desta tela serÃ£o perdidos. O estoque e o financeiro nÃ£o serÃ£o alterados.</p><div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModal(null)}>Cancelar</Botao><Botao onClick={sairSemSalvar}>Sair sem salvar</Botao></div></> : <><p>Cliente: {cliente.nome || "NÃ£o informado"}{cliente.telefone ? ` · ${cliente.telefone}` : ""} · VeÃ­culo: {[cliente.veiculo, cliente.placa].filter(Boolean).join(" · ") || "NÃ£o informado"}</p><p>ConfiguraÃ§Ã£o: {resumoConfig(configuracao) || `${categoriaServico} · ${cliente.tipoVeiculo} · ${cliente.area}`}</p><ul className="dialogo-venda__itens">{carrinho.map(i => <li key={i.id}><span>{i.nome} × {i.quantidade}<small>{resumoConfig(i.configuracao)}</small></span><strong>{moeda(i.preco * i.quantidade)}</strong></li>)}</ul>{!carrinho.length && <p>Nenhum item selecionado.</p>}<p>Subtotal: {moeda(subtotal)} · Desconto: {descontoValido ? moeda(descontoNumero) : "InvÃ¡lido"}</p><p>Total do orçamento: <strong>{total === null ? "Revise o desconto" : moeda(total)}</strong>.</p><p>Aguardando aprovação do cliente. Salvar não confirma pagamento, não altera o estoque e não cria receita.</p><div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModal(null)}>Fechar orçamento</Botao></div></>}
    </DialogoVenda>}
  </section>;
}
