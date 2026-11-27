// Registros anteriores à introdução de rascunhos já eram vendas concluídas.
export const statusVenda = (venda) => venda.status || "finalizada";
export const configuracaoVazia = () => ({ servico: "", tipoVeiculo: "", area: "" });
