import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const fetchOriginal = globalThis.fetch;
try {
  const estoque = await server.ssrLoadModule("/src/services/estoqueService.js");
  const chamadas = [];
  const imagem = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
  const base = { nome: "Produto API", categoria: "Acessórios", marca: "Marca livre",
    fornecedor: "  Distribuidora  ", quantidade: 7, preco: 149.90, minimo: 2,
    unidade: "un.", imagem, usuarioId: 2, chaveOperacao: "estoque-test-1" };
  globalThis.fetch = async (url, opcoes = {}) => {
    const caminho = new URL(url).pathname;
    const corpo = opcoes.body ? JSON.parse(opcoes.body) : null;
    chamadas.push({ caminho, opcoes, corpo, busca: new URL(url).searchParams });
    if (caminho === "/estoque/movimentacoes") return Response.json([
      { id: 3, tipo: "ENTRADA", produtoId: 77, quantidade: 2, usuarioNome: "Operador" },
      { id: 4, tipo: "SAIDA", produtoId: 77, quantidade: -1, vendaId: 15 }
    ]);
    if (caminho === "/estoque/entradas" || caminho === "/estoque/ajustes") return Response.json({ id: 5, ...corpo }, { status: 201 });
    return Response.json(opcoes.method ? { id: 77, ...corpo } : caminho.endsWith("/77") ? { id: 77, ...base } : [{ id: 77, ...base }]);
  };
  assert.equal((await estoque.listarProdutos()).length, 1);
  const cadastrado = await estoque.cadastrarProduto(base);
  assert.equal(cadastrado.fornecedor, "Distribuidora");
  assert.equal(cadastrado.imagem, imagem);
  assert.equal(chamadas.at(-1).corpo.usuarioId, 2);
  const editado = await estoque.atualizarProduto(77, { ...base, quantidade: 8, motivoAjuste: "Contagem física" });
  assert.equal(editado.quantidade, 8);
  assert.equal(chamadas.at(-1).corpo.motivoAjuste, "Contagem física");
  const historico = await estoque.listarMovimentacoes({ produtoId: 77, tipo: "SAIDA", busca: "15" });
  assert.equal(historico.length, 2);
  assert.equal(chamadas.at(-1).busca.get("produtoId"), "77");
  assert.equal(chamadas.at(-1).busca.get("tipo"), "SAIDA");
  assert.equal(chamadas.at(-1).busca.get("busca"), "15");
  await estoque.registrarEntrada({ produtoId: 77, quantidade: 2, precoUnitario: 5, usuarioId: 2, chaveOperacao: "entrada-1" });
  assert.equal(chamadas.at(-1).caminho, "/estoque/entradas");
  await estoque.registrarAjuste({ produtoId: 77, quantidadeNova: 3, motivo: "Contagem", usuarioId: 2, chaveOperacao: "ajuste-1" });
  assert.equal(chamadas.at(-1).caminho, "/estoque/ajustes");
  globalThis.fetch = async () => { throw new TypeError("offline"); };
  await assert.rejects(estoque.listarProdutos(), /conectar à API/);
  await assert.rejects(estoque.listarMovimentacoes({ produtoId: 77 }), /conectar à API/);
  const pagina = await readFile(new URL("../src/pages/Estoque/Estoque.jsx", import.meta.url), "utf8");
  assert.match(pagina, /Registrar entrada/);
  assert.match(pagina, /Ajustar quantidade/);
  assert.match(pagina, /Imagem de/);
  console.log("Estoque: produtos, imagem, entradas, ajustes, histórico, filtros e falha de API aprovados.");
} finally {
  globalThis.fetch = fetchOriginal;
  await server.close();
}
