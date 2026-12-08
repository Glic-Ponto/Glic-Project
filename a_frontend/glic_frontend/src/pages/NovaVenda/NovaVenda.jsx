import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check, FileText } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { listarProdutos } from "../../services/estoqueService";
import { codigoProduto, obterOrcamento, proximoNumeroPedido } from "../../services/vendasService";
import { rotas } from "../../constants/rotas";
import { ModalDocumento } from "../../components/vendas/DocumentoVenda";
import "../../components/vendas/VendasUi.css";
import EtapaItens from "./EtapaItens";
import EtapaPagamento from "./EtapaPagamento";
import EtapaConclusao from "./EtapaConclusao";
import { centavos, lerValor, novoId, subtotalItens } from "./utilitarios";
import "./NovaVenda.css";

const estadoInicial = () => ({
  etapa: 1,
  operacaoId: novoId(),
  orcamentoId: null,
  orcamentoNumero: null,
  cliente: { nome: "", telefone: "" },
  veiculo: { modelo: "", tipo: "", ano: "", cor: "", placa: "" },
  itens: [],
  desconto: "",
  observacao: "",
  servico: null,
  pagamento: { forma: "PIX", parcelas: 1, confirmado: false },
  concluida: null
});

// Mantém preço e quantidade dos produtos do carrinho de acordo com o estoque atual.
function sincronizarItens(itens, produtos) {
  const avisos = [];
  const atualizados = [];
  for (const item of itens) {
    if (item.tipo !== "produto") { atualizados.push(item); continue; }
    const produto = produtos.find(p => p.id === item.produtoId);
    if (!produto || produto.quantidade < 1) { avisos.push(item.nome + " saiu da venda (sem estoque)."); continue; }
    const quantidade = Math.min(item.quantidade, produto.quantidade);
    if (centavos(produto.preco) !== centavos(item.preco)) avisos.push("Preço de " + produto.nome + " atualizado.");
    if (quantidade !== item.quantidade) avisos.push("Quantidade de " + produto.nome + " ajustada ao estoque.");
    atualizados.push({ ...item, nome: produto.nome, preco: produto.preco, quantidade, codigo: codigoProduto(produto), categoria: produto.categoria });
  }
  return { itens: atualizados, avisos };
}

const etapas = [
  { numero: 1, rotulo: "Itens e serviços" },
  { numero: 2, rotulo: "Pagamento" },
  { numero: 3, rotulo: "Conclusão" }
];
const cabecalhos = {
  1: { titulo: "Nova venda", subtitulo: "Monte o pedido e organize a instalação em um só lugar." },
  2: { titulo: "Pagamento", subtitulo: "Confira os valores e, se o cliente já pagou, confirme o recebimento." },
  3: { titulo: "Venda concluída", subtitulo: "Consulte o comprovante ou acompanhe todas as vendas." }
};

export default function NovaVenda() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [parametros] = useSearchParams();
  const idOrcamento = parametros.get("orcamento");
  // Toda entrada em Nova venda começa do zero; só "Retomar" (?orcamento=) carrega dados de um orçamento.
  const [estado, setEstado] = useState(estadoInicial);
  const chaveNavegacao = useRef(location.key);
  const manterNaProximaNavegacao = useRef(false);
  const [produtos, setProdutos] = useState([]);
  const [numero, setNumero] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");
  const [aviso, setAviso] = useState("");
  const [previa, setPrevia] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  const atualizar = useCallback(mudanca => setEstado(atual => ({ ...atual, ...(typeof mudanca === "function" ? mudanca(atual) : mudanca) })), []);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErroCarga("");
    Promise.all([listarProdutos(), idOrcamento ? obterOrcamento(idOrcamento, usuario) : null, proximoNumeroPedido()])
      .then(([lista, orcamento, proximo]) => {
        if (!ativo) return;
        const copia = lista.map(p => ({ ...p }));
        setProdutos(copia);
        setNumero(proximo);
        let base = null;
        if (orcamento) {
          base = {
            ...estadoInicial(),
            orcamentoId: orcamento.id,
            orcamentoNumero: orcamento.numero,
            cliente: { nome: orcamento.cliente?.nome || "", telefone: orcamento.cliente?.telefone || "" },
            veiculo: { modelo: "", tipo: "", ano: "", cor: "", placa: "", ...orcamento.veiculo },
            itens: orcamento.itens,
            desconto: orcamento.desconto ? String(orcamento.desconto).replace(".", ",") : "",
            observacao: orcamento.observacao || ""
          };
        }
        const origem = base || estadoRef.current;
        const sincronizado = sincronizarItens(origem.itens, copia);
        const avisos = [...(orcamento ? ["Orçamento " + orcamento.numero + " retomado."] : []), ...sincronizado.avisos];
        setEstado({ ...origem, itens: sincronizado.itens, etapa: origem.etapa === 2 && !sincronizado.itens.length ? 1 : origem.etapa });
        if (avisos.length) setAviso(avisos.join(" "));
        if (orcamento) {
          manterNaProximaNavegacao.current = true;
          navigate(rotas.novaVenda, { replace: true });
        }
      })
      .catch(erro => { if (ativo) setErroCarga(erro.message || "Não foi possível carregar os produtos."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [idOrcamento, usuario, navigate, tentativa]);

  useEffect(() => { window.scrollTo?.({ top: 0 }); }, [estado.etapa]);

  const subtotal = subtotalItens(estado.itens);
  const descontoNumero = lerValor(estado.desconto);
  const descontoValido = Number.isFinite(descontoNumero) && descontoNumero >= 0 && centavos(descontoNumero) <= centavos(subtotal);
  const total = descontoValido ? (centavos(subtotal) - centavos(descontoNumero)) / 100 : null;
  const totais = { subtotal, desconto: descontoValido ? descontoNumero : 0, descontoValido, total };

  const vendaPrevia = useMemo(() => ({
    id: estado.orcamentoId || "previa",
    numero: estado.orcamentoNumero || numero || "novo",
    status: "orcamento",
    data: new Date().toISOString(),
    usuarioNome: usuario?.nome,
    cliente: estado.cliente,
    veiculo: estado.veiculo,
    itens: estado.itens.map(i => ({ ...i, total: (centavos(i.preco) * i.quantidade) / 100 })),
    subtotal,
    desconto: descontoValido ? descontoNumero : 0,
    total: total ?? subtotal,
    observacao: estado.observacao
  }), [estado, numero, usuario, subtotal, descontoValido, descontoNumero, total]);

  const novaVenda = useCallback(() => {
    setAviso("");
    setPrevia(false);
    setEstado(estadoInicial());
    proximoNumeroPedido().then(setNumero);
    listarProdutos().then(lista => setProdutos(lista.map(p => ({ ...p })))).catch(() => {});
  }, []);

  // Clicar de novo em "Nova venda" (menu ou botão) estando nesta tela também reinicia a venda.
  useEffect(() => {
    if (location.key === chaveNavegacao.current) return;
    chaveNavegacao.current = location.key;
    if (manterNaProximaNavegacao.current) { manterNaProximaNavegacao.current = false; return; }
    if (!idOrcamento) novaVenda();
  }, [location.key, idOrcamento, novaVenda]);

  const etapa = estado.concluida ? 3 : estado.etapa;
  const cabecalho = cabecalhos[etapa];
  const numeroExibido = estado.concluida ? estado.concluida.numero : numero;

  return <section className="vd nova-venda" aria-labelledby="nova-venda-titulo">
    <header className="nv-topo">
      <div className="nv-topo__texto">
        <h2 id="nova-venda-titulo">{cabecalho.titulo}</h2>
        <p>{cabecalho.subtitulo}</p>
      </div>
      <div className="nv-topo__acoes">
        {etapa === 1 && <>
          <Link className="vd-botao vd-botao--contorno" to={rotas.vendas}>Voltar para vendas</Link>
          <button type="button" className="vd-botao vd-botao--escuro" disabled={!estado.itens.length || carregando} title={!estado.itens.length ? "Adicione itens para ver o orçamento" : undefined} onClick={() => setPrevia(true)}><FileText size={18} aria-hidden="true" />Ver orçamento</button>
        </>}
        {etapa === 2 && <button type="button" className="vd-botao vd-botao--contorno" onClick={() => atualizar({ etapa: 1 })}>Voltar para a venda</button>}
      </div>
      <div className="nv-etapas">
        <ol aria-label="Etapas da venda">
          {etapas.map(item => {
            const situacao = item.numero < etapa ? "feita" : item.numero === etapa ? "atual" : "proxima";
            return <li key={item.numero} className={"nv-etapa nv-etapa--" + situacao} aria-current={situacao === "atual" ? "step" : undefined}>
              <span className="nv-etapa__numero">{situacao === "feita" ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : item.numero}</span>
              <span className="nv-etapa__rotulo">{item.rotulo}<span className="vd-sr">{situacao === "feita" ? " (concluída)" : situacao === "atual" ? " (etapa atual)" : ""}</span></span>
            </li>;
          })}
        </ol>
        <span className="nv-etapas__numero" title={estado.concluida ? undefined : "Número previsto do pedido"}>{numeroExibido ? "Venda " + numeroExibido : "Nova venda"}</span>
      </div>
    </header>

    {erroCarga && <div className="vd-aviso vd-aviso--erro nv-aviso" role="alert"><span>{erroCarga}</span><button type="button" className="vd-botao vd-botao--contorno vd-botao--pequeno" onClick={() => setTentativa(t => t + 1)}>Tentar novamente</button></div>}
    {aviso && etapa !== 3 && <p className="vd-aviso vd-aviso--info nv-aviso" role="status">{aviso}</p>}

    {etapa === 1 && <EtapaItens estado={estado} atualizar={atualizar} produtos={produtos} carregando={carregando} usuario={usuario} numero={numero} totais={totais} onAviso={setAviso} />}
    {etapa === 2 && <EtapaPagamento estado={estado} atualizar={atualizar} usuario={usuario} numero={numero} totais={totais} onProdutos={setProdutos} />}
    {etapa === 3 && <EtapaConclusao venda={estado.concluida} onNovaVenda={novaVenda} />}

    {etapa !== 3 && <footer className="nv-rodape">
      <span>Preços de produtos conforme o estoque · Serviços com valor informado pelo vendedor</span>
      <span>{estado.orcamentoId ? "Orçamento " + estado.orcamentoNumero + " em edição" : "Venda em andamento"}</span>
    </footer>}

    {previa && <ModalDocumento venda={vendaPrevia} onFechar={() => setPrevia(false)} rotuloFechar="Voltar para a venda" semImprimir />}
  </section>;
}
