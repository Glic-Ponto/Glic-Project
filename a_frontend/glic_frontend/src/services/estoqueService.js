import { requisicao } from "./api";

const idApi = id => {
  const match = String(id ?? "").match(/(?:p-)?(\d+)/i);
  if (!match) throw new Error("Identificador do produto invÃ¡lido.");
  return Number(match[1]);
};

function produtoDaApi(produto) {
  return { id: `p-${String(produto.id).padStart(3, "0")}`, nome: produto.nome, referencia: produto.referencia || produto.descricao || "", descricao: produto.descricao || "", categoria: produto.categoria, marca: produto.marca || "", fornecedor: produto.fornecedor || null, quantidade: produto.quantidade, preco: produto.preco, minimo: produto.minimo, unidade: produto.unidade || "un.", imagem: produto.imagem || null, ativo: produto.ativo !== false };
}

export async function listarProdutos() {
  return ((await requisicao("/produtos")) || []).map(produtoDaApi);
}

export async function obterProduto(id) {
  const produto = await requisicao(`/produtos/${idApi(id)}`);
  return produtoDaApi(produto);
}

export async function cadastrarProduto(dados) {
  const produto = validarProduto(dados);
  return produtoDaApi(await requisicao("/produtos", { method: "POST", body: JSON.stringify(produtoParaApi(produto)) }));
}

export async function atualizarProduto(id, dados) {
  const produto = validarProduto(dados);
  return produtoDaApi(await requisicao(`/produtos/${idApi(id)}`, { method: "PUT", body: JSON.stringify(produtoParaApi(produto)) }));
}

function produtoParaApi(produto) {
  return { ...produto, fornecedor: produto.fornecedor || null };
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
  if (fornecedor.length > 100) throw new Error("O fornecedor deve ter no mÃ¡ximo 100 caracteres.");
  if (!Number.isSafeInteger(quantidade) || quantidade < 0) throw new Error("Informe uma quantidade inteira nÃ£o negativa.");
  if (!Number.isFinite(preco) || preco < 0) throw new Error("Informe um preÃ§o vÃ¡lido.");
  if (!Number.isSafeInteger(minimo) || minimo < 0) throw new Error("Informe um estoque mÃ­nimo inteiro nÃ£o negativo.");
  if (!dados.unidade) throw new Error("Informe a unidade de medida.");
  return { nome, categoria, marca, fornecedor: fornecedor || null, referencia: dados.referencia || "", quantidade, preco, minimo, unidade: dados.unidade, imagem: dados.imagem || null };
}
