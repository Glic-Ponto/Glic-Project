import { requisicao } from "./api";

const idApi = id => {
  const match = /^(\d+)$/.exec(String(id ?? ""));
  if (!match) throw new Error("Identificador do produto inválido.");
  return Number(match[1]);
};

const produtoDaApi = produto => ({
  id: produto.id, nome: produto.nome, categoria: produto.categoria,
  marca: produto.marca || "", fornecedor: produto.fornecedor || null,
  quantidade: produto.quantidade, preco: produto.preco, minimo: produto.minimo,
  unidade: produto.unidade || "un.", imagem: produto.imagem || null
});

export async function listarProdutos() {
  return ((await requisicao("/produtos")) || []).map(produtoDaApi);
}

export async function obterProduto(id) {
  return produtoDaApi(await requisicao(`/produtos/${idApi(id)}`));
}

export async function cadastrarProduto(dados) {
  return produtoDaApi(await requisicao("/produtos", { method: "POST", body: JSON.stringify(validarProduto(dados)) }));
}

export async function atualizarProduto(id, dados) {
  return produtoDaApi(await requisicao(`/produtos/${idApi(id)}`, { method: "PUT", body: JSON.stringify(validarProduto(dados)) }));
}

export async function listarMovimentacoes({ produtoId, tipo, busca } = {}) {
  const parametros = new URLSearchParams();
  if (produtoId != null) parametros.set("produtoId", String(idApi(produtoId)));
  if (tipo) parametros.set("tipo", tipo);
  if (busca?.trim()) parametros.set("busca", busca.trim());
  const caminho = `/estoque/movimentacoes${parametros.size ? `?${parametros}` : ""}`;
  return (await requisicao(caminho)) || [];
}

export async function registrarEntrada(dados) {
  return requisicao("/estoque/entradas", { method: "POST", body: JSON.stringify(dados) });
}

export async function registrarAjuste(dados) {
  return requisicao("/estoque/ajustes", { method: "POST", body: JSON.stringify(dados) });
}

function validarProduto(dados) {
  const nome = dados?.nome?.trim();
  const categoria = dados?.categoria?.trim();
  const marca = dados?.marca?.trim();
  const fornecedor = typeof dados?.fornecedor === "string" ? dados.fornecedor.trim() : "";
  const quantidade = Number(dados?.quantidade), preco = Number(dados?.preco), minimo = Number(dados?.minimo);
  if (!nome) throw new Error("Informe o nome do produto.");
  if (!categoria) throw new Error("Informe a categoria.");
  if (!marca) throw new Error("Informe a marca.");
  if (fornecedor.length > 100) throw new Error("O fornecedor deve ter no máximo 100 caracteres.");
  if (!Number.isSafeInteger(quantidade) || quantidade < 0) throw new Error("Informe uma quantidade inteira não negativa.");
  if (!Number.isFinite(preco) || preco < 0) throw new Error("Informe um preço válido.");
  if (!Number.isSafeInteger(minimo) || minimo < 0) throw new Error("Informe um estoque mínimo inteiro não negativo.");
  if (!dados?.unidade) throw new Error("Informe a unidade de medida.");
  return { nome, categoria, marca, fornecedor: fornecedor || null, quantidade, preco, minimo,
    unidade: dados.unidade, imagem: dados.imagem || null, usuarioId: dados.usuarioId || null,
    motivoAjuste: dados.motivoAjuste || null, chaveOperacao: dados.chaveOperacao || null };
}
