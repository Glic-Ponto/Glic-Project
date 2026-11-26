export const tiposServico = ["Instalação de insulfilm", "Instalação de multimídia", "Instalação de acessórios"];
export const tiposVeiculo = ["Tipo A", "Tipo B"];
export const areasAplicacao = ["Área A", "Área B", "Área C"];
// Registros anteriores à introdução de rascunhos já eram vendas concluídas.
export const statusVenda = (venda) => venda.status || "finalizada";
export const configuracaoVazia = () => ({ servico: "", tipoVeiculo: "", area: "" });

// Pagamento da Nova venda: no crédito, 1x a 6x sem juros; 7x a 12x com juros (taxa em pages/NovaVenda/pagamento.js).
export const formasPagamento = [
  { valor: "PIX", rotulo: "Pix" },
  { valor: "DEBITO", rotulo: "Débito" },
  { valor: "CREDITO", rotulo: "Crédito" }
];
export const maximoParcelas = 12;
export const maximoSemJuros = 6;
