import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CircleCheck, FileText, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { listarProdutos } from "../../services/estoqueService";
import { obterRascunho, registrarVenda, salvarRascunho } from "../../services/vendasService";
import { tiposServico, tiposVeiculo, formasPagamento, maximoParcelas, maximoSemJuros } from "../../constants/vendas";
import { rotas } from "../../constants/rotas";
import { textos } from "../../constants/textos";
import Botao from "../../components/ui/Botao/Botao";
import Alerta from "../../components/ui/Alerta/Alerta";
import AcoesCabecalho from "../../components/layout/AcoesCabecalho/AcoesCabecalho";
import DialogoVenda from "../../components/vendas/DialogoVenda";
import SelectLista from "./SelectLista";
import { calcularParcelas, moeda, resumoParcela, rotuloParcela, taxaJurosTexto } from "./pagamento";
import "./NovaVenda.css";

const novoToken = () => crypto.randomUUID();
const hoje = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const dataBr = valor => (valor ? valor.split("-").reverse().join("/") : "—");
const centavos = valor => Math.round(valor * 100);
const quantidadeTexto = (quantidade, unidade) => quantidade + " " + (unidade || "un.");

export default function NovaVenda() {
  const { usuario } = useAuth();
  const [parametros] = useSearchParams();
  const idSolicitado = parametros.get("rascunho");
  const [produtos, setProdutos] = useState([]);
  const [dataVenda, setDataVenda] = useState(hoje);
  const [servico, setServico] = useState("");
  const [veiculo, setVeiculo] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [carrinho, setCarrinho] = useState([]);
  const [desconto, setDesconto] = useState("0");
  const [forma, setForma] = useState("");
  const [parcelas, setParcelas] = useState(1);
  const [rascunhoId, setRascunhoId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [concluida, setConcluida] = useState(null);
  const [modal, setModal] = useState(null);
  const operacao = useRef(novoToken());
  const ocupado = useRef(false);
  const produtoRef = useRef(null);
  const bloqueado = carregando || salvando || Boolean(concluida);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    Promise.all([listarProdutos(), idSolicitado ? obterRascunho(idSolicitado, usuario) : Promise.resolve(null)]).then(([lista, rascunho]) => {
      if (!ativo) return;
      setProdutos(lista.map(p => ({ ...p })));
      setCarrinho(rascunho?.itens || []);
      setServico(rascunho?.configuracao?.servico || "");
      setVeiculo(rascunho?.configuracao?.tipoVeiculo || "");
      setDesconto(String(rascunho?.desconto ?? 0));
      setDataVenda(rascunho?.dataVenda || hoje());
      setForma(rascunho?.pagamentoSelecao?.forma || "");
      setParcelas(rascunho?.pagamentoSelecao?.parcelas || 1);
      setRascunhoId(rascunho?.id || null);
      operacao.current = rascunho?.operacaoId || novoToken();
      setAviso(rascunho ? "Rascunho " + rascunho.id + " retomado. O estoque será conferido ao finalizar." : "");
      setConcluida(null);
    }).catch(e => { if (ativo) setErro(e.message); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [idSolicitado, usuario]);

  const subtotal = carrinho.reduce((s, item) => s + centavos(item.preco) * item.quantidade, 0) / 100;
  const descontoNumero = Number(desconto);
  const descontoValido = desconto !== "" && Number.isFinite(descontoNumero) && descontoNumero >= 0 && descontoNumero <= subtotal;
  const total = descontoValido ? (centavos(subtotal) - centavos(descontoNumero)) / 100 : null;
  const opcoesParcelas = useMemo(() => calcularParcelas(total ?? 0), [total]);
  const parcelaEscolhida = forma === "CREDITO" ? opcoesParcelas[parcelas - 1] : null;
  const dataValida = Boolean(dataVenda) && dataVenda <= hoje();
  const configuracao = { servico: servico.trim(), tipoVeiculo: veiculo.trim(), area: "" };
  const preenchida = carrinho.length > 0 || Boolean(servico || veiculo || produtoId || forma) || desconto !== "0" || dataVenda !== hoje();
  const pendencia = !carrinho.length ? "" : !descontoValido ? "Informe um desconto entre zero e o subtotal." : !dataValida ? "Informe uma data de venda que não esteja no futuro." : !forma ? "Selecione a forma de pagamento para finalizar." : "";
  const pagamento = forma ? { forma, parcelas: forma === "CREDITO" ? parcelas : 1 } : null;
  const resumoPagamento = !forma ? "Não informado" : forma === "CREDITO" ? "Crédito · " + resumoParcela(parcelaEscolhida) : formasPagamento.find(f => f.valor === forma)?.rotulo;

  useEffect(() => {
    const avisar = evento => { if (preenchida && !concluida) { evento.preventDefault(); evento.returnValue = ""; } };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [preenchida, concluida]);

  function editar() { setErro(""); setAviso(""); }
  function adicionar() {
    if (bloqueado) return;
    editar();
    const produto = produtos.find(p => p.id === produtoId);
    if (!produto) {
      setErro("Selecione um produto do estoque para adicionar o serviço.");
      produtoRef.current?.querySelector("button")?.focus();
      return;
    }
    const noCarrinho = carrinho.filter(i => i.produtoId === produto.id).reduce((s, i) => s + i.quantidade, 0);
    if (noCarrinho >= produto.quantidade) { setErro("Estoque disponível de " + produto.nome + ": " + quantidadeTexto(produto.quantidade, produto.unidade) + "."); return; }
    const chave = JSON.stringify(configuracao);
    const existente = carrinho.find(i => i.produtoId === produto.id && JSON.stringify({ servico: i.configuracao?.servico || "", tipoVeiculo: i.configuracao?.tipoVeiculo || "", area: "" }) === chave);
    setCarrinho(existente
      ? carrinho.map(i => (i.id === existente.id ? { ...i, quantidade: i.quantidade + 1 } : i))
      : [...carrinho, { id: novoToken(), produtoId: produto.id, nome: produto.nome, categoria: produto.categoria, preco: produto.preco, quantidade: 1, unidade: produto.unidade, configuracao: { ...configuracao } }]);
  }
  function remover(item) { if (bloqueado) return; editar(); setCarrinho(carrinho.filter(i => i.id !== item.id)); }
  function limpar() {
    setCarrinho([]); setServico(""); setVeiculo(""); setProdutoId(""); setDesconto("0"); setForma(""); setParcelas(1);
    setDataVenda(hoje()); setRascunhoId(null); setConcluida(null); setModal(null); editar(); operacao.current = novoToken();
  }
  async function persistir(finalizar) {
    if (ocupado.current || concluida || carregando) return;
    ocupado.current = true; setSalvando(true); setModal(null); editar();
    try {
      if (finalizar) {
        const venda = await registrarVenda(carrinho, usuario, desconto, { operacaoId: operacao.current, rascunhoId, configuracao, pagamento, dataVenda });
        // A venda foi aceita pela API; recarrega a disponibilidade exibida.
        setProdutos((await listarProdutos()).map(p => ({ ...p })));
        setConcluida(venda);
      } else {
        const rascunho = await salvarRascunho({ id: rascunhoId, operacaoId: operacao.current, itens: carrinho, desconto, configuracao, pagamento, dataVenda }, usuario);
        setRascunhoId(rascunho.id);
        setAviso("Rascunho " + rascunho.id + " salvo. Retome em Vendas. Nenhum estoque ou lançamento financeiro foi alterado.");
      }
    } catch (e) { setErro(e.message || "Não foi possível salvar a venda."); }
    finally { ocupado.current = false; setSalvando(false); }
  }

  const opcoesProduto = produtos.map(p => ({ valor: p.id, rotulo: p.nome, detalhe: p.quantidade > 0 ? moeda(p.preco) + " · " + quantidadeTexto(p.quantidade, p.unidade) : "Sem estoque", desabilitado: p.quantidade < 1 }));
  const opcoesForma = formasPagamento.map(f => ({ valor: f.valor, rotulo: f.rotulo }));
  const opcoesParcela = opcoesParcelas.map(o => ({ valor: o.quantidade, rotulo: rotuloParcela(o), resumo: resumoParcela(o), detalhe: o.comJuros ? "Com juros · " + taxaJurosTexto : "Sem juros" }));
  const estoqueAtual = concluida ? [...new Set(concluida.itens.map(i => i.produtoId))].map(id => produtos.find(p => p.id === id)).filter(Boolean).map(p => p.nome + ", " + quantidadeTexto(p.quantidade, p.unidade) + " disponíveis").join(". ") : "";

  return <section className="pagina-nova-venda" aria-label={textos.novaVenda.titulo}>
    <AcoesCabecalho>
      <Botao variante="secundario" className="nova-venda__orcamento" onClick={() => setModal("orcamento")} desabilitado={carregando}><FileText size={20} aria-hidden="true" />Ver orçamento</Botao>
    </AcoesCabecalho>

    {erro && <Alerta variante="erro">{erro}</Alerta>}
    {aviso && <Alerta>{aviso} <Link to={rotas.vendas}>Ver vendas</Link></Alerta>}
    {concluida && <div className="nova-venda__confirmacao" role="status">
      <div className="nova-venda__confirmacao-topo">
        <CircleCheck size={20} aria-hidden="true" />
        <strong>{textos.novaVenda.sucesso}</strong>
        <nav aria-label="Após a venda"><Link className="nova-venda__botao-claro" to={rotas.estoque}>Estoque</Link><Link className="nova-venda__botao-claro" to={rotas.dashboard}>Financeiro</Link></nav>
      </div>
      {estoqueAtual && <p>Estoque atual: {estoqueAtual}.</p>}
      <p>{textos.novaVenda.receitaRegistrada} {moeda(concluida.total)} registrada no financeiro.</p>
    </div>}

    <div className="nova-venda__grade">
      <form className="nova-venda__cartao nova-venda__dados" aria-labelledby="nova-venda-dados" onSubmit={e => e.preventDefault()}>
        <div className="nova-venda__identificacao">
          <h2 id="nova-venda-dados">Dados da venda</h2>
          <p className="nova-venda__subtitulo">Informe a data e os dados do serviço para registrar a venda.</p>
        </div>

        <div className="nova-venda__campo">
          <label htmlFor="nv-data">Data da venda</label>
          <input id="nv-data" className="nv-campo nv-campo--data" type="date" value={dataVenda} max={hoje()} required disabled={bloqueado} aria-invalid={!dataValida || undefined} onChange={e => { editar(); setDataVenda(e.target.value); }} />
        </div>

        <div className="nova-venda__linha">
          <div className="nova-venda__campo">
            <label htmlFor="nv-servico">Serviço</label>
            <input id="nv-servico" className="nv-campo" list="nv-servicos" maxLength={80} placeholder="Digite o serviço realizado" value={servico} disabled={bloqueado} onChange={e => { editar(); setServico(e.target.value); }} />
            <datalist id="nv-servicos">{tiposServico.map(s => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="nova-venda__campo">
            <label htmlFor="nv-veiculo">Veículo</label>
            <input id="nv-veiculo" className="nv-campo" list="nv-veiculos" maxLength={80} placeholder="Digite o veículo" value={veiculo} disabled={bloqueado} onChange={e => { editar(); setVeiculo(e.target.value); }} />
            <datalist id="nv-veiculos">{tiposVeiculo.map(v => <option key={v} value={v} />)}</datalist>
          </div>
        </div>

        <div className="nova-venda__campo" ref={produtoRef}>
          <span className="nova-venda__rotulo" id="nv-produto-rotulo">Produto</span>
          <SelectLista id="nv-produto" rotuloId="nv-produto-rotulo" descricaoId="nv-produto-ajuda" valor={produtoId} opcoes={opcoesProduto} placeholder={carregando ? "Carregando produtos…" : "Selecione um produto do estoque"} desabilitado={bloqueado} onChange={valor => { editar(); setProdutoId(valor); }} />
          <p className="nova-venda__ajuda" id="nv-produto-ajuda">Produtos cadastrados no estoque. Itens sem estoque ficam indisponíveis.</p>
        </div>

        <fieldset className="nova-venda__pagamento" disabled={bloqueado}>
          <legend>Pagamento</legend>
          <div className="nova-venda__linha">
            <div className="nova-venda__campo">
              <span className="nova-venda__rotulo" id="nv-forma-rotulo">Forma de pagamento</span>
              <SelectLista id="nv-forma" rotuloId="nv-forma-rotulo" descricaoId="nv-pagamento-ajuda" valor={forma} opcoes={opcoesForma} placeholder="Selecione a forma de pagamento" desabilitado={bloqueado} onChange={valor => { editar(); setForma(valor); if (valor !== "CREDITO") setParcelas(1); }} />
            </div>
            {forma === "CREDITO" && <div className="nova-venda__campo">
              <span className="nova-venda__rotulo" id="nv-parcelas-rotulo">Parcelas</span>
              <SelectLista id="nv-parcelas" rotuloId="nv-parcelas-rotulo" descricaoId="nv-pagamento-ajuda" valor={parcelas} opcoes={opcoesParcela} placeholder="Selecione as parcelas" desabilitado={bloqueado} rodape="Última parcela ajusta os centavos." onChange={valor => { editar(); setParcelas(valor); }} />
            </div>}
          </div>
          <div className="nova-venda__ajuda" id="nv-pagamento-ajuda">
            {forma === "CREDITO" ? <>
              <p>Total da venda: {total === null ? "—" : moeda(total)} · 1x a {maximoSemJuros}x sem juros.</p>
              <p>{maximoSemJuros + 1}x a {maximoParcelas}x com juros de {taxaJurosTexto} (Tabela Price).</p>
              {parcelaEscolhida?.comJuros && <p>Total no cartão: {moeda(parcelaEscolhida.totalPago)} · juros de {moeda(parcelaEscolhida.totalPago - (total ?? 0))} pagos pelo cliente.</p>}
            </> : <p>No crédito, selecione de 1x a {maximoParcelas}x.</p>}
          </div>
          <div className="nova-venda__linha">
            <div className="nova-venda__campo">
              <label htmlFor="nv-desconto">Desconto (R$)</label>
              <input id="nv-desconto" className="nv-campo" type="number" inputMode="decimal" min="0" max={subtotal} step="0.01" value={desconto} disabled={bloqueado} aria-invalid={!descontoValido || undefined} aria-describedby={!descontoValido ? "nv-desconto-erro" : undefined} onChange={e => { editar(); setDesconto(e.target.value); }} />
              {!descontoValido && <p className="nova-venda__erro-campo" id="nv-desconto-erro" role="alert">Informe um desconto entre zero e o subtotal.</p>}
            </div>
            <div className="nova-venda__campo nova-venda__campo--vazio" aria-hidden="true" />
          </div>
        </fieldset>
      </form>

      <aside className="nova-venda__resumo" aria-label="Resumo da venda">
        <section className="nova-venda__cartao nova-venda__itens" aria-labelledby="nova-venda-itens">
          <div className="nova-venda__itens-topo">
            <h2 id="nova-venda-itens">Itens da venda</h2>
            <button type="button" className="nova-venda__botao-escuro" disabled={!preenchida || salvando || carregando} onClick={() => setModal("limpar")}>Limpar</button>
          </div>
          <hr />
          {carrinho.length > 0 && <ul className="nova-venda__lista">{carrinho.map(item => {
            const imagem = produtos.find(p => p.id === item.produtoId)?.imagem;
            return <li key={item.id} className="nova-venda__item">
              <span className="nova-venda__item-imagem">{imagem ? <img src={imagem} alt="" /> : <Package size={20} aria-hidden="true" />}</span>
              <span className="nova-venda__item-dados"><strong>{item.nome}</strong><small title={item.configuracao?.tipoVeiculo ? "Veículo: " + item.configuracao.tipoVeiculo : undefined}>{quantidadeTexto(item.quantidade, item.unidade)} · {item.configuracao?.servico || "Serviço não informado"}</small></span>
              <strong className="nova-venda__item-valor">{moeda(item.preco * item.quantidade)}</strong>
              <button type="button" className="nova-venda__item-remover" disabled={bloqueado} onClick={() => remover(item)} aria-label={"Remover " + item.nome}><Trash2 size={16} aria-hidden="true" /></button>
            </li>;
          })}</ul>}
          {!carrinho.length && <div className="nova-venda__vazio"><ShoppingBag size={24} aria-label="Nenhum item adicionado" /></div>}
          <button type="button" className="nova-venda__adicionar" disabled={bloqueado} onClick={adicionar}><Plus size={20} aria-hidden="true" />Adicionar serviço</button>
        </section>

        <section className="nova-venda__cartao nova-venda__totais" aria-label="Totais da venda">
          <dl>
            <div><dt>Subtotal</dt><dd>{moeda(subtotal)}</dd></div>
            <div><dt>Desconto</dt><dd>{descontoValido ? moeda(descontoNumero) : "—"}</dd></div>
            <div className="nova-venda__total"><dt>Total</dt><dd>{total === null ? "—" : moeda(total)}</dd></div>
          </dl>
          {pendencia && !concluida && <p className="nova-venda__pendencia" role="status">{pendencia}</p>}
          <div className="nova-venda__acoes">
            <button type="button" className="nova-venda__botao-escuro" disabled={bloqueado || !preenchida || !descontoValido} onClick={() => persistir(false)}>Salvar</button>
            <Botao className="nova-venda__finalizar" desabilitado={bloqueado || !carrinho.length || Boolean(pendencia)} onClick={() => setModal("finalizar")}>{salvando ? "Salvando…" : concluida ? "Venda finalizada" : textos.novaVenda.finalizar}</Botao>
          </div>
        </section>
      </aside>
    </div>

    {modal && <DialogoVenda titulo={modal === "limpar" ? "Limpar venda?" : modal === "finalizar" ? "Confirmar venda?" : "Orçamento da venda"} onFechar={() => setModal(null)}>
      {modal === "limpar" ? <>
        <p>Descartar os itens e os dados desta tela? O estoque e o financeiro não serão alterados.{rascunhoId && " O rascunho já salvo continuará no histórico."}</p>
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModal(null)}>Continuar editando</Botao><Botao onClick={limpar}>Confirmar limpeza</Botao></div>
      </> : <>
        {modal === "orcamento" && <>
          <ul className="dialogo-venda__itens">{carrinho.map(i => <li key={i.id}><span>{i.nome} × {i.quantidade}<small>{[i.configuracao?.servico, i.configuracao?.tipoVeiculo].filter(Boolean).join(" · ")}</small></span><strong>{moeda(i.preco * i.quantidade)}</strong></li>)}</ul>
          {!carrinho.length && <p>Nenhum item adicionado.</p>}
          <p>Subtotal: {moeda(subtotal)} · Desconto: {descontoValido ? moeda(descontoNumero) : "Inválido"}</p>
        </>}
        <p>Data da venda: {dataBr(dataVenda)} · Pagamento: {resumoPagamento}</p>
        <p>Total: <strong>{total === null ? "Revise o desconto" : moeda(total)}</strong>{parcelaEscolhida?.comJuros && <> (no cartão: {moeda(parcelaEscolhida.totalPago)} com juros)</>}.</p>
        <p>{modal === "finalizar" ? "Ao confirmar, a venda será enviada ao sistema e a receita será registrada no financeiro." : "Orçamento sem cobrança adicional por serviço ou veículo."}</p>
        <div className="dialogo-venda__acoes"><Botao variante="secundario" onClick={() => setModal(null)}>{modal === "finalizar" ? "Revisar venda" : "Fechar orçamento"}</Botao>{modal === "finalizar" && <Botao onClick={() => persistir(true)} desabilitado={salvando}>Confirmar venda</Botao>}</div>
      </>}
    </DialogoVenda>}
  </section>;
}
