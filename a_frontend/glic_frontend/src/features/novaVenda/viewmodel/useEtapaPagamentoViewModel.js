import { useMemo, useRef, useState } from "react";
import { listarProdutos } from "../../estoque/model/estoqueModel";
import { registrarVenda } from "../../vendas/model/vendasModel";
import { formasPagamento, maximoParcelas, maximoSemJuros } from "../../../constants/vendas";
import { calcularParcelas, moeda, taxaJurosTexto } from "../../vendas/model/parcelamento";

const textos = {
  PIX: { titulo: "Pagamento via Pix", descricao: "Use a chave Pix cadastrada no caixa da loja.", info: "Confira o crédito na conta da loja antes de confirmar o recebimento.", confirmar: "Confirmei o recebimento deste valor." },
  CREDITO: { titulo: "Pagamento no crédito", descricao: "Escolha as parcelas e passe o cartão na maquininha.", info: "1x a " + maximoSemJuros + "x sem juros. De " + (maximoSemJuros + 1) + "x a " + maximoParcelas + "x, juros de " + taxaJurosTexto + " (Tabela Price) pagos pelo cliente.", confirmar: "Confirmei a aprovação do pagamento na maquininha." },
  DEBITO: { titulo: "Pagamento no débito", descricao: "Passe o cartão do cliente na maquininha da loja.", info: "Aguarde o comprovante da maquininha antes de confirmar.", confirmar: "Confirmei a aprovação do pagamento na maquininha." },
  DINHEIRO: { titulo: "Pagamento em dinheiro", descricao: "O cliente paga o valor da venda em dinheiro.", info: "Marque a confirmação quando o valor for pago.", confirmar: "Confirmei o recebimento deste valor." }
};

export function useEtapaPagamentoViewModel({ estado, atualizar, usuario, numero, totais, onProdutos }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const ocupado = useRef(false);
  const { pagamento, itens, cliente, veiculo } = estado;
  const total = totais.total ?? 0;
  const opcoes = useMemo(() => calcularParcelas(total), [total]);
  const parcela = pagamento.forma === "CREDITO" ? opcoes[(pagamento.parcelas || 1) - 1] : null;
  // A confirmação é opcional: sem ela a venda fica "Aguardando pagamento".
  const confirmado = pagamento.confirmado;
  const servicos = itens.filter(i => i.tipo === "servico");
  const instalacoes = servicos.filter(i => i.servico);
  const texto = textos[pagamento.forma];
  const quantidade = itens.reduce((s, i) => s + i.quantidade, 0);
  const pode = totais.descontoValido && itens.length > 0 && !enviando;

  const mudar = mudanca => { setErro(""); atualizar(atual => ({ pagamento: { ...atual.pagamento, ...mudanca } })); };
  const linhaPagamento = pagamento.forma === "CREDITO" ? "Crédito · " + parcela.quantidade + "x de " + moeda(parcela.parcela) + (parcela.comJuros ? " com juros" : " sem juros")
    : formasPagamento.find(f => f.valor === pagamento.forma).rotulo + " · Pagamento à vista";

  async function confirmar() {
    if (!pode || ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setErro("");
    try {
      const venda = await registrarVenda({
        operacaoId: estado.operacaoId,
        orcamentoId: estado.orcamentoId,
        cliente, veiculo, itens,
        desconto: totais.desconto,
        observacao: estado.observacao,
        pagamento: { forma: pagamento.forma, parcelas: pagamento.parcelas, confirmado }
      }, usuario);
      try {
        const lista = await listarProdutos();
        onProdutos(lista.map(p => ({ ...p })));
      } catch (falhaEstoque) {
        venda.aviso = [venda.aviso, "A venda foi registrada, mas o estoque não pôde ser atualizado na tela: " + falhaEstoque.message].filter(Boolean).join(" ");
      }
      atualizar({ concluida: venda, etapa: 3 });
    } catch (falha) {
      setErro(falha.message || "Não foi possível registrar a venda.");
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return { enviando, erro, pagamento, itens, cliente, veiculo, total, opcoes, parcela, confirmado, servicos, instalacoes, texto, quantidade, pode, mudar, linhaPagamento, confirmar };
}
