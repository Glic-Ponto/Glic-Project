import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: "custom" });
const fetchOriginal = globalThis.fetch;

try {
  const estoque = await server.ssrLoadModule("/src/services/estoqueService.js");
  const base = {
    nome: "Produto fornecedor teste",
    categoria: "Acessórios",
    marca: "Marca livre",
    fornecedor: "  Glic Distribuidora  ",
    quantidade: 7,
    preco: 149.90,
    minimo: 2,
    unidade: "un.",
    imagem: null
  };

  const requisicoes = [];
  globalThis.fetch = async (url, opcoes = {}) => {
    requisicoes.push({ url: String(url), opcoes, corpo: opcoes.body ? JSON.parse(opcoes.body) : null });
    const corpoRecebido = opcoes.body ? JSON.parse(opcoes.body) : base;
    const resposta = { id: 77, ...corpoRecebido };
    return new Response(JSON.stringify(opcoes.method ? resposta : [resposta]), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  await estoque.listarProdutos();
  const cadastradoNaApi = await estoque.cadastrarProduto({ ...base, nome: "Produto API", fornecedor: "Fornecedor API" });
  assert.equal(requisicoes.at(-1).url.endsWith("/produtos"), true);
  assert.equal(requisicoes.at(-1).opcoes.method, "POST");
  assert.equal(requisicoes.at(-1).corpo.fornecedor, "Fornecedor API");
  const atualizadoNaApi = await estoque.atualizarProduto(cadastradoNaApi.id, { ...base, nome: "Produto API", fornecedor: "Fornecedor API atualizado" });
  assert.equal(requisicoes.at(-1).url.endsWith("/produtos/77"), true);
  assert.equal(requisicoes.at(-1).opcoes.method, "PUT");
  assert.equal(requisicoes.at(-1).corpo.fornecedor, "Fornecedor API atualizado");
  assert.equal(atualizadoNaApi.quantidade, base.quantidade);

  globalThis.fetch = async () => { throw new TypeError("API indisponível."); };
  await assert.rejects(estoque.listarProdutos(), /API indisponível/);
  globalThis.fetch = async (url, opcoes = {}) => {
    requisicoes.push({ url: String(url), opcoes, corpo: opcoes.body ? JSON.parse(opcoes.body) : null });
    const corpoRecebido = opcoes.body ? JSON.parse(opcoes.body) : base;
    return new Response(JSON.stringify({ id: 78, ...corpoRecebido }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  const semFornecedor = await estoque.cadastrarProduto({ ...base, nome: "Produto sem fornecedor", fornecedor: "   " });
  assert.equal(requisicoes.at(-1).corpo.fornecedor, null);
  await assert.rejects(estoque.cadastrarProduto({ ...base, fornecedor: "x".repeat(101) }), /100 caracteres/);

  const pagina = await readFile(new URL("../src/pages/Estoque/Estoque.jsx", import.meta.url), "utf8");
  assert.match(pagina, /<label>Fornecedor<input/);
  assert.match(pagina, /Fornecedor do produto/);
  assert.match(pagina, /produtoAtual\.fornecedor/);
  assert.doesNotMatch(pagina, />Histórico de movimentações</);
  assert.doesNotMatch(pagina, />Atualizar estoque</);
  assert.doesNotMatch(pagina, /Unidade de medida: un\./);

  console.log("Aprovado: cadastro, edição, validação de fornecedor e consumo exclusivo da API.");
} finally {
  globalThis.fetch = fetchOriginal;
  await server.close();
}
