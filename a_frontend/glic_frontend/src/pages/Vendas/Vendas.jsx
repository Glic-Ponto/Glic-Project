import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CircleAlert, CircleDollarSign, FileText, Pencil, Plus, Receipt, Search, Trash2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { excluirOrcamento, listarVendas, podeVender, registrarPagamento } from "../../services/vendasService";
import { classeStatus, rotuloStatus, statusVenda } from "../../constants/vendas";
import { rotas } from "../../constants/rotas";
import ModalVenda from "../../components/vendas/ModalVenda";
import { ModalDocumento } from "../../components/vendas/DocumentoVenda";
import { dataHora, ehOrcamento, formaCurta, moeda, nomeCliente, quantidadeItens, textoVeiculo } from "../../components/vendas/formatoVenda";
import "../../components/vendas/VendasUi.css";
import "./Vendas.css";

const POR_PAGINA = 20;
const periodos = [
  { valor: "", rotulo: "Todo o período" },
  { valor: "hoje", rotulo: "Hoje" },
  { valor: "7", rotulo: "Últimos 7 dias" },
  { valor: "30", rotulo: "Últimos 30 dias" }
];
const normalizar = valor => String(valor || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function dentroDoPeriodo(data, periodo) {
  if (!periodo) return true;
  const momento = new Date(data);
  if (Number.isNaN(momento.getTime())) return false;
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  if (periodo !== "hoje") inicio.setDate(inicio.getDate() - (Number(periodo) - 1));
  return momento >= inicio;
}

export default function Vendas() {
  const { usuario } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const contexto = location.state?.contextoVendas;
  const [vendas, setVendas] = useState([]);
  const [servidorDisponivel, setServidorDisponivel] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState(() => contexto?.busca || "");
  const [status, setStatus] = useState(() => contexto?.status || "");
  const [periodo, setPeriodo] = useState(() => contexto?.periodo || "");
  const [limite, setLimite] = useState(POR_PAGINA);
  const [documento, setDocumento] = useState(null);
  const [exclusao, setExclusao] = useState(null);
  const [pagando, setPagando] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [recarregar, setRecarregar] = useState(0);
  const vendedor = podeVender(usuario);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    listarVendas().then(resultado => {
      if (!ativo) return;
      setVendas(resultado.vendas);
      setServidorDisponivel(resultado.servidorDisponivel);
    }).catch(erro => {
      if (ativo) { setVendas([]); setServidorDisponivel(false); setMensagem({ tipo: "erro", texto: erro.message }); }
    }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [recarregar]);

  useEffect(() => { setLimite(POR_PAGINA); }, [busca, status, periodo]);

  const noPeriodo = useMemo(() => vendas.filter(v => dentroDoPeriodo(v.data, periodo)), [vendas, periodo]);
  const filtradas = useMemo(() => {
    const termo = normalizar(busca.trim());
    return noPeriodo.filter(v => (!status || statusVenda(v) === status)
      && (!termo || normalizar([v.id, v.numero, nomeCliente(v), textoVeiculo(v.veiculo), v.usuarioNome, formaCurta(v), ...(v.itens || []).map(i => i.nome)].join(" ")).includes(termo)));
  }, [noPeriodo, busca, status]);

  const contextoAtual = { busca, status, periodo };
  const filtrosAtivos = Boolean(busca || status || periodo);

  async function confirmarExclusao() {
    try {
      await excluirOrcamento(exclusao.id, usuario);
      setMensagem({ tipo: "sucesso", texto: "Orçamento " + exclusao.id + " excluído." });
      setRecarregar(n => n + 1);
    } catch (erro) {
      setMensagem({ tipo: "erro", texto: erro.message });
    } finally {
      setExclusao(null);
    }
  }

  function pagamentoRegistrado(venda) {
    setPagando(null);
    setMensagem({ tipo: "sucesso", texto: "Pagamento do pedido " + (venda.numero || venda.id) + " registrado." });
    setRecarregar(n => n + 1);
  }

  return <section className="vd vendas" aria-labelledby="vendas-titulo">
    <header className="vendas__topo">
      <div>
        <h2 id="vendas-titulo">Visualizar vendas</h2>
        <p>Acompanhe as vendas registradas, os pagamentos pendentes, os orçamentos e os comprovantes.</p>
      </div>
      {vendedor && <Link className="vd-botao vd-botao--primario" to={rotas.novaVenda}><Plus size={18} aria-hidden="true" />Nova venda</Link>}
    </header>

    {!servidorDisponivel && !carregando && <div className="vd-aviso vd-aviso--erro" role="alert"><CircleAlert size={18} aria-hidden="true" /><span>Não foi possível carregar as vendas do servidor. <button type="button" className="vendas__link" onClick={() => setRecarregar(n => n + 1)}>Tentar novamente</button></span></div>}
    {mensagem && <p className={"vd-aviso vd-aviso--" + mensagem.tipo} role={mensagem.tipo === "erro" ? "alert" : "status"}>{mensagem.texto}</p>}

    <div className="vd-cartao vendas__painel">
      <div className="vendas__filtros">
        <label className="vendas__busca">
          <Search size={18} aria-hidden="true" />
          <span className="vd-sr">Buscar vendas</span>
          <input type="search" value={busca} placeholder="Buscar por pedido, cliente, veículo, produto ou vendedor" onChange={e => setBusca(e.target.value)} />
        </label>
        <label className="vd-campo vendas__filtro">
          <span>Status</span>
          <select className="vd-entrada" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="finalizada">Pagamento realizado</option>
            <option value="aguardando_pagamento">Aguardando pagamento</option>
            <option value="orcamento">Orçamentos</option>
            <option value="rascunho">Rascunhos</option>
          </select>
        </label>
        <label className="vd-campo vendas__filtro">
          <span>Período</span>
          <select className="vd-entrada" value={periodo} onChange={e => setPeriodo(e.target.value)}>
            {periodos.map(p => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}
          </select>
        </label>
      </div>

      <p className="vendas__contagem" role="status">{carregando ? "Carregando vendas…" : filtradas.length + (filtradas.length === 1 ? " registro" : " registros") + (filtrosAtivos ? " encontrados" : "")}
        {filtrosAtivos && !carregando && <button type="button" className="vendas__link" onClick={() => { setBusca(""); setStatus(""); setPeriodo(""); }}>Limpar filtros</button>}
      </p>

      {!carregando && !filtradas.length ? <div className="vendas__vazio">
        <Receipt size={28} aria-hidden="true" />
        <strong>{vendas.length ? "Nenhuma venda encontrada" : "Nenhuma venda registrada ainda"}</strong>
        <p>{vendas.length ? "Ajuste a busca ou os filtros para ver outros registros." : vendedor ? "Use Nova venda para registrar a primeira venda ou salvar um orçamento." : "As vendas registradas pelos funcionários aparecerão aqui."}</p>
      </div> : <div className="vendas__tabela-caixa">
        <table className="vendas__tabela" aria-busy={carregando}>
          <caption className="vd-sr">Vendas e orçamentos</caption>
          <thead><tr>
            <th scope="col">Pedido</th>
            <th scope="col">Cliente e veículo</th>
            <th scope="col">Itens</th>
            <th scope="col">Pagamento</th>
            <th scope="col" className="vendas__num">Total</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="vd-sr">Ações</span></th>
          </tr></thead>
          <tbody>
            {filtradas.slice(0, limite).map(venda => {
              const orcamento = ehOrcamento(venda);
              const rascunho = statusVenda(venda) === "rascunho";
              const editavel = orcamento || rascunho;
              const cliente = nomeCliente(venda);
              const veiculo = textoVeiculo(venda.veiculo, { comPlaca: true });
              const qtd = quantidadeItens(venda);
              return <tr key={venda.id}>
                <td data-rotulo="Pedido"><strong className="vendas__pedido">{venda.numero || venda.id}</strong><small>{dataHora(venda.data)}</small></td>
                <td data-rotulo="Cliente"><span className={cliente ? "" : "vendas__vazio-texto"}>{cliente || "Cliente não informado"}</span>{veiculo && <small>{veiculo}</small>}</td>
                <td data-rotulo="Itens"><span>{qtd} {qtd === 1 ? "item" : "itens"}</span><small className="vendas__itens-nomes">{(venda.itens || []).map(i => i.nome).join(", ")}</small></td>
                <td data-rotulo="Pagamento">{editavel ? <span className="vendas__vazio-texto">—</span> : formaCurta(venda)}</td>
                <td data-rotulo="Total" className="vendas__num"><strong>{moeda(venda.total)}</strong>{venda.desconto > 0 && <small className="vd-desconto">− {moeda(venda.desconto)}</small>}</td>
                <td data-rotulo="Status">
                  <span className={"vd-selo " + classeStatus(venda)}>{rotuloStatus(venda)}</span>
                </td>
                <td className="vendas__acoes">
                  {!rascunho && <button type="button" className="vd-botao vd-botao--contorno vd-botao--pequeno" onClick={() => setDocumento(venda)} aria-label={(orcamento || statusVenda(venda) === "aguardando_pagamento" ? "Ver orçamento " : "Ver comprovante do pedido ") + (venda.numero || venda.id)}><FileText size={16} aria-hidden="true" />{orcamento || statusVenda(venda) === "aguardando_pagamento" ? "Orçamento" : "Comprovante"}</button>}
                  {statusVenda(venda) === "aguardando_pagamento" && vendedor && <button type="button" className="vd-botao vd-botao--escuro vd-botao--pequeno" onClick={() => { setMensagem(null); setPagando(venda); }} aria-label={"Registrar pagamento do pedido " + (venda.numero || venda.id)}><CircleDollarSign size={16} aria-hidden="true" />Registrar pagamento</button>}
                  {editavel && vendedor && <>
                    <button type="button" className="vd-botao vd-botao--escuro vd-botao--pequeno" onClick={() => navigate(rotas.novaVenda + "?orcamento=" + encodeURIComponent(venda.id))}><Pencil size={16} aria-hidden="true" />Retomar</button>
                    <button type="button" className="vd-icone-botao" aria-label={"Excluir orçamento " + venda.id} onClick={() => setExclusao(venda)}><Trash2 size={16} aria-hidden="true" /></button>
                  </>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
        {carregando && !vendas.length && <p className="vendas__carregando">Carregando…</p>}
      </div>}
      {filtradas.length > limite && <button type="button" className="vd-botao vd-botao--contorno vendas__mais" onClick={() => setLimite(l => l + POR_PAGINA)}>Mostrar mais ({filtradas.length - limite} restantes)</button>}
    </div>

    {documento && <ModalDocumento venda={documento} onFechar={() => setDocumento(null)} estadoImpressao={{ origemVendas: contextoAtual }} />}
    {pagando && <ModalPagamento venda={pagando} usuario={usuario} onFechar={() => setPagando(null)} onConcluir={pagamentoRegistrado} />}
    {exclusao && <ModalVenda titulo="Excluir registro?" descricao={"O registro " + exclusao.id + " será removido do banco de dados. Essa ação não pode ser desfeita."} onFechar={() => setExclusao(null)}>
      <div className="vd-modal__acoes">
        <button type="button" className="vd-botao vd-botao--contorno" data-autofoco onClick={() => setExclusao(null)}>Cancelar</button>
        <button type="button" className="vd-botao vd-botao--primario" onClick={confirmarExclusao}>Excluir orçamento</button>
      </div>
    </ModalVenda>}
  </section>;
}

function ModalPagamento({ venda, usuario, onFechar, onConcluir }) {
  const pagamento = typeof venda.pagamento === "object" ? venda.pagamento : {};
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar(evento) {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      onConcluir(await registrarPagamento(venda.id, usuario));
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return <ModalVenda titulo="Registrar pagamento" descricao={"Pedido " + (venda.numero || venda.id) + (nomeCliente(venda) ? " · " + nomeCliente(venda) : "")} onFechar={onFechar}>
    <form className="vendas__pagamento" onSubmit={confirmar}>
      <dl>
        <div><dt>Forma de pagamento</dt><dd>{pagamento.forma === "CREDITO" ? "Crédito · " + pagamento.parcelas + "x de " + moeda(pagamento.valorParcela) : pagamento.rotulo || formaCurta(venda)}</dd></div>
        <div><dt>{pagamento.comJuros ? "Total no cartão" : "Total a receber"}</dt><dd><strong>{moeda(pagamento.comJuros ? pagamento.totalCobrado : venda.total)}</strong></dd></div>
      </dl>
      {erro && <p className="vd-aviso vd-aviso--erro" role="alert">{erro}</p>}
      <div className="vd-modal__acoes">
        <button type="button" className="vd-botao vd-botao--contorno" onClick={onFechar}>Cancelar</button>
        <button type="submit" className="vd-botao vd-botao--primario" data-autofoco disabled={enviando}>{enviando ? "Registrando…" : "Confirmar recebimento"}</button>
      </div>
    </form>
  </ModalVenda>;
}
