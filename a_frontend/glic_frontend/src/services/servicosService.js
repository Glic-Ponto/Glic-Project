import { requisicao } from "./api";

export async function listarServicos() {
  return ((await requisicao("/servicos")) || []).map(servico => ({
    id: `s-${String(servico.id).padStart(3, "0")}`,
    nome: servico.nome,
    categoria: servico.categoria,
    preco: Number(servico.preco),
    descricao: servico.descricao || ""
  }));
}
