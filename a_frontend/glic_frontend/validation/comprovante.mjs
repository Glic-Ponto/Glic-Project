import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: "custom" });
const fetchOriginal = globalThis.fetch;

try {
  const { default: ComprovanteVenda, dadosComprovanteValidos } = await server.ssrLoadModule("/src/components/vendas/ComprovanteVenda.jsx");
  const vendas = await server.ssrLoadModule("/src/services/vendasService.js");
  const venda = {
    id: "V-0042",
    status: "finalizada",
    data: "2026-10-20T15:30:00.000Z",
    usuarioId: "u-funcionario",
    usuarioNome: "Responsável real",
    cliente: null,
    veiculo: null,
    pagamento: "PIX",
    subtotal: 380,
    desconto: 20,
    total: 360,
    itens: [
      { id: "i-1", produtoId: "p-1", nome: "Película automotiva premium com nome extenso", quantidade: 2, preco: 180, total: 360, configuracao: { servico: "Instalação de insulfilm" } },
      { id: "i-2", produtoId: "p-2", nome: "Acessório", quantidade: 1, preco: 20, total: 20, configuracao: {} }
    ]
  };

  assert.equal(dadosComprovanteValidos(venda), true);
  assert.equal(dadosComprovanteValidos({ ...venda, itens: [] }), false);
  assert.equal(dadosComprovanteValidos({ ...venda, total: undefined }), false);

  const html = renderToStaticMarkup(createElement(ComprovanteVenda, { venda }));
  assert.match(html, /Comprovante de venda/);
  assert.match(html, /Comprovante não fiscal/);
  assert.match(html, /V-0042/);
  assert.match(html, /Película automotiva premium com nome extenso/);
  assert.match(html, /R\$.*360,00/);
  assert.match(html, /PIX/);
  assert.doesNotMatch(html, /Endereço|logradouro|bairro|CEP/);
  assert.doesNotMatch(html, /Comprador \/ Cliente/);

  const apiVenda = { id: 42, data: venda.data, valorTotal: venda.total, desconto: venda.desconto, formaPagamento: "PIX", status: "FINALIZADA", cliente: null, veiculo: null, itens: venda.itens.map((item, index) => ({ id: index + 1, produtoId: index + 1, produtoNome: item.nome, quantidade: item.quantidade, precoUnitario: item.preco, subtotal: item.total })) };
  globalThis.fetch = async () => new Response(JSON.stringify([apiVenda]), { status: 200, headers: { "Content-Type": "application/json" } });
  const copia = await vendas.obterVenda(venda.id);
  copia.itens[0].nome = "alterado fora do serviço";
  assert.equal(apiVenda.itens[0].produtoNome, venda.itens[0].nome, "A resposta convertida não deve mutar o payload da API.");
  globalThis.fetch = async () => new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  await assert.rejects(vendas.obterVenda("V-inexistente"), erro => erro.codigo === "VENDA_NAO_ENCONTRADA");

  const css = await readFile(new URL("../src/components/vendas/ComprovanteVenda.css", import.meta.url), "utf8");
  assert.match(css, /@page\s*\{[^}]*size:\s*A4 portrait;[^}]*margin:\s*15mm;/s);
  assert.match(css, /@media print/);
  assert.match(css, /table-header-group/);
  assert.match(css, /break-inside:\s*avoid/);

  console.log("Aprovado: conteúdo, isolamento de dados, ausência de endereço e estilos A4 do comprovante.");
} finally {
  globalThis.fetch = fetchOriginal;
  await server.close();
}
