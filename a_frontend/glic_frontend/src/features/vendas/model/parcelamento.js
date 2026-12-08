import { maximoParcelas, maximoSemJuros } from "../../../constants/vendas";

// Juros do parcelamento longo no crédito (7x a 12x): 1,99% ao mês, Tabela Price.
// Os juros são pagos pelo cliente à operadora; a receita da venda continua sendo o total da venda.
export const taxaJurosMensal = 0.0199;
export const taxaJurosTexto = "1,99% a.m.";

export const moeda = valor => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

/**
 * Calcula as opções de 1x a 12x para um total em reais.
 * Sem juros: parcelas arredondadas e a última ajusta os centavos.
 * Com juros: parcela fixa pela Tabela Price, PMT = V · i / (1 − (1 + i)^−n).
 */
export function calcularParcelas(total) {
  const centavos = Math.max(0, Math.round((Number(total) || 0) * 100));
  return Array.from({ length: maximoParcelas }, (_, indice) => {
    const quantidade = indice + 1;
    const comJuros = quantidade > maximoSemJuros;
    if (!comJuros) {
      const parcela = Math.round(centavos / quantidade);
      const ultima = centavos - parcela * (quantidade - 1);
      return { quantidade, comJuros, parcela: parcela / 100, ultima: ultima / 100, totalPago: centavos / 100 };
    }
    const fator = taxaJurosMensal / (1 - Math.pow(1 + taxaJurosMensal, -quantidade));
    const parcela = Math.round(centavos * fator);
    return { quantidade, comJuros, parcela: parcela / 100, ultima: parcela / 100, totalPago: (parcela * quantidade) / 100 };
  });
}

export const rotuloParcela = opcao => opcao.quantidade + "x de " + moeda(opcao.parcela);
export const resumoParcela = opcao => rotuloParcela(opcao) + (opcao.comJuros ? " · com juros" : " · sem juros");
