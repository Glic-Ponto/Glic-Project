import { rotas } from "../../../constants/rotas";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { excluirOrcamento, listarVendas, podeVender } from "../model/vendasModel";
import { statusVenda } from "../../../constants/vendas";
import { formaCurta, nomeCliente, textoVeiculo } from "../../../components/vendas/formatoVenda";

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

/** ViewModel da tela Vendas: estado, regras e chamadas ao Model. A View só exibe. */
export function useVendasViewModel() {
  const { usuario } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const contexto = location.state?.contextoVendas;
  const [vendas, setVendas] = useState([]);
  const [erroCarga, setErroCarga] = useState("");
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
    setErroCarga("");
    listarVendas().then(lista => {
      if (ativo) setVendas(lista);
    }).catch(falha => {
      if (ativo) setErroCarga(falha.message);
    }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [recarregar]);

  useEffect(() => { setLimite(POR_PAGINA); }, [busca, status, periodo]);
  // Chegando de novo em Vendas com um filtro (ex.: notificação do cabeçalho), aplica mesmo sem remontar a tela.
  useEffect(() => {
    if (!contexto) return;
    setBusca(contexto.busca || "");
    setStatus(contexto.status || "");
    setPeriodo(contexto.periodo || "");
  }, [location.key]);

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
      setMensagem({ tipo: "sucesso", texto: (statusVenda(exclusao) === "rascunho" ? "Rascunho " : "Orçamento ") + exclusao.numero + " removido do banco de dados." });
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

  const mostrarMais = () => setLimite(l => l + POR_PAGINA);
  const retomarOrcamento = venda => navigate(rotas.novaVenda + "?orcamento=" + encodeURIComponent(venda.id));

  return { periodos, mostrarMais, retomarOrcamento, usuario, vendas, erroCarga, carregando, busca, setBusca, status, setStatus, periodo, setPeriodo, limite, setLimite, documento, setDocumento, exclusao, setExclusao, pagando, setPagando, mensagem, setMensagem, setRecarregar, vendedor, filtradas, contextoAtual, filtrosAtivos, confirmarExclusao, pagamentoRegistrado };
}
