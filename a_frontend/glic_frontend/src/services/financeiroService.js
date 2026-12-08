import { requisicao } from "./api";

export async function listarReceitas() {
  const dados = await requisicao("/financeiro/receitas");
  return dados || [];
}

export async function listarDespesas() {
  const dados = await requisicao("/financeiro/despesas");
  return dados || [];
}
