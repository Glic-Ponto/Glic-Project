import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { listarProdutos } from "../../estoque/model/estoqueModel";
import { codigoProduto, obterOrcamento, proximoNumeroPedido } from "../../vendas/model/vendasModel";
import { rotas } from "../../../constants/rotas";
import { centavos, lerValor, novoId, subtotalItens } from "../view/utilitarios";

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

export function useNovaVendaViewModel() {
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
    proximoNumeroPedido().then(setNumero).catch(erro => setErroCarga(erro.message));
    listarProdutos().then(lista => setProdutos(lista.map(p => ({ ...p })))).catch(erro => setErroCarga(erro.message));
  }, []);

  // Clicar de novo em "Nova venda" (menu ou botão) estando nesta tela também reinicia a venda.
  useEffect(() => {
    if (location.key === chaveNavegacao.current) return;
    chaveNavegacao.current = location.key;
    if (manterNaProximaNavegacao.current) { manterNaProximaNavegacao.current = false; return; }
    if (!idOrcamento) novaVenda();
  }, [location.key, idOrcamento, novaVenda]);

  const etapa = estado.concluida ? 3 : estado.etapa;
  const numeroExibido = estado.concluida ? estado.concluida.numero : numero;

  return {
    usuario, estado, atualizar, produtos, setProdutos, numero, carregando, erroCarga, aviso, setAviso,
    previa, setPrevia, tentarNovamente: () => setTentativa(t => t + 1), totais, vendaPrevia, novaVenda, etapa, numeroExibido
  };
}
