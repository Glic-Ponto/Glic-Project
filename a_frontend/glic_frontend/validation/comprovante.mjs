import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

// Exercita o contrato atual da API e os dois documentos sem gravar no banco.
const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const fetchOriginal = globalThis.fetch;
const base = {
  id: 42, codigo: "OPERACAO-42", data: "2026-12-07T10:30:00",
  usuarioId: 2, usuarioNome: "Vendedor Teste", clienteNome: "Cliente Teste",
  clienteTelefone: "11999990000", veiculoModelo: "Onix", veiculoTipo: "Carro",
  veiculoPlaca: "ABC1D23", desconto: 10, valorTotal: 210, formaPagamento: "PIX",
  parcelas: 1, valorParcela: 210, totalCobrado: 210, pagamentoComJuros: false,
  itens: [
    { id: 501, tipo: "produto", produtoId: 7, nome: "Película teste", categoria: "Películas",
      detalhe: "PEL-007", quantidade: 1, precoUnitario: 180, subtotal: 180 },
    { id: 502, tipo: "servico", nome: "Instalação", categoria: "Serviços", area: "Vidros",
      quantidade: 1, precoUnitario: 40, subtotal: 40 }
  ]
};

try {
  let resposta = { ...base, status: "aguardando_pagamento", pagamentoConfirmado: false, dataPagamento: null };
  globalThis.fetch = async url => {
    if (new URL(url).pathname === "/vendas/42") return Response.json(resposta);
    return Response.json({ detail: "Venda não encontrada" }, { status: 404 });
  };
  const { default: DocumentoVenda, documentoValido } =
    await server.ssrLoadModule("/src/components/vendas/DocumentoVenda.jsx");
  const { ehDocumentoOrcamento } = await server.ssrLoadModule("/src/components/vendas/formatoVenda.js");
  const { obterVenda } = await server.ssrLoadModule("/src/services/vendasService.js");

  const pendente = await obterVenda("V-0042");
  assert.equal(pendente.id, "V-0042");
  assert.equal(pendente.pagamento.confirmado, false);
  assert.equal(ehDocumentoOrcamento(pendente), true);
  assert.equal(documentoValido(pendente), true);
  const orcamento = renderToStaticMarkup(createElement(DocumentoVenda, { venda: pendente }));
  assert.match(orcamento, /Orçamento da venda/);
  assert.match(orcamento, /Orçamento não fiscal/);
  assert.match(orcamento, /Pagamento pendente/);
  assert.match(orcamento, /OFICINA D SOM/);
  assert.match(orcamento, /Cliente Teste/);
  assert.match(orcamento, /ABC1D23/);
  assert.match(orcamento, /Película teste/);
  assert.match(orcamento, /Instalação/);
  assert.match(orcamento, /Valor unitário/);
  assert.match(orcamento, /R\$.*210,00/);
  assert.doesNotMatch(orcamento, /Comprovante de venda|Comprovante não fiscal|GLIC/);

  resposta = { ...base, status: "finalizada", pagamentoConfirmado: true,
    dataPagamento: "2026-12-07T11:00:00" };
  const paga = await obterVenda("V-0042");
  assert.equal(paga.id, pendente.id);
  assert.equal(paga.pagamento.confirmado, true);
  assert.equal(ehDocumentoOrcamento(paga), false);
  const comprovante = renderToStaticMarkup(createElement(DocumentoVenda, { venda: paga }));
  assert.match(comprovante, /Comprovante de venda/);
  assert.match(comprovante, /Comprovante não fiscal/);
  assert.match(comprovante, /Pagamento realizado/);
  assert.match(comprovante, /Total pago/);
  assert.match(comprovante, /Vendedor Teste/);
  assert.doesNotMatch(comprovante, /Orçamento da venda|GLIC/);

  resposta = { ...base, status: "orcamento", formaPagamento: null, pagamentoConfirmado: false };
  const orcado = await obterVenda("V-0042");
  assert.equal(ehDocumentoOrcamento(orcado), true);
  assert.match(renderToStaticMarkup(createElement(DocumentoVenda, { venda: orcado })), /Orçamento da venda/);
  assert.equal(documentoValido({ ...paga, itens: [] }), false);

  const css = await readFile(new URL("../src/pages/ComprovanteVenda/ComprovanteVendaPage.css", import.meta.url), "utf8");
  assert.match(css, /@page\s*\{[^}]*size:\s*A4 portrait;[^}]*margin:\s*15mm;/s);
  assert.match(css, /@media print/);
  assert.match(css, /table-header-group/);
  assert.match(css, /break-inside:\s*avoid/);
  if (process.env.GLIC_TEST_PENDENTE_ID && process.env.GLIC_TEST_PAGA_ID) {
    globalThis.fetch = fetchOriginal;
    const reais = [
      ["orcamento", await obterVenda(process.env.GLIC_TEST_PENDENTE_ID), true],
      ["comprovante", await obterVenda(process.env.GLIC_TEST_PAGA_ID), false]
    ];
    const estilos = css + await readFile(new URL("../src/components/vendas/DocumentoVenda.css", import.meta.url), "utf8")
      + await readFile(new URL("../src/components/vendas/VendasUi.css", import.meta.url), "utf8");
    const pasta = await mkdtemp(join(tmpdir(), "glic-documentos-"));
    try {
      for (const [tipo, venda, deveSerOrcamento] of reais) {
        assert.equal(ehDocumentoOrcamento(venda), deveSerOrcamento);
        assert.equal(documentoValido(venda), true);
        const pagina = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>${estilos}</style><body>${renderToStaticMarkup(createElement(DocumentoVenda, { venda }))}</body></html>`;
        assert.match(pagina, deveSerOrcamento ? /Orçamento não fiscal/ : /Comprovante não fiscal/);
        assert.doesNotMatch(pagina, deveSerOrcamento ? /Comprovante não fiscal/ : /Orçamento não fiscal/);
        if (process.env.GLIC_TEST_CHROME) {
          const html = join(pasta, `${tipo}.html`);
          const pdf = join(pasta, `${tipo}.pdf`);
          await writeFile(html, pagina);
          const processo = spawnSync(process.env.GLIC_TEST_CHROME,
            ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${join(pasta, `perfil-${tipo}`)}`,
              `--print-to-pdf=${pdf}`, pathToFileURL(html).href], { encoding: "utf8", timeout: 30000 });
          assert.equal(processo.status, 0, processo.stderr || processo.error?.message);
          assert.ok((await stat(pdf)).size > 1000);
          assert.equal((await readFile(pdf)).subarray(0, 4).toString(), "%PDF");
        }
      }
      console.log("Documentos reais do MySQL: orçamento e comprovante aprovados" +
        (process.env.GLIC_TEST_CHROME ? ", PDFs gerados e verificados." : "."));
    } finally {
      await rm(pasta, { recursive: true, force: true });
    }
  }
  console.log("Documentos: orçamento pendente/independente e comprovante pago aprovados.");
} finally {
  globalThis.fetch = fetchOriginal;
  await server.close();
}
