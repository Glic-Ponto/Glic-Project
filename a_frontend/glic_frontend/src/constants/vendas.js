// Fluxo de vendas: formas de pagamento e status.

// No crédito: 1x a 6x sem juros; 7x a 12x com juros (taxa em pages/NovaVenda/pagamento.js).
export const formasPagamento = [
  { valor: "PIX", rotulo: "Pix", descricao: "Na hora" },
  { valor: "CREDITO", rotulo: "Crédito", descricao: "Até 12x" },
  { valor: "DEBITO", rotulo: "Débito", descricao: "À vista" },
  { valor: "DINHEIRO", rotulo: "Dinheiro", descricao: "À vista" }
];
export const maximoParcelas = 12;
export const maximoSemJuros = 6;

// Venda registrada sem a confirmação do recebimento fica "Aguardando pagamento".
// Vendas antigas (sem o campo "confirmado") contam como pagas.
export function statusVenda(venda) {
  const status = venda?.status || "finalizada";
  if (status === "finalizada" && venda?.pagamento && typeof venda.pagamento === "object" && venda.pagamento.confirmado === false) return "aguardando_pagamento";
  return status;
}
export const rotulosStatus = {
  finalizada: "Pagamento realizado",
  aguardando_pagamento: "Pagamento pendente",
  orcamento: "Orçamento",
  rascunho: "Rascunho"
};
export const classeStatus = venda => ({ finalizada: "vd-selo--sucesso", aguardando_pagamento: "vd-selo--alerta" })[statusVenda(venda)] || "vd-selo--neutro";
export const rotuloStatus = venda => rotulosStatus[statusVenda(venda)] || "Não informado";

// Converte o código gravado no backend ("PIX", "CARTAO", "CREDITO 8X"...) em texto legível.
export function rotuloPagamento(codigo) {
  const texto = typeof codigo === "string" ? codigo.trim().toUpperCase() : "";
  if (!texto) return "Não informado";
  const credito = texto.match(/^CREDITO\s+(\d{1,2})X$/);
  if (credito) return "Crédito " + Number(credito[1]) + "x";
  const conhecidos = { PIX: "Pix", DEBITO: "Débito", CREDITO: "Crédito", DINHEIRO: "Dinheiro", CARTAO: "Cartão", CREDIARIO: "Crediário" };
  return conhecidos[texto] || texto.charAt(0) + texto.slice(1).toLowerCase();
}
