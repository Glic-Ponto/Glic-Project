import { api, dados } from "../../../api/api";

const chaveTexto = valor => valor.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");

// Última lista vinda do servidor: usada só para reaproveitar a grafia já cadastrada de categoria e marca.
let ultimaLista = [];

function produtoDaApi(produto) {
  return {
    id: produto.id,
    nome: produto.nome,
    categoria: produto.categoria,
    marca: produto.marca || "",
    fornecedor: produto.fornecedor || null,
    quantidade: produto.quantidade,
    preco: produto.preco,
    minimo: produto.minimo,
    unidade: produto.unidade || "un.",
    imagem: produto.imagem || null
  };
}

export async function listarProdutos() {
  const lista = ((await dados(api.get("/produtos"))) || []).map(produtoDaApi);
  ultimaLista = lista;
  return lista;
}

export async function obterProduto(id) {
  try {
    return produtoDaApi(await dados(api.get(`/produtos/${id}`)));
  } catch (erro) {
    if (erro.status === 404) return null;
    throw erro;
  }
}

export async function cadastrarProduto(dadosProduto) {
  return produtoDaApi(await dados(api.post("/produtos", validarProduto(dadosProduto))));
}

export async function atualizarProduto(id, dadosProduto) {
  try {
    return produtoDaApi(await dados(api.put(`/produtos/${id}`, validarProduto(dadosProduto))));
  } catch (erro) {
    if (erro.status === 404) erro.message = "Produto não encontrado.";
    throw erro;
  }
}

const rotulosMovimentacao = { SAIDA_VENDA: "Saída por venda", ENTRADA: "Entrada de estoque", AJUSTE: "Ajuste de estoque" };

/** Histórico do produto: saídas por venda, entradas e ajustes (mais recente primeiro). */
export async function listarMovimentacoes(produtoId) {
  const lista = (await dados(api.get(`/produtos/${produtoId}/movimentacoes`))) || [];
  return lista.map(m => ({
    id: m.id,
    produtoId: m.produtoId,
    produto: m.produto,
    tipo: rotulosMovimentacao[m.tipo] || m.descricao || m.tipo,
    // Saída e entrada aparecem como quantidade movimentada; ajuste mostra o sinal (+/−).
    quantidade: m.tipo === "AJUSTE" ? (m.quantidade > 0 ? "+" + m.quantidade : String(m.quantidade)) : Math.abs(m.quantidade),
    data: m.data,
    vendaId: m.vendaId
  }));
}

function textoProduto(valor, campo) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  if (!texto) throw new Error(`Informe ${campo}.`);
  if (texto.length > 80) throw new Error(`${campo} deve ter no máximo 80 caracteres.`);
  const existente = ultimaLista.find(produto => produto[campo] && chaveTexto(produto[campo]) === chaveTexto(texto));
  return existente?.[campo] || texto;
}

function validarProduto(dadosProduto) {
  const nome = dadosProduto?.nome?.trim();
  const categoria = textoProduto(dadosProduto?.categoria, "categoria");
  const marca = textoProduto(dadosProduto?.marca, "marca");
  const fornecedor = typeof dadosProduto?.fornecedor === "string" ? dadosProduto.fornecedor.trim() : "";
  const quantidade = Number(dadosProduto?.quantidade);
  const preco = Number(dadosProduto?.preco);
  const minimo = Number(dadosProduto?.minimo);
  if (!nome) throw new Error("Informe o nome do produto.");
  if (fornecedor.length > 100) throw new Error("O fornecedor deve ter no máximo 100 caracteres.");
  if (!Number.isSafeInteger(quantidade) || quantidade < 0) throw new Error("Informe uma quantidade inteira não negativa.");
  if (!Number.isFinite(preco) || preco < 0) throw new Error("Informe um preço válido.");
  if (!Number.isSafeInteger(minimo) || minimo < 0) throw new Error("Informe um estoque mínimo inteiro não negativo.");
  if (!dadosProduto.unidade) throw new Error("Informe a unidade de medida.");
  return { nome, categoria, marca, fornecedor: fornecedor || null, quantidade, preco, minimo, unidade: dadosProduto.unidade, imagem: dadosProduto.imagem || null };
}
