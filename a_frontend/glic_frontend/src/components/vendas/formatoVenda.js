import { textoPagamento } from "../../features/vendas/model/vendasModel";
import { statusVenda } from "../../constants/vendas";

export const moeda = valor => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(valor) || 0);
const valida = valor => valor && !Number.isNaN(new Date(valor).getTime());
export const dataCurta = valor => (valida(valor) ? new Date(valor).toLocaleDateString("pt-BR") : "—");
export const dataHora = valor => (valida(valor) ? new Date(valor).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

export const nomeCliente = venda => (typeof venda?.cliente === "string" ? venda.cliente : venda?.cliente?.nome) || "";
export function textoVeiculo(veiculo, { comPlaca = true } = {}) {
  if (!veiculo) return "";
  if (typeof veiculo === "string") return veiculo;
  return [veiculo.modelo, veiculo.tipo, veiculo.ano, veiculo.cor, comPlaca ? veiculo.placa : ""].filter(Boolean).join(" · ");
}
export const pagamentoDaVenda = venda => textoPagamento(venda?.pagamento);
export const formaCurta = venda => (typeof venda?.pagamento === "string" ? venda.pagamento : venda?.pagamento?.rotulo) || "—";
export const ehOrcamento = venda => statusVenda(venda) === "orcamento";
export const ehDocumentoOrcamento = venda => ["orcamento", "aguardando_pagamento"].includes(statusVenda(venda));
export const quantidadeItens = venda => (venda?.itens || []).reduce((s, i) => s + (Number(i.quantidade) || 0), 0);
export const temServicos = venda => (venda?.itens || []).some(i => i.tipo === "servico");
