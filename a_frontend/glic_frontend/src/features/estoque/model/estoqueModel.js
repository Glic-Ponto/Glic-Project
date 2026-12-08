import { api, dados } from "../../../api/api";

const chaveTexto = valor => valor.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR");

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

/**
 * Cadastro de produto. O saldo inicial vira um movimento "Estoque inicial" no histórico,
 * por isso o backend exige o usuário responsável e uma chave única da operação.
 */
export async function cadastrarProduto(dadosProduto, { usuarioId, chaveOperacao } = {}) {
  return produtoDaApi(await dados(api.post("/produtos", { ...validarProduto(dadosProduto), usuarioId, chaveOperacao })));
}

/** Edição. Se a quantidade mudar, o backend registra um ajuste com o motivo informado. */
export async function atualizarProduto(id, dadosProduto, { usuarioId, chaveOperacao, motivoAjuste } = {}) {
  try {
    return produtoDaApi(await dados(api.put(`/produtos/${id}`, { ...validarProduto(dadosProduto), usuarioId, chaveOperacao, motivoAjuste: motivoAjuste || null })));
  } catch (erro) {
    if (erro.status === 404 && !erro.message) erro.message = "Produto não encontrado.";
    throw erro;
  }
}

export const rotulosMovimentacao = { ENTRADA: "Entrada", SAIDA: "Saída por venda", AJUSTE: "Ajuste", CADASTRO: "Estoque inicial" };

/**
 * Histórico real do estoque (mais recente primeiro): entradas, saídas por venda, ajustes e estoque inicial.
 * Cada item: { id, tipo, produtoId, produtoNome, quantidade, saldoAnterior, saldoPosterior, data,
 *              usuarioId, usuarioNome, vendaId, codigoVenda, motivo }
 */
export async function listarMovimentacoes({ produtoId, tipo, busca } = {}) {
  const params = {};
  if (produtoId != null) params.produtoId = produtoId;
  if (tipo) params.tipo = tipo;
  if (busca?.trim()) params.busca = busca.trim();
  return (await dados(api.get("/estoque/movimentacoes", { params }))) || [];
}

/** Entrada de mercadoria: soma ao saldo. { produtoId, quantidade, precoUnitario, fornecedor, observacao, usuarioId, chaveOperacao } */
export async function registrarEntrada(entrada) {
  return dados(api.post("/estoque/entradas", entrada));
}

/** Ajuste: define o novo saldo com motivo obrigatório. { produtoId, quantidadeNova, motivo, usuarioId, chaveOperacao } */
export async function registrarAjuste(ajuste) {
  return dados(api.post("/estoque/ajustes", ajuste));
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
